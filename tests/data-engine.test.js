'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const D = require('../js/data.js');
const E = require('../js/recommendation.js');
const M = require('../js/brewspot_math.js');
const C = require('../js/config.js');
const read = name => fs.readFileSync(path.join(__dirname, '../data', name), 'utf8');
const shopText = read('coffee_shops.csv');
const ratingText = read('user_ratings.csv');
const shops = D.parseShops(shopText);
const ratings = D.parseRatings(ratingText, shops);
const tests = [];
const test = (name, fn) => tests.push({name, fn});
const close = (a,b,tol=1e-9) => assert.ok(Number.isFinite(a)&&Math.abs(a-b)<tol,`${a} ≠ ${b}`);

// Set pengujian ini menggunakan dua CSV pengguna yang sudah diperbarui.
test('CSV format menjaga koma dalam nama jalan, header unik, dan semua sel terisi', () => {
  const parsed = D.parseCSV(shopText), ratingRows = D.parseCSV(ratingText);
  assert.equal(parsed.length,7);assert.equal(ratingRows.length,35);
  assert.equal(new Set(Object.keys(parsed[0])).size,24);
  for (const row of [...parsed,...ratingRows]) {
    assert.ok(Object.values(row).every(value=>typeof value==='string'&&value.trim()!==''));
  }
  assert.match(parsed[0].address,/Jl\. Paus/);
});
test('Nama dan rating publik tidak diganti menjadi rating simulasi',()=>{
  assert.deepEqual(shops.map(s=>[s.coffee_shop_id,s.public_rating,s.public_review_count]),[
    ['CS001',4.7,122],['CS002',4.3,70],['CS003',4.9,109],['CS004',5,43],
    ['CS005',4.8,41],['CS006',4.8,73],['CS007',4.8,9]
  ]);
  assert.equal(shops[6].name,'Lappo Coffee');
});
test('Seluruh harga, fasilitas, tag, dan koordinat terisi',()=>{
  for (const s of shops) {
    assert.ok(Number.isFinite(s.latitude)&&Number.isFinite(s.longitude));
    assert.ok(Number.isFinite(s.avg_price_idr)&&s.avg_price_idr>0);
    assert.equal(s.price_sample_size,3);
    assert.ok(Array.isArray(s.atmosphere_tags)&&s.atmosphere_tags.length);
    for (const f of C.FACILITIES) assert.ok(s[f.id]===0||s[f.id]===1);
  }
});
test('Atribut asumsi dan perkiraan pin diberi status eksplisit',()=>{
  assert.ok(shops.every(s=>s.data_status==='publik_dan_asumsi_demo'));
  assert.ok(shops.every(s=>/ASUMSI|asumsi/i.test(s.notes)));
  assert.deepEqual(shops.filter(s=>s.coordinate_status==='perkiraan_area_jalan').map(s=>s.coffee_shop_id),['CS002','CS004','CS006']);
  assert.ok(shops.every(s=>s.collected_at==='2026-12-30'&&s.generated_at==='2026-12-30'));
});
test('Kolom foto lokal valid dan ilustrasi benar-benar tersedia di folder assets',()=>{
  for (const s of shops) {
    assert.ok(s.image_path.startsWith('assets/'));
    assert.ok(fs.existsSync(path.join(__dirname,'..',s.image_path)));
    assert.equal(s.photo_status,'ilustrasi');
  }
});
test('Path gambar berbahaya ditolak sebelum dimasukkan ke HTML',()=>{
  assert.throws(()=>D.parseShops(shopText.replace('assets/images/coffee-placeholder.svg','javascript:alert(1)')),/image_path/);
});
test('ID profil dan pasangan user–shop tidak berulang',()=>{
  assert.equal(new Set(shops.map(s=>s.coffee_shop_id)).size,shops.length);
  assert.equal(new Set(ratings.map(r=>`${r.user_id}_${r.coffee_shop_id}`)).size,35);
});
test('35 rating semuanya fiktif, berbatas 1–5, dan waktu latihannya ditandai',()=>{
  assert.ok(ratings.every(r=>r.data_status==='simulasi'&&r.rated_at==='2026-12-29'));
  assert.ok(ratings.every(r=>r.rating>=1&&r.rating<=5));
  assert.equal(new Set(ratings.map(r=>r.user_id)).size,5);
});
test('Matriks rating 5×7 seluruhnya terisi tanpa mengganti kosong menjadi nol',()=>{
  const r=D.buildRatingMatrix(shops,ratings);
  assert.equal(r.users.length,5);assert.equal(r.shopIds.length,7);
  assert.deepEqual(r.counts,{observed:35,missing:0});
  assert.ok(r.values.flat().every(n=>Number.isFinite(n)&&n>0));
  assert.ok(r.mask.flat().every(n=>n===1));
});
test('Lappo 4,8 publik/9 ulasan terpisah dari rating internal 4,6 simulasi',()=>{
  assert.equal(shops[6].public_rating,4.8);
  assert.equal(shops[6].public_review_count,9);
  assert.deepEqual(D.shopRatingSummary('CS007',ratings),{mean:4.6,count:5});
});
test('Titik acuan lokal mempunyai label dan koordinat',()=>{
  assert.equal(C.ORIGINS.length,3);
  assert.match(C.ORIGINS[0].label,/Politeknik Caltex Riau/);
  assert.match(C.ORIGINS[1].label,/Stadion Kaharuddin/);
  for (const o of C.ORIGINS) {
    assert.ok(Number.isFinite(o.lat)&&Number.isFinite(o.lng));
    assert.ok(/^https:\/\//.test(o.source));
  }
});
test('Haversine nol untuk titik sama dan berbeda untuk tempat lain',()=>{
  close(E.haversineKm(0,0,0,0),0);
  assert.ok(E.haversineKm(C.ORIGINS[0].lat,C.ORIGINS[0].lng,shops[0].latitude,shops[0].longitude)>0);
});
test('Rekomendasi default memakai enam kriteria dengan tujuh kandidat',()=>{
  const res=E.rankShops(shops);
  assert.deepEqual(res.activeCriteria.map(c=>c.id),C.CRITERIA.map(c=>c.id));
  assert.equal(res.candidates.length,7);assert.equal(res.excluded.length,0);assert.equal(res.top3.length,3);
  close(res.weights.reduce((a,b)=>a+b,0),1);
});
test('Hasil skor sama dengan perkalian matriks manual Xw',()=>{
  const res=E.rankShops(shops);
  const product=M.matVec(res.featureMatrix,res.weights);
  res.candidates.forEach((entry,i)=>{
    close(product[i],entry.score);
    close(entry.contributions.reduce((a,b)=>a+b,0),entry.score);
  });
});
test('Top 3 berurutan dari skor terbesar',()=>{
  const res=E.rankShops(shops);
  for (let i=1;i<res.ranking.length;i++) assert.ok(res.ranking[i-1].score>=res.ranking[i].score-1e-12);
  assert.deepEqual(res.top3.map(x=>x.shop.coffee_shop_id),res.ranking.slice(0,3).map(x=>x.shop.coffee_shop_id));
});
test('Filter nama menemukan Lappo dan tidak menemukan nama lain',()=>{
  assert.deepEqual(E.filterShops(shops,{query:'Lappo'}).map(x=>x.shop.coffee_shop_id),['CS007']);
  assert.equal(E.filterShops(shops,{query:'tidak-ada-di-rumbai'}).length,0);
});
test('Filter harga dan fasilitas wajib bekerja pada nilai terisi',()=>{
  const res=E.filterShops(shops,{maxPrice:22000,requiredFacilities:['wifi']});
  assert.ok(res.length>0);
  assert.ok(res.every(x=>x.shop.avg_price_idr<=22000&&x.shop.wifi===1));
});
test('Anggaran ketat menghasilkan nol kandidat tanpa pelonggaran otomatis',()=>{
  const res=E.rankShops(shops,{maxPrice:10000});
  assert.equal(res.top3.length,0);assert.equal(res.excluded.length,7);
});
test('Skor berdasar preferensi tidak berubah akibat pemfilteran kandidat lain',()=>{
  const base=E.rankShops(shops), filtered=E.rankShops(shops,{maxPrice:24000});
  const a=base.candidates.find(x=>x.shop.coffee_shop_id==='CS001');
  const b=filtered.candidates.find(x=>x.shop.coffee_shop_id==='CS001');
  close(a.score,b.score);
  assert.deepEqual(base.anchors,filtered.anchors);
});
test('Data tidak lengkap tetap ditangani oleh algoritma menggunakan fixture terpisah',()=>{
  const fixture=fs.readFileSync(path.join(__dirname,'fixtures/coffee_shops.simulasi.csv'),'utf8');
  const demo=D.parseShops(fixture);
  const p={originId:'sim-1',preferredFacilities:[],atmosphere:'',priorities:{rating:0,reviews:1,distance:0,price:0,facilities:0,atmosphere:0}};
  const res=E.rankShops(demo,p);
  assert.ok(res.candidates.length>0);
  const f=demo.find(s=>s.coffee_shop_id==='CS006');
  assert.equal(f.public_rating,null);assert.equal(f.avg_price_idr,null);
});
test('Parser CSV tetap menolak nilai numeric salah dan kolom wajib hilang',()=>{
  assert.throws(()=>D.parseShops(shopText.replace('0.5690798','91.000')));
  assert.throws(()=>D.parseShops(shopText.replace('public_rating,','invalid_name,')));
  assert.throws(()=>D.parseCSV('a,b\n1,2,3'));
});
test('Loader HTTP membaca dua CSV dan mencatat rating simulasi',async()=>{
  const result=await D.loadDatasets({fetchImpl:async url=>({ok:true,text:async()=>url.includes('user_ratings')?ratingText:shopText})});
  assert.equal(result.shops.length,7);assert.equal(result.ratings.length,35);
  assert.ok(result.warnings.some(w=>/simulasi/.test(w)));
});
(async()=>{
  let passed=0;
  for (const {name,fn} of tests) {try {await fn();passed++;console.log('LULUS:',name)}catch(e){console.error('GAGAL:',name,e.message)}}
  console.log(`Hasil: ${passed}/${tests.length} pengujian lulus.`);
  if(passed!==tests.length)process.exitCode=1;
})();

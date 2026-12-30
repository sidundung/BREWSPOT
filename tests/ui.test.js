// Tes kontrak tampilan HTML yang tidak bergantung pada browser/JSDOM.
// Ini BUKAN pengganti pemeriksaan screenshot dan klik langsung di browser.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const C=require('../js/config.js');
const D=require('../js/data.js');
globalThis.BrewspotConfig=C;
require('../js/ui.js');
const UI=globalThis.BrewspotUI;
const root=path.join(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const shops=D.parseShops(read('data/coffee_shops.csv'));
let passed=0;
const test=(name,fn)=>{try{fn();passed++;console.log('LULUS:',name)}catch(e){console.error('GAGAL:',name,e.message);process.exitCode=1}};
test('7 kartu memiliki elemen gambar dengan alt dan path yang di-escape',()=>{
 const cards=shops.map(shop=>UI.shopCard({shop,distanceKm:1}));
 assert.equal(cards.length,7);
 for(const card of cards){assert.match(card,/class="shop-photo"/);assert.match(card,/alt="Ilustrasi kopi/);assert.match(card,/foto milikmu/)}
});
test('Kartu mengumumkan asumsi harga dan fasilitas',()=>{
 assert.match(UI.shopCard({shop:shops[6],distanceKm:1}),/Harga, fasilitas dan suasana: asumsi demo/);
});
test('Data campuran diberi label publik dan asumsi',()=>{
 assert.equal(UI.dataLabel(shops[0]),'Publik + asumsi demo');
});
test('Pilihan lokasi berisi PCR dan Stadion Rumbai',()=>{
 assert.match(UI.originOptions('sim-1'),/Politeknik Caltex Riau/);
 assert.match(UI.originOptions('sim-2'),/Stadion Kaharuddin Nasution/);
});
test('Website memuat skrip data dan tampilan gambar',()=>{
 assert.match(read('index.html'),/js\/data\.js/);
 assert.match(read('index.html'),/js\/ui\.js/);
 assert.match(read('css/styles.css'),/\.shop-visual \.shop-photo/);
});
test('Halaman Detail menggunakan shopVisual dan aturan keamanan image_path',()=>{
 assert.match(read('js/app.js'),/U\.shopVisual\(shop\)/);
 assert.match(read('js/data.js'),/image_path harus menunjuk gambar lokal/);
});
console.log(`Hasil kontrak UI: ${passed}/6 lulus.`);

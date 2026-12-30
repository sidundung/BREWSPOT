/* CSV sebagai sumber data utama. Nilai kosong tetap null, bukan nol. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./config.js'));
  } else {
    root.BrewspotData = factory(root.BrewspotConfig);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (config) {
  'use strict';
  if (!config) throw new Error('Konfigurasi BREWSPOT harus dimuat sebelum data.js.');

  const SHOP_COLUMNS = [
    'coffee_shop_id', 'name', 'address', 'latitude', 'longitude',
    'public_rating', 'public_review_count', 'avg_price_idr', 'price_sample_size',
    ...config.FACILITIES.map(item => item.id), 'atmosphere_tags', 'notes',
    'data_status', 'source_name', 'source_url', 'collected_at', 'generated_at'
  ];
  const RATING_COLUMNS = [
    'user_id', 'coffee_shop_id', 'rating', 'data_status', 'rated_at', 'generated_at'
  ];

  // State machine sederhana: koma/newline di dalam kutip bukan pemisah.
  function readCSVTable(text) {
    if (typeof text !== 'string') throw new TypeError('Isi CSV harus berupa teks.');
    const input = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    const records = [];
    let row = [], field = '', state = 'start', line = 1;
    const fail = message => { throw new Error(`CSV baris ${line}: ${message}`); };
    const endField = () => { row.push(field); field = ''; state = 'start'; };
    const endRow = () => {
      endField();
      if (!(row.length === 1 && row[0].trim() === '')) records.push(row);
      row = [];
    };

    for (let i = 0; i < input.length; i++) {
      const ch = input[i];
      if (state === 'quoted') {
        if (ch === '"') {
          if (input[i + 1] === '"') { field += '"'; i++; }
          else state = 'closed';
        } else {
          field += ch;
          if (ch === '\n') line++;
        }
      } else if (ch === ',') {
        endField();
      } else if (ch === '\n') {
        endRow(); line++;
      } else if (state === 'closed') {
        fail('setelah kutip penutup harus ada koma atau akhir baris.');
      } else if (ch === '"') {
        if (state !== 'start') fail('kutip harus berada pada awal sebuah sel.');
        state = 'quoted';
      } else {
        field += ch; state = 'plain';
      }
    }
    if (state === 'quoted') fail('kutip pembuka belum ditutup.');
    if (row.length > 0 || field !== '' || state === 'closed') endRow();
    if (records.length === 0) throw new Error('CSV kosong atau tidak mempunyai header.');

    const headers = records.shift().map(header => header.trim());
    if (headers.some(header => !header)) throw new Error('Header CSV tidak boleh kosong.');
    if (new Set(headers).size !== headers.length) throw new Error('Header CSV tidak boleh berulang.');
    const rows = records.map((values, index) => {
      if (values.length !== headers.length) {
        throw new Error(`CSV record ${index + 2}: ditemukan ${values.length} kolom; seharusnya ${headers.length}.`);
      }
      return Object.fromEntries(headers.map((header, j) => [header, values[j]]));
    });
    return { headers, rows };
  }

  function parseCSV(text) {
    return readCSVTable(text).rows;
  }

  function requireColumns(headers, expected, filename) {
    const missing = expected.filter(name => !headers.includes(name));
    if (missing.length) throw new Error(`${filename}: kolom wajib belum ada: ${missing.join(', ')}.`);
  }

  function optionalText(value) {
    const trimmed = value.trim();
    return trimmed === '' ? null : trimmed;
  }

  function requiredText(value, label) {
    const result = optionalText(value);
    if (result === null) throw new Error(`${label} tidak boleh kosong.`);
    return result;
  }

  function numberCell(value, label, { min = -Infinity, max = Infinity, integer = false } = {}) {
    if (value.trim() === '') return null;
    // Format eksplisit mencegah Number('') menghasilkan nol dan menolak 0xFF.
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value.trim())) {
      throw new Error(`${label} harus berupa angka dengan titik sebagai pemisah desimal.`);
    }
    const result = Number(value);
    if (!Number.isFinite(result) || result < min || result > max ||
        (integer && !Number.isSafeInteger(result))) {
      throw new Error(`${label} berada di luar rentang atau format angka yang diizinkan.`);
    }
    return result;
  }

  function dateCell(value, label) {
    const result = optionalText(value);
    if (result === null) return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/.exec(result);
    if (!match || !Number.isFinite(Date.parse(result))) {
      throw new Error(`${label} harus memakai tanggal ISO, misalnya 2026-12-30.`);
    }
    const day = new Date(`${match[1]}-${match[2]}-${match[3]}T00:00:00Z`);
    if (day.getUTCFullYear() !== Number(match[1]) || day.getUTCMonth() + 1 !== Number(match[2]) ||
        day.getUTCDate() !== Number(match[3])) throw new Error(`${label} bukan tanggal yang valid.`);
    return result;
  }

  function parseShops(text) {
    const { headers, rows } = readCSVTable(text);
    requireColumns(headers, SHOP_COLUMNS, 'coffee_shops.csv');
    if (rows.length === 0) throw new Error('coffee_shops.csv belum berisi coffee shop.');
    const ids = new Set();
    return rows.map((row, index) => {
      const label = `Coffee shop record ${index + 2}`;
      const shop = { ...row };
      for (const key of ['coffee_shop_id', 'name', 'address', 'data_status']) {
        shop[key] = requiredText(row[key], `${label}: ${key}`);
      }
      if (ids.has(shop.coffee_shop_id)) throw new Error(`ID coffee shop berulang: ${shop.coffee_shop_id}.`);
      ids.add(shop.coffee_shop_id);
      shop.latitude = numberCell(row.latitude, `${label}: latitude`, { min: -90, max: 90 });
      shop.longitude = numberCell(row.longitude, `${label}: longitude`, { min: -180, max: 180 });
      if ((shop.latitude === null) !== (shop.longitude === null)) {
        throw new Error(`${label}: latitude dan longitude harus terisi bersama atau sama-sama kosong.`);
      }
      shop.public_rating = numberCell(row.public_rating, `${label}: public_rating`, { min: 1, max: 5 });
      shop.public_review_count = numberCell(row.public_review_count, `${label}: public_review_count`, { min: 0, integer: true });
      if (shop.public_review_count === 0 && shop.public_rating !== null) {
        throw new Error(`${label}: rating publik tidak boleh terisi ketika jumlah ulasan diketahui nol.`);
      }
      shop.avg_price_idr = numberCell(row.avg_price_idr, `${label}: avg_price_idr`, { min: Number.MIN_VALUE });
      shop.price_sample_size = numberCell(row.price_sample_size, `${label}: price_sample_size`, { min: 1, integer: true });
      for (const facility of config.FACILITIES) {
        shop[facility.id] = numberCell(row[facility.id], `${label}: ${facility.id}`, { min: 0, max: 1, integer: true });
      }
      const atmosphere = optionalText(row.atmosphere_tags);
      shop.atmosphere_tags = atmosphere === null ? null : [...new Set(atmosphere.split(';').map(tag => tag.trim().toLowerCase()).filter(Boolean))];
      if (shop.atmosphere_tags && shop.atmosphere_tags.length === 0) shop.atmosphere_tags = null;
      for (const key of ['notes', 'source_name', 'source_url']) shop[key] = optionalText(row[key]);
      shop.coordinate_status = optionalText(row.coordinate_status ?? '');
      shop.photo_status = optionalText(row.photo_status ?? '');
      shop.image_path = optionalText(row.image_path ?? '');
      if (shop.image_path !== null && !/^assets\/(?:images|coffee-shops)\/[a-zA-Z0-9_.-]+\.(?:jpg|jpeg|png|webp|svg)$/i.test(shop.image_path)) {
        throw new Error(`${label}: image_path harus menunjuk gambar lokal di assets/images atau assets/coffee-shops.`);
      }

      if (shop.source_url !== null) {
        let url;
        try { url = new URL(shop.source_url); } catch { throw new Error(`${label}: URL sumber tidak valid.`); }
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error(`${label}: URL sumber harus HTTP atau HTTPS.`);
      }
      shop.collected_at = dateCell(row.collected_at, `${label}: collected_at`);
      shop.generated_at = dateCell(row.generated_at, `${label}: generated_at`);
      return shop;
    });
  }

  function shopIdsFrom(shops) {
    if (!Array.isArray(shops)) throw new TypeError('Daftar coffee shop harus berupa array.');
    const ids = shops.map(shop => {
      if (!shop || typeof shop.coffee_shop_id !== 'string' || !shop.coffee_shop_id) {
        throw new Error('Setiap profil harus memiliki coffee_shop_id.');
      }
      return shop.coffee_shop_id;
    });
    if (new Set(ids).size !== ids.length) throw new Error('Daftar coffee shop memiliki ID berulang.');
    return ids;
  }

  function parseRatings(text, shops) {
    const { headers, rows } = readCSVTable(text);
    requireColumns(headers, RATING_COLUMNS, 'user_ratings.csv');
    const knownShops = new Set(shopIdsFrom(shops));
    const pairs = new Set();
    return rows.map((row, index) => {
      const label = `Rating record ${index + 2}`;
      const rating = { ...row };
      for (const key of ['user_id', 'coffee_shop_id', 'data_status']) {
        rating[key] = requiredText(row[key], `${label}: ${key}`);
      }
      if (!knownShops.has(rating.coffee_shop_id)) throw new Error(`${label}: coffee shop ${rating.coffee_shop_id} tidak ditemukan.`);
      const pair = JSON.stringify([rating.user_id, rating.coffee_shop_id]);
      if (pairs.has(pair)) throw new Error(`${label}: pasangan pengguna–coffee shop berulang.`);
      pairs.add(pair);
      rating.rating = numberCell(row.rating, `${label}: rating`, { min: 1, max: 5 });
      if (rating.rating === null) throw new Error(`${label}: baris penilaian harus mempunyai rating. Hapus baris jika belum dinilai.`);
      rating.rated_at = dateCell(row.rated_at, `${label}: rated_at`);
      rating.generated_at = dateCell(row.generated_at, `${label}: generated_at`);
      return rating;
    });
  }

  async function loadDatasets({ shopsUrl = config.SHOPS_URL, ratingsUrl = config.RATINGS_URL,
    fetchImpl = globalThis.fetch } = {}) {
    if (typeof fetchImpl !== 'function') throw new Error('Browser ini belum menyediakan fetch untuk membaca CSV.');
    const read = async (url) => {
      let response;
      try { response = await fetchImpl(url); }
      catch { throw new Error(`Dataset ${url} belum dapat dibaca. Jalankan website melalui server lokal, lalu coba lagi.`); }
      if (!response.ok) throw new Error(`Dataset ${url} gagal dimuat (HTTP ${response.status}). Periksa lokasi file CSV.`);
      return response.text();
    };
    const [shopText, ratingText] = await Promise.all([read(shopsUrl), read(ratingsUrl)]);
    const shops = parseShops(shopText);
    const ratings = parseRatings(ratingText, shops);
    const warnings = [];
    if (shops.some(shop => shop.data_status === 'simulasi') || ratings.some(rating => rating.data_status === 'simulasi')) {
      warnings.push('Dataset memuat data simulasi akademik, bukan hasil survei tempat nyata.');
    }
    const partial = shops.filter(shop => shop.public_rating === null || shop.avg_price_idr === null).length;
    if (partial) warnings.push(`${partial} profil belum memiliki rating publik atau harga; kelayakan skor bergantung pada kriteria aktif.`);
    return { shops, ratings, warnings };
  }

  function validateRatingList(ratings, shopIds) {
    if (!Array.isArray(ratings)) throw new TypeError('Daftar rating harus berupa array.');
    const seen = new Set();
    for (const rating of ratings) {
      if (!rating || typeof rating.user_id !== 'string' || !rating.user_id.trim() ||
          typeof rating.coffee_shop_id !== 'string' || !rating.coffee_shop_id.trim() ||
          typeof rating.rating !== 'number' || !Number.isFinite(rating.rating) || rating.rating < 1 || rating.rating > 5) {
        throw new Error('Penilaian harus mempunyai pengguna, coffee shop, dan rating numerik 1–5.');
      }
      if (shopIds && !shopIds.has(rating.coffee_shop_id)) throw new Error('Rating merujuk coffee shop yang tidak ditemukan.');
      const pair = JSON.stringify([rating.user_id, rating.coffee_shop_id]);
      if (seen.has(pair)) throw new Error('Pasangan pengguna–coffee shop tidak boleh berulang.');
      seen.add(pair);
    }
  }

  function buildRatingMatrix(shops, ratings) {
    const shopIds = shopIdsFrom(shops);
    validateRatingList(ratings, new Set(shopIds));
    const users = [...new Set(ratings.map(rating => rating.user_id))].sort();
    const userIndex = new Map(users.map((id, i) => [id, i]));
    const shopIndex = new Map(shopIds.map((id, i) => [id, i]));
    const values = users.map(() => shopIds.map(() => null));
    const mask = users.map(() => shopIds.map(() => 0));
    for (const rating of ratings) {
      const i = userIndex.get(rating.user_id);
      const j = shopIndex.get(rating.coffee_shop_id);
      values[i][j] = rating.rating;
      mask[i][j] = 1;
    }
    return { users, shopIds, values, mask,
      counts: { observed: ratings.length, missing: users.length * shopIds.length - ratings.length } };
  }

  function shopRatingSummary(shopId, ratings) {
    validateRatingList(ratings);
    const relevant = ratings.filter(rating => rating.coffee_shop_id === shopId);
    let sum = 0;
    for (const rating of relevant) sum += rating.rating;
    return { mean: relevant.length ? sum / relevant.length : null, count: relevant.length };
  }

  return Object.freeze({ parseCSV, parseShops, parseRatings, loadDatasets,
    buildRatingMatrix, shopRatingSummary });
});

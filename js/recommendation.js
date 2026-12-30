/* Mesin rekomendasi: filter wajib → normalisasi → matriks manual Xw. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./config.js'), require('./brewspot_math.js'));
  } else {
    root.BrewspotEngine = factory(root.BrewspotConfig, root.BrewspotMath);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (config, math) {
  'use strict';
  if (!config || !math) throw new Error('Muat konfigurasi dan modul matriks sebelum recommendation.js.');

  const knownNumber = value => typeof value === 'number' && Number.isFinite(value);
  const clamp = value => Math.max(0, Math.min(1, value));
  const money = value => new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', maximumFractionDigits: 0
  }).format(value);
  const facilityLabels = Object.fromEntries(config.FACILITIES.map(facility => [facility.id, facility.label]));

  function numericInput(value, label, { min = 0, max = Infinity, optional = false } = {}) {
    if (optional && (value === null || value === undefined || value === '')) return null;
    let number = value;
    if (typeof number === 'string' && number.trim() !== '' &&
        /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(number.trim())) number = Number(number);
    if (!knownNumber(number) || number < min || number > max) throw new Error(`${label} harus berupa angka antara ${min} dan ${max === Infinity ? 'batas angka yang valid' : max}.`);
    return number;
  }

  function facilityList(value, label) {
    if (!Array.isArray(value) || value.some(id => typeof id !== 'string' || !Object.hasOwn(facilityLabels, id))) {
      throw new Error(`${label} harus berisi fasilitas yang tersedia pada pilihan form.`);
    }
    return [...new Set(value)];
  }

  function getOrigin(originId) {
    const origin = config.ORIGINS.find(item => item.id === originId);
    if (!origin) throw new Error('Titik acuan tidak ditemukan. Pilih titik acuan yang tersedia.');
    return { ...origin };
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    for (const [value, limit, name] of [[lat1, 90, 'Latitude awal'], [lat2, 90, 'Latitude tujuan'],
      [lng1, 180, 'Longitude awal'], [lng2, 180, 'Longitude tujuan']]) {
      if (!knownNumber(value) || value < -limit || value > limit) throw new Error(`${name} tidak valid.`);
    }
    const radians = degrees => degrees * Math.PI / 180;
    const dLat = radians(lat2 - lat1), dLng = radians(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLng / 2) ** 2;
    const bounded = clamp(a);
    return config.EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(bounded), Math.sqrt(1 - bounded));
  }

  function normalizePreferences(input = {}) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Preferensi harus berupa object.');
    const defaults = config.DEFAULT_PREFERENCES;
    const merged = { ...defaults, ...input };
    const originId = merged.originId;
    getOrigin(originId);
    const atmosphere = merged.atmosphere === null ? '' : merged.atmosphere;
    if (typeof atmosphere !== 'string' || (atmosphere !== '' && !config.ATMOSPHERES.includes(atmosphere))) {
      throw new Error('Pilih suasana yang tersedia atau kosongkan preferensi suasana.');
    }
    if (input.priorities !== undefined && (!input.priorities || typeof input.priorities !== 'object' || Array.isArray(input.priorities))) {
      throw new TypeError('Prioritas harus berupa object dengan enam nama kriteria.');
    }
    const suppliedPriorities = input.priorities || {};
    if (Object.keys(suppliedPriorities).some(id => !config.CRITERIA.some(criterion => criterion.id === id))) {
      throw new Error('Nama kriteria prioritas tidak dikenali.');
    }
    const priorities = {};
    for (const criterion of config.CRITERIA) {
      priorities[criterion.id] = numericInput(
        suppliedPriorities[criterion.id] === undefined ? defaults.priorities[criterion.id] : suppliedPriorities[criterion.id],
        `Prioritas ${criterion.label}`
      );
    }
    return {
      originId, maxPrice: numericInput(merged.maxPrice, 'Batas harga', { optional: true }),
      maxDistance: numericInput(merged.maxDistance, 'Batas jarak', { optional: true }),
      minRating: numericInput(merged.minRating, 'Rating minimum', { optional: true, max: 5 }),
      requiredFacilities: facilityList(merged.requiredFacilities, 'Fasilitas wajib'),
      preferredFacilities: facilityList(merged.preferredFacilities, 'Fasilitas pilihan'),
      atmosphere, priorities
    };
  }

  function distanceFor(shop, origin) {
    return knownNumber(shop.latitude) && knownNumber(shop.longitude)
      ? haversineKm(origin.lat, origin.lng, shop.latitude, shop.longitude) : null;
  }

  function hardFilterReasons(shop, distanceKm, preferences, atmosphereIsRequired = false) {
    const reasonCodes = [], reasonDetails = [];
    const add = (code, detail) => { reasonCodes.push(code); reasonDetails.push(detail); };
    if (preferences.maxPrice !== null) {
      if (!knownNumber(shop.avg_price_idr)) add('missing_price', 'Harga rata-rata belum diketahui untuk memeriksa batas anggaran.');
      else if (shop.avg_price_idr > preferences.maxPrice) add('budget', `Harga rata-rata ${money(shop.avg_price_idr)} melebihi anggaran ${money(preferences.maxPrice)}.`);
    }
    if (preferences.maxDistance !== null) {
      if (distanceKm === null) add('missing_distance', 'Koordinat belum diketahui untuk memeriksa batas jarak.');
      else if (distanceKm > preferences.maxDistance + 1e-12) add('radius', 'Jarak geografis melebihi batas yang dipilih.');
    }
    if (preferences.minRating !== null) {
      if (!knownNumber(shop.public_rating)) add('missing_rating', 'Rating publik belum diketahui untuk memeriksa rating minimum.');
      else if (shop.public_rating < preferences.minRating) add('rating_minimum', 'Rating publik di bawah batas minimum.');
    }
    for (const id of preferences.requiredFacilities) {
      if (shop[id] !== 0 && shop[id] !== 1) add(`missing_facility_${id}`, `Ketersediaan ${facilityLabels[id]} belum diketahui.`);
      else if (shop[id] === 0) add(`required_${id}`, `${facilityLabels[id]} yang diwajibkan tidak tersedia.`);
    }
    if (atmosphereIsRequired && preferences.atmosphere) {
      if (!Array.isArray(shop.atmosphere_tags)) add('missing_atmosphere', 'Data suasana belum diketahui.');
      else if (!shop.atmosphere_tags.includes(preferences.atmosphere)) add('atmosphere_filter', 'Suasana tidak sesuai filter.');
    }
    return { reasonCodes, reasonDetails };
  }

  function requireShopArray(shops) {
    if (!Array.isArray(shops) || shops.some(shop => !shop || typeof shop.coffee_shop_id !== 'string')) {
      throw new TypeError('Data coffee shop harus berupa array profil yang sudah divalidasi.');
    }
    if (new Set(shops.map(shop => shop.coffee_shop_id)).size !== shops.length) {
      throw new Error('ID coffee shop tidak boleh berulang.');
    }
  }

  function compareNullable(a, b, direction = 1) {
    if (!knownNumber(a)) return knownNumber(b) ? 1 : 0;
    if (!knownNumber(b)) return -1;
    return direction * (a - b);
  }

  function compareId(a, b) {
    return a.shop.coffee_shop_id < b.shop.coffee_shop_id ? -1 : a.shop.coffee_shop_id > b.shop.coffee_shop_id ? 1 : 0;
  }

  function filterShops(shops, filters = {}) {
    requireShopArray(shops);
    if (!filters || typeof filters !== 'object' || Array.isArray(filters)) throw new TypeError('Filter harus berupa object.');
    const preferences = normalizePreferences({
      originId: filters.originId === undefined ? config.DEFAULT_PREFERENCES.originId : filters.originId,
      maxPrice: filters.maxPrice === undefined ? null : filters.maxPrice,
      maxDistance: filters.maxDistance === undefined ? null : filters.maxDistance,
      minRating: filters.minRating === undefined ? null : filters.minRating,
      requiredFacilities: filters.requiredFacilities === undefined ? [] : filters.requiredFacilities,
      atmosphere: filters.atmosphere === undefined ? '' : filters.atmosphere
    });
    const query = filters.query === undefined ? '' : filters.query;
    if (typeof query !== 'string') throw new TypeError('Pencarian harus berupa teks.');
    const sort = filters.sort === undefined ? 'name' : filters.sort;
    if (!['name', 'distance', 'price', 'rating'].includes(sort)) throw new Error('Pilihan pengurutan tidak dikenal.');
    const origin = getOrigin(preferences.originId);
    const needle = query.trim().toLocaleLowerCase('id');
    const items = shops.map(shop => ({ shop, distanceKm: distanceFor(shop, origin) })).filter(item => {
      const haystack = `${item.shop.name || ''} ${item.shop.address || ''}`.toLocaleLowerCase('id');
      return haystack.includes(needle) && hardFilterReasons(item.shop, item.distanceKm, preferences, true).reasonCodes.length === 0;
    });
    items.sort((a, b) => {
      let difference = 0;
      if (sort === 'distance') difference = compareNullable(a.distanceKm, b.distanceKm);
      else if (sort === 'price') difference = compareNullable(a.shop.avg_price_idr, b.shop.avg_price_idr);
      else if (sort === 'rating') difference = compareNullable(a.shop.public_rating, b.shop.public_rating, -1);
      else difference = a.shop.name.localeCompare(b.shop.name, 'id', { sensitivity: 'base' });
      return difference || compareId(a, b);
    });
    return items;
  }

  function datasetAnchors(shops) {
    const prices = shops.map(shop => shop.avg_price_idr).filter(knownNumber);
    const reviews = shops.map(shop => shop.public_review_count).filter(knownNumber);
    return {
      minPrice: prices.length ? Math.min(...prices) : null,
      maxPrice: prices.length ? Math.max(...prices) : null,
      maxReviews: reviews.length ? Math.max(...reviews) : null,
      distanceScaleKm: config.DISTANCE_SCALE_KM
    };
  }

  function profileFeature(shop, distanceKm, criterion, preferences, anchors) {
    if (criterion === 'rating') return [knownNumber(shop.public_rating) ? shop.public_rating / 5 : null, shop.public_rating];
    if (criterion === 'reviews') {
      const raw = shop.public_review_count;
      return [knownNumber(raw) && anchors.maxReviews !== null ? (anchors.maxReviews === 0 ? 0 : raw / anchors.maxReviews) : null, raw];
    }
    if (criterion === 'distance') return [distanceKm === null ? null : clamp(1 - distanceKm / anchors.distanceScaleKm), distanceKm];
    if (criterion === 'price') {
      const raw = shop.avg_price_idr;
      const value = !knownNumber(raw) || anchors.minPrice === null ? null : anchors.minPrice === anchors.maxPrice ? 1
        : (anchors.maxPrice - raw) / (anchors.maxPrice - anchors.minPrice);
      return [value, raw];
    }
    if (criterion === 'facilities') {
      const requested = preferences.preferredFacilities;
      if (requested.some(id => shop[id] !== 0 && shop[id] !== 1)) return [null, null];
      const count = requested.filter(id => shop[id] === 1).length;
      return [count / requested.length, `${count}/${requested.length}`];
    }
    const tags = shop.atmosphere_tags;
    return [Array.isArray(tags) ? (tags.includes(preferences.atmosphere) ? 1 : 0) : null,
      Array.isArray(tags) ? tags.join(', ') : null];
  }

  function explainCandidate(candidate, activeCriteria, preferences) {
    const { shop, distanceKm, contributions } = candidate;
    const explanations = [];
    if (preferences.maxPrice !== null) explanations.push(`Rata-rata harga ${money(shop.avg_price_idr)} memenuhi batas anggaran.`);
    if (preferences.requiredFacilities.length) explanations.push(`Memenuhi fasilitas wajib: ${preferences.requiredFacilities.map(id => facilityLabels[id]).join(', ')}.`);
    if (preferences.maxDistance !== null) explanations.push(`Jarak geografis ${distanceKm.toFixed(2)} km memenuhi batas yang dipilih.`);
    const order = contributions.map((contribution, index) => ({ contribution, index })).sort((a, b) => b.contribution - a.contribution);
    for (const entry of order) {
      if (explanations.length >= 3 || entry.contribution <= 0) continue;
      const criterion = activeCriteria[entry.index];
      let reason;
      if (criterion.id === 'rating') reason = `Rating publik ${shop.public_rating.toFixed(1)}/5 menyumbang ${(entry.contribution * 100).toFixed(1)} poin.`;
      else if (criterion.id === 'reviews') reason = `${shop.public_review_count} ulasan publik menyumbang ${(entry.contribution * 100).toFixed(1)} poin; jumlah ulasan bukan jaminan kualitas.`;
      else if (criterion.id === 'distance') reason = `Berjarak ${distanceKm.toFixed(2)} km secara geografis dari titik acuan pilihan.`;
      else if (criterion.id === 'price') reason = `Harga rata-rata ${money(shop.avg_price_idr)} memberi ${(entry.contribution * 100).toFixed(1)} poin keterjangkauan.`;
      else if (criterion.id === 'facilities') {
        const matches = preferences.preferredFacilities.filter(id => shop[id] === 1);
        reason = `${matches.length}/${preferences.preferredFacilities.length} fasilitas pilihan tersedia: ${matches.map(id => facilityLabels[id]).join(', ')}.`;
      } else reason = `Memiliki tag suasana ${preferences.atmosphere} yang dipilih.`;
      if (!explanations.includes(reason)) explanations.push(reason);
    }
    if (explanations.length === 0) explanations.push('Memenuhi syarat pencarian; nilai kecocokan pada kriteria aktif masih rendah.');
    return explanations.slice(0, 3);
  }

  function rankShops(shops, input = {}) {
    requireShopArray(shops);
    const preferences = normalizePreferences(input);
    const origin = getOrigin(preferences.originId);
    const anchors = datasetAnchors(shops);
    const activeCriteria = config.CRITERIA.filter(criterion => preferences.priorities[criterion.id] > 0
      && (criterion.id !== 'facilities' || preferences.preferredFacilities.length > 0)
      && (criterion.id !== 'atmosphere' || preferences.atmosphere !== '')).map(criterion => ({ ...criterion }));
    if (activeCriteria.length === 0) throw new Error('Pilih minimal satu kriteria aktif. Fasilitas dan suasana memerlukan pilihan yang sesuai.');
    const priorities = activeCriteria.map(criterion => preferences.priorities[criterion.id]);
    let weights = math.normalizeWeights(priorities);
    const candidates = [], excluded = [];
    for (const shop of shops) {
      const distanceKm = distanceFor(shop, origin);
      const reasons = hardFilterReasons(shop, distanceKm, preferences);
      if (reasons.reasonCodes.length) { excluded.push({ shop, ...reasons }); continue; }
      const features = [], rawValues = [];
      for (const criterion of activeCriteria) {
        const [feature, raw] = profileFeature(shop, distanceKm, criterion.id, preferences, anchors);
        if (feature === null || !knownNumber(feature)) {
          reasons.reasonCodes.push(`missing_${criterion.id}`);
          reasons.reasonDetails.push(`Data ${criterion.label.toLowerCase()} belum lengkap untuk menghitung skor.`);
        }
        features.push(feature); rawValues.push(raw);
      }
      if (reasons.reasonCodes.length) { excluded.push({ shop, ...reasons }); continue; }
      candidates.push({ shop, distanceKm, features, rawValues, score: null, contributions: [], reasons: [] });
    }
    const featureMatrix = candidates.map(candidate => candidate.features.slice());
    if (candidates.length) {
      // Semua aritmetika skor/kontribusi menggunakan modul manual tahap sebelumnya.
      const calculated = math.scoreRecommendations(featureMatrix, priorities);
      weights = calculated.weights;
      for (let i = 0; i < candidates.length; i++) {
        candidates[i].score = calculated.scores[i];
        candidates[i].contributions = calculated.contributions[i].slice();
        candidates[i].reasons = explainCandidate(candidates[i], activeCriteria, preferences);
      }
    }
    const ranking = candidates.slice().sort((a, b) => {
      const difference = b.score - a.score;
      if (Math.abs(difference) > 1e-12) return difference;
      return compareNullable(a.distanceKm, b.distanceKm) || compareId(a, b);
    });
    return { preferences, activeCriteria, weights, candidates, ranking, top3: ranking.slice(0, 3),
      excluded, featureMatrix, anchors };
  }

  return Object.freeze({ haversineKm, getOrigin, normalizePreferences, filterShops, rankShops });
});

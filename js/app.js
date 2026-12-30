/* Lima halaman logis memakai hash routing agar berjalan pada server statis lokal. */
(function (root) {
  'use strict';
  const C = root.BrewspotConfig;
  const D = root.BrewspotData;
  const E = root.BrewspotEngine;
  const U = root.BrewspotUI;
  const esc = U.escapeHTML;
  const main = document.getElementById('main-content');
  const announce = document.getElementById('app-announcement');
  const clone = value => JSON.parse(JSON.stringify(value));
  const newExplore = originId => ({ query: '', maxPrice: null, maxDistance: null, minRating: null, requiredFacilities: [], atmosphere: '', originId: originId || 'sim-1', sort: 'name', mode: 'list', selectedId: null, contextIds: null });
  const state = { shops: [], ratings: [], draft: clone(C.DEFAULT_PREFERENCES), result: null, dirty: false, explore: newExplore(), ready: false, route: null, routeKey: '', scrolls: {} };
  let mapHandle = null;
  let mapObserver = null;
  let searchTimer = null;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  function currentRoute() {
    const raw = location.hash.replace(/^#/, '') || '/';
    const [path, query = ''] = raw.split('?');
    const parts = path.split('/').filter(Boolean);
    return { page: parts[0] || 'home', id: parts[1] ? decodeURIComponent(parts[1]) : null, params: new URLSearchParams(query), key: raw };
  }
  function setAnnouncement(text) { announce.textContent = text; }
  function entryFor(shop, originId = state.draft.originId) {
    const origin = E.getOrigin(originId);
    return { shop, distanceKm: shop.latitude === null || shop.longitude === null ? null : E.haversineKm(origin.lat, origin.lng, shop.latitude, shop.longitude) };
  }
  function cleanupPage() {
    if (mapHandle) mapHandle.destroy();
    if (mapObserver) mapObserver.disconnect();
    mapHandle = null; mapObserver = null;
    clearTimeout(searchTimer);
    if (root.BrewspotMatrixPage) root.BrewspotMatrixPage.destroy();
  }
  function route() {
    if (!state.ready) return;
    if (state.routeKey) state.scrolls[state.routeKey] = window.scrollY;
    cleanupPage();
    try { state.route = currentRoute(); } catch { state.route = { page: 'unknown', params: new URLSearchParams(), key: '/unknown' }; }
    state.routeKey = state.route.key;
    const page = state.route.page;
    const requestedFrom = state.route.params.get('from');
    const active = page === 'detail' ? (['recommendations', 'explore', 'matrix'].includes(requestedFrom) ? requestedFrom : 'explore') : page;
    document.querySelectorAll('[data-nav]').forEach(link => {
      const isActive = link.dataset.nav === active;
      link.classList.toggle('is-active', isActive);
      if (isActive) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
    });
    if (page === 'home') renderHome();
    else if (page === 'recommendations') renderRecommendations();
    else if (page === 'explore') renderExplore();
    else if (page === 'detail') renderDetail(state.route.id);
    else if (page === 'matrix') root.BrewspotMatrixPage.render(main, { recommendation: state.result, shops: state.shops, ratings: state.ratings });
    else main.innerHTML = '<section class="page empty-state"><h1>Halaman tidak ditemukan</h1><p>Pilih halaman dari navigasi BREWSPOT.</p><a class="button button-primary" href="#/">Kembali ke beranda</a></section>';
    const title = main.querySelector('h1');
    document.title = (title ? title.textContent : 'Temukan tempat yang cocok') + ' — BREWSPOT';
    requestAnimationFrame(() => {
      window.scrollTo(0, state.scrolls[state.routeKey] || 0);
      main.focus({ preventScroll: true });
      if (page === 'explore') ensureExploreMap();
    });
  }
  function navigate(hash) { if (location.hash === hash) route(); else location.hash = hash; }

  function renderHome() {
    main.innerHTML = `<section class="page home-page">
      <header class="hero home-hero">
        <div class="hero-content">
          <p class="eyebrow">RUMBAI, PEKANBARU</p>
          <h1>Temukan tempat.<br>Nikmati momennya.</h1>
          <p class="lead">Dari tugas kuliah sampai cerita panjang bersama teman. Temukan coffee shop yang pas dengan rencanamu.</p>
          <div class="hero-proof"><span><strong>${state.shops.length}</strong> coffee shop</span><span><strong>${C.CRITERIA.length}</strong> kriteria pilihan</span><span>Skor yang bisa kamu telusuri</span></div>
        </div>
      </header>
      <section class="home-intents" aria-label="Pilih kebutuhan kunjungan">
        <div class="intent-grid">
          <article class="intent-card">
            <span class="intent-icon">${U.icon('book')}</span>
            <h2>Ruang untuk fokus.</h2>
            <p>Susun prioritas untuk mengerjakan tugas. Periksa Wi-Fi, stopkontak, dan suasana sebelum memilih.</p>
            <button class="button button-primary intent-action" type="button" data-preset="belajar">Cari tempat belajar ${U.icon('arrow')}</button>
          </article>
          <article class="intent-card">
            <span class="intent-icon">${U.icon('leaf')}</span>
            <h2>Waktunya ambil jeda.</h2>
            <p>Sisihkan waktu untuk diri sendiri. Bandingkan pilihan tempat untuk menikmati secangkir kopi.</p>
            <button class="button button-primary intent-action" type="button" data-preset="santai">Temukan tempat santai ${U.icon('arrow')}</button>
          </article>
          <article class="intent-card">
            <span class="intent-icon">${U.icon('people')}</span>
            <h2>Tempat bertukar cerita.</h2>
            <p>Dari obrolan ringan sampai ide baru. Kenali lokasi dan periksa kebutuhan pertemuanmu.</p>
            <button class="button button-primary intent-action" type="button" data-preset="diskusi">Rencanakan pertemuan ${U.icon('arrow')}</button>
          </article>
        </div>
      </section>
      <section class="home-search section-space" aria-labelledby="quick-search-title">
        <div class="section-heading"><div><p class="eyebrow">MULAI DARI PILIHANMU</p><h2 id="quick-search-title">Sudah punya rencana?</h2></div><p class="muted">Pilih titik acuan dan kebutuhanmu untuk mulai membandingkan.</p></div>
        <form id="quick-form" class="quick-search" aria-label="Mulai pencarian"><div class="field"><label for="quick-origin">Mulai dari mana?</label><select id="quick-origin" name="originId">${U.originOptions(state.draft.originId)}</select></div><div class="field"><label for="quick-intent">Rencana hari ini</label><select id="quick-intent" name="intent"><option value="belajar">Mengerjakan tugas</option><option value="santai">Bersantai</option><option value="diskusi">Bertemu teman</option></select></div><button class="button button-primary" type="submit">Temukan tempat ${U.icon('search')}</button></form>
      </section>
      <section class="section-space"><div class="section-heading"><div><p class="eyebrow">KENALI PILIHANNYA</p><h2>Kenali coffee shop di Rumbai.</h2></div><a class="text-link" href="#/explore">Jelajahi ${state.shops.length} tempat ${U.icon('arrow')}</a></div><div class="catalog-grid">${state.shops.slice(0, 3).map(shop => U.shopCard(entryFor(shop, state.explore.originId), { from: 'explore' })).join('')}</div><p class="muted section-note">Nama, alamat, dan rating publik merujuk listing coffee shop di Rumbai. Harga, fasilitas, suasana, dan sebagian titik peta adalah asumsi demonstrasi, bukan data lapangan.</p></section>
      <section class="section-space"><div class="section-heading"><div><p class="eyebrow">PILIH DENGAN LEBIH MUDAH</p><h2>Tiga langkah menuju tempatmu.</h2></div></div><div class="steps-grid"><article class="step-card"><span class="step-number">01</span><h3>Tentukan kebutuhan</h3><p>Pilih titik acuan, anggaran, fasilitas, dan suasana.</p></article><article class="step-card"><span class="step-number">02</span><h3>Atur yang penting</h3><p>Beri prioritas pada kriteria yang paling sesuai untukmu.</p></article><article class="step-card"><span class="step-number">03</span><h3>Bandingkan Top 3</h3><p>Lihat alasan kecocokan dan telusuri asal setiap skor.</p></article></div></section>
      <section class="panel transparency-panel section-space"><div><p class="eyebrow">DI BALIK REKOMENDASI</p><h2>Setiap skor punya penjelasan.</h2><p class="muted">Lihat bagaimana data, bobot pilihan, dan operasi matriks manual membentuk rekomendasi.</p></div><a class="button button-secondary" href="#/matrix">Lihat perhitungannya ${U.icon('grid')}</a></section>
    </section>`;
  }

  function preferenceForm() {
    const p = state.draft;
    const required = p.requiredFacilities.length > 0;
    return `<form id="preference-form" class="panel preferences-panel"><div class="section-heading"><h2>Pilihanmu</h2><span class="tag">Personal</span></div><p class="data-note">Pengaturan awal memakai enam kriteria. Harga, fasilitas, dan suasana berasal dari asumsi latihan, bukan survei tempat.</p>
      <div class="field"><label for="rec-origin">Titik acuan</label><select id="rec-origin" name="originId">${U.originOptions(p.originId)}</select><small>Titik acuan lokasi dikenal di Rumbai; koordinat adalah perkiraan peta, bukan pintu masuk pasti.</small></div>
      <div class="field-row"><div class="field"><label for="rec-price">Harga rata-rata maksimal</label><input id="rec-price" name="maxPrice" type="number" min="0" step="1000" placeholder="Tanpa batas" value="${p.maxPrice ?? ''}"><small>Rupiah per minuman acuan.</small></div><div class="field"><label for="rec-distance">Jarak maksimal</label><input id="rec-distance" name="maxDistance" type="number" min="0" step="0.1" placeholder="Tanpa batas" value="${p.maxDistance ?? ''}"><small>Km geografis, bukan jarak jalan.</small></div></div>
      <fieldset class="field"><legend>Fasilitas yang diinginkan</legend><div class="check-grid">${U.facilityInputs('preferredFacilities', p.preferredFacilities, 'rec-fac')}</div><label class="check-option required-toggle"><input type="checkbox" name="requireAllFacilities"${required ? ' checked' : ''}><span>Semua fasilitas pilihan harus tersedia</span></label><small>Fasilitas pada dataset latihan diisi sebagai asumsi. Jika tidak wajib, fasilitas memengaruhi skor saat prioritas diaktifkan.</small></fieldset>
      <div class="field"><label for="rec-atmosphere">Suasana yang disukai</label><select id="rec-atmosphere" name="atmosphere">${U.atmosphereOptions(p.atmosphere)}</select><small>Suasana memengaruhi skor ketika prioritas Suasana diaktifkan; bukan syarat wajib.</small></div>
      <details class="details-panel priority-panel"><summary>Atur prioritas <span>6 kriteria</span></summary><div class="details-body"><p class="muted">Abaikan = 0, rendah = 1, sedang = 2, tinggi = 3. Bobot aktif dinormalisasi otomatis.</p>${C.CRITERIA.map(c => `<div class="field priority-field"><label for="priority-${c.id}">${c.label}</label><select id="priority-${c.id}" name="priority-${c.id}">${['Abaikan', 'Rendah', 'Sedang', 'Tinggi'].map((label, i) => `<option value="${i}"${p.priorities[c.id] === i ? ' selected' : ''}>${label}</option>`).join('')}</select></div>`).join('')}<small>Fasilitas/suasana tanpa pilihan otomatis tidak menjadi kriteria aktif. Jumlah ulasan bukan jaminan kualitas.</small></div></details>
      <p id="preference-error" class="inline-error" role="alert" hidden></p><div class="form-actions"><button class="button button-primary" type="submit">${state.result ? 'Perbarui rekomendasi' : 'Tampilkan rekomendasi'} ${U.icon('arrow')}</button><button class="button button-ghost" type="button" data-action="reset-preferences">Reset pilihan</button></div></form>`;
  }
  function renderRecommendations() {
    main.innerHTML = `<section class="page"><div class="page-heading"><p class="eyebrow">DIBUAT UNTUK PILIHANMU</p><h1>Temukan tempat yang cocok.</h1><p class="lead">Tentukan kebutuhanmu. Kami membandingkan data dan menampilkan hingga tiga pilihan yang memenuhi syarat.</p></div><div class="recommendation-layout">${preferenceForm()}<section class="results-panel" aria-labelledby="results-heading"><div id="recommendation-results"></div></section></div></section>`;
    renderRecommendationResults();
  }
  function preferenceChips(p) {
    const chips = [E.getOrigin(p.originId).label];
    if (p.maxPrice !== null) chips.push('Maks. ' + U.money(p.maxPrice));
    if (p.maxDistance !== null) chips.push('Maks. ' + U.number(p.maxDistance) + ' km');
    if (p.requiredFacilities.length) chips.push('Wajib: ' + C.FACILITIES.filter(f => p.requiredFacilities.includes(f.id)).map(f => f.label).join(', '));
    if (p.atmosphere) chips.push('Preferensi: ' + p.atmosphere);
    return chips.map(text => `<span class="chip">${esc(text)}</span>`).join('');
  }
  function renderRecommendationResults() {
    const target = document.getElementById('recommendation-results');
    if (!target) return;
    const r = state.result;
    if (!r) {
      target.innerHTML = `<div class="empty-state preference-empty">${U.icon('cup')}<p class="eyebrow">PILIHANMU, TITIK AWALNYA</p><h2 id="results-heading" tabindex="-1">Coffee shop berikutnya dimulai di sini.</h2><p>Atur kebutuhan pada form, lalu tampilkan rekomendasi. Alasan dan kontribusi setiap kriteria akan ikut ditampilkan.</p><div class="chip-list"><span class="tag">Hingga 3 pilihan</span><span class="tag">6 kriteria</span><span class="tag">Skor transparan</span></div></div>`;
      return;
    }
    const dirty = state.dirty ? '<div class="notice">Pilihan berubah. Hasil di bawah masih memakai pengaturan terakhir. Tekan <strong>Perbarui rekomendasi</strong> untuk menghitung ulang.</div>' : '';
    target.innerHTML = `${dirty}<div class="section-heading"><div><p class="eyebrow">HASIL PERHITUNGANMU</p><h2 id="results-heading" tabindex="-1">${r.top3.length ? 'Rekomendasi untuk pilihanmu' : 'Belum ada tempat yang memenuhi pilihanmu'}</h2></div><span class="tag">${r.top3.length} dari ${r.ranking.length} kandidat</span></div><div class="chip-list">${preferenceChips(r.preferences)}</div><p class="muted results-note">Skor 0–100 berasal dari ${r.activeCriteria.length} kriteria aktif. Skor bukan rating publik atau probabilitas kepuasan.</p>
      ${r.top3.length ? `<div class="recommendation-list">${r.top3.map((entry, i) => U.shopCard(entry, { rank: i + 1, from: 'recommendations' })).join('')}</div>` : '<div class="empty-state"><h3>Coba ubah kebutuhan wajib.</h3><p>Tidak ada syarat yang dilonggarkan otomatis. Profil dengan data wajib yang belum tersedia juga belum dapat diberi skor.</p><button class="button button-secondary" data-action="edit-preferences">Ubah pilihan</button></div>'}
      ${r.top3.length > 0 && r.top3.length < 3 ? `<div class="notice">Hanya ${r.top3.length} tempat memenuhi semua syarat dan memiliki data untuk kriteria aktif.</div>` : ''}
      <div class="form-actions"><a class="button button-secondary" href="#/matrix">Lihat seluruh perhitungan ${U.icon('grid')}</a>${r.ranking.length ? '<button class="button button-ghost" data-action="show-candidates">Lihat kandidat di peta</button>' : ''}</div><p class="muted section-note">Jika skor seri dalam toleransi 10⁻¹², urutan memakai jarak geografis lalu ID. Rating publik mengikuti tanggal pengumpulan pada detail profil; penilaian latihan tidak digunakan pada skor ini.</p>
      ${r.excluded.length ? `<details class="details-panel"><summary>${r.excluded.length} profil tidak masuk perhitungan</summary><div class="details-body">${r.excluded.map(item => `<p><strong>${esc(item.shop.name)}</strong><br><span class="muted">${esc(item.reasonDetails.join(' · '))}</span></p>`).join('')}</div></details>` : ''}`;
  }
  function readPreferences(form) {
    const f = new FormData(form);
    const facilities = f.getAll('preferredFacilities');
    const nullable = name => String(f.get(name) || '').trim() === '' ? null : Number(f.get(name));
    return { originId: f.get('originId'), maxPrice: nullable('maxPrice'), maxDistance: nullable('maxDistance'), minRating: null,
      preferredFacilities: facilities, requiredFacilities: f.has('requireAllFacilities') ? facilities.slice() : [],
      atmosphere: f.get('atmosphere'), priorities: Object.fromEntries(C.CRITERIA.map(c => [c.id, Number(f.get('priority-' + c.id))])) };
  }

  function renderExplore() {
    const f = state.explore;
    main.innerHTML = `<section class="page"><div class="page-heading"><p class="eyebrow">COFFEE SHOP DISCOVERY</p><h1>Jelajahi, lalu temukan favoritmu.</h1><p class="lead">Telusuri ${state.shops.length} coffee shop di kawasan Rumbai. Peta hanya menampilkan hasil yang koordinatnya sudah tersedia.</p></div>
      ${f.contextIds ? '<div class="notice">Menampilkan kandidat dari rekomendasi terakhir. Suasana tetap merupakan preferensi skor pada hasil asal. <button class="text-button" data-action="clear-explore-context">Tampilkan seluruh katalog</button></div>' : ''}
      <form id="explore-form" class="panel explore-toolbar"><div class="explore-search-row"><div class="field search-field"><label for="explore-query">Cari nama atau alamat</label><div class="input-icon">${U.icon('search')}<input id="explore-query" name="query" type="search" value="${esc(f.query)}" placeholder="Cari coffee shop…" autocomplete="off"></div></div><div class="field"><label for="explore-sort">Urutkan</label><select id="explore-sort" name="sort">${[...(f.contextIds ? [['recommendation', 'Urutan rekomendasi']] : []), ['name', 'Nama A–Z'], ['distance', 'Jarak terdekat'], ['price', 'Harga terendah'], ['rating', 'Rating tertinggi']].map(([value, label]) => `<option value="${value}"${f.sort === value ? ' selected' : ''}>${label}</option>`).join('')}</select></div></div>
      <details class="details-panel explore-filters"><summary>${U.icon('filter')} Filter tempat</summary><div class="details-body"><div class="field-grid"><div class="field"><label for="explore-origin">Titik acuan</label><select id="explore-origin" name="originId">${U.originOptions(f.originId)}</select></div><div class="field"><label for="explore-price">Harga rata-rata maksimal (Rp)</label><input id="explore-price" name="maxPrice" type="number" min="0" step="1000" placeholder="Tanpa batas" value="${f.maxPrice ?? ''}"></div><div class="field"><label for="explore-distance">Jarak geografis maksimal (km)</label><input id="explore-distance" name="maxDistance" type="number" min="0" step="0.1" placeholder="Tanpa batas" value="${f.maxDistance ?? ''}"></div><div class="field"><label for="explore-rating">Rating publik minimal</label><input id="explore-rating" name="minRating" type="number" min="1" max="5" step="0.1" placeholder="Semua rating" value="${f.minRating ?? ''}"></div><div class="field"><label for="explore-atmosphere">Filter suasana</label><select id="explore-atmosphere" name="atmosphere">${U.atmosphereOptions(f.atmosphere, 'Semua suasana')}</select></div></div><fieldset class="field"><legend>Fasilitas wajib</legend><div class="check-grid">${U.facilityInputs('requiredFacilities', f.requiredFacilities, 'explore-fac')}</div></fieldset><p class="muted">Harga adalah rata-rata minuman acuan. Fasilitas yang belum diketahui tidak dianggap tersedia.</p><div class="form-actions"><button class="button button-primary button-small" type="submit">Terapkan filter</button><button class="button button-ghost button-small" type="button" data-action="reset-explore">Reset filter</button></div></div></details><p id="explore-error" class="inline-error" role="alert" hidden></p></form>
      <div class="section-heading explore-result-heading"><p id="explore-count" role="status"></p><div class="segmented explore-mode" aria-label="Tampilan jelajahi"><button type="button" data-explore-mode="list" aria-pressed="${f.mode === 'list'}">${U.icon('grid')} Daftar</button><button type="button" data-explore-mode="map" aria-pressed="${f.mode === 'map'}">${U.icon('pin')} Peta</button></div></div>
      <div class="explore-layout" data-explore-mode="${f.mode}"><div id="explore-list" class="explore-list"></div><section class="map-panel panel" aria-label="Peta lokasi coffee shop"><div class="map-toolbar"><span>${U.icon('pin')} Peta coffee shop</span><button class="button button-ghost button-small" data-action="fit-map">Semua hasil</button></div><div id="explore-map" class="map-canvas" aria-label="Peta interaktif coffee shop"></div><p id="map-status" class="map-status" role="status">Peta membutuhkan koneksi internet untuk memuat OpenStreetMap.</p><div class="map-legend"><span class="legend-dot"></span> Coffee shop <span class="legend-dot origin"></span> Titik acuan</div><div id="selected-shop-summary"></div><button class="text-button" data-action="retry-map">Muat ulang peta</button></section></div></section>`;
    renderExploreResults();
  }
  function exploreEntries() {
    const f = state.explore;
    const source = f.contextIds ? state.shops.filter(shop => f.contextIds.includes(shop.coffee_shop_id)) : state.shops;
    const entries = E.filterShops(source, { ...f, sort: f.sort === 'recommendation' ? 'name' : f.sort });
    if (f.contextIds && f.sort === 'recommendation') entries.sort((a, b) => f.contextIds.indexOf(a.shop.coffee_shop_id) - f.contextIds.indexOf(b.shop.coffee_shop_id));
    return entries;
  }
  function renderExploreResults() {
    try {
      const entries = exploreEntries();
      if (!entries.some(item => item.shop.coffee_shop_id === state.explore.selectedId)) state.explore.selectedId = null;
      document.getElementById('explore-count').innerHTML = `<strong>${entries.length} tempat</strong> sesuai pencarian · ${esc(E.getOrigin(state.explore.originId).label)}`;
      document.getElementById('explore-list').innerHTML = entries.length ? entries.map(entry => U.shopCard(entry, { from: 'explore', selectedId: state.explore.selectedId })).join('') : '<div class="empty-state panel"><h2>Belum ada hasil yang cocok.</h2><p>Periksa kata pencarian atau ubah filter. Syarat tidak dilonggarkan otomatis.</p><button class="button button-secondary" data-action="reset-explore">Reset filter</button></div>';
      if (mapHandle) mapHandle.update(entries, E.getOrigin(state.explore.originId), state.explore.selectedId);
      renderMapSelection();
      const error = document.getElementById('explore-error'); error.hidden = true;
      setAnnouncement(entries.length + ' coffee shop sesuai pencarian.');
    } catch (error) { showError('explore-error', error.message); }
  }
  function applyExploreForm() {
    const form = document.getElementById('explore-form');
    if (!form || !form.reportValidity()) return;
    const f = new FormData(form);
    const nullable = name => String(f.get(name) || '').trim() === '' ? null : Number(f.get(name));
    Object.assign(state.explore, { query: f.get('query').trim(), originId: f.get('originId'), sort: f.get('sort'), atmosphere: f.get('atmosphere'), maxPrice: nullable('maxPrice'), maxDistance: nullable('maxDistance'), minRating: nullable('minRating'), requiredFacilities: f.getAll('requiredFacilities') });
    renderExploreResults();
    ensureExploreMap();
  }
  function ensureExploreMap() {
    if (state.route?.page !== 'explore') return;
    const visible = window.matchMedia('(min-width: 768px)').matches || state.explore.mode === 'map';
    if (!visible) return;
    if (!mapHandle) {
      mapHandle = root.BrewspotMap.create(document.getElementById('explore-map'), {
        origin: E.getOrigin(state.explore.originId), entries: exploreEntries(), selectedId: state.explore.selectedId,
        statusElement: document.getElementById('map-status'), from: 'explore', onSelect: selectShop
      });
    } else mapHandle.resize();
  }
  function selectShop(id) {
    state.explore.selectedId = id;
    document.querySelectorAll('[data-shop-id]').forEach(card => card.classList.toggle('is-selected', card.dataset.shopId === id));
    renderMapSelection();
  }
  function renderMapSelection() {
    const target = document.getElementById('selected-shop-summary');
    if (!target) return;
    const shop = state.shops.find(item => item.coffee_shop_id === state.explore.selectedId);
    target.innerHTML = shop ? `<div class="map-selection"><strong>${esc(shop.name)}</strong><span>${U.money(shop.avg_price_idr)} / minuman acuan</span><a class="text-link" href="#/detail/${encodeURIComponent(shop.coffee_shop_id)}?from=explore">Lihat detail →</a></div>` : '<p class="muted map-selection-note">Pilih pin untuk melihat ringkasan tempat.</p>';
  }
  function showOnMap(id, from) {
    if (from === 'recommendations' && state.result) {
      state.explore = { ...newExplore(state.result.preferences.originId), mode: 'map', sort: 'recommendation', selectedId: id, contextIds: state.result.ranking.map(entry => entry.shop.coffee_shop_id) };
      navigate('#/explore');
    } else if (state.route?.page === 'explore') {
      state.explore.mode = 'map'; selectShop(id); setExploreMode('map');
      if (mapHandle) mapHandle.select(id);
      document.getElementById('explore-map').scrollIntoView({ block: 'nearest' });
    } else {
      state.explore = { ...newExplore(state.explore.originId), mode: 'map', selectedId: id };
      navigate('#/explore');
    }
  }
  function setExploreMode(mode) {
    state.explore.mode = mode;
    const layout = document.querySelector('.explore-layout');
    if (layout) layout.dataset.exploreMode = mode;
    document.querySelectorAll('button[data-explore-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.exploreMode === mode)));
    requestAnimationFrame(() => { ensureExploreMap(); if (state.explore.selectedId && mapHandle) mapHandle.select(state.explore.selectedId, false); });
  }

  function renderDetail(id) {
    const shop = state.shops.find(item => item.coffee_shop_id === id);
    const backPages = { recommendations: 'rekomendasi', explore: 'jelajahi', matrix: 'perhitungan' };
    const requestedFrom = state.route.params.get('from');
    const from = Object.hasOwn(backPages, requestedFrom) ? requestedFrom : 'explore';
    if (!shop) { main.innerHTML = '<section class="page empty-state"><h1>Profil tidak ditemukan.</h1><p>ID ini tidak ada pada dataset yang dimuat.</p><a class="button button-primary" href="#/explore">Kembali ke katalog</a></section>'; return; }
    const candidate = state.result?.candidates.find(item => item.shop.coffee_shop_id === id);
    const excluded = state.result?.excluded.find(item => item.shop.coffee_shop_id === id);
    const referenceId = ['recommendations', 'matrix'].includes(from) && state.result ? state.result.preferences.originId : state.explore.originId;
    const entry = entryFor(shop, referenceId);
    // Penilaian latihan tidak ditampilkan sebagai ulasan pengguna nyata.
    const ratings = D.shopRatingSummary(id, state.ratings.filter(item => item.data_status === 'observasi'));
    const facilities = C.FACILITIES.map(f => `<li><span>${f.label}</span><span class="tag ${shop[f.id] === 1 ? 'tag-success' : 'tag-muted'}">${shop[f.id] === 1 ? 'Tersedia' : shop[f.id] === 0 ? 'Tidak tersedia' : 'Belum diketahui'}</span></li>`).join('');
    main.innerHTML = `<section class="page detail-page"><a class="back-link" href="#/${from}">${U.icon('back')} Kembali ke ${backPages[from]}</a><div class="page-heading"><div class="chip-list"><span class="tag tag-muted">${U.dataLabel(shop)}</span><span class="tag tag-muted">${esc(id)}</span></div><h1>${esc(shop.name)}</h1><p class="lead">${U.icon('pin')} ${esc(shop.address)}</p></div><div class="detail-layout"><div class="detail-main"><div class="detail-hero">${U.shopVisual(shop)}</div><div class="detail-facts panel"><div><span>Rating publik</span><strong>${shop.public_rating === null ? 'Belum tersedia' : '★ ' + U.number(shop.public_rating) + '/5'}</strong><small>${shop.public_review_count === null ? 'Jumlah ulasan belum diketahui' : U.number(shop.public_review_count, 0) + ' ulasan publik'}</small></div><div><span>Rating pengguna BREWSPOT</span><strong>${ratings.mean === null ? 'Belum tersedia' : U.number(ratings.mean, 2) + '/5'}</strong><small>${ratings.count} penilaian pengguna nyata; latihan simulasi ada di halaman Matriks</small></div><div><span>Jarak geografis</span><strong>${entry.distanceKm === null ? 'Belum diketahui' : U.number(entry.distanceKm, 2) + ' km'}</strong><small>${esc(E.getOrigin(referenceId).label)}</small></div></div>
      <section class="panel section-space-small"><h2>Ruang untuk kebutuhanmu</h2><ul class="facility-list">${facilities}</ul><h3>Suasana</h3><div class="chip-list">${shop.atmosphere_tags ? shop.atmosphere_tags.map(tag => `<span class="tag">${esc(tag)}</span>`).join('') : '<span>Belum diketahui</span>'}</div><p class="muted">${esc(shop.notes || 'Belum ada catatan tambahan.')}</p></section>
      <section class="panel section-space-small"><h2>Harga & informasi kunjungan</h2><p><strong>${U.money(shop.avg_price_idr)}</strong> · rata-rata harga satu minuman kopi reguler.</p><p class="muted">${shop.avg_price_idr === null ? 'Belum ada harga menu terverifikasi. Batas anggaran belum dapat diperiksa untuk profil ini.' : `HARGA DEMO: angka dan jumlah sampel adalah ilustrasi perhitungan, bukan hasil pendataan menu resmi. Bukan harga pasti ketika berkunjung.`}</p><p>Jam operasional belum dicatat. Gambar pada kartu dapat diganti lewat kolom <code>image_path</code> di CSV; gambar default adalah ilustrasi, bukan foto usaha.</p></section>
      <section class="panel section-space-small"><div class="section-heading"><h2>Lokasi coffee shop</h2><span class="tag">${shop.coordinate_status === 'perkiraan_area_jalan' ? 'Perkiraan ruas jalan' : 'Belum diverifikasi di lapangan'}</span></div><div id="detail-map" class="map-canvas detail-map" aria-label="Peta lokasi coffee shop"></div><p id="detail-map-status" class="map-status" role="status">Peta dimuat saat bagian ini terlihat dan membutuhkan koneksi internet.</p><p class="muted">${shop.latitude === null || shop.longitude === null ? 'Koordinat belum tersedia.' : 'Latitude ' + shop.latitude.toFixed(6) + ' · longitude ' + shop.longitude.toFixed(6)}</p></section>
      <section class="panel section-space-small"><h2>Asal dan kelengkapan data</h2><dl class="source-list"><div><dt>Sumber</dt><dd>${esc(shop.source_name || 'Belum tersedia')}</dd></div><div><dt>Status</dt><dd>${esc(shop.data_status)}</dd></div><div><dt>Tanggal pengumpulan</dt><dd>${U.date(shop.collected_at)}</dd></div>${shop.generated_at ? `<div><dt>Tanggal pembuatan data simulasi</dt><dd>${U.date(shop.generated_at)}</dd></div>` : ''}<div><dt>Tautan sumber</dt><dd>${shop.source_url && /^https?:\/\//i.test(shop.source_url) ? `<a href="${esc(shop.source_url)}" target="_blank" rel="noopener">Buka sumber eksternal</a>` : 'Tautan sumber belum tersedia.'}</dd></div></dl></section></div>
      <aside class="panel detail-sidebar"><p class="eyebrow">SEBELUM MENENTUKAN PILIHAN</p><h2>${candidate ? 'Kecocokan dengan pilihanmu' : 'Periksa kecocokan tempat'}</h2>${candidate ? `<div class="detail-score"><strong>${U.number(candidate.score * 100)}</strong><span>/100</span></div><p class="muted">Skor dari perhitungan terakhir untuk ${esc(E.getOrigin(state.result.preferences.originId).label)}, bukan rating publik.</p><ul class="reasons">${candidate.reasons.map(reason => `<li>${U.icon('check')}<span>${esc(reason)}</span></li>`).join('')}</ul><a class="button button-secondary" href="#/matrix">Lihat perhitungan</a>` : `<p class="muted">${excluded ? esc(excluded.reasonDetails.join(' · ')) : 'Isi kebutuhanmu untuk menghitung skor rekomendasi.'}</p><a class="button button-primary" href="#/recommendations">Cek kecocokan ${U.icon('arrow')}</a>`}<hr><p>Harga rata-rata <strong>${U.money(shop.avg_price_idr)}</strong></p>${shop.latitude !== null && shop.longitude !== null ? `<a class="button button-secondary" href="${shop.coordinate_status === 'perkiraan_area_jalan' ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(shop.name + ' ' + shop.address)}` : `https://www.openstreetmap.org/?mlat=${shop.latitude}&mlon=${shop.longitude}#map=16/${shop.latitude}/${shop.longitude}`}" target="_blank" rel="noopener">Buka titik di OpenStreetMap ${U.icon('external')}</a><small>${shop.coordinate_status === 'perkiraan_area_jalan' ? 'Titik hanya perkiraan kawasan jalan, bukan alamat pintu usaha. Gunakan tautan sumber untuk navigasi.' : 'Koordinat belum diverifikasi di lapangan; periksa ulang sebelum berkunjung.'}</small>` : '<p class="muted">Titik peta belum tersedia.</p>'}</aside></div></section>`;
    const mapElement = document.getElementById('detail-map');
    if (entry.distanceKm === null) { mapElement.innerHTML = '<div class="map-placeholder">Koordinat belum tersedia.</div>'; document.getElementById('detail-map-status').textContent = 'Alamat dapat diperiksa melalui tautan sumber pada profil ini.'; return; }
    const init = () => {
      if (mapHandle || state.route?.page !== 'detail') return;
      mapHandle = root.BrewspotMap.create(mapElement, { origin: E.getOrigin(referenceId), entries: [entry], selectedId: id, statusElement: document.getElementById('detail-map-status'), from });
    };
    if ('IntersectionObserver' in root) {
      mapObserver = new IntersectionObserver(entries => { if (entries.some(item => item.isIntersecting)) { init(); mapObserver.disconnect(); } });
      mapObserver.observe(mapElement);
    } else init();
  }

  function clearRecommendationContext() {
    state.explore.contextIds = null;
    if (state.explore.sort === 'recommendation') state.explore.sort = 'name';
  }
  function showError(id, text) { const element = document.getElementById(id); if (element) { element.textContent = text; element.hidden = false; } }
  function preset(_name, originId = state.draft.originId) {
    state.draft = clone(C.DEFAULT_PREFERENCES); state.draft.originId = originId;
    // Semua pintasan memulai dari kriteria yang tersedia. Pengguna dapat menambah
    // prioritas sendiri; kebutuhan belajar/santai/diskusi belum diverifikasi pada CSV.
    state.dirty = Boolean(state.result); navigate('#/recommendations');
  }
  document.addEventListener('submit', event => {
    if (event.target.id === 'quick-form') { event.preventDefault(); const f = new FormData(event.target); preset(f.get('intent'), f.get('originId')); }
    if (event.target.id === 'preference-form') {
      event.preventDefault();
      try {
        state.draft = readPreferences(event.target);
        state.result = E.rankShops(state.shops, state.draft);
        clearRecommendationContext();
        state.draft = clone(state.result.preferences); state.dirty = false;
        document.getElementById('preference-error').hidden = true;
        event.target.querySelector('button[type="submit"]').innerHTML = 'Perbarui rekomendasi ' + U.icon('arrow');
        renderRecommendationResults();
        const heading = document.getElementById('results-heading'); heading.focus({ preventScroll: true }); heading.scrollIntoView({ block: 'start' });
        setAnnouncement(state.result.top3.length + ' rekomendasi ditampilkan.');
      } catch (error) { showError('preference-error', error.message); }
    }
    if (event.target.id === 'explore-form') { event.preventDefault(); applyExploreForm(); }
  });
  document.addEventListener('input', event => {
    if (event.target.closest('#preference-form')) {
      state.draft = readPreferences(document.getElementById('preference-form'));
      state.dirty = Boolean(state.result);
      renderRecommendationResults();
    }
    if (event.target.id === 'explore-query') { clearTimeout(searchTimer); searchTimer = setTimeout(applyExploreForm, 180); }
  });
  document.addEventListener('change', event => {
    if (event.target.id === 'explore-sort') applyExploreForm();
  });
  document.addEventListener('click', event => {
    if (event.target.closest('.skip-link')) {
      event.preventDefault(); main.focus(); main.scrollIntoView({ block: 'start' }); return;
    }
    const target = event.target.closest('button');
    if (!target) return;
    if (target.dataset.preset) preset(target.dataset.preset);
    if (target.dataset.mapShop) showOnMap(target.dataset.mapShop, target.dataset.from);
    if (target.dataset.exploreMode) setExploreMode(target.dataset.exploreMode);
    switch (target.dataset.action) {
      case 'retry-load': load(); break;
      case 'reset-preferences': clearRecommendationContext(); state.draft = clone(C.DEFAULT_PREFERENCES); state.result = null; state.dirty = false; renderRecommendations(); break;
      case 'edit-preferences': document.getElementById('rec-origin').focus(); break;
      case 'show-candidates': showOnMap(null, 'recommendations'); break;
      case 'reset-explore': state.explore = { ...newExplore(state.explore.originId), mode: state.explore.mode }; cleanupPage(); renderExplore(); ensureExploreMap(); break;
      case 'clear-explore-context': state.explore = { ...newExplore(state.explore.originId), mode: state.explore.mode }; cleanupPage(); renderExplore(); ensureExploreMap(); break;
      case 'fit-map': ensureExploreMap(); if (mapHandle) mapHandle.fit(); break;
      case 'retry-map': ensureExploreMap(); if (mapHandle) mapHandle.retry(); break;
    }
  });
  window.addEventListener('hashchange', route);
  window.addEventListener('resize', () => { if (state.route?.page === 'explore') ensureExploreMap(); else if (mapHandle) mapHandle.resize(); });
  async function load() {
    main.innerHTML = '<div class="loading-state" role="status"><span class="loading-dot" aria-hidden="true"></span><h1>Membaca dataset BREWSPOT…</h1><p class="muted">Menyiapkan profil dan rating pengguna.</p></div>';
    try {
      const data = await D.loadDatasets();
      state.shops = data.shops; state.ratings = data.ratings; state.ready = true;
      route();
    } catch (error) {
      state.ready = false;
      main.innerHTML = `<section class="page empty-state panel"><h1>Dataset belum dapat dimuat.</h1><p>${esc(error.message)}</p><p class="muted">Buka proyek melalui server lokal, bukan dengan klik ganda file HTML. Dari folder proyek, jalankan <code>python -m http.server 8000</code>, lalu buka <code>http://localhost:8000</code>.</p><button class="button button-primary" data-action="retry-load">Coba lagi</button></section>`;
    }
  }
  load();
})(globalThis);

/* Pembentuk komponen tampilan. Semua teks dataset di-escape sebelum menjadi HTML. */
(function (root) {
  'use strict';
  const C = root.BrewspotConfig;
  const formatter = new Intl.NumberFormat('id-ID');
  const currency = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  }
  function number(value, digits = 1) {
    return value === null || value === undefined ? 'Belum diketahui' : Number(value).toLocaleString('id-ID', { maximumFractionDigits: digits });
  }
  function money(value) { return value === null || value === undefined ? 'Belum diketahui' : currency.format(value); }
  function date(value) {
    if (!value) return 'Belum diverifikasi';
    const parsed = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? value + 'T00:00:00+07:00' : value);
    return Number.isNaN(parsed.getTime()) ? 'Tanggal tidak valid' : parsed.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
  }
  function icon(name) {
    const paths = {
      arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
      pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/>',
      star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>',
      search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
      cup: '<path d="M4 8h12v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z"/><path d="M16 9h2a3 3 0 0 1 0 6h-2M7 3v2m4-2v2M3 22h16"/>',
      book: '<path d="M12 6v15M12 6C8 3 4 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-2-1-6-1-10 2Z"/>',
      leaf: '<path d="M20 3C7 2 2 8 5 15s15 5 15-12ZM5 20 15 9"/>',
      people: '<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 5v2"/>',
      filter: '<path d="M3 6h18M6 12h12m-9 6h6"/>',
      check: '<path d="m5 12 4 4L19 6"/>',
      grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
      info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
      external: '<path d="M14 3h7v7m-1-6-9 9M10 4H4v16h16v-6"/>',
      back: '<path d="M20 12H5m6-6-6 6 6 6"/>'
    };
    return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.cup}</svg>`;
  }
  function originOptions(selected) {
    return C.ORIGINS.map(origin => `<option value="${origin.id}"${origin.id === selected ? ' selected' : ''}>${escapeHTML(origin.label)}</option>`).join('');
  }
  function atmosphereOptions(selected, emptyLabel = 'Tidak ada preferensi') {
    return `<option value="">${emptyLabel}</option>` + C.ATMOSPHERES.map(value => `<option value="${value}"${value === selected ? ' selected' : ''}>${value[0].toUpperCase() + value.slice(1)}</option>`).join('');
  }
  function facilityInputs(name, values, prefix) {
    return C.FACILITIES.map(f => `<label class="check-option" for="${prefix}-${f.id}"><input id="${prefix}-${f.id}" type="checkbox" name="${name}" value="${f.id}"${values.includes(f.id) ? ' checked' : ''}><span>${f.label}</span></label>`).join('');
  }
  function dataLabel(shop) {
    if (shop.data_status === 'simulasi') return 'Data simulasi';
    if (shop.data_status === 'data_publik_sebagian') return 'Data publik sebagian';
    if (shop.data_status === 'observasi') return 'Data observasi';
    if (shop.data_status === 'publik_dan_asumsi_demo') return 'Publik + asumsi demo';
    return 'Status perlu diperiksa';
  }
  function shopVisual(shop, extra = '') {
    const letter = shop.coffee_shop_id.replace(/\D/g, '').replace(/^0+/, '') || '•';
    const file = shop.image_path || 'assets/images/coffee-placeholder.svg';
    const illustration = shop.photo_status !== 'foto_asli';
    const alt = illustration ? 'Ilustrasi kopi, bukan foto ' + shop.name : 'Foto ' + shop.name;
    const caption = illustration ? 'Ilustrasi · ganti dengan foto milikmu' : 'Foto coffee shop';
    return `<div class="shop-visual" data-tone="${letter}">${extra}<img class="shop-photo" loading="lazy" decoding="async" src="${escapeHTML(file)}" alt="${escapeHTML(alt)}" onerror="this.onerror=null;this.src='assets/images/coffee-placeholder.svg'"><span class="visual-caption">${caption}</span><span class="tag tag-muted">${dataLabel(shop)}</span></div>`;
  }
  function shopCard(item, options = {}) {
    const shop = item.shop || item;
    const id = encodeURIComponent(shop.coffee_shop_id);
    const from = options.from || 'explore';
    const hasScore = Number.isFinite(item.score);
    const hasCoordinates = Number.isFinite(shop.latitude) && Number.isFinite(shop.longitude);
    const facilities = C.FACILITIES.filter(f => shop[f.id] === 1);
    const selected = options.selectedId === shop.coffee_shop_id;
    const badge = options.rank ? `<span class="rank-badge">${options.rank === 1 ? '01 · Pilihan teratas' : String(options.rank).padStart(2, '0')}</span>` : '';
    return `<article class="shop-card${hasScore ? ' recommendation-card' : ''}${selected ? ' is-selected' : ''}" data-shop-id="${escapeHTML(shop.coffee_shop_id)}">
      ${shopVisual(shop, badge)}
      <div class="shop-body"><div class="shop-meta"><span>${shop.atmosphere_tags ? shop.atmosphere_tags.map(escapeHTML).join(' · ') : 'Suasana belum diketahui'}</span><span class="muted">${escapeHTML(shop.coffee_shop_id)}</span></div>
      <h3 class="shop-title"><a href="#/detail/${id}?from=${from}">${escapeHTML(shop.name)}</a></h3>
      <p class="shop-address muted">${escapeHTML(shop.address)}</p>
      <div class="shop-metrics"><div class="metric"><span>${icon('star')} Rating publik</span><strong>${shop.public_rating === null ? 'Belum diketahui' : number(shop.public_rating) + '<small>/5</small>'}</strong><small>${shop.public_review_count === null ? 'Jumlah ulasan belum diketahui' : formatter.format(shop.public_review_count) + ' ulasan'}</small></div>
      <div class="metric"><span>Harga rata-rata</span><strong>${money(shop.avg_price_idr)}</strong><small>per minuman acuan</small></div>
      <div class="metric"><span>${icon('pin')} Jarak geografis</span><strong>${item.distanceKm === null || item.distanceKm === undefined ? '—' : number(item.distanceKm, 2) + '<small> km</small>'}</strong><small>dari titik acuan pilihan</small></div></div>
      <p class="data-note">Harga, fasilitas dan suasana: asumsi demo${shop.coordinate_status === 'perkiraan_area_jalan' ? ' · titik peta perkiraan' : ''}.</p>
      <div class="shop-tags">${facilities.slice(0, 3).map(f => `<span class="tag">${f.label}</span>`).join('')}${facilities.length > 3 ? `<span class="tag tag-muted">+${facilities.length - 3} fasilitas</span>` : ''}</div>
      ${hasScore ? `<div class="score-line"><span>Skor rekomendasi <small>bukan rating publik</small></span><strong class="score-badge">${number(item.score * 100)}<small>/100</small></strong></div><ul class="reasons">${item.reasons.map(reason => `<li>${icon('check')}<span>${escapeHTML(reason)}</span></li>`).join('')}</ul>` : ''}
      ${shop.public_rating === null || shop.avg_price_idr === null ? '<p class="data-note">Sebagian data profil belum tersedia.</p>' : ''}
      <div class="shop-actions"><a class="button ${hasScore ? 'button-primary' : 'button-secondary'} button-small" href="#/detail/${id}?from=${from}">Lihat detail ${icon('arrow')}</a><button class="button button-ghost button-small" type="button" ${hasCoordinates ? `data-map-shop="${escapeHTML(shop.coffee_shop_id)}" data-from="${from}"` : 'disabled title="Koordinat belum tersedia pada dataset"'}>${icon('pin')} ${hasCoordinates ? 'Lihat di peta' : 'Lokasi belum tersedia'}</button></div>
      ${hasScore ? '<a class="text-link calculation-link" href="#/matrix">Lihat perhitungan skor ↗</a>' : ''}</div></article>`;
  }
  root.BrewspotUI = Object.freeze({ escapeHTML, number, money, date, icon, originOptions, atmosphereOptions, facilityInputs, dataLabel, shopVisual, shopCard });
})(globalThis);

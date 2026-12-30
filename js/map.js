/* Leaflet hanya menangani tampilan peta. Skor dihitung oleh modul matriks manual. */
(function (root) {
  'use strict';
  const C = root.BrewspotConfig;
  const U = root.BrewspotUI;
  function create(container, options = {}) {
    const status = options.statusElement;
    if (!root.L) {
      container.innerHTML = '<div class="map-placeholder"><h3>Peta belum dapat dimuat</h3><p>Pastikan berkas Leaflet di folder vendor tersedia. Daftar tempat tetap dapat digunakan.</p></div>';
      return { update() {}, select() {}, fit() {}, resize() {}, retry() {}, destroy() {} };
    }
    const L = root.L;
    const origin = options.origin || C.ORIGINS[0];
    const map = L.map(container, {
      center: [origin.lat, origin.lng], zoom: C.MAP.initialZoom,
      scrollWheelZoom: false, zoomAnimation: false, fadeAnimation: false,
      markerZoomAnimation: false
    });
    const tiles = L.tileLayer(C.MAP.tileUrl, {
      attribution: C.MAP.attribution, maxZoom: C.MAP.maxZoom,
      updateWhenIdle: true, keepBuffer: 1
    }).addTo(map);
    const markerLayer = L.layerGroup().addTo(map);
    let markers = new Map();
    let entries = [];
    let currentOrigin = origin;
    let selectedId = options.selectedId || null;
    let originMarker = null;
    let destroyed = false;
    let tileErrors = 0;
    let loadedTiles = 0;
    let totalResults = 0;
    function coverageMessage() {
      return `Menampilkan ${entries.length} dari ${totalResults} tempat yang memiliki koordinat. Titik acuan berasal dari landmark lokal. Sebagian posisi coffee shop masih perkiraan ruas jalan; jarak geografis, bukan jarak berkendara.`;
    }
    function message(text, error = false) {
      if (!status) return;
      status.textContent = text;
      status.classList.toggle('is-error', error);
    }
    message('Memuat peta dasar OpenStreetMap…');
    tiles.on('tileload', () => {
      loadedTiles++;
      if (!tileErrors) message(coverageMessage());
    });
    tiles.on('tileerror', () => {
      tileErrors++;
      message(loadedTiles ? 'Sebagian peta dasar gagal dimuat. Pin dan daftar tetap dapat digunakan.' : 'Peta dasar belum dapat dimuat. Periksa koneksi internet; pin dan daftar tetap dapat digunakan.', true);
    });
    function markerIcon(label, active) {
      return L.divIcon({
        className: 'brewspot-marker',
        html: `<span class="map-pin${active ? ' is-selected' : ''}">${U.escapeHTML(label)}</span>`,
        iconSize: [38, 44], iconAnchor: [19, 42], popupAnchor: [0, -38]
      });
    }
    function popup(entry) {
      const shop = entry.shop;
      const node = document.createElement('div');
      node.className = 'map-popup-content';
      node.innerHTML = `<span class="popup-label">${U.dataLabel(shop)}</span><h3>${U.escapeHTML(shop.name)}</h3>${shop.coordinate_status === 'perkiraan_area_jalan' ? '<p><strong>⚠ Titik perkiraan area jalan, bukan lokasi pasti.</strong></p>' : ''}<p>Harga: ${U.money(shop.avg_price_idr)} · ${shop.public_rating === null ? 'Rating belum diketahui' : '★ ' + U.number(shop.public_rating) + '/5'}</p><p>${entry.distanceKm === null || entry.distanceKm === undefined ? 'Jarak belum tersedia' : U.number(entry.distanceKm, 2) + ' km geografis dari titik acuan'}</p><a href="#/detail/${encodeURIComponent(shop.coffee_shop_id)}?from=${options.from || 'explore'}">Lihat detail →</a>`;
      return node;
    }
    function update(newEntries, newOrigin = currentOrigin, newSelected = selectedId) {
      if (destroyed) return;
      totalResults = newEntries.length;
      entries = newEntries.filter(entry => Number.isFinite(entry.shop.latitude) && Number.isFinite(entry.shop.longitude));
      currentOrigin = newOrigin;
      selectedId = newSelected;
      markerLayer.clearLayers();
      markers = new Map();
      entries.forEach((entry, index) => {
        const shop = entry.shop;
        const marker = L.marker([shop.latitude, shop.longitude], {
          title: shop.name, keyboard: true,
          icon: markerIcon(index + 1, shop.coffee_shop_id === selectedId)
        }).addTo(markerLayer);
        marker.bindPopup(popup(entry));
        const tooltip = document.createElement('span');
        tooltip.textContent = shop.name + (shop.coordinate_status === 'perkiraan_area_jalan' ? ' (titik perkiraan)' : '');
        marker.bindTooltip(tooltip);
        marker.on('click', () => {
          select(shop.coffee_shop_id, false);
          if (options.onSelect) options.onSelect(shop.coffee_shop_id);
        });
        markers.set(shop.coffee_shop_id, { marker, index });
      });
      if (originMarker) map.removeLayer(originMarker);
      originMarker = L.circleMarker([currentOrigin.lat, currentOrigin.lng], {
        radius: 8, color: '#ffffff', weight: 3,
        fillColor: '#2563a6', fillOpacity: 1
      }).addTo(map);
      const originTip = document.createElement('span');
      originTip.textContent = currentOrigin.label + ' — ' + (currentOrigin.accuracy || 'posisi perkiraan');
      originMarker.bindTooltip(originTip);
      if (loadedTiles && !tileErrors) message(coverageMessage());
    }
    function select(id, pan = true) {
      if (destroyed) return;
      selectedId = id;
      for (const [key, value] of markers) {
        value.marker.setIcon(markerIcon(value.index + 1, key === id));
      }
      const entry = markers.get(id);
      if (entry) {
        if (pan) map.panTo(entry.marker.getLatLng(), { animate: false });
        entry.marker.openPopup();
      }
    }
    function fit() {
      if (destroyed) return;
      const points = entries.map(entry => [entry.shop.latitude, entry.shop.longitude]);
      points.push([currentOrigin.lat, currentOrigin.lng]);
      map.fitBounds(L.latLngBounds(points), { padding: [32, 32], maxZoom: 15, animate: false });
    }
    update(options.entries || [], origin, selectedId);
    fit();
    if (selectedId) select(selectedId, false);
    return {
      update, select, fit,
      resize() { if (!destroyed) map.invalidateSize({ pan: false }); },
      retry() { tileErrors = 0; loadedTiles = 0; message('Memuat ulang peta dasar…'); tiles.redraw(); },
      destroy() { if (!destroyed) { destroyed = true; map.remove(); } }
    };
  }
  root.BrewspotMap = Object.freeze({ create });
})(globalThis);

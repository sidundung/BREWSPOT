/* Halaman pembelajaran memakai BrewspotMath, tanpa pustaka aljabar tambahan. */
(function (root) {
  'use strict';

  const EXAMPLE_X = [[0.8, 0.8, 0.5], [0.9, 0.6, 1], [1, 0.4, 0.5]];
  const EXAMPLE_W = [0.25, 0.5, 0.25];
  const EXAMPLE_NAMES = ['Simulasi A', 'Simulasi B', 'Simulasi C'];
  const EXAMPLE_HEADERS = ['Rating', 'Kedekatan', 'Fasilitas'];
  const SYSTEMS = {
    unique: {
      title: 'Bobot preferensi: solusi tunggal',
      A: [[1, 0, -1], [-2, 1, 0], [1, 1, 1]], b: [0, 0, 1],
      columns: ['w rating', 'w jarak', 'w fasilitas', 'b'],
      equations: 'w rating − w fasilitas = 0; −2w rating + w jarak = 0; jumlah bobot = 1.',
      manual: 'Secara manual: w fasilitas = w rating dan w jarak = 2w rating. Maka 4w rating = 1, sehingga bobotnya (0,25; 0,50; 0,25).'
    },
    infinite: {
      title: 'Dua persamaan bergantung: banyak solusi',
      A: [[1, 1], [2, 2]], b: [2, 4], columns: ['x', 'y', 'b'],
      equations: 'x + y = 2; 2x + 2y = 4.',
      manual: 'Persamaan kedua adalah dua kali persamaan pertama. Solusinya (x,y) = (2,0) + t(−1,1), untuk setiap t real.'
    },
    inconsistent: {
      title: 'Persamaan bertentangan: tanpa solusi',
      A: [[1, 1], [2, 2]], b: [2, 5], columns: ['x', 'y', 'b'],
      equations: 'x + y = 2; 2x + 2y = 5.',
      manual: 'Kurangi persamaan kedua dengan dua kali persamaan pertama. Muncul 0 = 1, sehingga kedua persamaan tidak dapat dipenuhi bersama.'
    },
    near_singular: {
      title: 'Pivot sangat kecil: periksa toleransi',
      A: [[1, 0], [0, 1e-12]], b: [1, 1e-12], columns: ['x', 'y', 'b'],
      equations: 'x = 1; 10⁻¹²y = 10⁻¹².',
      manual: 'Secara eksak x = y = 1. Pada epsilon default 10⁻¹⁰, pivot kedua terlalu kecil relatif terhadap skala koefisien. Solver menandai near_singular, bukan menyatakan banyak solusi.'
    }
  };
  const STATUS_LABELS = {
    unique: 'Solusi tunggal', infinite: 'Banyak solusi',
    inconsistent: 'Tidak ada solusi', near_singular: 'Perlu pemeriksaan numerik'
  };
  let current = null;

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  // Pembulatan hanya untuk tampilan; semua operasi memakai angka aslinya.
  function number(value, digits = 6) {
    if (value === null || value === undefined) return '—';
    if (typeof value !== 'number') return escapeHTML(value);
    if (!Number.isFinite(value)) return 'Tidak valid';
    if (value !== 0 && Math.abs(value) < 0.000001) return escapeHTML(value.toExponential(3));
    return escapeHTML(new Intl.NumberFormat('id-ID', {
      maximumFractionDigits: digits
    }).format(Object.is(value, -0) ? 0 : value));
  }

  function textValue(value) {
    if (value === null || value === undefined || value === '') return 'Belum diketahui';
    if (typeof value === 'number') return number(value);
    if (Array.isArray(value)) return escapeHTML(value.join('; '));
    return escapeHTML(value);
  }

  function vectorColumn(v) {
    return v.map(value => [value]);
  }

  function matrixTable(values, caption, { headers = [], rowLabels = [], highlighted = [], nullLabel = 'Belum diketahui' } = {}) {
    if (!values.length) return '<p class="muted">Tidak ada baris yang dapat dihitung.</p>';
    const width = values[0].length;
    const labels = headers.length ? headers : Array.from({ length: width }, (_, i) => `Kolom ${i + 1}`);
    return `<div class="table-scroll matrix-wrap" tabindex="0" role="region" aria-label="${escapeHTML(caption)}; geser untuk melihat semua kolom">
      <table class="matrix-table data-table">
        <caption>${escapeHTML(caption)} · ${values.length} × ${width}</caption>
        <thead><tr><th scope="col">Baris</th>${labels.map(label => `<th scope="col">${escapeHTML(label)}</th>`).join('')}</tr></thead>
        <tbody>${values.map((row, i) => `<tr${highlighted.includes(i) ? ' class="row-changed"' : ''}>
          <th scope="row">${escapeHTML(rowLabels[i] ?? `R${i + 1}`)}</th>
          ${row.map(value => `<td${value === null ? ` title="${escapeHTML(nullLabel)}"` : ''}>${value === null ? '—' : number(value)}</td>`).join('')}
        </tr>`).join('')}</tbody>
      </table>
    </div>`;
  }

  function empty(message, action = '') {
    return `<div class="empty-state"><h3>${escapeHTML(message)}</h3>${action}</div>`;
  }

  function errorHTML(error) {
    return `<p class="inline-error" role="alert">${escapeHTML(error.message || 'Perhitungan tidak dapat dilakukan.')}</p>`;
  }

  function panel(title, lead, content, open = false) {
    return `<details class="details-panel panel"${open ? ' open' : ''}>
      <summary>${escapeHTML(title)}</summary>
      <div class="details-body"><p class="muted">${lead}</p>${content}</div>
    </details>`;
  }

  function readJSON(state, selector, label, isMatrix) {
    const input = state.container.querySelector(selector);
    let value;
    try { value = JSON.parse(input.value); }
    catch { throw new TypeError(`${label}: gunakan array JSON yang valid, misalnya ${isMatrix ? '[[1,2],[3,4]]' : '[1,2,3]'}.`); }
    if (isMatrix) {
      const shape = state.math.matrixShape(value, label);
      if (shape.rows > 6 || shape.cols > 6) throw new RangeError('Latihan dibatasi sampai 6 × 6 agar langkahnya mudah dibaca.');
    } else {
      if (state.math.vectorLength(value, label) > 20) throw new RangeError('Latihan vektor dibatasi sampai 20 komponen.');
    }
    return value;
  }

  function resultContext(result) {
    const prefs = result.preferences;
    const origin = root.BrewspotConfig.ORIGINS.find(item => item.id === prefs.originId);
    const labels = [origin ? origin.label : 'Titik acuan', `${result.candidates.length} kandidat dihitung`];
    if (prefs.maxPrice !== null) labels.push(`Rata-rata minuman ≤ Rp${number(prefs.maxPrice, 0)}`);
    if (prefs.maxDistance !== null) labels.push(`Jarak geografis ≤ ${number(prefs.maxDistance)} km`);
    return `<div class="tag-list">${labels.map(label => `<span class="tag">${escapeHTML(label)}</span>`).join('')}</div>`;
  }

  function recommendationMarkup(result) {
    if (!result) {
      return empty('Belum ada hasil rekomendasi', '<p>Buat rekomendasi untuk melihat matriks dari pilihanmu, atau pelajari contoh simulasi.</p><div class="button-row"><a class="button button-primary" href="#/recommendations">Buat rekomendasi</a><button class="button button-secondary" type="button" data-matrix-mode="learn">Buka contoh belajar</button></div>');
    }
    const candidates = result.candidates;
    const criteria = result.activeCriteria;
    const sourceRows = candidates.map(candidate => {
      const shop = candidate.shop;
      return `<tr><th scope="row">${escapeHTML(shop.coffee_shop_id)}</th>${criteria.map((criterion, j) => `<td>${textValue(Array.isArray(candidate.rawValues) ? candidate.rawValues[j] : candidate.rawValues?.[criterion.id])}</td>`).join('')}<td>${escapeHTML(shop.source_name || 'Belum dicatat')}<br><span class="muted">${escapeHTML(shop.data_status)} · ${escapeHTML(shop.collected_at || 'Belum ada tanggal observasi')}</span></td></tr>`;
    }).join('');
    const excluded = result.excluded.length ? `<details class="details-panel panel"><summary>${result.excluded.length} profil tidak masuk perhitungan</summary><div class="details-body"><ul>${result.excluded.map(item => `<li><strong>${escapeHTML(item.shop.name)}</strong>: ${escapeHTML(item.reasonDetails.join('; '))}</li>`).join('')}</ul><p class="muted">Data yang belum diketahui tidak diisi nol. Kebutuhan wajib dan kelengkapan kriteria aktif diperiksa sebelum pemeringkatan.</p></div></details>` : '';
    const anchorText = `Acuan tetap dataset: ulasan maksimum ${number(result.anchors.maxReviews, 0)}; harga minimum Rp${number(result.anchors.minPrice, 0)}; harga maksimum Rp${number(result.anchors.maxPrice, 0)}; skala jarak ${number(result.anchors.distanceScaleKm)} km.`;
    const weights = `<div class="table-scroll"><table class="data-table"><caption>Bobot aktif w · ${criteria.length} × 1</caption><thead><tr><th>Kriteria</th><th>Prioritas</th><th>Bobot</th><th>Normalisasi</th></tr></thead><tbody>${criteria.map((criterion, i) => `<tr><th scope="row">${escapeHTML(criterion.label)}</th><td>${number(result.preferences.priorities[criterion.id])}</td><td>${number(result.weights[i])}</td><td>${escapeHTML(criterion.formula)}</td></tr>`).join('')}</tbody><tfoot><tr><th colspan="2">Jumlah bobot</th><td>${number(result.weights.reduce((sum, value) => sum + value, 0))}</td><td>Bobot nonnegatif, jumlah = 1</td></tr></tfoot></table></div>`;
    return `<div class="section-heading"><div><p class="eyebrow">Hasil terakhir</p><h2>Jejak perhitungan pilihanmu</h2><p class="muted">Ini adalah snapshot hasil yang terakhir dihitung. Perubahan pilihan diterapkan setelah kamu memperbarui rekomendasi.</p></div><a class="button button-secondary" href="#/recommendations">Ubah preferensi</a></div>
      ${resultContext(result)}
      <section class="panel"><p class="eyebrow">01 · Data awal</p><h3>Nilai sebelum normalisasi</h3><p class="muted">Rating 1–5; jarak geografis dalam km; harga rata-rata satu minuman dalam rupiah. Fasilitas ditulis cocok/dipilih; suasana berasal dari tag CSV.</p>
        ${candidates.length ? `<div class="table-scroll" tabindex="0" role="region" aria-label="Tabel data awal; geser untuk melihat semua kolom"><table class="data-table"><thead><tr><th>Coffee shop</th>${criteria.map(criterion => `<th>${escapeHTML(criterion.label)}</th>`).join('')}<th>Sumber</th></tr></thead><tbody>${sourceRows}</tbody></table></div>` : '<p>Tidak ada kandidat yang memenuhi seluruh kebutuhan dan kelengkapan data.</p>'}
      </section>
      ${excluded}
      <section class="panel"><p class="eyebrow">02 · Normalisasi</p><h3>Semua kriteria menjadi skala 0–1</h3><p class="muted">Nilai lebih besar berarti lebih sesuai dengan definisi kriteria. ${anchorText}</p><p class="muted">Acuan harga dan ulasan diambil dari dataset lengkap, sebelum filter. Harga yang semuanya sama diberi nilai 1; seluruh ulasan nol diberi nilai 0. Kriteria fasilitas/suasana tanpa pilihan dinonaktifkan.</p>
        ${matrixTable(result.featureMatrix, 'Matriks fitur X', { headers: criteria.map(item => item.shortLabel), rowLabels: candidates.map(item => item.shop.coffee_shop_id) })}
      </section>
      <section class="panel"><p class="eyebrow">03 · Bobot</p><h3>Prioritas menjadi bobot</h3><p class="muted">wⱼ = prioritasⱼ / jumlah prioritas aktif. Kriteria yang diabaikan tidak ikut menjadi kolom X.</p>${weights}</section>
      <section class="panel"><p class="eyebrow">04 · Perkalian manual</p><h3>Xw = s</h3><p class="muted">(${candidates.length} × ${criteria.length}) × (${criteria.length} × 1) = (${candidates.length} × 1). Skor setiap tempat adalah jumlah nilai fitur yang dikalikan bobotnya.</p>
        ${candidates.length ? `<div class="field"><label for="matrix-candidate">Telusuri satu coffee shop</label><select id="matrix-candidate" data-matrix-candidate>${result.ranking.map(item => `<option value="${escapeHTML(item.shop.coffee_shop_id)}">${escapeHTML(item.shop.name)}</option>`).join('')}</select></div><div data-candidate-calculation></div>
        <div class="table-scroll"><table class="data-table"><caption>Urutan seluruh kandidat</caption><thead><tr><th>Peringkat</th><th>Coffee shop</th><th>Skor s (0–1)</th><th>Tampilan /100</th></tr></thead><tbody>${result.ranking.map((item, i) => `<tr><td>${i + 1}</td><th scope="row"><a href="#/detail/${encodeURIComponent(item.shop.coffee_shop_id)}?from=matrix">${escapeHTML(item.shop.name)}</a></th><td>${number(item.score)}</td><td>${number(item.score * 100, 2)}</td></tr>`).join('')}</tbody></table></div>` : '<p>Skor tidak dihitung karena tidak ada kandidat.</p>'}
        <p class="muted">Skor bukan persentase akurasi atau probabilitas kepuasan. Skor seri diurutkan berdasarkan jarak, lalu ID. Pengurutan memakai angka asli.</p>
      </section>`;
  }

  function candidateCalculation(state, id) {
    const result = state.recommendation;
    const candidate = result?.candidates.find(item => item.shop.coffee_shop_id === id);
    const target = state.container.querySelector('[data-candidate-calculation]');
    if (!candidate || !target) return;
    const calculation = candidate.features.map((feature, i) => `${number(feature)} × ${number(result.weights[i])}`).join(' + ');
    target.innerHTML = `<div class="math-result"><p><strong>${escapeHTML(candidate.shop.name)}</strong></p><p class="math-formula">${calculation} = <strong>${number(candidate.score)}</strong></p><div class="contribution-list">${result.activeCriteria.map((criterion, i) => `<div class="contribution-row"><span>${escapeHTML(criterion.label)}</span><div class="contribution-track" aria-hidden="true"><span class="contribution-fill" style="width:${Math.max(0, Math.min(100, candidate.contributions[i] * 100))}%"></span></div><strong>${number(candidate.contributions[i])}</strong></div>`).join('')}</div><p class="muted">Panjang batang menunjukkan kontribusi terhadap total maksimum 1, bukan nilai rating baru.</p></div>`;
  }

  function learningMarkup(state) {
    const M = state.math;
    const example = M.scoreRecommendations(EXAMPLE_X, [1, 2, 1]);
    const base = `<section class="panel"><div class="section-heading"><div><p class="eyebrow">Simulasi 3 coffee shop × 3 kriteria</p><h2>Contoh kecil, perhitungan terbuka</h2></div><span class="tag">Mode belajar</span></div><p>Contoh ini terpisah dari hasil rekomendasimu. Rating 4; 4,5; 5 dinormalisasi dengan membagi 5. Jarak 2; 4; 6 km adalah asumsi latihan, bukan hasil koordinat CSV. Dua fasilitas pilihan cocok sebanyak 1; 2; 1.</p>
      ${matrixTable(EXAMPLE_X, 'Matriks contoh X', { headers: EXAMPLE_HEADERS, rowLabels: EXAMPLE_NAMES })}
      <p class="math-formula">w = (0,25; 0,50; 0,25)ᵀ → Xw = (${example.scores.map(value => number(value, 3)).join('; ')})ᵀ</p><p><strong>Contoh manual B:</strong> 0,9 × 0,25 + 0,6 × 0,50 + 1 × 0,25 = 0,775. Urutannya B, A, lalu C.</p></section>`;

    const operations = panel('1. Matriks, operasi, dan determinan', 'Matriks menyusun angka menurut baris dan kolom. Penjumlahan memerlukan ukuran sama; perkalian memerlukan kolom A = baris B. Determinan hanya untuk matriks persegi dan merupakan demonstrasi sifat matriks.', `
      <form class="math-form" data-matrix-form="operations"><div class="math-grid">
        <div class="field"><label for="matrix-input-a">Matriks A (JSON)</label><textarea id="matrix-input-a" rows="4" spellcheck="false">[[1,2],[3,4]]</textarea></div>
        <div class="field"><label for="matrix-input-b">Matriks B (JSON)</label><textarea id="matrix-input-b" rows="4" spellcheck="false">[[5,6],[7,8]]</textarea><small class="muted">B dipakai untuk tambah dan kali.</small></div></div>
        <div class="field-row"><div class="field"><label for="matrix-operation">Operasi</label><select id="matrix-operation"><option value="matrixAdd">Penjumlahan A + B</option><option value="matrixMultiply">Perkalian AB</option><option value="transpose">Transpose Aᵀ</option><option value="scalarMultiply">Skalar kA</option><option value="det2">Determinan 2 × 2</option><option value="det3">Determinan 3 × 3</option></select></div><div class="field"><label for="matrix-scalar">Skalar k</label><input id="matrix-scalar" type="number" step="any" value="2"><small class="muted">Dipakai hanya untuk kA.</small></div></div>
        <button class="button button-primary" type="submit">Hitung operasi</button></form><div class="math-result" data-operations-result aria-live="polite"></div>
        <p class="muted">Rumus: (A+B)ᵢⱼ = aᵢⱼ+bᵢⱼ; (AB)ᵢⱼ = Σₖ aᵢₖbₖⱼ; (Aᵀ)ⱼᵢ = aᵢⱼ; (kA)ᵢⱼ = kaᵢⱼ. det₂ = ad−bc; det₃ = a(ei−fh)−b(di−fg)+c(dh−eg).</p>`, true);

    const vectors = panel('2. Vektor, dot product, norma, dan kemiripan', 'Profil dan bobot adalah vektor. Dot product menghasilkan skor satu coffee shop; norma dipakai dalam cosine. Cosine membandingkan arah, sedangkan Euclidean mengukur jarak fitur.', `
      <form class="math-form" data-matrix-form="vectors"><div class="math-grid"><div class="field"><label for="matrix-vector-u">Vektor u (JSON)</label><textarea id="matrix-vector-u" rows="2" spellcheck="false">[3,4]</textarea></div><div class="field"><label for="matrix-vector-v">Vektor v (JSON)</label><textarea id="matrix-vector-v" rows="2" spellcheck="false">[4,3]</textarea></div></div><div class="field"><label for="matrix-vector-operation">Operasi vektor</label><select id="matrix-vector-operation"><option value="dot">Dot product u · v</option><option value="vectorNorm">Norma ||u||₂</option><option value="cosineSimilarity">Cosine similarity</option><option value="euclideanDistance">Euclidean distance</option></select></div><button class="button button-primary" type="submit">Hitung vektor</button></form><div class="math-result" data-vector-result aria-live="polite"></div>
      <p class="muted">u · v = Σᵢuᵢvᵢ; ||u||₂ = √Σᵢuᵢ²; cosine = (u · v)/(||u||₂ ||v||₂); d = ||u−v||₂. Cosine untuk vektor nol tidak terdefinisi. Jarak fitur bukan kilometer dari latitude/longitude.</p>`);

    const spl = panel('3. SPL dan Operasi Baris Elementer', 'SPL menerjemahkan hubungan antarprioritas menjadi persamaan. Gauss–Jordan manual menukar baris, membagi baris dengan pivot bukan nol, dan menambahkan kelipatan baris lain. Semua kolom augmented ikut dioperasikan.', `
      <div class="field"><label for="matrix-spl-preset">Skenario persamaan</label><select id="matrix-spl-preset">${Object.entries(SYSTEMS).map(([key, value]) => `<option value="${key}">${escapeHTML(value.title)}</option>`).join('')}</select></div><div data-spl-result></div>
      <p class="muted">OBE: Rᵢ ↔ Rⱼ; Rᵢ ← kRᵢ dengan k ≠ 0; Rᵢ ← Rᵢ+kRⱼ dengan i ≠ j. Input tetap utuh; setiap langkah menyimpan salinan matriks. Rank di sini adalah rank numerik dengan toleransi.</p>`);

    const span = panel('4. Ruang vektor dan span', 'Profil tiga kriteria berada di ℝ³. Himpunan profil yang dibatasi [0,1]³ bukan subruang: mengalikannya dengan 2 dapat keluar dari batas. Span adalah seluruh kombinasi linear generator.', `
      <p class="math-formula">v₁ = (1,0,0); v₂ = (0,1,0). Cari c₁v₁ + c₂v₂ = target.</p><div class="field"><label for="matrix-span-target">Target</label><select id="matrix-span-target"><option value="inside">(2,3,0) — contoh di dalam span</option><option value="outside">(0,0,1) — contoh di luar span</option></select></div><div data-span-result aria-live="polite"></div><p class="muted">Generator disusun sebagai kolom G berukuran 3 × 2, lalu solver manual menyelesaikan Gc = target. Pemeriksaan span menjelaskan representasi fitur; ia tidak menentukan peringkat coffee shop.</p>`);

    const eigen = panel('5. Kovarians, nilai eigen, dan vektor eigen', 'Eigen memenuhi Cq = λq untuk q bukan nol. Eksplorasi ini memakai matriks real simetris 2 × 2 dan fungsi eigen manual. Arah variasi data tidak otomatis menjadi bobot preferensi pengguna.', `
      <div class="field"><label for="matrix-eigen-case">Matriks contoh</label><select id="matrix-eigen-case"><option value="covariance">Kovarians rating & kedekatan 3 contoh</option><option value="identity">Identitas: nilai eigen berulang</option><option value="zero">Matriks nol: nilai eigen nol</option></select></div><div data-eigen-result></div>`);

    const transform = panel('6. Transformasi linear untuk kontribusi skor', 'Dengan matriks T tetap, L(x) = Tx memenuhi L(u+v) = L(u)+L(v) dan L(αu) = αL(u). Pemetaan skor memakai bobot tetap; normalisasi, clipping, filter, dan pengurutan tidak semuanya linear.', `
      <p class="math-formula">T = diag(0,25; 0,50; 0,25), berukuran 3 × 3.</p><div class="field"><label for="matrix-transform-profile">Profil contoh</label><select id="matrix-transform-profile">${EXAMPLE_NAMES.map((name, i) => `<option value="${i}"${i === 1 ? ' selected' : ''}>${escapeHTML(name)}</option>`).join('')}</select></div><div data-transform-result></div><p class="muted">Untuk contoh A dan B, Lw(xA+xB) = 1,5 dan Lw(xA)+Lw(xB) = 0,725+0,775 = 1,5. Penjumlahan ini sah di ℝ³ walaupun hasil profilnya keluar dari [0,1]³.</p>`);

    const ratings = panel('7. Matriks penilaian latihan dari CSV', 'user_ratings.csv berisi penilaian SIMULASI untuk latihan, bukan ulasan pelanggan tentang coffee shop nyata. Data ini dipisahkan dari rating publik dan tidak digunakan untuk skor rekomendasi utama. Sel kosong berarti belum dinilai, bukan rating nol.', ratingMarkup(state));
    return base + `<div class="math-sections">${operations}${vectors}${spl}${span}${eigen}${transform}${ratings}</div><div class="notice"><strong>Peran algoritma.</strong> Perkalian matriks dan dot product dipakai pada rekomendasi. Determinan, OBE/SPL, span, dan eigen adalah demonstrasi/eksplorasi. Nilai pada layar dibulatkan; operasi memakai angka asli dari modul manual.</div>`;
  }

  function ratingMarkup(state) {
    if (!root.BrewspotData || !state.ratings.length) return '<p class="muted">Dataset penilaian pengguna belum tersedia.</p>';
    const matrix = root.BrewspotData.buildRatingMatrix(state.shops, state.ratings);
    state.ratingMatrix = matrix;
    if (!matrix.users.length) return '<p>Belum ada pengguna yang dapat dibandingkan.</p>';
    return `<p><strong>${matrix.users.length} pengguna anonim dalam latihan</strong> · ${matrix.shopIds.length} coffee shop · ${matrix.counts.observed} penilaian simulasi · ${matrix.counts.missing} sel belum dinilai.</p>
      ${matrixTable(matrix.values, 'Matriks rating R (simulasi) dari CSV', { headers: matrix.shopIds, rowLabels: matrix.users, nullLabel: 'Belum dinilai; bukan nol' })}
      <details class="details-panel"><summary>Lihat mask data tersedia</summary><p class="muted">Mask 1 = sudah dinilai, 0 = belum dinilai. Angka nol ini hanya penanda keberadaan data.</p>${matrixTable(matrix.mask, 'Mask observasi', { headers: matrix.shopIds, rowLabels: matrix.users })}</details>
      <div class="field-row"><div class="field"><label for="matrix-user-one">Pengguna pertama</label><select id="matrix-user-one">${matrix.users.map(user => `<option value="${escapeHTML(user)}">${escapeHTML(user)}</option>`).join('')}</select></div><div class="field"><label for="matrix-user-two">Pengguna kedua</label><select id="matrix-user-two">${matrix.users.map((user, i) => `<option value="${escapeHTML(user)}"${i === 1 ? ' selected' : ''}>${escapeHTML(user)}</option>`).join('')}</select></div></div><div data-user-similarity aria-live="polite"></div><p class="muted">Latihan ini memakai minimal tiga tempat yang sama-sama dinilai. Ambang tersebut adalah aturan demonstrasi, bukan standar universal. Kemiripan ini tidak mengubah skor rekomendasi berbasis enam kriteria.</p>`;
  }

  function calculateOperation(state) {
    const output = state.container.querySelector('[data-operations-result]');
    try {
      const A = readJSON(state, '#matrix-input-a', 'A', true);
      const operation = state.container.querySelector('#matrix-operation').value;
      const M = state.math;
      let result;
      let manual;
      if (operation === 'matrixAdd' || operation === 'matrixMultiply') {
        const B = readJSON(state, '#matrix-input-b', 'B', true);
        result = M[operation](A, B);
        manual = operation === 'matrixAdd'
          ? `Elemen pertama: ${number(A[0][0])} + ${number(B[0][0])} = ${number(result[0][0])}.`
          : `Elemen pertama (baris 1 × kolom 1): ${A[0].map((value, k) => `${number(value)} × ${number(B[k][0])}`).join(' + ')} = ${number(result[0][0])}.`;
      } else if (operation === 'scalarMultiply') {
        const scalarText = state.container.querySelector('#matrix-scalar').value.trim();
        if (!scalarText) throw new TypeError('Skalar k harus diisi.');
        const scalar = Number(scalarText);
        result = M.scalarMultiply(A, scalar);
        manual = `Setiap elemen dikalikan ${number(scalar)}. Contoh: ${number(scalar)} × ${number(A[0][0])} = ${number(result[0][0])}.`;
      } else if (operation === 'transpose') {
        result = M.transpose(A);
        manual = `Baris dan kolom bertukar. Ukuran ${A.length} × ${A[0].length} menjadi ${result.length} × ${result[0].length}.`;
      } else if (operation === 'det2' || operation === 'det3') {
        result = M[operation](A);
        manual = operation === 'det2'
          ? `${number(A[0][0])} × ${number(A[1][1])} − ${number(A[0][1])} × ${number(A[1][0])} = ${number(result)}.`
          : 'Periksa ekspansi baris pertama: a(ei−fh) − b(di−fg) + c(dh−eg).';
      } else throw new TypeError('Pilih operasi yang tersedia.');
      output.innerHTML = (Array.isArray(result) ? matrixTable(result, 'Hasil operasi manual') : `<p class="math-formula">Determinan = <strong>${number(result)}</strong></p>`) + `<p>${manual}</p>`;
    } catch (error) { output.innerHTML = errorHTML(error); }
  }

  function calculateVectors(state) {
    const output = state.container.querySelector('[data-vector-result]');
    try {
      const u = readJSON(state, '#matrix-vector-u', 'u', false);
      const operation = state.container.querySelector('#matrix-vector-operation').value;
      let result, explanation;
      if (operation === 'vectorNorm') {
        result = state.math.vectorNorm(u);
        explanation = `||u||₂ = √(${u.map(value => `(${number(value)})²`).join(' + ')}).`;
      } else {
        const v = readJSON(state, '#matrix-vector-v', 'v', false);
        if (!['dot', 'cosineSimilarity', 'euclideanDistance'].includes(operation)) throw new TypeError('Pilih operasi yang tersedia.');
        result = state.math[operation](u, v);
        explanation = operation === 'dot'
          ? `${u.map((value, i) => `${number(value)} × ${number(v[i])}`).join(' + ')}.`
          : operation === 'cosineSimilarity'
            ? 'Cosine = dot product dibagi perkalian kedua norma. Fungsi menskalakan vektor lebih dahulu agar penguadratan angka besar tidak mudah overflow.'
            : `Jarak = √(${u.map((value, i) => `(${number(value)} − ${number(v[i])})²`).join(' + ')}).`;
        if (operation === 'cosineSimilarity') {
          try {
            explanation = `Pembilang dot product = ${number(state.math.dot(u, v))}; norma u = ${number(state.math.vectorNorm(u))}, norma v = ${number(state.math.vectorNorm(v))}.`;
          } catch (_) {
            // Penjelasan perkalian mentah dapat overflow walau cosine berskala tetap sah.
          }
        }
      }
      output.innerHTML = `<p class="math-formula">Hasil = <strong>${number(result)}</strong></p><p>${explanation}</p><p class="muted">Vektor u berdimensi ${u.length}. Hasil operasi ini adalah satu skalar.</p>`;
    } catch (error) { output.innerHTML = errorHTML(error); }
  }

  function renderSPL(state, key) {
    const preset = SYSTEMS[key];
    const target = state.container.querySelector('[data-spl-result]');
    try {
      const result = state.math.solveSPL(preset.A, preset.b);
      state.spl = { preset, result, step: 0 };
      const determinant = preset.A.length === 3 ? state.math.det3(preset.A) : state.math.det2(preset.A);
      const solution = result.status === 'unique'
        ? matrixTable(vectorColumn(result.solution), 'Solusi x', { headers: ['Nilai'] })
        : result.status === 'infinite'
          ? `${matrixTable(vectorColumn(result.particularSolution), 'Solusi khusus xₚ', { headers: ['Nilai'] })}${matrixTable(result.nullspaceBasis, 'Basis ruang nol (setiap baris satu vektor)')}<p>x = xₚ + kombinasi linear basis ruang nol.</p>`
          : `<p>${result.status === 'inconsistent' ? 'Tidak ada vektor yang memenuhi seluruh persamaan.' : 'Solusi tidak diberikan sebagai hasil pasti pada toleransi ini.'}</p>`;
      target.innerHTML = `<p class="math-formula">${escapeHTML(preset.equations)}</p><div class="tag-list"><span class="tag">${escapeHTML(STATUS_LABELS[result.status])}</span><span class="tag">det(A) = ${number(determinant)}</span></div><p class="muted">A: ${preset.A.length} × ${preset.A[0].length}; [A|b]: ${preset.A.length} × ${preset.A[0].length + 1}. Rank A: ${result.rankA}; rank augmented: ${result.rankAugmented === null ? 'belum dipastikan' : result.rankAugmented}; norma residual: ${number(result.residualNorm)}.</p>${solution}<p>${escapeHTML(preset.manual)}</p>${result.warnings.length ? `<div class="notice">${result.warnings.map(escapeHTML).join(' ')}</div>` : ''}<div class="step-controls"><button class="button button-secondary" type="button" data-obe="previous">Sebelumnya</button><button class="button button-primary" type="button" data-obe="next">Berikutnya</button><button class="button button-secondary" type="button" data-obe="reset">Ulangi</button></div><div data-obe-frame aria-live="polite"></div>`;
      renderOBEStep(state);
    } catch (error) { target.innerHTML = errorHTML(error); }
  }

  function renderOBEStep(state) {
    const { result, preset, step } = state.spl;
    const snapshot = result.steps[step];
    const previous = step ? result.steps[step - 1].matrix : null;
    const changed = snapshot.matrix.reduce((rows, row, i) => {
      if (previous && row.some((value, j) => value !== previous[i][j])) rows.push(i);
      return rows;
    }, []);
    state.container.querySelector('[data-obe-frame]').innerHTML = `<p><strong>Langkah ${step} dari ${result.steps.length - 1}</strong> · ${escapeHTML(snapshot.operation)}</p>${matrixTable(snapshot.matrix, 'Matriks augmented [A|b]', { headers: preset.columns, highlighted: changed })}<p class="muted">Baris yang berubah diberi penanda. Partial pivoting dapat menghasilkan urutan OBE berbeda dari hitungan kertas, dengan solusi yang sama.</p>`;
    state.container.querySelector('[data-obe="previous"]').disabled = step === 0;
    state.container.querySelector('[data-obe="next"]').disabled = step === result.steps.length - 1;
    state.container.querySelector('[data-obe="reset"]').disabled = step === 0;
  }

  function renderSpan(state) {
    const target = state.container.querySelector('#matrix-span-target').value === 'inside' ? [2, 3, 0] : [0, 0, 1];
    const result = state.math.analyzeSpan([[1, 0, 0], [0, 1, 0]], target);
    state.container.querySelector('[data-span-result]').innerHTML = `<div class="math-result"><strong>${result.inSpan ? 'Target berada dalam span.' : 'Target berada di luar span.'}</strong><p>Rank generator = ${result.rank}; kedua generator ${result.independent ? 'bebas linear' : 'bergantung linear'}.</p><p>${result.inSpan ? '2(1,0,0) + 3(0,1,0) = (2,3,0).' : 'Komponen ketiga setiap kombinasi v₁ dan v₂ selalu nol, sehingga tidak dapat menghasilkan (0,0,1).'}</p></div>`;
  }

  function renderEigen(state) {
    const mode = state.container.querySelector('#matrix-eigen-case').value;
    const target = state.container.querySelector('[data-eigen-result]');
    try {
      const covariance = state.math.sampleCovariance(EXAMPLE_X.map(row => [row[0], row[1]]));
      const C = mode === 'identity' ? [[1, 0], [0, 1]] : mode === 'zero' ? [[0, 0], [0, 0]] : covariance.covariance;
      const eigen = state.math.eigenSymmetric2x2(C);
      const preliminary = mode === 'covariance'
        ? `<p>Rata-rata kolom μ = (${covariance.mean.map(value => number(value, 3)).join('; ')}). Kovarians sampel C = ZcᵀZc / (n−1), dengan n = 3.</p>${matrixTable(covariance.centered, 'Data terpusat Zc', { headers: ['Rating', 'Kedekatan'], rowLabels: EXAMPLE_NAMES })}`
        : `<p>${mode === 'identity' ? 'Matriks identitas memiliki nilai eigen 1 berulang. Basis koordinat adalah pilihan eigenvector yang sah.' : 'Matriks nol memiliki nilai eigen 0. Setiap vektor bukan nol adalah eigenvector; fungsi memilih basis koordinat.'}</p>`;
      target.innerHTML = `${preliminary}${matrixTable(C, 'Matriks C simetris')}<p class="math-formula">Untuk C = [[a,b],[b,d]], λ₁,₂ = (a+d ± √((a−d)²+4b²)) / 2.</p><div class="table-scroll"><table class="data-table"><thead><tr><th>Pasangan</th><th>Nilai eigen λ</th><th>Vektor eigen q (norma 1)</th><th>||Cq−λq||₂</th></tr></thead><tbody>${eigen.eigenvalues.map((value, i) => `<tr><th scope="row">${i + 1}</th><td>${number(value)}</td><td>(${eigen.eigenvectors[i].map(item => number(item)).join('; ')})ᵀ</td><td>${number(eigen.residualNorms[i])}</td></tr>`).join('')}</tbody></table></div>${mode === 'covariance' ? `<p><strong>Periksa manual:</strong> q₁ = (1,−2)ᵀ/√5, Cq₁ = (0,05; −0,10)ᵀ/√5 = 0,05q₁. Untuk q₂ = (2,1)ᵀ/√5, Cq₂ = 0.</p>${matrixTable(vectorColumn(state.math.matVec(covariance.centered, eigen.eigenvectors[0])), 'Proyeksi Zc q₁', { headers: ['Koordinat proyeksi'], rowLabels: EXAMPLE_NAMES })}` : ''}<p class="muted">Vektor q dan −q sama-sama sah. Nilai eigen nol sah; vektor eigen nol tidak sah. Residual sangat kecil adalah efek floating point. Komponen eigenvector dapat negatif, sehingga arah ini tidak langsung digunakan sebagai bobot rekomendasi.</p>`;
    } catch (error) { target.innerHTML = errorHTML(error); }
  }

  function renderTransform(state) {
    const index = Number(state.container.querySelector('#matrix-transform-profile').value);
    const profile = EXAMPLE_X[index];
    const T = state.math.diagonal(EXAMPLE_W);
    const contributions = state.math.linearTransform(T, profile);
    const score = state.math.dot(profile, EXAMPLE_W);
    state.container.querySelector('[data-transform-result]').innerHTML = `<div class="math-grid">${matrixTable(T, 'Transformasi T')}${matrixTable(vectorColumn(profile), 'Profil x', { headers: ['Nilai'], rowLabels: EXAMPLE_HEADERS })}${matrixTable(vectorColumn(contributions), 'Kontribusi Tx', { headers: ['Kontribusi'], rowLabels: EXAMPLE_HEADERS })}</div><p class="math-formula">Jumlah kontribusi = ${contributions.map(value => number(value)).join(' + ')} = <strong>${number(score)}</strong>.</p><p class="muted">T memetakan ℝ³ ke ℝ³. Pemetaan skor wᵀx memetakan ℝ³ ke ℝ. Pada matriks profil yang disimpan per baris, kontribusi seluruh tempat ditulis XD dengan D = diag(w).</p>`;
  }

  function renderUserSimilarity(state) {
    if (!state.ratingMatrix) return;
    const first = state.container.querySelector('#matrix-user-one').value;
    const second = state.container.querySelector('#matrix-user-two').value;
    const matrix = state.ratingMatrix;
    const u = matrix.values[matrix.users.indexOf(first)];
    const v = matrix.values[matrix.users.indexOf(second)];
    const a = [], b = [], shared = [];
    for (let j = 0; j < matrix.shopIds.length; j++) {
      if (u[j] !== null && v[j] !== null) {
        a.push(u[j]); b.push(v[j]); shared.push(matrix.shopIds[j]);
      }
    }
    const target = state.container.querySelector('[data-user-similarity]');
    if (first === second) {
      target.innerHTML = '<div class="notice">Pilih dua pengguna berbeda untuk mempelajari kemiripan.</div>';
      return;
    }
    if (shared.length < 3) {
      target.innerHTML = `<div class="notice">Baru ${shared.length} coffee shop yang sama-sama dinilai. Belum cukup untuk ambang latihan ini; tidak ada nilai kemiripan yang dibuat-buat.</div>`;
      return;
    }
    const similarity = state.math.cosineSimilarity(a, b);
    target.innerHTML = `<div class="math-result"><p><strong>${shared.length} tempat bersama:</strong> ${shared.map(escapeHTML).join(', ')}.</p><p>u = (${a.map(value => number(value)).join('; ')}); v = (${b.map(value => number(value)).join('; ')}).</p><p class="math-formula">cosine(u,v) = ${number(state.math.dot(a, b))} / (${number(state.math.vectorNorm(a))} × ${number(state.math.vectorNorm(b))}) = <strong>${number(similarity)}</strong></p></div>`;
  }

  function setMode(state, mode) {
    if (!['result', 'learn'].includes(mode)) return;
    state.mode = mode;
    state.container.querySelectorAll('[data-matrix-pane]').forEach(pane => { pane.hidden = pane.dataset.matrixPane !== mode; });
    state.container.querySelectorAll('.segmented [data-matrix-mode]').forEach(button => {
      const active = button.dataset.matrixMode === mode;
      button.setAttribute('aria-pressed', String(active));
      button.classList.toggle('is-active', active);
    });
  }

  function bindEvents(state) {
    const options = { signal: state.abort.signal };
    state.container.addEventListener('click', event => {
      const modeButton = event.target.closest('[data-matrix-mode]');
      if (modeButton) { setMode(state, modeButton.dataset.matrixMode); return; }
      const stepButton = event.target.closest('[data-obe]');
      if (stepButton && state.spl) {
        const direction = stepButton.dataset.obe;
        state.spl.step = direction === 'reset' ? 0 : Math.max(0, Math.min(state.spl.result.steps.length - 1, state.spl.step + (direction === 'next' ? 1 : -1)));
        renderOBEStep(state);
      }
    }, options);
    state.container.addEventListener('submit', event => {
      const kind = event.target.dataset.matrixForm;
      if (!kind) return;
      event.preventDefault();
      if (kind === 'operations') calculateOperation(state);
      if (kind === 'vectors') calculateVectors(state);
    }, options);
    state.container.addEventListener('change', event => {
      if (event.target.matches('[data-matrix-candidate]')) candidateCalculation(state, event.target.value);
      if (event.target.id === 'matrix-spl-preset') renderSPL(state, event.target.value);
      if (event.target.id === 'matrix-span-target') renderSpan(state);
      if (event.target.id === 'matrix-eigen-case') renderEigen(state);
      if (event.target.id === 'matrix-transform-profile') renderTransform(state);
      if (['matrix-user-one', 'matrix-user-two'].includes(event.target.id)) renderUserSimilarity(state);
    }, options);
  }

  function destroy() {
    if (current) current.abort.abort();
    current = null;
  }

  function render(container, { recommendation = null, shops = [], ratings = [] } = {}) {
    destroy();
    if (!container || typeof container.querySelector !== 'function') throw new TypeError('Wadah halaman matriks tidak valid.');
    if (!root.BrewspotMath) {
      container.innerHTML = empty('Modul matematika belum dimuat', '<p>Periksa file js/brewspot_math.js, lalu muat ulang halaman.</p>');
      return;
    }
    const state = { container, recommendation, shops, ratings, math: root.BrewspotMath, abort: new AbortController(), mode: recommendation ? 'result' : 'learn', spl: null, ratingMatrix: null };
    current = state;
    container.innerHTML = `<header class="page-heading"><p class="eyebrow">Di balik rekomendasi</p><h1>Setiap skor punya cerita.</h1><p class="lead">Ikuti data, bobot, dan operasi matriks yang menghasilkan pilihanmu. Atau mulai dari contoh kecil yang bisa dihitung di kertas.</p></header><div class="segmented" role="group" aria-label="Mode halaman perhitungan"><button type="button" data-matrix-mode="result" aria-pressed="false">Hasil rekomendasimu</button><button type="button" data-matrix-mode="learn" aria-pressed="false">Contoh belajar</button></div>${!recommendation ? '<div class="notice">Belum ada hasil aktif. Contoh belajar dapat digunakan sekarang; <a href="#/recommendations">buat rekomendasi</a> untuk menelusuri skor dari pilihanmu.</div>' : ''}<section data-matrix-pane="result">${recommendationMarkup(recommendation)}</section><section data-matrix-pane="learn">${learningMarkup(state)}</section>`;
    bindEvents(state);
    setMode(state, state.mode);
    if (recommendation?.ranking.length) candidateCalculation(state, recommendation.ranking[0].shop.coffee_shop_id);
    calculateOperation(state);
    calculateVectors(state);
    renderSPL(state, 'unique');
    renderSpan(state);
    renderEigen(state);
    renderTransform(state);
    renderUserSimilarity(state);
  }

  root.BrewspotMatrixPage = Object.freeze({ render, destroy });
})(typeof globalThis !== 'undefined' ? globalThis : this);

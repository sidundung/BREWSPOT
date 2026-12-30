## Pengujian revisi 1.3.0

- 48/48 tes matematika manual lulus (tidak diubah).
- 22/22 tes CSV dan rekomendasi untuk dataset baru lulus, termasuk tidak ada sel kosong, enam fitur aktif, dan 35 rating simulasi.
- 6/6 pemeriksaan kontrak tampilan lulus (bukan verifikasi screenshot).
- Browser dan foto asli pada mesin pengguna belum diverifikasi; perlu uji manual di laptop.

---

# BREWSPOT — Hasil pengujian dan pemeriksaan lokal

Tanggal pencatatan: **30 Desember 2026**. Paket: **Website BREWSPOT 1.2.0**.

Dataset utama sekarang berisi tujuh profil coffee shop dari sumber publik di kawasan Rumbai. Dataset penilaian latihan tetap berisi lima pengguna anonim dan 20 nilai simulasi. Rincian sumber dan keterbatasan tiap kolom ada pada [SUMBER_DATA_RUMBAI.md](SUMBER_DATA_RUMBAI.md).

## 1. Hasil verifikasi versi 1.2.0

| Kelompok | Hasil | Cakupan dan status pelaksanaan |
| --- | --- | --- |
| CSV dan mesin rekomendasi | **27/27 lulus** | Dijalankan pada revisi 1.2.0: tujuh profil publik, sumber/ID, nilai kosong, filter, normalisasi, skor, dan matriks latihan. Fixture simulasi terpisah tetap menguji seluruh enam kriteria. |
| Integrasi DOM dengan JSDOM | **14/14 kelompok lulus** | Dijalankan pada revisi 1.2.0: navigasi, nama/alamat, form, tujuh skor, empat marker, detail Lappo, pemisahan penilaian simulasi, serta panel matriks. Tidak ada error JavaScript pada skenario yang diperiksa. |
| Server lokal melalui HTTP | **9/9 lulus** | Dijalankan pada revisi 1.2.0: delapan URL berhasil dimuat dengan isi dan MIME sesuai, satu URL tidak ada menghasilkan 404. |
| Sintaks modul antarmuka yang berubah | **Lulus** | `node --check` untuk app.js, ui.js, map.js, dan matrix-page.js. Config serta modul pendukung juga dimuat saat tes data/DOM. |
| Algoritma matematika manual | **48/48 lulus pada pengujian dasar terdahulu** | Suite matematika tidak dijalankan ulang pada revisi data ini. `js/brewspot_math.js` diperiksa identik byte per byte dengan paket 1.1.0. |
| Berkas yang dipertahankan | **Identik byte per byte** | Modul matematika, `data/user_ratings.csv`, dan `css/styles.css` dibandingkan dengan ZIP 1.1.0 sebelum pengemasan ulang. |

Riwayat pengujian mencakup **89 kasus/kelompok matematika, data, dan DOM**, yaitu 48 matematika pada pengujian dasar, 27 data pada revisi ini, dan 14 DOM pada revisi ini. Sembilan pemeriksaan HTTP dihitung terpisah. Angka tersebut bukan jumlah uji visual atau pengujian pada perangkat nyata.

Pemeriksaan HTTP menggunakan proses Node lokal dengan port sementara **55143** yang dihentikan setelah selesai. URL yang diperiksa: `/`, `/css/styles.css`, `/js/app.js`, `/js/brewspot_math.js`, `/data/coffee_shops.csv`, `/data/user_ratings.csv`, `/vendor/leaflet/leaflet.js`, `/assets/fonts/inter-latin.woff2`, serta satu URL yang sengaja tidak ada. Isi CSV yang dilayani server sudah memuat Lappo Coffee. Perintah normal pengguna tetap `node server.js` pada port 8000.

## 2. Menjalankan pengujian sendiri

Dari folder proyek:

```bash
node tests/math.test.js
node tests/data-engine.test.js
```

Kedua suite tersebut memakai modul bawaan Node dan tidak memerlukan instalasi dependency. Untuk tes DOM:

```bash
npm install
npm run test:ui
```

JSDOM 26.1.0 hanya dipakai untuk tes, bukan untuk menjalankan website atau menyelesaikan operasi matriks. Pengujian di lingkungan pengerjaan menggunakan Node.js 24.24.0 dan dependency JSDOM yang sudah tersedia di lokasi sementara. Hasil setiap versi Node/browser belum diuji satu per satu.

## 3. Cakupan integrasi DOM

Keempat belas kelompok uji mencakup hal-hal berikut. Satu kelompok dapat memuat beberapa assertion.

| Area | Hasil yang diperiksa |
| --- | --- |
| Beranda | Statistik tujuh coffee shop, tiga kartu preview, dan ketiga pintasan kebutuhan. |
| Pengaturan awal | Semua pintasan memulai prioritas rating 3 dan ulasan 1; fasilitas/suasana yang belum diketahui tidak otomatis diaktifkan. |
| Rekomendasi | Urutan Gadoca, Papi, Kedai Terang Bintang; seluruh tujuh skor cocok dengan perhitungan pembanding dari CSV. |
| Perubahan preferensi | Hasil lama ditandai sampai dihitung ulang; semua prioritas nol menghasilkan pesan validasi. |
| Syarat harga | Harga kosong tidak diperlakukan sebagai Rp0 dan tidak otomatis lolos batas anggaran. |
| Matriks hasil | Matriks fitur 7 × 2, bobot 0,75 dan 0,25, serta hasil sesuai snapshot rekomendasi terakhir. |
| Operasi dan vektor | Input yang tidak sah dan cosine vektor nol ditangani; kontrol latihan tetap bekerja. |
| OBE/SPL, span, eigen | Pilihan kasus dan status penyelesaian tetap merespons. |
| Matriks latihan | Ukuran 5 × 7, 20 nilai simulasi, 15 sel belum dinilai; nilai kosong tidak menjadi nol. |
| Jelajahi dan peta | Tujuh nama/alamat cocok dengan CSV; empat pin dan tiga tombol lokasi nonaktif untuk koordinat kosong. Filter rating minimal 4,9 menghasilkan dua kartu dan satu pin. |
| Detail Lappo | Rating publik 4,8/5 dari 9 ulasan, alamat dan tautan sumber sesuai CSV. |
| Pemisahan ulasan | Detail Kedai Terang Bintang menampilkan belum ada penilaian pengguna nyata; rata-rata latihan 3,5 tidak ditampilkan sebagai ulasan pelanggan. |
| Konteks dan navigasi | Kembali dari detail, reset, penggantian hasil, titik acuan, dan mode Daftar/Peta mempertahankan konteks yang sesuai. |
| Akses dan kesalahan | Skip link memindahkan fokus; tidak ada error JavaScript yang terdeteksi pada skenario. |

JSDOM memuat sumber lokal. Ukuran media, scroll, dan beberapa API browser disimulasikan; tile OpenStreetMap tidak diunduh. Tes tersebut memeriksa integrasi dan perilaku DOM, bukan posisi/ukuran piksel.

## 4. Perhitungan acuan dataset publik

Preferensi awal tidak mempunyai syarat wajib. Kriteria aktif hanya rating dan jumlah ulasan. Maksimum ulasan dataset adalah 122, sehingga:

```text
w = [0.75, 0.25]ᵀ
fitur_i = [rating_i / 5, jumlah_ulasan_i / 122]
skor_i = 0.75 × fitur_i[0] + 0.25 × fitur_i[1]
```

| ID | Nama | Skor 0–1, dibulatkan | Peringkat |
| --- | --- | ---: | ---: |
| CS003 | Gadoca Coffee x Masrum Yangti Rumbai | 0,958360656 | 1 |
| CS001 | Papi Coffee | 0,955000000 | 2 |
| CS006 | Kedai Terang Bintang Pekanbaru | 0,869590164 | 3 |
| CS004 | LOCA Coffee | 0,838114754 | 4 |
| CS005 | KARSA COFFEE | 0,804016393 | 5 |
| CS002 | JM Cafe and Coffee Shop | 0,788442623 | 6 |
| CS007 | Lappo Coffee | 0,738442623 | 7 |

Contoh Lappo: `0.75 × (4.8 / 5) + 0.25 × (9 / 122) = 0.73844262295`, atau sekitar **73,84/100**. Rating publik 4,8/5 dan skor rekomendasi 73,84/100 mengukur hal berbeda. Tidak ada perlakuan khusus berdasarkan nama tempat. Banyak ulasan bukan jaminan kualitas; pengguna dapat mengubah bobot.

Ketujuh profil memiliki kedua fitur awal. Jika prioritas jarak diaktifkan, hanya empat profil berkoordinat yang memenuhi kebutuhan data; tiga lainnya dikeluarkan dengan alasan. Harga, fasilitas, dan suasana masih kosong: mengaktifkan kriteria tersebut atau memasangnya sebagai syarat wajib dapat menghasilkan nol kandidat. Sistem tidak mengisi nilai palsu atau mengurangi syarat secara otomatis.

Fixture `tests/fixtures/coffee_shops.simulasi.csv` mempertahankan contoh enam profil lama agar normalisasi harga/fasilitas/suasana dan kasus data hilang tetap dapat diuji. Fixture ini tidak dibaca aplikasi. Contoh kecil A/B/C di halaman belajar juga tetap merupakan latihan terpisah.

## 5. Pemeriksaan visual yang masih perlu dilakukan

Tampilan putih/hijau dari versi 1.1.0 dipertahankan. Tidak ada screenshot, verifikasi tata letak per piksel, uji sentuh perangkat nyata, atau pemeriksaan pemuatan tile OpenStreetMap langsung yang diklaim selesai. Browser visual tidak tersedia untuk pemeriksaan proyek lokal di lingkungan pengerjaan.

Jalankan server, lalu periksa dengan browser pada laptop/ponsel presentasi:

| Langkah | Tindakan dan hasil yang diharapkan |
| --- | --- |
| A | Buka localhost pada lebar 1440 px. Nama panjang Gadoca dan Kedai Terang Bintang tidak menutupi tombol atau informasi lain. |
| B | Uji 768, 390, dan 320 px. Navigasi, form, kartu, dan tabel menyesuaikan layar; tabel matriks bergulir di wadahnya. |
| C | Hitung rekomendasi awal. Top 3 adalah Gadoca, Papi, Kedai Terang Bintang, dengan alasan rating/ulasan. |
| D | Pilih semua prioritas Abaikan. Pesan meminta minimal satu kriteria; aplikasi tetap berjalan. |
| E | Pasang batas harga. Hasil kosong menjelaskan harga belum tersedia; tidak muncul klaim harga Rp0. |
| F | Jelajahi lalu cari Lappo. Satu kartu dan satu pin sesuai CSV; detail menampilkan 4,8/5 dari 9 ulasan. |
| G | Buka detail JM atau LOCA. Koordinat kosong dijelaskan dan tidak dibuatkan marker pada titik nol. |
| H | Buka detail Kedai Terang Bintang. Rating publik tampil, sedangkan rating pengguna nyata belum tersedia. |
| I | Buka Matriks. Hasil aktual 7 × 2 terpisah dari latihan rating simulasi 5 × 7 dan contoh A/B/C. |
| J | Ganti titik acuan, buka detail, kembali, dan reset. Konteks hasil/pencarian tidak tercampur. |
| K | Dengan internet, periksa pin, popup, zoom, dan atribusi OpenStreetMap. Putuskan internet untuk memeriksa status gagal memuat tile. |
| L | Gunakan Tab, Shift+Tab, dan Enter. Fokus terlihat, termasuk tombol lokasi nonaktif yang sesuai untuk data kosong. |

Catat perangkat, browser, viewport, serta temuan setelah pemeriksaan. Pengujian otomatis yang lulus hanya menjamin kasus yang diperiksa, bukan ketepatan seluruh sumber publik atau seluruh kondisi jaringan.

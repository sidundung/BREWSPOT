## Pembaruan 1.3.0 — Dataset Lengkap untuk Demonstrasi (30 Desember 2026)

**PENTING:** Semua sel pada `data/coffee_shops.csv` dan `data/user_ratings.csv` sengaja diisi untuk latihan, tetapi **tidak semuanya merupakan data lapangan**. Nama/alamat/rating publik menggunakan snapshot sumber yang sudah ada, sedangkan harga, lima fasilitas, suasana, dan beberapa koordinat perkiraan merupakan **ASUMSI AKADEMIK**, bukan klaim tentang usaha sungguhan. Seluruh 35 rating pengguna merupakan simulasi.

Titik acuan kini bernama **PCR**, **Stadion Kaharuddin Nasution**, dan **Papi Coffee** dengan koordinat referensi lingkungan nyata. Titik untuk CS002, CS004, dan CS006 hanyalah perkiraan area jalan dan ditandai demikian di peta.

Untuk mengganti gambar, baca **`docs/CARA_MENGGANTI_FOTO_DAN_DATA.md`**. Kolom `image_path` pada CSV memuat gambar generik `assets/images/coffee-placeholder.svg`, lalu dapat diganti menjadi `assets/coffee-shops/lappo.jpg` jika file fotonya tersedia. `photo_status` harus `foto_asli` hanya jika itu foto yang benar-benar menggambarkan tempatnya.

Jalankan: `node server.js`, lalu buka `http://localhost:8000`. Tidak perlu memasang paket tambahan. Tes: `npm run test:math`, `npm run test:data`, `npm run test:ui`. Tes UI terakhir adalah pemeriksaan kontrak HTML, **bukan** tes visual browser.

---

# BREWSPOT — Coffee Shop Recommendation System

**Versi proyek: 1.2.0.**

Website proyek Aljabar Matriks menggunakan **HTML, CSS, JavaScript, CSV, Leaflet.js, dan OpenStreetMap**. Perhitungan matriks, skor rekomendasi, SPL, OBE, dan demonstrasi eigen memakai modul JavaScript manual dari tahap sebelumnya.

**Status data: tujuh profil coffee shop memakai nama, alamat, rating, dan jumlah ulasan dari sumber publik yang diperiksa pada 30 Desember 2026. Data profil belum lengkap dan bukan hasil survei lapangan.** Harga, fasilitas, dan suasana belum diketahui. Empat profil mempunyai koordinat bersumber, termasuk koordinat pusat sel Plus Code Lappo; tiga lainnya belum mempunyai koordinat. Titik acuan tetap simulasi dan bukan koordinat PCR yang telah diverifikasi.

**Dua puluh penilaian pengguna masih merupakan latihan simulasi**, bukan ulasan pengunjung terhadap usaha nyata. Penilaian tersebut hanya dipakai pada mode belajar matriks. Rincian sumber dan batas ketelitian tersedia di [docs/SUMBER_DATA_RUMBAI.md](docs/SUMBER_DATA_RUMBAI.md).

## 1. Menjalankan website secara lokal

### Pilihan utama: Node.js

1. Ekstrak paket ke sebuah folder.
2. Buka folder yang berisi `index.html` dan `server.js` melalui VS Code atau terminal.
3. Pastikan Node.js tersedia: jalankan `node --version`. Konfigurasi proyek menerima Node.js minimal versi 18; gunakan versi yang masih didukung.
4. Jalankan:

```bash
node server.js
```

5. Buka [http://localhost:8000](http://localhost:8000) melalui browser.
6. Tekan `Ctrl+C` pada terminal untuk menghentikan server.

**Tidak perlu `npm install` untuk menjalankan website.** Server memakai modul bawaan Node. File CSS, JavaScript, CSV, Leaflet, dan font sudah disertakan. Jika port 8000 sedang digunakan, hentikan server lain yang memakai port tersebut terlebih dahulu.

### Alternatif

Jika Python sudah terpasang, jalankan salah satu perintah berikut dari folder proyek:

```bash
py -m http.server 8000
```

atau:

```bash
python -m http.server 8000
```

Kemudian buka alamat localhost yang sama. Alternatif lain adalah ekstensi **Live Server** di VS Code: buka folder proyek lalu pilih **Open with Live Server** pada file HTML. Gunakan alamat yang ditampilkan oleh Live Server.

**Jangan menjalankan dengan klik ganda file HTML atau alamat `file://`.** Website membaca CSV melalui `fetch`, sehingga perlu dilayani melalui HTTP lokal.

### Memperbarui proyek ke versi 1.2.0

Gunakan **paket ZIP versi 1.2.0 secara utuh**. Mengganti CSV saja akan meninggalkan label simulasi, bobot awal, dan tampilan rating pengguna dari versi lama. Pembaruan dataset harus sejalan dengan konfigurasi, komponen kartu/peta, halaman matriks, HTML, dan dokumentasi pada paket ini. Setelah server dijalankan, tekan **`Ctrl+F5`** jika browser masih menampilkan isi lama dari cache. Perubahan tema putih/hijau yang diperkenalkan pada versi 1.1.0 dipertahankan; algoritma matriks inti dan dependency runtime tidak diganti.

## 2. Halaman dan alur penggunaan

Lima halaman logis memakai satu dokumen HTML dan *hash routing*. Bagian setelah `#` menentukan halaman; tidak diperlukan framework atau aturan routing server tambahan.

| Halaman | Rute | Fungsi |
|---|---|---|
| Beranda | `#/` | Pengenalan, pilihan tujuan kunjungan, dan cuplikan katalog |
| Rekomendasi | `#/recommendations` | Titik acuan, batas anggaran/jarak, fasilitas, suasana, prioritas, dan Top 3 |
| Jelajahi | `#/explore` | Daftar, pencarian, filter, pengurutan, dan peta yang mengikuti hasil |
| Detail | `#/detail/CS002?from=explore` | Informasi satu profil, fasilitas tiga keadaan, sumber, dan lokasi |
| Perhitungan | `#/matrix` | Penjelasan skor aktual dan demonstrasi konsep Aljabar Matriks |

Alur yang disarankan: **Beranda → Rekomendasi → atur kebutuhan → tampilkan hasil → Detail / Peta / Perhitungan**. Kembali dari Detail mempertahankan konteks dalam sesi halaman. Refresh penuh akan memuat ulang aplikasi; aplikasi tidak menyimpan preferensi sebagai akun atau data server.

Pada ponsel tersedia navigasi bawah dan pilihan **Daftar / Peta**. Desain yang diperkenalkan pada versi 1.1.0 dan dipertahankan pada versi 1.2.0 memakai latar konten putih `#ffffff`, header/footer gelap `#10181c`, teks utama `#101517`, dan tombol utama hijau `#00880d`.

Beranda menampilkan judul terpusat **“Temukan tempat. Nikmati momennya.”**, diikuti tiga artikel kebutuhan dengan ikon pada bidang pastel dan tombol hijau. Form pencarian cepat ditempatkan di bawah ketiga pilihan tersebut; cuplikan katalog, langkah penggunaan, dan penjelasan transparansi skor menyusul. Area foto profil tetap ditandai “Foto belum tersedia”.

Pilihan belajar, bersantai, dan berdiskusi saat ini memulai form dengan **dua kriteria awal yang sama: rating dan jumlah ulasan**. Website belum dapat menyimpulkan kecocokan suasana atau fasilitas karena atribut tersebut belum diverifikasi.

Screenshot Gojek yang diberikan pengguna menjadi referensi arah visual dan susunan halaman. Identitas aplikasi tetap **BREWSPOT**; logo, aset situs Gojek, dan screenshot referensi tidak disertakan dalam paket.

## 3. Struktur folder dan fungsi file

| Lokasi relatif | Fungsi |
|---|---|
| `index.html` | Kerangka halaman, navigasi, area konten, dan urutan pemuatan script |
| `css/styles.css` | Sistem desain, komponen, tampilan responsif, dan penyesuaian peta |
| `js/config.js` | Enam kriteria, fasilitas, preferensi awal, titik acuan simulasi, dan konfigurasi tile |
| `js/brewspot_math.js` | Algoritma matriks manual dari tahap sebelumnya; tanpa library penyelesai matriks |
| `js/data.js` | Parser CSV, validasi dataset, penanganan `null`, dan matriks rating pengguna |
| `js/recommendation.js` | Jarak Haversine, filter wajib, normalisasi, skor manual, peringkat, dan alasan |
| `js/ui.js` | Komponen kartu, label, format angka, ikon, dan pengamanan teks dataset saat dirender |
| `js/map.js` | Peta Leaflet, pin, popup, pilihan tempat, dan penanganan kegagalan tile |
| `js/matrix-page.js` | Dua mode halaman matematika dan panel demonstrasi konsep |
| `js/app.js` | Routing, state sesi, formulir, pencarian, hasil, dan penghubung antarhalaman |
| `data/coffee_shops.csv` | Tujuh profil publik parsial dengan sumber dan tanggal pengumpulan |
| `data/user_ratings.csv` | Dua puluh penilaian latihan simulasi dari lima pengguna anonim |
| `vendor/leaflet/leaflet.js` | Library peta Leaflet 1.9.4 lokal |
| `vendor/leaflet/leaflet.css` | CSS bawaan Leaflet |
| `vendor/leaflet/images/` | Aset bawaan: `layers.png`, `layers-2x.png`, `marker-icon.png`, `marker-icon-2x.png`, `marker-shadow.png` |
| `vendor/leaflet/LICENSE` | Lisensi Leaflet BSD-2-Clause |
| `assets/fonts/inter-latin.woff2` | Font Inter variable yang dimuat secara lokal |
| `assets/fonts/OFL.txt` | Lisensi font Inter |
| `server.js` | Server statis lokal tanpa paket tambahan |
| `package.json` | Perintah npm dan dependency pengujian DOM opsional |
| `tests/math.test.js` | Pengujian algoritma matriks manual |
| `tests/data-engine.test.js` | Pengujian parser, dataset, filter, dan rekomendasi |
| `tests/fixtures/coffee_shops.simulasi.csv` | Enam profil simulasi lama untuk regresi aritmetika; tidak dimuat website |
| `tests/ui.test.js` | Pengujian integrasi DOM dengan JSDOM |
| `README.md` | Panduan menjalankan dan memahami proyek |
| `docs/PANDUAN_IMPLEMENTASI.md` | Penjelasan arsitektur, aliran data, normalisasi, contoh hitung, dan lingkup setiap modul |
| `docs/SUMBER_DATA_RUMBAI.md` | Sumber profil publik, koordinat, tanggal pemeriksaan, serta batas data |
| `docs/HASIL_PENGUJIAN.md` | Rincian hasil pengujian otomatis/HTTP dan skenario pemeriksaan browser lokal |
| `THIRD_PARTY_NOTICES.md` | Sumber, versi, lisensi, dan atribusi komponen pihak ketiga |

Pertahankan struktur folder ketika memindahkan proyek karena alamat dataset dan aset bersifat relatif. File JavaScript aplikasi terpisah menurut tanggung jawab; urutan script pada HTML harus dipertahankan.

## 4. Dataset dan nilai yang belum tersedia

Dataset yang dimuat berisi **7 profil publik, 5 pengguna anonim simulasi, dan 20 penilaian latihan**. Matriks latihan berukuran **5 × 7**, dengan **20 nilai terisi dan 15 sel `null`**. Lappo, dengan ID `CS007`, belum mempunyai penilaian latihan sehingga seluruh kolomnya kosong.

- Rating publik dan jumlah ulasan merupakan snapshot listing bisnis publik. Nilainya dapat berubah setelah tanggal pengumpulan; sumber setiap profil tersedia pada halaman Detail dan CSV.
- Detail hanya menghitung rating pengguna nyata dari baris `user_ratings.csv` yang berstatus `observasi`. Belum ada baris demikian pada paket ini, sehingga seluruh detail menampilkan belum tersedia. Dua puluh baris berstatus `simulasi` hanya menjadi data latihan pada halaman Matriks.
- Nilai CSV kosong tetap menjadi `null`. Nol dipakai hanya bila memang merupakan nilai yang diketahui, misalnya jumlah ulasan nol atau fasilitas diketahui tidak tersedia.
- Fasilitas memiliki tiga keadaan: `1` tersedia, `0` tidak tersedia, dan kosong belum diketahui.
- Harga rata-rata, jumlah sampel harga, seluruh fasilitas, dan suasana **kosong untuk semua profil**. Papi, Gadoca, Karsa, dan Lappo mempunyai koordinat; JM, LOCA, dan Kedai Terang Bintang belum mempunyai koordinat. Profil tanpa koordinat tetap ada pada daftar, tetapi tidak mempunyai pin atau jarak.
- Koordinat Lappo adalah pusat sel Plus Code `6PG3HC9H+P45` dari listing, bukan pengukuran GPS atau verifikasi lapangan. Asal koordinat lain dijelaskan dalam catatan profil dan dokumen sumber.
- Jika kriteria terkait dinonaktifkan dan tidak menjadi syarat wajib, nilai yang hilang pada kriteria tersebut tidak menghalangi pemeringkatan.
- Jika nanti diisi, harga berarti rata-rata sampel minuman kopi reguler sebelum pajak dan biaya layanan. Rentang biaya per orang bukan pengganti otomatis untuk kolom ini.

Untuk memperbarui data berikutnya, pertahankan **21 header**, ID unik, dan referensi `coffee_shop_id`. Catat sumber pada `source_url` serta tanggal pemeriksaan pada `collected_at`; kosongkan nilai yang belum diketahui. Jangan mengubah rating latihan menjadi `observasi` hanya agar tampil pada detail. CSV menggunakan koma sebagai pemisah kolom; teks yang memuat koma perlu diberi kutip. Setelah menyimpan, muat ulang halaman. Detail aturan tersedia pada modul data dan [docs/PANDUAN_IMPLEMENTASI.md](docs/PANDUAN_IMPLEMENTASI.md).

## 5. Cara rekomendasi dihitung

Alur utama adalah **filter wajib → normalisasi → bobot aktif → `s = Xw` → pengurutan**. Fungsi `scoreRecommendations` pada modul matematika menghitung skor dan kontribusi melalui algoritma manual.

| Kriteria | Normalisasi pada implementasi |
|---|---|
| Rating publik | `rating / 5` |
| Jumlah ulasan | `jumlah ulasan / jumlah ulasan maksimum dataset` |
| Kedekatan | `max(0, 1 − jarak geografis / 10 km)` |
| Harga | `(harga maksimum − harga) / (harga maksimum − harga minimum)` |
| Fasilitas | `fasilitas pilihan yang tersedia / jumlah fasilitas pilihan` |
| Suasana | `1` jika tag cocok dengan pilihan, `0` jika tidak cocok |

Acuan harga dan ulasan diambil **sebelum filter** dari seluruh nilai yang diketahui pada dataset. Dalam dataset publik ini, jumlah ulasan maksimum adalah **122**. Harga minimum dan maksimum masih `null`, sehingga belum ada profil yang dapat diberi skor harga. Jika kelak seluruh harga yang diketahui sama, nilai harga menjadi 1; jika semua jumlah ulasan yang diketahui nol, nilai ulasannya nol. Ketiadaan seluruh data berbeda dari nilai yang diketahui nol.

Jarak dihitung dari koordinat dengan rumus **Haversine** dan radius bumi 6.371 km. Labelnya “jarak geografis”, bukan jarak rute jalan atau perkiraan waktu tempuh. Konfigurasi titik acuan dan skala 10 km tersedia pada file konfigurasi.

Prioritas form adalah Abaikan = 0, Rendah = 1, Sedang = 2, Tinggi = 3. Kriteria bernilai nol dinonaktifkan. Fasilitas tanpa pilihan dan suasana tanpa pilihan juga dinonaktifkan, lalu bobot aktif dinormalisasi agar jumlahnya 1. Semua kriteria nonaktif menghasilkan pesan agar pengguna memilih minimal satu kriteria.

Default memakai prioritas **rating 3, ulasan 1, dan empat kriteria lainnya 0**. Bobotnya menjadi **0,75 dan 0,25**. Dengan tujuh kandidat, matriks fitur awal berukuran **7 × 2**, bobot **2 × 1**, dan skor **7 × 1**. Tidak ada nilai harga, fasilitas, atau suasana yang ditebak untuk melengkapi matriks.

Batas harga, jarak, serta fasilitas wajib diperiksa sebelum skor. Suasana pada Rekomendasi merupakan preferensi skor; suasana pada Jelajahi merupakan filter daftar. Fasilitas wajib yang belum diketahui tidak dianggap terpenuhi. Sistem menampilkan jumlah hasil yang tersedia, termasuk 0, 1, atau 2; syarat tidak dilonggarkan otomatis.

Dengan preferensi default dan dataset bawaan, Top 3 adalah:

| Peringkat | Profil publik | Skor 0–100, dibulatkan empat desimal |
|---|---|---:|
| 1 | Gadoca Coffee x Masrum Yangti Rumbai — CS003 | 95,8361 |
| 2 | Papi Coffee — CS001 | 95,5000 |
| 3 | Kedai Terang Bintang Pekanbaru — CS006 | 86,9590 |

Sebagai contoh, skor Gadoca adalah `0,75 × (4,9/5) + 0,25 × (109/122)`. Lappo memakai rating publik **4,8 dari 9 ulasan**, dengan skor awal **73,8443/100**; tidak ada bonus khusus untuk memaksakannya ke Top 3. Kartu aplikasi membulatkan skor lebih ringkas daripada tabel di atas.

Titik acuan tetap simulasi; kriteria jarak tidak aktif secara default. Jika skor seri dalam toleransi `1e-12`, urutan memakai jarak yang diketahui lalu ID. **Skor rekomendasi bukan rating publik, persentase akurasi, atau probabilitas kepuasan.** Alasan yang ditampilkan berasal dari syarat yang dipenuhi dan kontribusi kriteria.

## 6. Halaman Aljabar Matriks

Halaman Perhitungan memiliki dua mode:

- **Hasil Rekomendasimu:** menampilkan data kandidat, normalisasi, kriteria aktif, bobot, kontribusi, dan skor dari hasil rekomendasi terakhir. Ukuran matriks mengikuti kandidat serta kriteria yang benar-benar digunakan.
- **Contoh Belajar:** memakai contoh sederhana yang terpisah dari skor aplikasi, termasuk simulasi tiga coffee shop dan tiga kriteria dengan urutan contoh B, A, C. Contoh ini tidak menyatakan peringkat usaha nyata. Mengubah demonstrasi tidak mengubah hasil rekomendasi pengguna. Matriks 20 penilaian latihan dari CSV juga ditampilkan pada mode ini dengan label simulasi.

Demonstrasi mencakup operasi matriks, determinan, OBE/SPL, ruang vektor, dot product, norma, cosine similarity, Euclidean distance, eigen simetris 2 × 2, dan transformasi linear. OBE menyediakan langkah yang dapat ditelusuri. Eigen menunjukkan arah variasi data dan tidak dijadikan bobot selera secara otomatis. Nilai kosong pada matriks rating tetap ditandai sebagai belum dinilai.

## 7. Peta, font, dan koneksi internet

Leaflet 1.9.4 dan font Inter disimpan di proyek, sehingga pemuatannya tidak bergantung pada CDN ketika website dijalankan. Peta dasar memakai tile OpenStreetMap dan **memerlukan koneksi internet**. Katalog, filter, perhitungan, dan penjelasan teks dapat digunakan tanpa keberhasilan pemuatan tile.

Jika peta dasar gagal, aplikasi menampilkan status dan menyediakan pemuatan ulang; daftar tetap dapat dipakai. Jangan menghapus atribusi OpenStreetMap. Proyek tidak mengunduh peta untuk penggunaan offline dan tidak menyediakan prefetch wilayah. Informasi sumber serta lisensi terdapat pada dokumen pemberitahuan pihak ketiga.

## 8. Pengujian

| Kelompok | Jumlah kasus dalam suite | Perintah |
|---|---|---|
| Algoritma matematika manual | 48 | `node tests/math.test.js` |
| CSV dan mesin rekomendasi | 27 | `node tests/data-engine.test.js` |
| Integrasi DOM memakai JSDOM | 14 | `npm run test:ui` |

Pada pembaruan versi 1.2.0, **27 pengujian CSV/rekomendasi dan 14 pengujian integrasi DOM telah dijalankan dan lulus**. Pemeriksaan HTTP lokal mencakup sembilan endpoint. Hasil **48 pengujian matematika yang lulus merupakan baseline sebelumnya**; modul matematika versi ini identik secara byte. Rincian pengujian ulang dan baseline dicatat pada [docs/HASIL_PENGUJIAN.md](docs/HASIL_PENGUJIAN.md). Fixture simulasi lama hanya dipakai tes regresi; aplikasi tetap membaca dataset publik pada folder `data/`.

Dua kelompok pertama langsung memakai Node tanpa memasang dependency. Untuk menjalankan ulang pengujian DOM opsional:

```bash
npm install
npm run test:ui
```

JSDOM digunakan hanya dalam pengujian; website tidak memerlukannya saat dijalankan. Pengujian DOM tidak mengambil tile OpenStreetMap. **JSDOM bukan browser sungguhan:** hasil ini tidak mencakup screenshot, pemeriksaan tata letak per piksel, uji responsif visual pada browser, atau keberhasilan tile OpenStreetMap secara langsung. Pengujian yang lulus membuktikan kasus yang diperiksa, bukan seluruh kemungkinan input dan kondisi jaringan.

### Uji manual yang masih perlu dijalankan di browser

1. Buka website, tekan `F12`, lalu aktifkan mode perangkat/responsif. Uji lebar **390 px**, **768 px**, dan **1.440 px**.
2. Pada 390 px, periksa navigasi bawah, tombol, form, dan mode Daftar/Peta. Pastikan tidak ada teks atau tombol tertutup navigasi. Tabel matriks boleh bergulir di dalam panel tanpa membuat seluruh halaman melebar.
3. Pada 768 dan 1.440 px, periksa susunan kartu, form, daftar-peta, serta Detail. Pastikan label dan angka mudah dibaca.
4. Hitung rekomendasi default dan bandingkan Top 3 Gadoca, Papi, Kedai Terang Bintang. Periksa bahwa hanya rating dan ulasan yang aktif. Batas harga atau fasilitas wajib akan menghasilkan kosong selama semua atribut itu belum diketahui; periksa alasan yang muncul. Uji juga semua prioritas “Abaikan”.
5. Cari “Lappo”, buka Detail CS007, lalu periksa rating 4,8, sembilan ulasan, catatan Plus Code, dan harga/fasilitas yang belum diketahui. Rating pengguna nyata harus tetap belum tersedia. Buka JM/CS002 untuk memastikan koordinat kosong tidak berubah menjadi pin atau jarak nol.
6. Buka Detail dari Jelajahi lalu kembali. Periksa filter, pilihan daftar/peta, lokasi acuan, dan posisi gulir. Buka halaman Perhitungan dan cocokkan kontribusi dengan skor rekomendasi terakhir.
7. Dengan koneksi internet, periksa peta dasar, pin, popup, sinkronisasi daftar-peta, dan atribusi OpenStreetMap. Putuskan koneksi untuk memeriksa pesan kegagalan serta daftar yang tetap tersedia.
8. Gunakan tombol `Tab`, `Shift+Tab`, dan `Enter` untuk memeriksa fokus serta pengoperasian kontrol tanpa mouse.

## 9. Batas implementasi

Proyek mencakup katalog, pencarian/filter, peta, detail, Top 3, alasan rekomendasi, dan demonstrasi matematika. Belum ada login, akun, admin, reservasi, transaksi, pengiriman ulasan baru, pengambilan lokasi perangkat, atau pembaruan data otomatis. Profil publik masih parsial; harga, fasilitas, suasana, tiga koordinat usaha, dan koordinat PCR terverifikasi belum disediakan.

CSV pengguna berisi simulasi untuk demonstrasi matriks rating. Mesin mendukung enam kriteria, dengan dua kriteria aktif pada default dataset saat ini. Leaflet dipakai untuk peta saja. Seluruh perhitungan matriks inti menggunakan implementasi manual.

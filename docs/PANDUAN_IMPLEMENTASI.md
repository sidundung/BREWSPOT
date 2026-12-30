# BREWSPOT — Panduan implementasi website

Versi proyek: 1.2.0, 30 Desember 2026. Website ini merupakan prototipe akademik dengan **tujuh profil publik parsial** di kawasan Rumbai, Pekanbaru. Nama, alamat, rating, dan jumlah ulasan berasal dari sumber publik yang diperiksa; pengumpulan ini bukan survei lapangan. Harga, fasilitas, serta suasana belum diketahui. Titik acuan tetap simulasi, dan 20 penilaian pengguna tetap merupakan data latihan yang terpisah dari ulasan usaha nyata. Rincian sumber tersedia pada [SUMBER_DATA_RUMBAI.md](SUMBER_DATA_RUMBAI.md).

## 1. Hasil yang dibangun

Website memiliki lima tampilan yang diakses melalui satu `index.html`. Bagian setelah tanda `#` menentukan halaman yang tampil. Pendekatan ini mengurangi pengulangan header dan navigasi serta mempertahankan pilihan pengguna ketika berpindah halaman. Semua tampilan dibangun menggunakan HTML, CSS, dan JavaScript biasa; tidak ada framework aplikasi atau proses build.

| Tampilan | Rute | Perilaku utama |
| --- | --- | --- |
| Landing | `#/` | Judul terpusat, tiga pilihan kebutuhan berikon pastel dan CTA hijau, form pencarian cepat, cuplikan profil, serta penjelasan alur dan skor. |
| Recommendation | `#/recommendations` | Form preferensi, prioritas, hasil hingga tiga tempat, skor, kontribusi, dan alasan pengecualian kandidat. |
| Explore | `#/explore` | Pencarian nama/alamat, filter, pengurutan, daftar, peta, dan pemilihan pin. |
| Detail | `#/detail/CS002?from=explore` | Profil sesuai CSV, fasilitas, suasana, harga, dua sumber rating, peta, dan informasi asal data. |
| Matrix Calculation | `#/matrix` | Perhitungan rekomendasi yang terakhir dijalankan serta mode belajar konsep matriks. |

Detail menggunakan parameter `from` untuk menjaga konteks tombol kembali. Tujuan asal yang didukung adalah `explore`, `recommendations`, dan `matrix`. Jarak yang ditampilkan pada detail mengikuti titik acuan halaman asal. Jika skor berasal dari perhitungan rekomendasi lain, titik acuan skor tersebut disebutkan tersendiri.

## 2. Struktur dan tanggung jawab file

| Lokasi | Fungsi |
| --- | --- |
| `index.html` | Kerangka dokumen, header, navigasi desktop/mobile, kontainer halaman, footer, dan urutan pemuatan skrip. |
| `css/styles.css` | Token warna, tipografi Inter, layout responsif, form, kartu, tabel, peta, state kosong, dan fokus keyboard. |
| `js/config.js` | Konfigurasi CSV, kriteria, fasilitas, preferensi awal, tiga titik acuan simulasi, dan penyedia tile peta. |
| `js/brewspot_math.js` | Modul perhitungan manual dari tahap sebelumnya, disalin tanpa perubahan. |
| `js/data.js` | Parser CSV manual, validasi tipe/rentang/relasi, pemuatan kedua dataset, serta matriks rating dan mask. |
| `js/recommendation.js` | Haversine, filter, normalisasi fitur, pemanggilan skor matriks manual, peringkat, dan alasan rekomendasi. |
| `js/ui.js` | Komponen HTML bersama, ikon, escaping teks, format rupiah/angka/tanggal, dan kartu profil. |
| `js/map.js` | Pembungkus Leaflet: tile OpenStreetMap, pin, titik acuan, pemilihan marker, batas tampilan, dan penanganan kegagalan peta. |
| `js/matrix-page.js` | Presentasi perhitungan aktual dan kontrol demonstrasi matematika. |
| `js/app.js` | Penghubung aplikasi: state di memori, routing, form, pencarian, hasil, detail, dan sinkronisasi daftar–peta. |
| `data/coffee_shops.csv` | Tujuh profil publik parsial, lengkap dengan sumber, tanggal pengumpulan, dan catatan keterbatasan. |
| `data/user_ratings.csv` | Dua puluh nilai latihan dari lima pengguna anonim simulasi, tetap sama dengan versi sebelumnya. |
| `vendor/leaflet/` | Leaflet 1.9.4, stylesheet, gambar marker standar, dan lisensi BSD-2-Clause. |
| `assets/fonts/` | Font Inter lokal dan lisensi SIL Open Font License. |
| `server.js` | Server berkas statis lokal dengan modul bawaan Node.js; bukan backend akun atau basis data. |
| `package.json` | Perintah bantu menjalankan website dan pengujian. JSDOM hanya dependensi pengujian. |
| `tests/math.test.js` | 48 pengujian modul matematika. |
| `tests/data-engine.test.js` | 27 pengujian CSV, filter, missing data, dan rekomendasi. |
| `tests/fixtures/coffee_shops.simulasi.csv` | Dataset simulasi lama untuk regresi perhitungan enam kriteria; tidak dimuat aplikasi. |
| `tests/ui.test.js` | 14 skenario integrasi DOM menggunakan JSDOM. |
| `README.md` | Petunjuk mulai, penggunaan, dan batasan proyek. |
| `docs/PANDUAN_IMPLEMENTASI.md` | Dokumen ini: arsitektur, data, model, dan keputusan implementasi. |
| `docs/SUMBER_DATA_RUMBAI.md` | Audit sumber profil publik dan koordinat, termasuk pusat sel Plus Code Lappo. |
| `docs/HASIL_PENGUJIAN.md` | Hasil verifikasi yang dilakukan dan skenario pemeriksaan browser lokal. |
| `THIRD_PARTY_NOTICES.md` | Sumber dan lisensi dependensi pihak ketiga. |

Semua file yang diperlukan terdapat dalam ZIP. Tidak ada bagian source aplikasi yang diganti dengan komentar “lanjutkan sendiri”. Folder `node_modules` tidak disertakan karena tidak diperlukan untuk menjalankan website.

## 3. Cara aplikasi membaca data

Saat dokumen siap, `app.js` memanggil `BrewspotData.loadDatasets()`. Fungsi tersebut membaca kedua CSV melalui `fetch`, mengubah teks menjadi record, dan memvalidasi isinya sebelum tampilan dibuat.

Parser CSV dibuat manual sebagai mesin status sederhana. Ia mengenali koma pemisah, tanda kutip, kutip ganda yang di-escape, newline di dalam sel berkutip, BOM, dan akhir baris Windows. Memisahkan setiap baris hanya dengan `split(',')` tidak cukup untuk alamat atau catatan yang mengandung koma, sehingga cara itu tidak digunakan.

Validasi memeriksa kolom wajib, ID unik, hubungan rating dengan coffee shop, rating 1–5, koordinat, nilai fasilitas, angka finite, serta format tanggal. Kesalahan menampilkan pesan pemuatan dan tombol mencoba lagi. Dataset yang rusak tidak diam-diam diganti dengan nilai contoh tersembunyi.

### Makna tiga jenis nilai

| Bentuk | Arti | Contoh |
| --- | --- | --- |
| `null` setelah parsing | Belum diketahui/tidak tersedia. | Harga, fasilitas, dan suasana seluruh profil kosong pada CSV. |
| Angka `0` yang diketahui | Nilai nol yang sah, apabila benar-benar diketahui. | Secara skema, jumlah ulasan 0 berarti tidak ada ulasan; fasilitas 0 berarti diketahui tidak tersedia. Nilai ini tidak dipakai untuk menggantikan data yang belum diperiksa. |
| Angka positif | Nilai yang tersedia dari sumber terkait. | Rating publik Papi 4,7 dan jumlah ulasan 122. |

Sel numerik kosong tidak dikonversi menggunakan `Number('')`, karena ekspresi itu menghasilkan nol. `numberCell()` mengecek kosong terlebih dahulu dan mengembalikan `null`. Fungsi matriks biasa hanya menerima angka finite, sehingga data yang belum lengkap diselesaikan kebijakannya sebelum menjadi matriks skor.

### Rating publik dan rating pengguna

`public_rating` dan `public_review_count` berasal dari listing bisnis publik yang dirujuk pada `coffee_shops.csv`. Nilai ini digunakan sebagai dua kriteria rekomendasi. `source_url` dan `collected_at` menunjukkan sumber serta waktu pemeriksaan; rating dan jumlah ulasan dapat berubah setelah snapshot tersebut.

Rating dari `user_ratings.csv` merupakan sumber terpisah. Pada detail, **Rating pengguna BREWSPOT** hanya dihitung dari baris berstatus `observasi`. Paket ini belum memuat penilaian pengguna nyata, sehingga mean pada detail tetap `null` dan jumlahnya 0. Dua puluh baris yang ada berstatus `simulasi`: semuanya menjadi latihan matriks pengguna–tempat dan demonstrasi kemiripan pada mode belajar. Angka latihan tidak dipakai sebagai ulasan pengunjung, skor utama, atau pengganti rating publik.

Sebagai contoh, Kedai Terang Bintang/CS006 mempunyai rating publik 4,8 dari 73 ulasan. Dua angka latihan pada ID tersebut adalah 4 dan 3; rata-rata aritmetika 3,5 hanya bermakna dalam latihan, bukan penilaian pengunjung kedai. Detail tetap menampilkan belum ada rating pengguna nyata. Lappo/CS007 mempunyai rating publik 4,8 dari 9 ulasan dan belum mempunyai baris penilaian latihan.

Profil memakai status `data_publik_sebagian`. Nilai kosong dibiarkan kosong, bukan dilengkapi dari dataset simulasi lama. `generated_at` dikosongkan untuk profil publik; tanggal pengumpulan dicatat pada `collected_at`. Kolom `notes` menjelaskan cakupan dan sumber koordinat. Empat profil mempunyai koordinat bersumber, sedangkan tiga profil lainnya tetap tanpa koordinat.

## 4. Model rekomendasi yang digunakan

Model utama adalah **penjumlahan terbobot atas profil yang dinormalisasi**. Ini sesuai lingkup proyek awal karena setiap skor dapat ditelusuri kembali ke data, bobot, dan operasi perkalian matriks.

Urutannya adalah:

1. Membaca preferensi dan menentukan titik acuan simulasi.
2. Menentukan acuan normalisasi dari seluruh profil yang tersedia.
3. Menyaring profil berdasarkan syarat wajib.
4. Membentuk fitur aktif yang bernilai 0–1.
5. Mengeluarkan kandidat yang kekurangan data untuk fitur aktif.
6. Menormalisasi prioritas menjadi bobot berjumlah satu.
7. Menghitung `Xw` melalui modul matriks manual.
8. Mengurutkan skor dan mengambil paling banyak tiga kandidat.

Jika kandidat yang memenuhi syarat hanya dua, website menampilkan dua. Jika tidak ada, website menampilkan state kosong dan alasan, tanpa menambahkan tempat yang melanggar filter.

### Syarat wajib dan preferensi berbobot

Batas harga, radius, rating minimum, dan fasilitas yang diwajibkan adalah syarat lolos. Pada form rekomendasi, fasilitas pilihan dapat dijadikan wajib melalui checkbox. Nilai `minRating` didukung mesin; filter rating minimum tersedia pada halaman Explore.

Fasilitas yang hanya diinginkan serta suasana pilihan merupakan fitur berbobot pada rekomendasi. Tempat yang tidak memiliki suasana yang diinginkan masih dapat diberi skor, tetapi mendapat nilai suasana nol. Sebaliknya, pilihan suasana pada Explore berfungsi sebagai filter daftar.

Jika syarat wajib membutuhkan nilai yang belum diketahui, profil tidak dianggap lolos. Contoh: saat anggaran ditetapkan Rp25.000, tempat dengan harga kosong tidak boleh dianggap berharga nol dan lolos anggaran.

### Enam fitur

Gunakan urutan kolom tetap berikut. Baris menyatakan coffee shop, sedangkan kolom menyatakan kriteria aktif.

| Kriteria | Rumus fitur | Acuan dan penanganan batas |
| --- | --- | --- |
| Rating publik | `rating / 5` | Rating kosong tetap tidak diketahui. |
| Jumlah ulasan | `ulasan / maxUlasan` | Maksimum seluruh dataset. Jika semua ulasan yang diketahui nol, fitur bernilai 0. Banyak ulasan bukan jaminan kualitas. |
| Kedekatan | `max(0, 1 − d / 10)` | `d` dalam km geografis; jarak ≥10 km mendapat fitur nol, kecuali pengguna juga memasang filter radius. |
| Keterjangkauan | `(maxHarga − harga) / (maxHarga − minHarga)` | Harga lebih rendah memberi fitur lebih tinggi. Jika semua harga yang diketahui sama, fitur bernilai 1 bagi harga yang diketahui. |
| Fasilitas | `jumlah fasilitas pilihan tersedia / jumlah pilihan` | Jika ada fasilitas pilihan yang belum diketahui, fitur tidak lengkap. Jika tidak ada pilihan, kriteria dinonaktifkan. |
| Suasana | `1` jika tag cocok, selain itu `0` | Tag belum tersedia tetap tidak diketahui. Pilihan kosong menonaktifkan kriteria. |

Acuan maksimum/minimum dihitung **sebelum filter**. Karena itu, mengubah filter tidak mengubah skala harga atau ulasan kandidat yang masih tampil. Pada dataset publik ini, ulasan maksimum adalah **122**; harga minimum dan maksimum masih `null` karena seluruh harga belum diketahui. Mengaktifkan harga sekarang tidak menghasilkan kandidat yang dapat dinilai pada kriteria tersebut. Jika CSV berubah, acuan dapat ikut berubah.

Normalisasi harga mengandung pengurangan konstanta, sehingga tahap praproses tersebut tidak seluruhnya merupakan transformasi linear. Pernyataan linear berlaku pada pemetaan `Xw` setelah fitur dibentuk, untuk konteks dan bobot tetap.

### Jarak geografis

Koordinat dihitung menggunakan Haversine manual:

\[
a=\sin^2\left(\frac{\Delta\varphi}{2}\right)+\cos\varphi_1\cos\varphi_2\sin^2\left(\frac{\Delta\lambda}{2}\right),
\qquad d=2R\operatorname{atan2}(\sqrt a,\sqrt{1-a}).
\]

Lintang dan bujur diubah ke radian; `R = 6371 km`. Nilai `a` dijaga pada interval 0–1 untuk menghindari penyimpangan kecil floating point. Jarak ini adalah jarak permukaan bumi dengan pendekatan bola, **bukan** jarak jalan atau estimasi waktu berkendara. Euclidean pada pasangan latitude–longitude tidak dipakai untuk menghasilkan kilometer.

Tiga titik acuan pada konfigurasi seluruhnya adalah simulasi. Aplikasi tidak meminta izin lokasi perangkat dan tidak mengklaim titik tersebut sebagai koordinat kampus PCR yang sudah diverifikasi. Koordinat Papi, Gadoca, Karsa, dan Lappo tersedia dari sumber yang dicatat. Koordinat JM, LOCA, serta Kedai Terang Bintang belum diketahui, sehingga jaraknya tetap `null`, bukan 0 km.

Koordinat Lappo adalah pusat sel Plus Code `6PG3HC9H+P45`, yaitu latitude `0.5692625` dan longitude `101.427859375`. Ini bukan pengukuran GPS atau verifikasi lapangan. Ketelitian angka desimal pada CSV tidak boleh dianggap sebagai bukti bahwa titik pintu masuk telah diukur. Sumber dan metode pendataan dijelaskan pada dokumen sumber; peramban hanya membaca pasangan koordinat tersebut dari CSV.

### Bobot dan perkalian matriks

Prioritas awal, dengan urutan kriteria di atas, adalah:

\[
p=(3,1,0,0,0,0),\qquad
w_j=\frac{p_j}{\sum p_j},\qquad
w_{\text{aktif}}=(0{,}75,0{,}25)^T.
\]

Prioritas nol menonaktifkan fitur. Jika fasilitas/suasana tidak dipilih, kolom tersebut juga tidak aktif dan bobot lain dinormalisasi kembali. Semua prioritas aktif nol menghasilkan pesan agar pengguna mengaktifkan minimal satu kriteria.

Default hanya mengaktifkan rating dan jumlah ulasan karena kedua atribut tersebut tersedia untuk semua profil. Jarak, harga, fasilitas, dan suasana tidak aktif pada awal penggunaan. Tombol kebutuhan belajar, santai, serta diskusi juga membuka baseline dua kriteria yang sama, sampai data kebutuhan tersebut cukup untuk diverifikasi. Tidak ada penyesuaian bobot secara diam-diam per coffee shop untuk menutupi kolom yang hilang.

Untuk `n` kandidat lengkap dan `k` kriteria aktif:

\[
X\in\mathbb R^{n\times k},\quad
w\in\mathbb R^{k\times1},\quad
s=Xw\in\mathbb R^{n\times1}.
\]

Skor satu coffee shop adalah `s_i = Σ_j x_ij w_j`. Kontribusi satu kriteria adalah `x_ij w_j`. Modul `scoreRecommendations()` memanggil operasi matriks/vektor manual untuk memperoleh hasil tersebut. Skor internal memakai skala 0–1 dan angka penuh; kartu menampilkan `100 × s_i` dengan pembulatan.

### Contoh hitung sesuai CSV: Gadoca/CS003

Dengan dua kriteria awal, rating Gadoca adalah 4,9 dari 109 ulasan; jumlah ulasan maksimum seluruh dataset adalah 122:

\[
x_{\mathrm{CS003}}=\left(\frac{4{,}9}{5},\frac{109}{122}\right)
=\left(0{,}98,\frac{109}{122}\right).
\]

\[
s_{\mathrm{CS003}}=0{,}75(0{,}98)+0{,}25\left(\frac{109}{122}\right)
\approx0{,}958360655738.
\]

Skornya sekitar **95,8361/100**; kartu membulatkannya menjadi **95,8/100**. Skor ini berbeda dari rating publik 4,9/5 dan tidak menyatakan probabilitas kepuasan.

| Urutan awal | ID | Nama | Skor sebelum pembulatan tampilan, 0–100 |
| --- | --- | --- | ---: |
| 1 | CS003 | Gadoca Coffee x Masrum Yangti Rumbai | 95,8360655738 |
| 2 | CS001 | Papi Coffee | 95,5000000000 |
| 3 | CS006 | Kedai Terang Bintang Pekanbaru | 86,9590163934 |
| 4 | CS004 | LOCA Coffee | 83,8114754098 |
| 5 | CS005 | KARSA COFFEE | 80,4016393443 |
| 6 | CS002 | JM Cafe and Coffee Shop | 78,8442622951 |
| 7 | CS007 | Lappo Coffee | 73,8442622951 |

Semua tujuh profil dapat dinilai pada default karena rating dan jumlah ulasannya tersedia. Lappo tetap menggunakan rating 4,8 dan sembilan ulasan, tanpa bonus agar masuk Top 3. Jumlah ulasan menjadi salah satu pilihan model dan tidak membuktikan kualitas atau popularitas tempat secara menyeluruh.

Apabila pengguna mengaktifkan jarak, hanya empat profil berkoordinat yang dapat diberi skor. Jika harga dijadikan kriteria aktif atau batas anggaran wajib, seluruh profil saat ini dikeluarkan karena harga belum diketahui. Hasil 0, 1, atau 2 tempat tetap diperbolehkan; sistem tidak melengkapi nilai atau melonggarkan syarat untuk memenuhi jumlah tiga.

Jika selisih skor tidak lebih dari `1e-12`, pengurutan memakai jarak yang lebih dekat, lalu ID sebagai pembeda tetap. Peringkat dihitung menggunakan angka asli, bukan angka yang sudah dibulatkan pada kartu.

### Alasan rekomendasi

Mesin menyusun maksimal tiga alasan dari syarat yang dipenuhi dan kontribusi kriteria. Contohnya adalah harga yang memenuhi anggaran, fasilitas yang tersedia, jarak dari titik acuan, dan kontribusi rating. Alasan tidak dibuat dari deskripsi promosi yang tidak ada dalam data. Label “tenang” hanya digunakan jika tag tersebut tersedia pada CSV.

## 5. Halaman perhitungan matriks

### Mode hasil rekomendasi

Mode ini menampilkan **hasil perhitungan terakhir yang benar-benar dijalankan** pada Recommendation: data mentah, sumber, acuan normalisasi, matriks fitur, prioritas, bobot, skor, kontribusi, serta kandidat yang dikeluarkan.

Pada pengaturan awal, matriks fitur berukuran **7 × 2**, bobot **2 × 1**, dan skor **7 × 1**. Tujuh tempat mempunyai data lengkap untuk dua kriteria awal. Jumlah baris/kolom berubah mengikuti kelayakan kandidat, syarat wajib, dan kriteria aktif.

Mengubah form saja tidak langsung mengganti hasil. Website menunjukkan bahwa preferensi berubah dan meminta pengguna menghitung ulang. Ini menjaga agar tabel, alasan, dan skor yang sedang ditampilkan berasal dari snapshot preferensi yang sama.

### Mode belajar

Mode ini terpisah dan diberi label latihan. Contoh tiga tempat memakai jarak asumsi 2, 4, dan 6 km untuk memudahkan perhitungan manual, bukan hasil Haversine CSV. Matriks contoh tetap berukuran 3 × 3, dengan urutan hasil contoh **B, A, C**. Nama dan angka contoh tersebut bersifat fiktif, tidak mewakili usaha publik pada dataset. Perbedaan urutan dari rekomendasi aktual bukan kesalahan karena model dan data latihannya berbeda.

| Konsep | Demonstrasi | Peran dalam produk |
| --- | --- | --- |
| Matriks | Penjumlahan, perkalian, transpose, skalar, dimensi, dan `Xw`. | Perkalian matriks digunakan untuk skor; operasi lain tersedia untuk belajar dan pendukung perhitungan. |
| Determinan | Input 2 × 2 atau 3 × 3 dengan rumus langsung. | Demonstrasi sifat matriks; tidak dijadikan skor rekomendasi. |
| OBE dan SPL | Empat preset status: solusi tunggal, banyak solusi, tidak konsisten, dan kondisi numerik sensitif; langkah OBE dapat ditelusuri. | Demonstrasi penyelesaian persamaan dan pembobotan; pengguna utama memilih prioritas secara langsung. |
| Ruang vektor | Generator di R³, target di dalam/di luar span, dan pemeriksaan melalui SPL. | Menjelaskan representasi fitur dan kombinasi linear. Kotak [0,1]³ bukan subruang vektor. |
| Eigen | Kovarians dua fitur, matriks identitas, matriks nol; nilai/vector eigen dan residual. | Eksplorasi arah variasi; tidak otomatis menjadi bobot selera pengguna. Solver dibatasi matriks real simetris 2 × 2. |
| Transformasi linear | Matriks diagonal, transformasi profil, dan penjumlahan kontribusi. | Memberi interpretasi pembobotan fitur; linear pada fitur dengan bobot tetap. |
| Vektor | Dot product, norma, cosine, dan Euclidean pada input angka. | Dot product mendasari skor; cosine pengguna adalah demonstrasi tambahan, bukan mesin Top 3. |

Input latihan matriks dibatasi hingga 6 × 6 dan vektor hingga 20 komponen agar antarmuka tetap dapat dibaca. Batas tampilan ini bukan klaim bahwa operasi penjumlahan/perkalian matematis hanya berlaku pada ukuran tersebut. Determinan dan eigen tetap mempunyai batas ukuran khusus sesuai modul manual.

### Matriks rating pengguna

Matriks latihan rating mempunyai **lima baris pengguna dan tujuh kolom coffee shop**. Dari 35 kemungkinan pasangan, terdapat **20 penilaian simulasi dan 15 yang belum tersedia**. Kolom baru Lappo/CS007 seluruhnya kosong karena tidak ada penilaian latihan untuk ID tersebut. Sel kosong disimpan sebagai `null`, sementara mask memakai 1 untuk diketahui dan 0 untuk belum dinilai. Nilai latihan ini tidak merupakan ulasan pengunjung terhadap usaha yang memakai ID tersebut.

Kemiripan pengguna menggunakan hanya irisan tempat yang dinilai kedua pengguna. Pilihan minimum tiga tempat bersama merupakan kebijakan demonstrasi; angka tersebut tidak menjamin kemiripan sudah dapat dipercaya secara statistik. Jika irisan kurang dari tiga, website menjelaskan bahwa data bersama belum cukup. Cosine tidak dihitung dengan menyulap `null` menjadi nol, dan tidak digunakan untuk melengkapi rating yang hilang.

## 6. Peta dan antarmuka

Leaflet 1.9.4 dan Inter disimpan lokal agar pustaka peta serta font tidak perlu diunduh dari CDN saat website dimulai. Peta dasar tetap memakai tile OpenStreetMap melalui internet. Atribusi OpenStreetMap dipertahankan pada peta. Tidak ada fitur mengunduh wilayah peta massal, prefetch, atau cache offline khusus.

Pin berasal dari koordinat pada CSV. Profil tanpa koordinat tetap tercantum pada daftar, tetapi tidak mempunyai pin. Memilih kartu yang memiliki koordinat dapat memusatkan peta; memilih pin menampilkan ringkasan dan tautan detail. Marker memperbarui hasil sesuai filter. Tampilan mobile mempunyai pilihan daftar/peta agar kedua komponen tidak dipaksakan berdampingan pada layar kecil. Peta detail dibuat saat komponennya terlihat.

Jika tile gagal dimuat, aplikasi memberi pesan dan daftar/profil/perhitungan tetap dapat digunakan. Pada kondisi tanpa internet, ruang peta bisa tidak menampilkan peta dasar; hal tersebut tidak mengubah isi CSV atau skor.

Tema yang diperkenalkan pada versi 1.1.0 dipertahankan pada versi 1.2.0: latar konten putih `#ffffff`, header/footer gelap `#10181c`, teks utama `#101517`, dan CTA hijau `#00880d`. Lebar konten maksimum 1320 px. Navigasi desktop berada di header; navigasi mobile berada di bawah. Ada label form, fokus keyboard, skip link, wilayah pengumuman `aria-live`, tabel yang dapat digulir secara lokal, serta dukungan `prefers-reduced-motion`.

Beranda diawali judul terpusat **“Temukan tempat. Nikmati momennya.”**, lalu tiga artikel kebutuhan dengan ikon pada bidang pastel dan tombol hijau. Form pencarian cepat berada di bawah tiga pilihan tersebut. Cuplikan katalog, langkah penggunaan, dan panel transparansi tetap melanjutkan alur menuju rekomendasi dan perhitungan. Layout ini menyesuaikan screenshot Gojek yang diberikan pengguna sebagai referensi visual, dengan identitas dan isi BREWSPOT. Logo serta aset situs Gojek tidak disalin; screenshot referensi tidak dibundel.

Profil menggunakan placeholder **Foto belum tersedia** karena CSV tidak memuat foto. Jam operasional juga ditampilkan sebagai belum tersedia, tanpa mengarang jam buka. Versi 1.2.0 memperbarui isi profil, label data, dan bobot awal sambil mempertahankan CSS tema serta algoritma matriks inti dari versi sebelumnya.

## 7. Menjalankan, mempelajari, dan mengubah proyek

Ekstrak seluruh ZIP, masuk ke folder yang memuat `index.html` dan `server.js`, lalu jalankan `node server.js`. Buka `http://localhost:8000`. Tidak perlu menginstal paket untuk menjalankan website. Jika belum memakai Node, server statis Python atau VS Code Live Server juga dapat menyajikan folder yang sama. Jangan membuka HTML melalui `file://`, karena pembacaan CSV memerlukan server HTTP lokal.

Untuk memperbarui ke versi **1.2.0**, gunakan ZIP baru secara utuh. Mengganti CSV saja akan menyisakan label simulasi, bobot enam kriteria awal, dan ringkasan rating lama. Dataset, `config.js`, komponen UI/peta, `app.js`, halaman matriks, HTML, dan dokumentasi perlu berasal dari paket yang sama. Tekan `Ctrl+F5` setelah membuka kembali website jika cache browser masih menampilkan versi lama.

Untuk mempelajari implementasi, baca berurutan: `config.js`, `data.js`, fungsi `rankShops()` pada `recommendation.js`, fungsi matematika yang dipanggil, lalu `app.js`. Pelajari `ui.js`, `map.js`, dan `matrix-page.js` setelah memahami aliran data. Setiap modul memiliki satu tugas utama agar koreksi dapat dilakukan di tempat yang jelas.

Saat mengedit `coffee_shops.csv` berikutnya, pertahankan 21 header, ID unik, titik pemisah desimal, dan jumlah kolom. Jangan mengganti ID usaha yang sama hanya karena namanya diperbarui; ID dipakai sebagai relasi pada penilaian dan rute detail. Teks yang mengandung koma harus diberi kutip. Kosongkan sel untuk nilai yang belum diketahui, dan isi latitude/longitude bersama-sama jika tersedia.

Setiap pembaruan fakta perlu sumber pada `source_name`/`source_url`, tanggal pemeriksaan pada `collected_at`, dan catatan cakupan pada `notes`. Kolom URL menerima satu alamat HTTP/HTTPS; sumber tambahan dapat dijelaskan dalam catatan atau dokumen sumber. Harga perlu mengikuti definisi rata-rata satu minuman acuan beserta jumlah sampelnya. Sumber rentang biaya per orang tidak otomatis memenuhi definisi tersebut.

Tidak adanya rating pengguna dinyatakan dengan tidak adanya record pasangan pengguna–tempat, bukan record rating kosong atau nol. Status `observasi` hanya boleh dipakai untuk penilaian yang benar-benar dikumpulkan. Mengubah nama coffee shop tidak menjadikan 20 angka latihan lama sebagai rating nyata. `data/user_ratings.csv` tetap simulasi; fixture enam profil lama pada folder `tests/fixtures/` juga hanya dipakai pengujian, bukan katalog publik.

## 8. Lingkup dan batasan

Hasil di memori browser hilang ketika halaman dimuat ulang. Tidak ada akun, penyimpanan penilaian baru, backend, admin, transaksi, reservasi, scraping, geolokasi perangkat, atau pencarian rute jalan. `user_ratings.csv` adalah dataset baca saja. `server.js` dan file pengujian merupakan alat pengembangan agar proyek mudah dijalankan dan diperiksa, bukan penambahan fitur produk.

Kualitas urutan pada data nyata belum dievaluasi. Bobot merupakan preferensi pengguna, normalisasi dan skala jarak merupakan pilihan model yang dijelaskan, dan dataset masih terlalu kecil untuk klaim efektivitas empiris. Pengujian yang disertakan memeriksa kebenaran perhitungan dan integrasi; pengujian tersebut tidak membuktikan tingkat kepuasan pengguna atau kualitas coffee shop.

Tampilan responsif telah diimplementasikan dalam CSS. Pada pembaruan versi 1.2.0, 27 tes CSV/rekomendasi dan 14 tes integrasi DOM lulus; pemeriksaan HTTP lokal mencakup sembilan endpoint. Hasil 48 tes matematika berasal dari baseline sebelumnya, dengan modul matematika yang identik secara byte. Rincian serta pembedaan baseline dan pengujian ulang ada pada [HASIL_PENGUJIAN.md](HASIL_PENGUJIAN.md).

Verifikasi DOM menggunakan JSDOM, bukan browser visual sungguhan. Tidak ada klaim screenshot, pemeriksaan piksel responsif, atau uji pemuatan tile OpenStreetMap langsung. Gunakan skenario pada dokumen pengujian untuk memeriksa lebar 390, 768, dan 1440 px, peta dasar, serta interaksi sentuh di perangkat lokal.

## 9. Referensi implementasi

- Dokumentasi API Leaflet 1.9.4: https://leafletjs.com/reference-1.9.4.html
- Kebijakan penggunaan tile OpenStreetMap: https://operations.osmfoundation.org/policies/tiles/
- Atribusi dan hak cipta OpenStreetMap: https://www.openstreetmap.org/copyright
- Sumber profil publik Rumbai dan catatan koordinat: [SUMBER_DATA_RUMBAI.md](SUMBER_DATA_RUMBAI.md).
- Lisensi pihak ketiga disertakan pada `vendor/leaflet/LICENSE`, `assets/fonts/OFL.txt`, dan `THIRD_PARTY_NOTICES.md`.

Rumus dan kode inti Aljabar Matriks berasal dari modul manual proyek tahap sebelumnya, bukan dari Leaflet atau JSDOM. Leaflet mengurus peta; JSDOM hanya membantu menjalankan pengujian antarmuka.

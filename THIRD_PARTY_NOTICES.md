CATATAN VERSI 1.3.0: Paket distribusi ini menggunakan font sistem dan tidak menyertakan berkas font.

# Pemberitahuan Komponen Pihak Ketiga — BREWSPOT

Paket website BREWSPOT versi 1.2.0 memakai komponen berikut untuk tampilan peta, tipografi, dan pengujian. Pembaruan profil publik tidak menambah dependency runtime. Algoritma matriks dan mesin rekomendasi aplikasi berada pada kode proyek sendiri; Leaflet tidak menghitung skor rekomendasi.

## 1. Leaflet 1.9.4

- **Fungsi:** peta interaktif, marker, popup, kontrol, dan layer tile.
- **Versi yang disertakan:** 1.9.4.
- **Lisensi:** BSD 2-Clause.
- **Berkas lokal:** `vendor/leaflet/leaflet.js`, `vendor/leaflet/leaflet.css`, dan aset pada `vendor/leaflet/images/`.
- **Lisensi lengkap:** [vendor/leaflet/LICENSE](vendor/leaflet/LICENSE).
- **Sumber distribusi:** [unpkg — leaflet@1.9.4](https://unpkg.com/leaflet@1.9.4/).
- **Dokumentasi versi:** [Leaflet 1.9.4 API Reference](https://leafletjs.com/reference-1.9.4.html).

Pemberitahuan hak cipta pada lisensi yang disertakan menyebut Volodymyr Agafonkin dan CloudMade. Pertahankan pemberitahuan, ketentuan, dan disclaimer pada berkas lisensi ketika mendistribusikan salinan proyek. Teks lisensi lengkap menjadi rujukan ketentuannya.

## 2. Font Inter

- **Fungsi:** tipografi antarmuka.
- **Bentuk:** font variable, dimuat dari berkas lokal.
- **Lisensi:** SIL Open Font License 1.1.
- **Berkas lokal:** `assets/fonts/inter-latin.woff2`.
- **Lisensi lengkap:** [assets/fonts/OFL.txt](assets/fonts/OFL.txt).
- **Sumber font:** [InterVariable.woff2](https://rsms.me/inter/font-files/InterVariable.woff2).
- **Sumber lisensi:** [Repository Inter — LICENSE.txt](https://raw.githubusercontent.com/rsms/inter/master/LICENSE.txt).
- **Situs proyek:** [Inter](https://rsms.me/inter/).

Nama lokal `inter-latin.woff2` adalah nama berkas dalam proyek; sumber unduhannya adalah `InterVariable.woff2`. Pertahankan berkas lisensi font bersama salinan yang dibagikan. Jika font tidak berhasil dimuat, CSS menyediakan keluarga huruf pengganti dari sistem.

## 3. OpenStreetMap

- **Fungsi:** penyedia peta dasar, dimuat melalui internet saat pengguna melihat peta.
- **URL tile:** `https://tile.openstreetmap.org/{z}/{x}/{y}.png`.
- **Atribusi yang harus tetap terlihat:** **© OpenStreetMap contributors**.
- **Tautan atribusi:** [OpenStreetMap Copyright](https://www.openstreetmap.org/copyright).
- **Kebijakan layanan tile:** [Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/).

Tile OpenStreetMap tidak dibundel ke dalam ZIP. Jangan menghilangkan atribusi, membuat pengunduhan massal, atau menambahkan fitur prefetch/offline pada layanan tile standar ini. Peta menggunakan pemuatan normal Leaflet dan cache browser. Ketersediaan layanan eksternal tidak dijamin oleh proyek BREWSPOT.

Profil coffee shop menggunakan **data publik parsial** dengan sumber yang dicatat pada CSV. Titik acuan masih simulasi. Sumber profil dan sumber peta dasar merupakan hal terpisah: atribusi peta tidak berarti OpenStreetMap memverifikasi nama, rating, harga, atau ketelitian koordinat profil tersebut.

## 4. Dependency pengujian opsional

`package.json` mencantumkan **JSDOM 26.1.0** sebagai `devDependency` untuk pengujian integrasi DOM. Dependency ini tidak diperlukan untuk menjalankan website atau server lokal. Perintah `npm install` mengambil JSDOM beserta dependency transitifnya; setiap paket membawa pemberitahuan lisensinya sendiri.

Pengujian aritmetika dan dataset memakai `node:assert/strict` bawaan Node.js. JSDOM merupakan lingkungan DOM untuk pengujian dan tidak sama dengan pengujian visual pada browser sungguhan.

## 5. Aset visual dan referensi desain

Ikon antarmuka berupa markup SVG pada kode UI, dengan bidang pastel dan tombol hijau pada pilihan kebutuhan di beranda. Foto coffee shop tidak disediakan; area gambar menampilkan placeholder berlabel **Foto belum tersedia**. Placeholder tidak diklaim sebagai foto tempat nyata.

Screenshot Gojek yang diberikan pengguna dipakai sebagai referensi susunan halaman, ruang kosong, dan arah warna untuk perubahan tampilan versi 1.1.0. Nama dan identitas aplikasi tetap **BREWSPOT**. Logo Gojek dan aset situsnya tidak disalin ke proyek; screenshot referensi tidak dibundel dalam ZIP.

## 6. Sumber profil dan data latihan

`data/coffee_shops.csv` memuat tujuh profil publik yang diperiksa pada 30 Desember 2026. Nama, alamat, rating, dan jumlah ulasan merujuk listing bisnis publik; tautan Google Maps dengan `query_place_id` disimpan pada masing-masing baris. Koordinat yang tersedia merujuk sumber lokasi yang dicatat dalam `notes`. Rincian sumber per usaha terdapat pada [docs/SUMBER_DATA_RUMBAI.md](docs/SUMBER_DATA_RUMBAI.md).

Koordinat Lappo Coffee merupakan pusat sel Plus Code `6PG3HC9H+P45`, bukan pengukuran GPS atau verifikasi lapangan. Perhitungan pusat sel dilakukan saat penyusunan data; website membaca koordinat hasilnya dari CSV. Tidak ada SDK Google Maps, library Plus Code, atau layanan API tambahan yang dimuat aplikasi. Peta aplikasi tetap memakai Leaflet dan OpenStreetMap.

Harga, fasilitas, dan suasana yang belum diperiksa tetap kosong. Rating publik merupakan snapshot yang dapat berubah, bukan penilaian yang dibuat BREWSPOT. Foto dan teks ulasan pengunjung tidak disalin ke paket.

`data/user_ratings.csv` tetap berisi 20 **penilaian latihan simulasi**; nilainya tidak boleh dianggap sebagai ulasan pengunjung usaha nyata. Dataset enam profil simulasi lama disimpan pada `tests/fixtures/coffee_shops.simulasi.csv` untuk pemeriksaan aritmetika dan tidak dimuat website.

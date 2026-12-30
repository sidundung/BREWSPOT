# BREWSPOT — Memasang foto dan memeriksa data

## Penting: data campuran

Nama, alamat, rating publik, jumlah ulasan, serta tautan sumber diambil dari versi dataset publik sebelumnya. **Harga, jumlah sampel menu, seluruh fasilitas, dan tag suasana dalam revisi ini adalah asumsi simulasi yang saya buat untuk kebutuhan UAS**, bukan hasil wawancara, observasi, atau konfirmasi pengelola. Kolom `data_status` dan `notes` menyatakan hal itu. CS002, CS004, dan CS006 memiliki `coordinate_status=perkiraan_area_jalan`, sehingga pin mereka hanya perkiraan kawasan jalan; bukan lokasi bisnis terverifikasi. Lappo tetap memakai pusat Plus Code, bukan pengukuran di pintu lokasi.

Titik acuan yang bisa dipilih ialah PCR (Jl Umban Sari), Stadion Kaharuddin Nasution (Jl Yos Sudarso), serta Papi Coffee (Jl Paus). Koordinatnya mengacu titik-titik dalam sumber, bisa sedikit berbeda dari pintu masuk.

## Memasang gambar

1. Buka folder proyek `Website_BREWSPOT/assets/coffee-shops/`.
2. Masukkan file gambar milikmu atau yang kamu punya hak pemakaian, misalnya `lappo.jpg` atau `CS007.webp`. Hindari nama dengan spasi.
3. Buka `Website_BREWSPOT/data/coffee_shops.csv` pada editor yang mendukung CSV dan tanda kutip.
4. Cari baris `CS007` (Lappo Coffee) lalu ubah kolom `image_path` dari `assets/images/coffee-placeholder.svg` menjadi `assets/coffee-shops/lappo.jpg`.
5. Ubah `photo_status` menjadi `foto_asli` **hanya bila gambar benar-benar foto coffee shop tersebut**. Untuk gambar stok/ilustrasi, biarkan `ilustrasi`.
6. Simpan CSV (UTF-8, koma sebagai pemisah), jalankan `node server.js`, buka `http://localhost:8000`, kemudian tekan `Ctrl+F5`.

Kode tampilan gambar sudah tersedia pada `js/ui.js` dan `css/styles.css`. Foto tampil pada kartu dan halaman detail. Jika file hilang, ilustrasi pengganti akan ditampilkan. Gunakan foto 4:3 atau 1200×800 px, idealnya WebP/JPEG berukuran wajar. **Tidak perlu menambah HTML per coffee shop.** Cukup ubah nilai `image_path` per baris.

## Mengganti data asumsi dengan hasil verifikasi

Perbarui `avg_price_idr`, `price_sample_size`, kolom fasilitas (`wifi`, `power_outlets`, `air_conditioning`, `parking`, `non_smoking_area`), dan `atmosphere_tags` setelah survei. Perbaiki `notes` untuk mencatat sumber dan tanggal. Konfirmasi pin melalui peta resmi atau observasi, lalu ubah `coordinate_status` dari `perkiraan_area_jalan` menjadi `terverifikasi` hanya jika benar-benar sudah diperiksa. Jangan menggunakan skor rekomendasi saat ini sebagai bukti kualitas nyata coffee shop.

## Sumber titik acuan

- PCR alamat: https://pcr.ac.id/public/index.php/profil/lokasi ; koordinat perkiraan: https://www.coordinatesfinder.com/coordinates/1889290-politeknik-caltex
- Stadion Kaharuddin Nasution: https://mapcarta.com/W655691142
- Papi Coffee: https://papicoffee.online/lokasi

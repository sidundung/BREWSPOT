## CATATAN PEMBARUAN DATA PROTOTIPE 1.3.0

Rincian nama, alamat, rating, jumlah ulasan dan URL sumber berasal dari snapshot dataset publik sebelumnya. Harga, jumlah sampel menu, fasilitas dan suasana kini diberi nilai contoh **simulasi, bukan sumber publik**, untuk mendukung perhitungan enam kriteria. Koordinat CS002, CS004, dan CS006 adalah perkiraan area jalan (tidak diperiksa di lapangan). Foto semua tempat masih ilustrasi generik. Lihat `CARA_MENGGANTI_FOTO_DAN_DATA.md`.

---

# Sumber dan Status Data Coffee Shop Rumbai — BREWSPOT

**Tanggal pencatatan:** 30 Desember 2026. **Zona waktu:** Asia/Jakarta (WIB).  
**Berkas yang dijelaskan:** `data/coffee_shops.csv` dan `data/user_ratings.csv`.  
**Versi data:** `publik-sebagian-2026-12-30`.

Dokumen ini menjelaskan asal data dan batas penggunaannya. Nama coffee shop dalam dataset merujuk bisnis yang ditemukan pada listing publik. Informasinya merupakan snapshot penelusuran pada tanggal di atas, bukan hasil survei lapangan dan bukan pengesahan oleh pemilik usaha. Rating, jumlah ulasan, alamat, maupun lokasi bisnis dapat berubah setelah tanggal pencatatan.

Istilah **kawasan Rumbai** dipakai untuk cakupan geografis proyek. Dataset juga mencakup alamat yang oleh penyedia listing disebut **Rumbai Timur**. Penyebutan tersebut tidak berarti seluruh coffee shop berada dalam satu kecamatan administratif yang sama. Keterangan wilayah mengikuti sumber dan belum diperiksa melalui data batas administrasi.

## 1. Ringkasan dataset dan tingkat kelengkapannya

| Komponen | Isi saat ini | Status |
| --- | --- | --- |
| Profil coffee shop | 7 bisnis, CS001–CS007 | Nama, alamat, rating publik, dan jumlah ulasan berasal dari listing publik. |
| Koordinat | 4 pasangan tersedia; 3 pasangan kosong | Tiga berasal dari tautan/sematan lokasi publik; satu merupakan pusat sel Plus Code. Tidak ada survei GPS lapangan. |
| Harga rata-rata dan jumlah sampel harga | Seluruhnya kosong | Belum dihitung dari sampel menu yang dapat dipertanggungjawabkan. |
| Lima kolom fasilitas dan suasana | Seluruhnya kosong | Belum diverifikasi; tidak disimpulkan dari nama, foto, atau cuplikan ulasan. |
| Penilaian internal | 20 angka sintetis, 5 pengguna anonim | Khusus latihan matriks, bukan opini pelanggan nyata. |

`coffee_shops.csv` memakai `data_status=data_publik_sebagian` dan `collected_at=2026-12-30`. `generated_at` dikosongkan karena profilnya bukan profil bisnis rekaan yang dihasilkan untuk simulasi. Status “publik sebagian” tidak berarti semua atribut telah terverifikasi.

## 2. Snapshot nama, alamat, dan rating publik

Angka `public_rating` dan `public_review_count` di bawah dicatat dari hasil lookup listing bisnis publik pada 30 Desember 2026. Identitas tiap profil dicocokkan menggunakan **place ID**. Kolom `source_url` dalam CSV menyimpan tautan Google Maps dengan place ID tersebut agar identitas dapat ditelusuri kembali. Tautan ini bukan arsip permanen angka rating: saat dibuka pada tanggal lain, nilainya dapat berubah.

| ID | Nama pada dataset | Alamat yang ditampilkan | Rating publik / 5 | Jumlah ulasan publik | Rujukan identitas |
| --- | --- | --- | ---: | ---: | --- |
| CS001 | Papi Coffee | Wisma Benny Jl. Paus No.1 Limbungan Baru Rumbai Pekanbaru | 4.7 | 122 | [Listing][maps-CS001] |
| CS002 | JM Cafe and Coffee Shop | Jl. Harapan No.4 Limbungan Baru Rumbai Pekanbaru | 4.3 | 70 | [Listing][maps-CS002] |
| CS003 | Gadoca Coffee x Masrum Yangti Rumbai | Jl. Telaga Sari No.7A Umban Sari Rumbai Pekanbaru | 4.9 | 109 | [Listing][maps-CS003] |
| CS004 | LOCA Coffee | Jl. Kayangan No.57i Limbungan Baru Rumbai Pekanbaru | 5.0 | 43 | [Listing][maps-CS004] |
| CS005 | KARSA COFFEE | Jl. Yos Sudarso No.80 Limbungan Baru Rumbai Pekanbaru | 4.8 | 41 | [Listing][maps-CS005] |
| CS006 | Kedai Terang Bintang Pekanbaru | Jl. Embun Pagi IV No.4 Limbungan Baru Rumbai Timur Pekanbaru | 4.8 | 73 | [Listing][maps-CS006] |
| CS007 | Lappo Coffee | Jl. Umbansari Atas Umban Sari Rumbai Pekanbaru | 4.8 | 9 | [Listing][maps-CS007] |

Angka di tabel ini tidak diganti dengan angka dari direktori lain yang waktu pembaruannya berbeda. Situs resmi atau Linktree yang dipakai untuk lokasi juga tidak otomatis menjadi sumber rating publik.

### Normalisasi alamat JM

Bentuk mentah hasil listing adalah:

> Jalan Harapan, Kelurahan No.4, Limbungan Baru, Rumbai, Kota Pekanbaru, Riau 28261, Indonesia

Susunan “Jalan Harapan, Kelurahan No.4” ambigu. Untuk tampilan, dataset memakai **Jl. Harapan No.4 Limbungan Baru Rumbai Pekanbaru**. [Profil Waze dengan place ID yang sama][waze-jm] menjadi rujukan pembanding identitas dan nomor alamat. Ini normalisasi penulisan, bukan klaim hasil verifikasi alamat oleh pemilik atau verifikasi koordinat. Koordinat JM tetap kosong.

Kode pos tidak ditampilkan dalam alamat dataset karena belum ada pemeriksaan terpisah atas ketepatannya. Kode pos dalam kutipan mentah di atas dipertahankan hanya agar perubahan penulisan dapat diaudit, bukan sebagai alamat yang telah disahkan.

## 3. Sumber per kelompok kolom

| Profil / kolom | Sumber yang digunakan | Apa yang didukung dan batasnya |
| --- | --- | --- |
| Semua profil: `name`, `address`, `public_rating`, `public_review_count` | Lookup listing bisnis publik, dengan tautan place ID pada tabel profil di atas | Identitas dan snapshot angka publik. Bukan survei, bukan ulasan yang dikumpulkan oleh BREWSPOT, dan bukan persetujuan pemilik atas dataset ini. |
| Papi Coffee: alamat dan `latitude`/`longitude` | [Halaman lokasi resmi Papi Coffee][papi-location] | Halaman menyebut Wisma Benny, Jl. Paus No.1 dan menyediakan sematan lokasi. Pasangan yang dicatat: `0.5690798, 101.4371905`. |
| JM: normalisasi alamat | [Waze JM Cafe and Coffee Shop][waze-jm] | Rujukan pembanding alamat/identitas. Tidak digunakan untuk mengisi koordinat yang belum terverifikasi. |
| Gadoca: `latitude`/`longitude` | [Linktree Gadoca][gadoca-linktree], tombol GMAPS PEKANBARU | Titik tempat pada tautan tersebut adalah `0.5675074, 101.4271922`. Cabang Perawang tidak dipakai. |
| KARSA: `latitude`/`longitude` | [Halaman Karsa pada MenuKuliner][karsa-menu], tombol petunjuk arah | Tautan memuat `daddr=0.56588793,101.431129`. Ini sumber direktori pihak ketiga, belum dikonfirmasi melalui survei lapangan. |
| Lappo: `latitude`/`longitude` | [Listing Lappo][maps-CS007] dan [implementasi resmi Google Open Location Code][olc-python] | Kode pendek `HC9H+P45` dipulihkan menjadi `6PG3HC9H+P45`; koordinat disimpan sebagai pusat sel kode. Rincian perhitungan ada di bagian 4. |
| Kedai Terang Bintang: rujukan lokasi tambahan | [Linktree Kedai Terang Bintang][ktb-linktree], tombol Our Location | Tautan lokasi tersedia, tetapi pasangan angka koordinat belum berhasil diverifikasi. Tidak ada koordinat yang diisi dari perkiraan jalan. |
| Semua profil: harga, sampel harga, fasilitas, suasana | Belum tersedia sumber yang cukup untuk mengisi kolom | Seluruhnya dibiarkan kosong. Dataset tidak mengklaim fasilitas tersedia/tidak tersedia, tingkat harga, atau suasana bisnis tertentu. |

**Gadoca: titik tempat dan pusat tampilan peta berbeda.** Tautan GMAPS PEKANBARU memuat pusat tampilan `@0.5675074,101.4246173`, sedangkan data titik tempatnya memuat `!3d0.5675074!4d101.4271922`. Dataset memakai pasangan titik tempat; longitude `101.4246173` tidak dipakai sebagai longitude kedai.

**KARSA: bukti parameter koordinat.** Tautan lokasi dari sumber memuat dua bentuk berikut:

- Petunjuk arah: <https://maps.google.com/?daddr=0.56588793%2C101.431129>.
- Pusat peta yang ditautkan sumber: <https://maps.google.com/?ll=0.56588793%2C101.431129>.

## 4. Koordinat dan pemulihan Plus Code Lappo

| ID | Coffee shop | Latitude | Longitude |
| --- | --- | ---: | ---: |
| CS001 | Papi Coffee | 0.5690798 | 101.4371905 |
| CS002 | JM Cafe and Coffee Shop | null | null |
| CS003 | Gadoca Coffee x Masrum Yangti Rumbai | 0.5675074 | 101.4271922 |
| CS004 | LOCA Coffee | null | null |
| CS005 | KARSA COFFEE | 0.56588793 | 101.431129 |
| CS006 | Kedai Terang Bintang Pekanbaru | null | null |
| CS007 | Lappo Coffee | 0.5692625 | 101.427859375 |

Sel kosong pada CSV menjadi `null` ketika dibaca JavaScript. Profil tanpa koordinat tetap dapat muncul dalam daftar dan dapat dinilai menggunakan kriteria yang datanya lengkap; profil tersebut tidak diberi pin peta dan tidak memiliki nilai jarak. Koordinat tidak diambil dari titik tengah jalan atau pusat kecamatan.

### Hasil pemulihan Lappo

Listing publik Lappo mencantumkan kode pendek **HC9H+P45**, Jl. Umbansari Atas, dengan place ID `ChIJpblKLwCr1TER1oSvI3bGRDM`. Titik acuan untuk memulihkan prefiks yang hilang adalah koordinat Gadoca yang telah diperoleh dari tautan lokasinya: `0.5675074, 101.4271922`.

Dengan fungsi resmi Google Open Location Code:

```text
recoverNearest("HC9H+P45", 0.5675074, 101.4271922)
  → "6PG3HC9H+P45"

decode("6PG3HC9H+P45")
  → pusat sel: latitude 0.5692625, longitude 101.427859375
```

Hasil diverifikasi dengan mengodekan kembali pusat sel pada panjang 11 karakter; kode lengkap yang dihasilkan tetap `6PG3HC9H+P45`. Implementasi yang dipakai adalah [berkas Python resmi Google Open Location Code][olc-python], bukan fungsi matriks ataupun perkiraan alamat.

| Batas sel | Nilai |
| --- | ---: |
| Selatan | 0.56925 |
| Utara | 0.569275 |
| Barat | 101.42784375 |
| Timur | 101.427875 |

Ukuran sudut sel adalah `0.000025° × 0.00003125°`, kira-kira **2,78 m × 3,48 m** di lintang ini. Ukuran sel menjelaskan resolusi kode, bukan jaminan akurasi posisi bangunan atau pintu masuk. Ketepatan identitas lokasi tetap bergantung pada kode yang tercantum di listing.

Catatan pada baris Lappo menyatakan: **“Koordinat adalah pusat sel Plus Code 6PG3HC9H+P45 dari listing, bukan pengukuran GPS atau verifikasi lapangan.”**

## 5. Makna nilai yang belum tersedia

Kolom berikut kosong untuk semua profil:

- `avg_price_idr` dan `price_sample_size`.
- `wifi`, `power_outlets`, `air_conditioning`, `parking`, `non_smoking_area`.
- `atmosphere_tags`.

Nilai kosong dipertahankan sebagai **`null`**, bukan diubah menjadi `0`. Untuk fasilitas, `1` kelak berarti tersedia berdasarkan bukti, sedangkan `0` berarti tidak tersedia berdasarkan bukti; keduanya berbeda dari belum diketahui. Harga kosong tidak berarti gratis, dan sampel harga kosong tidak berarti sudah dilakukan survei dengan nol sampel.

Jika pengguna mengaktifkan kriteria atau syarat wajib yang memerlukan data belum tersedia, sistem mengikuti aturan data tidak lengkap dan menjelaskan profil yang tidak dapat dinilai atau tidak dapat diperiksa terhadap syarat tersebut. Nilai yang hilang tidak dibuat-buat agar hasil berjumlah tiga.

Titik acuan yang masih disediakan di `js/config.js` adalah **titik acuan simulasi**. Koordinat coffee shop yang bersumber publik tidak mengubah status titik acuan tersebut menjadi lokasi PCR atau lokasi pengguna yang terverifikasi. Jarak yang dihitung adalah jarak geografis garis lurus terhadap titik acuan pilihan, bukan rute jalan atau waktu perjalanan.

## 6. Rating sintetis untuk demonstrasi matriks

`user_ratings.csv` dipertahankan sebagai **20 rating sintetis** milik lima ID anonim (`U001`–`U005`). Semua baris berstatus `simulasi`, memiliki `generated_at=2026-12-30`, dan `rated_at` kosong. Tidak ada klaim bahwa orang-orang tersebut merupakan pelanggan atau pernah mengunjungi tempat yang kini memakai ID profil terkait.

**Rating sintetis ini bukan opini pelanggan tentang bisnis nyata yang tercantum di dataset.** Angka tersebut hanya bahan latihan untuk memperlihatkan matriks pengguna–coffee shop dan operasi matematika. Angka sintetis tidak dipakai dalam pemeringkatan utama dan tidak disajikan sebagai ulasan pelanggan nyata pada halaman detail.

Dua puluh baris lama hanya memakai ID `CS001`–`CS006`. Profil tambahan `CS007` (Lappo) tidak memiliki rating internal. Matriks demonstrasi memiliki ukuran **5 × 7 = 35 sel**, terdiri atas **20 nilai terisi dan 15 nilai `null`**:

| Pengguna sintetis | CS001 | CS002 | CS003 | CS004 | CS005 | CS006 | CS007 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| U001 | 5 | 4 | 2 | null | 4 | null | null |
| U002 | 4 | 5 | 2 | 3 | null | null | null |
| U003 | null | 3 | 5 | 4 | null | 4 | null |
| U004 | 2 | null | 4 | 5 | 3 | null | null |
| U005 | 5 | 4 | null | null | 5 | 3 | null |

Pada matriks indikator keberadaan data, angka `1` boleh berarti nilai tersedia dan `0` berarti nilai tidak tersedia. Indikator ini merupakan matriks terpisah; angka nolnya bukan rating. Sel `null` dalam matriks rating tidak boleh dihitung sebagai penilaian bernilai nol.

## 7. Dampak terhadap rekomendasi utama

Pengaturan awal memakai prioritas **rating publik = 3** dan **jumlah ulasan publik = 1**; prioritas jarak, harga, fasilitas, dan suasana adalah nol. Keduanya dipilih karena tersedia untuk ketujuh profil, lalu dinormalisasi menjadi bobot **0,75** dan **0,25**.

Untuk snapshot ini, jumlah ulasan maksimum dataset adalah **122**. Rumus skor awal yang sesuai implementasi adalah:

```text
rating_ternormalisasi = public_rating / 5
ulasan_ternormalisasi = public_review_count / 122
skor = 100 × (0,75 × rating_ternormalisasi + 0,25 × ulasan_ternormalisasi)
```

Matriks fitur aktif berukuran **7 × 2**, vektor bobot **2 × 1**, dan hasil perkalian manual `Xw` berukuran **7 × 1**. Bobot dapat berubah mengikuti pilihan pengguna; kriteria berbobot nol tidak digunakan dalam skor aktif.

Dengan pengaturan awal, tanpa filter tambahan, perhitungan snapshot menghasilkan:

| Urutan | Coffee shop | Skor / 100 |
| ---: | --- | ---: |
| 1 | Gadoca Coffee x Masrum Yangti Rumbai | 95.84 |
| 2 | Papi Coffee | 95.50 |
| 3 | Kedai Terang Bintang Pekanbaru | 86.96 |
| 4 | LOCA Coffee | 83.81 |
| 5 | KARSA COFFEE | 80.40 |
| 6 | JM Cafe and Coffee Shop | 78.84 |
| 7 | Lappo Coffee | 73.84 |

Tidak ada penambahan skor khusus, prioritas nama, atau pemaksaan agar **Lappo Coffee** masuk Top 3. Pada pengaturan awal snapshot ini, Top 3 adalah Gadoca, Papi, dan Kedai Terang Bintang. Hasil dapat berubah jika preferensi, syarat wajib, atau data diperbarui. Jumlah ulasan bukan jaminan kualitas, dan skor rekomendasi bukan rating bintang maupun probabilitas kepuasan.

## 8. Cara memperbarui data dengan dapat ditelusuri

1. Cocokkan identitas bisnis, cabang, alamat, dan place ID sebelum mengubah baris. Hindari mencampur cabang Pekanbaru dengan cabang daerah lain.
2. Catat nilai yang benar-benar ditemukan beserta tanggal pemeriksaan dan URL sumbernya. Pertahankan data belum tersedia sebagai kosong.
3. Untuk harga rata-rata, tentukan kelompok minuman dan ukuran yang dibandingkan, lalu catat jumlah sampelnya. Jangan mengisi rata-rata dari rentang harga atau contoh menu tunggal tanpa menjelaskan metodenya.
4. Untuk fasilitas dan suasana, kumpulkan bukti yang jelas dari informasi usaha atau pemeriksaan langsung. Jika belum ada, biarkan kolomnya kosong.
5. Perbarui `collected_at`, `notes`, serta dokumen ini saat sumber atau metode berubah. Jangan mengisi tanggal survei atau `rated_at` seolah-olah ada kunjungan lapangan yang tidak dilakukan.
6. Pertahankan pemisahan rating publik dan data latihan sintetis. Rating pelanggan nyata, apabila kelak dikumpulkan, memerlukan pencatatan sumber dan status tersendiri.

## Daftar tautan sumber

Tautan listing masing-masing profil tersimpan utuh dalam `source_url` di CSV. Sumber tambahan yang digunakan untuk kolom tertentu dicantumkan pada bagian 3; tidak semua tautan mendukung semua atribut.

[maps-CS001]: https://www.google.com/maps/search/?api=1&query=Papi+Coffee+Pekanbaru&query_place_id=ChIJ73PIneGt1TERGIsf7J0R8GQ
[maps-CS002]: https://www.google.com/maps/search/?api=1&query=JM+Cafe+and+Coffee+Shop+Pekanbaru&query_place_id=ChIJi-fTPmKr1TERsLXHoKjoMU0
[maps-CS003]: https://www.google.com/maps/search/?api=1&query=Gadoca+Coffee+x+Masrum+Yangti+Rumbai+Pekanbaru&query_place_id=ChIJX373r-Or1TERxgp_WdzwjZg
[maps-CS004]: https://www.google.com/maps/search/?api=1&query=LOCA+Coffee+Pekanbaru&query_place_id=ChIJD4JeK4mt1TERpq1nX7LRJaU
[maps-CS005]: https://www.google.com/maps/search/?api=1&query=KARSA+COFFEE+Pekanbaru&query_place_id=ChIJ79rDWjSr1TERe_eExpvayIo
[maps-CS006]: https://www.google.com/maps/search/?api=1&query=Kedai+Terang+Bintang+Pekanbaru+Pekanbaru&query_place_id=ChIJJaIn8Hut1TERcn3IyGBiDGo
[maps-CS007]: https://www.google.com/maps/search/?api=1&query=Lappo+Coffee+Pekanbaru&query_place_id=ChIJpblKLwCr1TER1oSvI3bGRDM
[papi-location]: https://papicoffee.online/lokasi
[gadoca-linktree]: https://linktr.ee/gadocacoffeee
[karsa-menu]: https://menukuliner.net/menu/808601/karsa-coffee-jalan-yos-sudarso-no80-rumbai-pesisir-selatan-pekanbaru
[ktb-linktree]: https://linktr.ee/ktbpku
[waze-jm]: https://www.waze.com/id/live-map/directions/id/riau/jm-cafe-and-coffee-shop?to=place.ChIJi-fTPmKr1TERsLXHoKjoMU0
[olc-python]: https://github.com/google/open-location-code/blob/main/python/openlocationcode/openlocationcode.py

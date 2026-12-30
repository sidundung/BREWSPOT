/* Lokasi acuan merujuk landmark di Rumbai; koordinat pendekatan peta, bukan pintu masuk pasti. */
(function (root, factory) {
  const config = factory();
  if (typeof module === 'object' && module.exports) module.exports = config;
  else root.BrewspotConfig = config;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const FACILITIES = [
    { id: 'wifi', label: 'Wi-Fi' },
    { id: 'power_outlets', label: 'Stopkontak' },
    { id: 'air_conditioning', label: 'AC' },
    { id: 'parking', label: 'Parkir' },
    { id: 'non_smoking_area', label: 'Area nonrokok' }
  ];
  const CRITERIA = [
    { id: 'rating', label: 'Rating publik', shortLabel: 'Rating', formula: 'rating / 5' },
    { id: 'reviews', label: 'Jumlah ulasan', shortLabel: 'Ulasan', formula: 'ulasan / ulasan maksimum dataset' },
    { id: 'distance', label: 'Kedekatan lokasi', shortLabel: 'Kedekatan', formula: 'max(0, 1 − jarak geografis / 10 km)' },
    { id: 'price', label: 'Keterjangkauan harga', shortLabel: 'Harga', formula: '(harga maksimum − harga) / (harga maksimum − harga minimum)' },
    { id: 'facilities', label: 'Kecocokan fasilitas', shortLabel: 'Fasilitas', formula: 'fasilitas pilihan yang tersedia / jumlah fasilitas pilihan' },
    { id: 'atmosphere', label: 'Kecocokan suasana', shortLabel: 'Suasana', formula: '1 jika tag cocok; 0 jika tidak cocok' }
  ];
  const ORIGINS = [
    { id: 'sim-1', label: 'Politeknik Caltex Riau (Jl. Umban Sari)', lat: 0.56968, lng: 101.42591, accuracy: 'titik perkiraan area kampus', source: 'https://pcr.ac.id/public/index.php/profil/lokasi' },
    { id: 'sim-2', label: 'Stadion Kaharuddin Nasution (Jl. Yos Sudarso)', lat: 0.57252, lng: 101.43079, accuracy: 'titik landmark dari peta', source: 'https://mapcarta.com/W655691142' },
    { id: 'sim-3', label: 'Papi Coffee (Jl. Paus)', lat: 0.5690798, lng: 101.4371905, accuracy: 'titik dari tautan lokasi publik', source: 'https://papicoffee.online/lokasi' }
  ];
  // Harga, fasilitas dan suasana terisi sebagai ASUMSI PROTOTIPE, bukan data lapangan.
  const DEFAULT_PREFERENCES = {
    originId: 'sim-1', maxPrice: null, maxDistance: null, minRating: null,
    requiredFacilities: [], preferredFacilities: ['wifi', 'power_outlets'],
    atmosphere: 'tenang',
    priorities: { rating: 2, reviews: 1, distance: 3, price: 3, facilities: 2, atmosphere: 2 }
  };
  return Object.freeze({
    APP_NAME: 'BREWSPOT', DATA_VERSION: 'publik-plus-asumsi-demo-2026-12-30',
    SHOPS_URL: 'data/coffee_shops.csv', RATINGS_URL: 'data/user_ratings.csv',
    FACILITIES, CRITERIA, ORIGINS, DEFAULT_PREFERENCES,
    ATMOSPHERES: ['tenang', 'santai', 'diskusi', 'ramai'],
    DISTANCE_SCALE_KM: 10, EARTH_RADIUS_KM: 6371,
    MAP: {
      tileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19, initialZoom: 13
    }
  });
});

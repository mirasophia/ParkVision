# ParkVision Frontend (React + Vite)

Frontend awal ParkVision berdasarkan **Project Progress Report ParkVision**. Tampilan mengikuti arah mockup: sidebar hijau lembut, dashboard ringkasan, peta slot dengan indikator warna, serta halaman statistik. Seluruh halaman menggunakan data contoh sampai backend FastAPI milik kelompok siap dihubungkan.

## Halaman yang tersedia

- **Dashboard** — total slot, available, occupied, occupancy rate, preview peta, recent activity, dan tren singkat.
- **Parking Map** — tampilan tiga blok sesuai notebook final: L01–L24 (kiri), M01–M22 (tengah), dan R01–R23 (kanan). Jalur kendaraan dua arah ditambahkan di antara blok dan di sisi luar; marka garis putus-putus serta panah arah juga ditampilkan. Bisa mencari slot, memfilter status/section, dan klik slot untuk membuka detail.
- **Slot Details** — status, area, pembaruan terakhir, dan slot di sekitarnya.
- **Statistics** — tren okupansi, perbandingan area, dan ekspor tren ke CSV.
- **Popular Time** — heatmap okupansi contoh berdasarkan hari dan jam.
- **Profile** — informasi akun demo, edit profil selama sesi, dan preferensi notifikasi demo.
- **About ParkVision** — ringkasan tujuan dan alur sistem.

UI responsif untuk desktop dan mobile. Data demo Parking Map diselaraskan dengan overlay video output yang dikirim: 69 slot, 15 available, 54 occupied, dan occupancy rate 78,3%. Slot dibagi menjadi tiga blok (L=24, M=22, R=23). Status merupakan snapshot demo untuk antarmuka dan dapat berbeda dari frame lain pada video; backend akan menggantinya dengan hasil deteksi yang dikirim API.

## Cara menjalankan

Persyaratan: Node.js 18 atau lebih baru dan npm.

1. Ekstrak ZIP. File `package.json` berada langsung di folder hasil ekstraksi.
2. Buka folder hasil ekstraksi di VS Code, lalu buka terminal di folder yang sama.
3. Instal dependensi:

   ```bash
   npm install
   ```

4. Jalankan mode development:

   ```bash
   npm run dev
   ```

5. Buka URL yang diberikan Vite, biasanya `http://localhost:5173`.

Untuk mengecek build produksi:

```bash
npm run build
npm run preview
```

## Mode data

File `.env` project sudah diatur untuk menggunakan dummy data agar frontend dapat berjalan tanpa backend:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_USE_MOCK_DATA=true
```

Vite membaca variabel environment saat server dijalankan. Setelah mengubah `.env`, hentikan dan jalankan ulang `npm run dev`.

## Persiapan integrasi FastAPI

File `src/services/api.js` adalah satu tempat untuk menghubungkan backend. Saat backend siap, ubah:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_USE_MOCK_DATA=false
```

Pastikan nama path dan bentuk JSON berikut disepakati dengan anggota kelompok yang membuat backend. Jika backend punya kontrak API berbeda, cukup sesuaikan fungsi normalisasi di `src/services/api.js`; komponen UI tidak perlu ditulis ulang.

### Endpoint yang diharapkan frontend

| Method | Endpoint | Bentuk respons yang diharapkan |
|---|---|---|
| GET | `/api/parking/summary` | `{"total_slots":69,"available_slots":15,"occupied_slots":54,"occupancy_rate":78.3}` |
| GET | `/api/slots` | Array atau `{ "slots": [...] }`; tiap slot berisi `slot_id`, `area` atau `area_name`, `status` |
| GET | `/api/statistics` | `occupancy_trend` dan `area_utilization` |
| GET | `/api/statistics/popular-times` | `{ "hours": ["08 AM"], "days": [{"day":"Monday","values":[45]}] }` |
| GET | `/api/profile` | Objek profil dengan `name` atau `full_name`, `email`, `role`, dan opsional `initials` |

Contoh struktur `/api/slots`:

```json
[
  {"slot_id":"L01","area":"Left Section","status":"Occupied","last_updated":"2026-10-18T10:19:00"},
  {"slot_id":"M05","area":"Middle Section","status":"Available","last_updated":"2026-10-18T10:20:00"},
  {"slot_id":"R13","area":"Right Section","status":"Available","last_updated":"2026-10-18T10:21:00"}
]
```

Contoh struktur statistik:

```json
{
  "occupancy_trend": [
    {"label":"08 AM","occupancy_rate":38},
    {"label":"09 AM","occupancy_rate":52}
  ],
  "area_utilization": [
    {"area":"Left Section","occupancy_rate":87.5,"available":3,"occupied":21}
  ]
}
```

`recent activity` dan data profil/akun demo belum dipersistenkan di frontend. Saat backend tersedia, kelompok bisa menambahkan endpoint activity, autentikasi, dan penyimpanan preferensi sebagai pekerjaan lanjutan.

### CORS untuk FastAPI

Jika browser memblokir permintaan dari `localhost:5173`, backend perlu mengizinkan origin frontend melalui middleware CORS FastAPI. Gunakan alamat host/port yang sesuai lingkungan lokal kelompok.

## Struktur folder

```text
parkvision-frontend/
├── .env
├── .env.example
├── index.html
├── package.json
├── vite.config.js
├── README_ID.md
└── src/
    ├── App.jsx
    ├── main.jsx
    ├── styles.css
    ├── components/
    │   ├── Shared.jsx
    │   └── Sidebar.jsx
    ├── data/
    │   └── mockData.js
    ├── pages/
    │   ├── About.jsx
    │   ├── Dashboard.jsx
    │   ├── ParkingMap.jsx
    │   ├── PopularTime.jsx
    │   ├── Profile.jsx
    │   ├── SlotDetails.jsx
    │   └── Statistics.jsx
    └── services/
        └── api.js
```

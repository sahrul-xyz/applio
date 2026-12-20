# Applio — Frontend

React + Vite + Tailwind CSS frontend untuk Applio.

## Menjalankan

Prasyarat: Node.js >= 20 dan backend berjalan di `http://localhost:5000`.

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend berjalan di `http://localhost:5173`. Pastikan `VITE_API_URL` menunjuk ke base URL API backend (`http://localhost:5000/api/v1` secara default) dan `CLIENT_URL` di backend mengarah ke origin frontend.

## Halaman

- Login & Register
- Dashboard (statistik, distribusi status, upcoming interviews, recent applications)
- Applications (list dengan search/filter/sort/pagination, create, edit, detail)
- Application Detail (ubah status, riwayat status, notes, interviews)
- Interviews (list, filter per lamaran, create, edit, detail, hapus)
- Profile (ubah nama/email, ganti password)
- Calendar Settings (status koneksi, connect/disconnect Google Calendar)

## Autentikasi

- Access token disimpan di memori (tidak di `localStorage`) dan dikirim sebagai `Authorization: Bearer`.
- Refresh token memakai cookie HttpOnly; request API memakai `credentials: 'include'`.
- Semua request mengirim header `X-Requested-With: XMLHttpRequest`; access token yang kedaluwarsa di-refresh otomatis sekali lalu request diulang.

## Test & Build

```bash
npm test
npm run lint
npm run build
```

Test menggunakan Vitest + Testing Library (`jsdom`).

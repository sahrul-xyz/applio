# Applio

Personal job application management platform (MVP).

## Documents

- [PRD](./docs/Applio_PRD.md)
- [Design System](./docs/Design.md)
- [API Specification](./docs/api_spec.md)
- [Database Design](./docs/database.md)

## Struktur

```text
applio/
├── docs/
├── backend/
└── frontend/
```

## Menjalankan Backend

Prasyarat: Node.js >= 20 dan MySQL (XAMPP) aktif.

```bash
cd backend
cp .env.example .env
npm install
npm run db:migrate
npm run dev
```

Server berjalan di `http://localhost:5000`. Cek kesehatan:

```http
GET http://localhost:5000/api/v1/health
```

Auth memakai Better Auth (email/password + Google). Isi `BETTER_AUTH_SECRET` dan `BETTER_AUTH_URL` di `.env`. Untuk login Google, daftarkan redirect URI berikut di Google Cloud Console (selain URI callback integrasi Calendar):

```text
http://localhost:5000/api/v1/auth/callback/google
```

## Menjalankan Frontend

Prasyarat: backend berjalan di `http://localhost:5000`.

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend berjalan di `http://localhost:5173`. Buka lewat `http://localhost:5173` (bukan `127.0.0.1`) agar cookie sesi dan CORS backend cocok.

## Menjalankan Test

Backend (memerlukan MySQL XAMPP dan database `applio_test`):

```bash
cd backend
npm test
```

Frontend:

```bash
cd frontend
npm test
```

Backend memakai Vitest + Supertest terhadap database test terpisah (`DB_NAME_TEST`, default `applio_test`). Frontend memakai Vitest + Testing Library (`jsdom`).

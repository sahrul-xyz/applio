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
└── frontend/ (belum diinisialisasi)
```

## Menjalankan Backend

Prasyarat: Node.js >= 20.

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Server berjalan di `http://localhost:5000`. Cek kesehatan:

```http
GET http://localhost:5000/api/v1/health
```

## Menjalankan Test

Pastikan MySQL XAMPP aktif dan database `applio_test` sudah dibuat:

```bash
cd backend
npm test
```

Test menggunakan Vitest + Supertest dengan database test terpisah (`DB_NAME_TEST`, default `applio_test`).

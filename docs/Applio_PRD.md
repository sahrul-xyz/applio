# Applio — Product Requirements Document (PRD)

**Job Application Management Platform**

**Version:** 1.1 | **Status:** Ready for Development | **Scope:** MVP | **Architecture:** RESTful API | **Date:** 2 December 2026

---

## 1. Product Overview

**Applio** adalah aplikasi web personal untuk mencatat, mengelola, dan memantau proses lamaran pekerjaan secara terstruktur.

**Visi:** platform personal job application management yang membantu pencari kerja mengelola rekrutmen secara efisien, terorganisasi, dan terukur.

**Objectives:**

1. Mencatat lamaran pekerjaan.
2. Memantau perkembangan tiap lamaran.
3. Mengelola jadwal interview.
4. Menyediakan riwayat perubahan status.
5. Menampilkan statistik pencarian kerja.

**Target users:** mahasiswa (internship), fresh graduate, job seeker, dan profesional yang berpindah pekerjaan.

**Scope:** MVP untuk satu pengguna yang mengelola datanya sendiri. Tanpa role Admin dan tanpa kolaborasi multi-user.

---

## 2. Brand & Design System

| Item | Nilai |
|---|---|
| Product Name | Applio |
| Category | Career Application Management Platform |
| Tagline | Organize Applications. Accelerate Your Career. |
| Personality | Professional, Organized, Clear, Approachable, Progress-oriented |

**Design system** mengikuti `docs/Design.md` (Cal.com-inspired) sebagai sumber kebenaran untuk warna, tipografi, spacing, radius, shadow, motion, dan aksesibilitas. Ringkasan token utama:

| Token | Nilai |
|---|---|
| Primary / text-muted | `#0000ee` (electric blue) |
| On-primary / background | `#ffffff` |
| Surface | `#e0e0e0` |
| Text | `#000000` |
| Accent | `#374151` |
| Display / heading | Cal Sans, 600, line-height 1.1 (64px / 48px) |
| Body | Cal Sans UI Variable Light, 300, 16px, line-height 1.5 |
| Spacing | basis 4px; skala 4, 8, 12, 16, 20, 24, 28 |
| Radius | sm 2, md 7, lg 12, xl 29, pill 9999 |
| Shadows | `card` (inset) dan `elevated` sesuai `docs/Design.md` |
| Motion | easing `ease` |
| Breakpoints | 640, 768, 810, 1024, 1200px |

**Aturan UI:**

- Button utama memakai `#0000ee` dengan teks putih; radius pill; kontras memenuhi WCAG AA/AAA.
- Touch target minimal 44×44px; focus indicator 2px `#0000ee` dengan offset 2px; body text tidak di bawah 16px.
- Informasi status tidak boleh disampaikan hanya melalui warna: selalu sertakan label teks/ikon.
- Status badges dan chart memakai token Design.md (primary, surface, accent, text). Hindari warna di luar palet design system.
- Dashboard status chart menampilkan persentase langsung pada segmen, tanpa legend yang mengulang informasi, dan responsif di mobile.
- Halaman memakai layout responsif sesuai breakpoints Design.md.

---

## 3. Technology Stack & Deployment

| Layer | Technology |
|---|---|
| Frontend | React.js + Vite, Tailwind CSS |
| Backend | Node.js + Express.js |
| Database | MySQL |
| ORM / Driver | Sequelize + mysql2 |
| Auth | Better Auth (session cookie + Google OAuth) |
| Password Hashing | bcrypt |
| Validation | Zod |
| API Testing | Postman |
| API Documentation | Swagger / OpenAPI di `/api/docs` |

Sequelize mengelola model/relasi/query; `mysql2` adalah driver MySQL. Keduanya digunakan bersama.

### Deployment

| Component | Platform | Konfigurasi |
|---|---|---|
| Frontend | Cloudflare Pages | React + Vite dari GitHub |
| Backend | Railway | Node.js + Express.js |
| Database | Railway MySQL | Akses via koneksi internal Railway bila tersedia |
| Source Code | GitHub | Integrasi continuous deployment |

**Request flow:** Browser → frontend Cloudflare Pages → HTTPS REST API Railway → MySQL Railway. Kredensial database hanya ada di environment backend.

**Production checklist:**

- URL API production di env frontend; CORS backend hanya origin frontend + `credentials: true`.
- Cookie sesi production: `better-auth.session_token` (`__Secure-` prefix), `HttpOnly`, `Secure`, `SameSite=None`, `Path=/`.
- Better Auth memeriksa `Origin` terhadap `trustedOrigins`; frontend mengirim `credentials: "include"`.
- Simpan DB credentials, `BETTER_AUTH_SECRET`, Google OAuth client secret, dan `GOOGLE_TOKEN_ENCRYPTION_KEY` di env Railway.
- Google OAuth redirect URI production: `${BETTER_AUTH_URL}/api/v1/auth/callback/google` untuk login dan `${GOOGLE_REDIRECT_URI}` untuk integrasi Calendar; gunakan HTTPS untuk frontend, API, dan callback.
- Jalankan Sequelize migrations saat rilis; jangan gunakan `sync({ alter: true })` di production.
- Siapkan backup database dan verifikasi prosedur pemulihan; periksa batas resource/biaya/kebijakan hosting.

**Workflow:** push ke GitHub → Cloudflare Pages build frontend, Railway build backend; perubahan schema lewat Sequelize migrations.

---

## 4. Scope of Development

### In-Scope

| Module | Feature | Priority |
|---|---|---|
| Authentication | Register, login, logout, refresh token | High |
| Profile | Lihat/ubah profil, ganti password | Medium |
| Dashboard | Statistik lamaran, distribusi status, upcoming interview | High |
| Applications | CRUD, search, filter, sorting, pagination | High |
| Status Management | Update status + status history | High |
| Interviews | CRUD jadwal interview | High |
| Calendar Integration | Google Calendar one-way sync | High |
| Notes | CRUD catatan lamaran | Medium |
| API Documentation | Swagger/OpenAPI di `/api/docs` | Medium |

### Out of Scope

Integrasi job portal otomatis (LinkedIn/JobStreet/Indeed), AI job recommendation, auto-submit lamaran, kolaborasi multi-user, resume builder, email notification, sinkronisasi kalender dua arah, kalender selain Google Calendar, company recruitment management, subscription/payment, forgot/reset password, verifikasi email, hapus akun, upload avatar.

---

## 5. Roles & Permissions

Hanya satu role: `User`. Pengguna dapat register/login, mengelola dashboard, applications, interviews, notes, dan melihat status history miliknya. Akses data pengguna lain ditolak.

Setiap resource wajib memiliki ownership yang diverifikasi backend. Identitas pengguna berasal dari session Better Auth yang terverifikasi; `user_id` dari request body/query tidak pernah dipercaya.

---

## 6. Functional Requirements

### FR-01 — Authentication

- Auth memakai Better Auth di `/api/v1/auth`; sesi disimpan di tabel `sessions` dan dikirim via cookie HttpOnly (`better-auth.session_token`, `Secure` di production, `SameSite=None`).
- Register/login email-password memakai Better Auth (`sign-up/email`, `sign-in/email`); email unik dan lowercase; password di-hash bcrypt dan disimpan di `accounts` (provider `credential`).
- Login/daftar dengan Google memakai Better Auth social provider (`sign-in/social` → callback `/api/v1/auth/callback/google`), scope `openid email https://www.googleapis.com/auth/calendar.events`, `access_type=offline`, `prompt=consent`.
- Akun Google baru otomatis dibuat; akun dengan email sama otomatis ditautkan; login Google otomatis menghubungkan Google Calendar (refresh token dienkripsi ke `google_calendar_connections`, token provider di `accounts` dikosongkan).
- Logout menghapus sesi dan cookie.
- Endpoint privat dilindungi middleware session Better Auth; plugin bearer menerima `Authorization: Bearer <session-token>` untuk klien non-browser/test.
- Frontend memakai Better Auth React client dengan `credentials: "include"`.

| Field | Validasi |
|---|---|
| `name` | Wajib, 1–100 karakter setelah trim |
| `email` | Wajib, email valid, max 150, lowercase, unik |
| `password` | Wajib, min 8, max 72 karakter (bcrypt) |
| `current_password` | Wajib saat ganti password (akun berpassword), harus cocok |
| `new_password` | Wajib, min 8, max 72, berbeda dari password lama |

### FR-02 — Dashboard

Semua statistik dihitung dari pengguna terautentikasi.

| Metric | Definisi |
|---|---|
| Total Applications | Seluruh lamaran pengguna |
| Active Applications | Status `Wishlist`, `Applied`, `Interview` |
| Total Interviews | Seluruh interview pada lamaran pengguna |
| Total Offers | Lamaran berstatus `Offered` |
| Total Rejections | Lamaran berstatus `Rejected` |

- `GET /dashboard/status-distribution`: kelima status selalu dikembalikan (count 0 bila kosong), urut `Wishlist, Applied, Interview, Offered, Rejected`; `percentage = count / total * 100` dibulatkan 2 desimal (total 0 → semua 0).
- `GET /dashboard/upcoming-interviews`: `interview_date >= NOW()` UTC, urut `interview_date ASC`, `limit` default 5 max 50, sertakan `company_name` dan `job_position`.
- Recent applications memakai `GET /applications?sortBy=created_at&sortOrder=DESC&limit=5`.

### FR-03 — Job Applications

CRUD lamaran + search, filter, sort, pagination. Status awal `Wishlist`; status hanya diubah via `PATCH /applications/:id/status`.

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| `company_name` | String | Ya | 1–150 karakter |
| `job_position` | String | Ya | 1–150 karakter |
| `job_type` | Enum | Ya | `Full-time`, `Part-time`, `Internship`, `Contract`, `Freelance` |
| `location` | String | Tidak | max 150 |
| `salary_min` | Decimal | Tidak | ≥ 0, max `9999999999.99` |
| `salary_max` | Decimal | Tidak | ≥ 0, max `9999999999.99`; `salary_min <= salary_max` jika keduanya diisi |
| `application_date` | Date | Ya | `YYYY-MM-DD` valid |
| `job_url` | String | Tidak | URL `http/https`, max 2048 |
| `description` | Text | Tidak | teks |
| `status` | Enum | Ya, default `Wishlist` | Diabaikan di body `POST`/`PUT` |

`POST /applications` membuat lamaran + history awal (`old_status = NULL`, `new_status = Wishlist`) dalam satu transaksi. `PUT /applications/:id` adalah full update: field wajib harus dikirim, field opsional yang tidak dikirim di-set `null`.

### FR-04 — Application Status Management

Status MVP: `Wishlist` (ingin melamar), `Applied` (lamaran terkirim), `Interview` (tahap interview), `Offered` (menerima tawaran), `Rejected` (ditolak).

- Setiap perubahan status dicatat di `application_status_history` (`old_status`, `new_status`, `changed_at`) dalam transaksi yang sama dengan update `applications.status`.
- Entri awal `Wishlist` dibuat saat lamaran dibuat (BR-16).
- Perubahan ke status yang sama tidak membuat entri baru (BR-15).
- History hanya dapat dibaca pemilik dan tidak dapat diubah lewat API.
- Status `Screening`, `Technical Test / Assessment`, dan `Withdrawn` tidak digunakan di MVP.

### FR-05 — Interview Management

CRUD interview milik lamaran pengguna.

| Field | Tipe | Wajib | Validasi |
|---|---|---|---|
| `application_id` | BIGINT | Ya | Lamaran milik pengguna; tidak dapat diubah saat `PUT` |
| `interview_date` | DATETIME | Ya | ISO 8601 dengan offset, mis. `2026-12-05T09:00:00+07:00`; dikonversi ke UTC |
| `timezone` | String | Ya, default `UTC` | IANA timezone valid (mis. `Asia/Jakarta`), max 64; offset `interview_date` harus cocok dengan timezone pada saat itu (tidak cocok → `422`) |
| `duration_minutes` | Integer | Tidak, default 60 | 15–1440 |
| `interview_type` | Enum | Ya | `Online`, `On-site` |
| `location` | String | Tidak | max 255 |
| `meeting_url` | String | Tidak | URL `http/https`, max 2048 |
| `notes` | Text | Tidak | teks |

`PUT /interviews/:id` adalah full update; field wajib dikirim, field opsional yang tidak dikirim di-set `null`; `application_id` immutable. Backend menyimpan waktu UTC; frontend menampilkan sesuai zona waktu.

### FR-06 — Google Calendar Integration

- Hubungkan/putuskan akun Google lewat OAuth 2.0. Scope minimum: `openid`, `email`, `https://www.googleapis.com/auth/calendar.events`.
- Satu akun Google (`google_subject` UNIQUE) hanya boleh terhubung ke satu pengguna Applio.
- `GET /integrations/google-calendar/connect` (Session) mengembalikan `200 { "authorization_url": "..." }`; frontend navigasi top-level ke URL tersebut.
- OAuth `state` acak: hash SHA-256 disimpan di `oauth_states` (`user_id`, `expires_at` 10 menit, `used_at`), single-use. State tidak valid/kedaluwarsa/sudah dipakai → `400`, tanpa menyimpan koneksi.
- Callback menukar code server-to-server, mengenkripsi refresh token dengan `GOOGLE_TOKEN_ENCRYPTION_KEY` (bukan JWT secret), menyimpan koneksi ke `google_calendar_connections`. `google_subject` milik pengguna lain → `409`. Reconnect dengan akun Google berbeda → reset `google_event_id = NULL` dan `calendar_sync_status = not_connected` untuk seluruh interview pengguna; event di akun lama dibiarkan.
- Create interview dengan Google `connected` → buat event di primary calendar (`summary`: `Interview – {company_name} – {job_position}`; `description`: tipe + catatan + meeting URL; `location`; `start`/`end` dengan `timezone`; reminder popup **1.440 menit**).
- Update interview → update event berdasarkan `google_event_id` (tanpa duplikat). Delete interview/lamaran → hapus event Google terkait lebih dahulu.
- Jika event tidak ditemukan di Google saat update/delete, anggap penghapusan remote terpenuhi; jangan buat event baru saat delete.
- Sebelum memanggil Google API, status di-set `pending`; sukses → `synced` (`last_calendar_sync_at`), gagal → `failed` + `calendar_sync_error`. Interview tetap tersimpan; retry via `POST /interviews/:id/calendar-sync` (idempotent).
- Jika koneksi belum terhubung/`revoked`/`error`: create/update interview menyimpan data dengan `not_connected`; delete interview/lamaran tidak memanggil Google API (event lama dibiarkan); sync manual → `409`.
- Jika Google mengembalikan `invalid_grant`/koneksi dicabut → koneksi `revoked`; minta hubungkan ulang.
- Disconnect menghapus kredensial lokal (revoke remote best-effort); event Google yang sudah dibuat tidak dihapus otomatis.
- Tidak ada retry otomatis berulang untuk create event dalam satu request (Google tidak menyediakan idempotency key).

**Batasan MVP:** sinkronisasi satu arah (Applio → Google Calendar); Applio sumber data utama; perubahan di Google tidak mengubah Applio.

### FR-07 — Notes Management

CRUD catatan per lamaran milik pengguna. `content` wajib, tidak boleh kosong/whitespace saja. List catatan paginated (`page` default 1, `limit` default 10 max 100), urut `created_at DESC`.

### FR-08 — Search, Filtering, Sorting, Pagination

- Search case-insensitive partial match pada `company_name` dan `job_position`.
- Filter `status` dan `job_type`.
- Whitelist `sortBy` applications: `company_name`, `job_position`, `status`, `job_type`, `application_date`, `salary_min`, `salary_max`, `created_at`, `updated_at`; default `created_at DESC`.
- Whitelist `sortBy` interviews: `interview_date`, `created_at`, `updated_at`; default `interview_date ASC`; optional filter `application_id`.
- Pagination default `page=1`, `limit=10`, max `limit=100` (di atas 100 → `422`), berlaku untuk applications, interviews, notes per lamaran. Status history tanpa pagination, urut `changed_at DESC`.
- `sortBy` wajib di-whitelist di backend; kolom tidak boleh dimasukkan langsung ke query.

### FR-09 — Profile

- `GET /auth/me` melihat profil sendiri.
- `PUT /users/me` mengubah `name` dan `email` (email tetap unik).
- `PATCH /users/me/password` memverifikasi `current_password` (jika punya password), menyimpan `new_password` lewat Better Auth, lalu sesi dicabut dan pengguna login ulang. Akun buatan Google dapat mengatur password pertama kali tanpa `current_password`.
- Respons tidak pernah menyertakan password atau token rahasia.

---

## 7. Business Rules

**Auth & akses**

- BR-01: Email pengguna unik.
- BR-02, BR-13: Pengguna hanya mengakses/mengubah/menghapus data miliknya; resource pengguna lain → `404`.
- BR-30: Satu `google_subject` hanya untuk satu pengguna Applio.
- BR-31: OAuth state disimpan hashed di `oauth_states`, berlaku max 10 menit, single-use.
- BR-33: Request Better Auth wajib berasal dari `trustedOrigins` yang diizinkan.
- BR-35: Error response menyertakan kode error machine-readable.

**Applications & status**

- BR-03: Setiap lamaran dimiliki satu pengguna.
- BR-04: Status default lamaran baru `Wishlist`.
- BR-05, BR-15, BR-16: Setiap perubahan status dicatat di history; status sama tidak membuat entri; entri awal dibuat saat lamaran dibuat.
- BR-06: Status history tidak dapat diedit lewat API.
- BR-09: `salary_min <= salary_max`.
- BR-11, BR-12: Default page 1/limit 10; max limit 100.
- BR-14: Penghapusan lamaran menghapus turunannya secara konsisten (hard delete, cascade).

**Interviews & notes**

- BR-07: Interview terhubung dengan lamaran milik pengguna.
- BR-08: Note terhubung dengan lamaran milik pengguna.
- BR-10, BR-32: `interview_date` valid dan offset cocok dengan `timezone` IANA.
- BR-22: Waktu disimpan UTC dan dikonversi di batas API/UI.

**Google Calendar**

- BR-17: Integrasi opsional; CRUD interview tetap berjalan tanpa akun Google.
- BR-18: Applio sumber utama; perubahan dari Google tidak mengubah Applio.
- BR-19: Satu interview hanya punya satu event Google aktif.
- BR-20: Event dibuat di primary calendar pengguna.
- BR-21: Pengingat default popup 1.440 menit sebelum interview.
- BR-23: Refresh token Google dienkripsi; tidak pernah dikirim ke frontend/dicatat di log.
- BR-24: OAuth state wajib divalidasi (anti-CSRF).
- BR-25: Kegagalan sinkronisasi tidak menghapus data interview lokal.
- BR-26: Pengguna hanya mengelola koneksi dan event miliknya.
- BR-27: Disconnect menghapus kredensial lokal; event Google tidak dihapus otomatis.
- BR-28: Event Google dihapus sebelum interview dihapus.
- BR-29: Penghapusan lamaran menghapus event Google seluruh interview turunannya lebih dulu; jika gagal, penghapusan ditahan.
- BR-34: Reconnect akun Google berbeda mereset `google_event_id` dan status sinkronisasi seluruh interview pengguna.

### Deletion Policy

MVP memakai hard delete + `ON DELETE CASCADE`. Menghapus lamaran menghapus `application_status_history`, `interviews`, dan `notes`; data tidak dapat dipulihkan. Soft delete dapat dipertimbangkan di versi berikutnya. Detail efek tiap aksi ada di `docs/database.md`.

---

## 8. Data Model (Ringkasan)

Sepuluh tabel: `users`, `accounts`, `sessions`, `verifications`, `applications`, `application_status_history`, `interviews`, `notes`, `google_calendar_connections`, `oauth_states`.

Relasi utama:

- `users` 1—N `accounts`, 1—N `sessions`, 1—N `applications`, 1—N `oauth_states`, 1—0..1 `google_calendar_connections`.
- `applications` 1—N `application_status_history`, 1—N `interviews`, 1—N `notes`.
- `google_calendar_connections.google_subject` dan `user_id` UNIQUE; `interviews.google_event_id` UNIQUE nullable; `oauth_states.state_hash` UNIQUE.

Spesifikasi lengkap tabel, ERD, index, constraint, transaksi, dan asosiasi Sequelize ada di `docs/database.md`.

---

## 9. API Overview

**Base URL:** `http://localhost:5000/api/v1` | **Docs:** `/api/docs`

**Autentikasi:**

| Jenis | Aturan |
|---|---|
| Session cookie | `better-auth.session_token` (`HttpOnly`, `Secure` di production/`none`, `SameSite=None`, `Path=/`); otomatis dikirim browser |
| Bearer (test/klien) | `Authorization: Bearer <session-token>` via plugin bearer Better Auth |
| Publik | `POST /auth/sign-up/email`, `POST /auth/sign-in/email`, `GET /auth/sign-in/social`, `GET /auth/callback/google`, `GET /integrations/google-calendar/callback` (state), `GET /api/docs` |

| Method | Endpoint | Deskripsi |
|---|---|---|
| POST | `/auth/sign-up/email` | Register (Better Auth) |
| POST | `/auth/sign-in/email` | Login email/password |
| GET | `/auth/sign-in/social` | Mulai login Google |
| GET | `/auth/callback/google` | Callback Google + auto-connect Calendar |
| POST | `/auth/sign-out` | Logout |
| GET | `/auth/me` | Profil saat ini + `has_password` |
| PUT | `/users/me` | Ubah name/email |
| PATCH | `/users/me/password` | Ganti password |
| GET, POST | `/applications` | List (search/filter/sort/pagination) / buat |
| GET, PUT, DELETE | `/applications/:id` | Detail / full update / hapus + cascade |
| PATCH | `/applications/:id/status` | Ubah status + history (transaksi) |
| GET | `/applications/:id/history` | Status history (read-only) |
| GET, POST | `/applications/:id/notes` | List / buat note |
| GET, PUT, DELETE | `/notes/:id` | Detail / full update / hapus note |
| GET, POST | `/interviews` | List (paginated) / buat + sync |
| GET, PUT, DELETE | `/interviews/:id` | Detail / full update + sync / hapus + hapus event |
| POST | `/interviews/:id/calendar-sync` | Retry sync (idempotent) |
| GET | `/integrations/google-calendar/status` | Status koneksi |
| GET | `/integrations/google-calendar/connect` | `200 { authorization_url }` |
| GET | `/integrations/google-calendar/callback` | OAuth callback (validasi state) |
| DELETE | `/integrations/google-calendar/disconnect` | Putus koneksi + hapus token lokal |
| GET | `/dashboard/summary` | Statistik ringkas |
| GET | `/dashboard/status-distribution` | Distribusi status |
| GET | `/dashboard/upcoming-interviews` | Interview mendatang |

**Response sukses:** `{ success, message, data }`; paginated menambah `meta { currentPage, limit, totalItems, totalPages }`.

**Response error:** `{ success: false, code, message, errors? }`. Kode: `BAD_REQUEST` (400), `VALIDATION_ERROR` (422), `UNAUTHORIZED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `DUPLICATE_EMAIL` (409), `GOOGLE_NOT_CONNECTED` (409), `GOOGLE_ACCOUNT_ALREADY_CONNECTED` (409), `GOOGLE_CALENDAR_ERROR` (502), `RATE_LIMITED` (429), `INTERNAL_ERROR` (500).

Detail kontrak request/response, contoh JSON, dan aturan lengkap ada di `docs/api_spec.md`.

---

## 10. Arsitektur & Struktur Repository

### 10.1 Struktur Repository

Monorepo dengan dokumentasi di folder `docs/`, backend dan frontend terpisah:

```text
applio/
├── docs/
│   ├── Applio_PRD.md
│   ├── Design.md
│   ├── api_spec.md
│   └── database.md
├── README.md
├── .gitignore
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js
│   │   │   ├── environment.js
│   │   │   └── swagger.js
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── user.controller.js
│   │   │   ├── application.controller.js
│   │   │   ├── interview.controller.js
│   │   │   ├── note.controller.js
│   │   │   ├── google-calendar.controller.js
│   │   │   └── dashboard.controller.js
│   │   ├── services/
│   │   │   ├── auth.service.js
│   │   │   ├── user.service.js
│   │   │   ├── application.service.js
│   │   │   ├── interview.service.js
│   │   │   ├── note.service.js
│   │   │   ├── google-calendar.service.js
│   │   │   └── dashboard.service.js
│   │   ├── models/
│   │   │   ├── index.js
│   │   │   ├── user.model.js
│   │   │   ├── refresh-token.model.js
│   │   │   ├── application.model.js
│   │   │   ├── status-history.model.js
│   │   │   ├── interview.model.js
│   │   │   ├── note.model.js
│   │   │   ├── google-calendar-connection.model.js
│   │   │   └── oauth-state.model.js
│   │   ├── routes/
│   │   │   ├── index.js
│   │   │   ├── auth.routes.js
│   │   │   ├── user.routes.js
│   │   │   ├── application.routes.js
│   │   │   ├── interview.routes.js
│   │   │   ├── note.routes.js
│   │   │   ├── google-calendar.routes.js
│   │   │   └── dashboard.routes.js
│   │   ├── middlewares/
│   │   │   ├── auth.middleware.js
│   │   │   ├── csrf.middleware.js
│   │   │   ├── error.middleware.js
│   │   │   ├── validate.middleware.js
│   │   │   └── rate-limit.middleware.js
│   │   ├── validators/
│   │   │   ├── auth.validator.js
│   │   │   ├── user.validator.js
│   │   │   ├── application.validator.js
│   │   │   ├── interview.validator.js
│   │   │   └── note.validator.js
│   │   ├── utils/
│   │   │   ├── jwt.js
│   │   │   ├── password.js
│   │   │   ├── encryption.js
│   │   │   ├── timezone.js
│   │   │   └── api-response.js
│   │   ├── docs/
│   │   │   └── openapi.yaml
│   │   ├── migrations/
│   │   ├── seeders/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   ├── .env.example
│   ├── .gitignore
│   ├── vitest.config.js
│   └── package.json
└── frontend/
    ├── public/
    ├── src/
    │   ├── assets/
    │   ├── components/
    │   │   ├── ui/
    │   │   ├── layout/
    │   │   ├── applications/
    │   │   ├── dashboard/
    │   │   └── interviews/
    │   ├── pages/
    │   │   ├── auth/
    │   │   ├── dashboard/
    │   │   ├── applications/
    │   │   ├── interviews/
    │   │   ├── profile/
    │   │   └── settings/
    │   ├── services/
    │   │   ├── api.js
    │   │   ├── auth.service.js
    │   │   ├── user.service.js
    │   │   ├── application.service.js
    │   │   ├── interview.service.js
    │   │   ├── note.service.js
    │   │   ├── calendar.service.js
    │   │   └── dashboard.service.js
    │   ├── hooks/
    │   ├── contexts/
    │   ├── routes/
    │   ├── utils/
    │   ├── App.jsx
    │   └── main.jsx
    ├── .env.example
    ├── index.html
    ├── vite.config.js
    └── package.json
```

- `.env` tidak di-commit; hanya `.env.example` di masing-masing app.
- `backend/src/docs/openapi.yaml` melayani Swagger UI di `/api/docs`.
- Nama file boleh disesuaikan dengan konvensi framework, tetapi pemisahan domain dan layer dipertahankan.

### 10.2 Backend Architecture

Layered monolith: Routes → Middleware (auth, CSRF, validation, rate limit) → Controller → Service → Sequelize Model → MySQL; error handler mengembalikan response standar. Modul per domain: auth, user, application, interview, note, google-calendar, dashboard, masing-masing dengan controller, service, route, validator. Gunakan Zod untuk validasi dan transaksi database untuk operasi atomik.

**Dependencies:** express, sequelize, mysql2, better-auth, bcrypt, cors, helmet, zod, dotenv, swagger-ui-express, yamljs. Dev: nodemon, sequelize-cli.

**Environment variables (`.env`, jangan di-commit; sediakan `.env.example`):**

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_NAME=applio_db
DB_USER=root
DB_PASSWORD=

CLIENT_URL=http://localhost:5173
COOKIE_SAME_SITE=none

BETTER_AUTH_SECRET=replace_with_secure_random_secret
BETTER_AUTH_URL=http://localhost:5000

GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
GOOGLE_REDIRECT_URI=http://localhost:5000/api/v1/integrations/google-calendar/callback
GOOGLE_TOKEN_ENCRYPTION_KEY=use_a_dedicated_32_byte_secret
```

---

## 11. Frontend Requirements

**Pages:** Login, Register, Dashboard, Applications, Application Detail, Create Application, Edit Application, Interviews, Interview Detail, Profile (lihat/ubah name & email, ganti password, logout), Calendar Settings (status, connect/disconnect Google).

**Dashboard components:** sidebar, header dengan info user, statistics cards, status distribution chart, recent applications table, upcoming interviews, quick action tambah lamaran.

**UI:** terapkan design system `docs/Design.md` (§2 PRD): token warna/tipografi/spacing/radius/shadow, komponen pill button, card, input, layout responsif, aksesibilitas (kontras, focus indicator, touch target 44px, status tidak hanya warna). Frontend mengirim cookie credentials (otomatis via Better Auth client) dan header `X-Requested-With: XMLHttpRequest`.

---

## 12. Non-Functional Requirements

| ID | Requirement | Deskripsi |
|---|---|---|
| NFR-01 | Security | Password di-hash bcrypt |
| NFR-02 | Security | Endpoint privat dilindungi session Better Auth |
| NFR-03 | Security | Validasi ownership setiap resource |
| NFR-04 | Performance | Pagination untuk collection endpoints |
| NFR-05 | Maintainability | Layered architecture |
| NFR-06 | Reliability | Database transaction untuk operasi atomik |
| NFR-07 | Scalability | Struktur modular |
| NFR-08 | Documentation | OpenAPI documentation di `/api/docs` |
| NFR-09 | Usability | Responsive desktop dan mobile |
| NFR-10 | Data Integrity | Foreign key dan constraint database |

**Keamanan tambahan:** validasi input di backend; parameterized query via Sequelize; CORS allowlist + credentials; Helmet; rate limiting pada endpoint auth; jangan kirim password hash/token provider ke frontend; HTTPS di production; encrypt Google refresh token di backend; validasi OAuth state dan redirect URI; scope Google minimum; sediakan disconnect/revoke dan tangani token dicabut; jangan log authorization code/access token/refresh token; cookie sesi HttpOnly; tidak menyimpan token di localStorage; pengecekan Origin oleh Better Auth.

---

## 13. Testing Strategy

Pengujian menggunakan Postman untuk eksplorasi manual dan **Vitest + Supertest** untuk automated integration test terhadap database test terpisah (`applio_test`). Jalankan `npm test` di folder `backend/`; migration test dijalankan otomatis sebelum suite. Test mencakup auth/profile, applications (CRUD, ownership, validasi, transaksi status/history, pagination, cascade), notes, interviews (timezone/offset, durasi, ownership, pagination), dan dashboard (summary, distribution, upcoming).

**Auth & profile:** register valid `201`, email duplikat `409`, login valid `200`, password salah `401`, akses endpoint privat tanpa/invalid token `401`, refresh token dicabut `401`, refresh valid merotasi cookie, refresh tanpa `X-Requested-With` `403`, logout dengan cookie saja `204`, update profil `200`/email duplikat `409`, ganti password `200` (token lama dicabut), current password salah `401`/`422`.

**Applications:** create `201`, get list/detail `200`, update `200`, delete `204`, search/filter menghasilkan data terfilter, pagination metadata benar, akses data pengguna lain `404`, `salary_min > salary_max` `422`, `limit > 100` `422`.

**Google Calendar:** connect valid menyimpan koneksi + refresh token terenkripsi; state invalid/missing/reused/expired ditolak `400`; create interview saat connected → 1 event, status `synced`; saat disconnected → interview tersimpan, `not_connected`; update memperbarui event yang sama tanpa duplikat; delete menghapus event lalu interview; Google gagal saat create/update → interview tetap ada, status `failed`; retry → `synced`; delete event gagal non-404 → `502`, data lokal ditahan; disconnect menghapus kredensial lokal; reminder 1.440 menit; perubahan di Google tidak mengubah Applio; sync interview pengguna lain ditolak `404`; `google_subject` sudah terpakai `409`; reconnect akun berbeda mereset sinkronisasi; sync manual saat `revoked`/`error` → `409`; offset tidak cocok timezone → `422`; delete saat Google disconnected tetap sukses lokal.

**Relationship:** interview/note tidak dapat dibuat pada lamaran pengguna lain; status history read-only; hapus lamaran menghapus turunan; kalender hanya pemilik; gagal simpan history → status di-rollback.

---

## 14. Development Roadmap

1. **Project initialization:** setup React+Vite, Express, MySQL, Sequelize, struktur project, test koneksi DB.
2. **Database engineering:** delapan tabel, foreign key, models, migrations, seeders.
3. **Authentication & profile:** register/login email, login Google + auto-connect Calendar, session middleware, logout, update profil, ganti/atur password.
4. **Application management:** CRUD, search, filter, pagination, sorting, authorization.
5. **Supporting features:** status management, status history, interview, notes.
6. **Dashboard API:** summary, status distribution, upcoming interviews, query agregasi.
7. **Frontend development:** halaman auth, dashboard, applications, interviews, profile, calendar settings, integrasi API (credentials cookie + CSRF).
8. **Google Calendar integration:** Google Cloud project + Calendar API, OAuth consent/redirect URI, connect/callback dengan `oauth_states`, refresh, disconnect, create/update/delete event satu arah, reminder 24 jam, retry, reconnect/status `revoked`.
9. **Testing & documentation:** Postman, automated test (Vitest + Supertest), Google OAuth/Calendar API, error handling, OpenAPI, security testing, bug fixing.

---

## 15. Acceptance Criteria

- [ ] Register, login, logout (termasuk logout dengan refresh cookie saat access token expired).
- [ ] Session Better Auth mengakses endpoint privat; login Google membuat/menautkan akun dan menghubungkan Calendar; logout mencabut sesi.
- [ ] Profil dapat dilihat/diubah dan password dapat diganti.
- [ ] Refresh/logout menolak request tanpa Origin/header CSRF valid; cookie production memakai `HttpOnly`, `Secure`, `SameSite=None`, `Path=/api/v1/auth`.
- [ ] Pengguna tidak dapat mengakses data pengguna lain.
- [ ] CRUD lamaran, search, filter, sorting, pagination berjalan benar.
- [ ] Update status tercatat di history dalam transaksi; status sama tidak menambah history.
- [ ] CRUD interview dengan zona waktu, offset konsisten, dan durasi valid.
- [ ] Connect Google via OAuth 2.0; state single-use di `oauth_states` dengan TTL dan validasi.
- [ ] Satu akun Google hanya untuk satu pengguna Applio; reconnect akun berbeda mereset sinkronisasi.
- [ ] Refresh token Google terenkripsi dan tidak terekspos ke frontend/log.
- [ ] Interview baru/update/delete tersinkron ke Google Calendar (reminder popup 1.440 menit, tanpa duplikat, perubahan dari Google tidak mengubah Applio).
- [ ] Kegagalan Google tidak menghilangkan data lokal dan dapat dicoba ulang; delete yang gagal remote ditahan `502`.
- [ ] Disconnect Google Calendar menghapus kredensial lokal.
- [ ] CRUD notes berjalan; dashboard menampilkan statistik yang benar.
- [ ] Endpoint utama diuji dengan Postman dan automated test (`npm test`) lulus.
- [ ] Dokumentasi OpenAPI tersedia di `/api/docs`; error response menyertakan kode error.
- [ ] Frontend berkomunikasi dengan backend termasuk cookie credentials + header CSRF.
- [ ] UI mengikuti design system `docs/Design.md` (warna, tipografi, spacing, radius, responsif, aksesibilitas).

---

## 16. Learning Objectives

RESTful API, Express.js routing/middleware/controller, Sequelize models/associations/migrations, MySQL relationships/index/constraint, Better Auth session cookie + Google OAuth, ownership authorization, Zod validation, filtering/sorting/pagination, transaksi atomik, OpenAPI/Swagger, Postman testing. ORM tidak menggantikan pemahaman SQL (JOIN, GROUP BY, COUNT, WHERE, indexing, transaction).

---

## 17. Technical Decisions

- **ORM:** Sequelize + `mysql2`; raw query (`sequelize.query`) boleh untuk agregasi kompleks.
- **Backend:** satu Express monolith modular per domain; tanpa microservices.
- **Auth:** Better Auth session cookie HttpOnly + Google OAuth (account linking + auto-connect Calendar), OAuth state single-use di `oauth_states`.
- **Deletion:** hard delete + cascade; soft delete dipertimbangkan nanti.
- **Simplicity:** tanpa Redis, message broker, atau orkestrasi kompleks di MVP.

---

## 18. Final Project Configuration

| Item | Final Decision |
|---|---|
| Project Name | Applio |
| Product Type | Job Application Management Platform |
| Scope | MVP |
| Design System | `docs/Design.md` (Cal.com-inspired) |
| Frontend | React.js + Vite + Tailwind CSS |
| Backend | Node.js + Express.js |
| Database / ORM / Driver | MySQL / Sequelize / mysql2 |
| Authentication | Better Auth session cookie + Google OAuth |
| Password Hashing / Validation | bcrypt / Zod |
| API Testing / Docs | Postman + Vitest/Supertest / Swagger OpenAPI di `/api/docs` |
| Calendar | Google Calendar, one-way sync, reminder 1,440 menit, OAuth 2.0 |
| User Roles | User only |
| Architecture | Layered monolithic REST API |
| Hosting | Frontend Cloudflare Pages, Backend & Database Railway MySQL |
| Source Repository | GitHub |

**Rekomendasi:** mulai dari backend; pastikan database, authentication, dan CRUD applications berjalan via Postman sebelum integrasi React.

---

*End of Document — Applio PRD v1.1*

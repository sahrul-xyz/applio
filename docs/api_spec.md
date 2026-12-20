# Applio — API Specification

**Version:** 1.1
**Base URL (local):** `http://localhost:5000/api/v1`
**Architecture:** RESTful API (Node.js + Express.js + Sequelize + MySQL)
**Authentication:** JWT access token (Bearer) + JWT refresh token (cookie HttpOnly)
**API Docs:** Swagger UI di `/api/docs`
**Source:** Diselaraskan dengan `docs/Applio_PRD.md` (v1.1)

---

## 1. Konvensi Umum

### 1.1 Format Request & Response

- `Content-Type: application/json` untuk request berbody.
- Semua field JSON menggunakan `snake_case`.
- Semua timestamp disimpan dan dikembalikan dalam **UTC** (ISO 8601, contoh `2026-12-05T02:00:00.000Z`).
- `application_date` menggunakan format tanggal `YYYY-MM-DD`.
- `interview_date` pada request memakai ISO 8601 **dengan offset** (mis. `2026-12-05T09:00:00+07:00`) dan disimpan sebagai UTC.
- Nominal uang memakai `DECIMAL(12,2)`.
- ID resource berupa integer (`BIGINT UNSIGNED`).

### 1.2 Autentikasi

- Endpoint privat memerlukan header:

```http
Authorization: Bearer <access_token>
```

- Access token adalah JWT berumur pendek (`JWT_ACCESS_EXPIRES_IN`, default `15m`).
- Refresh token adalah JWT bertanda tangan `JWT_REFRESH_SECRET` (`JWT_REFRESH_EXPIRES_IN`, default `7d`). Hash SHA-256-nya disimpan di DB; token asli hanya ada di cookie.
- Cookie refresh:

| Atribut | Nilai |
|---|---|
| Nama | `refreshToken` |
| `HttpOnly` | Ya (wajib) |
| `Secure` | Ya di production |
| `SameSite` | `None` di production (frontend & backend beda site); localhost dapat `none` atau `lax` via `COOKIE_SAME_SITE` |
| `Path` | `/api/v1/auth` |

- **CSRF:** `POST /auth/refresh` dan `POST /auth/logout` wajib menyertakan header `X-Requested-With: XMLHttpRequest` dan header `Origin` yang ada di allowlist CORS. Tanpa itu → `403 Forbidden` (`FORBIDDEN`).
- CORS mengizinkan origin frontend dengan `credentials: true`.
- Identitas pengguna selalu diambil dari access token terverifikasi; `user_id` dari body/query tidak pernah dipercaya.
- Resource milik pengguna lain dikembalikan `404 Not Found`.
- Refresh token dirotasi saat refresh berhasil: token lama di-set `revoked_at`, token baru diterbitkan dan hash-nya disimpan.

**Pengecualian JWT (endpoint publik/cookie):**

| Endpoint | Autentikasi |
|---|---|
| `POST /auth/register`, `POST /auth/login` | Publik |
| `POST /auth/refresh`, `POST /auth/logout` | Refresh cookie + CSRF check (JWT tidak diperlukan; logout menerima JWT opsional) |
| `GET /integrations/google-calendar/callback` | OAuth `state` single-use |
| `GET /api/docs` | Publik (dokumentasi) |

Seluruh endpoint lain memerlukan JWT.

### 1.3 Standard Response

**Success**

```json
{
  "success": true,
  "message": "Request successful",
  "data": {}
}
```

**Error**

```json
{
  "success": false,
  "code": "VALIDATION_ERROR",
  "message": "Validation failed",
  "errors": [
    {
      "field": "company_name",
      "message": "Company name is required"
    }
  ]
}
```

`errors` hanya ada pada error validasi (opsional pada error lain).

**Paginated**

```json
{
  "success": true,
  "message": "Request successful",
  "data": [],
  "meta": {
    "currentPage": 1,
    "limit": 10,
    "totalItems": 25,
    "totalPages": 3
  }
}
```

### 1.4 HTTP Status Codes

| Code | Meaning | Penggunaan |
|---|---|---|
| 200 | OK | Request berhasil |
| 201 | Created | Resource dibuat |
| 204 | No Content | Resource dihapus / logout |
| 400 | Bad Request | Format request/query tidak valid, OAuth state tidak valid |
| 401 | Unauthorized | Token tidak ada/invalid/kedaluwarsa, kredensial salah, refresh token dicabut |
| 403 | Forbidden | Origin/header CSRF tidak valid, aksi tidak diizinkan |
| 404 | Not Found | Resource tidak ada atau bukan milik pengguna |
| 409 | Conflict | Email duplikat, Google belum terhubung saat sync manual, `google_subject` sudah terhubung ke pengguna lain |
| 422 | Unprocessable Entity | Validasi input gagal (termasuk `limit` > 100, offset–timezone tidak cocok) |
| 429 | Too Many Requests | Rate limit terlampaui |
| 500 | Internal Server Error | Kesalahan tak terduga |
| 502 | Bad Gateway | Operasi Google Calendar gagal sehingga aksi lokal ditahan |

### 1.5 Kode Error Machine-Readable

| `code` | HTTP | Kondisi |
|---|---|---|
| `BAD_REQUEST` | 400 | Format request/query tidak valid, OAuth state tidak valid |
| `VALIDATION_ERROR` | 422 | Validasi Zod gagal |
| `UNAUTHORIZED` | 401 | Autentikasi tidak ada/gagal |
| `FORBIDDEN` | 403 | CSRF/izin gagal |
| `NOT_FOUND` | 404 | Resource tidak ada/bukan milik pengguna |
| `DUPLICATE_EMAIL` | 409 | Email sudah terdaftar |
| `GOOGLE_NOT_CONNECTED` | 409 | Sync manual saat koneksi belum terhubung/`revoked`/`error` |
| `GOOGLE_ACCOUNT_ALREADY_CONNECTED` | 409 | `google_subject` sudah terhubung ke pengguna Applio lain |
| `GOOGLE_CALENDAR_ERROR` | 502 | Operasi Google gagal dan aksi lokal ditahan |
| `RATE_LIMITED` | 429 | Rate limit |
| `INTERNAL_ERROR` | 500 | Kesalahan tak terduga |

### 1.6 Pagination, Sorting, Search

- `page` default `1`, min `1`.
- `limit` default `10`, min `1`, max `100`. Nilai di luar rentang (termasuk `limit=101`) → `422` (`VALIDATION_ERROR`).
- `sortOrder`: `ASC` / `DESC` (case-insensitive).
- `sortBy` wajib whitelist per endpoint; di luar whitelist → `422`.
- `search` case-insensitive, partial match, parameterized query.
- Pagination berlaku pada: `GET /applications`, `GET /applications/:id/notes`, `GET /interviews`. `GET /applications/:id/history` tidak dipaginasi (urut `changed_at DESC`).

### 1.7 Enum

| Enum | Nilai |
|---|---|
| `job_type` | `Full-time`, `Part-time`, `Internship`, `Contract`, `Freelance` |
| `application_status` | `Wishlist`, `Applied`, `Interview`, `Offered`, `Rejected` |
| `interview_type` | `Online`, `On-site` |
| `calendar_sync_status` | `not_connected`, `pending`, `synced`, `failed` |
| `connection_status` | `connected`, `revoked`, `error` |

### 1.8 Validasi Umum per Resource

**Auth & Profile**

| Field | Validasi |
|---|---|
| `name` | Wajib, string, 1–100 karakter setelah trim |
| `email` | Wajib, email valid, max 150, lowercase, unik |
| `password` | Wajib, min 8, max 72 karakter (bcrypt) |
| `current_password` | Wajib untuk ganti password, harus cocok |
| `new_password` | Wajib, min 8, max 72, berbeda dari `current_password` |

**Application**

| Field | Validasi |
|---|---|
| `company_name` | Wajib, 1–150 |
| `job_position` | Wajib, 1–150 |
| `job_type` | Wajib, enum |
| `location` | Opsional, max 150 |
| `salary_min` | Opsional, angka ≥ 0, max `9999999999.99` |
| `salary_max` | Opsional, angka ≥ 0, max `9999999999.99`; jika keduanya diisi `salary_min <= salary_max` |
| `application_date` | Wajib, `YYYY-MM-DD` valid |
| `job_url` | Opsional, URL `http/https` valid, max 2048 |
| `description` | Opsional, teks |
| `status` | Tidak diterima di body `POST`/`PUT`; hanya lewat `PATCH /applications/:id/status` |

**Interview**

| Field | Validasi |
|---|---|
| `application_id` | Wajib saat create, bigint, lamaran milik pengguna; tidak dapat diubah saat `PUT` |
| `interview_date` | Wajib, ISO 8601 dengan offset; offset harus cocok dengan `timezone` pada saat tersebut, jika tidak → `422` |
| `timezone` | Wajib, IANA timezone valid, max 64, default `UTC` |
| `duration_minutes` | Opsional, integer 15–1440, default 60 |
| `interview_type` | Wajib, enum |
| `location` | Opsional, max 255 |
| `meeting_url` | Opsional, URL `http/https` valid, max 2048 |
| `notes` | Opsional, teks |

**Note**

| Field | Validasi |
|---|---|
| `content` | Wajib, tidak boleh kosong/whitespace saja |

---

## 2. Authentication & Profile

### 2.1 Ringkasan Endpoint

| Method | Endpoint | Auth | Deskripsi |
|---|---|---|---|
| POST | `/auth/register` | Public | Registrasi pengguna |
| POST | `/auth/login` | Public | Login, set cookie refresh token |
| POST | `/auth/refresh` | Refresh cookie + CSRF | Rotasi refresh token + access token baru |
| POST | `/auth/logout` | Refresh cookie + CSRF (JWT opsional) | Cabut refresh token + hapus cookie |
| GET | `/auth/me` | JWT | Data pengguna saat ini |
| PUT | `/users/me` | JWT | Ubah `name` dan `email` |
| PATCH | `/users/me/password` | JWT | Ganti password |

### 2.2 POST `/auth/register`

**Request Body:** `name`, `email`, `password` (lihat §1.8).

```json
{
  "name": "Sahrul",
  "email": "user@example.com",
  "password": "StrongPassword123"
}
```

**Response `201 Created`**

```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "id": 1,
    "name": "Sahrul",
    "email": "user@example.com"
  }
}
```

Error: `409 DUPLICATE_EMAIL`, `422 VALIDATION_ERROR`, `429 RATE_LIMITED`.

### 2.3 POST `/auth/login`

**Request Body:** `{ "email": "...", "password": "..." }`

**Response `200 OK`** — set cookie `refreshToken` (lihat §1.2):

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": 1,
      "name": "Sahrul",
      "email": "user@example.com"
    },
    "accessToken": "JWT_ACCESS_TOKEN"
  }
}
```

Error: `401 UNAUTHORIZED` (pesan generik untuk email/password salah), `422`, `429`.

### 2.4 POST `/auth/refresh`

**Auth:** cookie `refreshToken` + header `Origin` valid + `X-Requested-With: XMLHttpRequest`.

**Perilaku:**

1. Verifikasi tanda tangan & masa berlaku JWT refresh token, lalu cocokkan hash-nya dengan baris di `refresh_tokens`.
2. Tolak `401 UNAUTHORIZED` jika tidak ditemukan, `revoked_at` tidak null, atau `expires_at` lewat.
3. Rotasi dalam transaksi: set `revoked_at = NOW()` token lama, insert token baru (hash, `expires_at`), set cookie baru.
4. Terbitkan access token baru.

**Response `200 OK`**

```json
{
  "success": true,
  "message": "Token refreshed successfully",
  "data": {
    "accessToken": "JWT_ACCESS_TOKEN"
  }
}
```

Error: `401 UNAUTHORIZED`, `403 FORBIDDEN` (header CSRF tidak ada/Origin tidak allowlist).

### 2.5 POST `/auth/logout`

**Auth:** cookie `refreshToken` + header `Origin` valid + `X-Requested-With: XMLHttpRequest`. JWT opsional (tetap berfungsi saat access token expired).

**Perilaku:** Jika cookie ada dan token ditemukan, set `revoked_at = NOW()`. Selalu hapus cookie `refreshToken`.

**Response `204 No Content`**

Error: `403 FORBIDDEN` bila header CSRF/Origin invalid.

### 2.6 GET `/auth/me`

**Response `200 OK`**

```json
{
  "success": true,
  "message": "Request successful",
  "data": {
    "id": 1,
    "name": "Sahrul",
    "email": "user@example.com",
    "created_at": "2026-12-01T08:00:00.000Z",
    "updated_at": "2026-12-01T08:00:00.000Z"
  }
}
```

### 2.7 PUT `/users/me`

**Auth:** JWT. Full update: `name` dan `email` keduanya wajib.

```json
{
  "name": "Sahrul",
  "email": "new@example.com"
}
```

**Response `200 OK`** — data user terbaru (`id`, `name`, `email`, `created_at`, `updated_at`).

Error: `404 NOT_FOUND` (user tidak ada), `409 DUPLICATE_EMAIL`, `422 VALIDATION_ERROR`.

### 2.8 PATCH `/users/me/password`

**Auth:** JWT.

```json
{
  "current_password": "StrongPassword123",
  "new_password": "NewStrongPassword456"
}
```

**Perilaku:** Verifikasi `current_password` dengan bcrypt (salah → `401 UNAUTHORIZED` atau `422`). Hash `new_password`, simpan, lalu dalam transaksi set `revoked_at = NOW()` untuk **seluruh** refresh token pengguna dan hapus refresh cookie. Pengguna harus login ulang.

**Response `200 OK`**

```json
{
  "success": true,
  "message": "Password updated successfully"
}
```

Error: `401 UNAUTHORIZED` (current password salah), `422 VALIDATION_ERROR`.

---

## 3. Applications

Semua endpoint memerlukan JWT dan hanya mengakses lamaran milik pengguna.

### 3.1 Resource `Application`

| Field | Type | Keterangan |
|---|---|---|
| `id` | integer | Primary key |
| `user_id` | integer | Pemilik (read-only) |
| `company_name` | string | Wajib |
| `job_position` | string | Wajib |
| `job_type` | enum | Wajib |
| `location` | string / null | Opsional |
| `salary_min` | decimal / null | Opsional |
| `salary_max` | decimal / null | Opsional |
| `application_date` | date | Wajib |
| `job_url` | string / null | Opsional |
| `description` | string / null | Opsional |
| `status` | enum | Default `Wishlist`; read-only kecuali via PATCH status |
| `created_at` | datetime | UTC |
| `updated_at` | datetime | UTC |

### 3.2 Ringkasan Endpoint

| Method | Endpoint | Deskripsi |
|---|---|---|
| GET | `/applications` | List, search, filter, sort, pagination |
| GET | `/applications/:id` | Detail lamaran |
| POST | `/applications` | Buat lamaran |
| PUT | `/applications/:id` | Full update (tanpa status) |
| DELETE | `/applications/:id` | Hapus lamaran + turunan + event Google |
| PATCH | `/applications/:id/status` | Ubah status + history (transaksi) |
| GET | `/applications/:id/history` | Riwayat status (read-only, `changed_at DESC`) |
| GET | `/applications/:id/notes` | List catatan (paginated) |
| POST | `/applications/:id/notes` | Buat catatan |

### 3.3 GET `/applications`

**Query Parameters**

| Param | Type | Default | Keterangan |
|---|---|---|---|
| `search` | string | – | Case-insensitive partial match pada `company_name` atau `job_position` |
| `status` | enum | – | Filter status |
| `job_type` | enum | – | Filter jenis pekerjaan |
| `page` | integer | `1` | Min 1 |
| `limit` | integer | `10` | 1–100; > 100 → `422` |
| `sortBy` | string | `created_at` | Whitelist: `company_name`, `job_position`, `status`, `job_type`, `application_date`, `salary_min`, `salary_max`, `created_at`, `updated_at` |
| `sortOrder` | string | `DESC` | `ASC` / `DESC` |

**Response `200 OK`** — paginated (`data` berisi resource Application).

### 3.4 GET `/applications/:id`

**Response `200 OK`** — resource Application. Error: `404 NOT_FOUND`.

### 3.5 POST `/applications`

Contoh body:

```json
{
  "company_name": "Google",
  "job_position": "Frontend Developer Intern",
  "job_type": "Internship",
  "location": "Jakarta",
  "salary_min": 2000000,
  "salary_max": 4000000,
  "application_date": "2026-12-01",
  "job_url": "https://example.com/jobs/123",
  "description": "Frontend development internship."
}
```

**Perilaku:** Dalam transaksi: insert lamaran (`status = Wishlist`) + insert history awal (`old_status = NULL`, `new_status = Wishlist`, `changed_at = NOW()`). `status` di body diabaikan.

**Response `201 Created`**

```json
{
  "success": true,
  "message": "Application created successfully",
  "data": {
    "id": 1,
    "company_name": "Google",
    "job_position": "Frontend Developer Intern",
    "job_type": "Internship",
    "status": "Wishlist",
    "application_date": "2026-12-01"
  }
}
```

Error: `422 VALIDATION_ERROR`.

### 3.6 PUT `/applications/:id`

**Semantik:** full update. Field wajib (`company_name`, `job_position`, `job_type`, `application_date`) harus dikirim; field opsional yang tidak dikirim di-set `null`. `status` tidak dapat diubah di sini.

**Response `200 OK`** — resource Application terbaru.

Error: `404 NOT_FOUND`, `422 VALIDATION_ERROR`.

### 3.7 DELETE `/applications/:id`

**Perilaku:**

1. Verifikasi kepemilikan.
2. Jika koneksi Google aktif (`connected`), hapus event Google untuk seluruh interview turunan yang memiliki `google_event_id`. Event tidak ditemukan → anggap terpenuhi. Gagal lain → `502 GOOGLE_CALENDAR_ERROR`, data lokal tidak dihapus.
3. Jika koneksi tidak aktif (belum terhubung/`revoked`/`error`), tidak memanggil Google API; event lama dibiarkan.
4. Hapus lamaran; FK `ON DELETE CASCADE` menghapus history, interviews, notes.

**Response `204 No Content`**

Error: `404 NOT_FOUND`, `502 GOOGLE_CALENDAR_ERROR`.

### 3.8 PATCH `/applications/:id/status`

**Request Body:** `{ "status": "Applied" }`

**Perilaku (transaksi):**

1. Verifikasi kepemilikan; ambil `old_status`.
2. Jika status sama → tidak ada perubahan/history baru; return `200` dengan `old_status == new_status`.
3. Update `applications.status` + `updated_at`.
4. Insert `application_status_history` (`old_status`, `new_status`, `changed_at = NOW()`).
5. Commit/rollback.

**Response `200 OK`**

```json
{
  "success": true,
  "message": "Application status updated successfully",
  "data": {
    "application_id": 1,
    "old_status": "Wishlist",
    "new_status": "Applied"
  }
}
```

Error: `404 NOT_FOUND`, `422 VALIDATION_ERROR`.

### 3.9 GET `/applications/:id/history`

**Response `200 OK`** — array history tanpa pagination, urut `changed_at DESC, id DESC`:

```json
{
  "success": true,
  "message": "Request successful",
  "data": [
    {
      "id": 2,
      "application_id": 1,
      "old_status": "Wishlist",
      "new_status": "Applied",
      "changed_at": "2026-12-02T08:00:00.000Z"
    },
    {
      "id": 1,
      "application_id": 1,
      "old_status": null,
      "new_status": "Wishlist",
      "changed_at": "2026-12-01T08:00:00.000Z"
    }
  ]
}
```

Status history tidak punya endpoint tulis. Error: `404 NOT_FOUND`.

---

## 4. Notes

### 4.1 Resource `Note`

| Field | Type | Keterangan |
|---|---|---|
| `id` | integer | Primary key |
| `application_id` | integer | Lamaran terkait |
| `content` | string | Wajib, non-empty setelah trim |
| `created_at` | datetime | UTC |
| `updated_at` | datetime | UTC |

### 4.2 Endpoint

| Method | Endpoint | Auth | Deskripsi |
|---|---|---|---|
| GET | `/applications/:id/notes` | JWT (pemilik lamaran) | List catatan, paginated (`page`, `limit` 1–100; default 1/10), urut `created_at DESC` |
| POST | `/applications/:id/notes` | JWT (pemilik lamaran) | Buat catatan |
| GET | `/notes/:id` | JWT (pemilik lamaran induk) | Detail catatan |
| PUT | `/notes/:id` | JWT (pemilik lamaran induk) | Full update (`content` wajib) |
| DELETE | `/notes/:id` | JWT (pemilik lamaran induk) | Hapus catatan (`204`) |

**Create request:** `{ "content": "HR: Budi, interview via Google Meet." }`

**Create response `201 Created`:**

```json
{
  "success": true,
  "message": "Note created successfully",
  "data": {
    "id": 1,
    "application_id": 1,
    "content": "HR: Budi, interview via Google Meet.",
    "created_at": "2026-12-03T08:00:00.000Z",
    "updated_at": "2026-12-03T08:00:00.000Z"
  }
}
```

Error: `404 NOT_FOUND` (resource/lamaran induk bukan milik pengguna), `422 VALIDATION_ERROR`.

---

## 5. Interviews

Semua endpoint memerlukan JWT.

### 5.1 Resource `Interview`

| Field | Type | Keterangan |
|---|---|---|
| `id` | integer | Primary key |
| `application_id` | integer | Wajib saat create; immutable saat PUT |
| `interview_date` | datetime | Request: ISO dengan offset; response: UTC |
| `duration_minutes` | integer | 15–1440, default 60 |
| `timezone` | string | IANA timezone, default `UTC` |
| `interview_type` | enum | `Online` / `On-site` |
| `location` | string / null | Opsional |
| `meeting_url` | string / null | Opsional |
| `notes` | string / null | Opsional |
| `google_event_id` | string / null | Read-only |
| `calendar_sync_status` | enum | Read-only |
| `last_calendar_sync_at` | datetime / null | Read-only |
| `calendar_sync_error` | string / null | Read-only |
| `created_at` / `updated_at` | datetime | UTC |

Field read-only diabaikan bila dikirim di body.

### 5.2 Ringkasan Endpoint

| Method | Endpoint | Deskripsi |
|---|---|---|
| GET | `/interviews` | List interview (paginated) |
| GET | `/interviews/:id` | Detail |
| POST | `/interviews` | Buat + sinkronisasi Google (jika terhubung) |
| PUT | `/interviews/:id` | Full update + sinkronisasi ulang (`application_id` immutable) |
| DELETE | `/interviews/:id` | Hapus event Google lalu interview lokal |
| POST | `/interviews/:id/calendar-sync` | Retry sinkronisasi (idempotent) |

### 5.3 GET `/interviews`

| Param | Type | Default | Keterangan |
|---|---|---|---|
| `page` | integer | `1` | Min 1 |
| `limit` | integer | `10` | 1–100 |
| `application_id` | integer | – | Filter lamaran milik pengguna (`404` jika bukan miliknya) |
| `sortBy` | string | `interview_date` | Whitelist: `interview_date`, `created_at`, `updated_at` |
| `sortOrder` | string | `ASC` | `ASC` / `DESC` |

**Response `200 OK`** — paginated.

### 5.4 GET `/interviews/:id`

**Response `200 OK`** — resource Interview. Error: `404 NOT_FOUND`.

### 5.5 POST `/interviews`

**Request Body**

```json
{
  "application_id": 1,
  "interview_date": "2026-12-05T09:00:00+07:00",
  "duration_minutes": 60,
  "timezone": "Asia/Jakarta",
  "interview_type": "Online",
  "location": null,
  "meeting_url": "https://meet.example.com/123",
  "notes": "Prepare portfolio and technical questions."
}
```

**Perilaku:**

1. Validasi body (termasuk konsistensi offset `interview_date` dengan `timezone`); pastikan `application_id` milik pengguna (`404`).
2. Konversi `interview_date` ke UTC, simpan interview dengan `calendar_sync_status = pending` bila koneksi Google aktif, atau `not_connected` bila belum terhubung/`revoked`/`error`.
3. Jika koneksi aktif (`connected`): buat event di primary calendar Google (`summary`, `description`, `location`, `start`/`end` dengan `timezone`, reminder popup 1440 menit).
   - Berhasil → simpan `google_event_id`, status `synced`, `last_calendar_sync_at = NOW()`.
   - Gagal → interview tetap tersimpan, status `failed`, `calendar_sync_error` terisi.
4. Jika koneksi tidak aktif → tidak memanggil Google API, status `not_connected`.

**Response `201 Created`** — resource Interview (termasuk field sinkronisasi).

Error: `404 NOT_FOUND`, `422 VALIDATION_ERROR`.

### 5.6 PUT `/interviews/:id`

**Semantik:** full update; field wajib harus dikirim, field opsional yang tidak dikirim di-set `null`; `application_id` **tidak dapat diubah** (diabaikan/ditolak).

**Perilaku:** Update lokal (konversi ke UTC) lalu sinkronisasi jika Google `connected`:
- `google_event_id` ada → update event tersebut (no duplicate).
- `google_event_id` belum ada → buat event.
- Berhasil → `synced`; gagal → data lokal tetap tersimpan, status `failed`, `calendar_sync_error` terisi; response tetap `200`.
- Koneksi tidak aktif → `not_connected`.

**Response `200 OK`** — resource Interview terbaru. Error: `404 NOT_FOUND`, `422 VALIDATION_ERROR`.

### 5.7 DELETE `/interviews/:id`

**Perilaku:**

1. Verifikasi kepemilikan.
2. Jika koneksi Google aktif dan `google_event_id` ada → hapus event Google. Tidak ditemukan → anggap terpenuhi. Gagal lain → tahan penghapusan lokal, `502 GOOGLE_CALENDAR_ERROR`.
3. Jika koneksi tidak aktif → tidak memanggil Google API; event lama dibiarkan.
4. Hapus interview lokal.

**Response `204 No Content`**

Error: `404 NOT_FOUND`, `502 GOOGLE_CALENDAR_ERROR`.

### 5.8 POST `/interviews/:id/calendar-sync`

**Request Body:** tidak ada.

**Perilaku (idempotent):**

1. Verifikasi kepemilikan (`404`).
2. Jika koneksi belum terhubung/`revoked`/`error` → `409 GOOGLE_NOT_CONNECTED`.
3. Set status `pending`, lalu buat event jika belum ada `google_event_id` atau update event yang sudah ada.
4. Berhasil → `synced`, `last_calendar_sync_at = NOW()`, hapus error. Gagal → `failed`, `calendar_sync_error` terisi, response `502 GOOGLE_CALENDAR_ERROR` (data interview tetap ada).

**Response `200 OK`** — resource Interview.

Error: `404 NOT_FOUND`, `409 GOOGLE_NOT_CONNECTED`, `502 GOOGLE_CALENDAR_ERROR`.

---

## 6. Google Calendar Integration

### 6.1 Ringkasan Endpoint

| Method | Endpoint | Auth | Deskripsi |
|---|---|---|---|
| GET | `/integrations/google-calendar/status` | JWT | Status koneksi |
| GET | `/integrations/google-calendar/connect` | JWT | Memulai OAuth, mengembalikan `authorization_url` |
| GET | `/integrations/google-calendar/callback` | OAuth `state` single-use | Callback OAuth dari Google |
| DELETE | `/integrations/google-calendar/disconnect` | JWT | Putuskan koneksi & hapus kredensial lokal |

### 6.2 GET `/integrations/google-calendar/status`

**Terhubung (`connected`):**

```json
{
  "success": true,
  "message": "Request successful",
  "data": {
    "connection_status": "connected",
    "google_email": "user@gmail.com",
    "connected_at": "2026-12-03T08:00:00.000Z",
    "updated_at": "2026-12-03T08:00:00.000Z"
  }
}
```

**Belum terhubung:**

```json
{
  "success": true,
  "message": "Request successful",
  "data": {
    "connection_status": "not_connected",
    "google_email": null,
    "connected_at": null,
    "updated_at": null
  }
}
```

`refresh_token_encrypted`, `granted_scopes`, `google_subject` tidak pernah dikirim ke frontend. `connection_status` dapat juga bernilai `revoked`/`error`.

### 6.3 GET `/integrations/google-calendar/connect`

**Auth:** JWT

**Perilaku:**

1. Buat `state` acak kriptografis; simpan **hash SHA-256** di `oauth_states` (`user_id`, `expires_at = NOW() + 10 menit`, `used_at = NULL`, `created_at = NOW()`).
2. Bangun Google OAuth authorization URL (Authorization Code flow): scope `openid email https://www.googleapis.com/auth/calendar.events`, `access_type=offline`, `include_granted_scopes=true`, `prompt=consent` bila perlu refresh token baru, `redirect_uri = GOOGLE_REDIRECT_URI`, `state = <state mentah>`, PKCE jika didukung.
3. **Response `200 OK`:**

```json
{
  "success": true,
  "message": "Authorization URL generated",
  "data": {
    "authorization_url": "https://accounts.google.com/o/oauth2/v2/auth?..."
  }
}
```

Frontend melakukan navigasi top-level ke `authorization_url` (endpoint tidak melakukan redirect 302).

### 6.4 GET `/integrations/google-calendar/callback`

**Auth:** validasi `state` (publik, tanpa JWT). Query dari Google: `code`, `state`, `error` (opsional).

**Perilaku:**

1. Hash `state`, cari di `oauth_states`. Valid jika ada, `used_at IS NULL`, `expires_at > NOW()`. Tidak valid → `400 BAD_REQUEST`, tidak ada koneksi disimpan.
2. Jika `error` dari Google → redirect ke `${CLIENT_URL}/settings/calendar?status=denied` (state tetap ditandai `used_at`).
3. Tukar `code` dengan token server-to-server memakai `GOOGLE_CLIENT_SECRET`.
4. Ambil `sub` dan `email` Google; enkripsi refresh token dengan `GOOGLE_TOKEN_ENCRYPTION_KEY` (bukan JWT secret).
5. Dalam satu transaksi: set `used_at = NOW()` pada state, cek apakah `google_subject` sudah dipakai pengguna Applio lain.
   - Jika dipakai pengguna lain → rollback, `409 GOOGLE_ACCOUNT_ALREADY_CONNECTED` (atau redirect `?status=conflict`).
   - Jika pengguna sudah punya koneksi dengan `google_subject` berbeda → reset `google_event_id = NULL` dan `calendar_sync_status = not_connected` untuk seluruh interview milik pengguna, lalu update baris koneksi.
   - Jika belum ada → insert `google_calendar_connections` (`connection_status = connected`).
6. Redirect `302` ke `${CLIENT_URL}/settings/calendar?status=success` (atau `?status=error` bila penukaran gagal). Token Google tidak pernah dikirim ke frontend/dicatat di log.

Catatan: jika Google tidak mengembalikan refresh token (mis. consent sebelumnya tanpa `prompt=consent`), perlakukan sebagai error dan minta pengguna menghubungkan ulang.

### 6.5 DELETE `/integrations/google-calendar/disconnect`

**Auth:** JWT

**Perilaku:** Coba revoke refresh token ke Google (kegagalan revoke remote tidak menggagalkan disconnect), lalu hapus baris `google_calendar_connections` milik pengguna. Event Google yang sudah dibuat tidak dihapus otomatis; interview yang sudah ada tidak diubah. Setelah disconnect, interview dengan `google_event_id` lama tidak akan menghapus event remote saat dihapus (koneksi tidak aktif).

**Response `204 No Content`**

---

## 7. Dashboard

Semua endpoint memerlukan JWT dan dihitung dari data milik pengguna.

### 7.1 GET `/dashboard/summary`

```json
{
  "success": true,
  "message": "Request successful",
  "data": {
    "total_applications": 12,
    "active_applications": 7,
    "total_interviews": 4,
    "total_offers": 2,
    "total_rejections": 2
  }
}
```

- `total_applications`: seluruh lamaran pengguna.
- `active_applications`: status `Wishlist`, `Applied`, `Interview` (selain `Offered` dan `Rejected`).
- `total_interviews`: seluruh interview pada lamaran pengguna.
- `total_offers`: status `Offered`.
- `total_rejections`: status `Rejected`.

### 7.2 GET `/dashboard/status-distribution`

Selalu mengembalikan kelima status (termasuk count 0), urut `Wishlist`, `Applied`, `Interview`, `Offered`, `Rejected`.

```json
{
  "success": true,
  "message": "Request successful",
  "data": {
    "total": 12,
    "distribution": [
      { "status": "Wishlist", "count": 3, "percentage": 25.0 },
      { "status": "Applied", "count": 2, "percentage": 16.67 },
      { "status": "Interview", "count": 2, "percentage": 16.67 },
      { "status": "Offered", "count": 2, "percentage": 16.67 },
      { "status": "Rejected", "count": 3, "percentage": 25.0 }
    ]
  }
}
```

`percentage = count / total * 100` dibulatkan 2 desimal; jika `total = 0`, semua percentage `0`.

### 7.3 GET `/dashboard/upcoming-interviews`

Interview milik pengguna dengan `interview_date >= NOW()` (UTC), urut `interview_date ASC`.

| Param | Type | Default | Keterangan |
|---|---|---|---|
| `limit` | integer | `5` | 1–50 |

**Response `200 OK`:**

```json
{
  "success": true,
  "message": "Request successful",
  "data": [
    {
      "id": 1,
      "application_id": 1,
      "company_name": "Google",
      "job_position": "Frontend Developer Intern",
      "interview_date": "2026-12-05T02:00:00.000Z",
      "duration_minutes": 60,
      "timezone": "Asia/Jakarta",
      "interview_type": "Online",
      "location": null,
      "meeting_url": "https://meet.example.com/123",
      "calendar_sync_status": "synced"
    }
  ]
}
```

Tabel "Recent applications" memakai `GET /applications?sortBy=created_at&sortOrder=DESC&limit=5`.

---

## 8. Aturan Otorisasi & Error Lintas Endpoint

| Situasi | Status | `code` | Body `message` (contoh) |
|---|---|---|---|
| Header `Authorization` tidak ada/format salah | 401 | `UNAUTHORIZED` | Authentication required |
| Access token invalid/kedaluwarsa | 401 | `UNAUTHORIZED` | Invalid or expired token |
| Refresh token tidak ada/dicabut/kedaluwarsa | 401 | `UNAUTHORIZED` | Invalid or expired refresh token |
| Header CSRF/Origin tidak valid pada refresh/logout | 403 | `FORBIDDEN` | Invalid request origin |
| Resource tidak ada atau milik pengguna lain | 404 | `NOT_FOUND` | Resource not found |
| Validasi Zod gagal | 422 | `VALIDATION_ERROR` | Validation failed (+ `errors`) |
| Email sudah terdaftar | 409 | `DUPLICATE_EMAIL` | Email already registered |
| Sync manual saat Google belum terhubung/revoked/error | 409 | `GOOGLE_NOT_CONNECTED` | Google Calendar is not connected |
| `google_subject` sudah terhubung ke pengguna lain | 409 | `GOOGLE_ACCOUNT_ALREADY_CONNECTED` | Google account already connected |
| Operasi Google gagal dan aksi lokal ditahan | 502 | `GOOGLE_CALENDAR_ERROR` | Google Calendar request failed. Please try again. |
| Rate limit | 429 | `RATE_LIMITED` | Too many requests |
| Kesalahan tak terduga | 500 | `INTERNAL_ERROR` | Internal server error |

---

## 9. Ringkasan Semua Endpoint

| # | Method | Endpoint | Auth |
|---|---|---|---|
| 1 | POST | `/auth/register` | Public |
| 2 | POST | `/auth/login` | Public |
| 3 | POST | `/auth/refresh` | Refresh cookie + CSRF |
| 4 | POST | `/auth/logout` | Refresh cookie + CSRF (JWT opsional) |
| 5 | GET | `/auth/me` | JWT |
| 6 | PUT | `/users/me` | JWT |
| 7 | PATCH | `/users/me/password` | JWT |
| 8 | GET | `/applications` | JWT |
| 9 | GET | `/applications/:id` | JWT |
| 10 | POST | `/applications` | JWT |
| 11 | PUT | `/applications/:id` | JWT |
| 12 | DELETE | `/applications/:id` | JWT |
| 13 | PATCH | `/applications/:id/status` | JWT |
| 14 | GET | `/applications/:id/history` | JWT |
| 15 | GET | `/applications/:id/notes` | JWT |
| 16 | POST | `/applications/:id/notes` | JWT |
| 17 | GET | `/notes/:id` | JWT |
| 18 | PUT | `/notes/:id` | JWT |
| 19 | DELETE | `/notes/:id` | JWT |
| 20 | GET | `/interviews` | JWT |
| 21 | GET | `/interviews/:id` | JWT |
| 22 | POST | `/interviews` | JWT |
| 23 | PUT | `/interviews/:id` | JWT |
| 24 | DELETE | `/interviews/:id` | JWT |
| 25 | POST | `/interviews/:id/calendar-sync` | JWT |
| 26 | GET | `/integrations/google-calendar/status` | JWT |
| 27 | GET | `/integrations/google-calendar/connect` | JWT |
| 28 | GET | `/integrations/google-calendar/callback` | OAuth `state` |
| 29 | DELETE | `/integrations/google-calendar/disconnect` | JWT |
| 30 | GET | `/dashboard/summary` | JWT |
| 31 | GET | `/dashboard/status-distribution` | JWT |
| 32 | GET | `/dashboard/upcoming-interviews` | JWT |
| 33 | GET | `/api/docs` | Public (Swagger UI) |

# Applio — Database Design

**Database:** MySQL 8 (Railway MySQL)
**ORM:** Sequelize + driver `mysql2`
**Schema Management:** Sequelize migrations (jangan gunakan `sync({ alter: true })` di production)
**Source:** Diselaraskan dengan `docs/Applio_PRD.md` (v1.1)

---

## 1. Konvensi Database

- Engine: `InnoDB`, charset `utf8mb4`, collation `utf8mb4_unicode_ci`.
- Nama tabel dan kolom: `snake_case`, plural untuk tabel.
- Primary key: `BIGINT UNSIGNED AUTO_INCREMENT`.
- Timestamp disimpan dalam **UTC** (koneksi Sequelize `timezone: '+00:00'`).
- Foreign key selalu memiliki constraint referential integrity; kolom FK di-index.
- Nominal uang memakai `DECIMAL(12,2)`, bukan `FLOAT`/`DOUBLE`.
- MVP memakai **hard delete** dengan `ON DELETE CASCADE`.
- Tabel MVP (Better Auth + domain):
  1. `users`
  2. `accounts`
  3. `sessions`
  4. `verifications`
  5. `applications`
  6. `application_status_history`
  7. `interviews`
  8. `notes`
  9. `google_calendar_connections`
  10. `oauth_states`

---

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ APPLICATIONS : owns
    USERS ||--o{ ACCOUNTS : has
    USERS ||--o{ SESSIONS : has
    USERS ||--o| GOOGLE_CALENDAR_CONNECTIONS : connects
    USERS ||--o{ OAUTH_STATES : starts
    APPLICATIONS ||--o{ APPLICATION_STATUS_HISTORY : tracks
    APPLICATIONS ||--o{ INTERVIEWS : schedules
    APPLICATIONS ||--o{ NOTES : contains

    USERS {
        bigint id PK
        varchar name
        varchar email UK
        boolean email_verified
        text image
        datetime created_at
        datetime updated_at
    }

    ACCOUNTS {
        bigint id PK
        bigint user_id FK
        varchar provider_id
        varchar account_id
        text password
    }

    SESSIONS {
        bigint id PK
        bigint user_id FK
        varchar token UK
        datetime expires_at
    }

    VERIFICATIONS {
        bigint id PK
        varchar identifier
        text value
        datetime expires_at
    }

    APPLICATIONS {
        bigint id PK
        bigint user_id FK
        varchar company_name
        varchar job_position
        enum job_type
        varchar location
        decimal salary_min
        decimal salary_max
        date application_date
        varchar job_url
        text description
        enum status
        datetime created_at
        datetime updated_at
    }

    APPLICATION_STATUS_HISTORY {
        bigint id PK
        bigint application_id FK
        enum old_status
        enum new_status
        datetime changed_at
    }

    INTERVIEWS {
        bigint id PK
        bigint application_id FK
        datetime interview_date
        smallint duration_minutes
        enum interview_type
        varchar location
        varchar meeting_url
        varchar timezone
        text notes
        varchar google_event_id UK
        enum calendar_sync_status
        datetime last_calendar_sync_at
        text calendar_sync_error
        datetime created_at
        datetime updated_at
    }

    GOOGLE_CALENDAR_CONNECTIONS {
        bigint id PK
        bigint user_id FK,UK
        varchar google_subject UK
        varchar google_email
        text refresh_token_encrypted
        text granted_scopes
        enum connection_status
        datetime connected_at
        datetime created_at
        datetime updated_at
    }

    OAUTH_STATES {
        bigint id PK
        bigint user_id FK
        varchar state_hash UK
        datetime expires_at
        datetime used_at
        datetime created_at
    }

    NOTES {
        bigint id PK
        bigint application_id FK
        text content
        datetime created_at
        datetime updated_at
    }
```

### Ringkasan Kardinalitas

| Relasi | Kardinalitas | Foreign Key | On Delete |
|---|---|---|---|
| `users` → `applications` | 1 : N | `applications.user_id` | CASCADE |
| `users` → `accounts` | 1 : N | `accounts.user_id` | CASCADE |
| `users` → `sessions` | 1 : N | `sessions.user_id` | CASCADE |
| `users` → `google_calendar_connections` | 1 : 0..1 | `google_calendar_connections.user_id` (UNIQUE) | CASCADE |
| `users` → `oauth_states` | 1 : N | `oauth_states.user_id` | CASCADE |
| `applications` → `application_status_history` | 1 : N | `application_status_history.application_id` | CASCADE |
| `applications` → `interviews` | 1 : N | `interviews.application_id` | CASCADE |
| `applications` → `notes` | 1 : N | `notes.application_id` | CASCADE |

---

## 3. Enum dan Nilai Domain

| Domain | Nilai | Kolom |
|---|---|---|
| Pekerjaan | `Full-time`, `Part-time`, `Internship`, `Contract`, `Freelance` | `applications.job_type` |
| Status lamaran | `Wishlist`, `Applied`, `Interview`, `Offered`, `Rejected` | `applications.status`, `application_status_history.old_status`, `application_status_history.new_status` |
| Tipe interview | `Online`, `On-site` | `interviews.interview_type` |
| Status sinkronisasi | `not_connected`, `pending`, `synced`, `failed` | `interviews.calendar_sync_status` |
| Status koneksi Google | `connected`, `revoked`, `error` | `google_calendar_connections.connection_status` |

> MVP hanya memakai lima status lamaran. Status visual `Screening`, `Technical Test / Assessment`, dan `Withdrawn` tidak digunakan.

---

## 4. Spesifikasi Tabel

### 4.1 `users`

| Column | Type | Null | Default | Constraint / Keterangan |
|---|---|---|---|---|
| `id` | BIGINT UNSIGNED | NO | AUTO_INCREMENT | PRIMARY KEY (serial, dipakai Better Auth) |
| `name` | VARCHAR(100) | NO | – | Nama pengguna |
| `email` | VARCHAR(150) | NO | – | UNIQUE; disimpan lowercase |
| `email_verified` | BOOLEAN | NO | false | Ditandai true setelah verifikasi; user lama di-set true oleh migrasi Better Auth |
| `image` | TEXT | YES | NULL | URL avatar dari provider OAuth |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | UTC |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP | UTC, ON UPDATE CURRENT_TIMESTAMP |

**Indexes:** `PRIMARY (id)`, `UNIQUE uk_users_email (email)`.

Catatan: kolom `users.password` lama sudah dihapus setelah hash bcrypt dipindahkan ke `accounts` (provider `credential`).

### 4.2 `accounts`

| Column | Type | Null | Default | Constraint / Keterangan |
|---|---|---|---|---|
| `id` | BIGINT UNSIGNED | NO | AUTO_INCREMENT | PRIMARY KEY |
| `user_id` | BIGINT UNSIGNED | NO | – | FK → `users.id` ON DELETE CASCADE ON UPDATE CASCADE |
| `provider_id` | VARCHAR(255) | NO | – | `credential` atau `google` |
| `account_id` | VARCHAR(255) | NO | – | Untuk `credential` = user id; untuk `google` = Google `sub` |
| `password` | TEXT | YES | NULL | Hash bcrypt untuk provider `credential`; NULL untuk akun Google |
| `access_token` | TEXT | YES | NULL | Dikosongkan setelah login Google (tidak disimpan permanen) |
| `refresh_token` | TEXT | YES | NULL | Disalin terenkripsi ke `google_calendar_connections`, lalu dikosongkan |
| `id_token` | TEXT | YES | NULL | Dikosongkan setelah login |
| `access_token_expires_at` | DATETIME | YES | NULL | UTC |
| `refresh_token_expires_at` | DATETIME | YES | NULL | UTC |
| `scope` | TEXT | YES | NULL | Scope OAuth yang diberikan |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | UTC |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP | UTC |

**Indexes:** `PRIMARY (id)`, `INDEX idx_accounts_user_id (user_id)`, `UNIQUE uk_accounts_provider_account (provider_id, account_id)`.

### 4.2b `sessions` dan `verifications`

`sessions` menyimpan sesi Better Auth: `id`, `user_id` (FK `users.id` CASCADE), `token` (VARCHAR(255) UNIQUE), `expires_at`, `ip_address`, `user_agent`, `created_at`, `updated_at`. Index: `UNIQUE uk_sessions_token (token)`, `INDEX idx_sessions_user_id (user_id)`. Cookie sesi hanya menyimpan token bertanda tangan; logout/ganti password menghapus baris sesi.

`verifications` dipakai Better Auth untuk token verifikasi sementara: `id`, `identifier`, `value`, `expires_at`, `created_at`, `updated_at`; index `idx_verifications_identifier (identifier)`.

### 4.3 `applications`

| Column | Type | Null | Default | Constraint / Keterangan |
|---|---|---|---|---|
| `id` | BIGINT UNSIGNED | NO | AUTO_INCREMENT | PRIMARY KEY |
| `user_id` | BIGINT UNSIGNED | NO | – | FK → `users.id` ON DELETE CASCADE ON UPDATE CASCADE |
| `company_name` | VARCHAR(150) | NO | – | Wajib |
| `job_position` | VARCHAR(150) | NO | – | Wajib |
| `job_type` | ENUM('Full-time','Part-time','Internship','Contract','Freelance') | NO | – | Wajib |
| `location` | VARCHAR(150) | YES | NULL | Opsional |
| `salary_min` | DECIMAL(12,2) | YES | NULL | Opsional, ≥ 0 |
| `salary_max` | DECIMAL(12,2) | YES | NULL | Opsional, ≥ 0 |
| `application_date` | DATE | NO | – | Wajib |
| `job_url` | VARCHAR(2048) | YES | NULL | Opsional |
| `description` | TEXT | YES | NULL | Opsional |
| `status` | ENUM('Wishlist','Applied','Interview','Offered','Rejected') | NO | `'Wishlist'` | Wajib |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | UTC |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP | UTC, ON UPDATE CURRENT_TIMESTAMP |

**Indexes:**

- `PRIMARY (id)`
- `INDEX idx_applications_user_id (user_id)`
- `INDEX idx_applications_status (status)`
- `INDEX idx_applications_application_date (application_date)`
- `INDEX idx_applications_job_type (job_type)`
- Disarankan composite `INDEX idx_applications_user_status_date (user_id, status, application_date)`

**Check constraint (opsional, MySQL 8):** `CHECK (salary_min IS NULL OR salary_max IS NULL OR salary_min <= salary_max)` — validasi utama tetap di backend (Zod).

### 4.4 `application_status_history`

| Column | Type | Null | Default | Constraint / Keterangan |
|---|---|---|---|---|
| `id` | BIGINT UNSIGNED | NO | AUTO_INCREMENT | PRIMARY KEY |
| `application_id` | BIGINT UNSIGNED | NO | – | FK → `applications.id` ON DELETE CASCADE ON UPDATE CASCADE |
| `old_status` | ENUM('Wishlist','Applied','Interview','Offered','Rejected') | YES | NULL | NULL untuk entri awal |
| `new_status` | ENUM('Wishlist','Applied','Interview','Offered','Rejected') | NO | – | Status baru |
| `changed_at` | DATETIME | NO | CURRENT_TIMESTAMP | UTC |

**Indexes:** `PRIMARY (id)`, `INDEX idx_status_history_application_id (application_id)`.

**Aturan:**

- Entri awal dibuat saat lamaran dibuat: `old_status = NULL`, `new_status = 'Wishlist'`.
- Perubahan status membuat entri baru dalam transaksi yang sama dengan update `applications.status`.
- Perubahan ke status yang sama tidak membuat entri baru.
- Tabel append-only, tanpa `updated_at`, tidak dapat diubah lewat API.

### 4.5 `interviews`

| Column | Type | Null | Default | Constraint / Keterangan |
|---|---|---|---|---|
| `id` | BIGINT UNSIGNED | NO | AUTO_INCREMENT | PRIMARY KEY |
| `application_id` | BIGINT UNSIGNED | NO | – | FK → `applications.id` ON DELETE CASCADE ON UPDATE CASCADE; immutable via API |
| `interview_date` | DATETIME | NO | – | UTC (dikonversi dari ISO ber-offset) |
| `duration_minutes` | SMALLINT UNSIGNED | NO | `60` | Rentang valid 15–1440 (validasi aplikasi) |
| `interview_type` | ENUM('Online','On-site') | NO | – | Wajib |
| `location` | VARCHAR(255) | YES | NULL | Opsional |
| `meeting_url` | VARCHAR(2048) | YES | NULL | Opsional |
| `timezone` | VARCHAR(64) | NO | `'UTC'` | IANA timezone |
| `notes` | TEXT | YES | NULL | Catatan interview |
| `google_event_id` | VARCHAR(255) | YES | NULL | UNIQUE (nullable); ID event di primary calendar Google |
| `calendar_sync_status` | ENUM('not_connected','pending','synced','failed') | NO | `'not_connected'` | Status sinkronisasi |
| `last_calendar_sync_at` | DATETIME | YES | NULL | UTC |
| `calendar_sync_error` | TEXT | YES | NULL | Pesan error ringkas; tanpa token/rahasia |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | UTC |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP | UTC, ON UPDATE CURRENT_TIMESTAMP |

**Indexes:**

- `PRIMARY (id)`
- `INDEX idx_interviews_application_id (application_id)`
- `INDEX idx_interviews_interview_date (interview_date)`
- `UNIQUE uk_interviews_google_event_id (google_event_id)` (banyak NULL diizinkan MySQL)
- `INDEX idx_interviews_calendar_sync_status (calendar_sync_status)`

**Aturan:**

- `interview_date` disimpan UTC; input harus ISO dengan offset dan offset harus cocok dengan `timezone` IANA.
- Satu interview hanya punya satu event Google aktif (`UNIQUE google_event_id`); update memakai ID tersimpan, tidak membuat duplikat saat retry.
- Status `pending` di-set sebelum memanggil Google API; sukses → `synced`, gagal → `failed` + `calendar_sync_error`; baris interview tetap ada.
- Jika koneksi Google belum terhubung/`revoked`/`error`, interview disimpan dengan `not_connected` dan Google API tidak dipanggil.
- Reminder popup 1.440 menit disimpan di event Google, bukan kolom database.

### 4.6 `notes`

| Column | Type | Null | Default | Constraint / Keterangan |
|---|---|---|---|---|
| `id` | BIGINT UNSIGNED | NO | AUTO_INCREMENT | PRIMARY KEY |
| `application_id` | BIGINT UNSIGNED | NO | – | FK → `applications.id` ON DELETE CASCADE ON UPDATE CASCADE |
| `content` | TEXT | NO | – | Wajib, non-empty setelah trim |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | UTC |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP | UTC, ON UPDATE CURRENT_TIMESTAMP |

**Indexes:** `PRIMARY (id)`, `INDEX idx_notes_application_id (application_id)`.

### 4.7 `google_calendar_connections`

| Column | Type | Null | Default | Constraint / Keterangan |
|---|---|---|---|---|
| `id` | BIGINT UNSIGNED | NO | AUTO_INCREMENT | PRIMARY KEY |
| `user_id` | BIGINT UNSIGNED | NO | – | FK → `users.id` ON DELETE CASCADE ON UPDATE CASCADE; UNIQUE |
| `google_subject` | VARCHAR(255) | NO | – | Google `sub`; UNIQUE (satu akun Google hanya untuk satu pengguna Applio) |
| `google_email` | VARCHAR(255) | NO | – | Email akun Google |
| `refresh_token_encrypted` | TEXT | NO | – | Refresh token Google terenkripsi (AES-GCM dengan `GOOGLE_TOKEN_ENCRYPTION_KEY`) |
| `granted_scopes` | TEXT | NO | – | Scope yang disetujui |
| `connection_status` | ENUM('connected','revoked','error') | NO | `'connected'` | Status koneksi |
| `connected_at` | DATETIME | NO | CURRENT_TIMESTAMP | UTC |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | UTC |
| `updated_at` | DATETIME | NO | CURRENT_TIMESTAMP | UTC, ON UPDATE CURRENT_TIMESTAMP |

**Indexes:** `PRIMARY (id)`, `UNIQUE uk_google_connections_user_id (user_id)`, `UNIQUE uk_google_connections_google_subject (google_subject)`.

**Aturan keamanan & lifecycle:**

- Satu pengguna maksimal satu koneksi Google; satu `google_subject` maksimal satu pengguna Applio.
- Enkripsi `refresh_token_encrypted` memakai `GOOGLE_TOKEN_ENCRYPTION_KEY` (bukan JWT secret). Access token Google tidak disimpan permanen.
- Reconnect dengan akun Google berbeda: reset `google_event_id = NULL`, `calendar_sync_status = 'not_connected'`, `last_calendar_sync_at = NULL`, `calendar_sync_error = NULL` untuk seluruh interview milik pengguna dalam transaksi yang sama dengan update koneksi; event di akun lama dibiarkan.
- Disconnect menghapus baris ini (kredensial lokal); event Google yang sudah dibuat tidak dihapus otomatis.
- Jika Google mengembalikan `invalid_grant`/koneksi dicabut, ubah `connection_status = 'revoked'`.

### 4.8 `oauth_states`

| Column | Type | Null | Default | Constraint / Keterangan |
|---|---|---|---|---|
| `id` | BIGINT UNSIGNED | NO | AUTO_INCREMENT | PRIMARY KEY |
| `user_id` | BIGINT UNSIGNED | NO | – | FK → `users.id` ON DELETE CASCADE ON UPDATE CASCADE |
| `state_hash` | VARCHAR(255) | NO | – | Hash SHA-256 dari nilai `state` mentah |
| `expires_at` | DATETIME | NO | – | UTC; default `NOW() + 10 menit` |
| `used_at` | DATETIME | YES | NULL | Diisi saat callback berhasil; single-use |
| `created_at` | DATETIME | NO | CURRENT_TIMESTAMP | UTC |

**Indexes:** `PRIMARY (id)`, `UNIQUE uk_oauth_states_state_hash (state_hash)`, `INDEX idx_oauth_states_user_id (user_id)`, `INDEX idx_oauth_states_expires_at (expires_at)`.

**Aturan:** state valid jika hash ditemukan, `used_at IS NULL`, dan `expires_at > NOW()`. Saat callback berhasil, `used_at = NOW()` di-set dalam transaksi yang sama dengan pembuatan/update koneksi Google. State mentah hanya dikirim ke Google, tidak disimpan di DB. Baris kedaluwarsa boleh dibersihkan berkala (opsional).

---

## 5. Deletion Policy

MVP menggunakan **hard delete** dengan `ON DELETE CASCADE`.

| Aksi | Efek database | Efek eksternal |
|---|---|---|
| Hapus `users` | Menghapus `accounts`, `sessions`, `applications` (beserta history, interviews, notes), `google_calendar_connections`, `oauth_states` | Tidak ada endpoint hapus user di MVP |
| Hapus `applications` | Cascade ke `application_status_history`, `interviews`, `notes` | Jika koneksi Google aktif, backend menghapus event Google seluruh interview turunan lebih dulu; gagal (selain not found) → tahan penghapusan (`502`). Jika koneksi tidak aktif, Google API tidak dipanggil dan event lama dibiarkan |
| Hapus `interviews` | Baris interview terhapus | Sama seperti di atas: event Google dihapus dulu jika koneksi aktif; gagal non-404 → tahan penghapusan (`502`) |
| Hapus `notes` | Baris note terhapus | – |
| Disconnect Google | Baris `google_calendar_connections` dihapus | Event Google yang sudah ada dibiarkan; tidak ada update status interview |

Konsekuensi: riwayat status, interview, dan catatan tidak dapat dipulihkan setelah lamaran dihapus. Soft delete dapat dipertimbangkan pada versi berikutnya.

---

## 6. Transaksi dan Integritas Data

| Operasi | Isi Transaksi / Urutan |
|---|---|
| Register email | Better Auth insert `users` + `accounts` (provider `credential`, hash bcrypt). Email duplikat ditolak. |
| Login email | Better Auth verifikasi bcrypt dan insert `sessions`. |
| Login Google | Better Auth insert/link `users` + `accounts` (provider `google`); hook menghubungkan Calendar (upsert `google_calendar_connections`) lalu mengosongkan token provider di `accounts`. |
| Logout | Hapus baris `sessions` untuk session yang aktif; hapus cookie. |
| Ganti/atur password | Update `accounts.password` (provider `credential`) dan set password via Better Auth; sesi lain dicabut. |
| Update profile | Update `name`/`email`; email duplikat ditolak `409`. |
| Create application | Insert `applications` (`status = Wishlist`) + insert `application_status_history` (`old_status = NULL`, `new_status = Wishlist`) dalam satu transaksi. |
| Update status | Update `applications.status` + insert `application_status_history` dalam satu transaksi; rollback jika salah satu gagal. Status sama → tidak ada insert history. |
| OAuth callback | Validasi & set `used_at` state + cek keunikan `google_subject` + upsert koneksi + (jika ganti akun) reset field sinkronisasi interview dalam satu transaksi. |
| Delete interview / application | Panggil Google Calendar API lebih dulu (remote) hanya jika koneksi `connected`; jika gagal non-404, jangan hapus lokal (`502`). |
| Create/Update interview | Simpan lokal lebih dulu, lalu sinkronisasi Google (`pending` → `synced`/`failed`); kegagalan Google tidak me-rollback data lokal. |
| Disconnect Google | Revoke token remote (best effort), lalu hapus baris koneksi. |

**Constraint & validasi tingkat aplikasi:**

- `users.email` unik (BR-01).
- Semua query resource memfilter `user_id` pemilik (atau join ke `applications.user_id`) — BR-02, BR-03, BR-07, BR-08, BR-13.
- `salary_min <= salary_max` — BR-09.
- `interview_date` valid dan offset cocok dengan `timezone` — BR-10, BR-32.
- `duration_minutes` 15–1440.
- `google_event_id` unik — BR-19.
- `google_calendar_connections.google_subject` unik — BR-30.
- `oauth_states` single-use dengan TTL 10 menit — BR-31.

---

## 7. Urutan Migrasi (Sequelize)

Karena foreign key, tabel dibuat dari induk ke anak:

1. `create-users`
2. `create-refresh-tokens` (dihapus lagi oleh migration drop-legacy-auth)
3. `create-applications` (FK `users.id`)
4. `create-application-status-history` (FK `applications.id`)
5. `create-interviews` (FK `applications.id`)
6. `create-notes` (FK `applications.id`)
7. `create-google-calendar-connections` (FK `users.id`, UNIQUE `google_subject`)
8. `create-oauth-states` (FK `users.id`)

Migrasi Better Auth (`add-better-auth-tables`, lalu `drop-legacy-auth`) menambah `accounts`, `sessions`, `verifications`, memindahkan password ke `accounts`, lalu menghapus `refresh_tokens` dan `users.password`.

Rollback dalam urutan terbalik. Setiap migration memiliki `up` dan `down` eksplisit (indexes, constraints, foreign key). Seeders hanya untuk data development/testing, bukan production.

---

## 8. Sequelize Associations

```javascript
// users
User.hasMany(Application, { foreignKey: "user_id" });
Application.belongsTo(User, { foreignKey: "user_id" });

User.hasMany(Account, { foreignKey: "user_id" });
Account.belongsTo(User, { foreignKey: "user_id" });

User.hasMany(Session, { foreignKey: "user_id" });
Session.belongsTo(User, { foreignKey: "user_id" });

User.hasOne(GoogleCalendarConnection, { foreignKey: "user_id" });
GoogleCalendarConnection.belongsTo(User, { foreignKey: "user_id" });

User.hasMany(OAuthState, { foreignKey: "user_id" });
OAuthState.belongsTo(User, { foreignKey: "user_id" });

// applications
Application.hasMany(Interview, { foreignKey: "application_id" });
Interview.belongsTo(Application, { foreignKey: "application_id" });

Application.hasMany(Note, { foreignKey: "application_id" });
Note.belongsTo(Application, { foreignKey: "application_id" });

Application.hasMany(ApplicationStatusHistory, { foreignKey: "application_id" });
ApplicationStatusHistory.belongsTo(Application, { foreignKey: "application_id" });
```

**Catatan implementasi:**

- Definisikan `onDelete: "CASCADE"`, `onUpdate: "CASCADE"` pada asosiasi/migration.
- Gunakan `underscored: true` (atau nama kolom snake_case eksplisit) dan `timestamps: true` dengan `createdAt: "created_at"`, `updatedAt: "updated_at"`; `application_status_history` dan `oauth_states` tidak memiliki `updated_at`.
- Gunakan Sequelize migrations; hindari `sync({ alter: true })` di production.

---

## 9. Query Pattern Penting

- **List applications:** `WHERE user_id = ?` + optional `LIKE` case-insensitive pada `company_name`/`job_position` + filter `status`/`job_type` + `ORDER BY <whitelisted column> <ASC|DESC>` + `LIMIT/OFFSET`. Default `created_at DESC`.
- **Active applications:** `status NOT IN ('Offered','Rejected')` (yaitu `Wishlist`, `Applied`, `Interview`).
- **Status distribution:** `SELECT status, COUNT(*) FROM applications WHERE user_id = ? GROUP BY status`, lalu lengkapi kelima status dengan count 0 di service layer.
- **Upcoming interviews:** join `interviews` → `applications` dengan `applications.user_id = ?` dan `interviews.interview_date >= UTC_TIMESTAMP()`, `ORDER BY interview_date ASC`, default limit 5 max 50.
- **List interviews:** filter `applications.user_id = ?` dan opsional `application_id`; whitelist sort `interview_date`, `created_at`, `updated_at`; default `interview_date ASC`.
- **Ownership check interview/note:** join ke `applications` dan pastikan `applications.user_id = ?`; jika tidak ada baris → `404`.
- **OAuth state cleanup (opsional):** hapus baris `oauth_states` dengan `expires_at < NOW()` secara berkala atau saat connect baru.

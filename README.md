# Applio

**Organize Applications. Accelerate Your Career.**

Applio is a personal job application management platform for tracking and managing your job search in one place.

## Features

- **Authentication** — Email/password and Google sign-in via Better Auth
- **Dashboard** — Application statistics, status distribution, upcoming interviews, and recent applications
- **Applications** — CRUD with search, status/job-type filters, sorting, and pagination
- **Status Tracking** — Wishlist, Applied, Interview, Offered, and Rejected with full status history
- **Interviews** — Schedule and manage interviews with timezone support
- **Notes** — Keep notes for each application
- **Analytics** — Insights into your job search progress
- **Google Calendar** — One-way sync of interviews to your Google Calendar
- **Profile** — Update your name/email and change your password

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express |
| Database | MySQL, Sequelize, mysql2 |
| Authentication | Better Auth (email/password + Google OAuth) |
| Validation | Zod |
| Testing | Vitest, Supertest, Testing Library |

## Project Structure

```text
applio/
├── docs/       # PRD, design system, API spec, database design
├── backend/    # Express REST API
└── frontend/   # React + Vite app
```

## Documentation

- [Product Requirements Document](./docs/Applio_PRD.md)
- [Design System](./docs/Design.md)
- [API Specification](./docs/api_spec.md)
- [Database Design](./docs/database.md)

## Prerequisites

- Node.js >= 20
- MySQL (e.g. XAMPP) running locally
- A Google Cloud OAuth client (required for Google login and Calendar sync)

## Getting Started

### Backend

```bash
cd backend
cp .env.example .env
npm install
npm run db:migrate
npm run dev
```

The API runs at `http://localhost:5000`. Check its health:

```http
GET http://localhost:5000/api/v1/health
```

Configure the environment variables in `backend/.env`:

| Variable | Description |
|---|---|
| `PORT` | API port (default `5000`) |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | MySQL connection |
| `DB_NAME_TEST` | Separate database for tests (default `applio_test`) |
| `CLIENT_URL` | Frontend origin for CORS (default `http://localhost:5173`) |
| `BETTER_AUTH_SECRET` | Secret used to sign sessions |
| `BETTER_AUTH_URL` | Public base URL of the backend (default `http://localhost:5000`) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth credentials |
| `GOOGLE_REDIRECT_URI` | Google Calendar OAuth callback |
| `GOOGLE_TOKEN_ENCRYPTION_KEY` | Dedicated secret used to encrypt stored Google tokens |

Register these redirect URIs in Google Cloud Console:

```text
http://localhost:5000/api/v1/auth/callback/google
http://localhost:5000/api/v1/integrations/google-calendar/callback
```

### Frontend

Prerequisite: the backend is running at `http://localhost:5000`.

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`. Open it via `http://localhost:5173` (not `127.0.0.1`) so session cookies and CORS match the backend configuration.

Set `VITE_API_URL` in `frontend/.env` to the backend API base URL (default `http://localhost:5000/api/v1`).

## Testing

Backend tests require MySQL and a separate `applio_test` database:

```bash
cd backend
npm test
```

Frontend tests use Vitest and Testing Library (`jsdom`):

```bash
cd frontend
npm test
```

Other useful frontend commands:

```bash
npm run lint
npm run build
```

## Deployment

The project is set up for continuous deployment from GitHub:

- **Frontend** — Cloudflare Pages (build with `npm run build`)
- **Backend** — Railway (Node.js + Express, run Sequelize migrations on release)
- **Database** — Railway MySQL

Configure production environment variables on both platforms, use HTTPS for all URLs and OAuth callbacks, and keep database credentials, `BETTER_AUTH_SECRET`, and `GOOGLE_TOKEN_ENCRYPTION_KEY` only in the backend environment.

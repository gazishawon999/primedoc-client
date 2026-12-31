# PrimeDoc Client

PrimeDoc is a healthcare specialist booking platform. This is the Next.js
frontend for PrimeDoc; the backend API lives in the sibling `primedoc-server`
repository. Patients can discover verified doctors, book appointments, and pay
online; operators manage their doctor profile, availability slots, and
consultations; admins verify doctors, manage departments/users, and audit
appointments and transactions.

## Key features

- Public doctor catalog with department, specialization, location, and fee
  filters plus pagination and sorting.
- Patient booking flow with SSLCommerz sandbox payment and payment status.
- Patient dashboard with upcoming appointments, visit history, and payment
  history.
- Operator dashboard: doctor profile, verification status, availability slots,
  appointment queue, attendance, consultation notes, prescriptions, and
  analytics.
- Private doctor license/certificate upload (PDF/JPEG/PNG, max 5 MB) with
  authenticated view/download.
- Admin dashboard: doctor verification and suspension, department CRUD,
  user management, transaction audit, global appointment audit, and platform
  stats.
- AI health assistant with emergency safety handling.
- Authentication via Better Auth (email/password and Google OAuth) with
  role-based access (patient, operator, admin).

## Technology stack

- Next.js 16 (App Router), React 19, Tailwind CSS, shadcn/ui
- TanStack Query, React Hook Form, Zod
- Axios for authenticated Express API calls
- Recharts, Sonner, Motion, Lucide React

## Authentication and roles

Authentication is handled by the Express backend (Better Auth). The client
attaches a short-lived Bearer JWT to API requests. Roles (`patient`,
`operator`, `admin`) are enforced server-side; the UI adapts navigation and
pages per role via `DashboardGuard`.

## Prerequisites

- Node.js 20+ (LTS recommended)
- npm
- A running PrimeDoc server (see `primedoc-server`)

## Setup

```bash
# From primedoc-client/
cp .env.example .env.local   # then fill in values
npm install
npm run dev                  # http://localhost:3000
```

The backend must be running (default `http://localhost:5000`) with MongoDB
configured. See the server README for backend setup and seeding.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |

## Production build

```bash
npm run build
npm run start
```

## Architecture

- Next.js App Router pages live under `src/app/`.
- Shared UI components are in `src/components/`.
- Data fetching uses TanStack Query hooks in `src/hooks/`.
- The Axios instance in `src/lib/api.js` targets the backend origin from
  `NEXT_PUBLIC_API_URL` and normalizes it to `/api`.
- Better Auth client in `src/lib/auth-client.js` uses the same origin.

## Environment variables

See `.env.example`. Only `NEXT_PUBLIC_*` variables may be used in the client.
Server-only secrets (database URLs, JWT secrets, API keys, store passwords)
must never be placed in this repository or exposed to the browser.

## Backend repository

The backend is the sibling `primedoc-server` directory in this monorepo.
TODO: add published backend repository URL when available.

## Live deployment URL

TODO: add live deployment URL when deployment is completed.

## Test credentials

TODO: add safe test credentials for Admin, Operator, and Patient roles when a
shared test environment is available. Never commit real credentials.

## Notes

- Secrets and server-only variables must never be placed in the client
  repository.
- `.env.local` is gitignored and must not be committed.

# PrimeDoc Client

[![Next.js](https://img.shields.io/badge/Next.js-16.5.3-black?style=flat-square&logo=nextdotjs)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19.3.1-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.3.3-06B6D4?style=flat-square&logo=tailwindcss)](https://tailwindcss.com)
[![TypeScript](https://img.shields.io/badge/JavaScript-ESM-yellow?style=flat-square)](https://developer.mozilla.org)

PrimeDoc is a healthcare specialist booking platform. This is the Next.js
frontend for PrimeDoc; the backend API lives in the sibling `primedoc-server`
repository. Patients can discover verified doctors, compare consultation fees,
and book in-person or online appointments; operators manage their doctor
profile, availability slots, and consultations; admins verify doctors, manage
departments and users, and audit appointments and transactions.

> Live website: https://primedoc-client.vercel.app &nbsp;|&nbsp;
> Client repository: https://github.com/gazishawon999/primedoc-client &nbsp;|&nbsp;
> Server repository: https://github.com/gazishawon999/primedoc-server &nbsp;|&nbsp;
> API health check: https://primedoc-server.onrender.com/api/health

## Overview

PrimeDoc Client is the user-facing Next.js 16 (App Router) application for the
PrimeDoc healthcare booking platform. It consumes the Express/Node.js backend
API (`primedoc-server`) over HTTPS and handles authentication through Better
Auth, with short-lived bearer JWTs attached to protected API calls.

The application is split by role:

- **Patient** — discover and filter doctors, book appointment slots, pay via
  SSLCommerz, view appointment and payment history, manage profile and avatar,
  submit ratings, and use the AI health assistant.
- **Operator / Doctor** — create and maintain a doctor profile, publish
  availability slots, manage the patient appointment queue, record attendance,
  write consultation notes and prescriptions, and view analytics.
- **Administrator** — verify/suspend/reactivate doctor profiles, manage
  departments and users, audit appointments and payments, and view platform
  statistics.

## Features

### Public experience and doctor catalog
- Public doctor catalog with department, specialization, location, and fee
  filters plus sorting and server-side pagination.
- Public doctor detail page showing qualifications, fee, location, availability,
  and bookable slots.
- Public department list with verified-doctor counts.
- Homepage with featured doctors, departments, and a search form that links to
  the catalog.
- About and contact pages, including a support ticket form.

### Authentication and authorization
- Authentication via Better Auth (email/password and Google OAuth when
  configured) on the backend.
- Short-lived bearer JWT (15 minutes) attached to protected API requests;
  refreshed ahead of expiry or on a 401.
- Session cookie handled first-party through a Next.js rewrite
  (`/api/auth/*` → backend origin) so Better Auth cookies are issued on the
  application domain.
- Roles: `patient`, `operator`, `admin`. Role-based access enforced server-side;
  the UI adapts navigation and pages per role via `DashboardGuard`.

### Patient dashboard and profile
- Patient dashboard with upcoming appointments, visit history, and payment
  history.
- Profile page to update name, phone, bio, and upload an avatar (raw image
  bytes to an authenticated endpoint; stored via ImgBB server-side).
- Cancel own pending, unpaid appointments before the slot starts.
- View issued prescriptions and download receipts.

### Doctor appointment booking
- Book an available slot of a verified doctor; atomic slot reservation and
  appointment creation (no double-booking).
- Payment initiation via SSLCommerz sandbox; returns `gatewayUrl` and `tranId`.
- Payment status polling and result pages (success / failed / cancelled).
- Submit and view ratings for completed, paid appointments.

### SSLCommerz payment
- SSLCommerz sandbox payment initiation for appointments (amount from the
  stored appointment fee snapshot).
- Browser return pages for success, failure, and cancellation (never confirm
  payment; confirmation is server-side via IPN in the backend).

### Operator / doctor dashboard
- Operator dashboard showing profile, verification status, slots, queue, and
  analytics.
- Create and maintain a doctor profile (starts as `pending`, requires admin
  approval before appearing publicly).
- Publish, update, and delete availability slots (verified profile required).
- Upload private license/certificate documents (PDF/JPEG/PNG, max 5 MB).
- Manage appointment queue: transition status (`confirmed → in-progress →
  completed`), mark attendance, write consultation notes, issue prescriptions.

### Admin dashboard
- Verify, reject, suspend, or reactivate doctor profiles.
- Department CRUD (create, update, delete).
- User management: list users, change roles, suspend or reactivate accounts.
- Read-only transaction audit of payments and global appointment audit.
- Platform statistics (users by role, doctors by verification status,
  appointments, revenue).

### AI health assistant
- Symptom triage assistant backed by Gemini; stateless, no chat history
  persisted.
- Patient and guest access with rate limits; medical disclaimer appended
  server-side.

### Ratings and reviews
- Patients can submit a rating for completed, paid appointments and retrieve
  their existing rating.

### Contact / support
- Support ticket form (name, email, subject, message) submitted to the backend.
- Contact email and office address displayed on the contact page.

### Other implemented features
- Theme switching (light/dark) via `next-themes`.
- Responsive navigation and mobile menu.
- Skeleton loading states and optimistic UI via TanStack Query.
- Toast notifications via Sonner, animations via Motion.

## Technology stack

Actual dependency versions from `package.json`:

| Package | Version |
| --- | --- |
| Next.js | 16.5.3 |
| React | 19.3.1 |
| React DOM | 19.3.1 |
| Tailwind CSS | 4.3.3 |
| @tailwindcss/turbopack | 4.3.3 |
| better-auth | 1.7.32 |
| @tanstack/react-query | ^5.108.9 |
| Axios | ^1.23.0 |
| React Hook Form | ^7.94.0 |
| @hookform/resolvers | ^7.0.29 |
| Zod | ^4.6.7 |
| Recharts | ^3.11.3 |
| Lucide React | ^1.96.0 |
| Motion | ^15.0.3 |
| Sonner | ^2.0.8 |
| next-themes | ^0.4.6 |
| date-fns | ^4.4.0 |
| Zustand | ^5.1.1 |
| class-variance-authority | ^0.7.1 |
| clsx | ^2.1.1 |
| tailwind-merge | ^3.7.3 |
| cn | ^0.5.2 |
| shadcn | ^4.24.1 |
| @base-ui/react | ^1.10.0 |
| tw-animate-css | ^1.5.0 |

Dev dependencies:

| Package | Version |
| --- | --- |
| ESLint | ^10 |
| eslint-config-next | 16.5.3 |

## Project structure

Based on the actual directories in the repository:

```
primedoc-client/
├── README.md
├── .env.example
├── .gitignore
├── AGENTS.md
├── components.json
├── eslint.config.mjs
├── jsconfig.json
├── next.config.mjs
├── package.json
├── package-lock.json
├── public/
│   ├── file.svg
│   ├── globe.svg
│   ├── next.svg
│   ├── vercel.svg
│   └── window.svg
└── src/
    ├── app/
    │   ├── layout.js            # Root layout + metadata
    │   ├── page.js               # Homepage (/)
    │   ├── globals.css
    │   ├── favicon.ico           # Favicon (48×48, 32×32, 16×16, transparent)
    │   ├── about/
    │   ├── ai-assistant/
    │   ├── contact/
    │   ├── doctors/
    │   │   ├── page.js           # /doctors (catalog)
    │   │   └── [id]/page.js      # /doctors/:id (detail)
    │   ├── login/
    │   ├── register/
    │   ├── profile/
    │   ├── payment/
    │   │   ├── success/page.js
    │   │   ├── failed/page.js
    │   │   └── cancelled/page.js
    │   └── dashboard/
    │       ├── patient/
    │       │   ├── page.js
    │       │   └── appointments/
    │       │       ├── page.js
    │       │       └── [id]/page.js
    │       ├── operator/
    │       │   ├── page.js
    │       │   ├── appointments/
    │       │   │   ├── page.js
    │       │   │   └── [id]/page.js
    │       │   └── slots/page.js
    │       └── admin/
    │           ├── page.js
    │           ├── appointments/page.js
    │           ├── departments/page.js
    │           ├── doctors/page.js
    │           ├── users/page.js
    │           └── transactions/page.js
    ├── components/
    │   ├── layout/               # Navbar, Footer, Container, AccountMenu
    │   ├── home/                 # Hero, FeaturedDoctors, Departments, etc.
    │   ├── auth/                 # LoginForm, RegisterForm, AuthLayout, GoogleButton
    │   ├── doctors/              # DoctorCatalog, DoctorCard, DoctorDetail, DoctorSlots, BookingDialog
    │   ├── dashboard/            # DashboardGuard, DashboardShell, PatientOverview, dashboard-config.js
    │   ├── patient-overview ...
    │   ├── operator/             # OperatorOverview, OperatorAppointmentsList, OperatorSlots, SlotForm, DoctorProfileForm, DoctorDocumentsCard, ConsultationNotesEditor, IssuePrescriptionDialog
    │   ├── admin/                # AdminOverview, AdminAppointmentsPage, AdminDoctorsPage, AdminDepartmentsPage, AdminUsersPage, AdminTransactionsPage
    │   ├── appointments/         # AppointmentCard, AppointmentDetail, PatientAppointmentsList, CancelAppointmentButton
    │   ├── payments/             # PaymentResult, PayNowButton
    │   ├── profile/              # ProfilePage
    │   ├── prescriptions/        # PrescriptionView
    │   ├── ai/                   # AiChatWidget, AiChatPanel, AiHealthAssistant
    │   ├── shared/               # ComingSoon, Reveal, SectionHeading, UserAvatar
    │   └── ui/                   # shadcn/ui primitives
    ├── hooks/
    │   ├── useDoctors.js
    │   ├── useAppointments.js
    │   ├── useProfile.js
    │   ├── useOperatorProfile.js
    │   ├── useOperatorAppointments.js
    │   ├── useOperatorAnalytics.js
    │   ├── useAdmin.js
    │   └── useAiAssistant.js
    └── lib/
        ├── api.js                # Axios client + Bearer JWT interceptor
        ├── auth-client.js        # Better Auth client (jwtClient plugin)
        ├── auth-redirect.js
        ├── logout.js
        ├── roles.js
        ├── profile.js
        ├── format.js
        ├── download.js
        ├── doctorDocuments.js
        └── utils.js
```

## Getting Started

Prerequisites:

- Node.js 20+ (LTS recommended)
- npm
- A running PrimeDoc server (see `primedoc-server`) — the client targets the
  backend origin configured in `NEXT_PUBLIC_API_URL` (default
  `http://localhost:5000` for local development)

Installation:

```bash
# From primedoc-client/
cp .env.example .env.local   # then fill in values (never commit .env.local)
npm install
npm run dev                  # http://localhost:3000
```

The backend must be running with MongoDB configured. See the server README for
backend setup and seeding.

## Environment variables

All variables are client-safe (`NEXT_PUBLIC_*`). See `.env.example` —
placeholders only; never commit real values.

| Variable | Example / default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:5000` | Backend API origin. Axios normalizes this to `/api`; the Better Auth client appends `/api/auth`. |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | Frontend application origin, used for safe post-authentication redirects. |

Server-only secrets (database URLs, JWT secrets, API keys, store passwords)
must never be placed in this repository or exposed to the browser.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server (`next dev`) |
| `npm run build` | Create a production build (`next build`) |
| `npm run start` | Start the production server (`next start`) |
| `npm run lint` | Run ESLint (`eslint`) |

## Authentication and API integration

Authentication is handled by the Express backend (Better Auth). The client:

- Uses `src/lib/auth-client.js` (`createAuthClient` from `better-auth/react`
  with the `jwtClient` plugin) for session management and sign-in/sign-out.
- Uses `src/lib/api.js`, an Axios instance whose base URL derives from
  `NEXT_PUBLIC_API_URL` and is normalized to end in `/api`. It attaches
  `withCredentials: true` and a short-lived Bearer JWT to protected requests.
- Public catalog requests use `skipAuth: true` so no JWT is fetched.
- On a 401, the response interceptor force-refreshes the JWT once and retries.
- JWTs live only in module scope (memory); they are never written to web
  storage.

The Next.js config (`next.config.mjs`) rewrites `/api/auth/:path*` to the
backend origin so Better Auth session cookies are issued first-party on the
application domain. This rewrite is present in source control; it has not been
separately verified against a live production deployment.

## Application routes

### Public routes (no authentication required)

| Route | Purpose |
| --- | --- |
| `/` | Homepage: hero search, featured doctors, departments, testimonials |
| `/doctors` | Public doctor catalog with filters, sorting, pagination |
| `/doctors/:id` | Verified doctor detail and available slots |
| `/ai-assistant` | AI health assistant (guest or patient access) |
| `/about` | About PrimeDoc |
| `/contact` | Support ticket form and contact details |
| `/login` | Sign in (email/password or Google OAuth) |
| `/register` | Create a patient or operator account |
| `/payment/success` | Payment success return page |
| `/payment/failed` | Payment failed return page |
| `/payment/cancelled` | Payment cancelled return page |

### Patient routes (`DashboardGuard` — patient role)

| Route | Purpose |
| --- | --- |
| `/dashboard/patient` | Patient dashboard: upcoming appointments, visit and payment history |
| `/dashboard/patient/appointments` | List the patient's own appointments |
| `/dashboard/patient/appointments/:id` | Appointment detail, payment status, actions |
| `/profile` | Profile settings: name, phone, bio, avatar upload |

### Operator / doctor routes (`DashboardGuard` — operator role)

| Route | Purpose |
| --- | --- |
| `/dashboard/operator` | Operator dashboard: profile, verification status, slots, analytics |
| `/dashboard/operator/appointments` | Operator appointment queue |
| `/dashboard/operator/appointments/:id` | Appointment detail, status transition, notes, prescription |
| `/dashboard/operator/slots` | Manage own availability slots |
| `/profile` | Profile settings |

### Admin routes (`DashboardGuard` — admin role)

| Route | Purpose |
| --- | --- |
| `/dashboard/admin` | Admin dashboard: platform overview and statistics |
| `/dashboard/admin/doctors` | Doctor verification management (approve/reject/suspend/reactivate) |
| `/dashboard/admin/appointments` | Read-only global appointment audit |
| `/dashboard/admin/departments` | Department CRUD |
| `/dashboard/admin/users` | User list, role changes, suspend/reactivate |
| `/dashboard/admin/transactions` | Read-only payment transaction audit |
| `/profile` | Profile settings |

## Deployment on Vercel

The client is deployed on Vercel at https://primedoc-client.vercel.app.

1. Connect the `primedoc-client` GitHub repository to Vercel.
2. Configure the build command `npm run build` and output directory `.next`.
3. Add the client-safe environment variables (`NEXT_PUBLIC_API_URL`,
   `NEXT_PUBLIC_APP_URL`) in the Vercel project settings. Point
   `NEXT_PUBLIC_API_URL` at the live backend origin
   (https://primedoc-server.onrender.com) for production.
4. Deploy. Vercel detects Next.js automatically and runs `next build`.

Do not add server-only secrets to the client project; they belong in the
server repository and Render environment.

## Troubleshooting

| Issue | Likely cause / fix |
| --- | --- |
| Build fails on CSS | Tailwind v4 is used via `@tailwindcss/turbopack`; ensure `next.config.mjs` turbopack CSS rule is present and dependencies are installed. |
| Protected routes redirect to login | The backend is unreachable or the session/JWT is missing; check `NEXT_PUBLIC_API_URL` and that the server is running. |
| 401 on API calls | The bearer JWT could not be minted; confirm the user is signed in and `NEXT_PUBLIC_API_URL` points at a running backend. |
| Avatar upload fails | `IMGBB_API_KEY` must be set on the server; the client only sends raw image bytes to `/profile/me/avatar`. |
| Payments do not confirm | Confirmation happens server-side via SSLCommerz IPN; check the backend and `PAYMENT_CALLBACK_BASE_URL` on the server. |

## Related server repository

The backend API is the sibling `primedoc-server` directory:
https://github.com/gazishawon999/primedoc-server

See the server README for backend setup, environment variables, API endpoint
documentation, and deployment on Render.

## License / academic project note

PrimeDoc is an academic course project. It is a software platform, not a
hospital, clinic, emergency service, or licensed medical provider. The AI
health assistant provides informational guidance only and does not replace
professional medical advice. For emergencies, contact local emergency services
immediately (Bangladesh National Emergency Service: 999).

# CampusCure Frontend

Web client for **CampusCure**, a student doubt-resolution and campus complaint-management platform with role-based workflows for **Student**, **Faculty**, **Staff**, **Admin**, and **Super Admin**.

## Tech stack

- React 18, TypeScript, Vite 7, React Router 6
- TanStack Query 5, Axios, React Hook Form + Zod
- Tailwind CSS 4, shadcn/ui (Radix UI), Ant Design 6, Framer Motion, Recharts
- TipTap (rich text editor), Shiki (code highlighting), KaTeX (dynamic math rendering), `face-api.js` (face login)
- `vite-plugin-pwa` / Workbox (installable app + offline read cache), `i18next` (English + partial Hindi)
- Vitest + Testing Library, ESLint

## Local setup

### Prerequisites

- Node.js 24.x (matching the backend runtime)
- npm
- A running CampusCure backend instance (`../campus_cure_backend`) pointing at a **non-production** database

### Steps

```bash
cd CampusCure_Frontend
npm install
cp .env.example .env
# Edit .env and set VITE_BACKEND_URL (for example http://localhost:5000)
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env`.

## Environment variables

Only **names** are listed here — never commit `.env` or place secrets in `VITE_*` variables (Vite inlines every `VITE_*` value into the public client bundle at build time). See [`.env.example`](.env.example) for full notes.

| Variable | Required | Purpose |
|---|---|---|
| `VITE_BACKEND_URL` | Yes | Base URL of the CampusCure API (e.g. `http://localhost:5000` locally or the staging backend origin) |
| `VITE_SENTRY_DSN` | No | Public React Sentry DSN; leave blank when error tracking is disabled |
| `VITE_SENTRY_ENVIRONMENT` | No | Deployment label for Sentry; defaults to Vite `MODE` |

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check (`tsc -b`), build the production bundle, and generate the PWA service worker (`dist/sw.js`) |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint across the repository |
| `npm test` | Run Vitest unit/component tests once |
| `npm run test:watch` | Run Vitest in watch mode |

## Project layout

```text
src/
├── api/          Typed API client modules (axios + auth refresh interceptor)
├── components/   Shared UI, editors, security/privacy cards, attachments, landing sections
├── context/      Auth context and session state
├── hooks/        Reusable hooks (pagination, mobile detection, etc.)
├── i18n/         English and Hindi translation bundles (complaint journey in Hindi)
├── layouts/      Role-aware app shell (`AppLayout`)
├── lib/          Pure helpers (math, highlighting, offline cache, observability, push, EXIF strip)
├── pages/        Lazy-loaded route pages grouped by role (auth, student, faculty, staff, admin, superadmin, shared)
├── theme/        Ant Design light/dark theme tokens
├── types/        Shared TypeScript models
└── sw.ts         Custom Workbox service worker (app shell, offline GET cache, web push)
```

## Notes for contributors

- **Role routes:** Defined in `src/App.tsx`. `SUPER_ADMIN` routes live under `/superadmin/*` (including Admin Management, Audit Log, and System Settings) separate from `/admin/*`.
- **Bundle performance:** Heavy optional modules (`FaceRegister`, `RichTextEditor`, KaTeX + CSS, Shiki grammars, and Recharts dashboards) are lazy-loaded or code-split. Keep `chunkSizeWarningLimit` honest rather than raising it to hide warnings.
- **PWA / offline cache:** Logout clears the offline read cache (`src/lib/offlineCache.ts`). `face-api.js` models and `vendor-face-*.js` are excluded from precache in `vite.config.js`.
- **Hindi coverage (CC-71):** Currently covers navigation and the complaint journey; doubts, dashboards, profile, admin screens, and server-generated notifications remain English.

## Deployment boundaries

- Hosted as a static SPA on Vercel (`vercel.json` handles SPA rewrites).
- Talks to the separate `campus_cure_backend` API configured via `VITE_BACKEND_URL`.
- Changing `VITE_*` variables in Vercel requires a frontend rebuild/redeploy because they are baked in at build time.
- **Test-data safety:** Never point local development or preview builds at production user data or storage buckets.

## Related docs & support

- Engineering roadmap, checklist, and feature specs live in `../campus_cure_backend/docs/` (`ROADMAP.md`, `MANUAL-CHECKLIST.md`, `FEATURE-VERIFICATION.html`).
- For access requests, synthetic test accounts, or release questions, contact the project owner or open an issue in the team repository. Never paste credentials, tokens, or personal data into issues or commits.

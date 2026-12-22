# VAAD HR — Project Guide

HR management system (HCM): employees, departments, leave, documents, salary,
payroll/payslips, onboarding, notifications. Monorepo with two independent apps:

- `server/` — REST API: Node 24, Express 5, TypeScript (ESM), Prisma 5 + PostgreSQL, Zod 4
- `client/` — SPA: React 19, Vite, TypeScript, Tailwind 4, shadcn/ui, TanStack Query, Zustand

Each app has its own `package.json` and `pnpm-lock.yaml`. Use **pnpm**, and run
commands from inside `server/` or `client/` (there is no root workspace).

## Commands

| | server/ | client/ |
|---|---|---|
| Dev | `pnpm dev` (tsx watch) | `pnpm dev` (Vite) |
| Typecheck | `npx tsc --noEmit` | `npx tsc -b --noEmit` |
| Build | `pnpm build` | `pnpm build` |
| Lint | — | `pnpm lint` |
| Prisma | `npx prisma generate`, `npx prisma migrate dev --name <name>` | |

There are **no tests yet**. Before calling work done, typecheck every app you touched.
Client lint has 2 known pre-existing errors in `components/ui/badge.tsx` and
`button.tsx` (shadcn); don't count them as new.

## Server conventions

- **Module layout:** `src/modules/<module>/` holds `*.route.ts`, `*.controller.ts`,
  `*.service.ts`, `*.validator.ts` (Zod), `*.types.ts`. Routes → controllers
  (parse/validate input) → services (business logic + Prisma).
- **Imports use the `.ts` extension** (`import x from './foo.ts'`); `tsc` rewrites
  them to `.js` on build. Keep doing this.
- **Errors:** throw `AppError(message, status, CODE)` from `src/errors/appError.ts`.
  The central `middlewares/errorHandler.ts` also maps `ZodError` → 400,
  Prisma P2002 → 409, P2025 → 404, Multer errors → 400/413. Don't hand-build 500s.
  Express 5 forwards rejected promises itself; `asyncHandler` is optional.
- **Permissions:** the rules live in `docs/architecture/PERMISSIONS.md` — follow it
  and update it whenever access rules change.
  - Route level: `authenticate` then `requireRoles(...)` (`middlewares/role.ts`).
  - Record level: `assertCanAccessEmployee(user, employeeId)` from
    `src/utils/access.ts` (admin/hr: anyone; everyone: self; manager: direct reports
    via `employee.manager_id`). Use it for any endpoint that takes an ID of
    something owned by an employee — never trust the ID alone.
  - Roles: `admin`, `hr`, `manager`, `employee` (`req.user.role`).
- **Database:** Prisma is the source of truth (`prisma/schema.prisma` +
  `prisma/migrations/`). `src/migrations/*.sql` and the raw `pg` pool in
  `config/db.ts` are legacy — don't add to them. Column names are snake_case on
  most models (`first_name`, `manager_id`) but camelCase on some newer ones
  (`employeeId`, `fileUrl`) — check the schema, don't guess.
- **File storage:** Google Cloud Storage via `config/storage.ts` (function names
  still say "S3" — legacy naming). Files are private; serve them through signed URLs.
- **Scheduled jobs:** `src/jobs/*.job.ts` are registered at startup in `server.ts`
  (`ENABLE_CRON_JOBS=false` disables them). Jobs must be safe to run twice.
- **Login is rate-limited** (`middlewares/rateLimit.ts`). `TRUST_PROXY` controls which
  proxies' `X-Forwarded-For` is trusted.
- **Sessions are server-side** (`modules/auth/auth.sessions.ts`, `AuthSession` table): the
  JWT carries a `sid` that `authenticate` checks on every request. To sign someone out,
  revoke their sessions; don't rely on token expiry.
- **Email** goes through `config/mailer.ts` (SMTP). Without `SMTP_HOST`, dev prints
  emails (including reset links) to the server console. Use `sendMailSafely` for side effects.

## Client conventions

- **Feature layout:** `src/features/<feature>/` holds `api/` (axios calls),
  `hooks/` (TanStack Query `useQuery`/`useMutation` wrappers), `components/`, `types/`.
  Pages in `src/pages/` compose feature components.
- **HTTP:** always use `api` from `@/lib` (adds the bearer token; a 401 logs the user
  out). For file uploads pass `{ timeout: UPLOAD_TIMEOUT_MS }`.
- **Auth state:** `src/store/auth.store.ts` (Zustand, persisted). Route guards:
  `routes/ProtectedRoute.tsx` and `routes/RoleRoute.tsx`, configured in
  `routes/AppRoutes.tsx`. Client-side role checks are UX only — the server must
  enforce every rule.
- **UI:** shadcn components in `src/components/ui/`; toasts via `sonner`; forms with
  `react-hook-form` + Zod; `@/` is an alias for `src/`.

## Environment

- Server env: see `server/.env.example`. Also used: `STORAGE_PROVIDER=gcs`,
  `DATABASE_SSL`, `ENABLE_CRON_JOBS`, `TRUST_PROXY`, `NODE_ENV`.
- Client env: `VITE_API_URL`.
- Never commit `.env*` files (except `.env.example`), credentials, or archives.

## Git and deployment

- `main` is the release branch. Work on a feature branch, open a PR, and don't push
  to `main` directly.
- Two remotes: `origin` (Nobledevstudio/HR-Management-System, tracked by `main`)
  and `vaad` (vaadmediatech/vaad-hcm-platform).
- The GitHub Actions deploy workflow is currently disabled
  (`.github/workflows/deploy-backend.yml.disabled`). `docker-compose.yml` runs
  Postgres + backend + frontend (nginx) locally.

## Docs

- `docs/architecture/PERMISSIONS.md` — who can do what (keep in sync with code).
- Other files under `docs/` are placeholders and still empty; don't treat them as specs.

# Schedule Management Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A personal, Dockerized schedule app: tasks you drag onto a calendar (move/resize) and across a Kanban board, behind email/password login, with GitHub Flow CI (lint, typecheck, tests, docker build) on every push.

**Architecture:** one Git repo, three independent top-level folders (user decision 2026-12-27): `backend/` is an Express + Prisma REST API on PostgreSQL; `frontend/` is a Vite React SPA; `docker/` holds every Docker file (compose files, both Dockerfiles, entrypoint, nginx.conf). `backend` and `frontend` are separate npm projects — each has its own `package.json`, `package-lock.json`, `node_modules`, `tsconfig.json`, `eslint.config.js`, `.prettierrc`; there are no npm workspaces and no shared config. The repo root holds only `README.md`, `docs/`, `.github/`, git config files and a tiny `package.json` for Husky + lint-staged. In Docker, nginx serves the SPA and proxies `/api` to the API so the auth cookie is same-origin; in dev, Vite's proxy does the same.

**Tech Stack:** Node 20, TypeScript 5, Express 4, Prisma 5, PostgreSQL 16, Zod 3, jsonwebtoken, bcryptjs, cookie-parser, React 18, Vite 5, React Router 6, TanStack Query 5, Tailwind CSS 3, shadcn/ui (Radix UI), React Hook Form + `@hookform/resolvers/zod`, lucide-react, FullCalendar 6 (`@fullcalendar/react`, `daygrid`, `timegrid`, `interaction` — MIT plugins only), `@dnd-kit/core`, Vitest 2, Supertest, React Testing Library, ESLint 9 (flat config + typescript-eslint), Prettier 3, Husky + lint-staged, GitHub Actions.

**Spec:** `README.md` (sections 1–10). Executors read both.

## Global Constraints

- Node 20 everywhere (`engines`, Dockerfiles `node:20-alpine`, CI `actions/setup-node` 20).
- PostgreSQL 16 (`postgres:16-alpine`).
- Ports: web `8080`, api `3000`, db `5432`. API routes all under `/api`.
- Enums exactly: priority `LOW | MEDIUM | HIGH`; status `TODO | DOING | DONE`.
- Labels: `labels String[]` on Task, default `[]`; each label trimmed, lowercased, 1–30 chars; duplicates removed; max 10 per task. No label colors.
- Task with `startAt = null` is "unscheduled"; `startAt` and `endAt` are both null or both set, and `endAt > startAt`.
- Auth: JWT in httpOnly cookie named `token`, `sameSite: 'lax'`, `secure` only when `COOKIE_SECURE=true`; passwords hashed with bcrypt (cost 10). Password min length 8.
- A user only ever sees/changes their own tasks.
- Env vars: `backend/.env.example` lists `DATABASE_URL`, `JWT_SECRET`, `COOKIE_SECURE`, `PORT` (for running the API outside Docker); `docker/.env.example` lists `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `JWT_SECRET`, `COOKIE_SECURE` (compose reads `docker/.env`).
- Branch names `feature/…`, `fix/…`, `chore/…`, `docs/…`; Conventional Commit messages (`feat:`, `fix:`, `chore:`, `test:`, `ci:`, `docs:`).
- Scripts in **each** of `backend/package.json` and `frontend/package.json`: `lint`, `typecheck`, `test`, `format`, `format:check` (plus `dev`, `build`). Run them from inside the folder (`cd backend && npm test`) or with `npm --prefix backend run test`. Root `package.json` has only `prepare: husky` and devDeps `husky`, `lint-staged`; lint-staged uses nested configs `backend/.lintstagedrc.json` and `frontend/.lintstagedrc.json`, each calling that folder's own eslint/prettier.
- Imports never climb with `../` (user decision 2026-12-27). frontend uses the `@/*` → `src/*` alias (tsconfig `paths` + Vite `resolve.alias`, the shadcn default); backend uses Node subpath imports `#src/*` in `backend/package.json` `imports` (set up in Task 2b). `./x` for a file in the same folder or below is fine. Tests import app code through the alias too (`#src/app.js`, `@/components/TaskForm`).
- Nothing in `backend/` imports from `frontend/` or the reverse; no file outside `docker/` is Docker-specific.
- Dates cross the API as ISO-8601 UTC strings.
- Layer rules from README §3b are binding: API `routes` never import `db.ts`; `services` never touch `req`/`res`; web components never call `fetch` or `api/*` directly (only through `hooks/`).
- Responsive, mobile first. Breakpoints: phone `< 768px` (Tailwind base), tablet `md` 768px, PC `lg` 1024px. Per-size behaviour exactly as README "Mobile and PC" table. Touch drag starts after a 300 ms long-press.
- UI built from shadcn/ui components in `src/components/ui/`; no other component library.

## Review Focus

1. **Another user's task id** — GET/PATCH/DELETE of a task owned by someone else returns `404` (not 403, not 200). Test in Task 5.
2. **Malformed id** — `PATCH /api/tasks/not-a-uuid` returns `404`, not a Prisma `500`. Test in Task 5.
3. **Inconsistent times** — only one of `startAt`/`endAt` set, or `endAt <= startAt`, returns `400`; this includes a PATCH that sends only `endAt` earlier than the stored `startAt`. Test in Task 5.
4. **Range overlap** — `GET /api/tasks?from&to` includes tasks that _overlap_ the window (start before `from`, end after `from`), not only those starting inside it, so a task spanning midnight shows on both days. Test in Task 5.
5. **Bad/expired cookie** — a garbage or expired `token` cookie gives `401` and the web app redirects to `/login` instead of looping or crashing. Tests in Tasks 4 and 6.
6. **Phone width** — at 375px wide nothing scrolls sideways except the board on tablet; the sidebar is a drawer and the bottom tab bar is visible. Tests in Tasks 6–9 via a `setViewport(width)` helper that mocks `matchMedia`.

---

## File Structure

```
.github/workflows/ci.yml            CI jobs
.github/pull_request_template.md
.husky/pre-commit                   runs lint-staged (nested configs)
package.json                        husky + lint-staged only
.gitignore  .gitattributes  README.md  docs/
docker/
  docker-compose.yml                db + api + web
  docker-compose.dev.yml            dev overrides (hot reload)
  api.Dockerfile  api-entrypoint.sh
  web.Dockerfile  nginx.conf
  .env.example
backend/
  package.json  package-lock.json  tsconfig.json  tsconfig.build.json  vitest.config.ts
  eslint.config.js  .prettierrc  .prettierignore  .lintstagedrc.json  .env.example
  prisma/schema.prisma  prisma/migrations/
  src/app.ts                        createApp(): Express
  src/server.ts                     listens on PORT
  src/config.ts                     reads/validates env
  src/db.ts                         prisma singleton
  src/middleware/error.ts           HttpError + errorHandler
  src/middleware/auth.ts            requireAuth
  src/schemas/auth.ts  src/schemas/task.ts
  src/services/auth.ts  src/services/task.ts
  src/routes/health.ts  src/routes/auth.ts  src/routes/tasks.ts
  tests/helpers.ts                  resetDb(), registerAndLogin()
  tests/health.test.ts  tests/auth.test.ts  tests/tasks.test.ts
frontend/
  package.json  package-lock.json  tsconfig.json  vite.config.ts  index.html
  eslint.config.js  .prettierrc  .prettierignore  .lintstagedrc.json
  tailwind.config.ts  postcss.config.js  components.json (shadcn)
  src/index.css                     Tailwind layers + theme vars
  src/lib/utils.ts                  cn() helper (shadcn)
  src/components/ui/                shadcn: button, input, label, textarea, select, dialog, sheet, tabs, badge, sonner
  src/hooks/useMediaQuery.ts        useIsMobile() / useBreakpoint()
  src/components/BottomNav.tsx      phone tab bar + floating + button
  src/main.tsx  src/App.tsx         router + QueryClientProvider
  src/types.ts                      Task, User, Priority, Status
  src/api/client.ts                 apiFetch + ApiError
  src/api/auth.ts  src/api/tasks.ts
  src/hooks/useAuth.ts  src/hooks/useTasks.ts
  src/components/Layout.tsx         header + nav + logout
  src/components/TaskForm.tsx       create/edit modal
  src/components/UnscheduledSidebar.tsx
  src/components/CalendarView.tsx
  src/components/Board.tsx  src/components/BoardColumn.tsx  src/components/TaskCard.tsx
  src/pages/LoginPage.tsx  src/pages/CalendarPage.tsx  src/pages/BoardPage.tsx
  src/test/setup.ts                 jest-dom + fetch mock reset + matchMedia mock + setViewport(width)
  tests/*.test.tsx
```

---

### Task 1: Repository scaffold, tooling and GitHub remote

**Files:**

- Create: `package.json`, `tsconfig.base.json`, `eslint.config.js`, `.prettierrc`, `.prettierignore`, `.gitignore`, `.env.example`, `.husky/pre-commit`

**Interfaces:**

- Produces: root scripts `lint` (`eslint .`), `format:check` (`prettier --check .`), `format`, `typecheck` (`npm run typecheck --workspaces --if-present`), `test` (`npm run test --workspaces --if-present`). Workspaces `["apps/*"]`.

- [ ] **Step 1:** `git init -b main`, `git remote add origin https://github.com/vandong1906/schedule-management.git`.
- [ ] **Step 2:** Write root `package.json` (private, `engines.node: ">=20"`), devDeps: `typescript`, `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-config-prettier`, `globals`, `prettier`, `husky`, `lint-staged`. `lint-staged`: `*.{ts,tsx}` → `eslint --fix`, `prettier --write`; `*.{json,md,yml,css}` → `prettier --write`.
- [ ] **Step 3:** `tsconfig.base.json`: `strict`, `noUncheckedIndexedAccess`, `esModuleInterop`, `skipLibCheck`, `target ES2022`.
- [ ] **Step 4:** `eslint.config.js`: ignores `**/dist`, `**/node_modules`, `**/coverage`, `apps/api/prisma/migrations`; recommended + typescript-eslint recommended + prettier; react-hooks rules on `apps/web/**/*.tsx`.
- [ ] **Step 5:** `.gitignore` includes `node_modules`, `dist`, `.env`, `coverage`. `.env.example` lists every Global Constraints env var with safe placeholder values (`DATABASE_URL=postgresql://schedule:schedule@localhost:5432/schedule`).
- [ ] **Step 6:** `npm install && npx husky init`; set `.husky/pre-commit` to `npx lint-staged`.
- [ ] **Step 7:** Run `npm run lint && npm run format:check`. Expected: exit 0.
- [ ] **Step 8:** Commit `chore: scaffold monorepo with lint and format tooling` (README and docs included). Push `main` (`git push -u origin main`) — this is the only direct push to `main`; afterwards work happens on `feature/*` branches.

### Task 2: API skeleton with health route and test harness

**Files:**

- Create: `apps/api/package.json`, `apps/api/tsconfig.json`, `apps/api/vitest.config.ts`, `src/app.ts`, `src/server.ts`, `src/config.ts`, `src/middleware/error.ts`, `src/routes/health.ts`
- Test: `apps/api/tests/health.test.ts`

**Interfaces:**

- Produces: `createApp(): express.Express` (json, cookie-parser, routes under `/api`, `errorHandler` last); `class HttpError extends Error { constructor(status: number, message: string) }`; `errorHandler` maps `HttpError` → `{ error: message }` with its status, `ZodError` → `400 { error: 'Validation failed', details: issues }`, anything else → `500 { error: 'Internal server error' }`; unknown `/api/*` → `404 { error: 'Not found' }`. `config` object `{ port, databaseUrl, jwtSecret, cookieSecure }` parsed with Zod (throws on missing `DATABASE_URL`/`JWT_SECRET`).
- Scripts: `dev` (`tsx watch src/server.ts`), `build` (`tsc -p .`), `start` (`node dist/server.js`), `typecheck` (`tsc --noEmit`), `test` (`vitest run`). Vitest: `fileParallelism: false` (tests share one DB).

- [ ] **Step 1: Write the failing test** `tests/health.test.ts`:
  - `GET /api/health` → `200`, body `{ status: 'ok' }`
  - `GET /api/nope` → `404`, body `{ error: 'Not found' }`
- [ ] **Step 2:** `npm run test -w apps/api` → FAIL (`createApp` missing).
- [ ] **Step 3:** Implement the files above.
- [ ] **Step 4:** `npm run test -w apps/api && npm run typecheck && npm run lint` → PASS.
- [ ] **Step 5:** Commit `feat(api): express skeleton with health route`.

### Task 2b: Split into independent BE/, FE/ and docker/ folders

User decision (2026-12-27): three separate top-level folders, not one merged workspace system.

**Files:**

- Move: `apps/api/**` → `BE/**` (`git mv`, keep history). Delete the empty `apps/`.
- Create: `BE/eslint.config.js` (same rules as the old root config, minus the react-hooks block and the `apps/` paths; ignore `prisma/migrations/**`), `BE/.prettierrc` (copy of root), `BE/.prettierignore`, `BE/.lintstagedrc.json`, `BE/.env.example`, `BE/package-lock.json` (from `npm install` inside `BE/`), `docker/.env.example`.
- Modify: `BE/package.json` (add devDeps `typescript`, `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-config-prettier`, `globals`, `prettier`; add scripts `lint` = `eslint .`, `format` = `prettier --write .`, `format:check` = `prettier --check .`; `engines.node` `>=20`; `@types/node` → `^20`), `BE/tsconfig.json` (inline the old `tsconfig.base.json` options; no `extends` outside `BE/`), root `package.json` (only `name`, `private`, `scripts.prepare = husky`, devDeps `husky` + `lint-staged`; no workspaces), root `.gitignore` (keep), `README.md` §3 folder tree and §6 commands to match the new layout.
- Delete: root `eslint.config.js`, `tsconfig.base.json`, `.prettierrc`, `.prettierignore`, `.env.example`, root `package-lock.json` (regenerate the tiny root one with `npm install`).

**Interfaces:**

- Produces: `cd BE && npm run lint && npm run typecheck && npm test && npm run format:check` all exit 0. Root `npm install` installs only husky + lint-staged; `.husky/pre-commit` stays `npx lint-staged` and picks up `BE/.lintstagedrc.json` (`*.ts` → `eslint --fix`, `prettier --write`; `*.{json,md,yml,yaml}` → `prettier --write`).
- `FE/` does not exist yet (Task 6 creates it with the same independent layout). `docker/` contains only `.env.example` until Task 3.

- [ ] **Step 1:** `git mv apps/api BE`, write the new config files, remove the root ones.
- [ ] **Step 2:** `rm -rf node_modules BE/node_modules && npm install && npm --prefix BE install`.
- [ ] **Step 3:** `cd BE && npm run lint && npm run typecheck && npm test && npm run format:check` → PASS (2/2 health tests).
- [ ] **Step 4:** Commit `chore: split repo into independent BE, FE and docker folders`.

### Task 2c: Rename BE/ → backend/ and FE/ → frontend/

User decision (2026-12-27): conventional lowercase folder names.

**Files:**

- Move: `git mv BE backend` (keep history). `FE/` does not exist yet; Task 6 creates `frontend/` directly.
- Modify: `backend/.lintstagedrc.json` (`npm --prefix backend exec …`), any config/script/doc that names `BE` or `FE` as a path (README §3 tree and §6 commands, `docker/.env.example` comments, `backend/package.json` if it mentions the folder). Leave `.superpowers/` alone.

**Interfaces:**

- Produces: `cd backend && npm run lint && npm run typecheck && npm test && npm run format:check` exit 0; `grep -rn "\bBE/\|\bFE/\|prefix BE" --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=.superpowers --exclude-dir=docs .` finds nothing.

- [ ] **Step 1:** Stop nothing; `git mv BE backend`; `npm --prefix backend install` if node_modules paths break.
- [ ] **Step 2:** Update the files above; run the checks above → PASS; commit normally (hook must pass) `chore: rename BE and FE folders to backend and frontend`.

### Task 3: Database schema, Prisma and test DB helpers

**Files:**

- Create: `backend/prisma/schema.prisma`, first migration, `src/db.ts`, `tests/helpers.ts`, `docker/docker-compose.yml` (only the `db` service for now, healthcheck `pg_isready`, volume `pgdata`)
- Modify: `backend/package.json` (deps `@prisma/client`, dev `prisma`; scripts `db:migrate` = `prisma migrate deploy`, `db:dev` = `prisma migrate dev`, `postinstall` = `prisma generate`; `pretest` = `prisma migrate deploy`)

**Interfaces:**

- Produces: models exactly as README §4. `User { id String @id @default(uuid()) @db.Uuid, email String @unique, password String, name String, createdAt DateTime @default(now()), tasks Task[] }`. `Task { id uuid, userId uuid (relation onDelete: Cascade), title String, description String?, color String @default("#3b82f6"), priority Priority @default(MEDIUM), status Status @default(TODO), labels String[] @default([]), startAt DateTime?, endAt DateTime?, createdAt, updatedAt @updatedAt, @@index([userId, startAt]) }`.
- `prisma` singleton exported from `src/db.ts`.
- `tests/helpers.ts`: `resetDb(): Promise<void>` (deleteMany Task then User); `registerAndLogin(app, email?): Promise<{ agent: supertest.Agent; user: { id: string; email: string } }>` (used from Task 4 on — stub it in Task 4).

- [ ] **Step 1:** `cp docker/.env.example docker/.env && cp backend/.env.example backend/.env`; `cd docker && docker compose up -d db`.
- [ ] **Step 2:** Write schema; `npx prisma migrate dev --name init` (run in `backend/`). Expected: migration folder created.
- [ ] **Step 3:** Add a test in `tests/health.test.ts` _db reachable_: `await prisma.$queryRaw\`SELECT 1\`` resolves. Run tests → PASS.
- [ ] **Step 4:** Commit `feat(api): prisma schema for users and tasks`.

### Task 4: Authentication

**Files:**

- Create: `src/schemas/auth.ts`, `src/services/auth.ts`, `src/middleware/auth.ts`, `src/routes/auth.ts`
- Modify: `src/app.ts` (mount `/api/auth`), `tests/helpers.ts` (`registerAndLogin`)
- Test: `tests/auth.test.ts`

**Interfaces:**

- `registerSchema = { email: z.string().email() (lowercased, trimmed), password: z.string().min(8), name: z.string().min(1).max(100) }`; `loginSchema = { email, password: z.string().min(1) }`.
- Service: `register(input): Promise<PublicUser>` (throws `HttpError(409, 'Email already registered')`), `login(email, password): Promise<PublicUser>` (throws `HttpError(401, 'Invalid email or password')` for both unknown email and wrong password), `signToken(userId: string): string` (expires `7d`), `verifyToken(token: string): string | null`. `PublicUser = { id, email, name }` — never includes `password`.
- `requireAuth` middleware: reads `req.cookies.token`, sets `req.userId: string`, else `HttpError(401, 'Unauthorized')`. Declare `userId?: string` on Express `Request` via module augmentation.
- Routes: `POST /register` → `201 { user }` + cookie; `POST /login` → `200 { user }` + cookie; `POST /logout` → `204`, clears cookie; `GET /me` (requireAuth) → `200 { user }`, `401` if the user no longer exists.

- [ ] **Step 1: Write failing tests** (`beforeEach(resetDb)`):
  - register returns 201, `user.email`, no `password` key, sets `token` cookie (httpOnly)
  - register same email twice → 409
  - register with password `"short"` → 400 with `details`
  - login correct → 200 + cookie; wrong password → 401 `'Invalid email or password'`; unknown email → same 401
  - `GET /me` with agent after login → 200 same user id
  - `GET /me` without cookie → 401; with cookie `token=garbage` → 401; with a token signed with `expiresIn: -1` → 401
  - logout → 204, then `GET /me` → 401
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run tests, typecheck, lint → PASS.
- [ ] **Step 5:** Commit `feat(api): email/password auth with jwt cookie`.

### Task 5: Task CRUD API

**Files:**

- Create: `src/schemas/task.ts`, `src/services/task.ts`, `src/routes/tasks.ts`
- Modify: `src/app.ts` (mount `/api/tasks` behind `requireAuth`)
- Test: `tests/tasks.test.ts`

**Interfaces:**

- `createTaskSchema = { title: z.string().trim().min(1).max(200), description?: string max 2000 | null, labels?: z.array(z.string().trim().toLowerCase().min(1).max(30)).max(10) (deduplicated with a `.transform`), color?: /^#[0-9a-fA-F]{6}$/, priority?: Priority, status?: Status, startAt?: z.coerce.date() | null, endAt?: same }`; `updateTaskSchema = createTaskSchema.partial()`; `listQuerySchema = { from?: coerce date, to?: coerce date, labels?: comma-separated string → string[] (lowercased) }`.
- Service (all scoped by `userId`):
  - `listTasks(userId, { from?, to?, labels? }): Promise<Task[]>` — no range → all tasks; with range → scheduled tasks where `startAt < to AND endAt > from`; with labels → `labels: { hasSome: labels }`; ordered by `startAt asc`.
  - `listLabels(userId): Promise<string[]>` — distinct labels across the user's tasks, sorted A–Z (`SELECT DISTINCT unnest(labels)` via `$queryRaw` scoped by `userId`).
  - `listUnscheduled(userId)` — `startAt: null`, ordered `createdAt desc`.
  - `createTask(userId, input)`, `updateTask(userId, id, input)`, `deleteTask(userId, id)`.
  - `assertValidTimes(startAt: Date|null|undefined, endAt: Date|null|undefined)` — on update it is called with the _merged_ values (existing row + patch). Both null, or both set with `endAt > startAt`; else `HttpError(400, 'startAt and endAt must both be set, and endAt must be after startAt')`.
  - Not found / not owner / non-uuid id → `HttpError(404, 'Task not found')` (check id with `z.string().uuid()` before querying).
- Routes: `GET /api/labels` (`{ labels }`, requireAuth, file `src/routes/labels.ts`); tasks: `GET /` (`{ tasks }`), `GET /unscheduled` (`{ tasks }`, declared before `/:id`), `POST /` (`201 { task }`), `PATCH /:id` (`{ task }`), `DELETE /:id` (`204`).

- [ ] **Step 1: Write failing tests** (two users A and B via `registerAndLogin`):
  - unauthenticated `GET /api/tasks` → 401
  - create with only title → 201, `status 'TODO'`, `priority 'MEDIUM'`, `startAt null`; appears in `/unscheduled`, not in `?from&to` range list
  - create with empty title → 400
  - create with `startAt` only → 400; with `endAt <= startAt` → 400
  - PATCH `{ startAt: '2027-01-04T09:00:00Z', endAt: '2027-01-04T10:00:00Z' }` schedules it (gone from `/unscheduled`)
  - PATCH only `{ endAt: '2027-01-04T08:00:00Z' }` on that task → 400 (Review Focus 3)
  - PATCH `{ startAt: null, endAt: null }` unschedules it
  - PATCH `{ status: 'DONE' }` → 200, status `DONE`; `{ status: 'LATER' }` → 400
  - range `from=2027-01-04T00:00:00Z&to=2027-01-05T00:00:00Z` includes a task 2027-01-03T23:00Z–2027-01-04T01:00Z and excludes one on 2027-01-06 (Review Focus 4)
  - user B GET list doesn't contain A's task; B PATCH/DELETE A's task → 404 (Review Focus 1)
  - PATCH `/api/tasks/not-a-uuid` → 404 (Review Focus 2)
  - DELETE own → 204, then PATCH it → 404
  - create with `labels: [' Study', 'study', 'Document']` → saved `['study', 'document']`; 11 labels → 400; a 31-char label → 400
  - `?labels=study` returns only tasks with `study`; `?labels=study,document` returns tasks with either
  - `GET /api/labels` for A → `['document', 'study']` (sorted); B's labels never appear for A
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** tests + typecheck + lint → PASS.
- [ ] **Step 5:** Commit `feat(api): task CRUD with ownership and range filter`.

### Task 6: Web skeleton, API client and login

**Files:**

- Create: `frontend/package.json` (independent project like `backend/`: own devDeps `typescript`, `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-config-prettier`, `globals`, `prettier`; scripts `dev`, `build`, `lint`, `typecheck`, `test`, `format`, `format:check`; `engines.node >=20`), `frontend/package-lock.json`, `frontend/eslint.config.js` (react-hooks rules on `**/*.{ts,tsx}`), `frontend/.prettierrc`, `frontend/.prettierignore`, `frontend/.lintstagedrc.json`, `tsconfig.json` (self-contained, no `extends` outside `frontend/`), `vite.config.ts`, `index.html`, `tailwind.config.ts`, `postcss.config.js`, `components.json`, `src/index.css`, `src/lib/utils.ts`, `src/components/ui/*` (via `npx shadcn@latest add button input label textarea select dialog sheet tabs badge sonner`), `src/hooks/useMediaQuery.ts`, `src/components/BottomNav.tsx`, `src/main.tsx`, `src/App.tsx`, `src/types.ts`, `src/api/client.ts`, `src/api/auth.ts`, `src/hooks/useAuth.ts`, `src/components/Layout.tsx`, `src/pages/LoginPage.tsx`, `src/test/setup.ts`
- Test: `frontend/tests/LoginPage.test.tsx`, `frontend/tests/App.test.tsx`

**Interfaces:**

- `vite.config.ts`: dev server proxy `/api` → `http://localhost:3000`; Vitest `environment: 'jsdom'`, `setupFiles: ['src/test/setup.ts']`. Scripts: `dev`, `build` (`tsc --noEmit && vite build`), `typecheck`, `test` (`vitest run`).
- `types.ts`: `Priority`, `Status` unions; `Task` (dates as ISO `string | null`, `labels: string[]`); `User { id, email, name }`; `TaskInput` (create/patch body).
- `apiFetch<T>(path: string, init?: RequestInit): Promise<T>` — prefixes `/api`, `credentials: 'include'`, JSON headers, returns `undefined` for 204, throws `ApiError { status: number; message: string }` using body `error`.
- `api/auth.ts`: `getMe()`, `login(email, password)`, `register(name, email, password)`, `logout()`.
- `useAuth()`: TanStack query key `['me']`; returns `{ user: User | null, isLoading, login, register, logout }`; a `401` from `getMe` resolves to `user: null` (no retry).
- Routes: `/login` (LoginPage, toggles login/register mode), `/calendar`, `/board` inside `Layout` behind a guard that redirects to `/login` when `user` is null; `/` → `/calendar`. Layout: on `md+` a top bar with app name, nav links "Calendar" / "Board", "+ New task" button (wired in Task 7), logout; on phone a compact top bar (name + logout) and `BottomNav` (Calendar / Board tabs + floating "+" button), main content padded so the bar never covers it. `index.html` has `<meta name="viewport" content="width=device-width, initial-scale=1">`.
- `useBreakpoint(): 'mobile' | 'tablet' | 'desktop'` and `useIsMobile(): boolean` from `window.matchMedia('(min-width: 768px)')` / `'(min-width: 1024px)'`, updating on change.
- LoginPage: shadcn `Input`/`Button`, React Hook Form + Zod (same rules as API: email, password min 8 on register), full-width card on phone, centered 400px card on `md+`.

- [ ] **Step 1: Write failing tests** (mock `fetch` with `vi.fn`):
  - LoginPage: submitting email/password calls `POST /api/auth/login` with that JSON; on `401 { error: 'Invalid email or password' }` shows that text
  - LoginPage register mode: name field visible; submit calls `/api/auth/register`
  - App: when `/api/auth/me` returns 401, rendering `/calendar` ends on the login page (Review Focus 5)
  - Register mode: password `"short"` shows a validation message and does not call fetch
  - Layout at `setViewport(375)`: `BottomNav` (role `navigation`, name "Main") visible, top nav links not rendered; at `setViewport(1280)` the reverse
- [ ] **Step 2:** Run `cd frontend && npm test` → FAIL. **Step 3:** Implement (Tailwind + shadcn/ui). **Step 4:** tests + typecheck + lint → PASS.
- [ ] **Step 5:** Commit `feat(web): app shell, api client and login`.

### Task 7: Task hooks, task form and unscheduled sidebar

**Files:**

- Create: `src/api/tasks.ts`, `src/api/labels.ts`, `src/hooks/useLabels.ts`, `src/components/LabelInput.tsx`, `src/components/LabelFilter.tsx`, `src/hooks/useTasks.ts`, `src/components/TaskForm.tsx`, `src/components/UnscheduledSidebar.tsx`
- Modify: `src/components/Layout.tsx` (open TaskForm from "+ New task")
- Test: `tests/TaskForm.test.tsx`, `tests/UnscheduledSidebar.test.tsx`, `tests/LabelInput.test.tsx`, `tests/LabelFilter.test.tsx`

**Interfaces:**

- `api/labels.ts`: `listLabels(): Promise<string[]>`; hook `useLabels()` key `['labels']` (invalidated with `['tasks']`).
- `components/LabelInput.tsx`: `{ value: string[]; onChange(v: string[]): void; suggestions: string[] }` — Enter or comma adds (trimmed, lowercased, no duplicates, max 10), × on a badge removes, Backspace on empty input removes the last.
- `components/LabelFilter.tsx`: `{ selected: string[]; onChange(v: string[]): void }` — chips from `useLabels()`, multi-select; selection kept in the URL (`?labels=study,document`) so it survives reload. Used on CalendarPage and BoardPage; passed to `useTaskList`.
- `api/tasks.ts`: `listTasks(query?: { from?: string; to?: string; labels?: string[] })`, `listUnscheduled()`, `createTask(input)`, `updateTask(id, patch)`, `deleteTask(id)` — return `Task` / `Task[]` (unwrap `{ task }` / `{ tasks }`).
- `useTasks.ts`: `useTaskList(range?)` key `['tasks', range ?? 'all']`; `useUnscheduled()` key `['tasks','unscheduled']`; `useCreateTask()`, `useUpdateTask()`, `useDeleteTask()` — each invalidates `['tasks']` on settle. `useUpdateTask` applies an optimistic update to cached lists and rolls back on error.
- `TaskForm` props: `{ task?: Task; onClose(): void }`. Rendered in a shadcn `Sheet` (side `bottom`, full height) on phone and a `Dialog` on `md+`; React Hook Form + Zod (`endAt` after `startAt` checked client-side too); success/error toast via `sonner`. Fields: title (required), description, color (`<input type="color">`), priority, status, start, end (`datetime-local`, converted to ISO UTC). Shows API error message. Edit mode has a Delete button (with `window.confirm`).
- `UnscheduledSidebar`: on `lg` a fixed 260px left column; on `md` collapsible (toggle button); on phone a bottom `Sheet` opened by a button "Unscheduled (N)". Lists unscheduled tasks; each item is a FullCalendar external draggable element (`new Draggable(containerEl, { itemSelector: '.unscheduled-item', eventData: el => ({ id, title, duration: '01:00', color }) })`); click opens TaskForm.

- [ ] **Step 1: Write failing tests:**
  - TaskForm create: typing title "Read book" and submitting calls `POST /api/tasks` with `{ title: 'Read book', ... }` and calls `onClose`
  - TaskForm: empty title blocks submit (no fetch call)
  - TaskForm edit: prefilled with task title; Delete (confirm mocked true) calls `DELETE /api/tasks/:id`
  - LabelInput: typing ` Study` + Enter adds `study`; adding `study` again does nothing; × removes it
  - TaskForm submit sends `labels: ['study']`
  - LabelFilter: clicking chip `study` calls `onChange(['study'])`; clicking again calls `onChange([])`
  - Sidebar renders titles from `/api/tasks/unscheduled`, each with class `unscheduled-item` and `data-task-id`
  - At `setViewport(375)` the list is hidden until the "Unscheduled (2)" button is pressed; at 1280 it is visible
  - TaskForm at 375 renders as a sheet (role `dialog` with full-height class), at 1280 as a dialog
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** tests + typecheck + lint → PASS.
- [ ] **Step 5:** Commit `feat(web): task form and unscheduled sidebar`.

### Task 8: Calendar view with drag, drop and resize

**Files:**

- Create: `src/components/CalendarView.tsx`, `src/pages/CalendarPage.tsx`
- Test: `tests/CalendarView.test.tsx`

**Interfaces:**

- `CalendarPage`: `UnscheduledSidebar` left, `CalendarView` right.
- `CalendarView`: FullCalendar with `dayGridMonth`, `timeGridWeek`, `timeGridThreeDay` (custom view, `duration: { days: 3 }`), `timeGridDay`; initial view from `initialViewFor(bp)`: mobile → `timeGridDay`, tablet → `timeGridThreeDay`, desktop → `timeGridWeek`, and it switches when the breakpoint changes. Phone header toolbar is just `prev title next` with a view `Select` below; `height: 'auto'` on phone. Touch: `longPressDelay: 300`, `eventLongPressDelay: 300`, `selectLongPressDelay: 300`; `editable`, `droppable`, `nowIndicator`, `slotMinTime '06:00:00'`. Fetches with `useTaskList({ from, to })` from `datesSet`. Event `id`=task id, `backgroundColor`=task color; DONE tasks get a reduced-opacity class. `eventContent` renders title plus up to 2 label badges (`+N` for more). `LabelFilter` sits above the calendar.
- Handlers (export them for testing as pure functions in the same file):
  - `toPatchFromEventChange(event: { start: Date | null; end: Date | null; allDay: boolean }): { startAt: string; endAt: string }` — if `end` is null use `start + 1h` (timed) or `start + 1 day` (all-day).
  - `eventDrop` / `eventResize` → `updateTask(id, toPatchFromEventChange(e.event))`, on error `info.revert()`.
  - `eventReceive` (from sidebar) → same patch for the received task id, then `info.event.remove()` (the refetched list renders it).
  - `eventClick` → TaskForm in edit mode.

- [ ] **Step 1: Write failing tests:**
  - `toPatchFromEventChange({ start: 2027-01-04T09:00Z, end: 2027-01-04T10:30Z })` → those ISO strings
  - `end: null`, timed → endAt = start + 1h; all-day → start + 24h
  - rendering CalendarView with a mocked task list shows the task title
  - `initialViewFor('mobile')` → `'timeGridDay'`, `'tablet'` → `'timeGridThreeDay'`, `'desktop'` → `'timeGridWeek'`
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** tests + typecheck + lint → PASS.
- [ ] **Step 5:** Manual check: `cd backend && npm run dev` + `cd frontend && npm run dev`, register, create a task, drag it from the sidebar to Tuesday 10:00, resize it to 11:30, reload — it stays. Repeat in Chrome DevTools device mode (iPhone SE 375px): open drawer, long-press drag a task onto the day view. Commit `feat(web): calendar with drag, drop and resize`.

### Task 9: Kanban board

**Files:**

- Create: `src/components/Board.tsx`, `src/components/BoardColumn.tsx`, `src/components/TaskCard.tsx`, `src/pages/BoardPage.tsx`
- Test: `tests/Board.test.tsx`

**Interfaces:**

- `Board`: `useTaskList()` (all tasks), three `BoardColumn`s (`TODO` "Todo", `DOING` "Doing", `DONE` "Done") as `useDroppable({ id: status })`; `TaskCard` is `useDraggable({ id: task.id })`, shows title, priority badge, label badges, time (or "Unscheduled"); click opens TaskForm. `DndContext` with `MouseSensor` (activation distance 5px), `TouchSensor` (activation `delay: 300, tolerance: 8`) and `KeyboardSensor`. Layout: `lg` three columns grid; `md` columns `min-w-[280px]` in a horizontal scroll row; phone shadcn `Tabs` (Todo / Doing / Done with counts) showing one column — on phone a card's "Move to…" menu (Todo / Doing / Done) changes status, since there is no other column on screen to drop on.
- Export `statusAfterDrop(activeTask: Task, overId: string | null): Status | null` — returns new status, or `null` when dropped outside or onto the same column (no API call).
- `onDragEnd` → `updateTask(id, { status })` when `statusAfterDrop` is non-null.

- [ ] **Step 1: Write failing tests:**
  - columns render tasks grouped by status with counts
  - `statusAfterDrop(todoTask, 'DONE')` → `'DONE'`; `(todoTask, 'TODO')` → `null`; `(todoTask, null)` → `null`
  - At `setViewport(375)`: tabs render, only the Todo column's cards are visible; choosing "Move to… Done" on a card calls `PATCH /api/tasks/:id` with `{ status: 'DONE' }`
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** tests + typecheck + lint → PASS.
- [ ] **Step 5:** Commit `feat(web): kanban board with drag between columns`.

### Task 10: Docker

**Files:**

- Create: `docker/api.Dockerfile`, `docker/api-entrypoint.sh`, `docker/web.Dockerfile`, `docker/nginx.conf`, `docker/docker-compose.dev.yml`, `.dockerignore` (repo root; ignores `**/node_modules`, `**/dist`, `**/.env`, `.git`, `.superpowers`)
- Modify: `docker/docker-compose.yml` (add `api`, `web`)

**Interfaces:**

- Compose `build: { context: .., dockerfile: docker/api.Dockerfile }` (and `docker/web.Dockerfile`) — context is the repo root so a Dockerfile in `docker/` can copy from `backend/` or `frontend/`. Each is multi-stage `node:20-alpine`: copy that app's own `package.json` + `package-lock.json` → `npm ci` → copy its source → build. No file in `backend/` or `frontend/` changes for Docker.
- API image: runs `api-entrypoint.sh` = `npx prisma migrate deploy && node dist/server.js`; `HEALTHCHECK` hits `/api/health`. Compose: `depends_on: db: condition: service_healthy`, env from `docker/.env` with `DATABASE_URL=postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@db:5432/${POSTGRES_DB}`, port `3000:3000`.
- Web image: `nginx:alpine` serving `dist`; `nginx.conf` has `location /api/ { proxy_pass http://api:3000; }` and SPA fallback `try_files $uri /index.html`. Port `8080:80`.
- Dev compose: api runs `npm run dev` in `/app` with `../backend` bind-mounted; web runs `vite --host` on 5173 with proxy target `http://api:3000` (read from `VITE_API_PROXY` env, default `http://localhost:3000`).

- [ ] **Step 1:** `cd docker && docker compose up --build -d`. Expected: all three containers healthy (`docker compose ps`).
- [ ] **Step 2:** `curl http://localhost:8080/api/health` → `{"status":"ok"}`; open http://localhost:8080, register, create and drag a task.
- [ ] **Step 3:** (in `docker/`) `docker compose down && docker compose up -d` — the task is still there (volume persists).
- [ ] **Step 4:** Commit `chore: docker images and compose setup`.

### Task 11: CI and GitHub Flow

**Files:**

- Create: `.github/workflows/ci.yml`, `.github/pull_request_template.md`

**Interfaces:**

- Triggers: `push` on all branches (`branches: ['**']`), `pull_request` to `main`. `concurrency` cancels older runs of the same ref.
- Jobs (all `ubuntu-latest`, Node 20, `npm ci` with npm cache keyed on `backend/package-lock.json` or `frontend/package-lock.json`; every backend step uses `defaults.run.working-directory: backend`, every frontend step `frontend`): `lint` (matrix over `backend`, `frontend`: `npm ci && npm run lint && npm run format:check`), `typecheck` (same matrix, `npm run typecheck`), `test-web` (in `frontend`: `npm test`), `test-api` with `services.postgres` (`postgres:16-alpine`, health-cmd `pg_isready`, port 5432) and env `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/schedule_test`, `JWT_SECRET=ci-secret` → in `backend`: `npm test` (its `pretest` runs migrations), `docker-build` (from repo root: `docker build -f docker/api.Dockerfile .` and `docker build -f docker/web.Dockerfile .`).
- PR template: summary, how to test, checklist (tests added, lint passes, README updated if needed).

- [ ] **Step 1:** Branch `chore/ci`, add the files, push. Expected: all five jobs green on GitHub Actions.
- [ ] **Step 2:** Prove it blocks: push a commit with a lint error → `lint` red; revert → green.
- [ ] **Step 3:** Open a PR to `main`; tell the user to turn on branch protection (README §7) selecting the five checks, since that needs their GitHub account.
- [ ] **Step 4:** Commit `ci: lint, typecheck, test and docker build on every push`.

---

## Branching for this build

Task 1 goes straight to `main`. Tasks 2–10 are done on `feature/app-v1` (one branch, one commit per task). Task 11 is `chore/ci`, merged first so `feature/app-v1`'s PR runs the full CI. Nothing is merged without the user.

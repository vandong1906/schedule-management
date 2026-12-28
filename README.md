# Schedule Management

A personal app for planning your time. You create tasks and drag them onto a
calendar, or to another day. Click a task to change its time.
Everything runs in Docker with one command.

**New here?** Read [System design and flows](docs/SYSTEM_DESIGN.md): how the parts work
together, with diagrams and exercises to try.

---

## 1. Features (first version)

| Feature         | Description                                                                                                                                           |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Create tasks    | Title, description, priority (low / medium / high, which sets the color), status, labels                                                              |
| Labels          | Any number of free-text labels per task (up to 10), e.g. `study`, `document`, `active`. Shown as badges, with suggestions from labels you already use |
| Filter by label | Tap label chips above the calendar or board to show only matching tasks                                                                               |
| Copy a task     | In the new task form, search your old tasks by title and pick one to fill the form. Its times move to today and its status starts at Todo             |
| Calendar view   | Day, week and month views                                                                                                                             |
| Drag and drop   | Drag a task from the **"Unscheduled" sidebar** onto the calendar to give it a time                                                                    |
| Move to a day   | Drag a task to another day; its times stay the same. Click it to change the times                                                                     |
| Board view      | A Kanban board (Todo / Doing / Done). Drag cards between columns to change status. Shows today, this week or all tasks                                |
| Edit and delete | Click a task to open a form for editing or deleting it                                                                                                |
| Login           | Simple email and password login, so your data stays private                                                                                           |
| Cat             | An animated cat walks in the header (click it for hearts) and another peeks over the "New task" button                                                |
| Mobile and PC   | Works on phones, tablets and computers (see "Mobile and PC" below)                                                                                    |

**Not in the first version** (can be added later): sharing with other people,
repeating tasks (for example "every Monday"), reminders by email or push
notification, a mobile app.

### What the screen looks like (sketch)

```
+--------------------------------------------------------------+
|  Schedule        [Calendar] [Board]          [+ New task]  ⏻ |
+---------------+----------------------------------------------+
| Unscheduled   |       Mon    Tue    Wed    Thu    Fri        |
|               | 08:00                                        |
| [ Read book ] | 09:00 [Gym ]        [Meeting]                |
| [ Pay bills ] | 10:00 [    ]                                 |
| [ Call mom  ] | 11:00        [Study Ts]                      |
|   ↑ drag me   | 12:00        [        ]                      |
|   onto the    | 13:00                                        |
|   calendar    |                                              |
+---------------+----------------------------------------------+
```

### Mobile and PC

The layout changes with the screen width (Tailwind breakpoints):

|                   | Phone (< 768px)                                                         | Tablet (768–1023px)                   | PC (≥ 1024px)              |
| ----------------- | ----------------------------------------------------------------------- | ------------------------------------- | -------------------------- |
| Navigation        | Bottom tab bar (Calendar / Board) + floating "+" button                 | Top bar                               | Top bar                    |
| Unscheduled tasks | Slide-up drawer (button "Unscheduled (3)")                              | Collapsible sidebar                   | Always-visible sidebar     |
| Calendar          | Day view by default, swipe or arrows to change day                      | Week view                             | Week view                  |
| Board             | One column at a time, tabs to switch (Todo / Doing / Done)              | Columns side by side, scroll sideways | Three columns side by side |
| Task form         | Full-screen sheet                                                       | Centered dialog                       | Centered dialog            |
| Drag and drop     | **Long-press** (about 0.3 s) then drag, so normal scrolling still works | Mouse or touch                        | Mouse                      |

On a phone, a task can also be moved without dragging: open it and change
its status or time in the form.

```
Phone                         PC
+------------------+          +-------------------------------------------+
| Schedule      ⏻  |          | Schedule  [Calendar][Board]  [+ New]   ⏻ |
| < Tue, Jan 5 >   |          +-----------+-------------------------------+
| 09:00 [Gym    ]  |          |Unscheduled|  Mon  Tue  Wed  Thu  Fri      |
| 10:00 [       ]  |          | [Read]    |  [Gym]     [Meet]             |
| 11:00 [Study  ]  |          | [Bills]   |       [Study]                 |
|                  |          |           |                               |
| [Unscheduled (3)]|          |           |                               |
|              (+) |          |           |                               |
| [Calendar][Board]|          |           |                               |
+------------------+          +-----------+-------------------------------+
```

---

## 2. Technology

| Part                 | Choice                                                          | Why                                                                                          |
| -------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Frontend             | **React 19 + TypeScript**, built with **Vite**                  | Fast development, typed code                                                                 |
| Calendar + drag/drop | **FullCalendar** (MIT, free plugins only)                       | Day/week/month views with drag and drop built in                                             |
| Board drag/drop      | **dnd-kit**                                                     | Modern, light drag-and-drop library for React                                                |
| UI components        | **shadcn/ui** (built on **Radix UI**) + **Tailwind CSS**        | Ready-made accessible components (buttons, dialogs, forms, drawers), easy to make responsive |
| Forms                | **React Hook Form** + **Zod**                                   | Simple forms with the same validation rules as the backend                                   |
| Icons                | **lucide-react**                                                | Clean icon set used by shadcn/ui                                                             |
| Routing              | **React Router**                                                | Pages: login, calendar, board                                                                |
| Data fetching        | **TanStack Query**                                              | Caching and automatic refresh after changes                                                  |
| Backend              | **Node.js 22 + TypeScript + Express**                           | Simple, well-known REST API                                                                  |
| Validation           | **Zod**                                                         | One schema checks the request data and gives types                                           |
| ORM                  | **Prisma**                                                      | Type-safe database access and easy migrations                                                |
| Database             | **PostgreSQL 16**                                               | Reliable and free                                                                            |
| Auth                 | **JWT** in an httpOnly cookie, passwords hashed with **bcrypt** | Simple and safe for a personal app                                                           |
| Containers           | **Docker + Docker Compose**                                     | One command starts everything                                                                |
| Lint / format        | **ESLint + Prettier**                                           | Same code style everywhere                                                                   |
| Tests (frontend)     | **Vitest + React Testing Library**                              | Fast, works with Vite                                                                        |
| Tests (backend)      | **Vitest + Supertest**, run against a real PostgreSQL           | Tests the real API and database together                                                     |
| CI                   | **GitHub Actions**                                              | Runs lint, type check and tests on every push                                                |

---

## 3. Folder structure

One Git repository with three independent folders. `backend/` and `frontend/` each have their own
`package.json`, lockfile, lint, TypeScript and Prettier settings. They do not share code or tooling.

```
schedule-management/
├── .github/
│   ├── workflows/
│   │   └── ci.yml              # Lint + typecheck + test on every push and PR
│   └── pull_request_template.md
├── backend/                    # Backend (Node.js + TypeScript), independent project
│   ├── prisma/
│   │   ├── schema.prisma       # Database tables
│   │   └── migrations/
│   ├── src/
│   │   ├── routes/             # HTTP routes (auth, tasks)
│   │   ├── services/           # Business logic
│   │   ├── middleware/         # Auth check, error handler
│   │   ├── schemas/            # Zod validation
│   │   ├── app.ts              # Express app (used by tests)
│   │   └── server.ts           # Starts the server
│   ├── tests/                  # API tests
│   ├── eslint.config.js
│   ├── tsconfig.json
│   ├── .prettierrc
│   ├── .env.example            # Only needed to run the API without Docker
│   └── package.json
├── frontend/                   # Frontend (React + TypeScript), independent project
│   ├── src/
│   │   ├── api/                # Calls to the backend
│   │   ├── components/ui/      # shadcn/ui base components
│   │   ├── components/         # Calendar, Board, TaskForm, Sidebar...
│   │   ├── pages/              # Login, Calendar, Board
│   │   ├── hooks/
│   │   └── main.tsx
│   ├── tests/
│   ├── eslint.config.js
│   ├── tsconfig.json
│   ├── .prettierrc
│   └── package.json
├── docker/                     # Everything needed to run the system in Docker
│   ├── docker-compose.yml      # db + api + web
│   ├── docker-compose.dev.yml  # Development mode with hot reload
│   ├── api.Dockerfile
│   ├── api-entrypoint.sh       # Runs migrations, then starts the API
│   ├── web.Dockerfile
│   ├── nginx.conf              # Serves the built app in Docker
│   └── .env.example            # Example settings (copy to docker/.env)
├── docker-compose.yml          # Runs docker/docker-compose.yml from the repo root
├── docker-compose.dev.yml      # Same, with hot reload
├── .dockerignore
├── .gitignore
└── README.md
```

---

## 3b. System design rules

These rules keep the code organized. Every Pull Request must follow them.

### Overall

```
Browser (React SPA)
   │  HTTPS, JSON, cookie "token"
   ▼
nginx (web container) ── /api/* ──► Express API (api container) ──► PostgreSQL (db container)
```

- The frontend and backend talk **only** through the REST API in section 5.
- Request and response shapes are checked with **Zod** on the backend.
- All dates are sent as ISO-8601 UTC strings. The browser shows them in the user's local time.

### Backend rules (layers)

```
routes/  →  services/  →  Prisma (db.ts)  →  PostgreSQL
   ↑            ↑
schemas/    middleware/
```

| Layer         | May do                                                                             | Must not do                        |
| ------------- | ---------------------------------------------------------------------------------- | ---------------------------------- |
| `routes/`     | Read the request, validate it with a Zod schema, call a service, send the response | Use Prisma, contain business rules |
| `services/`   | Business rules (time checks, ownership), use Prisma                                | Know about `req`/`res`             |
| `schemas/`    | Zod schemas for request bodies and queries                                         | Anything else                      |
| `middleware/` | Auth check, error handling                                                         | Business rules                     |

- Errors: throw `HttpError(status, message)`. One error handler turns every error into `{ "error": "..." }`.
- Every service function takes `userId` first, so a user can only touch their own data.
- Never send the password hash to the client.
- Every new route needs tests (Supertest + real database).

### Frontend rules

```
pages/  →  components/  →  hooks/  →  api/  →  fetch("/api/...")
```

| Folder           | Purpose                                                                                      |
| ---------------- | -------------------------------------------------------------------------------------------- |
| `pages/`         | One file per screen (route). Puts components together.                                       |
| `components/ui/` | shadcn/ui base components (Button, Dialog, Sheet, Input...). Do not put business logic here. |
| `components/`    | App components (CalendarView, Board, TaskForm...).                                           |
| `hooks/`         | TanStack Query hooks (`useTaskList`, `useUpdateTask`...). The only place that calls `api/`.  |
| `api/`           | Plain functions that call the backend. The only place that calls `fetch`.                    |
| `types.ts`       | Shared TypeScript types (`Task`, `User`...).                                                 |

- Server data lives in TanStack Query. No copying it into `useState`.
- Style with Tailwind classes, **mobile first** (write the phone style, then add `md:` and `lg:` for bigger screens).
- Use shadcn/ui components instead of writing new buttons and dialogs.
- Every component that changes data needs a test (Vitest + React Testing Library).

### Naming

- Files: components `PascalCase.tsx`, everything else `camelCase.ts`.
- Database tables and fields: `PascalCase` models, `camelCase` fields (Prisma default).
- API paths: lowercase, plural nouns (`/api/tasks`).

---

## 4. Database

```
User                         Task
-----------                  ----------------------------
id          (uuid)           id           (uuid)
email       (unique)         userId       → User.id
password    (hashed)         title
name                         description  (optional)
createdAt                    color
                             priority     LOW | MEDIUM | HIGH
                             status       TODO | DOING | DONE
                             labels       text[]  e.g. ["study","document"]
                             startAt      (empty = unscheduled)
                             endAt        (empty = unscheduled)
                             createdAt, updatedAt
```

Labels are stored as a PostgreSQL text array (`String[]` in Prisma): lowercase, trimmed,
1–30 characters each, no duplicates, at most 10 per task. Labels have no colors in
the first version.

A task with no `startAt` shows in the "Unscheduled" sidebar. Dropping it on the
calendar sets `startAt` and `endAt`.

---

## 5. API

All task routes need you to be logged in. You can only see your own tasks.

| Method | Path                             | What it does                                                                                          |
| ------ | -------------------------------- | ----------------------------------------------------------------------------------------------------- |
| POST   | `/api/auth/register`             | Create an account                                                                                     |
| POST   | `/api/auth/login`                | Log in                                                                                                |
| POST   | `/api/auth/logout`               | Log out                                                                                               |
| GET    | `/api/auth/me`                   | Who am I                                                                                              |
| GET    | `/api/tasks?from=&to=&labels=`   | List tasks (optional date range; `labels=study,document` keeps tasks with any of those labels)        |
| GET    | `/api/tasks?from=&to=&open=true` | For the board: also unfinished tasks that are unscheduled or overdue, and tasks finished since `from` |
| GET    | `/api/labels`                    | All labels you have used, A–Z (for suggestions and filter chips)                                      |
| GET    | `/api/tasks/unscheduled`         | Tasks without a time                                                                                  |
| GET    | `/api/tasks/search?q=`           | Up to 8 of your tasks whose title contains `q`, newest first (for copying an old task)                |
| POST   | `/api/tasks`                     | Create a task                                                                                         |
| PATCH  | `/api/tasks/:id`                 | Update a task (used by drag/drop, status change)                                                      |
| DELETE | `/api/tasks/:id`                 | Delete a task                                                                                         |
| GET    | `/api/health`                    | Health check (used by Docker)                                                                         |

---

## 6. Running it

### With Docker (recommended)

```bash
cp docker/.env.example docker/.env   # once; then edit the passwords/secrets
docker compose up
```

Run it from the repo root. Settings come from `docker/.env`. Images are rebuilt
automatically when the code changes. Add `-d` to run in the background, and use
`docker compose down` to stop (your data is kept).

If you change `POSTGRES_*` after the first start, the existing database keeps its
old user and password.

- App: http://localhost:8080
- API: http://localhost:3000/api
- Database: localhost:5432

Database migrations run automatically when the API container starts.

### Development mode (hot reload)

```bash
docker compose -f docker-compose.dev.yml up
```

The app is then at http://localhost:5173. After changing packages, add `-V` so the
containers pick up the new `node_modules`.

### Useful commands

Run these inside `backend/` or `frontend/` (each folder is its own project):

```bash
cd backend             # or: cd frontend
npm install            # install this project's packages
npm run lint           # check code style
npm run typecheck      # check TypeScript types
npm run test           # run this project's tests
                       # (backend tests need the db running; they use their own schedule_test database)
```

---

## 7. Git workflow: GitHub Flow

We use **GitHub Flow**. It is simple:

1. `main` is always working and ready to run.
2. For every change, create a new branch from `main`:
   ```bash
   git checkout main
   git pull
   git checkout -b feature/drag-drop-calendar
   ```
   Branch names: `feature/...`, `fix/...`, `chore/...`, `docs/...`
3. Commit often with clear messages, for example `feat: drag task onto calendar`.
4. Push the branch: `git push -u origin feature/drag-drop-calendar`
   → **GitHub Actions runs the checks automatically.**
5. Open a **Pull Request** to `main`.
6. When all checks are green (and after review), merge into `main`.
7. Delete the branch.

```
main  ──●────────────●─────────────●──────
         \          / (merge PR)  /
feature   ●──●──●──●             /
                                /
fix                     ●──●───●
```

### Protecting `main` (set once on GitHub)

Settings → Branches → Add rule for `main`:

- ✅ Require a pull request before merging
- ✅ Require status checks to pass (select the CI jobs below)
- ✅ Do not allow direct pushes

---

## 8. Automatic checks (CI)

File: `.github/workflows/ci.yml`

Runs **on every push to any branch** and **on every Pull Request to `main`**.

| Job            | What it does                                                                                                         |
| -------------- | -------------------------------------------------------------------------------------------------------------------- |
| `lint`         | ESLint + Prettier check on frontend and backend                                                                      |
| `typecheck`    | `tsc --noEmit` on frontend and backend                                                                               |
| `test-web`     | Frontend tests (Vitest)                                                                                              |
| `test-api`     | Starts a real **PostgreSQL** service container, runs Prisma migrations, then runs backend tests (Vitest + Supertest) |
| `docker-build` | Checks that both Docker images build                                                                                 |

If any job fails, the Pull Request cannot be merged.

Optional: a local **pre-commit hook** (Husky + lint-staged) runs lint and format
on changed files before each commit, so problems are caught before you push.

---

## 9. Tests planned

**Backend**

- Register, login, logout, wrong password
- Cannot access tasks without logging in
- Create / list / update / delete a task
- A user cannot see or change another user's task
- Validation: end time must be after start time, title required
- Date range filter returns the right tasks
- Labels are saved lowercase, trimmed, without duplicates; more than 10 is rejected
- Label filter returns tasks having any of the given labels
- `/api/labels` returns only your own labels

**Frontend**

- Login form works and shows errors
- Task form creates a task
- Calendar shows tasks in the right place
- Dragging to another day keeps the times and calls the update API
- Board moves a card to another status column
- Task form adds and removes labels; label chips filter the list
- Phone layout: bottom tab bar and drawer show on small screens, sidebar on large screens

---

## 10. Decisions

1. **Login:** yes, email and password login.
2. **ORM:** Prisma.
3. **Board view:** yes, Kanban board together with the calendar.
4. **GitHub:** https://github.com/vandong1906/schedule-management
5. **Labels:** free-text labels stored as an array on each task; no label colors for now.

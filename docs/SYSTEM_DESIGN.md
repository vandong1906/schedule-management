# System design and flows

How the app works, from a click in the browser to a row in the database.
Read sections 1–3 for the big picture, then follow one flow in section 4 with the
exercises in section 7.

## 1. What the system is about

A personal planner. You write down tasks, then decide **when** to do them (calendar)
and track **how far** they are (board). The calendar and the board show the same tasks.

The rules that shape the design:

| Rule                          | Meaning                                                         |
| ----------------------------- | --------------------------------------------------------------- |
| Your data is private          | Every request is checked, and you only ever see your own tasks  |
| A time is optional            | A task without a time is "unscheduled" and waits in the sidebar |
| One task, one day             | A task starts and ends on the same day, or takes the whole day  |
| Dragging changes the day only | The times stay the same. To change the times, click the task    |
| Priority decides the color    | High is red, Medium is orange, Low is green                     |

## 2. The big picture

```mermaid
flowchart LR
  user([You]) --> spa[Frontend<br/>React app in the browser]
  spa -->|"/api/... + login cookie"| proxy[Web server<br/>serves the app, forwards /api]
  proxy --> api[Backend<br/>Express API]
  api --> db[(PostgreSQL)]
```

There are three parts, and each has one job:

- **Frontend**: shows the screens and reacts to clicks and drags. It never talks to the database.
- **Backend**: checks who you are, checks the data, applies the rules.
- **Database**: keeps the data.

The browser only ever talks to **one address**. The web server sends everything that
starts with `/api` on to the backend. That is why the login cookie works without extra setup.

The same code runs in two places:

| Part       | On your computer (`docker compose up`)  | Online                                     |
| ---------- | --------------------------------------- | ------------------------------------------ |
| Web server | nginx, http://localhost:8080            | Vercel, forwards by `frontend/vercel.json` |
| Backend    | `api` container, port 3000              | Render, set up by `render.yaml`            |
| Database   | `db` container, data in volume `pgdata` | Render PostgreSQL                          |
| Settings   | `docker/.env`                           | Render dashboard                           |

The two databases are separate: a task made on your computer does not appear online.

## 3. Inside each part

### Frontend

```mermaid
flowchart LR
  pages[pages] --> components[components] --> hooks[hooks<br/>TanStack Query cache] --> apiFolder[api] --> fetch["fetch /api/..."]
```

- `hooks/` holds the only copy of the server data. The calendar, sidebar and board all read
  from it, so one change shows up everywhere.
- `api/` is the only place that calls `fetch`.

### Backend

```mermaid
flowchart LR
  req[Request] --> auth[middleware/auth<br/>who are you?] --> route[routes<br/>is the data valid?] --> service[services<br/>is it allowed?] --> prisma[Prisma] --> db[(PostgreSQL)]
  auth -. error .-> err[middleware/error]
  route -. error .-> err
  service -. error .-> err
  err --> res["{ error: message }"]
```

Each layer answers one question. If the answer is no, it throws an error, and one error
handler turns it into a reply:

| Status | When                                                       |
| ------ | ---------------------------------------------------------- |
| 400    | The data is wrong, for example the end is before the start |
| 401    | Not logged in, or wrong email or password                  |
| 404    | The task does not exist **or belongs to someone else**     |
| 409    | The email is already registered                            |

### Database

```mermaid
erDiagram
  User ||--o{ Task : owns
  User {
    uuid id
    string email "unique"
    string password "hashed"
    string name
  }
  Task {
    uuid id
    uuid userId
    string title
    enum priority "LOW, MEDIUM, HIGH"
    enum status "TODO, DOING, DONE"
    array labels
    datetime startAt "empty = unscheduled"
    datetime endAt "empty = unscheduled"
  }
```

- Times are stored in UTC. The browser converts them to your local time.
- There is no "all day" column. A task from midnight to midnight **is** an all-day task.
- The `color` column still exists, but the screens use the priority instead.

## 4. The main flows

### Log in

```mermaid
sequenceDiagram
  actor U as You
  participant F as Frontend
  participant B as Backend
  participant D as Database
  U->>F: email and password
  F->>B: POST /api/auth/login
  B->>D: find the user by email
  B->>B: compare the password with the stored hash
  B-->>F: user + cookie "token" (valid 7 days)
  F-->>U: opens the calendar
  Note over F,B: The browser now sends the cookie with every request
```

JavaScript cannot read the cookie (`httpOnly`), which makes it harder to steal. When you open
the app again, it asks `GET /api/auth/me` whether the cookie is still good. If not, you see
the login page.

### Open the calendar

The frontend sends two requests:

1. `GET /api/tasks?from=...&to=...` for the tasks in the visible days
2. `GET /api/tasks/unscheduled` for the sidebar

Going to another week changes `from` and `to`, so only the days you look at are loaded.

### Open the board

The board could grow to hundreds of cards, so it opens on **This week** and asks for
`GET /api/tasks?from=...&to=...&open=true`. The reply has:

- tasks planned for this week
- unfinished tasks without a time, and unfinished ones from earlier days (marked "Overdue")
- tasks marked Done and last changed this week

**Today** works the same way for one day. **All** loads every task. Each column shows 20 cards
and a "Show more" button.

### Drag a task to another day

```mermaid
sequenceDiagram
  actor U as You
  participant C as Calendar
  participant Q as Cache (hooks)
  participant B as Backend
  participant D as Database
  U->>C: drop the task on Thursday
  C->>C: new day, same times
  C->>Q: update the task
  Q-->>C: show it at once
  Q->>B: PATCH /api/tasks/:id
  B->>D: lock the row, check, save
  alt saved
    B-->>Q: the saved task
  else failed
    B-->>Q: error
    Q-->>C: put it back and show a message
  end
  Q->>B: load the lists again
```

The screen changes **before** the server answers, so it feels instant. This is called an
_optimistic update_. If saving fails, the task goes back to where it was.

What a drag does:

| From        | To                     | Result                        |
| ----------- | ---------------------- | ----------------------------- |
| Unscheduled | A time on the calendar | Starts there and lasts 1 hour |
| Unscheduled | A day (or "All day")   | Takes the whole day           |
| Calendar    | Another day            | Same times on the new day     |
| Calendar    | The same day           | Nothing changes               |
| Board       | Another column         | Only the status changes       |

### Life of a task

```mermaid
stateDiagram-v2
  [*] --> Unscheduled: create without a time
  [*] --> Scheduled: create with a time
  Unscheduled --> Scheduled: drop on the calendar
  Scheduled --> Scheduled: drag to another day
  Scheduled --> Unscheduled: clear the times in the form
  Unscheduled --> [*]: delete
  Scheduled --> [*]: delete
```

The status (Todo, Doing, Done) is separate. An unscheduled task can already be Done.

## 5. From code to online

```mermaid
flowchart LR
  branch[New branch] --> push[git push] --> ci{GitHub Actions<br/>lint, types, tests, Docker}
  ci -->|green| merge[Merge the pull request] --> main[main]
  ci -->|red| fix[Fix and push again] --> ci
  main --> vercel[Vercel<br/>frontend]
  main --> render[Render<br/>backend, runs migrations]
```

## 6. Why it is built this way

| Decision                            | Why                                                   | The price                                              |
| ----------------------------------- | ----------------------------------------------------- | ------------------------------------------------------ |
| Login token in an `httpOnly` cookie | Page scripts cannot read it                           | Logging out does not cancel a token someone has copied |
| Tasks of others return 404, not 403 | Does not reveal that the task exists                  | Slightly harder to debug                               |
| Optimistic updates                  | Dragging feels instant                                | Needs code to undo a failed save                       |
| Lock the row while updating         | Two updates at once cannot save an end before a start | A little more database work                            |
| Labels as a list on the task        | One table, simple queries                             | Renaming a label means changing every task             |
| Separate `backend/` and `frontend/` | Each can be built and hosted alone                    | Types are written twice                                |
| "One task, one day" in the frontend | The server does not know your time zone               | A direct API call can still break this rule            |
| Free hosting                        | Costs nothing                                         | The API sleeps, and the free database expires          |

## 7. Try it yourself

Start the app with `docker compose up`, open http://localhost:8080, press F12 and choose the
**Network** tab.

1. **See a login.** Log in and click the `login` request. Find `Set-Cookie: token=...` in the
   response headers.
2. **See an optimistic update.** In the Network tab, set the speed to "Slow 3G" and drag a task
   to another day. It moves at once, while the `PATCH` is still running.
3. **See an undo.** Run `docker compose stop api`, then drag a task to another day. The save fails,
   so the task goes back and a message appears. Run `docker compose start api` to continue.
   With the speed set to "Offline" it is different: the task stays, and is saved when you are
   back online.
4. **See the shared cache.** Change a priority on the board, then open the calendar. The color
   has changed there too.
5. **See the security check.** Open http://localhost:8080/api/tasks in a private window. You get
   `{"error":"Unauthorized"}`.
6. **See the data.** With the names from `docker/.env.example`:

   ```bash
   docker compose exec db psql -U schedule -d schedule -c 'SELECT title, priority, status, "startAt" FROM "Task";'
   ```

7. **See that data survives.** Run `docker compose down`, then `docker compose up`. Your tasks
   are still there, because they live in the `pgdata` volume. (`down -v` would delete them.)

## 8. Where to look in the code

| Question                            | File                                                                   |
| ----------------------------------- | ---------------------------------------------------------------------- |
| Which screens exist?                | `frontend/src/App.tsx`                                                 |
| What happens when I drop a task?    | `onDrop` and `onReceive` in `frontend/src/components/CalendarView.tsx` |
| How does the instant update work?   | `useUpdateTask` in `frontend/src/hooks/useTasks.ts`                    |
| How is a day or time calculated?    | `frontend/src/lib/datetime.ts`                                         |
| Which addresses does the API have?  | `backend/src/app.ts` and `backend/src/routes/`                         |
| Where are the task rules?           | `backend/src/services/task.ts`                                         |
| How is the login checked?           | `backend/src/middleware/auth.ts`, `backend/src/services/auth.ts`       |
| What do the tables look like?       | `backend/prisma/schema.prisma`                                         |
| How do the containers fit together? | `docker/docker-compose.yml`                                            |

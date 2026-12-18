# Time Tracker: Backend

Fastify + TypeScript REST API on Supabase (PostgreSQL, Auth, Storage, Realtime).

## Setup

Needs Node.js 22.12 or later.

1. In the Supabase SQL Editor, run the files in `supabase/migrations` in order, `001` to `008`.
2. In **Authentication > Hooks**, add a **Customize Access Token (JWT) Claims** hook with the
   Postgres function `public.custom_access_token_hook`.
3. In **Authentication > URL Configuration**, add `http://localhost:5173/reset-password` to the
   redirect URLs.
4. Copy `.env.example` to `.env` and fill in the values.
5. Install, seed and start:

```bash
npm install
npm run seed
npm run dev
```

The API runs on `http://localhost:3000`. Check it at `/health`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start with reload |
| `npm run build` / `npm start` | Compile and run |
| `npm test` | Run the tests (no Supabase needed) |
| `npm run typecheck` | Check types |
| `npm run seed` | Add test accounts, shifts and entries. Does nothing if shifts exist |

## Test accounts

| Role | Email | Password |
| --- | --- | --- |
| Manager | `manager@timetracker.test` | your `SEED_MANAGER_PASSWORD` |
| Employee | `employee@timetracker.test` | your `SEED_EMPLOYEE_PASSWORD` |

Four more employees share the employee password: `salma`, `karim`, `nour` and `hana`, all
`@timetracker.test`. They have late arrivals, overtime, missing breaks and a corrected entry.

## Structure

```
src/
  config/    environment variables, checked at startup
  plugins/   JWT check, manager guard, error handler
  modules/   one folder per resource: routes, schema (Zod), service
  lib/       shared helpers
supabase/    SQL migrations and seed script
tests/
```

## API

Every route except register, login, forgot-password and health needs `Authorization: Bearer <token>`.
Errors always look like `{ "statusCode": 409, "error": "ALREADY_CLOCKED_IN", "message": "..." }`.

All routes from the task are in place. These were added because the apps need them:

| Route | For |
| --- | --- |
| `GET /time-entries/today` | Clock screen: running entry, today's shift, break rules, server time |
| `GET /time-entries/my/days` | Hours and overtime per day in the history |
| `GET /time-entries/:id/changes` | Who corrected or approved an entry, with old and new values |
| `GET /employees`, `PATCH /employees/:id` | Shift planner, filters, weekly target |
| `POST /employees/me/avatar` | Profile picture |
| `GET /reports/dashboard`, `GET /reports/board` | KPI cards, who is clocked in |

## Decisions

- **The server sets the time.** Clock-in, clock-out and breaks use the database clock. The phone
  cannot send a time, and no role can write entries directly.
- **The database prevents double entries.** Unique indexes allow one running entry per person and
  one running break per entry, also when two requests arrive together. Exclusion constraints refuse
  entries, breaks and shifts that overlap.
- **Break rules:** 30 minutes after 6 hours of work, 45 after 9. A missing break is taken off the
  paid time, but never pushes it below the limit: 6 h 10 min without a break counts as 6 h. The
  result is saved at clock-out, so a later change of the rules does not change old hours.
- **Overtime is everything above the weekly target,** counted on the day on which the target was
  passed. Days, weeks and months therefore always add up to the same total.
- **Late** means more than 5 minutes after the planned start, on the first clock-in of a shift.
- **Corrections keep the old values,** need a note, and cannot be made on your own time. The same
  goes for approvals. Correcting an approved entry puts it back up for approval.
- **Two layers of access control.** The API checks the JWT role, then queries the database with the
  caller's own token, so RLS applies too. The service role key is used only by the seed script.
- **Days and weeks use Africa/Cairo,** and a week starts on Sunday. An entry belongs to the day on
  which it starts.
- **Each CSV export is also kept** in a private Storage bucket, exactly as it was downloaded.
- **Added columns:** `avatar_path`, `cancelled_at` on shifts, the saved break values and
  `approved_by` on entries, and the table `time_entry_changes`.

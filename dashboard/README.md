# Time Tracker: Dashboard

React, Vite, TypeScript and Tailwind CSS. Managers see who is working, check hours, plan shifts and
export reports.

## Setup

Needs Node.js 22.12 or later, a running backend, and the Supabase project of the backend.

1. Copy `.env.example` to `.env` and fill in the values.
2. Install and start:

```bash
npm install
npm run dev
```

Open `http://localhost:5173` and sign in with the manager account. The backend only accepts requests
from the address in its `DASHBOARD_URL`, so keep this port.

| Command | What it does |
| --- | --- |
| `npm run build` | Type-check and build to `dist` |
| `npm test` | Run the tests |
| `npm run lint` | Lint |

### Hosting

Any static host works. Send all paths to `/index.html`, then set the new address in two places:
`DASHBOARD_URL` of the backend, and the redirect URLs in Supabase (with `/reset-password`).

## Pages

- **Dashboard:** clocked in now, hours and overtime this week, late arrivals today, a live board of
  who is working, and the entries that wait for approval
- **Time entries:** filter by employee, date and status, correct times with a note, approve, and see
  who changed what
- **Shifts:** weekly planner, and the weekly target of each person
- **Reports:** hours per day, week or month, overtime, late arrivals, and CSV export
- **Reset password:** opened from the email, for employees and managers

The task has one page for shifts and reports. They are two pages here, so each has its own space.

## Structure

```
src/
  pages/       one file per route
  features/    logic and components: auth, live, entries, shifts, reports, employees
  api/         API client, queries and types
  components/  shared UI
  layouts/     sidebar and manager guard
  lib/         small helpers
tests/
```

## Decisions

- **Supabase is used for sign-in and live updates only.** All data goes through the backend, so the
  rules are in one place.
- **The role in the token decides what is shown, not what is allowed.** The API and row level
  security check every request.
- **A live event is a signal, not data.** When somebody clocks in, the page loads the numbers again,
  so the cards, the board and the lists always agree. Without Realtime it updates every minute.
- **All times are Cairo times,** also on a computer in another time zone.
- **A correction sends only what changed.** Times that were not touched keep their seconds, and the
  breaks are left alone unless the manager edits them.
- **Filters are in the address,** so a filtered view can be bookmarked.

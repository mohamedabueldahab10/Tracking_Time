# Time Tracker

Employees clock in, take breaks and clock out on their phone. Managers see who is working, correct
and approve the hours, plan shifts and export reports.

| Folder | What it is |
| --- | --- |
| [`mobile`](mobile) | Employee app: Expo, React Native, TypeScript |
| [`backend`](backend) | REST API: Fastify, TypeScript, Supabase |
| [`dashboard`](dashboard) | Manager dashboard: React, Vite, Tailwind CSS |

## Videos

- Walkthrough: (https://drive.google.com/file/d/1V95oNStIwfwbb8BKD2CND05pc_6wQwNb/view?usp=sharing)
- Strength Showcase, Dashboard: (https://drive.google.com/file/d/1xXlibsBXqMQDvscZ41zsQ-kNyNPV-dNk/view?usp=sharing)

## Try it

| What | Where |
| --- | --- |
| Dashboard | https://tracking-time-1-yhh6.onrender.com |
| Android app (APK) | https://drive.google.com/file/d/1qlz6m9QJ4EKg1e1i7pX9YnTRJ_62toQU/view?usp=sharing |
| API | https://tracking-time-e7i2.onrender.com/health |

The API runs on a free server that sleeps when nobody uses it. The first request can take a minute.

| Role | Email | Password |
| --- | --- | --- |
| Manager (dashboard) | `manager@timetracker.test` | manager1111 |
| Employee (app) | `employee@timetracker.test` | employee0000 |

To see it live: open the dashboard as the manager, then clock in on the phone as the employee. The
name appears on the board without a reload.

## Run it locally

Needs Node.js 22.13 or later and a Supabase project.

1. [`backend`](backend/README.md): run the SQL migrations, enable the access token hook, fill in
   `.env`, then `npm run seed` and `npm run dev`
2. [`dashboard`](dashboard/README.md): fill in `.env`, then `npm run dev`
3. [`mobile`](mobile/README.md): fill in `.env`, then `npx expo start`

Each folder has its own README and `.env.example`. The seed adds a manager, 5 employees, and 2 weeks
of shifts and entries with overtime, late arrivals, missing breaks and a correction.

## How it fits together

```
Mobile app ── "clock in" (no time sent) ──> API ──> clock_in() ──> time_entries, breaks
                                                                        │
Dashboard <── numbers from the API <── "something changed" <── Realtime ┘
```

- The database clock sets every time, so a wrong clock on the phone changes nothing.
- The database allows one running entry per person, also when two requests arrive together.
- A correction keeps the old values and needs a note. Nobody can correct or approve their own time.
- Access is checked twice: by the API and by row level security in the database.

## Rules

| Rule | Value |
| --- | --- |
| Break | 30 minutes after 6 hours of work, 45 after 9. Missing minutes are taken off |
| Overtime | Above the weekly target of the employee, 40 hours by default |
| Late | More than 5 minutes after the planned start |
| Week | Sunday to Saturday, Cairo time |

The decisions behind each part are in the README of its folder.

## Bonus features

- Live board of who is clocked in (Supabase Realtime)
- Reminders on the phone before a shift and before a break is due
- Dark and light theme in the app and the dashboard

## Tests

Run `npm test` in each folder. The tests cover the timer, break rules, reminders, access to protected
routes, the error format, corrections, night shifts and report periods.

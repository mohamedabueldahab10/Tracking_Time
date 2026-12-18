# Time Tracker: Mobile app

Expo SDK 58, React Native and TypeScript. Employees clock in and out, take breaks, and see their
shifts and hours.

## Setup

Needs Node.js 22.13 or later and a running backend.

```bash
npm install
cp .env.example .env
npx expo start
```

Open it with Expo Go on a phone. Set `EXPO_PUBLIC_API_URL` in `.env` to the address of the backend.

| Command | What it does |
| --- | --- |
| `npm test` | Tests for the timer, break rules, dial, reminders and weekly totals |
| `npm run typecheck` | Check types |
| `npm run lint` | Lint |

### Installable Android app

Set the address of the backend in `eas.json`, then run:

```bash
npx eas-cli@latest build --platform android --profile preview
```

### Supabase setting

Sign-in lasts as long as the Supabase access token, which is one hour by default. In the Supabase
project settings for JWT, set the access token expiry to `43200` (12 hours) to cover a shift.

## Structure

```
src/
  app/         screens (Expo Router): (auth), (tabs)
  features/    logic and components: auth, clock, shifts, history, profile, reminders
  api/         API client and types
  components/  shared UI
  theme/       colors, spacing, fonts
  lib/         small helpers
tests/
```

## Decisions

- **The server owns the time.** The phone sends "clock in", never a time. It keeps the difference
  between its own clock and the server's, so the timer is right even when the phone's clock is wrong.
- **The timer survives everything.** It is calculated from the start time, not counted. Closing the
  app, a restart or no network do not change it.
- **Clocking in needs a connection,** because only the server can say when it happened. Offline, the
  last state stays visible and the buttons are off.
- **The dial is the shift.** The circle runs from the planned start to the planned end. Work is
  teal, breaks are amber, and it grows when the work goes on longer.
- **The warning says what it costs.** The app uses the same calculation as the database, so the
  minutes in the warning are the minutes that are taken off.
- **Reminders are planned on the phone,** 15 minutes before a shift and before a break is due. They
  work without a network and are planned again after every change.
- **All times are Cairo time,** whatever time zone the phone uses.
- **The token is in Expo SecureStore.** When it expires, the app signs out by itself.

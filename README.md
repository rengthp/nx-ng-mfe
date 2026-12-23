# Playo

Playo is a sports discovery and court-booking web app built with Angular and
Nx Module Federation. Players can browse nearby games, explore sports, and
book an available court slot.

## What the app does

- **Discover:** Browse featured games in Bengaluru, filter by player level, and
  explore popular sports.
- **Book a court:** Choose an active badminton court, a one-hour time slot, and
  an available date. Availability is checked against the booking API.
- **Confirm a booking:** Enter a name, phone number, and email address to
  confirm the selected session. The confirmation page displays the booking
  reference and court details.
- **Sign in:** Use the demo sign-in form to continue to the app.

Sign in to manage bookings. The Express mock API issues a short-lived,
development-only bearer token; the app keeps the session in browser storage
and sends the token with protected API requests.

```text
Player:   demo@example.com / password123
Admin:    admin@example.com / admin123
```

Players are sent to their upcoming bookings. Administrators are sent to the
booking-management dashboard. Court discovery, availability, and booking
creation remain available without signing in.

## Run locally

Requirements: Node.js and npm.

Install dependencies:

```bash
npm install
```

Start the mock booking API in one terminal:

```bash
npm run dev:mock-server
```

Start Playo in another terminal:

```bash
npm run dev:playo
```

The Playo app is served at [http://localhost:4200](http://localhost:4200).
Nx starts its login, booking, player-dashboard, and admin-dashboard remotes
with the host.

The mock API runs on port `3000`.

The mock server keeps courts and bookings in memory, so changes are reset when
it restarts.

## Build

Build the Playo app:

```bash
npm run build:playo
```

Build the player dashboard separately with `npm run build:user-dashboard`.
The app shell is in `apps/playo`, sign-in is in `apps/login`, the player
dashboard is in `apps/user-dashboard`, the admin dashboard is in
`apps/dashboard`, and court booking is in `booking`.

The mock credentials and signing secret are for local development only and
must not be used as production authentication.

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

The sign-in flow is currently a frontend demo and is not connected to an
authentication service. Demo credentials:

```text
Email:    demo@example.com
Password: password123
```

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
Its login and booking remotes run on ports `4201` and `4203`; Nx starts these
development remotes with the app. The mock API runs on port `3000`.

The mock server keeps courts and bookings in memory, so changes are reset when
it restarts.

## Build

Build the Playo app:

```bash
npm run build:playo
```

The app shell is in `apps/playo`, the sign-in remote is in `apps/login`, and
the court-booking remote is in `booking`.

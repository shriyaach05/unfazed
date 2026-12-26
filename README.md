# Unfazed

A practice-management web app for therapists. A therapist gets a public profile, online booking, client records, session notes, payments and analytics in one place. Built as the major project for the Unlox Web Development Program.

**Live demo:** https://unfazed-bay.vercel.app
**API:** https://unfazed-iaw4.onrender.com

> The API runs on a free Render plan, so the first request after a quiet period can take about a minute.

## Features

- **Accounts:** therapist registration and login with JWT, a show/hide password toggle, and an auto-generated public profile link for each therapist.
- **Scheduling:** weekly availability, a public booking page with a date strip and time slots, and session outcomes (completed, no-show, cancelled). A cancelled future slot becomes bookable again.
- **Client management (CRM):** client list, intake form, and active/inactive status.
- **Payments:** payment records and invoices through a stub payment provider. No real payment gateway is connected.
- **Clinical documentation:** session notes in SOAP and DAP formats with a rich-text editor.
- **Subscription tiers:** Free, Pro and Premium. Limits and features are stored in the database, not in code, and a central entitlement service enforces them on the server. Locked features in the UI open an upgrade prompt.
- **Analytics:** revenue, sessions and no-show charts built with MongoDB aggregation queries. How far back you can look depends on your plan.
- **Chat and notifications:** in progress.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React, Vite, React Router, plain CSS, Lenis (smooth scrolling) |
| Backend | Node.js, Express |
| Database | MongoDB (Atlas in production) with Mongoose |
| Auth | JWT |
| Hosting | Vercel (frontend), Render (backend), MongoDB Atlas |

## Project structure

```
unfazed/
├── BACKEND/     Express API: models, controllers, routes, services
└── FRONTEND/    React app: pages, components, context, styles
```

## Run it locally

You need Node.js and a MongoDB instance (local or Atlas).

**Backend**
```bash
cd BACKEND
npm install
# create a .env file with your own values (see "Environment variables")
npm run dev
```

**Frontend**
```bash
cd FRONTEND
npm install
npm run dev
```

Optional: load demo clients, sessions and payments so the analytics page has data.
```bash
cd BACKEND
node scripts/seedAnalytics.js your-therapist-email@example.com
```

## Environment variables

Create `BACKEND/.env` and fill in your own values. Never commit this file.

```
PORT=
MONGO_URI=
JWT_SECRET=
```

Check `BACKEND/src` for any other variables your setup needs, and update this list to match.

## How the plans work

The three plans live in the `subscriptiontierconfigs` collection and are created on server start. To try it, change a limit such as `features.activeClients` in the database and reload the app. The new limit applies with no code change or redeploy. The server rejects over-limit requests with `403` and the code `UPGRADE_REQUIRED`, so the locked buttons in the UI are only a convenience.

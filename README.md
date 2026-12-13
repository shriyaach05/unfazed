# Unfazed: Frontend

A practice-management and booking platform for therapists, with a no-account booking flow for their clients. Built with React and Vite.

## Features

**For therapists**
- Public practice page with a shareable booking link
- Weekly availability, days off, session length and buffers
- Clients list with search, filters, intake forms and consent records
- Session notes (freeform, SOAP, DAP) with private or shared visibility
- Payments, session packages and PDF invoices
- Real-time chat with clients
- Analytics (revenue, active clients, no-show rate), gated by plan
- Subscription plans: Free, Pro and Premium

**For clients (no account needed)**
- Pick a day and time in their own timezone
- Pay at booking, or use a package credit
- Complete an intake form and consent
- Private portal with upcoming sessions, shared notes and chat

## Tech stack

React 19, React Router 7, Vite, Recharts, Tiptap, Socket.IO client. Plain CSS design system, no UI framework.

## Getting started

```bash
npm install
npm run dev
```

Create a `.env` file:

```
VITE_API_BASE_URL=http://localhost:5000/api
```

Use your backend's URL. The backend must be running, with the subscription tiers seeded (`ensureDefaultTiers()` in `server.js`).

```bash
npm run build     # production build in dist/
npm run preview   # serve the build locally
```

## Project structure

```
src/
  api/             API helpers
  components/
    common/        Icon, Brand, StatusPill, Orb, Reveal, Loading, PasswordInput
    layout/        AppShell (therapist sidebar), PublicLayout, AuthLayout, PageHeader, SiteFooter
    analytics/ chat/ notes/
  context/         AuthContext, UpgradeContext (plan-limit modal)
  hooks/           useEntitlement
  pages/
    Home.jsx       Landing page
    auth/          Login, Register
    client/        PublicProfile, BookingPage, IntakeForm, ClientPortal
    therapist/     Dashboard, Clients, ClientProfile, Schedule, Payments,
                   Analytics, Plans, Notes, Chat, Notifications
  index.css        Design tokens and all styles
```

## Routes

| Path | Page |
|---|---|
| `/` | Landing page |
| `/login`, `/register` | Auth |
| `/dashboard`, `/clients`, `/clients/:id`, `/schedule`, `/payments`, `/analytics`, `/plans`, `/notifications` | Therapist app (login required) |
| `/clients/:id/notes`, `/clients/:id/chat` | Notes and chat for one client |
| `/:slug` | Public therapist profile |
| `/:slug/book` | Booking page |
| `/:slug/intake/:token` | Client intake form |
| `/:slug/portal/:token` | Client portal |

## Design system

All styling lives in `src/index.css`.

- **Tokens:** colours, radii and shadows are CSS variables at the top of the file (`--brand`, `--paper`, `--ink`, and so on). Change the palette there.
- **Fonts:** Bricolage Grotesque (headings) and Figtree (body), loaded from Google Fonts by the first line of `index.css`.
- **Brand name and logo:** edit `src/components/common/Brand.jsx`.
- **Motion:** the home page has one entrance sequence and scroll reveals. Everything respects `prefers-reduced-motion`.
- **Responsive:** the layout adapts at 1020px (sidebar becomes a drawer), 900px and 640px.

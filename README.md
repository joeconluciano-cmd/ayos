# Ayos: IT helpdesk ticket tracker

A full-stack IT ticket tracker with logins, three user roles, and a live
dashboard. Built as a portfolio project by
[Joe Luciano](https://github.com/joeconluciano-cmd).

**Live demo: https://ayos-71h4.vercel.app** (use one of the demo accounts on the login page)

![Dashboard](docs/dashboard.webp)

## Features

- **Log in** with email and password, or one click on a demo account
- **Three roles**, enforced on the server:

  | | Employee | IT Tech | Admin |
  |---|:-:|:-:|:-:|
  | File tickets and reply | ✅ | ✅ | ✅ |
  | See tickets | own only | all | all |
  | Change status, priority, assignee | | ✅ | ✅ |
  | Write internal notes (hidden from employees) | | ✅ | ✅ |
  | Dashboard | | ✅ | ✅ |
  | Add users, change roles, deactivate | | | ✅ |

- **Tickets**: search (including by number, e.g. `AY-1042`), filter by status,
  priority, category and assignee, sort, and paginate. Filters live in the URL,
  so a view can be bookmarked or shared.
- **Ticket page**: one timeline of comments and changes (the audit trail),
  "Assign to me", internal notes, and a "Is it fixed?" prompt for the requester
  that closes or reopens the ticket
- **Dashboard**: active, unassigned, resolved this week (vs last week), median
  time to resolve, opened vs resolved per day, breakdowns by status and
  category, workload per tech, and a "Needs attention" list
- Dark and light themes, mobile layout, keyboard accessible, and every chart
  has a "Show data" table

## Demo accounts

All use the password **`demo1234`**.

| Role | Email |
|---|---|
| Employee | `employee@ayos.demo` |
| IT Tech | `tech@ayos.demo` |
| Admin | `admin@ayos.demo` |

Feel free to break things: the live demo resets itself every night at
midnight (Philippine time), so the next visitor starts clean.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Server Components, Server Actions) + TypeScript
- [PostgreSQL](https://www.postgresql.org) with [Prisma 7](https://www.prisma.io) (Prisma Postgres in production)
- Auth: `bcryptjs` password hashes + signed JWT session cookie ([jose](https://github.com/panva/jose)), checked in `src/proxy.ts` and again in every page and action
- [zod](https://zod.dev) for validating every form
- [Recharts](https://recharts.org) for charts, [Tailwind CSS v4](https://tailwindcss.com), [lucide](https://lucide.dev) icons

## How it works

```
Browser ──► src/proxy.ts            no valid session cookie? → /login
              │
              ▼
        Page (Server Component)     requireUser() / requireRole()  ← src/lib/auth.ts
              │                     reads data via src/lib/queries.ts, which
              │                     applies "employees see only their own tickets"
              ▼
        Form or button              calls a Server Action in src/lib/actions.ts:
                                    check permission → validate with zod →
                                    write to Postgres → log activity → refresh page
```

- Passwords are hashed with bcrypt; the session cookie is `httpOnly` and signed,
  so it can't be read by JavaScript or edited.
- Every action re-checks the user's role on the server; hiding a button is
  never the only protection.
- A ticket you're not allowed to see returns the same 404 as one that doesn't
  exist, so ticket numbers can't be probed.
- Internal notes are filtered out in the database query, so they never reach
  an employee's browser.
- A [Vercel Schedule](https://vercel.com/docs/schedules) (`vercel.json`) calls
  `/api/cron/reset-demo` every day at midnight, Asia/Manila time. The route only runs with Vercel's
  `CRON_SECRET`, then wipes the tables and re-seeds them in one transaction.

## Run it locally

You need Node.js 20+ and PostgreSQL.

```bash
npm install
cp .env.example .env      # then fill in DATABASE_URL and SESSION_SECRET
npm run db:migrate        # create the tables
npm run db:seed           # demo users and ~80 tickets
npm run dev
```

Open http://localhost:3000.

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Apply migrations, seed if empty, production build |
| `npm run db:reset` | Wipe all data and re-seed the demo |
| `npm run db:studio` | Browse the database in Prisma Studio |

## Deploy on Vercel (free)

1. Import this repo on [vercel.com/new](https://vercel.com/new).
2. Under **Optional Integrations**, add **Prisma Postgres** (free plan, region
   `iad1` to match Vercel's default). This sets `DATABASE_URL` automatically.
   Any Postgres works, for example Neon from **Storage → Create Database**.
3. In **Environment Variables**, add `SESSION_SECRET` with a random value of at
   least 32 characters (`openssl rand -base64 32`).
4. Optional, for the nightly demo reset: add `CRON_SECRET` too (another random
   value, at least 16 characters). Without it the reset job is refused and the
   data simply stays as visitors left it.
5. Deploy. The build creates the tables and seeds the demo data on the first deploy.

## Project structure

```
prisma/
  schema.prisma       tables: User, Ticket, Comment, Activity
  seed.ts             seeds an empty database on deploy
src/
  proxy.ts            login guard that runs before every page
  app/
    api/cron/         nightly demo reset (called by a Vercel Schedule)
    login/            login page
    (app)/            logged-in pages: dashboard, tickets, users
  components/         sidebar, badges, filters, charts
  lib/
    auth.ts           sessions + requireUser / requireRole
    permissions.ts    who may do what
    queries.ts        reads (with visibility rules)
    actions.ts        writes (Server Actions)
    stats.ts          dashboard numbers
    demo-seed.ts      the demo users and tickets
```

## Screenshots

| Tickets | Ticket |
|---|---|
| ![Ticket list](docs/tickets.webp) | ![Ticket detail](docs/ticket.webp) |

| Login | Mobile, light mode |
|---|---|
| ![Login](docs/login.webp) | <img src="docs/mobile.webp" alt="Mobile dashboard in light mode" width="260" /> |

# LeadPulse

A multi-tenant SaaS CRM & sales pipeline platform for agencies and sales teams. Track leads, manage deals, and close more with visual Kanban pipeline views, live analytics, and workspace isolation.

![LeadPulse](https://img.shields.io/badge/Built_with-Next.js_16-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue?style=flat-square&logo=typescript)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

**Live Demo:** [https://leadpulse-fidy.netlify.app](https://leadpulse-fidy.netlify.app)
**Repository:** [https://github.com/NagNikhil/LeadPulse](https://github.com/NagNikhil/LeadPulse)

## Features

- **Visual Pipeline** — Drag-and-drop Kanban board persisted directly to the database
- **Contacts & Companies** — Manage contacts, companies, and their relationships
- **Deal Tracking** — Full deal lifecycle with stage-change activity logging
- **Tasks & Notes** — Priority-based tasks linked to deals and notes linked to contacts
- **Live Analytics** — Real-time pipeline funnel, win rate, deal distribution, and top deals
- **Multi-Tenant Workspaces** — Isolated workspaces with NextAuth v5 JWT sessions
- **Protected Dashboard** — Server-side session verification redirecting unauthenticated users to `/login`
- **Auto-Provisioning** — Registration creates a user, workspace, subscription, and default 7-stage Sales Pipeline in a single transaction

## Tech Stack

- **Framework:** Next.js 16 (App Router, Webpack build)
- **Language:** TypeScript (strict)
- **Database:** libSQL / SQLite via Prisma 7 + `@prisma/adapter-libsql` (hosted on [Turso](https://turso.tech/) in production)
- **Auth:** NextAuth.js v5 (Auth.js) with JWT sessions
- **Validation:** Zod
- **Styling:** Tailwind CSS v4 + custom design tokens
- **Charts:** Recharts

## Getting Started (Local)

```bash
git clone https://github.com/NagNikhil/LeadPulse.git
cd LeadPulse
npm install
```

Create a `.env` file in the project root:

```env
DATABASE_URL="file:prisma/dev.db"
DATABASE_AUTH_TOKEN=""
AUTH_SECRET="replace-with-openssl-rand-base64-32"
AUTH_URL="http://localhost:3000"
AUTH_TRUST_HOST="true"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

Then push the schema, seed sample data, and start the dev server:

```bash
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Demo seed credentials:
- Email: `john@acmecorp.com`
- Password: `password123`

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start Next.js dev server (`next dev --webpack`) |
| `npm run build` | Generate Prisma Client and build production bundle (`prisma generate && next build --webpack`) |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run db:push` | Push Prisma schema to a local SQLite database |
| `npm run db:seed` | Seed sample data using `prisma/seed.ts` |

## Deploying to Netlify

1. **Create a remote libSQL database (e.g., [Turso](https://turso.tech/))**
   - Get your `DATABASE_URL` (`libsql://...`) and `DATABASE_AUTH_TOKEN`.
   - Because Prisma 7's `prisma db push` CLI does not accept `libsql://` URLs directly (`P1013`), generate SQL DDL and apply it to Turso:
     ```bash
     npx prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script > schema.sql
     # Apply schema.sql using Turso CLI (`turso db shell <db-name> < schema.sql`)
     # or `@libsql/client`'s executeMultiple()
     ```
2. **Connect the repository in Netlify**
   - [netlify.toml](netlify.toml) is preconfigured with `npm run build` and `@netlify/plugin-nextjs`.
   - Ensure `package-lock.json` is committed for reproducible installs.
3. **Configure environment variables in Netlify:**
   - `DATABASE_URL` — your Turso/libSQL URL
   - `DATABASE_AUTH_TOKEN` — your Turso auth token
   - `AUTH_SECRET` — random secret (`openssl rand -base64 32`)
   - `AUTH_URL` — your live site URL (`https://<site>.netlify.app`)
   - `AUTH_TRUST_HOST` — `true`
   - `NEXT_PUBLIC_APP_URL` — your live site URL (`https://<site>.netlify.app`)

## Application Routes

| Route | Description |
|-------|-------------|
| `/` | Landing page |
| `/login`, `/register` | Authentication pages |
| `/dashboard` | KPI overview, pipeline bar chart, stage breakdown, recent deals & open tasks |
| `/pipeline` | Drag-and-drop Kanban pipeline board |
| `/contacts` | Search, create, and delete contacts |
| `/companies` | Company directory with contact counts and deal value |
| `/deals` | Sortable deal table with create/delete |
| `/tasks` | Task list with completion toggle, filters, create/delete |
| `/notes` | Notes linked to contacts |
| `/analytics` | Real-time funnel, win rate, distribution pie chart, and top deals |
| `/settings` | Profile, workspace rename, notifications, and plan display |

## API Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | User registration (creates workspace, subscription, default pipeline & stages in a transaction) |
| GET/POST | `/api/auth/[...nextauth]` | NextAuth authentication |
| GET/PATCH | `/api/profile` | Current user profile & active workspace |
| GET/POST | `/api/workspaces` | List/create workspaces |
| PATCH | `/api/workspaces/[id]` | Rename workspace (OWNER/ADMIN only) |
| GET | `/api/pipelines` | Fetch pipelines with stages and deals (auto-provisions default if missing) |
| GET/POST | `/api/contacts` | List/create contacts |
| GET/PATCH/DELETE | `/api/contacts/[id]` | Read/update/delete contact |
| GET/POST | `/api/companies` | List/create companies |
| GET/PATCH/DELETE | `/api/companies/[id]` | Read/update/delete company |
| GET/POST | `/api/deals` | List/create deals |
| GET/PATCH/DELETE | `/api/deals/[id]` | Read/update/delete deal (logs stage change activity) |
| GET/POST | `/api/tasks` | List/create tasks |
| GET/PATCH/DELETE | `/api/tasks/[id]` | Read/update/delete task |
| GET/POST | `/api/notes` | List/create notes |
| PATCH/DELETE | `/api/notes/[id]` | Update/delete note |
| GET/POST | `/api/leads` | List/create leads |
| PATCH/DELETE | `/api/leads/[id]` | Update/delete lead |
| GET | `/api/activities` | Recent workspace activities |

## License

MIT

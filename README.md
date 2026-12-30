# LeadPulse

A multi-tenant SaaS CRM & sales pipeline platform for agencies and sales teams. Track leads, manage deals, and close more with visual Kanban pipeline views.

![LeadPulse](https://img.shields.io/badge/Built_with-Next.js_16-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue?style=flat-square&logo=typescript)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript (strict)
- **Database:** libSQL / SQLite via Prisma 7 + `@prisma/adapter-libsql` (Turso-ready for production)
- **Auth:** NextAuth.js v5 (Auth.js) with JWT sessions & protected dashboard layout
- **Validation:** Zod
- **Styling:** Tailwind CSS v4 + custom design tokens
- **Charts:** Recharts

## Getting Started (Local)

```bash
npm install
cp .env.example .env
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Demo seed credentials:
- Email: `john@acmecorp.com`
- Password: `password123`

## Deploying to Netlify

1. **Create a remote libSQL database (e.g., [Turso](https://turso.tech/))**
   - Get your `DATABASE_URL` (`libsql://...`) and `DATABASE_AUTH_TOKEN`.
   - Push the schema once from your machine:
     ```bash
     DATABASE_URL="libsql://..." DATABASE_AUTH_TOKEN="..." npx prisma db push
     ```
2. **Initialize Git and push to GitHub/GitLab/Bitbucket**
   ```bash
   git init
   git add .
   git commit -m "Initial LeadPulse release"
   ```
   (Ensure `package-lock.json` is committed for reproducible installs.)
3. **Connect the repository in Netlify** and configure these environment variables:
   - `DATABASE_URL` — your Turso/libSQL URL
   - `DATABASE_AUTH_TOKEN` — your Turso auth token
   - `AUTH_SECRET` — random secret (`openssl rand -base64 32`)
   - `AUTH_URL` — your live site URL (`https://<site>.netlify.app`)
   - `AUTH_TRUST_HOST` — `true`
   - `NEXT_PUBLIC_APP_URL` — your live site URL (`https://<site>.netlify.app`)

`netlify.toml` is preconfigured with `npm run build` and `@netlify/plugin-nextjs`.

## API Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | User registration (creates workspace, subscription, default pipeline & stages in a transaction) |
| GET/POST | `/api/auth/[...nextauth]` | NextAuth authentication |
| GET/PATCH | `/api/profile` | Current user profile & active workspace |
| GET/POST | `/api/workspaces` | List/create workspaces |
| PATCH | `/api/workspaces/[id]` | Rename workspace |
| GET/POST | `/api/pipelines` | Fetch pipelines with stages and deals (auto-provisions default if missing) |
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

# Savora OMS — Restaurant Order Management System (ROMS)

Final-year project web application: **Next.js + Supabase (Auth + PostgreSQL)** for a single restaurant.

Customer React Native app is out of scope here; use [`docs/MOBILE_API.md`](docs/MOBILE_API.md) for the shared API.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS v4 + shadcn/ui
- Supabase Auth + PostgreSQL + Realtime + **Storage** (menu images)
- Stripe (optional card payments)
- Resend (optional email)

## Roles (RBAC)

| Role | Portal |
|------|--------|
| `superadmin` | `/admin` (full + all user roles) |
| `admin` | `/admin` |
| `manager` | `/admin` (no admin/superadmin user deletes) |
| `waiter` | `/staff` |
| `kitchen` | `/kitchen` |
| `customer` | `/dashboard` + public menu |

## Setup

1. Create a Supabase project.
2. Run SQL in order (SQL Editor):
   - [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)
   - [`supabase/migrations/0002_storage.sql`](supabase/migrations/0002_storage.sql) — creates `menu-images` bucket
   - [`supabase/seed.sql`](supabase/seed.sql)
3. Copy `.env.example` → `.env.local` and fill keys (`SUPABASE_SERVICE_ROLE_KEY` required for uploads).
4. Install & seed demo users:

```bash
npm install
npm run seed:users
npm run dev
```

5. Open http://localhost:3000 — Admin → Menu → **Upload** images to Supabase Storage.

### Demo logins

Password: `Demo1234!`

- customer@demo.com  
- waiter@demo.com  
- kitchen@demo.com  
- manager@demo.com  
- admin@demo.com  
- superadmin@demo.com  

## Folder structure

```
src/app              # Pages + API routes
src/app/api/v1       # Mobile-ready REST envelope
src/features         # UI by domain
src/services         # Domain logic (Supabase)
src/lib/supabase     # Clients
src/lib/rbac         # Permissions
supabase/            # Migrations + seed
docs/MOBILE_API.md   # RN contract
```

## Scripts

- `npm run dev` — development server
- `npm run build` — production build
- `npm run seed:users` — create demo auth users

# FMAC — Equipment Management System

A full-stack web application for filmmaking club equipment management. Built with **Next.js 14**, **Supabase**, and **Tailwind CSS**. Deployable to **Vercel** in minutes.

---

## Features

- **Authentication** — Username/password login; two roles (Admin & User)
- **Equipment Management** — View, check out, and return equipment with purpose tracking
- **Real-time Updates** — Live equipment status via Supabase subscriptions
- **Activity Logs** — Full history of all checkouts and returns (admin-visible)
- **Announcements** — Admin can post club announcements; all members can view
- **Admin Panel** — Create/delete users, manage equipment, view logs, post announcements
- **Access Control** — Only the borrower (or admin) can return an item; double-booking prevented

---

## Project Structure

```
fmac/
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Root layout + fonts
│   │   ├── globals.css             # Tailwind + custom styles
│   │   ├── page.tsx                # Redirects → /dashboard
│   │   ├── auth/
│   │   │   └── login/page.tsx      # Login page
│   │   ├── dashboard/
│   │   │   ├── page.tsx            # Dashboard (server component)
│   │   │   └── DashboardClient.tsx # Equipment grid + realtime
│   │   ├── admin/
│   │   │   ├── page.tsx            # Admin (server component)
│   │   │   └── AdminClient.tsx     # Full admin panel UI
│   │   └── api/
│   │       ├── equipment/
│   │       │   ├── checkout/route.ts
│   │       │   └── return/route.ts
│   │       ├── admin/
│   │       │   ├── equipment/route.ts
│   │       │   └── users/route.ts
│   │       └── announcements/route.ts
│   ├── components/
│   │   ├── Nav.tsx                 # Top navigation bar
│   │   └── EquipmentCard.tsx       # Individual equipment card
│   ├── lib/
│   │   └── supabase/
│   │       ├── client.ts           # Browser Supabase client
│   │       └── server.ts           # Server + service role clients
│   ├── types/
│   │   └── index.ts                # TypeScript interfaces
│   └── middleware.ts               # Auth route protection
├── supabase/
│   └── schema.sql                  # Full DB schema + RLS policies
├── .env.local.example              # Env variables template
├── vercel.json                     # Vercel config
└── README.md
```

---

## Setup Instructions

### 1. Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) account (free tier works)
- A [Vercel](https://vercel.com) account (for deployment)

---

### 2. Supabase Setup

#### 2a. Create a new Supabase project

1. Go to [supabase.com](https://supabase.com) → New Project
2. Name it `fmac`, choose a region close to your users, set a database password

#### 2b. Run the database schema

1. In your Supabase dashboard, go to **SQL Editor**
2. Open `supabase/schema.sql` from this project
3. Paste the entire contents and click **Run**

This creates:
- `profiles` table (linked to Supabase auth users)
- `equipment` table
- `activity_logs` table
- `announcements` table
- `equipment_with_usernames` view
- `announcements_with_usernames` view
- Row Level Security (RLS) policies on all tables
- Realtime enabled on `equipment`

#### 2c. Create the first Admin user

You need to bootstrap one admin account manually:

1. Go to **Authentication → Users → Add user**
2. Set:
   - Email: `admin@fmac.internal`  *(the app uses `username@fmac.internal` format)*
   - Password: your chosen password
   - Auto Confirm User: **checked**
3. Copy the UUID of the newly created user
4. Go to **SQL Editor** and run:

```sql
insert into public.profiles (id, username, role)
values ('<paste-uuid-here>', 'admin', 'admin');
```

5. You can now log in at `/auth/login` with username `admin` and your chosen password
6. Use the Admin Panel to create all other user accounts

---

### 3. Environment Variables

Copy `.env.local.example` to `.env.local`:

```bash
cp .env.local.example .env.local
```

Fill in the values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Where to find these:**

| Variable | Location in Supabase |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Settings → API → Project API keys → `anon public` |
| `SUPABASE_SERVICE_ROLE_KEY` | Settings → API → Project API keys → `service_role` ⚠️ Keep secret! |

> ⚠️ **Never commit `.env.local` to git.** The `service_role` key has full database access and bypasses RLS. It's only used server-side for admin user creation.

---

### 4. Local Development

```bash
# Install dependencies
npm install

# Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You'll be redirected to the login page.

---

### 5. Deployment to Vercel

#### Option A: Vercel CLI

```bash
npm install -g vercel
vercel
```

Follow the prompts, then add environment variables:

```bash
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
vercel env add SUPABASE_SERVICE_ROLE_KEY
```

Then deploy:

```bash
vercel --prod
```

#### Option B: Vercel Dashboard (recommended)

1. Push your code to a GitHub repository
2. Go to [vercel.com](https://vercel.com) → New Project → Import your repo
3. In the **Environment Variables** section, add all three variables from `.env.local`
4. Click **Deploy**

Vercel will auto-deploy on every push to `main`.

---

## How It Works

### Authentication Flow

- Users log in with `username` + `password`
- The app converts username → email format (`username@fmac.internal`) for Supabase Auth
- A `profiles` table stores the username and role separately
- Middleware (`src/middleware.ts`) protects all routes and redirects unauthenticated users to login

### User Creation

Only admins can create new accounts. The Admin Panel calls `/api/admin/users` which:
1. Uses the **service role key** (server-side only) to create a Supabase Auth user
2. Inserts a matching `profiles` row with the chosen role
3. If profile creation fails, it rolls back the auth user

### Equipment Checkout / Return

- **Checkout**: API checks `status === 'available'` before updating (prevents double-booking)
- **Return**: API verifies `checked_out_by === current_user` OR user is admin
- All actions are logged to `activity_logs`

### Real-time Updates

The dashboard subscribes to `postgres_changes` on the `equipment` table via Supabase Realtime. When any user checks out or returns equipment, all connected dashboards update instantly.

---

## Security Notes

- Passwords are hashed by Supabase Auth (bcrypt) — never stored as plaintext
- RLS policies enforce read/write rules at the database level
- The service role key is only used in server-side API routes (never exposed to the browser)
- Admin-only routes check role in both the API handler and the database policy
- Middleware enforces authentication on all app routes

---

## Customization

### Adding Equipment Categories

Edit the `CATEGORIES` array in:
- `src/app/admin/AdminClient.tsx`
- `src/app/dashboard/DashboardClient.tsx`
- `src/components/EquipmentCard.tsx`
- `supabase/schema.sql` (update the `check` constraint on `equipment.category`)

### Changing the Brand Name

Search for `FMAC` across the codebase and replace as needed.

---

## Tech Stack

| Layer | Tech |
|---|---|
| Framework | Next.js 14 (App Router) |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth |
| Realtime | Supabase Realtime (websockets) |
| Styling | Tailwind CSS |
| Icons | Lucide React |
| Hosting | Vercel |
| Language | TypeScript |

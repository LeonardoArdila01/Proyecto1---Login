# MesaOps (`Proyecto1`)

> Multi-tenant helpdesk & operations platform (**MesaOps**) built with **Next.js 16**, **TypeScript**, **Better Auth**, **PostgreSQL (Neon)**, and **Resend**. Features seasonal interactive auth, email verification, active session management, RBAC roles, and transactional ticket audit logs.

**Live Demo:** https://proyecto1-eight-delta.vercel.app

---

## Key Features

### Authentication & Interactive Seasonal Access
- **Seasonal Interactive Auth UI:** Access pages (`/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password`) automatically adapt their color palette, background canvas particles, and reactive SVG mascot to the current date (Christmas, New Year, Valentine's Day, Amor y Amistad, Halloween, Winter, Spring, Summer, and Autumn).
- **Email & Password with Mandatory Verification:** Powered by **Better Auth** + **Resend** (`requireEmailVerification: true`), including password reset flows.
- **Active Session Management (`/profile`):** Lists active sessions/devices (`ipAddress`, `userAgent`, timestamps) without exposing raw session tokens to the client, with single-device and bulk remote session revocation.
- **Global Admin Panel (`/admin`):** Role management (`user` / `admin`), account suspension (ban/unban), and cascade user deletion.

### Multi-Tenant Helpdesk & Operations (`MesaOps`)
- **Organizations & Invitations (`/organization`, `/accept-invitation/[id]`):** Multi-tenant workspace isolation via Better Auth's `organization` plugin.
- **Role-Based Access Control (RBAC):** Four custom operational roles defined in `lib/permissions.ts`:
  - `owner` (*Jefe de Operaciones*): Full organization, member, ticket, and deletion control.
  - `coordinator` (*Coordinador*): Views all tickets, updates priorities, assigns technicians, and invites members.
  - `technician` (*Técnico*): Works on assigned or unassigned queue tickets, updates status, and posts public/internal notes.
  - `viewer` (*Supervisor / Lectura*): Read-only access to metrics and public ticket history, plus ticket creation.
- **Tickets Board (`/dashboard`):** KPI summary cards, multi-criteria SQL filtering (search query, status, priority, category, scope), and role-aware actions.
- **Unified Timeline & Transactional Audit Log (`/dashboard/tickets/[id]`):** PostgreSQL transactions (`BEGIN` / `SELECT ... FOR UPDATE` / `COMMIT`) atomically record `created`, `status_changed`, `priority_changed`, and `assigned` events in `ticket_activity`, unified chronologically with public/internal comments (`ticket_comment`).
- **Assignment Notifications:** Dispatches transactional email alerts via Resend when a ticket is assigned to a team member.

---

## Tech Stack

- **Framework:** Next.js 16.5.1 (App Router, `cacheComponents`, `proxy.ts`), React 19, TypeScript
- **Authentication:** Better Auth (`admin` & `organization` plugins, cookie cache)
- **Database:** PostgreSQL (Neon) via `pg` connection pool + `@vercel/functions`
- **Email:** Resend (`resend`)
- **Styling:** Tailwind CSS v4
- **Deployment & Telemetry:** Vercel + `@vercel/functions` custom `metric()`

---

## Project Structure

```text
├── app/
│   ├── actions/                # Server Actions (tickets, sessions)
│   ├── admin/                  # Global admin panel
│   ├── api/auth/[...all]/      # Better Auth HTTP route handler
│   ├── dashboard/              # Tickets board & ticket detail timeline ([id])
│   ├── organization/           # Multi-tenant organization & invitations
│   ├── profile/                # Profile settings & active sessions manager
│   ├── sign-in/, sign-up/      # Seasonal interactive auth pages
│   ├── forgot-password/, reset-password/
│   ├── globals.css             # Mesh gradients, glassmorphism & seasonal styles
│   └── layout.tsx              # Root layout & fonts
├── components/                 # Client Components (forms, mascot, particles, boards)
├── db/
│   └── schema.sql              # App tables (ticket, ticket_comment, ticket_activity)
├── lib/
│   ├── auth.ts                 # Better Auth server configuration
│   ├── auth-client.ts          # Better Auth browser client
│   ├── db.ts                   # PostgreSQL pool + attachDatabasePool
│   ├── email.ts                # Resend email helper
│   ├── permissions.ts          # RBAC roles & permission checks
│   ├── seasons.ts              # Seasonal themes & date resolver
│   ├── session.ts              # Server session & active organization helpers
│   ├── ticket-types.ts         # Shared ticket types & labels
│   └── tickets.ts              # Parameterized SQL queries & audit transactions
└── proxy.ts                    # Lightweight session-cookie route guard
```

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables** in `.env.local`:
   ```env
   DATABASE_URL="postgresql://..."
   BETTER_AUTH_SECRET="your-random-secret"
   BETTER_AUTH_URL="http://localhost:3000"
   RESEND_API_KEY="re_..."
   EMAIL_FROM="Proyecto1 <onboarding@resend.dev>"
   ```

3. **Run database schema & start dev server:**
   Apply `db/schema.sql` (alongside Better Auth tables) to your PostgreSQL instance, then run:
   ```bash
   npm run dev
   ```

4. **Quality checks:**
   ```bash
   npm run lint
   npx tsc --noEmit
   npm run build
   ```

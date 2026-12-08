# IT Helpdesk & Ticket Management

This project is a full-stack IT helpdesk application built with Next.js, TypeScript, Tailwind CSS, Prisma, and PostgreSQL.

The project now includes the database foundation and server-side Auth0 authentication. Ticket workflows and the rest of the helpdesk UI will be added next.

## Prerequisites

- Node.js 20.19+ (or a newer supported Node.js version)
- npm
- PostgreSQL 14+ running locally or hosted by a provider
- A PostgreSQL database and its connection string

## Database setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your local environment file from the template:

   ```bash
   copy .env.example .env
   ```

   On macOS or Linux, use `cp .env.example .env` instead.

3. Open `.env` and replace the `DATABASE_URL` placeholder with your real PostgreSQL connection string. Keep `.env` private; it is ignored by Git.

4. Create and apply the first database migration:

   ```bash
   npx prisma migrate dev --name init
   ```

   This creates the tables, enums, indexes, and foreign-key rules from `prisma/schema.prisma`, and saves the migration under `prisma/migrations`.

5. Generate the typed Prisma Client (normally done automatically by the migration command):

   ```bash
   npx prisma generate
   ```

6. Insert the starter categories. This command is safe to run more than once:

   ```bash
   npm run db:seed
   ```

7. Start the Next.js development server:

   ```bash
   npm run dev
   ```

   Then open <http://localhost:3000>.

## Auth0 setup

The app uses the official `@auth0/nextjs-auth0` SDK (v4) with Auth0-hosted login. Auth0 handles the login screen and OAuth exchange. Next.js stores the resulting session in an encrypted, `httpOnly` cookie; the Auth0 client secret and session secret are only read by server-side code.

1. Create a **Regular Web Application** in the Auth0 Dashboard.

2. Add these values to `.env`:

   ```env
   AUTH0_DOMAIN="your-tenant.us.auth0.com"
   AUTH0_CLIENT_ID="your-auth0-client-id"
   AUTH0_CLIENT_SECRET="your-auth0-client-secret"
   AUTH0_SECRET="a-64-character-hex-secret"
   APP_BASE_URL="http://localhost:3000"
   ADMIN_EMAIL="admin@example.com"
   ```

   Generate a suitable `AUTH0_SECRET` with `openssl rand -hex 32`.

3. In the Auth0 Application settings, use these local URLs:

   - **Allowed Callback URLs:** `http://localhost:3000/auth/callback`
   - **Allowed Logout URLs:** `http://localhost:3000`
   - **Allowed Web Origins:** `http://localhost:3000`

   These are the exact callback, logout, and web-origin URLs used by this project when `APP_BASE_URL` is `http://localhost:3000`.

4. Start the app and select **Log in with Auth0**:

   ```bash
   npm run dev
   ```

### How login works

1. The home page links to `/auth/login`.
2. The Auth0 SDK redirects the browser to the Auth0-hosted login page.
3. After login, Auth0 redirects to `/auth/callback`.
4. The SDK validates the OAuth response and stores an encrypted session in an `httpOnly` cookie. Browser JavaScript cannot read the cookie or the client secret.
5. `getCurrentUser()` reads the server-side Auth0 session, finds or creates the matching database `User` using the Auth0 `sub` value, and uses the database role. A first login gets `EMPLOYEE`, except an email matching `ADMIN_EMAIL`, which gets `ADMIN`.
6. Inactive database users are rejected with `403`. The `/api/me` endpoint returns `401` when no session exists and otherwise returns only the database user identity and role.
7. `/auth/logout` clears the local session and logs the user out through Auth0 before returning to the app.

Next.js 16 calls the request boundary `proxy.ts`; this project keeps it in `src/proxy.ts` because the app uses `src/app`. It mounts Auth0's routes and redirects unauthenticated non-public pages to login. The root page remains public so it can show the login button, while APIs perform their own JSON authentication checks.

## Important files

- `prisma/schema.prisma` describes the PostgreSQL tables, enums, relationships, delete protection, and indexes.
- `prisma.config.ts` tells Prisma where the schema and migrations live, and reads `DATABASE_URL` from `.env`.
- `prisma/seed.ts` inserts the five default ticket categories with idempotent upserts.
- `src/lib/db.ts` exports one reusable Prisma Client instance for the Next.js server runtime.
- `src/lib/auth0.ts` creates the server-only Auth0 SDK client from environment variables.
- `src/lib/auth.ts` maps an Auth0 session to the database user and provides `getCurrentUser()`, `requireUser()`, and `requireRole()`.
- `src/lib/errors.ts` provides the consistent `{ error: { code, message, details? } }` API error format.
- `src/proxy.ts` mounts Auth0's login/logout/callback routes and protects future page routes.
- `src/app/api/me/route.ts` returns the current database user's id, name, email, and role.
- `.env.example` documents the required database and future Auth0 variable names without containing real credentials.
- `prisma/migrations` stores the version-controlled SQL migrations after you run the migration command.

## Useful commands

```bash
npx prisma validate       # Check the Prisma schema and config
npx prisma format         # Format the Prisma schema
npx prisma migrate status # See which migrations are applied
npx prisma studio         # Open a browser database viewer
npm run lint              # Check the application code
npm run build             # Build the Next.js application
```

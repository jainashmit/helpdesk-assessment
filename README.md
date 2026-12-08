# IT Helpdesk & Ticket Management

This project is a full-stack IT helpdesk application built with Next.js, TypeScript, Tailwind CSS, Prisma, and PostgreSQL.

The current step sets up the database foundation only. The user interface, authentication, ticket workflows, and API features will be added later.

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

## Important files

- `prisma/schema.prisma` describes the PostgreSQL tables, enums, relationships, delete protection, and indexes.
- `prisma.config.ts` tells Prisma where the schema and migrations live, and reads `DATABASE_URL` from `.env`.
- `prisma/seed.ts` inserts the five default ticket categories with idempotent upserts.
- `src/lib/db.ts` exports one reusable Prisma Client instance for the Next.js server runtime.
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

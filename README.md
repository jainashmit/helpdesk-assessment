# IT Helpdesk & Ticket Management

This repository contains a full-stack IT helpdesk and ticket-management application. A reviewer can sign in through Auth0, create tickets, assign work, follow status changes, add comments, inspect history, and manage users and categories according to their database-backed role.

The application is designed for per-user data: pages and APIs always use the authenticated server session and never trust a user ID or role sent by the browser.

**Live demo:** [https://helpdesk-assessment.vercel.app](https://helpdesk-assessment.vercel.app)

Demo logins are provided privately by the author in a separate document; this repository contains no credentials.

## What each role can do

| Role | Main capabilities |
| --- | --- |
| Admin | Everything a manager can do; manage users at /admin/users; change roles and active state; manage categories at /admin/categories; assign and reassign tickets; view all tickets; escalate and clear escalations. |
| IT Support Agent | Create tickets; view assigned and unassigned tickets; take an unassigned ticket; edit work-queue tickets; move assigned tickets through the workflow; add public comments and internal notes; escalate tickets. Agents cannot assign tickets. |
| Employee | Create tickets; view and edit tickets they created while NEW or OPEN; add public comments; see public comments; close or reopen their own resolved tickets under the workflow rules. Employees cannot assign or use internal notes. |
| Manager | View and edit all tickets; assign and reassign tickets to active agents; move tickets through allowed transitions; add internal notes; escalate or clear escalations; list users through the user API. User role changes and category management remain admin-only. |

## Main features

- Auth0-hosted login and logout with an encrypted server-side httpOnly session cookie.
- Database roles: ADMIN, MANAGER, AGENT, and EMPLOYEE.
- Ticket numbers such as HD-0001 and priority-based due dates.
- Server-side pagination, sorting, searching, filters, overdue detection, and escalation.
- Ticket lifecycle: NEW, OPEN, IN_PROGRESS, ON_HOLD, RESOLVED, and CLOSED.
- Public comments, staff-only internal notes, and chronological activity history.
- Dashboard metrics scoped to the signed-in user's visibility.
- Admin screens for users and categories.
- Light, dark, and system theme choices using shared design tokens.
- Vitest tests, LCOV coverage, and SonarQube Cloud analysis.

## Tech stack and architecture

- Next.js 16.5.1 App Router and Route Handlers.
- React 19.3.1 and TypeScript.
- Tailwind CSS 4.3.3.
- Auth0 SDK @auth0/nextjs-auth0 for server-side authentication.
- Prisma 7.10.1 with PostgreSQL and @prisma/adapter-pg.
- Zod for request validation.
- Vitest and @vitest/coverage-v8 for tests and LCOV coverage.
- Official SonarSource @sonar/scan for SonarQube Cloud analysis.

The browser talks to Next.js pages and JSON Route Handlers. Both call src/services for business rules, which call src/data for Prisma queries. src/lib/auth.ts maps the Auth0 session to the local User record, while src/lib/permissions.ts and src/lib/workflow.ts enforce server-side permissions and status transitions.

Read the request flow and diagrams in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Read every JSON endpoint in [docs/API.md](docs/API.md). Visual rules are in [docs/UI_GUIDELINES.md](docs/UI_GUIDELINES.md).

## Prerequisites

- Node.js 20.19 or newer to run the application.
- Node.js 22.12 or newer only when running the SonarQube scan; Node.js 24 works too.
- npm.
- A PostgreSQL database. [Neon](https://neon.tech) is a suitable hosted option.
- An Auth0 account with permission to create a Regular Web Application and users.
- A SonarQube Cloud project and organization if analysis is required.

## Quick start

Clone this repository using the `git clone` command from your Git provider, then open a terminal in the cloned folder.

Install the dependencies:

~~~bash
npm install
~~~

Create the local environment file.

Windows PowerShell:

~~~powershell
Copy-Item .env.example .env
~~~

macOS or Linux:

~~~bash
cp .env.example .env
~~~

Open .env and replace every placeholder with your own local value.

### Create the database (Neon)

1. Create a project in [Neon](https://neon.tech).
2. Click **Connect**.
3. Turn **Connection pooling** **OFF**.
4. Make sure the database password is visible, then copy the connection string.
5. Put that connection string in DATABASE_URL in .env.
6. At the end of the connection string, use sslmode=verify-full. If Neon supplied sslmode=require, replace it with sslmode=verify-full to avoid the Node SSL warning.

For local runs, use the direct Neon connection string. The host must not contain -pooler.

Then create the database schema and starter categories:

~~~bash
npx prisma validate
npx prisma generate
npx prisma migrate deploy
npm run db:seed
~~~

The first migration is versioned at [prisma/migrations/20261208084958_init/migration.sql](prisma/migrations/20261208084958_init/migration.sql). For a later schema change, use:

~~~bash
npx prisma migrate dev --name describe-your-change
~~~

The seed command in [prisma/seed.ts](prisma/seed.ts) inserts Hardware, Software, Network, Access, and Other with idempotent upserts, so it is safe to run again.

## Environment variables

.env.example contains placeholder values only. The local .env file is ignored by Git.

| Name | Required? | Meaning | Placeholder example |
| --- | --- | --- | --- |
| DATABASE_URL | Yes | PostgreSQL connection string used by Prisma and the server pool. | postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public |
| NODE_ENV | Optional | Runtime mode; Next.js normally sets this automatically. | development |
| AUTH0_SECRET | Yes | Secret used by the Auth0 SDK to encrypt the server session. | replace-with-a-long-random-secret |
| AUTH0_DOMAIN | Yes | Auth0 tenant domain without https://. | your-tenant.us.auth0.com |
| AUTH0_CLIENT_ID | Yes | Client ID of the Auth0 Regular Web Application. | your-auth0-client-id |
| AUTH0_CLIENT_SECRET | Yes | Client secret of the Auth0 Regular Web Application; server-only. | your-auth0-client-secret |
| APP_BASE_URL | Yes | Exact public base URL for this deployment. | http://localhost:3000 |
| ADMIN_EMAIL | Yes | Email whose first login creates the local user as ADMIN. | admin@example.com |
| AUTH0_AUDIENCE | Optional | Auth0 API audience, only when one is configured. | https://your-api.example.com |
| AUTH0_SCOPE | Optional | Auth0 scopes; the default is openid profile email. | openid profile email |
| SONAR_TOKEN | Required for SonarQube | Token used only by npm run sonar. | your-sonarcloud-token |
| SONAR_ORGANIZATION | Required for SonarQube | SonarQube Cloud organization key. | your-sonarcloud-organization-key |
| SONAR_HOST_URL | Optional for SonarQube | SonarQube host; the project is configured for https://sonarcloud.io. | https://sonarcloud.io |

The application reads these names in src/lib/auth0.ts, src/lib/auth.ts, src/lib/db.ts, prisma/seed.ts, and sonar-project.properties.

## Complete Auth0 setup

The application uses Auth0 Universal Login through the official server-side SDK. There is no login form or client-side token storage in this repository.

### Create the application

1. Sign in to the [Auth0 Dashboard](https://manage.auth0.com/).
2. In the left navigation, choose Applications, then Applications.
3. Click Create Application.
4. Enter a name such as Helpdesk Local.
5. Select Regular Web Applications. Do not select Single Page Application; this project keeps the session on the server.
6. Click Create.
7. Open the new application and choose its Settings tab.
8. In Basic Information, copy Client ID and Client Secret into the matching .env variables. Keep the client secret server-side.
9. Copy the Domain shown in Basic Information, without https://, into AUTH0_DOMAIN. It normally looks like your-tenant.us.auth0.com.
10. Scroll to Application URIs, enter the local values below, and click Save Changes.

### Local Auth0 URLs

| Auth0 field | Local value |
| --- | --- |
| Allowed Callback URLs | http://localhost:3000/auth/callback |
| Allowed Logout URLs | http://localhost:3000 |
| Allowed Web Origins | http://localhost:3000 |

### Deployed Auth0 URLs

Add these deployed values next to the localhost values in the same Auth0 Application URIs fields, separated by commas.

| Auth0 field | Deployed value |
| --- | --- |
| Allowed Callback URLs | https://helpdesk-assessment.vercel.app/auth/callback |
| Allowed Logout URLs | https://helpdesk-assessment.vercel.app |
| Allowed Web Origins | https://helpdesk-assessment.vercel.app |

Auth0 compares callback URLs exactly. The protocol, port, path, and trailing slash must match.

### Generate AUTH0_SECRET

Use a different generated value for each environment. Do not use the placeholder from .env.example.

Windows PowerShell:

~~~powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
-join ($bytes | ForEach-Object { $_.ToString("x2") })
$rng.Dispose()
~~~

Copy the printed 64-character value into AUTH0_SECRET in .env.

macOS or Linux with OpenSSL:

~~~bash
openssl rand -hex 32
~~~

Copy the printed value into AUTH0_SECRET.

### Login and logout behavior

1. The home page links to /auth/login.
2. Auth0 displays the hosted login page.
3. Auth0 returns the browser to /auth/callback.
4. The SDK creates an encrypted httpOnly session cookie.
5. getCurrentUser() finds or creates the local user by Auth0 sub and reads the role from PostgreSQL.
6. /auth/logout clears the session and returns to APP_BASE_URL.

## Run the app

After completing the Auth0 setup above, start the development server:

~~~bash
npm run dev
~~~

Open http://localhost:3000.

## User accounts and demo users

For the deployed demo, Sign up is enabled on the Auth0 login page. Every new account starts as EMPLOYEE and appears at /admin/users after its first login, where an admin assigns the role. The app has no registration page of its own, and in your own Auth0 tenant Sign Ups can optionally be disabled under **Authentication → Database → Username-Password-Authentication → Settings**.

Each user must log in once before they appear in /admin/users. Only after that first login can the administrator set the user's application role.

### Reviewer test-user steps

1. Set ADMIN_EMAIL in .env to your own email.
2. In Auth0, open **User Management → Users → Create User**, create that user, and log in. The first login creates the app user as ADMIN.
3. Create three more Auth0 users, for example an agent, manager, and employee.
4. Log each of the three users in once, using a private window for each account.
5. Log in as the admin, open /admin/users, and assign the AGENT, MANAGER, and EMPLOYEE roles.
6. Restart nothing. The roles apply on the next request.

For local reviewer setup, the first login whose email exactly matches ADMIN_EMAIL is created as ADMIN; every other first login creates a local database user as EMPLOYEE. Existing local roles are not replaced on every login. On the deployed demo, new accounts start as EMPLOYEE and an admin assigns roles in /admin/users.

These are example email addresses the reviewer should create themselves; no passwords are documented here:

| Example email | Application role |
| --- | --- |
| admin@example.com | ADMIN |
| agent@example.com | AGENT |
| manager@example.com | MANAGER |
| employee@example.com | EMPLOYEE |

The deployed demo logins belong to the author's Auth0 tenant and work only on the deployed site, not on a local copy. For local testing, use the reviewer steps above with your own Auth0 tenant and users.

## Roles and permissions

| Capability | Employee | IT Support Agent | Manager | Admin |
| --- | ---: | ---: | ---: | ---: |
| Create tickets | Yes | Yes | Yes | Yes |
| View own created tickets | Yes | If assigned or unassigned | Yes | Yes |
| View all tickets | No | No | Yes | Yes |
| Edit tickets | Own NEW/OPEN only | Assigned or unassigned | Any | Any |
| Take an unassigned ticket | No | Yes | No | No |
| Assign or reassign tickets | No | No | Yes, active agents only | Yes, active agents only |
| Move assigned work through agent statuses | No | Yes | Yes | Yes |
| Close or reopen own resolved ticket | Yes, with workflow requirements | No | Yes | Yes |
| Add public comments | Yes, visible tickets | Yes | Yes | Yes |
| Add or read internal notes | No | Yes | Yes | Yes |
| Escalate tickets | No | Yes | Yes | Yes |
| Clear escalations | No | No | Yes | Yes |
| Manage users and roles | No | No | No | Yes |
| List users through API | No | No | Yes | Yes |
| Manage categories | No | No | No | Yes |

The server enforces these rules even if a button is hidden in the UI. The table in code is maintained in [src/lib/permissions.ts](src/lib/permissions.ts), and lifecycle rules are in [src/lib/workflow.ts](src/lib/workflow.ts).

## Run the application

~~~bash
npm run dev
~~~

Open http://localhost:3000. Main pages are /dashboard, /tickets, /tickets/new, /tickets/:id, /admin/users, and /admin/categories.

For a production-style local run:

~~~bash
npm run build
npm run start
~~~

The app is fully dynamic because authenticated pages show per-user data. Cache Components are disabled in [next.config.ts](next.config.ts).

## Tests and SonarQube Cloud

Run the test suite:

~~~bash
npm test
~~~

Run Vitest in watch mode:

~~~bash
npm run test:watch
~~~

Generate the LCOV report used by SonarQube:

~~~bash
npm run test:coverage
~~~

Run lint:

~~~bash
npm run lint
~~~

Run SonarQube Cloud analysis in Windows PowerShell:

~~~powershell
$env:SONAR_TOKEN = "your-sonarcloud-token"
$env:SONAR_ORGANIZATION = "your-sonarcloud-organization-key"
$env:SONAR_HOST_URL = "https://sonarcloud.io"
npm run test:coverage
npm run sonar
~~~

The scanner configuration is in [sonar-project.properties](sonar-project.properties), and the evidence-summary template is [docs/SONARQUBE.md](docs/SONARQUBE.md). The token is not written to a file by these commands.

## Deployment (Vercel)

Deployment is optional for this submission; the app can still be reviewed locally with the Quick start steps above. The live demo is available at [https://helpdesk-assessment.vercel.app](https://helpdesk-assessment.vercel.app).

To deploy on Vercel:

1. Import the repository into Vercel.
2. Open **Project Settings → Build and Development Settings**.
3. Override the Build Command with:

   ```text
   npx prisma generate && next build
   ```

   This is required because the Prisma Client must be generated before the TypeScript check.
4. Select Node.js 22.x.
5. Add these environment variable names for **Production**, **Preview**, and **Development**:

   - `DATABASE_URL`
   - `AUTH0_DOMAIN`
   - `AUTH0_CLIENT_ID`
   - `AUTH0_CLIENT_SECRET`
   - `AUTH0_SECRET`
   - `APP_BASE_URL`
   - `ADMIN_EMAIL`

   Do not set `NODE_ENV` manually.
6. Set `APP_BASE_URL` to the deployed origin without a trailing slash, for example `https://helpdesk-assessment.vercel.app`, and redeploy after changing it.
7. Use the same Neon database. The direct Neon connection string described above works fine for Vercel.

## Troubleshooting

### Callback URL mismatch

Auth0 requires an exact match. In Applications, Applications, your app, Settings, Application URIs, verify that the callback includes /auth/callback, uses the correct http or https, has the correct port, and has no accidental trailing slash. Verify that APP_BASE_URL uses the same origin. Save Auth0 changes and restart the app.

### Callback mismatch on the live site

A Callback URL mismatch on the live site means the deployed Auth0 URLs are missing. Add the deployed callback, logout, and web-origin values next to the localhost values in Auth0, separated by commas.

### Login loops or returning to the login page

- Confirm AUTH0_DOMAIN, AUTH0_CLIENT_ID, AUTH0_CLIENT_SECRET, AUTH0_SECRET, and APP_BASE_URL are from the same environment.
- Confirm http://localhost:3000 is listed in Auth0 Allowed Logout URLs and Allowed Web Origins.
- Sign out, clear cookies for localhost:3000 or the deployed domain, and try again.
- Restart npm run dev after editing .env; a running process does not reliably reload changed environment values.
- If the local database user is inactive, an administrator must reactivate it at /admin/users.

### Login redirects to localhost

If the live site redirects to localhost, `APP_BASE_URL` was not updated to the deployed origin without a trailing slash, or the app was not redeployed after changing it.

### Database connection errors with Neon

For local runs, use the direct Neon connection string copied from **Connect** with **Connection pooling** turned off. The host must not contain -pooler. Put it in DATABASE_URL and use sslmode=verify-full at the end of the connection string. Never print or commit the real connection string.

### Prisma client type errors

Errors such as no exported member from @prisma/client mean the Prisma Client was not generated. Run:

~~~bash
npx prisma generate
~~~

npm install normally runs this automatically through the postinstall script.

### Vercel Prisma client type errors

On Vercel, a `no exported member from @prisma/client` error means the Build Command override is missing. Set it to `npx prisma generate && next build` in **Project Settings → Build and Development Settings**, then redeploy.

### SSL warning

If a Node warning mentions sslmode, change sslmode=require to sslmode=verify-full at the end of DATABASE_URL.

### Admin role

If you logged in before ADMIN_EMAIL was set, that local user stays EMPLOYEE. Run:

~~~bash
npx prisma studio
~~~

Open the User table and change that user's role to ADMIN.

### Environment edits appear to have no effect

Stop and restart the development server after changing .env:

~~~bash
npm run dev
~~~

After changing an environment variable, save it and restart the application; a running process does not retroactively reload environment values.

## Design decisions and security

- Every API route performs server-side authentication and authorization. UI button visibility is only convenience.
- Roles live in the PostgreSQL User table and are never accepted from a client request body, query string, or browser state.
- Auth0 client secrets, session secrets, database URLs, and SonarQube tokens are environment variables only.
- Users are deactivated instead of deleted.
- All foreign keys use onDelete: Restrict, so tickets, comments, and activity history cannot be silently removed with their related user or ticket.
- Status changes, assignments, escalations, comments, and ticket creation write audit activity.
- Internal notes are never returned to employees.
- For the deployed demo, Sign up is enabled on the Auth0 login page. New accounts start as EMPLOYEE and appear at /admin/users after their first login, where an admin assigns the application role. The app has no registration page of its own, and in your own Auth0 tenant Sign Ups can optionally be disabled under **Authentication → Database → Username-Password-Authentication → Settings**.

## Repository map

~~~text
src/app/             Next.js pages, layouts, loading/error states, and API routes
src/components/      Reusable UI and client interactions
src/data/            Prisma data-access functions
src/lib/             Auth, database, validation, permissions, workflow, and error helpers
src/services/        Business logic and role-aware workflows
prisma/              Schema, committed migrations, and seed script
tests/               Vitest unit and integration tests
docs/                Architecture, API, UI, and SonarQube documentation
~~~

Important implementation files include [prisma/schema.prisma](prisma/schema.prisma), [src/lib/auth.ts](src/lib/auth.ts), [src/lib/db.ts](src/lib/db.ts), [src/proxy.ts](src/proxy.ts), [src/services/ticket-service.ts](src/services/ticket-service.ts), and [src/app/api/tickets/route.ts](src/app/api/tickets/route.ts).

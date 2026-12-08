# IT Helpdesk & Ticket Management

This repository contains a full-stack IT helpdesk and ticket-management application. A reviewer can sign in through Auth0, create tickets, assign work, follow status changes, add comments, inspect history, and manage users and categories according to their database-backed role.

The application is designed for per-user data: pages and APIs always use the authenticated server session and never trust a user ID or role sent by the browser.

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

- Node.js 22.12 or newer. The current @sonar/scan package requires this version. Node.js 24 works too.
- npm.
- A PostgreSQL database. [Neon](https://neon.tech) is a suitable hosted option.
- An Auth0 account with permission to create a Regular Web Application and users.
- A SonarQube Cloud project and organization if analysis is required.

## Quick start

Replace <repository-url> with the repository URL supplied for the assessment:

~~~bash
git clone <repository-url>
cd helpdesk-assessment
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

Open .env and replace every placeholder with your own local value. Then create the database schema and starter categories:

~~~bash
npx prisma validate
npx prisma generate
npx prisma migrate dev
npm run db:seed
~~~

Start the development server:

~~~bash
npm run dev
~~~

Open http://localhost:3000.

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

Auth0 compares callback URLs exactly. The protocol, port, path, and trailing slash must match.

### Deployed Auth0 URLs

If the deployed application URL is https://your-helpdesk.vercel.app, add these values to the same Application URIs fields:

| Auth0 field | Deployed value |
| --- | --- |
| Allowed Callback URLs | https://your-helpdesk.vercel.app/auth/callback |
| Allowed Logout URLs | https://your-helpdesk.vercel.app |
| Allowed Web Origins | https://your-helpdesk.vercel.app |

For a custom domain, use that exact domain instead. Set APP_BASE_URL to the same deployed origin without a trailing slash. You may keep both local and deployed URLs in Auth0 while developing.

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

## User accounts and demo users

Self sign-up is disabled on purpose. This application has no public registration route. An administrator creates accounts directly in Auth0:

1. Open the Auth0 Dashboard.
2. Choose User Management in the left navigation.
3. Choose Users.
4. Click Create User.
5. Select the configured database connection, enter the user's email and a password, and create the user.
6. Repeat for each reviewer or demo account.

On first login, the application creates a local database user as EMPLOYEE. The user whose email exactly matches ADMIN_EMAIL is created as ADMIN. After the administrator signs in, open /admin/users and change the other local roles. Existing local roles are not replaced on every login.

Example demo account plan; these are email examples only and intentionally contain no passwords:

| Example email | Application role |
| --- | --- |
| admin@example.com | ADMIN |
| agent@example.com | AGENT |
| manager@example.com | MANAGER |
| employee@example.com | EMPLOYEE |

Use real accounts and passwords supplied separately by the author or assessment administrator.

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

## Deployment to Vercel

1. Push the repository to the Git provider used by Vercel.
2. In Vercel, choose Add New Project, import the repository, and keep the detected Next.js settings.
3. Add the production environment variables listed below in Project Settings, Environment Variables.
4. Set APP_BASE_URL to the final Vercel URL or custom domain, such as https://your-helpdesk.vercel.app.
5. Add the deployed Auth0 callback, logout, and web-origin URLs listed in the Auth0 section.
6. Deploy the project. Vercel runs npm run build.

Production environment variables:

- DATABASE_URL
- NODE_ENV=production or the Vercel-provided production value
- AUTH0_SECRET
- AUTH0_DOMAIN
- AUTH0_CLIENT_ID
- AUTH0_CLIENT_SECRET
- APP_BASE_URL
- ADMIN_EMAIL
- Optional: AUTH0_AUDIENCE and AUTH0_SCOPE

SonarQube variables are only needed where analysis runs: SONAR_TOKEN, SONAR_ORGANIZATION, and optionally SONAR_HOST_URL.

Run production migrations against the production database before using the deployment. Use a secure shell or CI secret store for the real connection string; do not put it in Git.

Windows PowerShell:

~~~powershell
$env:DATABASE_URL = "postgresql://production-placeholder"
npx prisma migrate deploy
npm run db:seed
~~~

macOS or Linux:

~~~bash
export DATABASE_URL="postgresql://production-placeholder"
npx prisma migrate deploy
npm run db:seed
~~~

The migrate deploy command applies committed migrations. The seed is idempotent, but run it only against the intended production database. Demo logins and passwords are provided separately by the author; they are not stored in this repository.

## Troubleshooting

### Callback URL mismatch

Auth0 requires an exact match. In Applications, Applications, your app, Settings, Application URIs, verify that the callback includes /auth/callback, uses the correct http or https, has the correct port, and has no accidental trailing slash. Verify that APP_BASE_URL uses the same origin. Save Auth0 changes and restart the app.

### Login loops or returning to the login page

- Confirm AUTH0_DOMAIN, AUTH0_CLIENT_ID, AUTH0_CLIENT_SECRET, AUTH0_SECRET, and APP_BASE_URL are from the same environment.
- Confirm the deployed origin is listed in Auth0 Allowed Logout URLs and Allowed Web Origins.
- Sign out, clear cookies for localhost:3000 or the deployed domain, and try again.
- Restart npm run dev after editing .env; a running process does not reliably reload changed environment values.
- If the local database user is inactive, an administrator must reactivate it at /admin/users.

### Database connection errors with Neon

Neon commonly provides both pooled and direct connection strings. The application runtime uses a pg connection pool through [src/lib/db.ts](src/lib/db.ts), so use Neon's pooled connection string for the running web app when available. It usually has a -pooler hostname and includes sslmode=require.

For Prisma migration commands, use the direct Neon connection string if the provider reports a pooled-connection, prepared-statement, or migration-connection error. Set DATABASE_URL to the direct value only for the migration command, run npx prisma migrate deploy or npx prisma migrate dev, then restore the runtime value. Never print or commit either real connection string.

### Environment edits appear to have no effect

Stop and restart the development server after changing .env:

~~~bash
npm run dev
~~~

For Vercel, save the updated variable in project settings and redeploy; changing a variable does not retroactively change an already-built deployment.

## Design decisions and security

- Every API route performs server-side authentication and authorization. UI button visibility is only convenience.
- Roles live in the PostgreSQL User table and are never accepted from a client request body, query string, or browser state.
- Auth0 client secrets, session secrets, database URLs, and SonarQube tokens are environment variables only.
- Users are deactivated instead of deleted.
- All foreign keys use onDelete: Restrict, so tickets, comments, and activity history cannot be silently removed with their related user or ticket.
- Status changes, assignments, escalations, comments, and ticket creation write audit activity.
- Internal notes are never returned to employees.
- Self sign-up is disabled on purpose. An administrator creates Auth0 users and then assigns application roles in /admin/users.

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

# Architecture

## Runtime design

The browser talks to Next.js pages for the application UI and to Next.js Route Handlers for JSON APIs. Pages and route handlers call the same service layer, so authorization and business rules are not duplicated in the UI.

```mermaid
flowchart LR
    B[Browser]
    P[Next.js App Router pages]
    R[Next.js Route Handlers]
    A[src/lib/auth.ts\nrequireUser / requireRole]
    S[src/services\nBusiness rules]
    D[src/data\nPrisma data access]
    DB[(PostgreSQL)]
    AUTH0[Auth0 Hosted Login\nAuth0 SDK]

    B -->|HTML and client fetch| P
    B -->|JSON fetch with session cookie| R
    P --> A
    R --> A
    A <--> |OAuth callback and encrypted session| AUTH0
    P --> S
    R --> S
    S --> D
    D -->|Prisma Client| DB
```

### Request flow

1. The browser requests a page or API route.
2. `src/proxy.ts` lets public/auth routes through and redirects unauthenticated page requests to `/auth/login`. API routes still perform their own JSON authentication so they return `401` rather than an HTML redirect.
3. `getCurrentUser()` reads the Auth0 server session, then upserts the matching database user by Auth0 `sub`. The database `User.role` and `User.isActive` values control authorization.
4. `requireUser()` rejects missing sessions and `requireRole()` rejects roles that are not allowed.
5. The page or route handler validates request data with Zod and calls a service in `src/services`.
6. The service checks visibility and workflow permissions, then calls a repository in `src/data`.
7. The repository performs Prisma operations against PostgreSQL. Ticket mutations write activity records in the same transaction where history must be atomic.

## Auth0 integration pattern

The application uses the official `@auth0/nextjs-auth0` App Router SDK with a server-side session:

- Auth0 hosts the login page and handles the OAuth interaction.
- Auth0 callback, login, and logout routes are mounted through the SDK middleware.
- The SDK encrypts the session into an `httpOnly` cookie. Browser JavaScript cannot read it.
- The client secret, session secret, and database connection string are server-only environment variables.
- Server code reads the session with `auth0.getSession()` and maps the Auth0 `sub` to the local `User.auth0Id`.
- Roles are stored only in PostgreSQL. Auth0 profile data and client request bodies cannot choose a role.
- For the deployed demo, Sign up is enabled on the Auth0 login page. New accounts start as `EMPLOYEE` and appear at `/admin/users` after their first login, where an admin assigns roles. The app has no registration page of its own. In your own Auth0 tenant, Sign Ups can optionally be disabled under **Authentication → Database → Username-Password-Authentication → Settings**.
- In a local reviewer setup, the first account whose email matches `ADMIN_EMAIL` is created as `ADMIN`; all other new users start as `EMPLOYEE`. On the deployed demo, new accounts start as `EMPLOYEE` and later role changes happen through the admin UI and database-backed API.

The exact local Auth0 URLs are:

- Callback: `http://localhost:3000/auth/callback`
- Logout: `http://localhost:3000`
- Allowed web origin: `http://localhost:3000`

## Data model

```mermaid
erDiagram
    USER ||--o{ TICKET : creates
    USER ||--o{ TICKET : assigned_to
    CATEGORY ||--o{ TICKET : categorizes
    TICKET ||--o{ COMMENT : has
    USER ||--o{ COMMENT : authors
    TICKET ||--o{ TICKET_ACTIVITY : records
    USER ||--o{ TICKET_ACTIVITY : performs

    USER {
        string id PK
        string auth0Id UK
        string email UK
        string name
        UserRole role
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }
    CATEGORY {
        string id PK
        string name UK
        boolean isActive
    }
    TICKET {
        string id PK
        string ticketNumber UK
        string title
        string description
        string categoryId FK
        TicketPriority priority
        TicketStatus status
        string createdById FK
        string assignedToId FK nullable
        datetime dueDate
        string resolutionSummary nullable
        datetime resolvedAt nullable
        boolean isEscalated
        datetime createdAt
        datetime updatedAt
    }
    COMMENT {
        string id PK
        string ticketId FK
        string authorId FK
        string body
        boolean isInternal
        datetime createdAt
    }
    TICKET_ACTIVITY {
        string id PK
        string ticketId FK
        string actorId FK
        string action
        TicketStatus fromStatus nullable
        TicketStatus toStatus nullable
        string comment nullable
        datetime createdAt
    }
```

Tickets are indexed by status, priority, category, assignee, creator, and due date. Comments and activity history are indexed by `ticketId`.

## Deletion and history

- All foreign keys use `onDelete: Restrict`.
- Users are deactivated rather than deleted, preserving the author and actor identity on tickets, comments, and activities.
- Categories can be marked inactive; existing tickets continue to reference them, while new ticket forms reject inactive categories.
- Ticket, comment, and activity records are not cascade-deleted.
- Status changes, assignment, escalation, comments, and creation write `TicketActivity` records. Status and history writes use a database transaction so an audit event cannot be lost when its mutation succeeds.
- Employees never receive internal comments. Staff can read them according to the ticket visibility rules.

## Code boundaries

| Area | Responsibility |
| --- | --- |
| `src/app` | Next.js pages, loading/error states, and Route Handlers. |
| `src/components` | Reusable UI and client-side interaction only. |
| `src/services` | Authorization-aware business workflows and response shaping. |
| `src/data` | Prisma queries and transactions; no UI behavior. |
| `src/lib` | Shared auth, validation, errors, permissions, workflow, overdue, and database helpers. |
| `prisma` | PostgreSQL schema, migrations, and seed data. |
| `tests` | Pure rule tests and route/service tests with mocked auth/data boundaries. |

Authenticated pages are dynamic because their output depends on the signed-in user. Cache Components and partial prefetching are disabled for this per-user application.

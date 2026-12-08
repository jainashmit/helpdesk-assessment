# Helpdesk API

All endpoints are relative to `http://localhost:3000`. The browser authenticates with the Auth0 session cookie. Do not send a user ID or role to identify the caller; the server gets the caller from the session and the database `User` record.

## Roles

| Role | Ticket visibility | Ticket editing | Assignment | Administration |
| --- | --- | --- | --- | --- |
| `EMPLOYEE` | Tickets created by the employee | Own tickets while `NEW` or `OPEN` | None | None |
| `AGENT` | Assigned tickets and unassigned tickets | Assigned or unassigned tickets | Cannot assign | None |
| `MANAGER` | All tickets | All tickets | Assign and reassign active agents | Can list users |
| `ADMIN` | All tickets | All tickets | Assign and reassign active agents | Users and categories |

An employee opening a ticket outside their visibility normally receives `404` so the API does not reveal that the ticket exists.

## Common error response

Errors always use this shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Title must be at least 5 characters long.",
    "details": {
      "issues": [
        {
          "code": "too_small",
          "message": "Title must be at least 5 characters long.",
          "path": ["title"]
        }
      ]
    }
  }
}
```

| HTTP status | Codes | Meaning |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | Request JSON, path, or query parameters are invalid. |
| `401` | `UNAUTHENTICATED`, `INVALID_AUTH_PROFILE` | There is no valid Auth0 session or the Auth0 profile is incomplete. |
| `403` | `FORBIDDEN`, `USER_INACTIVE` | The signed-in database user cannot perform the operation. |
| `404` | `NOT_FOUND` | The record does not exist or is not visible to this user. |
| `409` | `CONFLICT` | The request conflicts with the current state, such as an invalid transition or inactive category. |
| `503` | `DATABASE_UNAVAILABLE` | A temporary database connection failure occurred during authentication. |
| `500` | `INTERNAL_SERVER_ERROR` | An unexpected server error occurred. |

## Current user and dashboard

### `GET /api/me`

Returns the signed-in database user.

Auth: any active signed-in user.

Sample response:

```json
{
  "id": "cmuser123",
  "name": "ashmit",
  "email": "ashmit@example.com",
  "role": "MANAGER"
}
```

Possible errors: `401`, `403`, `503`.

### `GET /api/dashboard`

Returns role-scoped counts and PostgreSQL aggregates. Employees see their own tickets, agents see assigned-to-them and unassigned tickets, and managers/admins see all tickets.

Auth: any active signed-in user.

Sample response:

```json
{
  "totalTickets": 12,
  "countsByStatus": {
    "NEW": 2,
    "OPEN": 3,
    "IN_PROGRESS": 3,
    "ON_HOLD": 1,
    "RESOLVED": 2,
    "CLOSED": 1
  },
  "countsByPriority": { "LOW": 3, "MEDIUM": 5, "HIGH": 3, "CRITICAL": 1 },
  "assignedToMe": 3,
  "unassignedCount": 4,
  "overdueCount": 2,
  "escalatedCount": 1,
  "averageResolutionHours": 18.42,
  "mostOverdueTickets": []
}
```

`assignedToMe` is meaningful for agents and is `0` for other roles. `averageResolutionHours` is `null` when no visible ticket has been resolved or closed. Possible errors: `401`, `403`, `500`.

## Categories

### `GET /api/categories`

Returns categories for a signed-in user. The ticket filter UI hides inactive categories; the API response may include them so administrators can manage their state.

Auth: any active signed-in user.

Sample response:

```json
[
  { "id": "cat1", "name": "Hardware", "isActive": true },
  { "id": "cat2", "name": "Software", "isActive": true }
]
```

Possible errors: `401`, `403`, `500`.

### `POST /api/categories`

Creates a category.

Auth: `ADMIN` only.

Sample request:

```json
{ "name": "Facilities", "isActive": true }
```

Sample response (`201`):

```json
{ "id": "cat3", "name": "Facilities", "isActive": true }
```

Possible errors: `400`, `401`, `403`, `409` for a duplicate name, `500`.

### `PATCH /api/categories`

Updates a category name and/or active flag. The category ID is in the request body.

Auth: `ADMIN` only.

Sample request:

```json
{ "id": "cat3", "isActive": false }
```

Sample response:

```json
{ "id": "cat3", "name": "Facilities", "isActive": false }
```

Possible errors: `400`, `401`, `403`, `404`, `409`, `500`.

## Users

### `GET /api/users?role=AGENT`

Lists users, optionally filtered by `ADMIN`, `AGENT`, `EMPLOYEE`, or `MANAGER`.

Auth: `ADMIN` or `MANAGER`.

Sample response:

```json
[
  {
    "id": "cmuser123",
    "name": "agent1",
    "email": "agent1@example.com",
    "role": "AGENT",
    "isActive": true
  }
]
```

Possible errors: `400`, `401`, `403`, `500`.

### `PATCH /api/users/:id`

Changes a user's database role and/or active state. Users are never deleted.

Auth: `ADMIN` only.

Sample request:

```json
{ "role": "AGENT", "isActive": true }
```

Sample response:

```json
{
  "id": "cmuser123",
  "name": "agent1",
  "email": "agent1@example.com",
  "role": "AGENT",
  "isActive": true
}
```

Possible errors: `400`, `401`, `403`, `404`, `500`.

## Tickets

### `POST /api/tickets`

Creates a ticket for the signed-in user. The server generates `ticketNumber`, `status`, `createdById`, `dueDate`, and the `CREATED` activity row.

Auth: any active signed-in user.

Validation: title 5–150 characters, description 10–5000 characters, an active category ID, and priority `LOW`, `MEDIUM`, `HIGH`, or `CRITICAL`.

Sample request:

```json
{
  "title": "Laptop cannot connect",
  "description": "The laptop cannot connect to the office network.",
  "categoryId": "cat1",
  "priority": "HIGH"
}
```

Sample response (`201`, representative fields):

```json
{
  "id": "ticket1",
  "ticketNumber": "HD-0001",
  "title": "Laptop cannot connect",
  "status": "NEW",
  "priority": "HIGH",
  "dueDate": "2026-12-10T10:00:00.000Z",
  "createdById": "cmuser123",
  "isOverdue": false
}
```

Due dates are four hours for critical, one day for high, three days for medium, and seven days for low priority. Possible errors: `400`, `401`, `404` for an unknown category, `409` for an inactive category, `500`.

### `GET /api/tickets`

Lists visible tickets with database-side pagination, sorting, search, and filters.

Auth: any active signed-in user; results are role-scoped.

Query parameters:

| Parameter | Values |
| --- | --- |
| `page` | Positive page number; default `1`. |
| `pageSize` | `1`–`50`; default `20`. |
| `sortBy` | `createdAt`, `updatedAt`, `priority`, `dueDate`, or `status`. |
| `sortDir` | `asc` or `desc`; default `desc`. |
| `sort` | Alias accepted for the sort field. |
| `search` | Case-insensitive match against ticket number or title. |
| `status` | `NEW`, `OPEN`, `IN_PROGRESS`, `ON_HOLD`, `RESOLVED`, or `CLOSED`. |
| `priority` | `LOW`, `MEDIUM`, `HIGH`, or `CRITICAL`. |
| `categoryId` | Category ID. |
| `assignedToId` | User ID or `unassigned`. |
| `overdue` | `true` or `false`. |

Example: `GET /api/tickets?page=1&pageSize=10&search=laptop&status=OPEN&sortBy=dueDate&sortDir=asc`

Sample response:

```json
{
  "data": [
    {
      "id": "ticket1",
      "ticketNumber": "HD-0001",
      "title": "Laptop cannot connect",
      "status": "OPEN",
      "priority": "HIGH",
      "isOverdue": false
    }
  ],
  "page": 1,
  "pageSize": 10,
  "total": 1,
  "totalPages": 1
}
```

Possible errors: `400`, `401`, `500`.

### `GET /api/tickets/:id`

Returns ticket details with creator, assignee, and category relations.

Auth: any active signed-in user who can see the ticket.

Sample response:

```json
{
  "id": "ticket1",
  "ticketNumber": "HD-0001",
  "title": "Laptop cannot connect",
  "description": "The laptop cannot connect to the office network.",
  "category": { "id": "cat1", "name": "Hardware" },
  "createdBy": { "id": "cmuser123", "name": "employee1", "email": "employee1@example.com", "role": "EMPLOYEE" },
  "assignedTo": null,
  "priority": "HIGH",
  "status": "NEW",
  "isEscalated": false,
  "isOverdue": false
}
```

Possible errors: `401`, `404`, `500`.

### `PATCH /api/tickets/:id`

Updates title, description, category, and/or priority. Status and assignee are changed only through their dedicated endpoints.

Auth: employees may edit their own `NEW`/`OPEN` tickets; agents may edit assigned or unassigned tickets; managers/admins may edit all visible tickets.

Sample request:

```json
{ "title": "Updated laptop issue", "priority": "CRITICAL" }
```

Sample response: the updated ticket object, including `isOverdue`.

Possible errors: `400`, `401`, `403`, `404`, `409` for an inactive category, `500`.

### `POST /api/tickets/:id/assign`

Assigns or unassigns a ticket. `assigneeId` must be an active `AGENT`, or `null` to unassign.

Auth: `MANAGER` or `ADMIN`.

Sample request:

```json
{ "assigneeId": "agent-user-id" }
```

Sample response: the updated ticket object. An `ASSIGNED` or `UNASSIGNED` activity row records the previous and new assignee.

Possible errors: `400`, `401`, `403`, `404`, `409` when the target is not an active agent, `500`.

### `POST /api/tickets/:id/take`

An agent takes an unassigned ticket. A `NEW` ticket becomes `OPEN` at the same time.

Auth: `AGENT`.

Sample response:

```json
{
  "message": "Ticket taken successfully.",
  "ticket": { "id": "ticket1", "status": "OPEN", "assignedToId": "agent-user-id" }
}
```

Possible errors: `401`, `403`, `404`, `409` when already assigned or resolved/closed, `500`.

### `POST /api/tickets/:id/status`

Moves a ticket through the workflow and records a `STATUS_CHANGED` activity in the same transaction.

Auth: depends on the transition:

- `NEW -> OPEN`: assigned agent, manager, or admin.
- `OPEN -> IN_PROGRESS`: assigned agent, manager, or admin.
- `IN_PROGRESS <-> ON_HOLD`: assigned agent, manager, or admin.
- `IN_PROGRESS -> RESOLVED`: assigned agent, manager, or admin, with a resolution summary of at least 10 characters.
- `RESOLVED -> CLOSED`: creator employee, manager, or admin.
- `RESOLVED -> OPEN`: creator employee, manager, or admin, with a comment.

Sample request:

```json
{
  "toStatus": "RESOLVED",
  "resolutionSummary": "Replaced the damaged network adapter and confirmed connectivity.",
  "comment": "Verified with the employee."
}
```

Sample response:

```json
{
  "message": "Ticket status updated successfully.",
  "ticket": { "id": "ticket1", "status": "RESOLVED", "resolvedAt": "2026-12-09T12:00:00.000Z" }
}
```

Possible errors: `400` for missing conditional fields, `401`, `403`, `404`, `409` for an invalid transition or concurrent change, `500`.

### `POST /api/tickets/:id/escalate`

Escalates a ticket with a required reason. Managers and admins can clear an escalation.

Auth: agents, managers, and admins can escalate; only managers and admins can clear.

Sample request to escalate:

```json
{ "reason": "Business impact is increasing", "clear": false }
```

Sample request to clear:

```json
{ "clear": true }
```

Possible errors: `400`, `401`, `403`, `404`, `409` when the state already matches the request, `500`.

## Comments and history

### `GET /api/tickets/:id/comments`

Returns comments in chronological order. Employees receive only public comments; agents, managers, and admins may see internal notes.

Auth: any active user who can see the ticket.

Sample response:

```json
[
  {
    "id": "comment1",
    "body": "We are investigating this now.",
    "isInternal": false,
    "createdAt": "2026-12-09T10:30:00.000Z",
    "author": { "id": "agent1", "name": "agent1", "email": "agent1@example.com", "role": "AGENT" }
  }
]
```

Possible errors: `401`, `404`, `500`.

### `POST /api/tickets/:id/comments`

Adds a public comment or staff-only internal note and records a corresponding activity.

Auth: any visible user may add a public comment. Only agents, managers, and admins may set `isInternal=true`.

Sample request:

```json
{ "body": "We are investigating this now.", "isInternal": false }
```

Sample response (`201`):

```json
{
  "message": "Comment added successfully.",
  "comment": { "id": "comment1", "body": "We are investigating this now.", "isInternal": false }
}
```

Possible errors: `400`, `401`, `403` for employee internal notes, `404`, `500`.

### `GET /api/tickets/:id/activity`

Returns chronological audit activity for a visible ticket, including actor, action, status changes, comment, and timestamp.

Auth: any active user who can see the ticket.

Sample response:

```json
[
  {
    "id": "activity1",
    "action": "STATUS_CHANGED",
    "fromStatus": "OPEN",
    "toStatus": "IN_PROGRESS",
    "comment": null,
    "createdAt": "2026-12-09T11:00:00.000Z",
    "actor": { "id": "agent1", "name": "agent1", "email": "agent1@example.com", "role": "AGENT" }
  }
]
```

Possible errors: `401`, `404`, `500`.

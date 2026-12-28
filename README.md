# Request Workflow

A Next.js and TypeScript app for drafting, submitting, and reviewing requests. It uses Zod to validate inputs and enforces role permissions, ownership, and status transitions on the server.

## Setup

Use Node.js 20 or newer. Run these commands from the `request-workflow` directory.

```sh
npm ci
npm run dev
```

Open http://localhost:3000.

## Try the workflow

1. As **Asha**, save a draft titled **New laptop** and give it a short description.
2. Switch to **Meera**. The draft stays hidden while Asha is preparing it.
3. Switch back to **Asha** and submit the request. Switch to **Meera** again to approve or reject it.
4. Switch to **Asha** to see the decision. If Meera rejected the request, Asha can still cancel it. Use **Rahul** to check that another creator's list excludes Asha's requests.

Run `npm run build` to build and type-check the app. Run `npm start` to serve that build locally.

## Diagrams

### Request workflow architecture

![Hand-drawn architecture showing the browser, HTTP routes, request service, transition rules, and in-memory store](docs/architecture.png)

[Editable architecture diagram](docs/architecture.excalidraw)

### Code walkthrough

![Code walkthrough showing Zod validation, draft creation, ownership checks, and transition rules](docs/code-walkthrough.png)

[Editable code walkthrough](docs/code-walkthrough.excalidraw)

Download either file and open it in [Excalidraw](https://excalidraw.com) to view or edit it.

## Workflow

| Action | Starting status | Result | Who can act |
| --- | --- | --- | --- |
| Create | | DRAFT | Creator |
| Submit | DRAFT | SUBMITTED | Owner |
| Approve | SUBMITTED | APPROVED | Reviewer |
| Reject | SUBMITTED | REJECTED | Reviewer |
| Cancel | DRAFT, SUBMITTED, REJECTED | CANCELLED | Owner |

Creators see their own requests. Reviewers see all requests except drafts. Approved and cancelled requests are final.

## API

Each endpoint takes an `x-user-id` header. Use `u1` for Asha, `u2` for Rahul or `u3` for Meera.

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/requests` | List visible requests |
| POST | `/api/requests` | Create and return a draft (201) |
| GET | `/api/requests/:id` | Return one visible request |
| POST | `/api/requests/:id/:action` | Apply `submit`, `approve`, `reject` or `cancel` and return the updated request |

This PowerShell command creates a draft.

```powershell
Invoke-RestMethod -Method Post -Uri 'http://localhost:3000/api/requests' `
  -Headers @{ 'x-user-id' = 'u1' } -ContentType 'application/json' `
  -Body '{"title":"New laptop","description":"Replace the current laptop"}'
```

The API trims both fields. Titles must be 3–100 characters and descriptions 10–1,000 characters after trimming.

Errors use `{ "error": { "code": "...", "message": "..." } }`. Zod validation errors also include `error.details` with field or form messages.

| Status | Code | Meaning |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Malformed JSON or invalid input |
| 401 | `UNAUTHENTICATED` | Missing or unknown mock user |
| 403 | `FORBIDDEN` | Wrong role or access to another creator’s request |
| 404 | `NOT_FOUND` | Unknown request or action, or a draft accessed by a reviewer |
| 409 | `INVALID_TRANSITION` | Current status disallows the action |

## Assumptions and design

- The mock header identifies a user for this assignment. Any caller can impersonate a mock user by setting the header.
- The store is a process-local in-memory map. It survives development hot reloads and resets when the server restarts. Run a single server process to share the same requests across routes.
- Route handlers identify the caller, validate JSON with Zod, and convert responses and errors to HTTP. The service in `lib/requests.ts` enforces visibility and ownership. The transition table in `lib/workflow.ts` supplies role and status rules to the service and action buttons to the UI.

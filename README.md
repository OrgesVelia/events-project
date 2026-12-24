# Event Book

Event Book is a small sales tool for an event venue. It keeps track of three things:

- **Clients:** the companies that book events.
- **Planners:** the people at each client who organize those events.
- **Bookings:** the events themselves, each with a status, a date and a contract value.

The data came from Event Sales as messy JSON files: phone numbers in different formats, statuses spelled several ways, duplicate clients, and missing fields. Event Book cleans that data on import, stores it in Postgres with its rules enforced, and gives the sales team one place to see the booking pipeline and manage their records.

## How it is built

```
Angular app (web/)  ──HTTP──▶  Express API (api/)  ──SQL──▶  Postgres
localhost:4200                 localhost:3000
```

- **`api/`:** an Express 5 REST API. Request bodies are checked with zod, and the tables have SQL `CHECK` constraints and foreign keys of their own.
- **`web/`:** an Angular 22 app built with standalone components, signals, reactive forms and Angular Material tables.
- **`DESIGN.md`:** the six main design decisions, each with its reason.

## Running it

You need Node.js and a running Postgres server.

1. **Database settings.** Copy `.env.example` to `api/.env` and set `DATABASE_URL` to an empty Postgres database. `PORT` is the API's port, and `CORS_ORIGIN` must match the Angular app's address.
2. **API:**
   ```
   cd api
   npm install
   npm run migrate   # creates the tables; safe to run again
   npm run seed      # imports data/*.json; wipes and reloads all data each time
   npm run dev       # http://localhost:3000, restarts on file changes
   ```
3. **Web app,** in a second terminal:
   ```
   cd web
   npm install
   npm start         # http://localhost:4200
   ```

Running `npm run seed` again at any time puts the data back to its starting state. This is handy after a demo.

## What the app does

| Page | What you can do |
|---|---|
| **Dashboard** | See every booking status with its count and total contract value, plus the open-pipeline total. Clicking a status card opens the bookings list filtered to that status. |
| **Bookings** | A sortable, paged table of all bookings. The status filter is stored in the URL (`?status=`), so links and the back button keep the filter. |
| **Clients** | A sortable, paged table of clients, with a name search and an industry filter. |
| **Client detail** | A client's details, its planners and its bookings, with buttons to edit, delete, add a planner or add a booking. |
| **Forms** | Create and edit clients, planners and bookings. In the booking form, the planner list only shows the chosen client's planners. Errors from the server appear under the field they belong to. Leaving a form with unsaved changes asks for confirmation first. |

## API

Every list endpoint accepts `limit` (1–200, default 20) and `offset`, and returns `{ count, total, limit, offset, items }`.

| Method and path | Notes |
|---|---|
| `GET /clients` | Optional filters: `q` (name search), `industry`, `type` |
| `GET /clients/:id`, `/clients/:id/planners`, `/clients/:id/bookings` | |
| `POST /clients`, `PUT /clients/:id`, `DELETE /clients/:id` | Delete answers 409 while the client still has planners or bookings |
| `GET /planners` | Optional filters: `q`, `clientId` |
| `GET /planners/:id`, `POST /planners`, `PUT /planners/:id`, `DELETE /planners/:id` | Deleting a planner keeps their bookings and clears the booking's planner |
| `GET /bookings` | Optional filters: `status`, `clientId` |
| `GET /bookings/:id`, `POST /bookings`, `PUT /bookings/:id`, `DELETE /bookings/:id` | |
| `GET /reports/booking-pipeline` | Count and total contract value for each of the six statuses |
| `GET /health` | `{ "status": "ok" }` |

Errors come back as `{ error, message }` JSON:

- **400** (`validation_failed`): the request is invalid. The response also has a `field` naming what failed, for example `limit`.
- **404** (`not_found`): the record doesn't exist.
- **409** (`conflict`): a business rule blocked the change, such as a duplicate client name.

## Import rules

`npm run seed` reads `api/data/clients.json`, `planners.json` and `bookings.json`. Each record is cleaned up, merged, kept or rejected, and the script prints how many records of each kind were loaded and rejected, with the reasons. The whole import runs as one transaction, so if anything fails, nothing changes.

**Cleaning applied to every record**
- Text is trimmed, and empty text counts as missing.
- Phone numbers are reformatted as `555-123-4567`. A leading `1` is dropped; any other length counts as missing.
- Emails are stored in lowercase.
- Industry, client type and status are matched ignoring case. In statuses, `-` and `_` are read as spaces.
- Dates are accepted as `YYYY-MM-DD` or `MM/DD/YYYY`.
- `$` and `,` are removed from money amounts.

**Clients**
- A client with no name is rejected.
- Clients with the same name (ignoring case) are merged into the first one, and their planners and bookings move to it.
- An unknown type becomes `Prospect`.
- An unknown industry is left empty.

**Planners**
- A planner is rejected if their first or last name is missing, if their client doesn't exist, or if their email is already used by another planner.

**Bookings**
- A booking is rejected if its name, status, date or contract value is missing, or if its client doesn't exist.
- It is also rejected if its status isn't one of the six known ones, if its value is negative, or if it is Completed with a value of $0.
- If a booking names a planner who doesn't exist or works for a different client, the booking is kept and the planner is cleared.

`touchpoints.json` is not imported.

## Business rules

These rules are checked by the API, and the database enforces them as well:

- A booking's status is one of: Inquiry, Tentative Hold, Contract Sent, Deposit Received, Completed or Cancelled.
- A Completed booking must have a contract value above $0. Contract values are never negative and have at most two decimal places.
- A booking's planner must work for the booking's client.
- Client names are unique (ignoring case), and planner emails are unique.
- A client can't be deleted while it has planners or bookings.
- A planner can't move to a different client while they still have bookings.

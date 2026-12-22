# Order Assignment System 2.0

The admin & operations console for the **Order Assignment** platform. It lets
operations and engineering teams configure the data and rules that decide
**which 3PL partner / hub an order is assigned to**, run the assignment engine
manually, and audit every decision the engine makes.

This repository contains the React administration UI and a FastAPI backend. The
backend provides the REST API, authentication, assignment pipeline, audit log,
and SQLAlchemy persistence. The frontend can also be run against a separately
hosted API by setting its API base URL.

---

## Table of contents

- [What this app does](#what-this-app-does)
- [Feature map](#feature-map)
- [Tech stack & why each library is here](#tech-stack--why-each-library-is-here)
- [Architecture](#architecture)
- [Authentication (important)](#authentication-important)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Backend setup](#backend-setup)
- [Backend configuration](#backend-configuration)
- [Database and seed data](#database-and-seed-data)
- [API behavior](#api-behavior)
- [Environment variables](#environment-variables)
- [NPM scripts](#npm-scripts)
- [Build & deployment](#build--deployment)
- [Coding conventions](#coding-conventions)
- [File header standard](#file-header-standard)

---

## What this app does

The backend runs an **assignment pipeline**: given an order (type, service
type, product, warranty, destination postal code), it selects an algorithm
**profile**, loads scoring **parameters**, generates candidate **hubs**, scores
them (distance, capacity, custom modules), and picks a **winner** hub/partner.

This UI is where humans:

1. **Maintain the master data** the engine reads — 3PL partners, hubs, postal
   code coverage, service categories/types, order types.
2. **Configure the algorithm** — profiles, parameter definitions, external
   scoring modules (model registry).
3. **Run & inspect** — trigger the pipeline manually (dry-run) and watch a
   step-by-step trace, browse the live assignment log, and trace any past order.
4. **Audit & version** — view profile version history, diff profiles, and read
   the system change log.

---

## Feature map

Navigation is grouped in the sidebar (see [`src/data/menuData.ts`](src/data/menuData.ts)):

| Group | Page | Route | Purpose |
|---|---|---|---|
| Overview | Dashboard | `/dashboard` | KPI cards + recent assignments + recent audit activity |
| Geography | Country | `/country` | CRUD countries |
| Geography | State | `/state` | CRUD states (per country) |
| Geography | City | `/city` | CRUD cities (per state) |
| Geography | Postal Code | `/postal-code` | CRUD postal codes + their map coordinates |
| Master Data | 3PL Partners | `/3pl-partners` | CRUD service providers |
| Master Data | 3PL Order Mapping | `/3pl-order-mapping` | Map partners ↔ order types |
| Master Data | Category Type | `/category-type` | Category types per order type |
| Master Data | Service Category | `/service-category` | Category priorities per partner/order |
| Master Data | Warranty Entitlement | `/warranty-entitlement` | Map partners ↔ warranty types |
| Master Data | Service Type | `/service-type` | Service types by product/order/category |
| Master Data | Hub | `/hub` | CRUD distribution hubs (+ bulk edit) |
| Master Data | Hub Order Type Mapping | `/hub-order-type-mapping` | Which hub handles which order type, with capacity |
| Master Data | Coverage | `/coverage` | Postal-code → hub coverage (+ map, batch import) |
| Algorithm Config | Order Types | `/order-types` | CRUD order types |
| Algorithm Config | Algorithm Profiles | `/algorithm-profiles` | Build/edit scoring profiles |
| Algorithm Config | Parameter Definitions | `/parameter-definitions` | Define scoring parameters |
| Ext Modules | Module Registry | `/model-registry` | Register external scoring modules |
| Assignment Execution | Assignment Log | `/assignment-log` | Browse/export every assignment |
| Assignment Execution | Assignment Trace | `/assignment-log/trace/:orderId` | Replay the engine's steps for one past order |
| Assignment Execution | Manual Trigger | `/manual-trigger` | Dry-run the pipeline with custom input |
| Audit & Versioning | Version History | `/version-history` | Profile version timeline |
| Audit & Versioning | Profile Diff Viewer | `/profile-diff` | Compare two profile versions |
| Audit & Versioning | System Change Log | `/system-log` | Global audit log |
| Settings | User Management | `/users` | Users & roles |

---

## Tech stack & why each library is here

### Core

| Package | Version | Why it's here |
|---|---|---|
| **react** / **react-dom** | 19 | UI library. Uses the React 19 runtime (and the React Compiler — see below). |
| **typescript** | 5.9 | Static typing across the whole codebase. |
| **vite** | 7 | Dev server + build tool. Fast HMR, ESM-native, fronts the production build (`tsc -b && vite build`). |
| **@vitejs/plugin-react** | 5 | Vite ↔ React integration (Fast Refresh, JSX). Configured to run the React Compiler Babel plugin. |
| **babel-plugin-react-compiler** | 1 | The **React Compiler** — auto-memoizes components/hooks at build time, reducing the need for manual `useMemo`/`useCallback`. Wired in [`vite.config.ts`](vite.config.ts). |

### Routing & state

| Package | Version | Why it's here |
|---|---|---|
| **react-router-dom** | 7 | Client-side routing. Route table + guards live in [`src/routes`](src/routes). |
| **@reduxjs/toolkit** | 2 | App state (currently the auth slice). Standard RTK store. |
| **react-redux** | 9 | React bindings for the Redux store. |
| **redux-persist** | 6 | Persists the auth slice to `localStorage` so a refresh keeps the user "logged in" (the route guard reads this synchronously). |

### Data fetching

| Package | Version | Why it's here |
|---|---|---|
| **axios** | 1 | HTTP client. A single configured instance ([`src/services/api.ts`](src/services/api.ts)) carries the base URL, auth header, and global 401 handling; every service module builds on it via the [`apiHandler`](src/services/apiHandler.ts) wrapper. |

### UI / components

| Package | Version | Why it's here |
|---|---|---|
| **antd** | 6 | Primary component library (modals, selects, inputs, buttons, `message` toasts). Themed via `ConfigProvider` in [`src/App.tsx`](src/App.tsx). |
| **@tanstack/react-table** | 8 | Headless table engine powering the shared [`DataTable`](src/components/table/DataTable.tsx) (sorting/columns); column defs live in [`src/data`](src/data). |
| **@headlessui/react** | 2 | Unstyled, accessible primitives used for a few bespoke interactive bits. |
| **@heroicons/react** | 2 | Icon set used in the layout/toolbars. |
| **framer-motion** | 12 | Animations/transitions. |
| **react-hot-toast** | 2 | Lightweight toast notifications (success/error) used by the API layer and pages. |
| **clsx** | 2 | Tiny utility for conditionally composing `className` strings. |

### Maps (Coverage)

| Package | Version | Why it's here |
|---|---|---|
| **leaflet** | 1.9 | Map rendering engine. |
| **react-leaflet** | 5 | React bindings for Leaflet; used by [`CoverageMap`](src/components/coverage/CoverageMap.tsx) to visualize partner/hub coverage. |
| **@types/leaflet** | 1.9 | Type definitions for Leaflet. |

### Forms

| Package | Version | Why it's here |
|---|---|---|
| **react-hook-form** | 7 | Form state/validation support for the dynamic, config-driven forms. |

### Styling

| Package | Version | Why it's here |
|---|---|---|
| **tailwindcss** | 3.4 | Utility-first CSS. Config in [`tailwind.config.ts`](tailwind.config.ts). |
| **postcss** + **autoprefixer** | — | Tailwind's build pipeline + vendor prefixing. |
| Design tokens | — | Theme variables (colors, radii) live in `src/index.css` and are mapped 1:1 into the Ant Design theme in `App.tsx`. |

### Tooling (dev only)

| Package | Why it's here |
|---|---|
| **eslint**, **@eslint/js**, **typescript-eslint**, **globals** | Linting (flat config in [`eslint.config.js`](eslint.config.js)). |
| **eslint-plugin-react-hooks** | Enforces the Rules of Hooks. |
| **eslint-plugin-react-refresh** | Keeps components Fast-Refresh-safe. |
| **prettier** + **prettier-plugin-tailwindcss** | Code formatting; auto-sorts Tailwind classes. |
| **@vitejs/plugin-basic-ssl** | Optional local HTTPS (currently commented out in `vite.config.ts`). |
| **@types/node**, **@types/react**, **@types/react-dom** | Type definitions. |

---

## Architecture

```
                       ┌────────────────────────────────────────┐
   main.tsx  ─────────▶│ <Provider> (Redux) + <PersistGate>      │
                       │   └ <App> (antd ConfigProvider + Toaster)│
                       │        └ <AppRoutes> (BrowserRouter)     │
                       └────────────────────────────────────────┘
                                        │
                 ┌──────────────────────┴───────────────────────┐
        Public routes (/login, /error)            Protected routes
                                                  <ProtectedRoute> guards on
                                                  Redux `auth.isAuthenticated`
                                                        │
                                              <Layout> (Sidebar + Header)
                                                        │
                                                   Page component
                                                        │
                              services/* (axios) ──▶ apiHandler ──▶ api.ts
                                                        │
                                                  REST backend
```

- **Pages** ([`src/pages`](src/pages)) own data fetching and local UI state.
- **Data layer** ([`src/data`](src/data)) holds TanStack column definitions and
  dynamic-form field configs, keeping presentation config out of the pages.
- **Services** ([`src/services`](src/services)) are thin, typed wrappers around
  REST endpoints. They all go through [`apiHandler`](src/services/apiHandler.ts),
  which standardizes success/error toasts and unwraps the response envelope.
- **Shared components** ([`src/components`](src/components)) — the generic
  `DataTable`, dynamic form modal, layout shell, the coverage map, and the
  assignment-trace visualizer.
- **Utilities** ([`src/utils`](src/utils)) — auth/token helpers, location-name
  resolution, file download, online status, toast wrapper.

The backend wraps responses in an envelope: `{ status, message, data }` (and
sometimes a doubly-nested `data.data` or a paginated `data.content`). Pages and
helpers defensively unwrap whichever shape arrives.

### Reusable building blocks

- **`DataTable`** — a generic `@tanstack/react-table` grid with optional search,
  server-side sorting (per-column `enableSorting`), server-side pagination, row
  action slots, and a responsive mobile layout. Each page supplies a column
  definition array from `src/data` and wires the paging/sort callbacks to its API.
- **`DynamicForm`** — a configuration-driven modal form. Instead of hand-writing
  a form per entity, a page passes a `fields` config (name, label, type,
  required, options, cascading `onChange`) and the renderer produces the inputs,
  prefill, and custom validation. The form never calls APIs directly — it hands
  validated values back to the parent.
- **`AssignmentTrace`** — visualizes the pipeline response as a step timeline;
  each step's detail expands into a table (JSON arrays → multi-column,
  `key=value`/objects → Field/Value).

---

## Authentication (important)

Auth is **JWT-based**, attached as a Bearer header — not via cookies.

**Why:** the backend returns the JWT both as a `Set-Cookie` **and** in the login
response body. The cookie is sent as `SameSite=None` **without** the `Secure`
flag, so browsers reject and discard it — which means cookie-based auth silently
fails (every protected request returns `401`). To work around this without a
backend change, the app:

1. On login, reads the `token` from the `/auth/login` response body and stores
   it in `localStorage` ([`utils/auth.ts`](src/utils/auth.ts)).
2. Attaches it as `Authorization: Bearer <token>` on every request via an axios
   **request interceptor** in [`services/api.ts`](src/services/api.ts).
3. On `401`, a **response interceptor** clears the token + Redux auth state and
   redirects to `/login?reason=unauthorized`.

Route protection ([`ProtectedRoute`](src/routes/ProtectedRoute.tsx)) gates on the
persisted Redux `auth.isAuthenticated` flag for a synchronous render decision;
real server-side expiry is caught by the 401 interceptor.

> If the backend is later fixed to send `SameSite=None; Secure`, the app can
> revert to pure cookie auth (`withCredentials` is already set everywhere).

Google SSO is also supported (redirect to `/oauth2/authorization/google`, then
the callback hydrates the user via `/auth/getuserdetails`).

---

## Project structure

```
src/
├─ app/                  # Redux store + slices
│  ├─ auth/authSlice.ts  # user / roles / isAuthenticated
│  └─ store.ts           # configureStore + redux-persist
├─ components/
│  ├─ coverage/          # Leaflet coverage map
│  ├─ form/              # DynamicForm + entity-specific form modals
│  ├─ layout/            # Layout shell, Sidebar, Header, Loader, error/offline screens
│  ├─ table/             # Generic DataTable + row action buttons + export button
│  └─ trace/             # AssignmentTrace pipeline visualizer
├─ data/                 # TanStack column defs + dynamic-form field configs + menu
├─ pages/                # One component per route (data fetching + page state)
├─ routes/               # AppRoutes (route table) + ProtectedRoute (auth guard)
├─ services/             # Typed REST wrappers (axios instance + per-domain modules)
├─ utils/                # auth/token, location-name resolver, download, toast, online hook
├─ App.tsx               # antd theme + Toaster + routes
├─ main.tsx              # Redux Provider + PersistGate bootstrap
└─ index.css             # Tailwind layers + design tokens
```

---

## Getting started

**Prerequisites:** Node.js 18+ (Node 20/22 recommended) and npm.

```bash
# 1. Install dependencies
npm install

# 2. Configure the API base URL (see below)
#    create .env  →  VITE_API_BASE_URL=/api

# 3. Start the dev server (http://localhost:5173)
npm run dev
```

Open <http://localhost:5173> and sign in with a valid backend account.

---

## Environment variables

Create a `.env` file in the project root:

```env
VITE_API_BASE_URL=/api
```

- `VITE_API_BASE_URL` — base URL of the Order Assignment REST API. If unset,
  the code falls back to the test environment URL above.

> Never commit credentials or secrets to this repo. `.env` is git-ignored; only
> the non-secret `VITE_API_BASE_URL` belongs there.

`vite.config.ts` also defines a dev proxy: requests to `/api/*` are proxied to
the backend (`changeOrigin`, path-rewritten to strip `/api`) — useful for
avoiding CORS in local development.

### Backend settings

The API reads its settings from environment variables (a `.env` file is loaded
by `python-dotenv`):

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./order_assignment.db` | SQLAlchemy database URL. SQLite is suitable for local development; PostgreSQL can be used for shared environments. |
| `FRONTEND_URL` | `http://localhost:5173` | Frontend origin used to build password reset links and the Google sign-in redirect. |
| `ADMIN_EMAIL` | `admin@example.com` | Initial administrator username created by the seed command. |
| `ADMIN_PASSWORD` | `Admin@123` | Initial administrator password created by the seed command. Set a private value before seeding a non-local database. |

The backend `.env` file belongs in `backend/`, because the API is normally run
with `backend/` as the working directory. Keep database credentials and custom
administrator credentials out of source control.

---

## Backend setup

**Prerequisites:** Python 3.10 or newer and pip. From the repository root:

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux instead:
# source .venv/bin/activate
python -m pip install -r requirements.txt
```

Create `backend/.env` if you need to override the defaults, then initialize a
local database and sample records:

```bash
python -m app.seed
```

Start the development API server from the same `backend/` directory:

```bash
uvicorn app.main:app --reload
```

The API listens at `http://localhost:8000`. Check `GET /health` for a simple
health response and open `/docs` for the interactive OpenAPI page. The frontend
defaults to a hosted test API URL; to use this local API, set the frontend
`VITE_API_BASE_URL` to `/api` and ensure the Vite proxy target points to
`http://localhost:8000` in `vite.config.ts`.

---

## Database and seed data

SQLAlchemy models are declared in [`backend/app/models.py`](backend/app/models.py).
At startup `backend/app/main.py` calls `Base.metadata.create_all`, which creates
missing tables but does not migrate existing tables. PostgreSQL DDL is also
provided in [`backend/database/schema.sql`](backend/database/schema.sql), and
[`backend/database/create_database.sql`](backend/database/create_database.sql)
contains database creation SQL for PostgreSQL deployments.

`python -m app.seed` creates tables and inserts initial records only when the
database has no users. The starter data includes an administrator, roles,
sample geographic records, partners, hubs, coverage, service rules, and a
default versioned algorithm profile. If users already exist, the command exits
without making changes. Change the seed administrator credentials through
`ADMIN_EMAIL` and `ADMIN_PASSWORD` before running it against a shared database.

The main data areas are:

- **Accounts and access:** users, roles, and expiring bearer-token sessions.
- **Catalog and geography:** countries, states, cities, postal codes, partners,
  hubs, order types, categories, warranties, and service classifications.
- **Assignment configuration:** coverage rules, parameter definitions, external
  parameter models, algorithm profiles, parameters, and location conditions.
- **Operational history:** profile snapshots, assignment requests/results, and
  audit events.

SQLite foreign-key checks are enabled by the backend connection hook. For a
PostgreSQL database, set `DATABASE_URL` to a SQLAlchemy URL such as
`postgresql+psycopg://user:password@host:5432/database`.

---

## API behavior

Most API endpoints return a JSON envelope with `status`, `message`, and `data`.
List endpoints commonly place rows and page metadata inside `data` (for example
`content`, `totalElements`, and `totalPages`). The shared helpers in
[`backend/app/common.py`](backend/app/common.py) build these envelopes and
provide paging, sorting, spreadsheet import/export, and audit support.

Except for login, password reset, the configured Google authorization entry,
and `/health`, requests require a valid session. The login response provides a
Bearer token and also sets an HTTP-only cookie. Authorization is role-aware:
administrators can manage all areas, editors can perform permitted operational
changes, and viewers are limited to read operations. The exact policy is
implemented in [`backend/app/auth.py`](backend/app/auth.py).

The assignment endpoints validate incoming order details against configured
order types and postal codes, choose an applicable active profile by geographic
specificity, resolve service categories and candidate hubs, apply configured
parameters, and save an assignment log with the request and trace/result. The
assignment log and trace pages in the UI read this operational history. Password
reset links are printed to the backend terminal because no mail provider is
configured. Google sign-in is a redirect placeholder and requires OAuth
credentials and implementation before it can authenticate users.

---

## Backend dependencies

Python dependencies are listed in [`backend/requirements.txt`](backend/requirements.txt):
FastAPI exposes the REST API, Uvicorn runs the ASGI application, SQLAlchemy maps
records to SQLite or PostgreSQL, `psycopg` is the PostgreSQL driver,
`python-multipart` handles file uploads, `openpyxl` reads and writes Excel
spreadsheets, and `python-dotenv` loads local configuration.

---

## NPM scripts

| Script | Command | Description |
|---|---|---|
| `npm run dev` | `vite` | Start the dev server with HMR. |
| `npm run build` | `tsc -b && vite build` | Type-check the project, then produce a production build in `dist/`. |
| `npm run preview` | `vite preview` | Serve the production build locally to verify it. |
| `npm run lint` | `eslint .` | Lint the codebase. |

> **Tip:** if a hot-reloaded change doesn't appear (or you see a stale-module
> error), hard-refresh (`Ctrl+Shift+R`); if it persists, restart the dev server,
> and as a last resort `rm -rf node_modules/.vite && npm run dev`.

---

## Build & deployment

```bash
npm run build      # → dist/
npm run preview    # sanity-check the build
```

The output in `dist/` is a static SPA and can be hosted on any static host
(e.g. AWS Amplify). Because it's a client-side-routed SPA, the host must
**rewrite all unknown paths to `index.html`** so deep links (e.g.
`/assignment-log`) resolve.

Set `VITE_API_BASE_URL` at build time to point at the correct backend
environment.

---

## Coding conventions

- **TypeScript everywhere.** Avoid `any` in new code where practical.
- **Services are the only place that talk to the network.** Pages call services;
  they don't call `axios`/`fetch` directly.
- **Column defs and form configs live in `src/data`**, not inline in pages.
- **User-facing errors** surface through `react-hot-toast` / antd `message` (and
  the global 401 interceptor) — not `console.*`. The codebase is kept free of
  stray `console` statements.
- **File headers.** Every source file starts with the TONAL copyright banner,
  followed by a short JSDoc header describing its purpose. See
  [File header standard](#file-header-standard) below.
- **Function headers.** Exported functions, components and hooks carry a JSDoc
  block stating what they do, their `@param`s and what they `@return`.
- **Formatting** is handled by Prettier (with Tailwind class sorting); linting by
  ESLint (flat config, React Hooks + Refresh rules).

---

## File header standard

Every `.ts`, `.tsx`, `.js`, `.css` and `.html` file in this project opens with
the same copyright banner. Only the **Purpose** line changes — it names the file
and says in plain words what that file is for.

```js
/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  App.tsx file - root component that sets the theme, toast messages and routes
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
```

Notes:

- In `index.html` the banner is written as an HTML comment (`<!-- … -->`) and
  sits **immediately after** `<!doctype html>`, because the doctype must stay
  the first line of the document.
- JSON files (`package.json`, `tsconfig*.json`) carry **no** banner — the JSON
  format does not allow comments.
- Below the banner, keep the existing JSDoc summary that explains the file in
  more detail; the banner is a legal notice, not documentation.

When you add a new file, copy the banner and change only the `Purpose` line.

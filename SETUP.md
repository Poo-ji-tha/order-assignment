# Order Assignment Tool - local setup

    frontend (React/Vite, this folder)  ->  /api  ->  backend/ (Python FastAPI)  ->  database

The frontend no longer calls any remote server. Requirements: Python 3.10+, Node.js 20.19+ or 22.12+.

## Step 1 - Choose a database

### Option A: SQLite (easiest, nothing to install)
Nothing to do. The file `backend/order_assignment.db` is created for you. Go to step 2.

### Option B: PostgreSQL
1. Install PostgreSQL from https://www.postgresql.org/download/ and remember the `postgres` password you set.
2. Open a terminal in `backend/` and create the user and database:

       psql -U postgres -h localhost -f database/create_database.sql

   (Windows: if `psql` is not found, use "SQL Shell (psql)" or pgAdmin and run the two statements
   in that file one at a time.)
3. Tables are created automatically in step 2. To create them by hand instead:

       psql -U oa_user -h localhost -d order_assignment -f database/schema.sql

## Step 2 - Start the backend

    cd backend
    python -m venv venv
    venv\Scripts\activate          # Windows (PowerShell or cmd)
    source venv/bin/activate       # macOS / Linux
    pip install -r requirements.txt
    copy .env.example .env         # Windows   (macOS/Linux: cp .env.example .env)

For PostgreSQL, edit `.env`: comment the SQLite `DATABASE_URL` and uncomment the PostgreSQL one.
You can also change the admin email and password there, before the next command.

    python -m app.seed             # creates tables, admin user and sample data (run once)
    uvicorn app.main:app --reload --port 8000

API documentation: http://localhost:8000/docs (log in first with POST /auth/login).

## Step 3 - Start the frontend (second terminal, project root)

    npm install
    npm run dev

Open http://localhost:5173 and sign in with `admin@example.com` / `Admin@123`
(click the **Sign in** button).

## Try an assignment
On Manual Trigger choose order type Installation, product type Trainer, service type Standard,
and postal code 78701 (United States / Texas / Austin).

## Where the Python code is

| File (backend/app) | Endpoints |
|---|---|
| auth.py | /auth/* (login, logout, password reset), role checks |
| routers/catalog.py | country, state, city, postalcode, partner, hub, ordertype, map, huborderttype, category, service type, classification, warranty, parameters, models, dashboard, audit |
| routers/coverage.py | /restcoverage/* |
| routers/algorithm.py | /algorithmprofile/*, /algorithmversion/* |
| routers/assignment.py | /assignment/*, /assignmentlog/* and the assignment rules |
| routers/users.py | /registration/*, /roles/* |
| models.py | database tables |

## Things to know
- **Assignment rules are new code.** The original server logic is not in the frontend, so
  `routers/assignment.py` implements: profile match by location -> coverage -> warranty ->
  capacity (daily maximum) -> weighted score of PRIORITY and DISTANCE (lowest wins).
  Other parameters and external model URLs are saved but not executed. Check this against your real rules.
- Google sign-in is not configured. Users need a password; for accounts created without one,
  use "Forgot password?" and open the link printed in the backend terminal.
- Excel imports run within the upload request, so the progress bar does not show percentages.
- Search, sorting and paging happen in Python: fine for thousands of rows, not for very large tables.
- Before putting this online: change the passwords, serve over HTTPS (and mark the login cookie
  `secure` in auth.py), add login rate limiting, and have your web server forward `/api` to the backend.

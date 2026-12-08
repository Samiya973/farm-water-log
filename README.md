# Farm Water Log

A small full-stack app for the Airrigate full stack intern assignment. It records a farm's daily water meter readings, checks their quality, and works out how much water the farm saved after irrigation automation was installed.

- Backend: Python, FastAPI, SQLAlchemy 2, SQLite
- Frontend: React, TypeScript, Vite, Tailwind CSS, shadcn/ui (the chart uses shadcn's chart component, built on Recharts)

I used FastAPI and SQLite because the brief prefers them. SQLite needs no setup, so the app runs on a fresh machine without installing a database server. The database file is created automatically on first start.

## Run it

You need Python 3.11 or newer and Node 20 or newer.

### 1. Backend

Windows (PowerShell):

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

macOS or Linux:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The API runs on http://localhost:8000 and the interactive docs are at http://localhost:8000/docs. The SQLite file `backend/farm_water_log.db` is created on first start. If PowerShell blocks the activate script, run `Set-ExecutionPolicy -Scope Process Bypass` first.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The backend only allows requests from that address (CORS), so use that port. To point the frontend at a different API, set `VITE_API_URL`.

### 3. Try the sample data

1. In the app, click **Add farm** and create Green Acres: owner R. Sharma, 4.5 hectares, sugarcane, drip, automation installed 2026-09-01.
2. Open the farm, click **Add readings**, and upload `green_acres_readings.csv`.

### Tests

```bash
cd backend
python -m pytest -v
```

There are 33 tests. They cover the summary calculation, each validation rule, every endpoint with its status codes, and one end-to-end test that loads the sample CSV and checks the exact numbers below. Each test uses its own in-memory database, so the tests never touch the real database file.

Frontend checks: `npm run build` (type-checks and builds) and `npm run lint`.

## Project layout

```
backend/
  app/
    main.py          app setup, CORS, shared error format
    database.py      engine, session, SQLite foreign keys switched on
    models.py        SQLAlchemy tables and SQL constraints
    schemas.py       request and response shapes
    validation.py    every reading rule (reject and flag), in one place
    summary.py       baseline, savings and credits (a pure function)
    csv_import.py    row-by-row CSV processing
    routers/         farms.py and readings.py (the endpoints)
  tests/             pytest suite and the sample CSV
frontend/
  src/pages/         Farms list, Farm detail, Add readings
  src/components/    summary cards, chart, readings table, forms
  src/lib/api.ts     the only file that talks to the backend
```

## Data model

Two SQL tables. The rules are enforced in the database as well as in the application code.

**farms**

| Column | Type | Notes |
|---|---|---|
| id | integer | primary key |
| name, owner_name, crop | text | required |
| area_hectares | float | CHECK (area_hectares > 0) |
| irrigation_type | text | CHECK in ('flood', 'drip', 'sprinkler') |
| automation_installed_on | date | required |
| created_at | datetime | |

**meter_readings**

| Column | Type | Notes |
|---|---|---|
| id | integer | primary key |
| farm_id | integer | FOREIGN KEY to farms.id |
| reading_date | date | UNIQUE together with farm_id |
| volume_m3 | float | CHECK (volume_m3 >= 0) |
| source | text | CHECK in ('manual', 'csv') |
| is_flagged | boolean | |
| flag_reason | text | nullable |

SQLite does not enforce foreign keys unless asked, so `database.py` turns them on for every connection.

## API

| Method | Path | Purpose |
|---|---|---|
| POST | /farms | Create a farm (201) |
| GET | /farms | List farms, optional `?crop=` filter (case-insensitive) |
| GET | /farms/{id} | Farm details (404 if missing) |
| PATCH | /farms/{id} | Update any farm fields |
| POST | /farms/{id}/readings | Add one reading (201, 409 duplicate, 422 invalid) |
| GET | /farms/{id}/readings | List readings sorted by date, optional `?from=&to=` |
| POST | /farms/{id}/readings/upload | Upload a CSV, returns the saved, flagged and rejected report |
| GET | /farms/{id}/summary | Baseline, post-automation use, savings and credits |

Errors are always JSON with a `detail` string the frontend can show. Validation errors (422) also include an `errors` list of `{field, message}` so forms can mark the right field. A file that cannot be processed at all (empty, wrong columns, not text) returns 400.

## How the rules work

All reading rules are in `backend/app/validation.py`, and both the single-reading endpoint and the CSV importer call the same functions.

Rejected (not stored): negative volume, a date in the future, or a reading that already exists for that farm and date (409 on the single endpoint).

Flagged (stored, marked, left out of the summary): volume more than 3 times the median of the farm's stored readings, checked only once the farm has at least 5 readings. During a CSV upload, rows saved earlier in the same file count as stored. The flag reason reads like: `Over 3× farm median (395.0 m³ vs median 119.3 m³)`.

The summary (`backend/app/summary.py`) uses only unflagged readings. Baseline is readings before the automation date and post is readings on or after it. Water saved is the sum of (baseline daily minus each post reading), never below zero, and credits are that total divided by 1,000, rounded down. If either period has no readings, the response has `status: "insufficient_data"` and no numbers, and the UI explains why.

## Assumptions

- The median for flagging uses all stored readings, including ones that were flagged earlier.
- A reading is judged against the data stored at the moment it arrives. Flags are not recalculated when more data is added later, and readings added out of date order can be judged differently from the same data added in order.
- CSV row numbers start at 1 for the first data row (the header is not counted). Blank lines are skipped. Dates must be `YYYY-MM-DD`.
- "Future" means after today's date on the server.
- Duplicate dates inside one CSV file are rejected the same way as duplicates against stored data: the first one wins.
- Numbers in the summary are rounded to 2 decimal places. `reduction_percent` is null in the unlikely case the baseline is exactly zero.
- Crop is free text. The crop filter ignores case, and the filter list in the UI is built from the crops of the farms it has loaded.
- The summary is calculated on every request from the stored readings, so changing a farm's automation date through PATCH changes its summary immediately.
- No login, as the brief allows. The database file is not committed.

## What the app found in the sample file

`green_acres_readings.csv` covers 1 July to 31 October 2026. Uploading it to Green Acres gives 122 saved, 2 flagged and 4 rejected.

Rejected rows:

| Row | Reason |
|---|---|
| 21 | Duplicate date 2026-07-15 |
| 46 | Invalid date '2026-08-12x' |
| 61 | Volume cannot be negative |
| 91 | Reading date is in the future |

Flagged rows (stored but excluded from the summary):

| Date | Volume | Reason |
|---|---|---|
| 2026-08-20 | 395.0 m³ | Over 3× farm median (median 119.3 m³) |
| 2026-10-05 | 365.0 m³ | Over 3× farm median (median 113.7 m³) |

Summary: 60 baseline readings and 60 post-automation readings. Baseline 119.57 m³ per day, post-automation 82.03 m³ per day, a 31.39% reduction, 2,252.2 m³ saved, 2 credits.

Uploading the same file a second time saves nothing and rejects every row as a duplicate, which shows the unique constraint working.

## What I would improve with another week

- Edit and delete for farms and readings, with the flags re-evaluated when data changes.
- Database migrations with Alembic, and PostgreSQL support through the existing `DATABASE_URL` setting.
- Pagination for the readings list, and a date-range filter in the UI.
- A typed API client generated from the OpenAPI spec, instead of the hand-written types in `frontend/src/types.ts`.
- Code-splitting the frontend, since the charting library makes the main bundle larger than 500 kB.
- Frontend tests, and a `docker-compose.yml` that starts the backend, frontend and database together.
- Showing flag decisions with the median that was used, so a reviewer can audit them.
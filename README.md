<div align="center">

# 💧 Farm Water Log

**Log a farm's daily water meter readings, catch bad data automatically, and measure how much water irrigation automation actually saved.**

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)
![React](https://img.shields.io/badge/React-TypeScript-61DAFB?logo=react&logoColor=black)
![Tailwind](https://img.shields.io/badge/Tailwind-shadcn%2Fui-06B6D4?logo=tailwindcss&logoColor=white)
![Tests](https://img.shields.io/badge/pytest-33%20passing-brightgreen)

Built for the **Airrigate · Full Stack Intern Assignment**

[Quick start](#-quick-start-under-5-minutes) · [What it found](#-what-it-found-in-the-sample-data) · [Design decisions](#-design-decisions) · [API](#-api) · [Roadmap](#-what-id-build-with-another-week)

<!-- Add a screenshot or GIF of the Farm detail page here: -->
<!-- ![Farm detail page](docs/farm-detail.png) -->

</div>

---

## ✨ The result at a glance

Uploading the sample file (`green_acres_readings.csv`) to **Green Acres** gives:

| 📥 Saved | 🚩 Flagged | ❌ Rejected | 📉 Reduction | 💧 Water saved | 🪙 Credits |
|:---:|:---:|:---:|:---:|:---:|:---:|
| **122** | **2** | **4** | **31.39%** | **2,252.2 m³** | **2** |

Daily use dropped from **119.57 m³** (before automation) to **82.03 m³** (after), measured over 60 clean readings in each period.

---

## 🧠 What it does

- **Register farms** and filter them by crop.
- **Log readings** one at a time, or upload a CSV and get a row-by-row report.
- **Reject** impossible data (negative volume, future dates, duplicates).
- **Flag** suspicious spikes (over 3× the farm's median), keep them visible, and leave them out of the maths.
- **Summarise** baseline vs post-automation use, water saved and credits earned.
- **Visualise** daily volume on a chart with the automation date marked and flagged readings in a different colour.

---

## 🚀 Quick start (under 5 minutes)

**You need:** Python 3.11+ and Node 20+. No database server: SQLite creates its file on first start.

### 1. Backend

<details open>
<summary><b>macOS / Linux</b></summary>

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```
</details>

<details>
<summary><b>Windows (PowerShell)</b></summary>

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

If PowerShell blocks the activate script, run `Set-ExecutionPolicy -Scope Process Bypass` first.
</details>

API: http://localhost:8000 · Interactive docs: http://localhost:8000/docs

### 2. Frontend (second terminal)

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. CORS only allows this origin, so use this port. To point at a different API, set `VITE_API_URL`.

### 3. Try the sample data

1. Click **Add farm** and create: `Green Acres` · owner `R. Sharma` · `4.5` ha · `sugarcane` · `drip` · automation installed `2026-09-01`.
2. Open the farm → **Add readings** → upload `green_acres_readings.csv`.
3. Watch the summary cards, chart and rejected-rows report fill in.

### 🧪 Tests

```bash
cd backend && python -m pytest -v
```

**33 tests** covering the summary maths, every validation rule, every endpoint and its status codes, plus an **end-to-end test** that loads the sample CSV and asserts the exact numbers above. Each test uses its own in-memory database, so your real data is never touched.

Frontend checks: `npm run build` (type-check + build) and `npm run lint`.

---

## 🔍 What it found in the sample data

The file covers **1 July → 31 October 2026** and contains deliberately bad rows. All were caught, each with a clear reason.

### ❌ Rejected (not stored): 4 rows

| Row | Raw value | Why |
|:---:|---|---|
| 21 | `2026-07-15,118.0` | Duplicate date 2026-07-15 |
| 46 | `2026-08-12x,101.0` | Invalid date `'2026-08-12x'` |
| 61 | `2026-08-28,-14.0` | Volume cannot be negative |
| 91 | `2027-01-15,80.0` | Reading date is in the future |

### 🚩 Flagged (stored, shown, excluded from the summary): 2 rows

| Date | Volume | Reason |
|---|---:|---|
| 2026-08-20 | 395.0 m³ | Over 3× farm median (median 119.3 m³) |
| 2026-10-05 | 365.0 m³ | Over 3× farm median (median 113.7 m³) |

### 📊 Summary

| Metric | Value |
|---|---:|
| Baseline readings used | 60 |
| Post-automation readings used | 60 |
| Baseline daily use | 119.57 m³ |
| Post-automation daily use | 82.03 m³ |
| Reduction | 31.39% |
| Water saved | 2,252.2 m³ |
| Credits (1 per 1,000 m³) | 2 |

> **Idempotent by design:** uploading the same file twice saves nothing and rejects every row as a duplicate. That is the unique constraint doing its job.

> **Note on "future" dates:** a date counts as future relative to the server's clock. The results above hold for any day after 31 Oct 2026. Run against an earlier clock date and the later October rows would (correctly) be rejected too.

<details>
<summary><b>Check the formula by hand</b></summary>

Baseline `100, 110, 90` → `baseline_daily = 100`. Post `70, 80` → `post_daily = 75`.

```
reduction  = (100 − 75) / 100       = 25%
water_saved = (100 − 70) + (100 − 80) = 50 m³
credits     = floor(50 / 1000)       = 0
```
</details>

---

## 🏗️ How it fits together

```mermaid
flowchart LR
    UI["React + shadcn/ui"] -->|"src/lib/api.ts"| API["FastAPI routers"]
    API --> VAL["validation.py<br/>reject + flag rules"]
    API --> CSV["csv_import.py<br/>row by row"]
    CSV --> VAL
    API --> SUM["summary.py<br/>pure function"]
    VAL --> DB[("SQLite<br/>constraints enforced")]
    SUM --> DB
```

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
    routers/         farms.py and readings.py
  tests/             pytest suite and the sample CSV
frontend/
  src/pages/         Farms list, Farm detail, Add readings
  src/components/    summary cards, chart, readings table, forms
  src/lib/api.ts     the only file that talks to the backend
```

---

## 🎯 Design decisions

| Decision | Why |
|---|---|
| **FastAPI + SQLite** | The brief prefers them. SQLite means zero setup on a fresh machine; the DB file is created automatically. |
| **One validation module** | The single-reading endpoint and CSV importer call the same functions, so the rules can never drift apart. |
| **Rules enforced twice** | Application code *and* SQL `CHECK` / `UNIQUE` / `FOREIGN KEY` constraints. SQLite ignores foreign keys by default, so `database.py` switches them on per connection. |
| **Summary as a pure function** | `summary.py` takes readings in and returns numbers out, which makes it trivial to test and reason about. |
| **Flag, don't delete** | Suspicious readings stay visible with a readable reason, but never skew the baseline or savings. |
| **Computed on request** | Summaries are never stored, so changing a farm's automation date via `PATCH` updates its summary immediately. |
| **One API file in the frontend** | Everything that touches the backend lives in `src/lib/api.ts`. |

### Data model

**`farms`**

| Column | Type | Notes |
|---|---|---|
| id | integer | primary key |
| name, owner_name, crop | text | required |
| area_hectares | float | `CHECK (area_hectares > 0)` |
| irrigation_type | text | `CHECK IN ('flood', 'drip', 'sprinkler')` |
| automation_installed_on | date | required |
| created_at | datetime | |

**`meter_readings`**

| Column | Type | Notes |
|---|---|---|
| id | integer | primary key |
| farm_id | integer | foreign key → `farms.id` |
| reading_date | date | `UNIQUE` together with `farm_id` |
| volume_m3 | float | `CHECK (volume_m3 >= 0)` |
| source | text | `CHECK IN ('manual', 'csv')` |
| is_flagged | boolean | |
| flag_reason | text | nullable |

---

## 📡 API

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/farms` | Create a farm (201) |
| `GET` | `/farms` | List farms, optional `?crop=` (case-insensitive) |
| `GET` | `/farms/{id}` | Farm details (404 if missing) |
| `PATCH` | `/farms/{id}` | Update any farm fields |
| `POST` | `/farms/{id}/readings` | Add one reading (201 · 409 duplicate · 422 invalid) |
| `GET` | `/farms/{id}/readings` | Readings sorted by date, optional `?from=&to=` |
| `POST` | `/farms/{id}/readings/upload` | Upload CSV → saved / flagged / rejected report |
| `GET` | `/farms/{id}/summary` | Baseline, post-automation use, savings, credits |

**Errors are always JSON** with a `detail` string the UI can show. Validation errors (422) also include an `errors` list of `{field, message}` so forms can highlight the right field. A file that can't be processed at all (empty, wrong columns, not text) returns 400.

<details>
<summary><b>Example: CSV upload response</b></summary>

```json
{
  "saved": 122,
  "flagged": 2,
  "rejected": [
    { "row": 21, "reason": "Duplicate date 2026-07-15" },
    { "row": 46, "reason": "Invalid date '2026-08-12x'" },
    { "row": 61, "reason": "Volume cannot be negative" },
    { "row": 91, "reason": "Reading date is in the future" }
  ]
}
```
</details>

---

## 📐 The rules, precisely

| Outcome | Condition |
|---|---|
| ❌ **Reject** (not stored) | Negative volume · date in the future · reading already exists for that farm and date (409 on the single endpoint) |
| 🚩 **Flag** (stored, excluded from summary) | Volume > 3× the median of the farm's stored readings, checked only once the farm has ≥ 5 readings. Rows saved earlier in the same CSV count as stored. |
| 📊 **Summary** | Unflagged readings only. Baseline = before the automation date, post = on or after it. Saved = Σ(baseline daily − reading), floored at 0. Credits = saved ÷ 1,000, rounded down. |
| ⚠️ **insufficient_data** | Either period has no readings → no numbers, and the UI explains why. |

Example flag reason: `Over 3× farm median (395.0 m³ vs median 119.3 m³)`

---

## 📝 Assumptions

- The flagging median uses all stored readings, including ones flagged earlier.
- A reading is judged against the data stored **at the moment it arrives**. Flags are not recalculated later, so the same data added in a different order can be judged differently.
- CSV row numbers start at 1 for the first data row (header not counted). Blank lines are skipped. Dates must be `YYYY-MM-DD`.
- "Future" means after today's date on the server.
- Duplicate dates inside one CSV are handled like duplicates against stored data: the first one wins.
- Summary numbers are rounded to 2 decimal places. `reduction_percent` is `null` if the baseline is exactly zero.
- Crop is free text; the filter ignores case, and the UI filter list is built from the crops of loaded farms.
- No login (the brief allows this). The database file is not committed.

---

## 🔭 What I'd build with another week

- [ ] Edit and delete for farms and readings, with flags re-evaluated when data changes
- [ ] Alembic migrations and PostgreSQL via the existing `DATABASE_URL` setting
- [ ] Pagination for readings and a date-range filter in the UI
- [ ] A typed API client generated from the OpenAPI spec, replacing hand-written types in `frontend/src/types.ts`
- [ ] Code-splitting (the charting library pushes the main bundle past 500 kB)
- [ ] Frontend tests and a `docker-compose.yml` for one-command startup
- [ ] Show the median used for each flag decision so a reviewer can audit it

---

<div align="center">

Built by **Samiya** · 🎥 [Walkthrough video](#) · 💻 [Source](#)

</div>
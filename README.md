<div align="center">

# 💧 Farm Water Log

**Log a farm's daily water meter readings, catch bad data automatically, and measure how much water irrigation automation actually saved.**

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)
![React](https://img.shields.io/badge/React-TypeScript-61DAFB?logo=react&logoColor=black)
![Tailwind](https://img.shields.io/badge/Tailwind-shadcn%2Fui-06B6D4?logo=tailwindcss&logoColor=white)
![Tests](https://img.shields.io/badge/pytest-33%20tests-brightgreen)

Built for the **Airrigate · Full Stack Intern Assignment**

[Quick start](#-quick-start-under-5-minutes) · [What it found](#-what-it-found-in-the-sample-data) · [Design decisions](#-design-decisions) · [API](#-api) · [Roadmap](#-what-id-build-with-another-week)

<br>

<img src="docs/demo.gif" alt="Demo: add a farm, upload the sample CSV, see the summary and chart" width="850">

🎥 **[Watch the full 3-5 minute walkthrough](https://www.loom.com/share/5fc6af849c71412cb1d7e81a9712e49a)** <!-- replace # with your Loom link -->

</div>

---

## ✨ The result at a glance

Uploading the sample file (`green_acres_readings.csv`) to **Green Acres** gives:

| 📥 Saved | 🚩 Flagged | ❌ Rejected | 📉 Reduction | 💧 Water saved | 🪙 Credits |
|:---:|:---:|:---:|:---:|:---:|:---:|
| **122** | **2** | **4** | **31.39%** | **2,252.2 m³** | **2** |

Daily use dropped from **119.57 m³** (before automation) to **82.03 m³** (after), measured over 60 clean readings in each period.

<img src="docs/farm-detail.png" alt="Farm detail page with five summary cards and a chart marking the automation date and flagged readings" width="850">

*The farm detail page: summary cards, a daily-use chart with the automation date marked (dashed line), and the two flagged readings in red.*

---

## 🧠 What it does

- **Register farms** and filter them by crop.
- **Log readings** one at a time, or upload a CSV and get a row-by-row report.
- **Reject** impossible data (negative volume, future dates, duplicates, unreadable values).
- **Flag** suspicious spikes (over 3× the farm's median), keep them visible, and leave them out of the maths.
- **Summarise** baseline vs post-automation use, water saved and credits earned.
- **Show errors clearly:** validation and duplicate errors from the API appear as readable messages next to the form.

<table>
<tr>
<td width="50%"><img src="docs/farm-list.png" alt="Farms list with crop filter open"><br><sub><b>Farms list</b> with the crop filter</sub></td>
<td width="50%"><img src="docs/error-state.png" alt="Duplicate date error shown under the reading form"><br><sub><b>Error state:</b> a 409 duplicate shown to the user, not swallowed</sub></td>
</tr>
</table>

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

API: http://localhost:8000 · Interactive docs: http://localhost:8000/docs · Health check: http://localhost:8000/health

### 2. Frontend (second terminal)

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**.

> **Keep the frontend on port 5173.** The backend's CORS rules allow `http://localhost:5173` and `http://127.0.0.1:5173` only. If Vite starts on another port because 5173 is busy, the app shows a network error until you free that port. To point the frontend at a different API, set `VITE_API_URL`.

### 3. Try the sample data

1. Click **Add farm** and create: `Green Acres` · owner `R. Sharma` · `4.5` ha · `sugarcane` · `drip` · automation installed `2026-09-01`.
2. Open the farm → **Add readings** → choose **`backend/tests/green_acres_readings.csv`** → **Upload**.
3. Go back to the farm to see the summary cards, chart and flagged rows.

To start over with a clean slate, stop the backend and delete `backend/farm_water_log.db`. It is recreated on the next start.

### 🧪 Tests

```bash
cd backend
python -m pytest -v
```

**33 tests** covering the summary maths, every validation rule, every endpoint and its status codes, plus an **end-to-end test** that loads the sample CSV and asserts the exact numbers in this README. Each test uses its own in-memory database, so your real data is never touched.

Frontend checks: `npm run build` (type-check + build) and `npm run lint`.

---

## 🔍 What it found in the sample data

The file covers **1 July → 31 October 2026** and contains deliberately bad rows. All were caught, each with a clear reason.

<img src="docs/csv-upload-result.png" alt="CSV upload result: 122 saved, 2 flagged, 4 rejected, with a table of rejected rows and reasons" width="850">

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

<img src="docs/readings-table.png" alt="Readings table with the 20 August row highlighted and its flag reason visible" width="850">

*Flagged rows are highlighted and show the reason, so a reviewer can see exactly why a reading was excluded.*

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

> **How "saved" is counted:** `saved` is every row stored, including flagged ones. 122 saved = 120 clean + 2 flagged. Flagged rows are stored but excluded from the summary, which is why the summary uses 60 + 60 = 120 readings.

> **Idempotent by design:** uploading the same file twice saves nothing and rejects every row as a duplicate. That is the unique constraint doing its job.

> **Note on "future" dates:** a date counts as future relative to the server's clock. The results above hold for any day after 31 Oct 2026. Run the app with an earlier clock date and the later October rows would (correctly) be rejected too.

### 🧮 Verified by hand on a tiny farm

To prove the formulas independently of the large file, I created a second farm (automation installed `2026-09-01`) and uploaded this file:

```csv
reading_date,volume_m3
2026-08-01,100
2026-08-02,110
2026-08-02,95
2026-08-03,abc
2026-08-04,-5
2026-09-16,60
```

| Check | Expected (by hand) | App shows |
|---|---|---|
| Upload report | 3 saved · 0 flagged · 3 rejected | ✅ same |
| Baseline daily | (100 + 110) / 2 = 105 m³ | ✅ 105 |
| Post daily | 60 m³ | ✅ 60 |
| Reduction | (105 − 60) / 105 = 42.86% | ✅ 42.86% |
| Water saved | 105 − 60 = 45 m³ | ✅ 45 |
| Credits | floor(45 / 1000) = 0 | ✅ 0 |

The duplicate date, the non-numeric `abc` and the negative volume are each rejected with their own reason. Nothing is flagged because the farm has fewer than 5 stored readings, which exercises the "skip the median check below 5 readings" rule.

<table>
<tr>
<td width="50%"><img src="docs/test-farm-upload.png" alt="Upload result for the tiny test farm"><br><sub>Upload report for the tiny farm</sub></td>
<td width="50%"><img src="docs/test-farm-summary.png" alt="Summary for the tiny test farm: 105, 60, 42.86%, 45 m³, 0 credits"><br><sub>Summary matches the hand calculation</sub></td>
</tr>
</table>

<details>
<summary><b>The brief's own worked example</b></summary>

Baseline `100, 110, 90` → `baseline_daily = 100`. Post `70, 80` → `post_daily = 75`.

```
reduction   = (100 − 75) / 100          = 25%
water_saved = (100 − 70) + (100 − 80)   = 50 m³
credits     = floor(50 / 1000)          = 0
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
docs/                demo GIF and screenshots used in this README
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

<img src="docs/api-docs.png" alt="Swagger UI listing all farm and reading endpoints" width="850">

*Interactive docs at `/docs`, generated from the code.*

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
| `GET` | `/health` | Liveness check |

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
| ❌ **Reject** (not stored) | Negative volume · non-numeric volume · invalid date · date in the future · reading already exists for that farm and date (409 on the single endpoint) |
| 🚩 **Flag** (stored, excluded from summary) | Volume > 3× the median of the farm's stored readings, checked only once the farm has ≥ 5 readings. Rows saved earlier in the same CSV count as stored. |
| 📊 **Summary** | Unflagged readings only. Baseline = before the automation date, post = on or after it. Saved = Σ(baseline daily − reading), floored at 0. Credits = saved ÷ 1,000, rounded down. |
| ⚠️ **insufficient_data** | Either period has no readings → no numbers, and the UI explains why. |

Example flag reason: `Over 3× farm median (395.0 m³ vs median 119.3 m³)`

---

## 📝 Assumptions

- `saved` in the upload report counts every stored row, including flagged ones (122 saved = 120 clean + 2 flagged).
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

Built by **Samiya Kamal** · 🎥 [Walkthrough video](https://www.loom.com/share/5fc6af849c71412cb1d7e81a9712e49a) · 💻 [Source](https://github.com/Samiya973/farm-water-log)

</div>
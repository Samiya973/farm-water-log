from pathlib import Path

from tests.conftest import FARM

SAMPLE = Path(__file__).parent / "green_acres_readings.csv"


def test_sample_file_matches_answer_key(client):
    farm = client.post("/farms", json=FARM).json()
    resp = client.post(
        f"/farms/{farm['id']}/readings/upload",
        files={"file": ("green_acres_readings.csv", SAMPLE.read_bytes(), "text/csv")},
    )
    assert resp.status_code == 200
    report = resp.json()

    assert report["saved"] == 122
    assert report["flagged"] == 2
    assert report["rejected"] == [
        {"row": 21, "reason": "Duplicate date 2026-07-15"},
        {"row": 46, "reason": "Invalid date '2026-08-12x'"},
        {"row": 61, "reason": "Volume cannot be negative"},
        {"row": 91, "reason": "Reading date is in the future"},
    ]

    readings = client.get(f"/farms/{farm['id']}/readings").json()
    flagged = {r["reading_date"]: r for r in readings if r["is_flagged"]}
    assert set(flagged) == {"2026-08-20", "2026-10-05"}
    assert flagged["2026-08-20"]["volume_m3"] == 395.0

    summary = client.get(f"/farms/{farm['id']}/summary").json()
    assert summary["status"] == "ok"
    assert summary["baseline_readings_count"] == 60
    assert summary["post_readings_count"] == 60
    assert summary["baseline_daily"] == 119.57
    assert summary["post_daily"] == 82.03
    assert summary["reduction_percent"] == 31.39
    assert summary["water_saved_m3"] == 2252.2
    assert summary["credits"] == 2
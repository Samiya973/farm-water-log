from tests.conftest import FARM


def post_reading(client, farm_id, d, v):
    return client.post(f"/farms/{farm_id}/readings", json={"reading_date": d, "volume_m3": v})


def test_create_and_get_farm(client):
    r = client.post("/farms", json=FARM)
    assert r.status_code == 201
    farm_id = r.json()["id"]
    got = client.get(f"/farms/{farm_id}")
    assert got.status_code == 200 and got.json()["name"] == "Green Acres"


def test_create_farm_validation_error_shape(client):
    r = client.post("/farms", json={**FARM, "area_hectares": 0, "name": "  "})
    assert r.status_code == 422
    body = r.json()
    assert "detail" in body and {e["field"] for e in body["errors"]} == {"area_hectares", "name"}


def test_invalid_irrigation_type_rejected(client):
    assert client.post("/farms", json={**FARM, "irrigation_type": "rain"}).status_code == 422


def test_farm_not_found(client):
    assert client.get("/farms/999").status_code == 404
    assert client.get("/farms/999/summary").status_code == 404
    assert client.get("/farms/999/readings").status_code == 404
    assert post_reading(client, 999, "2026-08-01", 10).status_code == 404


def test_crop_filter_is_case_insensitive(client, farm):
    client.post("/farms", json={**FARM, "name": "Wheat Farm", "crop": "wheat"})
    assert len(client.get("/farms").json()) == 2
    found = client.get("/farms", params={"crop": "SUGARCANE"}).json()
    assert [f["name"] for f in found] == ["Green Acres"]
    assert client.get("/farms", params={"crop": "rice"}).json() == []


def test_patch_farm_partial_update(client, farm):
    r = client.patch(f"/farms/{farm['id']}", json={"crop": "wheat"})
    assert r.status_code == 200
    assert r.json()["crop"] == "wheat" and r.json()["name"] == "Green Acres"
    assert client.patch(f"/farms/{farm['id']}", json={"area_hectares": -1}).status_code == 422
    assert client.patch("/farms/999", json={"crop": "x"}).status_code == 404


def test_add_reading_success_and_errors(client, farm):
    fid = farm["id"]
    ok = post_reading(client, fid, "2026-08-01", 100)
    assert ok.status_code == 201
    assert ok.json()["source"] == "manual" and ok.json()["is_flagged"] is False
    assert post_reading(client, fid, "2026-08-01", 100).status_code == 409
    neg = post_reading(client, fid, "2026-08-02", -5)
    assert neg.status_code == 422 and "negative" in neg.json()["detail"]
    fut = post_reading(client, fid, "2999-01-01", 5)
    assert fut.status_code == 422 and "future" in fut.json()["detail"]
    assert post_reading(client, fid, "not-a-date", 5).status_code == 422


def test_outlier_manual_reading_is_flagged(client, farm):
    fid = farm["id"]
    for day in range(1, 6):
        post_reading(client, fid, f"2026-08-0{day}", 100)
    r = post_reading(client, fid, "2026-08-10", 400)
    assert r.status_code == 201 and r.json()["is_flagged"] is True
    assert "Over 3× farm median" in r.json()["flag_reason"]


def test_list_readings_sorted_and_filtered(client, farm):
    fid = farm["id"]
    for d in ["2026-08-03", "2026-08-01", "2026-08-02"]:
        post_reading(client, fid, d, 10)
    dates = [r["reading_date"] for r in client.get(f"/farms/{fid}/readings").json()]
    assert dates == ["2026-08-01", "2026-08-02", "2026-08-03"]
    ranged = client.get(f"/farms/{fid}/readings", params={"from": "2026-08-02", "to": "2026-08-02"})
    assert [r["reading_date"] for r in ranged.json()] == ["2026-08-02"]
    assert client.get(f"/farms/{fid}/readings", params={"from": "bad"}).status_code == 422


def upload(client, fid, content: bytes, name="r.csv"):
    return client.post(f"/farms/{fid}/readings/upload", files={"file": (name, content, "text/csv")})


def test_upload_report(client, farm):
    csv_text = b"reading_date,volume_m3\n2026-08-01,100\n2026-08-01,100\n2026-08-02,-3\n2026-08-03,abc\n2026-08-04,50\n"
    r = upload(client, farm["id"], csv_text)
    assert r.status_code == 200
    body = r.json()
    assert body["saved"] == 2 and body["flagged"] == 0
    assert [x["row"] for x in body["rejected"]] == [2, 3, 4]
    assert body["rejected"][0]["reason"] == "Duplicate date 2026-08-01"


def test_upload_rows_saved_earlier_count_towards_median(client, farm):
    rows = "\n".join(f"2026-08-0{i},100" for i in range(1, 6)) + "\n2026-08-10,500\n"
    r = upload(client, farm["id"], ("reading_date,volume_m3\n" + rows).encode())
    assert r.json()["saved"] == 6 and r.json()["flagged"] == 1


def test_upload_bad_files_return_400(client, farm):
    fid = farm["id"]
    assert upload(client, fid, b"").status_code == 400
    assert upload(client, fid, b"date,volume\n2026-08-01,5\n").status_code == 400
    assert upload(client, fid, b"\xff\xfe\x00\x01").status_code == 400
    assert upload(client, 999, b"reading_date,volume_m3\n").status_code == 404


def test_summary_endpoint_insufficient_then_ok(client, farm):
    fid = farm["id"]
    assert client.get(f"/farms/{fid}/summary").json()["status"] == "insufficient_data"
    post_reading(client, fid, "2026-08-31", 100)
    post_reading(client, fid, "2026-09-01", 80)
    s = client.get(f"/farms/{fid}/summary").json()
    assert s["status"] == "ok" and s["water_saved_m3"] == 20
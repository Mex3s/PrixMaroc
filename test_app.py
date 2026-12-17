import time

import pytest
from fastapi.testclient import TestClient

import app
from matching import centimes


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(app, "DB", tmp_path / "test.sqlite")
    monkeypatch.setattr(app, "MODE", "demo")
    with TestClient(app.app) as c:
        yield c


def test_search_and_history(client):
    assert client.get("/").status_code == 200
    data = client.get("/api/search", params={"q":"iphone17"}).json()
    assert data["mode"] == "demo" and len(data["sources"]) == 3
    assert len(data["groups"]) == 3
    new, used, large = data["groups"]
    assert new["model"] == "iPhone 17" and new["variant"] == "256 GB"
    assert [o["centimes"] for o in new["offers"]] == [999000,1049000,1070000]
    assert all(o["url"] is None for o in new["offers"])
    assert used["condition"] == "used" and used["offers"][0]["centimes"] == 810000
    assert large["variant"] == "512 GB"
    again = client.get("/api/search?q=iPhone+17+256Go&condition=new").json()
    assert again["groups"] == [new]
    assert len(client.get("/api/history", params={"key":new["key"]}).json()) == 6
    assert len(client.get("/api/history", params={"key":used["key"]}).json()) == 3


@pytest.mark.parametrize("q,category,count", [
    ("iPhone 17 Pro","phone",2), ("Galaxy S25","phone",3),
    ("Samsung 55DU7000","TV",3), ("ThinkPad T14","laptop",3)
])
def test_variants(client, q, category, count):
    groups = client.get("/api/search", params={"q":q,"category":category}).json()["groups"]
    assert len(groups) == 1 and len(groups[0]["offers"]) == count


def test_validation(client):
    for query in ["q=%20","q=x&condition=damaged","q=x&category=unknown"]:
        assert client.get("/api/search?" + query).status_code == 422
    assert not client.get("/api/search?q=doesnotexist").json()["groups"]


def test_prices():
    assert centimes("9.990,50 DH") == 999050
    assert centimes("9 990,00 Dhs") == centimes("9990 MAD")
    for invalid in ["", "1 EUR", "0", "1 00", "-3", "free"]:
        with pytest.raises(ValueError):
            centimes(invalid)


def test_timeout(client, monkeypatch):
    original = app.read_feed

    def read(path):
        if path.stem == "Atlas":
            time.sleep(.35)
        return original(path)
    monkeypatch.setattr(app, "read_feed", read)
    monkeypatch.setattr(app, "TIMEOUT", .15)
    data = client.get("/api/search?q=iphone+17").json()
    assert data["sources"][0]["status"] == "timeout"
    assert len(data["groups"][0]["offers"]) == 2


def test_approved_catalogue_isolation(client, monkeypatch, tmp_path):
    monkeypatch.setattr(app, "ROOT", tmp_path)
    monkeypatch.setattr(app, "MODE", "approved")
    assert client.get("/api/search?q=iPhone").status_code == 503
    folder = tmp_path / "approved"
    folder.mkdir()
    (folder / "Store.csv").write_text(
        "title,category,condition,price_mad,url\n"
        "iPhone 17 256GB,phone,new,1234,https://example.org/item\n"
        "iPhone 17 256GB,phone,new,50,javascript:alert(1)\n"
    )
    data = client.get("/api/search?q=iphone+17").json()
    assert data["mode"] == "approved"
    assert len(data["groups"][0]["offers"]) == 1
    assert data["groups"][0]["offers"][0]["shop"] == "Store"

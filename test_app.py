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


def test_product_details_are_read_only(client):
    search = client.get("/api/search", params={"q": "iphone 17", "condition": "all"}).json()
    group = next(item for item in search["groups"] if item["variant"] == "256 GB" and item["condition"] == "new")
    import sqlite3
    with sqlite3.connect(app.DB) as con:
        before = (con.execute("SELECT COUNT(*) FROM searches").fetchone()[0],
                  con.execute("SELECT COUNT(*) FROM observations").fetchone()[0])
    detail = client.get("/api/product", params={"key": group["key"], "category": "phone"})
    history = client.get("/api/history", params={"key": group["key"]})
    with sqlite3.connect(app.DB) as con:
        after = (con.execute("SELECT COUNT(*) FROM searches").fetchone()[0],
                 con.execute("SELECT COUNT(*) FROM observations").fetchone()[0])
    assert detail.status_code == 200 and history.status_code == 200
    data = detail.json()
    assert data["key"] == group["key"]
    assert (data["model"], data["variant"], data["condition"], data["mode"]) == (
        "iPhone 17", "256 GB", "new", "demo")
    assert [offer["centimes"] for offer in data["offers"]] == [999000, 1049000, 1070000]
    assert all(offer["url"] is None for offer in data["offers"])
    assert data["checked"] == max(offer["observed_at"] for offer in data["offers"])
    assert before == after
    assert client.get("/api/product", params={"key": "bad-key"}).status_code == 404
    assert client.get("/api/product", params={"key": "iPhone 17|1 TB|new"}).status_code == 404


def test_product_lookup_does_not_create_the_database_or_tables(client):
    assert not app.DB.exists()
    assert client.get("/api/product", params={"key": "iPhone 17|256 GB|new"}).status_code == 404
    assert not app.DB.exists()


def test_product_details_include_only_approved_urls(client, monkeypatch, tmp_path):
    monkeypatch.setattr(app, "ROOT", tmp_path)
    monkeypatch.setattr(app, "MODE", "approved")
    folder = tmp_path / "approved"
    folder.mkdir()
    (folder / "Store.csv").write_text(
        "title,category,condition,price_mad,url\n"
        "iPhone 17 256GB,phone,new,1234,https://example.org/item\n"
    )
    (folder / "Bad.csv").write_text(
        "title,category,condition,price_mad,url\n"
        "iPhone 17 256GB,phone,new,1300,http://example.org/not-approved\n"
    )
    search = client.get("/api/search", params={"q": "iphone 17"}).json()
    key = search["groups"][0]["key"]
    data = client.get("/api/product", params={"key": key, "category": "phone"}).json()
    assert data["mode"] == "approved"
    assert data["offers"] == [{
        "shop": "Store",
        "centimes": 123400,
        "observed_at": data["checked"],
        "url": "https://example.org/item",
    }]
    # A direct link without ?category still receives approved HTTPS links.
    assert client.get("/api/product", params={"key": key}).json()["offers"] == data["offers"]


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


def test_empty_history_does_not_create_database(client):
    response = client.get("/api/history", params={"key": "iPhone 17|256 GB|new"})
    assert response.status_code == 200
    assert response.json() == []
    assert not app.DB.exists()

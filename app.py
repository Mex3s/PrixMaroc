"""Local PrixMaroc prototype. No website crawling."""
import asyncio
import csv
import os
import re
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from fastapi import FastAPI, Query, HTTPException
from fastapi.staticfiles import StaticFiles

from matching import centimes, clean, identify, match

ROOT = Path(__file__).parent
MODE = os.getenv("PRIX_MODE", "demo")
if MODE not in {"demo", "approved"}:
    raise RuntimeError("PRIX_MODE must be demo or approved")
DB = ROOT / f"{MODE}.sqlite"
TIMEOUT = 5
app = FastAPI(title="PrixMaroc", version="0.1")


def read_feed(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        if not {"title", "category", "condition", "price_mad", "url"} <= set(reader.fieldnames or []):
            raise ValueError("Invalid columns")
        return list(reader)


async def collect(path):
    try:
        rows = await asyncio.wait_for(asyncio.to_thread(read_feed, path), timeout=TIMEOUT)
        return {"name": path.stem, "status": "ok"}, rows
    except TimeoutError:
        return {"name": path.stem, "status": "timeout"}, []
    except (OSError, csv.Error, ValueError):
        return {"name": path.stem, "status": "unavailable"}, []


def connect():
    con = sqlite3.connect(DB)
    con.execute("CREATE TABLE IF NOT EXISTS searches(id INTEGER PRIMARY KEY, query TEXT, searched_at TEXT)")
    con.execute("""CREATE TABLE IF NOT EXISTS observations(
        search_id INTEGER, product TEXT, shop TEXT, price INTEGER, observed_at TEXT)""")
    return con


def save(query, groups, timestamp):
    with closing(connect()) as con, con:
        sid = con.execute("INSERT INTO searches(query,searched_at) VALUES(?,?)", (query, timestamp)).lastrowid
        con.executemany("INSERT INTO observations VALUES(?,?,?,?,?)", [
            (sid, group["key"], item["shop"], item["centimes"], timestamp)
            for group in groups for item in group["offers"]
        ])


def history_rows(key):
    if not DB.exists():
        return []
    uri = f"{DB.resolve().as_uri()}?mode=ro"
    with closing(sqlite3.connect(uri, uri=True)) as con:
        con.row_factory = sqlite3.Row
        return [dict(r) for r in con.execute("""
            SELECT shop, price AS centimes, observed_at FROM observations
            WHERE product=? ORDER BY search_id DESC, price LIMIT 60""", (key,))]


@app.get("/api/history")
def history(key: str = Query(min_length=1, max_length=160)):
    return history_rows(key)


def approved_url(value):
    url = (value or "").strip()
    parsed = urlsplit(url)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username:
        return None
    return url


def approved_offer_urls(model, variant, condition, category):
    """Match latest observations to approved catalogue URLs without writing data."""
    if MODE != "approved":
        return {}
    urls = {}
    folder = ROOT / "approved"
    for path in sorted(folder.glob("*.csv")) if folder.is_dir() else []:
        try:
            rows = read_feed(path)
        except (OSError, csv.Error, ValueError):
            continue
        for row in rows:
            try:
                row_category = row["category"]
                if row_category not in {"phone", "TV", "laptop"}:
                    continue
                if category and row_category != category:
                    continue
                if row["condition"] != condition:
                    continue
                if identify(row["title"], row_category) != (model, variant):
                    continue
                url = approved_url(row["url"])
                if url:
                    urls.setdefault((path.stem, centimes(row["price_mad"])), url)
            except (ValueError, TypeError, AttributeError, KeyError):
                continue
    return urls


@app.get("/api/product")
def product(key: str = Query(min_length=1, max_length=160),
            category: Literal["phone", "TV", "laptop"] | None = None):
    parts = key.split("|")
    if len(parts) != 3 or not parts[0] or not parts[1] or parts[2] not in {"new", "used"}:
        raise HTTPException(404, "Product not found.")
    model, variant, condition = parts
    if not DB.exists():
        raise HTTPException(404, "No recorded observations for this product.")
    uri = f"{DB.resolve().as_uri()}?mode=ro"
    with closing(sqlite3.connect(uri, uri=True)) as con:
        con.row_factory = sqlite3.Row
        rows = [dict(r) for r in con.execute("""
            SELECT search_id, shop, price AS centimes, observed_at FROM observations
            WHERE product=? ORDER BY search_id DESC, price""", (key,))]
    if not rows:
        raise HTTPException(404, "No recorded observations for this product.")
    latest_search_id = rows[0]["search_id"]
    latest = [row for row in rows if row["search_id"] == latest_search_id]
    urls = approved_offer_urls(model, variant, condition, category)
    offers = [dict(shop=row["shop"], centimes=row["centimes"], observed_at=row["observed_at"],
                   url=urls.get((row["shop"], row["centimes"]))) for row in latest]
    return dict(key=key, model=model, variant=variant, condition=condition, mode=MODE,
                offers=offers, checked=max(row["observed_at"] for row in latest))


@app.get("/api/search")
async def search(q: str = Query(min_length=1, max_length=90),
                 category: Literal["phone", "TV", "laptop"] = "phone",
                 condition: Literal["all", "new", "used"] = "all"):
    if not re.search("[a-z0-9]", clean(q)):
        raise HTTPException(422, "Enter a model name or number.")
    files = sorted((ROOT / MODE).glob("*.csv"))
    if not 1 <= len(files) <= 3:
        raise HTTPException(503, "Configure one to three CSV catalogues.")
    responses = await asyncio.gather(*(collect(f) for f in files))
    grouped = {}
    for source, rows in responses:
        for row in rows:
            try:
                key = match(row, q, category, condition)
                if not key:
                    continue
                amount = centimes(row["price_mad"])
                url = (row["url"] or "").strip()
                parsed = urlsplit(url)
                if MODE == "approved" and (parsed.scheme != "https" or not parsed.hostname or parsed.username):
                    continue
            except (ValueError, TypeError, AttributeError, KeyError):
                continue
            grouped.setdefault(key, []).append(dict(shop=source["name"], title=row["title"],
                                                    centimes=amount, url=url if MODE == "approved" else None))
    groups = []
    for (model, variant, state), offers in sorted(grouped.items()):
        offers.sort(key=lambda item: item["centimes"])
        groups.append(dict(model=model, variant=variant, condition=state, key="|".join((model, variant, state)),
                           offers=offers))
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    await asyncio.to_thread(save, q, groups, now)
    return dict(mode=MODE, sources=[s for s, _ in responses], groups=groups, checked=now)


app.mount("/", StaticFiles(directory=ROOT / "web", html=True), name="web")


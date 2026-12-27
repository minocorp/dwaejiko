#!/usr/bin/env python3

import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

BASE_URL = "https://www.genrank.com/api/v2"
ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
RAW_DIR = DATA_DIR / "genrank_raw"
SNAPSHOT_PATH = DATA_DIR / "genrank_snapshot.json"
STATUS_PATH = DATA_DIR / "sync_status.json"
LANGUAGES = {"ko": "한국", "ja": "일본", "en": "미국"}
SEOUL = timezone(timedelta(hours=9))
LONGEST_WAIT = 65

CATEGORY_KEYS = [
    "services-financial-payments",
    "software-ecommerce-secondhand",
    "software-lifestyle-realestate",
    "software-ecommerce-shopping",
    "services-financial-banks",
    "services-financial-investing",
    "services-financial-crypto",
    "software-entertainment-videostreaming",
    "software-entertainment-webtoon",
    "software-finance-budgeting",
    "software-health-nutrition",
    "software-health-telemedicine",
    "software-health-meditation",
    "software-health-fitness",
    "software-hr-jobs",
    "software-education-study",
    "software-education-languages",
    "software-social-dating",
    "software-social-messaging",
    "software-lifestyle-navigation",
    "software-lifestyle-translation",
    "software-lifestyle-search",
    "services-travel-rideshare",
    "services-travel-booking",
    "services-food",
    "software-entertainment-musicstreaming",
    "software-entertainment-live",
    "software-productivity-notes",
    "software-productivity-storage",
    "software-productivity-todo",
    "software-finance-tax",
    "services-freelance",
]

CONSUMER_PREFIXES = (
    "software-lifestyle", "software-social", "software-entertainment", "software-health",
    "software-ecommerce", "software-finance", "software-education", "software-productivity",
    "software-security", "software-ai", "software-hr",
    "services-travel", "services-food", "services-financial", "services-realestate",
    "services-events", "services-telecom", "services-freelance",
)


def api_get(path: str, api_key: str, cache_file: Path, force: bool = False) -> dict:
    if cache_file.exists() and not force:
        return json.loads(cache_file.read_text(encoding="utf-8"))

    url = f"{BASE_URL}{path}"
    req = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Bearer {api_key}",
            "User-Agent": "dwaejiko-sync/1.0",
        },
    )
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=25) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                cache_file.parent.mkdir(parents=True, exist_ok=True)
                cache_file.write_text(
                    json.dumps(data, ensure_ascii=False, indent=2),
                    encoding="utf-8",
                )
                rem = resp.headers.get("X-Quota-Remaining", "?")
                print(f"GET {path} -> OK (day_rem={rem})")
                time.sleep(0.15)
                return data
        except urllib.error.HTTPError as e:
            wait = int(e.headers.get("Retry-After") or LONGEST_WAIT)
            if e.code != 429 or wait > LONGEST_WAIT or attempt == 2:
                raise
            print(f"429 rate-limited on {path}, waiting {wait}s...")
            time.sleep(wait + 1)


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}


def write_json(path: Path, value: dict) -> None:
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding="utf-8")


def leader_changes(snapshot: dict) -> list[dict]:
    changes = []
    for cat in snapshot["categories"]:
        for lang, rows in cat["rankings"].items():
            leader = rows[0]
            before = next((row["name"] for row in rows if row["previous_rank"] == 1), None)
            if before and before != leader["name"]:
                changes.append({"key": cat["key"], "side": lang, "week": cat["weeks"][lang], "before": before, "after": leader["name"]})
    return changes


def describe(error: Exception) -> str:
    return f"HTTP {error.code}" if isinstance(error, urllib.error.HTTPError) else type(error).__name__


def write_status(editions: dict[str, str], failures: dict[str, str]) -> None:
    now = datetime.now(timezone.utc)
    today = now.astimezone(SEOUL).date()
    weeks = ", ".join(f"{country} {editions[lang]}" for lang, country in LANGUAGES.items())
    reasons = ", ".join(f"{source} {reason}" for source, reason in failures.items())
    write_json(
        STATUS_PATH,
        {
            "state": "degraded" if failures else "ok",
            "checked_at": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "editions": editions,
            "next_monday_check": (today + timedelta(days=7 - today.weekday())).isoformat(),
            "locales": {
                lang: {"status": "error" if country in failures else "ok", "week": editions[lang]}
                for lang, country in LANGUAGES.items()
            },
            "weekly_diffs": leader_changes(read_json(SNAPSHOT_PATH)),
            "message": f"갱신 실패({reasons}). {weeks} 측정 주 유지" if failures else f"{weeks} 측정 주까지 반영",
        },
    )


def latest_weeks(api_key: str, known: dict) -> dict:
    weeks = {}
    for lang in LANGUAGES:
        runs = api_get(f"/runs?language={lang}&scope=national&weeks=4", api_key, RAW_DIR / f"runs_{lang}.json", force=True)
        completed = [run["week_start"] for run in runs.get("runs", []) if run.get("status") == "completed"]
        weeks[lang] = completed[0] if completed else known.get(lang)
    return weeks


def count_different_leaders(cats_by_lang: dict) -> dict:
    parents = {c["parent_key"] for c in cats_by_lang["ko"].values() if c.get("parent_key")}

    def leader(lang: str, key: str) -> str | None:
        leaders = cats_by_lang[lang].get(key, {}).get("leaders", [])
        return leaders[0]["name"].strip().lower() if leaders else None

    shared = [
        (leader("ko", key), leader("ja", key), leader("en", key))
        for key in cats_by_lang["ko"]
        if key not in parents and key.startswith(CONSUMER_PREFIXES)
    ]
    shared = [leaders for leaders in shared if all(leaders)]
    return {
        "total_shared_categories": len(shared),
        "ko_vs_ja_diff_leader": sum(ko != ja for ko, ja, _ in shared),
        "ko_vs_en_diff_leader": sum(ko != en for ko, _, en in shared),
    }


def refresh(snapshot: dict, lang: str, week: str, listings: dict, api_key: str) -> dict:
    saved = {cat["key"]: cat for cat in snapshot.get("categories", [])}
    categories = []
    for key in CATEGORY_KEYS:
        ranking = api_get(
            f"/categories/{key}/rankings?language={lang}&limit=10",
            api_key,
            RAW_DIR / f"rank_{key}_{lang}.json",
            force=True,
        )
        rows = [
            {field: row.get(field) for field in ("id", "slug", "name", "rank", "score", "previous_rank")}
            for row in ranking["rankings"][:10]
        ]
        if not rows:
            raise ValueError(f"{key} has no {lang} ranking")
        before = saved.get(key, {"rankings": {}, "weeks": {}})
        categories.append({
            "key": key,
            "name_ko": listings["ko"][key]["name_ko"],
            "name_ja": listings["ja"][key].get("name_ja") or listings["ko"][key].get("name_ja"),
            "name_en": listings["en"][key]["name_en"],
            "rankings": {**before["rankings"], lang: rows},
            "weeks": {**before["weeks"], lang: ranking["week_start"]},
        })
    return {
        "synced_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "editions": {**snapshot.get("editions", {}), lang: week},
        "broad_consumer_stats": count_different_leaders(listings),
        "categories": categories,
    }


def sync(api_key: str, force: bool) -> dict[str, str]:
    snapshot = read_json(SNAPSHOT_PATH)
    known = snapshot.get("editions", {})
    weeks = latest_weeks(api_key, known)
    changed = [lang for lang in LANGUAGES if force or weeks[lang] != known.get(lang)]
    if not changed:
        print("All 3 language editions unchanged; keeping the saved snapshot.")
        return {}

    listings = {}
    for lang in LANGUAGES:
        listing = api_get(f"/categories?language={lang}&limit=1000", api_key, RAW_DIR / f"categories_{lang}.json", force=True)
        listings[lang] = {c["key"]: c for c in listing["categories"]}

    failures = {}
    for lang in changed:
        try:
            snapshot = refresh(snapshot, lang, weeks[lang], listings, api_key)
        except (OSError, ValueError, KeyError) as error:
            failures[LANGUAGES[lang]] = describe(error)
            continue
        write_json(SNAPSHOT_PATH, snapshot)
        write_json(DATA_DIR / "runs_meta.json", snapshot["editions"])
        print(f"Saved the {weeks[lang]} {lang} edition of {len(CATEGORY_KEYS)} categories.")
    return failures


def main() -> int:
    api_key = os.environ.get("GENRANK_API_KEY", "").strip()
    if not api_key:
        print("GENRANK_API_KEY environment variable is required.", file=sys.stderr)
        return 1
    try:
        failures = sync(api_key, force="--force" in sys.argv)
    except (OSError, ValueError, KeyError) as error:
        failures = dict.fromkeys(LANGUAGES.values(), describe(error))
    write_status(read_json(SNAPSHOT_PATH)["editions"], failures)
    for country, reason in failures.items():
        print(f"::warning::GenRank {country} sync failed ({reason}); the last good ranking stays live.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

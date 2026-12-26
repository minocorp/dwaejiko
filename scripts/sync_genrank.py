#!/usr/bin/env python3

import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

BASE_URL = "https://www.genrank.com/api/v2"
ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
RAW_DIR = DATA_DIR / "genrank_raw"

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
            if e.code == 429:
                wait = int(e.headers.get("Retry-After", "60"))
                print(f"429 rate-limited on {path}, waiting {wait}s...")
                time.sleep(min(wait + 1, 65))
                continue
            raise
    raise RuntimeError(f"Failed after retries: {path}")


def main() -> int:
    api_key = os.environ.get("GENRANK_API_KEY", "").strip()
    if not api_key:
        print("GENRANK_API_KEY environment variable is required.", file=sys.stderr)
        return 1

    force = "--force" in sys.argv
    RAW_DIR.mkdir(parents=True, exist_ok=True)

    runs_meta = {}
    for lang in ("ko", "ja", "en"):
        runs = api_get(
            f"/runs?language={lang}&scope=national&weeks=4",
            api_key,
            RAW_DIR / f"runs_{lang}.json",
            force=True,
        )
        completed = [r for r in runs.get("runs", []) if r.get("status") == "completed"]
        runs_meta[lang] = completed[0]["week_start"] if completed else None

    prev_meta_path = DATA_DIR / "runs_meta.json"
    edition_changed = True
    if prev_meta_path.exists() and not force:
        prev_meta = json.loads(prev_meta_path.read_text(encoding="utf-8"))
        if prev_meta == runs_meta and (DATA_DIR / "genrank_snapshot.json").exists():
            print("All 3 language editions unchanged; keeping cached snapshot.")
            return 0
    refresh_data = force or edition_changed

    cats_by_lang = {}
    for lang in ("ko", "ja", "en"):
        cdata = api_get(
            f"/categories?language={lang}&limit=1000",
            api_key,
            RAW_DIR / f"categories_{lang}.json",
            force=refresh_data,
        )
        cats_by_lang[lang] = {c["key"]: c for c in cdata.get("categories", [])}

    categories_out = []
    for key in CATEGORY_KEYS:
        if key not in cats_by_lang["ko"] or key not in cats_by_lang["ja"] or key not in cats_by_lang["en"]:
            continue
        entry = {
            "key": key,
            "name_ko": cats_by_lang["ko"][key]["name_ko"],
            "name_ja": cats_by_lang["ja"][key].get("name_ja") or cats_by_lang["ko"][key].get("name_ja"),
            "name_en": cats_by_lang["en"][key]["name_en"],
            "rankings": {},
            "weeks": {},
        }
        for lang in ("ko", "ja", "en"):
            rk = api_get(
                f"/categories/{key}/rankings?language={lang}&limit=10",
                api_key,
                RAW_DIR / f"rank_{key}_{lang}.json",
                force=refresh_data,
            )
            entry["weeks"][lang] = rk.get("week_start")
            entry["rankings"][lang] = [
                {
                    "id": row["id"],
                    "slug": row["slug"],
                    "name": row["name"],
                    "rank": row["rank"],
                    "score": row["score"],
                    "previous_rank": row.get("previous_rank"),
                }
                for row in rk.get("rankings", [])[:10]
            ]
        categories_out.append(entry)

    parents = {c["parent_key"] for c in cats_by_lang["ko"].values() if c.get("parent_key")}
    prefixes = (
        "software-lifestyle", "software-social", "software-entertainment", "software-health",
        "software-ecommerce", "software-finance", "software-education", "software-productivity",
        "software-security", "software-ai", "software-hr",
        "services-travel", "services-food", "services-financial", "services-realestate",
        "services-events", "services-telecom", "services-freelance",
    )
    broad_total = 0
    broad_ko_ja_diff = 0
    broad_ko_en_diff = 0
    for k, c in cats_by_lang["ko"].items():
        if k in parents or not k.startswith(prefixes):
            continue
        lko = c.get("leaders", [])
        lja = cats_by_lang["ja"].get(k, {}).get("leaders", [])
        len_ = cats_by_lang["en"].get(k, {}).get("leaders", [])
        if lko and lja and len_:
            broad_total += 1
            if lko[0]["name"].strip().lower() != lja[0]["name"].strip().lower():
                broad_ko_ja_diff += 1
            if lko[0]["name"].strip().lower() != len_[0]["name"].strip().lower():
                broad_ko_en_diff += 1

    snapshot = {
        "synced_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "editions": runs_meta,
        "broad_consumer_stats": {
            "total_shared_categories": broad_total,
            "ko_vs_ja_diff_leader": broad_ko_ja_diff,
            "ko_vs_en_diff_leader": broad_ko_en_diff,
        },
        "categories": categories_out,
    }
    (DATA_DIR / "genrank_snapshot.json").write_text(
        json.dumps(snapshot, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    prev_meta_path.write_text(json.dumps(runs_meta, indent=2), encoding="utf-8")
    print(f"Done! Saved {len(categories_out)} categories (Top 10 each across ko/ja/en). Broad: {broad_ko_ja_diff}/{broad_total} KO!=JA.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

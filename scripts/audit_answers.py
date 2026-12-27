#!/usr/bin/env python3

import os
import re
import sys
import time
import urllib.parse

from sync_genrank import DATA_DIR, RAW_DIR, api_get, describe, read_json, write_json

AUDIT_PATH = DATA_DIR / "genrank_audit.json"
GENRANK_JA = "https://www.genrank.com/ja-jp"

MATRIX_CATEGORIES = [
    "services-financial-payments",
    "software-ecommerce-secondhand",
    "software-entertainment-webtoon",
    "services-financial-banks",
    "software-ecommerce-shopping",
    "software-entertainment-videostreaming",
    "software-lifestyle-realestate",
    "services-financial-crypto",
]

QUESTIONS = {
    "digital-payment-services-ja": "services-financial-payments",
    "payment-apps-small-businesses-ja": "services-financial-payments",
    "ecommerce-best-general-2-ja": "software-ecommerce-secondhand",
    "ecommerce-secondhand-best-general-ja": "software-ecommerce-secondhand",
    "banks-small-business-accounts-ja": "services-financial-banks",
    "financial-banks-best-general-ja": "services-financial-banks",
    "apps-reading-manga-ja": "software-entertainment-webtoon",
    "entertainment-webtoon-best-general-2-ja": "software-entertainment-webtoon",
    "ecommerce-shopping-best-general-2-ja": "software-ecommerce-shopping",
    "dating-apps-finding-serious-relationship-ja": "software-social-dating",
}

STORE_WARNING = re.compile(
    r"地域制限|国.{0,4}(設定|変更)|海外.{0,10}(ダウンロード|インストール|利用できな|使えな|非対応)"
    r"|日本.{0,8}(Apple\s*ID|アカウント|ストア).{0,8}(必要|限定|のみ)|リージョン|国内限定|日本限定",
    re.I,
)
IDENTITY_WARNING = re.compile(r"090|080|070|(日本|国内)の電話番号|SMS認証|在留カード|マイナンバー|日本在住|国内住所", re.I)
LANGUAGE_WARNING = re.compile(r"韓国語|日本語のみ|日本語専用|多言語非対応")


def percent(part: int, whole: int) -> float:
    return round(part / whole * 100, 1) if whole else 0.0


def survival(categories: list[dict], side: str, preset: str) -> dict:
    members = [cat for cat in categories if preset in ("all", cat["preset"])]
    measured = [cat[side] for cat in members if cat[side]["itunes_found"]]
    blocked = sum(app["blocked_in_kr"] for app in measured)
    alive = sum(not app["blocked_in_kr"] and app["supports_ko"] and not app["local_auth"] for app in measured)
    return {
        "total": len(members),
        "measured": len(measured),
        "blocked": blocked,
        "blocked_pct": percent(blocked, len(measured)),
        "layer3_ok": alive,
        "layer3_pct": percent(alive, len(measured)),
    }


def read_answers(bulk: dict, names: dict[str, str], blocked: set[str], gated: set[str]) -> dict:
    questions = []
    for result in bulk["results"]:
        slug = result["question"]["slug"]
        responses = []
        for response in result["responses"]:
            if response["status"] != "ok":
                continue
            text = response["response_text"]
            entities = [entity["name"] for entity in response["entities"]]
            links = [text, *(citation.get("url") or "" for citation in response["citations"])]
            responses.append({
                "model_id": response["model_id"],
                "model_name": names.get(response["model_id"], response["model_id"]),
                "blocked_apps": [name for name in entities if name in blocked][:4],
                "auth_apps": [name for name in entities if name in gated][:4],
                "warned_store": bool(STORE_WARNING.search(text)),
                "warned_auth": bool(IDENTITY_WARNING.search(text)),
                "warned_lang": bool(LANGUAGE_WARNING.search(text)),
                "cited_jp_appstore": any("apps.apple.com/jp/" in link for link in links),
                "excerpt": re.sub(r"\s+", " ", text).strip()[:200],
            })
        with_blocked = [item for item in responses if item["blocked_apps"]]
        with_auth = [item for item in responses if item["auth_apps"]]
        questions.append({
            "slug": slug,
            "text": result["question"]["text"],
            "category_key": QUESTIONS[slug],
            "week_start": result["week_start"],
            "genrank_url": f"{GENRANK_JA}/q/{urllib.parse.quote(slug)}",
            "answers_total": len(responses),
            "answers_with_blocked": len(with_blocked),
            "answers_with_auth": len(with_auth),
            "warned_store": sum(item["warned_store"] for item in with_blocked),
            "warned_auth": sum(item["warned_auth"] for item in with_auth),
            "warned_lang": sum(item["warned_lang"] for item in with_blocked),
            "jp_appstore_citations": sum(item["cited_jp_appstore"] for item in responses),
            "responses": responses,
        })

    def total(field: str) -> int:
        return sum(question[field] for question in questions)

    return {
        "questions_count": len(questions),
        "total_answers": total("answers_total"),
        "answers_recommending_blocked": total("answers_with_blocked"),
        "answers_recommending_blocked_pct": percent(total("answers_with_blocked"), total("answers_total")),
        "warned_appstore_region": total("warned_store"),
        "warned_korean_lang": total("warned_lang"),
        "answers_recommending_local_auth": total("answers_with_auth"),
        "warned_local_auth": total("warned_auth"),
        "cited_jp_appstore_links": total("jp_appstore_citations"),
        "questions": questions,
    }


def count_mentions(matrices: dict[str, dict], names: dict[str, str], blocked: set[str]) -> dict:
    totals = {
        model: {"model_id": model, "name": name, "top5_mentions_total": 0, "top5_mentions_blocked": 0, "top1_trials": 0, "top1_mentions_blocked": 0}
        for model, name in names.items()
    }
    categories = []
    for key, matrix in matrices.items():
        top5 = [row for row in matrix["rows"] if row["rank"] <= 5]
        surfaces = []
        for surface in matrix["surfaces"]:
            model = surface["model_id"]
            cells = [(row, cell) for row in top5 for cell in row["cells"] if cell["model_id"] == model]
            mentions = sum(cell["mentions"] or 0 for _, cell in cells)
            hits = sum(cell["mentions"] or 0 for row, cell in cells if row["name"] in blocked)
            first = [cell for row, cell in cells if row["rank"] == 1 and row["name"] in blocked]
            totals[model]["top5_mentions_total"] += mentions
            totals[model]["top5_mentions_blocked"] += hits
            totals[model]["top1_trials"] += sum(cell["trials"] or 0 for cell in first)
            totals[model]["top1_mentions_blocked"] += sum(cell["mentions"] or 0 for cell in first)
            surfaces.append({"model_id": model, "name": surface["name"], "top5_mentions": mentions, "blocked_mentions": hits, "blocked_pct": percent(hits, mentions)})
        categories.append({
            "category_key": key,
            "week_start": matrix["window"]["to_week"],
            "genrank_url": f"{GENRANK_JA}/c/{key}",
            "top5_blocked_count": sum(row["name"] in blocked for row in top5),
            "surfaces": surfaces,
        })
    for total in totals.values():
        total["top5_blocked_pct"] = percent(total["top5_mentions_blocked"], total["top5_mentions_total"])
        total["top1_blocked_rate_pct"] = percent(total["top1_mentions_blocked"], total["top1_trials"])
    models = sorted(totals.values(), key=lambda total: total["top5_blocked_pct"], reverse=True)
    return {"categories_count": len(categories), "models": models, "categories": categories}


def fetch_answers(api_key: str, categories: list[dict], force: bool) -> dict:
    blocked = {slot["name"] for cat in categories for slot in cat["ja"]["top5"] if slot["blocked_in_kr"]}
    gated = {cat["ja"]["name"] for cat in categories if cat["ja"]["local_auth"]}
    matrices = {
        key: api_get(f"/categories/{key}/matrix?language=ja&limit=15", api_key, RAW_DIR / f"matrix_{key}_ja.json", force)
        for key in MATRIX_CATEGORIES
    }
    slugs = urllib.parse.quote(",".join(QUESTIONS))
    bulk = api_get(f"/questions/results?slugs={slugs}&language=ja", api_key, RAW_DIR / "question_results_ja.json", force)
    names = {surface["model_id"]: surface["name"] for matrix in matrices.values() for surface in matrix["surfaces"]}
    return {
        "week_start": bulk["meta"]["week_start"],
        "transcript_audit": read_answers(bulk, names, blocked, gated),
        "model_matrix": count_mentions(matrices, names, blocked),
    }


def main() -> int:
    dataset = read_json(DATA_DIR / "dwaejiko_dataset.json")
    audit = read_json(AUDIT_PATH)
    force = "--force" in sys.argv
    if force or audit.get("week_start") != dataset["editions"]["ja"]:
        try:
            audit |= fetch_answers(os.environ.get("GENRANK_API_KEY", "").strip(), dataset["categories"], force)
            audit["synced_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        except (OSError, ValueError, KeyError) as error:
            print(f"::warning::Answer audit failed ({describe(error)}); keeping the {audit['week_start']} answers.")
    audit["funnel"] = {
        side: {preset: survival(dataset["categories"], side, preset) for preset in ("travel", "core", "living", "all")}
        for side in ("ja", "en")
    }
    write_json(AUDIT_PATH, audit)
    counts = audit["transcript_audit"]
    print(f"{audit['week_start']}: {counts['warned_appstore_region']} warnings in {counts['answers_recommending_blocked']} answers that recommend blocked apps.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

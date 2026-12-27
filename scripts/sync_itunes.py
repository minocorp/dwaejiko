#!/usr/bin/env python3

import json
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from sync_genrank import describe, read_json, write_status

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
SNAPSHOT_PATH = DATA_DIR / "genrank_snapshot.json"
ITUNES_CACHE_PATH = DATA_DIR / "itunes_resolved_cache.json"
OUT_PATH = DATA_DIR / "dwaejiko_dataset.json"

SEARCH_OVERRIDES = {
    ("jp", "GO"): "GO タクシー",
    ("jp", "doda"): "doda 転職",
    ("jp", "Pairs"): "Pairs マッチングアプリ",
    ("jp", "Signal"): "Signal Private Messenger",
    ("jp", "Perplexity"): "Perplexity Ask Anything",
    ("jp", "Google マップ"): "Google Maps",
    ("jp", "Google翻訳（アプリ）"): "Google 翻訳",
    ("jp", "Google ドライブ"): "Google Drive",
    ("jp", "Googleカレンダー"): "Google Calendar",
    ("jp", "freee会計"): "freee 会計",
    ("jp", "EPARKお薬手帳"): "EPARK お薬手帳",
    ("jp", "LIFULL HOME'S"): "LIFULL HOME'S",
    ("jp", "SUUMO"): "SUUMO スーモ",
    ("jp", "PayPay"): "PayPay",
    ("jp", "メルカリ"): "メルカリ",
    ("jp", "ZOZOTOWN"): "ZOZOTOWN",
    ("jp", "U-NEXT"): "U-NEXT",
    ("jp", "ピッコマ"): "ピッコマ",
    ("jp", "楽天銀行"): "楽天銀行",
    ("jp", "SBI証券"): "SBI証券 株",
    ("jp", "GMOコイン"): "GMOコイン",
    ("jp", "あすけん"): "あすけん",
    ("jp", "マネーフォワード ME"): "マネーフォワード ME",
    ("jp", "クラウドワークス"): "クラウドワークス",
    ("jp", "JTB"): "JTB 国内旅行 海外旅行",
    ("kr", "인아웃"): "인아웃 식단",
    ("kr", "카카오T"): "카카오 T",
    ("kr", "Naver Pay"): "네이버페이",
    ("kr", "네이버 지도"): "네이버지도",
    ("kr", "컬리 (Kurly)"): "컬리",
    ("kr", "손택스 앱"): "국세청 손택스",
    ("kr", "마보"): "마보 명상",
    ("kr", "굿닥"): "굿닥",
    ("kr", "Anki"): "AnkiMobile Flashcards",
    ("kr", "Perplexity AI"): "Perplexity Ask Anything",
    ("us", "Max"): "HBO Max",
    ("us", "Uber"): "Uber Request a ride",
    ("us", "Ally Bank"): "Ally Mobile",
    ("us", "indeed.com"): "Indeed Job Search",
    ("us", "calm.com"): "Calm",
    ("us", "Anki"): "AnkiMobile Flashcards",
    ("us", "HelloFresh"): "HelloFresh",
    ("us", "Kick"): "Kick Live Streaming",
    ("us", "Signal"): "Signal Private Messenger",
    ("us", "Perplexity"): "Perplexity Ask Anything",
    ("us", "Wise"): "Wise International Transfers",
}

KNOWN_TRACK_IDS = {
    ("jp", "JTB"): "429610795",
}

WEB_ONLY_BRANDS = {
    ("us", "FreeTaxUSA"),
    ("us", "Google Flights"),
    ("us", "Zelle"),
    ("jp", "ゲオオンラインストア"),
    ("jp", "にこスマ"),
}

JP_LOCAL_AUTH = {
    "PayPay": {
        "required": True,
        "type": "일본 090/080/070 SMS",
        "source_url": "https://paypay.ne.jp/help/c0001/",
    },
    "メルカリ": {
        "required": True,
        "type": "일본 090/080/070 SMS",
        "source_url": "https://help.jp.mercari.com/guide/articles/116/",
    },
    "楽天銀行": {
        "required": True,
        "type": "일본 재류카드·주소·전화번호",
        "source_url": "https://www.rakuten-bank.co.jp/account/",
    },
    "SBI証券": {
        "required": True,
        "type": "일본 마이넘버·재류카드",
        "source_url": "https://www.sbisec.co.jp/",
    },
    "GMOコイン": {
        "required": True,
        "type": "일본 재류카드·전화번호",
        "source_url": "https://coin.z.com/jp/",
    },
    "Pairs": {
        "required": True,
        "type": "일본 SMS 또는 공적 신분증",
        "source_url": "https://support.pairs.lv/",
    },
}

CAT_META = {
    "services-financial-payments": {"short": "간편결제", "preset": "core"},
    "software-ecommerce-secondhand": {"short": "중고거래", "preset": "core"},
    "software-lifestyle-realestate": {"short": "집 구하기", "preset": "core"},
    "software-ecommerce-shopping": {"short": "온라인 쇼핑", "preset": "core"},
    "services-financial-banks": {"short": "은행", "preset": "core"},
    "services-financial-investing": {"short": "주식·증권", "preset": "living"},
    "services-financial-crypto": {"short": "가상자산", "preset": "living"},
    "software-entertainment-videostreaming": {"short": "영상 OTT", "preset": "core"},
    "software-entertainment-webtoon": {"short": "웹툰·만화", "preset": "core"},
    "software-finance-budgeting": {"short": "가계부", "preset": "core"},
    "software-health-nutrition": {"short": "식단 관리", "preset": "core"},
    "software-health-telemedicine": {"short": "병원·약국", "preset": "core"},
    "software-health-meditation": {"short": "명상·수면", "preset": "living"},
    "software-health-fitness": {"short": "운동", "preset": "living"},
    "software-hr-jobs": {"short": "채용·이직", "preset": "core"},
    "software-education-study": {"short": "공부 기록", "preset": "living"},
    "software-education-languages": {"short": "언어 학습", "preset": "living"},
    "software-social-dating": {"short": "데이팅", "preset": "living"},
    "software-social-messaging": {"short": "메신저", "preset": "living"},
    "software-lifestyle-navigation": {"short": "지도·길찾기", "preset": "travel"},
    "software-lifestyle-translation": {"short": "번역", "preset": "travel"},
    "software-lifestyle-search": {"short": "검색", "preset": "travel"},
    "services-travel-rideshare": {"short": "택시 호출", "preset": "travel"},
    "services-travel-booking": {"short": "숙소·여행예약", "preset": "travel"},
    "services-food": {"short": "음식 배달", "preset": "travel"},
    "software-entertainment-musicstreaming": {"short": "음악", "preset": "travel"},
    "software-entertainment-live": {"short": "라이브 방송", "preset": "living"},
    "software-productivity-notes": {"short": "메모·노트", "preset": "living"},
    "software-productivity-storage": {"short": "클라우드", "preset": "living"},
    "software-productivity-todo": {"short": "일정·달력", "preset": "living"},
    "software-finance-tax": {"short": "세금·회계", "preset": "living"},
    "services-freelance": {"short": "프리랜서", "preset": "living"},
}


def http_json(url: str) -> tuple[bool, dict]:
    req = urllib.request.Request(url, headers={"User-Agent": "dwaejiko-itunes/1.1"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=15) as r:
                return True, json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code in (403, 429, 503):
                wait = 18 * (attempt + 1)
                print(f"RATE_LIMIT ({e.code}) on {url[:75]} -> sleeping {wait}s", flush=True)
                time.sleep(wait)
            else:
                print(f"HTTP_{e.code} {url[:75]}", flush=True)
                return False, {"results": []}
        except Exception as e:
            if attempt == 3:
                print(f"ERR {url[:75]} -> {e}", flush=True)
                return False, {"results": []}
            time.sleep(5 * (attempt + 1))
    return False, {"results": []}


def save_cache(cache: dict) -> None:
    ITUNES_CACHE_PATH.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding="utf-8")


def search_itunes_app(country: str, raw_name: str, cache: dict) -> dict | None:
    if (country, raw_name) in WEB_ONLY_BRANDS:
        cache.pop(f"{country}::{raw_name}", None)
        return None
    ck = f"{country}::{raw_name}"
    expected_tid = KNOWN_TRACK_IDS.get((country, raw_name))
    if ck in cache and cache[ck] is not None and cache[ck] != "__NOT_FOUND__":
        if not expected_tid or cache[ck].get("track_id") == expected_tid:
            return cache[ck]
    if ck in cache and cache[ck] == "__NOT_FOUND__" and not expected_tid:
        return None

    if expected_tid:
        url = f"https://itunes.apple.com/lookup?id={expected_tid}&country={country}"
        ok, data = http_json(url)
        time.sleep(0.5)
    else:
        term = SEARCH_OVERRIDES.get((country, raw_name), raw_name)
        url = f"https://itunes.apple.com/search?term={urllib.parse.quote(term)}&country={country}&entity=software&limit=3"
        ok, data = http_json(url)
        time.sleep(3.2)

    if not ok:
        raise ConnectionError(f"App Store search failed for {raw_name}")

    results = data.get("results", [])
    if results:
        chosen = results[0]
        rec = {
            "track_id": str(chosen["trackId"]),
            "track_name": chosen.get("trackName", raw_name),
            "seller": chosen.get("sellerName", ""),
            "bundle_id": chosen.get("bundleId", ""),
            "icon_url": chosen.get("artworkUrl100", ""),
            "store_url": chosen.get("trackViewUrl", ""),
            "rating": round(float(chosen.get("averageUserRating") or 0), 1),
            "rating_count": int(chosen.get("userRatingCount") or 0),
            "languages": chosen.get("languageCodesISO2A", []),
            "price_label": chosen.get("formattedPrice", "무료"),
        }
        cache[ck] = rec
        save_cache(cache)
        return rec

    cache[ck] = "__NOT_FOUND__"
    save_cache(cache)
    return None


def batch_lookup_kr(track_ids: list[str], kr_cache: dict[str, dict]) -> dict[str, dict]:
    missing = sorted(set(t for t in track_ids if t and t not in kr_cache))
    for i in range(0, len(missing), 50):
        chunk = missing[i : i + 50]
        url = f"https://itunes.apple.com/lookup?id={','.join(chunk)}&country=kr"
        ok, data = http_json(url)
        if not ok:
            raise ConnectionError("Korea App Store lookup failed")
        found_now = {}
        for r in data.get("results", []):
            tid = str(r.get("trackId", ""))
            if tid:
                found_now[tid] = {
                    "kr_store_url": r.get("trackViewUrl", ""),
                    "kr_languages": r.get("languageCodesISO2A", []),
                    "kr_track_name": r.get("trackName", ""),
                }
        for tid in chunk:
            kr_cache[tid] = found_now.get(tid)
        time.sleep(1.5)
    return kr_cache


def sync() -> None:
    snap = json.loads(SNAPSHOT_PATH.read_text(encoding="utf-8"))
    raw_cache = json.loads(ITUNES_CACHE_PATH.read_text(encoding="utf-8")) if ITUNES_CACHE_PATH.exists() else {}
    cache = {
        k: v
        for k, v in raw_cache.items()
        if v is not None and tuple(k.split("::", 1)) not in WEB_ONLY_BRANDS
    }
    save_cache(cache)

    primaries = []
    primary_foreign_ids = []
    print(f"Pass 1: resolving #1 apps across {len(snap['categories'])} categories (cached={len(cache)})...", flush=True)
    for cat in snap["categories"]:
        ko1 = cat["rankings"]["ko"][0]
        ja1 = cat["rankings"]["ja"][0]
        en1 = cat["rankings"]["en"][0]

        ko_app = search_itunes_app("kr", ko1["name"], cache)
        ja_app = search_itunes_app("jp", ja1["name"], cache)
        en_app = search_itunes_app("us", en1["name"], cache)

        if ja_app:
            primary_foreign_ids.append(ja_app["track_id"])
        if en_app:
            primary_foreign_ids.append(en_app["track_id"])

        primaries.append({
            "cat": cat,
            "ko_app": ko_app,
            "ja_app": ja_app,
            "en_app": en_app,
        })

    kr_cache: dict[str, dict] = {}
    batch_lookup_kr(primary_foreign_ids, kr_cache)
    jp_blk_init = sum(1 for p in primaries if p["ja_app"] and not kr_cache.get(p["ja_app"]["track_id"]))
    en_blk_init = sum(1 for p in primaries if p["en_app"] and not kr_cache.get(p["en_app"]["track_id"]))
    print(f"Pass 1 KR batch done: JP #1 blocked={jp_blk_init}, US #1 blocked={en_blk_init}", flush=True)

    print("Pass 2: finding KR-installable fallbacks (#2..#5) for blocked apps...", flush=True)
    pass2_ids = []
    for p in primaries:
        cat = p["cat"]
        p["ja_alts"] = []
        p["en_alts"] = []

        if p["ja_app"] and not kr_cache.get(p["ja_app"]["track_id"]):
            for alt in cat["rankings"]["ja"][1:5]:
                a = search_itunes_app("jp", alt["name"], cache)
                p["ja_alts"].append({"genrank": alt, "itunes": a})
                if a:
                    pass2_ids.append(a["track_id"])

        if p["en_app"] and not kr_cache.get(p["en_app"]["track_id"]):
            for alt in cat["rankings"]["en"][1:5]:
                a = search_itunes_app("us", alt["name"], cache)
                p["en_alts"].append({"genrank": alt, "itunes": a})
                if a:
                    pass2_ids.append(a["track_id"])

    for p in primaries:
        for lang, country in (("ja", "jp"), ("en", "us")):
            for row in p["cat"]["rankings"][lang][1:5]:
                cached = cache.get(f"{country}::{row['name']}")
                if isinstance(cached, dict) and cached.get("track_id"):
                    pass2_ids.append(cached["track_id"])

    batch_lookup_kr(pass2_ids, kr_cache)

    final_cats = []
    jp_measured = jp_blocked = jp_no_ko_lang = jp_has_fallback = 0
    us_measured = us_blocked = us_no_ko_lang = 0

    for p in primaries:
        cat = p["cat"]
        key = cat["key"]
        meta = CAT_META.get(key, {"short": cat["name_ko"], "preset": "living"})

        def build_side(gr, it, alts, lang_code):
            tid = it["track_id"] if it else None
            kr_hit = kr_cache.get(tid) if tid else None
            in_kr = kr_hit is not None
            langs = (kr_hit["kr_languages"] if in_kr else (it["languages"] if it else []))
            supports_ko = "KO" in langs

            fallback = None
            if it and not in_kr:
                for alt in alts:
                    ait = alt["itunes"]
                    if ait and kr_cache.get(ait["track_id"]):
                        ahit = kr_cache[ait["track_id"]]
                        alangs = ahit["kr_languages"]
                        fallback = {
                            "name": alt["genrank"]["name"],
                            "slug": alt["genrank"]["slug"],
                            "rank": alt["genrank"]["rank"],
                            "score": alt["genrank"]["score"],
                            "track_id": ait["track_id"],
                            "icon_url": ait["icon_url"],
                            "store_url": ahit["kr_store_url"] or ait["store_url"],
                            "supports_ko": "KO" in alangs,
                            "languages": alangs[:6],
                            "genrank_url": f"https://www.genrank.com/{'ja-jp' if lang_code == 'ja' else 'en-us'}/e/{urllib.parse.quote(alt['genrank']['slug'])}",
                        }
                        break

            auth_info = JP_LOCAL_AUTH.get(gr["name"]) if lang_code == "ja" else None
            country_code = "jp" if lang_code == "ja" else "us"
            locale_path = "ja-jp" if lang_code == "ja" else "en-us"
            top5 = []
            for row in cat["rankings"][lang_code][:5]:
                r_web = (country_code, row["name"]) in WEB_ONLY_BRANDS
                r_it = None if r_web else cache.get(f"{country_code}::{row['name']}")
                if not isinstance(r_it, dict):
                    r_it = None
                r_tid = r_it["track_id"] if r_it else None
                r_kr = kr_cache.get(r_tid) if r_tid else None
                top5.append({
                    "rank": row["rank"],
                    "name": row["name"],
                    "genrank_url": f"https://www.genrank.com/{locale_path}/e/{urllib.parse.quote(row['slug'])}",
                    "web_only": r_web,
                    "itunes_found": r_it is not None,
                    "blocked_in_kr": (r_kr is None) if r_it else None,
                    "store_url": (r_kr["kr_store_url"] if r_kr else (r_it["store_url"] if r_it else "")),
                })
            return {
                "name": gr["name"],
                "slug": gr["slug"],
                "rank": gr["rank"],
                "score": gr["score"],
                "genrank_url": f"https://www.genrank.com/{locale_path}/e/{urllib.parse.quote(gr['slug'])}",
                "itunes_found": it is not None,
                "web_only": (country_code, gr["name"]) in WEB_ONLY_BRANDS,
                "track_id": tid,
                "track_name": it["track_name"] if it else gr["name"],
                "icon_url": it["icon_url"] if it else "",
                "store_url": (kr_hit["kr_store_url"] if in_kr else (it["store_url"] if it else "")),
                "rating": it["rating"] if it else 0,
                "rating_count": it["rating_count"] if it else 0,
                "blocked_in_kr": (not in_kr) if it else None,
                "supports_ko": supports_ko if it else None,
                "languages": langs[:6],
                "local_auth": auth_info,
                "kr_fallback": fallback,
                "top5": top5,
            }

        jp_side = build_side(cat["rankings"]["ja"][0], p["ja_app"], p["ja_alts"], "ja")
        us_side = build_side(cat["rankings"]["en"][0], p["en_app"], p["en_alts"], "en")

        if jp_side["itunes_found"]:
            jp_measured += 1
            if jp_side["blocked_in_kr"]:
                jp_blocked += 1
                if jp_side["kr_fallback"]:
                    jp_has_fallback += 1
            if not jp_side["supports_ko"]:
                jp_no_ko_lang += 1

        if us_side["itunes_found"]:
            us_measured += 1
            if us_side["blocked_in_kr"]:
                us_blocked += 1
            if not us_side["supports_ko"]:
                us_no_ko_lang += 1

        kr_gr = cat["rankings"]["ko"][0]
        kr_it = p["ko_app"]
        ko_side = {
            "name": kr_gr["name"],
            "slug": kr_gr["slug"],
            "rank": kr_gr["rank"],
            "score": kr_gr["score"],
            "genrank_url": f"https://www.genrank.com/ko-kr/e/{urllib.parse.quote(kr_gr['slug'])}",
            "icon_url": kr_it["icon_url"] if kr_it else "",
            "store_url": kr_it["store_url"] if kr_it else "",
            "top3": [x["name"] for x in cat["rankings"]["ko"][:3]],
        }

        final_cats.append({
            "key": key,
            "short_ko": meta["short"],
            "preset": meta["preset"],
            "name_ko": cat["name_ko"],
            "name_ja": cat["name_ja"],
            "name_en": cat["name_en"],
            "weeks": cat["weeks"],
            "genrank_category_urls": {
                "ko": f"https://www.genrank.com/ko-kr/c/{key}",
                "ja": f"https://www.genrank.com/ja-jp/c/{key}",
                "en": f"https://www.genrank.com/en-us/c/{key}",
            },
            "ko": ko_side,
            "ja": jp_side,
            "en": us_side,
        })

    final_cats.sort(
        key=lambda x: (
            0 if (x["preset"] == "core" and x["ja"]["blocked_in_kr"]) else
            1 if x["ja"]["blocked_in_kr"] else
            2 if x["preset"] == "travel" else 3,
            x["short_ko"],
        )
    )

    out = {
        "synced_at": snap["synced_at"],
        "editions": snap["editions"],
        "stats": {
            "broad_shared_categories": snap["broad_consumer_stats"]["total_shared_categories"],
            "broad_ko_vs_ja_diff": snap["broad_consumer_stats"]["ko_vs_ja_diff_leader"],
            "broad_ko_vs_en_diff": snap["broad_consumer_stats"]["ko_vs_en_diff_leader"],
            "tracked_categories": len(final_cats),
            "jp_measured": jp_measured,
            "jp_blocked_in_kr": jp_blocked,
            "jp_blocked_pct": round(jp_blocked / max(1, jp_measured) * 100, 1),
            "jp_no_ko_lang": jp_no_ko_lang,
            "jp_no_ko_lang_pct": round(jp_no_ko_lang / max(1, jp_measured) * 100, 1),
            "jp_blocked_with_kr_fallback": jp_has_fallback,
            "us_measured": us_measured,
            "us_blocked_in_kr": us_blocked,
            "us_blocked_pct": round(us_blocked / max(1, us_measured) * 100, 1),
            "us_no_ko_lang": us_no_ko_lang,
            "us_no_ko_lang_pct": round(us_no_ko_lang / max(1, us_measured) * 100, 1),
        },
        "categories": final_cats,
    }

    OUT_PATH.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print("\n=== DWAEJIKO EMPIRICAL DATASET READY ===", flush=True)
    print(json.dumps(out["stats"], ensure_ascii=False, indent=2), flush=True)


def main() -> int:
    try:
        sync()
    except OSError as error:
        write_status(read_json(OUT_PATH)["editions"], {"Apple 앱스토어": describe(error)})
        print(f"::warning::App Store sync failed ({error}); the last good dataset stays live.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

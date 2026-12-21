#!/usr/bin/env python3
"""每週更新台中到屏東未來 14 天活動。

資料來源：
1. 文化部 iCulture 全國藝文活動開放資料（音樂、展覽、演唱會等）
2. data/curated.json 人工查證種子（市集、燈飾、美食等開放資料較少涵蓋者）

保護規則：
- 抓取失敗或總數低於門檻時，保留既有 data/events.json，不覆寫成空資料。
- 人工種子尚未結束者一律保留；與自動抓取重複時以人工種子為準。
"""
import json
import re
import sys
import urllib.request
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent.parent
CURATED = ROOT / "data" / "curated.json"
OUTPUT = ROOT / "data" / "events.json"
TZ = ZoneInfo("Asia/Taipei")
WINDOW_DAYS = 14
MIN_TOTAL = 10
MAX_TOTAL = 140
CULTURE_URL = ("https://cloud.culture.tw/frontsite/trans/"
               "SearchShowAction.do?method=doFindTypeJ&category={cat}")
CATEGORIES = {"1": "音樂", "5": "音樂", "17": "音樂", "6": "展覽",
              "4": "其他", "11": "其他", "15": "其他"}
CITY_KEYS = [("台中", ("臺中市", "台中市")), ("彰化", ("彰化縣",)),
             ("南投", ("南投縣",)), ("雲林", ("雲林縣",)),
             ("嘉義", ("嘉義市", "嘉義縣")), ("台南", ("臺南市", "台南市")),
             ("高雄", ("高雄市",)), ("屏東", ("屏東縣",))]
RELIGIOUS = ("遶境", "進香", "法會", "祈福法", "媽祖", "王爺", "神明",
             "宗教", "佛誕", "浴佛", "宮廟", "廟會", "祭典儀式", "教會禮拜")
INDOOR_KEYS = ("博物館", "美術館", "文化中心", "圖書館", "展覽館", "購物中心",
               "百貨", "音樂廳", "劇場", "演藝廳", "文學館", "展示館", "倉庫")


def parse_date(s):
    if not s:
        return None
    s = str(s).strip().replace("/", "-")[:10]
    try:
        return date.fromisoformat(s)
    except ValueError:
        return None


def norm_title(t):
    return re.sub(r"[\s《》〈〉「」『』()（）\-—・|｜:：,，.。!！?？]", "", t or "")


def classify(title, desc, fallback):
    text = f"{title} {desc}"
    if any(k in text for k in ("市集", "攤車", "文創市集")):
        return "市集"
    if any(k in text for k in ("燈節", "燈飾", "燈光", "光雕", "聖誕樹", "耶誕樹", "空山祭")):
        return "燈飾"
    if any(k in text for k in ("美食", "辦桌", "小吃", "餐飲", "鹹酥雞", "甜點節")):
        return "美食"
    return fallback


def tags_for(ev):
    tags = []
    venue = ev.get("venue") or ""
    if any(k in venue for k in INDOOR_KEYS):
        tags.append("室內")
    m = re.search(r"(\d{1,2}):(\d{2})", ev.get("timeText") or "")
    if ev["category"] == "燈飾" or (m and int(m.group(1)) >= 17):
        tags.append("傍晚")
    if ev["category"] in ("燈飾", "市集") or "聖誕" in ev["title"]:
        tags.append("好拍照")
    return tags


def fetch_culture(today, window_end):
    events, errors = [], []
    for cat, label in CATEGORIES.items():
        url = CULTURE_URL.format(cat=cat)
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "south-taiwan-events/1.0"})
            with urllib.request.urlopen(req, timeout=60) as r:
                rows = json.loads(r.read().decode("utf-8"))
        except Exception as e:
            errors.append(f"category {cat}: {e}")
            continue
        for row in rows:
            title = (row.get("title") or "").strip()
            if not title:
                continue
            start = parse_date(row.get("startDate"))
            end = parse_date(row.get("endDate")) or start
            if not start or end < today or start > window_end:
                continue
            show, city = None, None
            for s in row.get("showInfo") or [{}]:
                loc = (s.get("location") or "") + (s.get("locationName") or "")
                for name, keys in CITY_KEYS:
                    if any(k in loc for k in keys):
                        show, city = s, name
                        break
                if show:
                    break
            if not show:
                continue
            venue = (show.get("locationName") or "").strip() or None
            desc = re.sub(r"\s+", " ", row.get("descriptionFilterHtml") or "").strip()
            blob = f"{title} {venue or ''} {desc[:200]}"
            if any(k in blob for k in RELIGIOUS):
                continue
            time_text = None
            tm = re.search(r"(\d{1,2}:\d{2})", show.get("time") or "")
            if tm:
                time_text = tm.group(1) + " 開始"
            price = (show.get("price") or "").strip() or None
            if price and len(price) > 60:
                price = price[:60] + "…"
            ev = {
                "title": title, "city": city,
                "category": classify(title, desc, label),
                "startDate": start.isoformat(), "endDate": end.isoformat(),
                "timeText": time_text, "venue": venue, "feeText": price,
                "description": desc[:140] or None,
                "sourceName": "文化部全國藝文活動資訊系統",
                "sourceUrl": (row.get("sourceWebPromote") or "").strip() or "https://event.moc.gov.tw/",
                "sourceKind": "official",
                "isPier2": "駁二" in blob,
            }
            ev["tags"] = tags_for(ev)
            events.append(ev)
    return events, errors


def score(ev, today, window_end):
    s = 0
    start, end = parse_date(ev["startDate"]), parse_date(ev["endDate"])
    if start and today <= start <= window_end:
        s += 3
    if end and today <= end <= window_end:
        s += 2
    if ev["category"] in ("市集", "燈飾", "美食"):
        s += 2
    if ev["category"] == "音樂":
        s += 1
    if start and end and (end - start).days > 365:
        s -= 3
    if ev.get("isPier2"):
        s -= 2
    return s


def main():
    today = datetime.now(TZ).date()
    window_end = today + timedelta(days=WINDOW_DAYS - 1)
    curated = []
    if CURATED.exists():
        data = json.loads(CURATED.read_text(encoding="utf-8"))
        for ev in data.get("events", []):
            end = parse_date(ev.get("endDate")) or parse_date(ev.get("startDate"))
            start = parse_date(ev.get("startDate"))
            if end and end >= today and start and start <= window_end:
                curated.append(ev)
    fetched, errors = fetch_culture(today, window_end)
    for e in errors:
        print(f"WARN {e}", file=sys.stderr)
    seen = {norm_title(ev["title"]) for ev in curated}
    merged = {}
    for ev in fetched:
        key = norm_title(ev["title"])
        if key in seen:
            continue
        if key in merged:
            old = merged[key]
            old["startDate"] = min(old["startDate"], ev["startDate"])
            old["endDate"] = max(old["endDate"], ev["endDate"])
        else:
            merged[key] = ev
    auto = sorted(merged.values(), key=lambda e: (-score(e, today, window_end), e["startDate"]))
    room = max(0, MAX_TOTAL - len(curated))
    per_city, kept = {}, []
    for e in auto:
        if per_city.get(e["city"], 0) >= 15:
            continue
        per_city[e["city"]] = per_city.get(e["city"], 0) + 1
        kept.append(e)
        if len(kept) >= room:
            break
    auto = kept
    events = curated + auto[:room]
    events.sort(key=lambda e: (bool(e.get("isPier2")), e["startDate"], e["city"]))
    counts = {c: sum(1 for e in events if e["city"] == c) for c in ("台中","彰化","南投","雲林","嘉義","台南","高雄","屏東")}
    print(f"curated={len(curated)} fetched={len(fetched)} auto_kept={len(auto[:room])} total={len(events)} counts={counts}")
    if len(events) < MIN_TOTAL:
        print(f"總數 {len(events)} 低於門檻 {MIN_TOTAL}，保留既有 events.json 不覆寫")
        return 0
    payload = {
        "updatedAt": datetime.now(TZ).isoformat(timespec="seconds"),
        "windowStart": today.isoformat(),
        "windowEnd": window_end.isoformat(),
        "counts": counts,
        "events": events,
    }
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"已寫入 {OUTPUT}（{len(events)} 場）")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

#!/usr/bin/env python3
"""每日更新台中到屏東未來 14 天活動（台灣時間 08:00，由 GitHub Actions 排程）。

資料來源（皆為合法公開資料，遵守來源規範、不繞過存取限制）：
1. 文化部 iCulture 全國藝文活動開放資料（官方開放資料 API）
2. data/curated.json 人工查證種子（市集、燈飾、美食等開放資料較少涵蓋者）

原則：
- 不捏造資料：來源未提供的欄位一律 null / 未知狀態。
- 去重鍵 = 名稱＋縣市＋地點＋場次日期時間；同名不同縣市/地點/場次保留。
- 抓取失敗保留仍有效的舊資料，不以空白覆蓋；零活動不等於失敗。
- 安全寫入：先寫暫存檔、驗證 JSON 與欄位，再原子取代。
- 各來源更新時間、筆數、錯誤寫入 data/update-status.json。
"""
import json
import os
import re
import sys
import tempfile
import urllib.request
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent.parent
CURATED = ROOT / "data" / "curated.json"
OUTPUT = ROOT / "data" / "events.json"
STATUS = ROOT / "data" / "update-status.json"
TZ = ZoneInfo("Asia/Taipei")
WINDOW_DAYS = 14
MIN_TOTAL = 10            # 低於此且舊資料仍有效時保留舊資料
MAX_TOTAL = 360
MAX_PER_CITY = 40         # 每城上限（原 15 太低會遺漏；仍防單城洗版）
CULTURE_URL = ("https://cloud.culture.tw/frontsite/trans/"
               "SearchShowAction.do?method=doFindTypeJ&category={cat}")
# iCulture 類別代碼 -> 本站分類（演唱會/親子等細分，舊分類相容）
CATEGORIES = {"1": "音樂", "5": "音樂", "17": "演唱會", "6": "展覽",
              "4": "親子", "2": "其他", "3": "其他",  # 8=電影場次量大且非本工具範圍，不收
              "11": "其他", "15": "其他"}
# (本站城市, 完整縣市名, 地址比對關鍵字)；嘉義市與嘉義縣分開判定
CITY_KEYS = [("台中", "臺中市", ("臺中市", "台中市")),
             ("彰化", "彰化縣", ("彰化縣",)),
             ("南投", "南投縣", ("南投縣",)),
             ("雲林", "雲林縣", ("雲林縣",)),
             ("嘉義", "嘉義市", ("嘉義市",)),
             ("嘉義", "嘉義縣", ("嘉義縣",)),
             ("台南", "臺南市", ("臺南市", "台南市")),
             ("高雄", "高雄市", ("高雄市",)),
             ("屏東", "屏東縣", ("屏東縣",))]
CITIES = ("台中", "彰化", "南投", "雲林", "嘉義", "台南", "高雄", "屏東")
RELIGIOUS = ("遶境", "進香", "法會", "祈福法", "媽祖", "王爺", "神明",
             "宗教", "佛誕", "浴佛", "宮廟", "廟會", "祭典儀式", "教會禮拜")
INDOOR_KEYS = ("博物館", "美術館", "文化中心", "圖書館", "展覽館", "購物中心",
               "百貨", "音樂廳", "劇場", "演藝廳", "文學館", "展示館", "倉庫")
LONG_DAYS = 60  # 超過此天數視為長期展覽，開放日不以區間判定


def parse_date(s):
    if not s:
        return None
    s = str(s).strip().replace("/", "-")[:10]
    try:
        return date.fromisoformat(s)
    except ValueError:
        return None


def parse_dt(s):
    """'2026/12/24 18:00:00' -> (date, 'HH:MM') 或 (date, None)"""
    if not s:
        return None, None
    s = str(s).strip().replace("/", "-")
    d = parse_date(s)
    m = re.search(r"(\d{1,2}):(\d{2})", s)
    t = f"{int(m.group(1)):02d}:{m.group(2)}" if m else None
    if t == "00:00":
        t = None  # 來源以 00:00 表示未定時間，不當成午夜場次
    return d, t


def norm_title(t):
    return re.sub(r"[\s《》〈〉「」『』()（）\-—・|｜:：,，.。!！?？]", "", t or "")


def classify(title, desc, fallback):
    text = f"{title} {desc}"
    if any(k in text for k in ("音樂祭", "音樂節", "搖滾祭", "草地音樂")):
        return "音樂祭"
    if "演唱會" in text:
        return "演唱會"
    if any(k in text for k in ("市集", "攤車", "文創市集")):
        return "市集"
    if any(k in text for k in ("燈節", "燈飾", "燈光", "光雕", "聖誕樹", "耶誕樹", "空山祭")):
        return "燈飾"
    if any(k in text for k in ("美食", "辦桌", "小吃", "餐飲", "鹹酥雞", "甜點節")):
        return "美食"
    if any(k in text for k in ("親子", "兒童", "寶寶", "小朋友")):
        return "親子"
    if any(k in text for k in ("嘉年華", "節慶", "慶典", "跨年晚會", "煙火秀")):
        return "節慶"
    if any(k in text for k in ("地方特色", "在地文化", "老街", "社區營造")):
        return "地方特色"
    return fallback


def detect_status(title, desc, comment=""):
    text = f"{title} {comment} {desc[:200]}"
    if re.search(r"取消辦理|活動取消|停辦|取消演出", text):
        return "已取消"
    if re.search(r"延期辦理|活動延期|延至|改期", text):
        return "已延期"
    return "正常"


def district_of(address, county):
    if not address:
        return None
    a = re.sub(r"^\d{3,5}", "", address.strip())
    for _, _, keys in CITY_KEYS:
        for k in keys:
            if a.startswith(k):
                a = a[len(k):]
                break
    m = re.match(r"([\u4e00-\u9fff]{1,4}?(?:區|鄉|鎮|市))", a)
    return m.group(1) if m else None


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


def dedup_key(ev):
    """名稱＋縣市＋地點＋場次；同名不同地/場次不合併。"""
    sess = ""
    if ev.get("sessions"):
        s = ev["sessions"][0]
        sess = f"{s.get('date') or ''} {s.get('startTime') or ''}"
    return (norm_title(ev["title"]), ev.get("county") or ev.get("city"),
            norm_title(ev.get("venue") or ev.get("address") or ""),
            sess or ev.get("startDate") or "")


def normalize(ev, now_iso):
    """補齊欄位、未知用 null；不捏造。"""
    if not ev.get("county"):
        uniq = {full for name, full, _ in CITY_KEYS if name == ev.get("city")}
        ev["county"] = uniq.pop() if len(uniq) == 1 else None  # 嘉義市/縣不明不猜
    ev.setdefault("district", district_of(ev.get("address"), ev.get("county")))
    ev.setdefault("address", None)
    ev.setdefault("startDateTime", None)
    ev.setdefault("endDateTime", None)
    ev.setdefault("sessions", None)
    ev.setdefault("organizer", None)
    ev.setdefault("lineup", None)
    ev.setdefault("schedule", None)
    ev.setdefault("status", "正常")
    ev.setdefault("lastConfirmedAt", now_iso)
    ev.setdefault("coord", None)
    start, end = parse_date(ev.get("startDate")), parse_date(ev.get("endDate"))
    if start and end and (end - start).days > LONG_DAYS:
        # 長期展覽：區間不代表每天開放，明確標示依場館公告
        ev.setdefault("openDaysNote", "長期展覽，實際開放日與休館日依場館公告")
    else:
        ev.setdefault("openDaysNote", None)
    return ev


def validate_event(ev):
    if not isinstance(ev, dict):
        return False
    if not (ev.get("title") and ev.get("city") in CITIES):
        return False
    s, e = parse_date(ev.get("startDate")), parse_date(ev.get("endDate"))
    return bool(s and e and e >= s)


def fetch_culture(today, window_end, now_iso):
    events, errors, per_cat = [], [], {}
    for cat, label in CATEGORIES.items():
        url = CULTURE_URL.format(cat=cat)
        try:
            req = urllib.request.Request(
                url, headers={"User-Agent": "south-taiwan-events/1.0 (open-data)"})
            with urllib.request.urlopen(req, timeout=60) as r:
                if r.status != 200:
                    raise OSError(f"HTTP {r.status}")
                rows = json.loads(r.read().decode("utf-8"))
            if not isinstance(rows, list):
                raise ValueError("回應不是 JSON 陣列")
        except Exception as e:  # 單一類別失敗不影響其他類別
            errors.append(f"iCulture category {cat}: {e}")
            per_cat[cat] = {"ok": False, "error": str(e)}
            continue
        kept = 0
        for row in rows:
            title = (row.get("title") or "").strip()
            if not title:
                continue
            desc = re.sub(r"\s+", " ", row.get("descriptionFilterHtml") or "").strip()
            status = detect_status(title, desc, row.get("comment") or "")
            organizer = None
            units = row.get("masterUnit") or []
            if isinstance(units, list) and units:
                organizer = "、".join(str(u) for u in units if u) or None
            performer = (row.get("showUnit") or "").strip() or None
            # 每個 showInfo 場次獨立判定縣市/日期，同名多場次正確保留
            for show in row.get("showInfo") or [{}]:
                loc = (show.get("location") or "").strip()
                venue = (show.get("locationName") or "").strip() or None
                city = county = None
                for name, full, keys in CITY_KEYS:
                    if any(k in loc or k in (venue or "") for k in keys):
                        city, county = name, full
                        break
                if not city:
                    continue
                s_date, s_time = parse_dt(show.get("time"))
                e_date, e_time = parse_dt(show.get("endTime"))
                if not s_date:
                    s_date = parse_date(row.get("startDate"))
                if not e_date:
                    e_date = parse_date(row.get("endDate")) or s_date
                if not s_date or not e_date:
                    continue
                if e_date < today or s_date > window_end:
                    continue  # 已結束移出；窗外不收
                blob = f"{title} {venue or ''} {desc[:200]}"
                if any(k in blob for k in RELIGIOUS):
                    continue
                price = (show.get("price") or "").strip() or None
                if price and len(price) > 60:
                    price = price[:60] + "…"
                coord = None
                try:
                    lat, lng = float(show["latitude"]), float(show["longitude"])
                    if 21.5 <= lat <= 25.5 and 119.5 <= lng <= 122.5:
                        coord = [lat, lng]  # 來源提供的真實座標
                except (TypeError, ValueError, KeyError):
                    coord = None
                category = classify(title, desc, label)
                ev = {
                    "title": title, "city": city, "county": county,
                    "district": district_of(loc, county),
                    "address": loc or None,
                    "category": category,
                    "startDate": s_date.isoformat(), "endDate": e_date.isoformat(),
                    "startDateTime": f"{s_date}T{s_time}" if s_time else None,
                    "endDateTime": f"{e_date}T{e_time}" if e_time else None,
                    "sessions": [{"date": s_date.isoformat(),
                                  "startTime": s_time, "endTime": e_time,
                                  "venue": venue}],
                    "timeText": (f"{s_time} 開始" if s_time else None),
                    "venue": venue, "feeText": price,
                    "description": desc[:140] or None,
                    "organizer": organizer,
                    # 卡司只在來源確實提供演出單位時填，不推測
                    "lineup": [performer] if performer and category in
                              ("音樂", "演唱會", "音樂祭") else None,
                    "schedule": None,
                    "status": status,
                    "lastConfirmedAt": now_iso,
                    "coord": coord,
                    "sourceName": "文化部全國藝文活動資訊系統",
                    "sourceUrl": (row.get("sourceWebPromote") or "").strip()
                                 or "https://event.moc.gov.tw/",
                    "sourceKind": "official",
                    "isPier2": "駁二" in blob,
                }
                ev["tags"] = tags_for(ev)
                events.append(normalize(ev, now_iso))
                kept += 1
        per_cat[cat] = {"ok": True, "rows": len(rows), "kept": kept}
    return events, errors, per_cat


def score(ev, today, window_end):
    s = 0
    start, end = parse_date(ev["startDate"]), parse_date(ev["endDate"])
    if start and today <= start <= window_end:
        s += 3
    if end and today <= end <= window_end:
        s += 2
    if ev["category"] in ("市集", "燈飾", "美食", "節慶", "音樂祭"):
        s += 2
    if ev["category"] in ("音樂", "演唱會", "親子"):
        s += 1
    if start and end and (end - start).days > 365:
        s -= 3
    if ev.get("isPier2"):
        s -= 2
    if ev.get("status") in ("已取消", "已延期"):
        s -= 5
    return s


def atomic_write_json(path, payload):
    """暫存檔＋驗證＋原子取代，避免不完整 JSON 覆蓋正常資料。"""
    text = json.dumps(payload, ensure_ascii=False, indent=1)
    json.loads(text)  # 寫入前驗證可解析
    fd, tmp = tempfile.mkstemp(dir=str(path.parent), suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(text)
        json.loads(Path(tmp).read_text(encoding="utf-8"))  # 落盤後再驗證
        os.replace(tmp, path)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise


def load_existing():
    if OUTPUT.exists():
        try:
            d = json.loads(OUTPUT.read_text(encoding="utf-8"))
            return d, [e for e in d.get("events", []) if validate_event(e)]
        except Exception:
            return None, []
    return None, []


def main():
    now = datetime.now(TZ)
    today = now.date()
    now_iso = now.isoformat(timespec="seconds")
    window_end = today + timedelta(days=WINDOW_DAYS - 1)
    old_payload, old_events = load_existing()
    old_valid = [e for e in old_events
                 if parse_date(e["endDate"]) >= today]

    curated, curated_err = [], None
    if CURATED.exists():
        try:
            data = json.loads(CURATED.read_text(encoding="utf-8"))
            for ev in data.get("events", []):
                end = parse_date(ev.get("endDate")) or parse_date(ev.get("startDate"))
                start = parse_date(ev.get("startDate"))
                if end and end >= today and start and start <= window_end:
                    curated.append(normalize(dict(ev), now_iso))
        except Exception as e:
            curated_err = str(e)

    fetched, errors, per_cat = fetch_culture(today, window_end, now_iso)
    for e in errors:
        print(f"WARN {e}", file=sys.stderr)
    culture_ok = any(v.get("ok") for v in per_cat.values())

    # 去重：人工種子優先；鍵含縣市/地點/場次，同名不同場次保留
    seen = {dedup_key(ev) for ev in curated}
    merged = {}
    for ev in fetched:
        key = dedup_key(ev)
        if key in seen or key in merged:
            continue
        merged[key] = ev
    auto = sorted(merged.values(),
                  key=lambda e: (-score(e, today, window_end), e["startDate"]))
    room = max(0, MAX_TOTAL - len(curated))
    per_city, kept = {}, []
    for e in auto:
        if per_city.get(e["city"], 0) >= MAX_PER_CITY:
            continue
        per_city[e["city"]] = per_city.get(e["city"], 0) + 1
        kept.append(e)
        if len(kept) >= room:
            break
    events = [e for e in curated + kept if validate_event(e)]
    events.sort(key=lambda e: (bool(e.get("isPier2")), e["startDate"], e["city"]))
    counts = {c: sum(1 for e in events if e["city"] == c) for c in CITIES}

    sources = [
        {"name": "文化部 iCulture 全國藝文活動開放資料", "ok": culture_ok,
         "fetched": len(fetched), "categories": per_cat,
         "errors": errors, "checkedAt": now_iso},
        {"name": "人工查證種子 data/curated.json", "ok": curated_err is None,
         "fetched": len(curated), "errors": [curated_err] if curated_err else [],
         "checkedAt": now_iso},
    ]
    status_payload = {"checkedAt": now_iso, "sources": sources,
                      "windowStart": today.isoformat(),
                      "windowEnd": window_end.isoformat()}

    # 失敗保護：來源全滅或筆數異常低，且舊資料仍有效 -> 保留舊資料
    # （正常零活動：來源成功但窗內確實無活動，不誤判為失敗）
    if (not culture_ok and curated_err) or \
       (len(events) < MIN_TOTAL and len(old_valid) >= MIN_TOTAL and errors):
        status_payload["result"] = "kept-old-data"
        status_payload["keptCount"] = len(old_valid)
        status_payload["lastSuccessAt"] = (old_payload or {}).get("updatedAt")
        atomic_write_json(STATUS, status_payload)
        print(f"抓取失敗/筆數異常（新 {len(events)}），保留既有 "
              f"{len(old_valid)} 場有效資料不覆寫")
        return 0

    payload = {
        "updatedAt": now_iso,  # 實際成功更新時間，非排程預定時間
        "windowStart": today.isoformat(),
        "windowEnd": window_end.isoformat(),
        "counts": counts,
        "sources": [{"name": s["name"], "ok": s["ok"], "fetched": s["fetched"]}
                    for s in sources],
        "events": events,
    }
    atomic_write_json(OUTPUT, payload)
    status_payload["result"] = "updated"
    status_payload["lastSuccessAt"] = now_iso
    status_payload["total"] = len(events)
    status_payload["counts"] = counts
    atomic_write_json(STATUS, status_payload)
    print(f"curated={len(curated)} fetched={len(fetched)} kept={len(kept)} "
          f"total={len(events)} counts={counts}")
    print(f"已寫入 {OUTPUT}（{len(events)} 場）與 {STATUS}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

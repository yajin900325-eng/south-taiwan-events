#!/usr/bin/env python3
"""資料驗證與去重測試：python3 tests/test_fetch_events.py"""
import json
import sys
import tempfile
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_events as fe  # noqa: E402

passed = failed = 0


def check(name, cond):
    global passed, failed
    if cond:
        passed += 1
        print(f"PASS {name}")
    else:
        failed += 1
        print(f"FAIL {name}")


def ev(title, city, county, venue, d, t="19:00"):
    return {"title": title, "city": city, "county": county, "venue": venue,
            "address": None, "startDate": d, "endDate": d,
            "sessions": [{"date": d, "startTime": t, "endTime": None,
                          "venue": venue}], "category": "音樂"}


# 去重：同名不同縣市/地點/場次保留，完全相同才重複
a = ev("巡迴演唱會", "台南", "臺南市", "台南文化中心", "2026-12-26")
b = ev("巡迴演唱會", "高雄", "高雄市", "高雄巨蛋", "2026-12-27")
c = ev("巡迴演唱會", "台南", "臺南市", "台南文化中心", "2026-12-26", "14:00")
d = ev("巡迴演唱會", "台南", "臺南市", "台南文化中心", "2026-12-26")
check("同名不同縣市保留", fe.dedup_key(a) != fe.dedup_key(b))
check("同名同地不同場次保留", fe.dedup_key(a) != fe.dedup_key(c))
check("完全相同判定重複", fe.dedup_key(a) == fe.dedup_key(d))

# 嘉義市/縣分開判定
check("嘉義市 district", fe.district_of("嘉義市東區忠孝路275號", "嘉義市") == "東區")
check("嘉義縣 district", fe.district_of("嘉義縣太保市祥和一路1號", "嘉義縣") == "太保市")
check("郵遞區號地址 district",
      fe.district_of("700臺南市中西區中華西路二段34號", "臺南市") == "中西區")
check("無地址 district 為 None", fe.district_of(None, "高雄市") is None)

# 狀態偵測
check("取消偵測", fe.detect_status("某演唱會", "本活動取消辦理") == "已取消")
check("延期偵測", fe.detect_status("某市集", "因雨活動延期") == "已延期")
check("正常狀態", fe.detect_status("某展覽", "歡迎參觀") == "正常")

# 分類擴充
check("音樂祭分類", fe.classify("大港開唱音樂祭", "", "音樂") == "音樂祭")
check("演唱會分類", fe.classify("某某演唱會", "", "音樂") == "演唱會")
check("親子分類", fe.classify("親子劇場", "", "其他") == "親子")
check("節慶分類", fe.classify("跨年晚會嘉年華", "", "其他") == "節慶")
check("市集分類保留", fe.classify("文創市集", "", "其他") == "市集")

# 未知欄位 null、不捏造；長期展覽標開放日依公告
e = fe.normalize({"title": "常設展", "city": "台中", "category": "展覽",
                  "startDate": "2024-01-19", "endDate": "2034-12-31"},
                 "2026-12-23T08:00:00+08:00")
check("未知費用/主辦/卡司為 null 或未填",
      e["organizer"] is None and e["lineup"] is None and e["coord"] is None)
check("長期展覽 openDaysNote", bool(e["openDaysNote"]))
e2 = fe.normalize({"title": "週末市集", "city": "嘉義", "category": "市集",
                   "startDate": "2026-12-26", "endDate": "2026-12-27"},
                  "2026-12-23T08:00:00+08:00")
check("短期活動無 openDaysNote", e2["openDaysNote"] is None)

# 驗證
check("合法活動通過", fe.validate_event(a))
check("缺標題不通過", not fe.validate_event({**a, "title": ""}))
check("結束早於開始不通過",
      not fe.validate_event({**a, "endDate": "2026-12-01"}))
check("服務範圍外城市不通過", not fe.validate_event({**a, "city": "台北"}))

# 00:00 視為未定時間
check("00:00 未定時間", fe.parse_dt("2026/12/24 00:00:00") == (date(2026, 12, 24), None))
check("正常時間解析", fe.parse_dt("2026/12/24 18:30:00") == (date(2026, 12, 24), "18:30"))

# 安全寫入：原子取代且內容可解析
with tempfile.TemporaryDirectory() as td:
    p = Path(td) / "x.json"
    fe.atomic_write_json(p, {"events": [1, 2]})
    check("atomic write 內容正確", json.loads(p.read_text()) == {"events": [1, 2]})
    check("無暫存檔殘留", list(Path(td).glob("*.tmp")) == [])

print(f"\n{passed} passed, {failed} failed")
if __name__ == "__main__":
    raise SystemExit(1 if failed else 0)
elif failed:
    raise AssertionError(f"{failed} checks failed")

import unittest as _unittest
class FetchEventsChecks(_unittest.TestCase):
    def test_all_checks_passed(self):
        self.assertEqual(failed, 0)

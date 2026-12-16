#!/usr/bin/env python3
"""
NOYS - دریافت RSS ربط و ساخت داده‌ی کامل اپیزودها برای Jekyll و پلیر.
فایل صوتی در مخزن ذخیره نمی‌شود؛ فقط metadata، توضیحات و chapter data نگهداری می‌شود.
"""
import json
import re
import sys
import html
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urljoin
from email.utils import parsedate_to_datetime
from zoneinfo import ZoneInfo

FEED_URL = "https://api.rabt.host/podcasts/f341ce22-a0e2-40fe-9ae1-d53b166c753b/rss"
OUT = "_data/podcasts_feed.json"
PUBLIC_OUT = "assets/data/podcasts_feed.json"
NS = {"itunes": "http://www.itunes.com/dtds/podcast-1.0.dtd"}
TZ = ZoneInfo("Asia/Tehran")


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; NOYS-feed-bot)"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def text(el):
    return (el.text or "").strip() if el is not None else ""


def local_name(element, name):
    for child in element.iter():
        if child.tag.rsplit("}", 1)[-1].lower() == name.lower():
            return child
    return None


def clean_title(s):
    return re.sub(r"[\u200b\ufeff]", "", s or "").strip()


def strip_tags(s):
    s = re.sub(r"<[^>]+>", " ", s or "")
    s = html.unescape(s)
    return re.sub(r"\s+", " ", s).strip()


def parse_time(value):
    value = str(value or "").strip().replace(",", ".")
    m = re.match(r"^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?$", value)
    if not m:
        try:
            return float(value)
        except (TypeError, ValueError):
            return None
    fraction = (m.group(4) or "0").ljust(3, "0")
    return int(m.group(1) or 0) * 3600 + int(m.group(2)) * 60 + int(m.group(3)) + int(fraction) / 1000


def read_feed_chapters(item):
    node = local_name(item, "chapters")
    if node is None:
        return []
    url = node.get("url") or node.get("href")
    if not url:
        return []
    try:
        payload = json.loads(fetch(urljoin(FEED_URL, url)).decode("utf-8-sig"))
        items = payload.get("chapters", payload) if isinstance(payload, dict) else payload
        if not isinstance(items, list):
            return []
        chapters = []
        for chapter in items:
            if not isinstance(chapter, dict):
                continue
            start = chapter.get("startTime", chapter.get("start"))
            seconds = parse_time(start)
            title = str(chapter.get("title") or chapter.get("name") or "").strip()
            if seconds is not None and seconds >= 0 and title:
                chapters.append({"startTime": seconds, "title": title})
        return sorted(chapters, key=lambda c: c["startTime"])
    except Exception as exc:
        print("هشدار: دریافت chapters JSON ناموفق بود:", exc, file=sys.stderr)
        return []


def main():
    root = ET.fromstring(fetch(FEED_URL))
    ch = root.find("channel")
    if ch is None:
        sys.exit("فید معتبر نیست (channel پیدا نشد)")

    ch_img = ""
    el = ch.find("itunes:image", NS)
    if el is not None:
        ch_img = el.get("href", "")
    if not ch_img:
        ch_img = text(ch.find("image/url"))

    subtitle_dir = Path("_posts/podcast/subtitles")
    subtitle_ids = {p.stem for p in subtitle_dir.glob("*.srt")} if subtitle_dir.exists() else set()
    episodes = []
    for it in ch.findall("item"):
        title = clean_title(text(it.find("title")))
        if not title:
            continue
        pub = text(it.find("pubDate"))
        try:
            dt = parsedate_to_datetime(pub).astimezone(TZ)
            date, iso = dt.strftime("%Y/%m/%d"), dt.isoformat()
        except Exception:
            date, iso = "", ""
        enc = it.find("enclosure")
        audio = enc.get("url", "") if enc is not None else ""
        episode_match = re.search(r"/episode/([^/?#]+)", audio)
        episode_id = episode_match.group(1) if episode_match else ""
        img_el = it.find("itunes:image", NS)
        img = (img_el.get("href", "") if img_el is not None else "") or ch_img
        link = text(it.find("link"))
        encoded = local_name(it, "encoded")
        raw_desc = text(encoded) or text(it.find("description"))

        desc = strip_tags(raw_desc)
        if len(desc) > 220:
            desc = desc[:217].rstrip() + "…"

        episode = {
            "title": title,
            "date": date,
            "iso": iso,
            "number": text(it.find("itunes:episode", NS)),
            "duration": text(it.find("itunes:duration", NS)),
            "desc": desc,
            "description": raw_desc,
            "episodeId": episode_id,
            "guid": text(it.find("guid")),
            "chapters": read_feed_chapters(it),
            "img": img,
            "audio": audio,
            "link": link,
        }
        if episode_id and episode_id in subtitle_ids:
            episode["subtitleUrl"] = "https://raw.githubusercontent.com/noysdc/noys/master/_posts/podcast/subtitles/" + episode_id + ".srt"
        episodes.append(episode)

    if not episodes:
        sys.exit("هیچ اپیزودی در فید پیدا نشد؛ فایل قبلی دست‌نخورده ماند")

    episodes.sort(key=lambda e: e["iso"], reverse=True)
    new = json.dumps(episodes, ensure_ascii=False, indent=2) + "\n"

    Path("_data").mkdir(parents=True, exist_ok=True)
    Path("assets/data").mkdir(parents=True, exist_ok=True)
    try:
        old = Path(OUT).read_text(encoding="utf-8")
    except FileNotFoundError:
        old = ""
    Path(OUT).write_text(new, encoding="utf-8")
    Path(PUBLIC_OUT).write_text(new, encoding="utf-8")
    if new != old:
        print("به‌روز شد:", len(episodes), "اپیزود")
    else:
        print("تغییری نبود؛ نسخه‌ی عمومی برای پلیر هم ساخته شد")


if __name__ == "__main__":
    main()

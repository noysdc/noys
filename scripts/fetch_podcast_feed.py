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
from html.parser import HTMLParser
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



class DescriptionTextParser(HTMLParser):
    """Turn RSS show notes HTML into lines while preserving chapter boundaries."""
    BLOCK_TAGS = {"p", "div", "li", "ul", "ol", "section", "h1", "h2", "h3", "h4", "h5", "h6", "tr"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() == "br" or tag.lower() in self.BLOCK_TAGS:
            self.parts.append("\n")

    def handle_endtag(self, tag):
        if tag.lower() in self.BLOCK_TAGS:
            self.parts.append("\n")

    def handle_data(self, data):
        self.parts.append(data)

    def get_text(self):
        return "".join(self.parts)


def chapters_from_description(source):
    parser = DescriptionTextParser()
    parser.feed(source or "")
    parser.close()
    plain = parser.get_text().replace("\r", "")
    digit_map = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")
    chapters = []
    pattern = re.compile(
        r"^\s*(?:[-*+•]\s*)?(?:[\[(]\s*)?"
        r"(?P<time>(?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)"
        r"(?:\s*[\])])?\s*(?:[|｜–—-]|:)?\s+(?P<title>.+?)\s*$"
    )
    for raw_line in re.split(r"[\r\n]+", plain):
        line = re.sub(r"\s+", " ", raw_line.translate(digit_map)).strip()
        match = pattern.match(line)
        if not match:
            continue
        seconds = parse_time(match.group("time"))
        title = match.group("title").strip()
        if seconds is not None and seconds >= 0 and title:
            chapters.append({"startTime": seconds, "title": title})
    unique = {}
    for chapter in chapters:
        unique[(chapter["startTime"], chapter["title"])] = chapter
    return sorted(unique.values(), key=lambda chapter: chapter["startTime"])



def yaml_quote(value):
    """JSON strings are valid YAML double-quoted scalars."""
    return json.dumps(str(value or ""), ensure_ascii=False)


def generate_episode_posts(episodes):
    """Create one immutable Jekyll post per new RSS episode."""
    post_dir = Path("_posts/podcast")
    post_dir.mkdir(parents=True, exist_ok=True)

    known_ids = set()
    for path in post_dir.glob("*.md"):
        try:
            source = path.read_text(encoding="utf-8")
        except OSError:
            continue
        known_ids.update(re.findall(r"/episode/([^/?#\s\"']+)", source))
        known_ids.update(re.findall(r"(?m)^noys_rss_key:\s*[\"']?([^\"'\s]+)", source))

    created = 0
    skipped = 0
    for episode in episodes:
        title = clean_title(episode.get("title"))
        audio = str(episode.get("audio") or "").strip()
        image = str(episode.get("img") or "").strip()
        iso = str(episode.get("iso") or "").strip()
        episode_id = str(episode.get("episodeId") or "").strip()
        guid = str(episode.get("guid") or "").strip()

        if not title or not audio or not image or not iso:
            print("RSS post skipped (required metadata missing):", title or "(untitled)")
            skipped += 1
            continue

        try:
            dt = parsedate_to_datetime(iso) if "T" not in iso else __import__("datetime").datetime.fromisoformat(iso)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=TZ)
            date_stamp = dt.astimezone(TZ).strftime("%Y-%m-%d")
            date_value = dt.astimezone(TZ).strftime("%Y-%m-%d %H:%M:%S %z")
        except Exception:
            print("RSS post skipped (invalid date):", title)
            skipped += 1
            continue

        stable_key = episode_id or ("guid-" + __import__("hashlib").sha256(guid.encode("utf-8")).hexdigest()[:16])
        if stable_key in known_ids or (episode_id and episode_id in known_ids):
            skipped += 1
            continue

        safe_id = re.sub(r"[^A-Za-z0-9-]+", "-", stable_key).strip("-")[:64] or "episode"
        filename = f"{date_stamp}-rabt-{safe_id}.md"
        target = post_dir / filename
        if target.exists():
            skipped += 1
            continue

        description = strip_tags(episode.get("description") or episode.get("desc") or "")
        front_matter = [
            "---",
            "layout: podcast-post",
            "title: " + yaml_quote(title),
            "description: " + yaml_quote(episode.get("desc") or description[:220]),
            "date: " + date_value,
            "img: " + yaml_quote(image),
            "fig-caption: " + yaml_quote(title),
            "podcast_audio: " + yaml_quote(audio),
            "categories:",
            "  - podcast",
            "noys_rss_generated: true",
            "noys_rss_key: " + yaml_quote(stable_key),
        ]
        if episode_id:
            front_matter.append("noys_episode_id: " + yaml_quote(episode_id))
        front_matter.extend(["---", "", description, ""])
        target.write_text("\n".join(front_matter), encoding="utf-8")
        known_ids.add(stable_key)
        if episode_id:
            known_ids.add(episode_id)
        created += 1
        print("Created podcast post:", target)

    print(f"Podcast Markdown generation: {created} created, {skipped} skipped.")
    return created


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

    # نگاشت شناسه‌ی ربط به نام واقعی فایل زیرنویس؛ نام فایل می‌تواند slug باشد.
    subtitle_files_by_episode = {}
    post_dir = Path("_posts/podcast")
    for post_path in post_dir.glob("*.md"):
        try:
            post_source = post_path.read_text(encoding="utf-8")
        except OSError:
            continue
        id_match = re.search(r"""(?m)^noys_episode_id:\s*["']?([^"'\s]+)""", post_source)
        subtitle_match = re.search(r"""(?m)^podcast_subtitle:\s*["']?([^"'\s]+)""", post_source)
        if id_match and subtitle_match:
            subtitle_name = Path(subtitle_match.group(1)).name
            if subtitle_name.endswith(".srt") and (subtitle_dir / subtitle_name).is_file():
                subtitle_files_by_episode[id_match.group(1)] = subtitle_name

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
        raw_desc = text(encoded) or text(it.find("description")) or text(local_name(it, "summary"))

        desc = strip_tags(raw_desc)
        if len(desc) > 220:
            desc = desc[:217].rstrip() + "…"

        chapters = read_feed_chapters(it)
        chapter_source = "chapters-json" if chapters else "description"
        if not chapters:
            chapters = chapters_from_description(raw_desc)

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
            "chapters": chapters,
            "img": img,
            "audio": audio,
            "link": link,
        }
        subtitle_filename = subtitle_files_by_episode.get(episode_id)
        if subtitle_filename:
            episode["subtitleUrl"] = "https://raw.githubusercontent.com/noysdc/noys/master/_posts/podcast/subtitles/" + subtitle_filename
        elif episode_id and episode_id in subtitle_ids:
            # سازگاری با زیرنویس‌های قدیمی که هنوز با UUID نام‌گذاری شده‌اند.
            episode["subtitleUrl"] = "https://raw.githubusercontent.com/noysdc/noys/master/_posts/podcast/subtitles/" + episode_id + ".srt"
        print(
            "RSS episode:",
            title,
            "| id:", episode_id or "missing",
            "| description chars:", len(raw_desc),
            "| chapters:", len(chapters), "(" + chapter_source + ")",
            "| SRT:", "found" if "subtitleUrl" in episode else "not found",
        )
        episodes.append(episode)

    if not episodes:
        sys.exit("هیچ اپیزودی در فید پیدا نشد؛ فایل قبلی دست‌نخورده ماند")

    episodes.sort(key=lambda e: e["iso"], reverse=True)
    # Generate immutable Jekyll Markdown posts for new RSS episodes before writing the feed.
    generate_episode_posts(episodes)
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

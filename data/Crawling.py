#!/usr/bin/env python3
"""
Crawl series từ NovelUpdates bằng Playwright – PHIÊN BẢN 4.

Mỗi truyện lấy tối đa 5 review đầu trang:
    {"user": "Nocta", "date": "2018-10-31", "status": "c706", "text": "..."}
Mặc định giữ nickname; thêm --anonymous để đổi thành User 1, 2, ...

Cài đặt (1 lần):
    pip install playwright beautifulsoup4 lxml
    playwright install chromium

Chạy thử trước (bắt buộc nên làm, để kiểm tra selector comment):
    python crawl_novelupdates_pw_v4.py --limit 3 --out test.json

Chạy thật:
    python crawl_novelupdates_pw_v4.py --limit 300 --out novels.json

Script lưu sau mỗi truyện, nên bị ngắt thì chạy lại cùng lệnh là tiếp tục.
"""

import argparse
import json
import os
import random
import re
import time
from datetime import date, datetime
from urllib.parse import urljoin

from bs4 import BeautifulSoup

BASE = "https://www.novelupdates.com"
LIST_URL = BASE + "/series-ranking/?rank=popular&pg={page}"
PROFILE_DIR = "./nu_profile"
MAX_RETRIES = 2
SCHEMA_VERSION = 4
MAX_COMMENTS = 5
DEBUG_HTML = "debug_comments.html"

REVIEW_MARKER = re.compile(r"Other reviews by this user", re.I)
DATE_RE = re.compile(
    r"(January|February|March|April|May|June|July|August|September|October|November|December)"
    r"\s+\d{1,2},\s+\d{4}"
)

_pw = None
_ctx = None
_page = None


# ----------------------------- trình duyệt -----------------------------
def start_browser():
    global _pw, _ctx, _page
    from playwright.sync_api import sync_playwright  # import trễ để test parser không cần playwright

    _pw = sync_playwright().start()
    launch_args = dict(
        user_data_dir=PROFILE_DIR,
        headless=False,
        viewport={"width": 1280, "height": 900},
        args=["--disable-blink-features=AutomationControlled"],
    )
    try:
        _ctx = _pw.chromium.launch_persistent_context(channel="chrome", **launch_args)
    except Exception:
        _ctx = _pw.chromium.launch_persistent_context(**launch_args)
    _page = _ctx.pages[0] if _ctx.pages else _ctx.new_page()


def stop_browser():
    if _ctx:
        _ctx.close()
    if _pw:
        _pw.stop()


def is_challenge(title, html):
    t = (title or "").lower()
    return "just a moment" in t or "attention required" in t or "cf-challenge" in html[:5000]


def wait_until_ready(url, timeout):
    """Chờ qua Cloudflare và trang ngừng chuyển hướng, trả về HTML."""
    start = time.time()
    announced = False
    while True:
        try:
            _page.wait_for_load_state("domcontentloaded", timeout=10000)
            html = _page.content()
            if not is_challenge(_page.title(), html):
                return html
            if not announced:
                print("  [!] Cloudflare challenge – hãy bấm xác minh trong cửa sổ trình duyệt...")
                announced = True
        except Exception as e:
            if _page.is_closed():
                raise RuntimeError("Cửa sổ trình duyệt đã bị đóng") from e
            # trang đang chuyển hướng: chờ rồi đọc lại
        if time.time() - start > timeout:
            raise RuntimeError(f"Trang không tải xong (Cloudflare?): {url}")
        time.sleep(2)


def fetch(url, timeout=180, wait_comments=False):
    _page.goto(url, wait_until="domcontentloaded", timeout=60000)
    wait_until_ready(url, timeout)
    if wait_comments:
        # comment có thể chỉ tải khi cuộn xuống cuối trang
        try:
            _page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
            _page.wait_for_selector("text=Other reviews by this user", timeout=8000)
        except Exception:
            pass  # truyện không có comment hoặc selector đã đổi
    time.sleep(random.uniform(0.5, 1.5))
    return BeautifulSoup(wait_until_ready(url, timeout), "lxml")


def polite_sleep():
    time.sleep(random.uniform(3.0, 6.0))


# ----------------------------- danh sách ranking -----------------------------
def get_series_urls(limit):
    urls, page = [], 1
    while len(urls) < limit:
        soup = fetch(LIST_URL.format(page=page))
        links = soup.select("div.search_main_box_nu div.search_title a[href*='/series/']")
        if not links:
            print("  [!] Không tìm thấy link truyện trên trang ranking (selector có thể đã đổi).")
            break
        before = len(urls)
        for a in links:
            href = urljoin(BASE, a["href"])
            if href not in urls:
                urls.append(href)
        print(f"  Trang {page}: tổng {len(urls)} URL")
        if len(urls) == before:
            print("  [!] Trang không có URL mới, dừng.")
            break
        page += 1
        polite_sleep()
    return urls[:limit]


# ----------------------------- parser -----------------------------
def text_of(el):
    return el.get_text(" ", strip=True) if el else None


def parse_int(s):
    if not s:
        return None
    m = re.search(r"\d[\d,]*", s)
    return int(m.group().replace(",", "")) if m else None


def parse_status(soup):
    raw = (text_of(soup.select_one("#editstatus")) or "").lower()
    translated = (text_of(soup.select_one("#showtranslated")) or "").lower()
    if "complete" in raw:
        return "completed"
    if "hiatus" in raw:
        return "hiatus"
    if "cancel" in raw or "drop" in raw:
        return "cancelled"
    if "complete" in translated:
        return "completed"
    return "ongoing"


def parse_synopsis(soup):
    box = soup.select_one("#editdescription")
    if not box:
        return None
    for junk in box.select("span.morelink, a.morelink, .less"):
        junk.decompose()
    paras = [p.get_text(" ", strip=True) for p in box.find_all("p")]
    paras = [p for p in paras if p]
    return "\n\n".join(paras) if paras else text_of(box)


def parse_year(soup):
    txt = text_of(soup.select_one("#edityear")) or ""
    m = re.search(r"\b(19|20)\d{2}\b", txt)
    return int(m.group()) if m else None


def parse_rating(soup, page_text):
    """Trả về (rating, votes). Ví dụ '(4.5 / 5.0, 1,234 votes)' -> (4.5, 1234)."""
    txt = text_of(soup.select_one("span.uvotes")) or ""
    pat = r"([\d.]+)\s*/\s*5(?:\.0)?\s*,\s*([\d,]+)\s*votes?"
    m = re.search(pat, txt, re.I) or re.search(pat, page_text, re.I)
    if not m:
        return None, None
    try:
        return float(m.group(1)), int(m.group(2).replace(",", ""))
    except ValueError:
        return None, None


def parse_reading_lists(soup, page_text):
    n = parse_int(text_of(soup.select_one("b.rlist")))
    if n is not None:
        return n
    m = re.search(r"([\d,]+)\s*Reading Lists?", page_text, re.I)
    return int(m.group(1).replace(",", "")) if m else None


def parse_length(soup):
    """Từ #editstatus, ví dụ '551 Chapters (Completed)' -> (551, '551 Chapters (Completed)')."""
    raw = text_of(soup.select_one("#editstatus"))
    if not raw:
        return None, None
    m = re.search(r"([\d,]+)\s*(Chapters?|Volumes?|Parts?|Episodes?)", raw, re.I)
    chapters = None
    if m and m.group(2).lower().startswith("chapter"):
        chapters = int(m.group(1).replace(",", ""))
    return chapters, raw


def parse_alt_titles(soup):
    el = soup.select_one("#editassociated")
    if not el:
        return []
    parts = el.get_text("\n", strip=True).split("\n")
    return [p.strip() for p in parts if p.strip()]


def find_review_boxes(soup):
    """Tìm khung từng review dựa vào link 'Other reviews by this user'."""
    boxes = []
    for marker in soup.find_all(string=REVIEW_MARKER):
        box = marker.find_parent(class_="w-comments-item")
        if box is None:  # dự phòng: leo lên tới khi sắp gộp sang review khác / đầu danh sách
            box = marker.parent
            for parent in box.parents:
                text = parent.get_text(" ", strip=True)
                if len(REVIEW_MARKER.findall(text)) > 1 or "Write a Review" in text:
                    break
                box = parent
        if box not in boxes:
            boxes.append(box)
    return boxes


def review_text(box):
    body = box.select_one(".w-comments-item-text")
    if body is not None:
        parts = [body.get_text(" ", strip=True)]
    elif box.find("p"):
        parts = [p.get_text(" ", strip=True) for p in box.find_all("p")]
        parts = [p for p in parts if not REVIEW_MARKER.search(p) and "rated it" not in p]
    else:
        lines = box.get_text("\n", strip=True).split("\n")
        # bỏ phần đầu (tên, sao, ngày, status)
        start = 0
        for i, line in enumerate(lines[:10]):
            if REVIEW_MARKER.search(line) or DATE_RE.search(line):
                start = i + 1
            elif line.startswith("Status"):
                start = i + (2 if line.rstrip().endswith(":") else 1)
        parts = lines[start:]
    out = []
    for part in parts:
        # bỏ nút "... more>>" và "<<less"; phần bị ẩn vẫn nằm trong HTML
        part = re.sub(r"(\.\.\.|…)?\s*more\s*>>", " ", part)
        part = re.sub(r"<<\s*less", " ", part)
        part = re.sub(r"\s+", " ", part).strip()
        if part:
            out.append(part)
    return "\n\n".join(out)


def parse_comments(soup, anonymous=False, limit=MAX_COMMENTS):
    comments, labels = [], {}
    for box in find_review_boxes(soup):
        header = box.get_text("\n", strip=True)
        m = re.search(r"(?:^|\n)([^\n]+?)\s+rated it", header)
        if m:
            name = m.group(1).strip()
        else:
            author = text_of(box.select_one(".w-comments-item-author"))
            name = author.split(" rated")[0].strip() if author else None
        text = review_text(box)
        if not text:
            continue
        when = DATE_RE.search(header)
        status = re.search(r"Status:\s*(\S+)", header)
        if anonymous or not name:
            name = labels.setdefault(name or len(comments), f"User {len(labels) + 1}")
        comments.append({
            "user": name,
            "date": datetime.strptime(" ".join(when.group().split()), "%B %d, %Y").date().isoformat() if when else None,
            "status": status.group(1) if status else None,
            "text": text,
        })
        if len(comments) >= limit:
            break
    return comments


def parse_soup(soup, url, popular_rank=None, anonymous=False):
    slug = url.rstrip("/").split("/")[-1]
    page_text = soup.get_text(" ", strip=True)

    title = text_of(soup.select_one("div.seriestitlenu"))
    if not title:
        raise RuntimeError("Không thấy tiêu đề (trang lỗi, bị chặn hoặc selector đã đổi)")

    cover = soup.select_one("div.seriesimg img")
    cover_url = cover.get("src") if cover else None
    if cover_url and "noimagemid" in cover_url:
        cover_url = None

    rating, votes = parse_rating(soup, page_text)
    chapters, original_length = parse_length(soup)

    return {
        "id": f"novelupdates-{slug}",
        "title": title,
        "altTitles": parse_alt_titles(soup),
        "author": ", ".join(a.get_text(strip=True) for a in soup.select("#showauthors a")) or None,
        "synopsis": parse_synopsis(soup),
        "genres": [a.get_text(strip=True) for a in soup.select("#seriesgenre a.genre")],
        "tags": [a.get_text(strip=True) for a in soup.select("#showtags a.genre")],
        "status": parse_status(soup),
        "type": text_of(soup.select_one("#showtype a")) or text_of(soup.select_one("#showtype")),
        "language": text_of(soup.select_one("#showlang a")) or text_of(soup.select_one("#showlang")),
        "year": parse_year(soup),
        "rating": rating,
        "votes": votes,
        "readingLists": parse_reading_lists(soup, page_text),
        "popularRank": popular_rank,
        "chapters": chapters,
        "originalLength": original_length,
        "comments": parse_comments(soup, anonymous),
        "coverUrl": cover_url,
        "sourceUrl": url,
        "sourceName": "NovelUpdates",
        "retrievedAt": date.today().isoformat(),
        "reuseTerms": "Metadata scraped from NovelUpdates for academic non-commercial project.",
        "isFictional": False,
        "schemaVersion": SCHEMA_VERSION,
    }


# ----------------------------- lưu / nạp -----------------------------
def save(items, path):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(items, f, ensure_ascii=False, indent=2)
    os.replace(tmp, path)


def load_existing(path):
    if not os.path.exists(path):
        return []
    # File hỏng thì báo lỗi và dừng, tránh ghi đè mất dữ liệu cũ
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, list):
        raise SystemExit(f"{path} không phải danh sách JSON, dừng để tránh ghi đè.")
    return data


def ordered(by_url, urls):
    """Xuất theo thứ tự ranking, truyện cũ không nằm trong urls xếp cuối."""
    in_urls = set(urls)
    out = [by_url[u] for u in urls if u in by_url]
    return out + [v for u, v in by_url.items() if u not in in_urls]


def merge(old, new):
    """Giữ các trường cũ, ghi đè bằng trường mới (trừ khi trường mới rỗng và cũ có giá trị)."""
    merged = dict(old)
    for k, v in new.items():
        if v in (None, [], "") and old.get(k) not in (None, [], ""):
            continue
        merged[k] = v
    merged["comments"] = new["comments"]  # không giữ comment kiểu cũ
    return merged


# ----------------------------- main -----------------------------
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=300)
    ap.add_argument("--out", default="novels.json")
    ap.add_argument("--anonymous", action="store_true", help="đổi nickname thành User 1, 2, ...")
    args = ap.parse_args()

    by_url = {r.get("sourceUrl"): r for r in load_existing(args.out) if r.get("sourceUrl")}
    if by_url:
        print(f"Đã có {len(by_url)} truyện trong {args.out}")

    urls, crawled, dumped = [], 0, False
    start_browser()
    try:
        print(f"Collecting up to {args.limit} series URLs...")
        urls = get_series_urls(args.limit)
        print(f"Found {len(urls)} URLs")

        for i, url in enumerate(urls, 1):
            old = by_url.get(url)
            if old and old.get("schemaVersion") == SCHEMA_VERSION:
                old["popularRank"] = i
                print(f"[{i}/{len(urls)}] SKIP (đã đủ dữ liệu) {old.get('title')}")
                continue

            item = None
            for attempt in range(1, MAX_RETRIES + 2):
                try:
                    soup = fetch(url, wait_comments=True)
                    item = parse_soup(soup, url, i, args.anonymous)
                    break
                except Exception as e:
                    print(f"[{i}/{len(urls)}] ERROR (lần {attempt}) {url}: {e}")
                    time.sleep(random.uniform(10, 20) * attempt)

            if item:
                if not any([item["year"], item["rating"], item["votes"], item["readingLists"]]):
                    print("  [!] year/rating/votes/readingLists đều rỗng – selector có thể đã đổi.")
                if not item["comments"] and not dumped:
                    with open(DEBUG_HTML, "w", encoding="utf-8") as f:
                        f.write(str(soup))
                    dumped = True
                    print(f"  [!] Không lấy được comment, đã lưu HTML vào {DEBUG_HTML} để kiểm tra.")
                by_url[url] = merge(old, item) if old else item
                print(
                    f"[{i}/{len(urls)}] {item['title']} | rating={item['rating']} "
                    f"votes={item['votes']} comments={len(item['comments'])}"
                )
                save(ordered(by_url, urls), args.out)

            crawled += 1
            if crawled % 50 == 0:
                print("  Nghỉ 2 phút...")
                time.sleep(120)
            else:
                polite_sleep()
    finally:
        stop_browser()

    save(ordered(by_url, urls), args.out)
    print(f"Saved {len(by_url)} series -> {args.out}")


if __name__ == "__main__":
    main()
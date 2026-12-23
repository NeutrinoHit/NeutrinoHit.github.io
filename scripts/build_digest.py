#!/usr/bin/env python3
"""Write "New on the site" on the home pages (index.qmd, ru|en/index.qmd, between the "digest" marks):
the newest video (videos.catalog.yml), lecture, animation and talk (digest.catalog.yml).

  python scripts/build_digest.py           # write the pages
  python scripts/build_digest.py --check   # exit 1 if a page is stale
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import yaml

import build_video_page as videos
from build_outreach_pages import e, external, href, tr

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "digest.catalog.yml"
MARKS = ("<!-- digest: scripts/build_digest.py -->", "<!-- /digest -->")
KINDS = ("lecture", "animation", "talk")
WHAT = ("course", "animation", "talk")

T = {
    "ru": {"video": ("Видео", "Все видео", "videos.html"), "lecture": ("Лекция", "Все курсы", "education.html"),
           "animation": ("Анимация", "Все анимации", "animations.html"),
           "talk": ("Доклад", "Все доклады", "talks.html"), "en": "англ."},
    "en": {"video": ("Video", "All videos", "videos.html"), "lecture": ("Lecture", "All courses", "education.html"),
           "animation": ("Animation", "All animations", "animations.html"),
           "talk": ("Talk", "All talks", "talks.html")},
}


def sources() -> dict[str, dict]:
    """What a record can point to: {"course": {"slug/number": lecture}, "animation": …, "talk": …}."""
    courses = yaml.safe_load((ROOT / "courses.catalog.yml").read_text(encoding="utf-8"))["courses"]
    gallery = json.loads((ROOT / "animations.catalog.json").read_text(encoding="utf-8"))
    talks = yaml.safe_load((ROOT / "outreach.catalog.yml").read_text(encoding="utf-8"))["talks"]
    return {
        "course": {f'{course["slug"]}/{lecture["n"]}': lecture for course in courses
                   for lecture in course.get("lectures", []) if "n" in lecture},
        "animation": {f'{section["id"]}/{item["id"]}': item for section in gallery["sections"]
                      for item in section["items"]},
        "talk": {item["id"]: item for group in talks["groups"] for item in group.get("items", [])},
    }


def load(known: dict[str, dict]) -> dict:
    """The catalog, the newest record first; wrong records stop the build."""
    catalog = yaml.safe_load(CATALOG.read_text(encoding="utf-8"))
    errors = []
    for number, record in enumerate(catalog["records"], 1):
        what = [key for key in WHAT if key in record]
        name = f"record {number} ({', '.join(str(record[key]) for key in what) or 'no address'})"
        if record.get("kind") not in KINDS:
            errors.append(f"{name}: kind {record.get('kind')}")
        if len(what) != 1 or record[what[0]] not in known[what[0]]:
            errors.append(f"{name}: not found in its catalog")
        covers = record["cover"].values() if isinstance(record["cover"], dict) else [record["cover"]]
        errors += [f"{name}: no cover assets/{path}" for path in covers if not (ROOT / "assets" / path).exists()]
    if errors:
        sys.exit("digest.catalog.yml:\n  " + "\n  ".join(errors))
    catalog["records"].sort(key=lambda record: str(record["added"]), reverse=True)
    return catalog


def target(record: dict, known: dict[str, dict], lang: str) -> tuple[str, str]:
    """The title and the address of a record."""
    key = next(key for key in WHAT if key in record)
    item = known[key][record[key]]
    if key == "course":
        slug, number = record[key].split("/")
        title, address = tr(item["title"], lang), f"courses/{slug}.html#lecture-{number}"
    elif key == "animation":
        title = item["title_en"] if lang == "en" else item["title"]
        address = f'animations.html#animation-{record[key].replace("/", "-")}'
    else:
        title, address = tr(item["title"], lang), href(item["links"][0], lang)
    return tr(record.get("title"), lang) or title, address


def tile(kind: str, title: str, address: str, cover: str, text: str, lang: str, mark: str = "", play: str = "") -> list[str]:
    name, every, page = T[lang][kind]
    link = f'href="{e(address)}"{external(address)}'
    badge = f'<span class="outreach-lang">{e(mark)}</span>' if mark else ""
    return [f'      <article class="digest-tile is-{kind}">',
            f'        <div class="digest-head"><span class="course-tile-status is-ready">{name}</span>'
            f'<a href="{page}">{every} →</a></div>',
            f'        <a class="video-cover" {link} aria-label="{e(title)}">'
            f'<img src="../{e(cover)}" alt="" loading="lazy">{play}</a>',
            f'        <h3 class="video-title"><a {link}>{e(title)}</a>{badge}</h3>',
            f'        <p class="video-text">{e(text)}</p>', "      </article>"]


def digest(catalog: dict, known: dict[str, dict], lang: str) -> str:
    video = videos.in_language(videos.load(), lang)[0]
    key = videos.version(video, lang)
    out = [MARKS[0], '  <section class="digest">', f'    <h2>{e(tr(catalog["title"], lang))}</h2>',
           '    <div class="digest-row">']
    out += tile("video", tr(video["title"], lang), videos.address(video, key),
                videos.cover(video, key).removeprefix("../"), tr(video["text"], lang), lang,
                play='<span class="anim-play" aria-hidden="true"></span>'
                     f'<span class="video-time">{videos.duration(video, key)}</span>')
    for kind in KINDS:
        # the newest record of the kind for this language; an animation does not repeat the story of the video
        record = next((r for r in catalog["records"] if r["kind"] == kind
                       and not (lang == "en" and r.get("lang") == "ru")
                       and not (r.get("animation") and r["animation"] == video.get("animation"))), None)
        if record is None:
            sys.exit(f"digest.catalog.yml: no {kind} for the {lang} page")
        title, address = target(record, known, lang)
        out += tile(kind, title, address, f'assets/{tr(record["cover"], lang)}', tr(record["text"], lang), lang,
                    mark=T[lang].get(record.get("lang"), ""))
    return "\n".join(out + ["    </div>", "  </section>", f"  {MARKS[1]}"])


def with_digest(home: Path, block: str) -> str:
    text = home.read_text(encoding="utf-8")
    if any(text.count(mark) != 1 for mark in MARKS):
        sys.exit(f"{home.relative_to(ROOT)}: the marks of the digest are missing")
    before, rest = text.split(MARKS[0])
    return before + block + rest.split(MARKS[1])[1]


def outputs() -> dict[Path, str]:
    known = sources()
    catalog = load(known)
    pages = {ROOT / lang / "index.qmd": with_digest(ROOT / lang / "index.qmd", digest(catalog, known, lang))
             for lang in ("ru", "en")}
    # the root page is the Russian home page one folder higher
    lines = digest(catalog, known, "ru").replace('src="../', 'src="').replace('href="../', 'href="')
    for page in ("videos", "education", "animations", "talks"):
        lines = lines.replace(f'href="{page}.html', f'href="ru/{page}.html')
    pages[ROOT / "index.qmd"] = with_digest(ROOT / "index.qmd", lines.replace('href="courses/', 'href="ru/courses/'))
    return pages


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--check", action="store_true", help="report stale pages, write nothing")
    args = parser.parse_args()
    stale = [(path, text) for path, text in outputs().items() if path.read_text(encoding="utf-8") != text]
    for path, text in stale:
        if not args.check:
            path.write_text(text, encoding="utf-8")
        print(("stale  " if args.check else "wrote  ") + str(path.relative_to(ROOT)))
    return 1 if args.check and stale else 0


if __name__ == "__main__":
    sys.exit(main())

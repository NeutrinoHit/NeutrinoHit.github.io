#!/usr/bin/env python3
"""Write the page of popular science videos (ru|en/videos.qmd) from videos.catalog.yml.
The newest video also goes to the home pages: scripts/build_digest.py.

  python scripts/build_video_page.py           # write the pages
  python scripts/build_video_page.py --check   # exit 1 if a page is stale
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import yaml

from build_outreach_pages import e, plural_ru, tr

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "videos.catalog.yml"
GALLERY = ROOT / "animations.catalog.json"
COVERS = "assets/videos"
LANGS = ("ru", "en")
KINDS = ("film", "short")
VERSIONS = {"ru", "en", "both"}

T = {
    "ru": {
        "new": "Новое видео", "watch": "Смотреть",
        "film": ("Фильмы", "films"), "short": ("Шортсы", "shorts"),
        "count": {"film": lambda n: plural_ru(n, "фильм", "фильма", "фильмов"),
                  "short": lambda n: plural_ru(n, "ролик", "ролика", "роликов")},
        "text": {"film": "Можно устроиться поудобнее.", "short": "Около минуты, один вопрос."},
        "only": {"en": "англ."}, "animation": "Анимация", "telegram": "Пост в Telegram",
        "channel": "Все видео и лекции — на канале YouTube",
    },
    "en": {
        "new": "New video", "watch": "Watch",
        "film": ("Films", "films"), "short": ("Shorts", "shorts"),
        "count": {"film": lambda n: f"{n} film" + "s" * (n != 1), "short": lambda n: f"{n} short" + "s" * (n != 1)},
        "text": {"film": "Time to sit back and watch.", "short": "About a minute, one question."},
        "only": {"ru": "in Russian"}, "animation": "Animation", "telegram": "Telegram post",
        "channel": "All videos and lectures are on the YouTube channel",
    },
}


def load(path: Path = CATALOG) -> dict:
    """The catalog, the newest video first (undated ones last); wrong records stop the build."""
    catalog = yaml.safe_load(path.read_text(encoding="utf-8"))
    stories = {f'{s["id"]}/{i["id"]}' for s in json.loads(GALLERY.read_text(encoding="utf-8"))["sections"]
               for i in s["items"]}
    ids, errors = set(), []
    for video in catalog["videos"]:
        name = video["id"]
        if name in ids:
            errors.append(f"{name}: repeated id")
        ids.add(name)
        if video["kind"] not in KINDS:
            errors.append(f"{name}: kind {video['kind']}")
        if not video["youtube"] or set(video["youtube"]) - VERSIONS or \
                any(len(address) != 11 for address in video["youtube"].values()):
            errors.append(f"{name}: youtube {video['youtube']}")
        if video.get("animation") and video["animation"] not in stories:
            errors.append(f"{name}: no story {video['animation']} in the gallery")
        if not (ROOT / COVERS / f"{name}.jpg").exists():
            errors.append(f"{name}: no cover {COVERS}/{name}.jpg")
    if errors:
        sys.exit("videos.catalog.yml:\n  " + "\n  ".join(errors))
    catalog["videos"].sort(key=lambda v: str(v.get("published", "")), reverse=True)
    return catalog


def version(video: dict, lang: str) -> str:
    """The version a page opens: its own language, a bilingual one, else the only one there is."""
    return next(key for key in (lang, "both", "ru", "en") if key in video["youtube"])


def in_language(catalog: dict, lang: str) -> list[dict]:
    """The videos that a reader of the page can follow in the language of the page, the newest first."""
    return [v for v in catalog["videos"] if version(v, lang) in (lang, "both")]


def address(video: dict, key: str) -> str:
    where = "https://www.youtube.com/shorts/" if video["kind"] == "short" else "https://youtu.be/"
    return where + video["youtube"][key]


def duration(video: dict, key: str) -> str:
    seconds = video.get(f"seconds_{key}") or video["seconds"]
    return f"{seconds // 60}:{seconds % 60:02d}"


def cover(video: dict, key: str) -> str:
    own = f"{COVERS}/{video['id']}-en.jpg"
    return "../" + (own if key == "en" and (ROOT / own).exists() else f"{COVERS}/{video['id']}.jpg")


def frame(video: dict, lang: str) -> str:
    key = version(video, lang)
    label = f'{T[lang]["watch"]}: {tr(video["title"], lang)}'
    return (f'<a class="video-cover is-{video["kind"]}" href="{e(address(video, key))}" rel="noopener" '
            f'aria-label="{e(label)}"><img src="{e(cover(video, key))}" alt="" loading="lazy">'
            f'<span class="anim-play" aria-hidden="true"></span>'
            f'<span class="video-time">{duration(video, key)}</span></a>')


def title(video: dict, lang: str) -> str:
    key = version(video, lang)
    mark = T[lang]["only"].get(key)
    return (f'<a href="{e(address(video, key))}" rel="noopener">{e(tr(video["title"], lang))}</a>'
            + (f'<span class="outreach-lang">{e(mark)}</span>' if mark else ""))


def chips(video: dict, lang: str) -> str:
    out, key = [], version(video, lang)
    if len(video["youtube"]) > 1:
        out += [f'<a class="anim-chip{" is-current" if code == key else ""}" href="{e(address(video, code))}" '
                f'rel="noopener">{code.upper()}</a>' for code in sorted(video["youtube"], key=lambda c: c != lang)]
    if video.get("telegram") and lang == "ru":          # the channel is in Russian
        out.append(f'<a class="anim-chip" href="https://t.me/NeutrinoHit/{video["telegram"]}" rel="noopener">'
                   f'{T[lang]["telegram"]}</a>')
    if video.get("animation"):
        out.append(f'<a class="anim-chip" href="animations.html#animation-{e(video["animation"].replace("/", "-"))}">'
                   f'{T[lang]["animation"]}</a>')
    return f'<div class="anim-chips">{"".join(out)}</div>' if out else ""


def card(video: dict, lang: str) -> list[str]:
    return [f'      <article class="video-card" id="{e(video["id"])}">',
            f"        {frame(video, lang)}",
            f'        <h3 class="video-title">{title(video, lang)}</h3>',
            f'        <p class="video-text">{e(tr(video["text"], lang))}</p>',
            *([f"        {chips(video, lang)}"] if chips(video, lang) else []),
            "      </article>"]


def page(catalog: dict, lang: str) -> str:
    text, videos = T[lang], catalog["videos"]
    newest = in_language(catalog, lang)[0]
    out = ["---", f'title: "{tr(catalog["title"], lang)}"', "aliases:", "  - cinema.html",
           "lang: ru-RU" if lang == "ru" else "lang: en-US", "toc: false", "---", "",
           "<!-- Generated by scripts/build_video_page.py. Edit videos.catalog.yml. -->", "",
           "```{=html}", '<div class="lecture-catalog video-catalog">',
           f'  <p class="lecture-catalog-lead">{e(tr(catalog["lead"], lang))}</p>',
           f'  <section class="video-new is-{newest["kind"]}">',
           f"    {frame(newest, lang)}",
           '    <div class="video-new-body">',
           f'      <span class="course-tile-status is-ready">{text["new"]}</span>',
           f'      <h2 class="video-title">{title(newest, lang)}</h2>',
           f'      <p class="video-text">{e(tr(newest["text"], lang))}</p>',
           f"      {chips(newest, lang)}",
           "    </div>", "  </section>"]
    for kind in KINDS:
        group = [v for v in videos if v["kind"] == kind]
        name, anchor = text[kind]
        out += [f'  <section class="anim-section" id="{anchor}">', '    <div class="anim-section-head">',
                f'      <span class="course-tile-status is-ready">{text["count"][kind](len(group))}</span>',
                f"      <h2>{name}</h2>", f'      <p>{text["text"][kind]}</p>', "    </div>",
                f'    <div class="video-grid is-{kind}">']
        for video in group:
            out += card(video, lang)
        out += ["    </div>", "  </section>"]
    out += [f'  <p class="outreach-more"><a href="{e(catalog["channel"])}" rel="noopener">{text["channel"]}</a></p>',
            "</div>", "```", ""]
    return "\n".join(out)


def outputs() -> dict[Path, str]:
    catalog = load()
    return {ROOT / lang / "videos.qmd": page(catalog, lang) for lang in LANGS}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--check", action="store_true", help="report stale pages, write nothing")
    args = parser.parse_args()
    stale = [(path, text) for path, text in outputs().items()
             if not path.exists() or path.read_text(encoding="utf-8") != text]
    for path, text in stale:
        if not args.check:
            path.write_text(text, encoding="utf-8")
        print(("stale  " if args.check else "wrote  ") + str(path.relative_to(ROOT)))
    return 1 if args.check and stale else 0


if __name__ == "__main__":
    sys.exit(main())

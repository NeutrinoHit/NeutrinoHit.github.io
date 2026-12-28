#!/usr/bin/env python3
"""Put MathJax into a rendered site, in the version Quarto chose for it.

Quarto loads MathJax from cdn.jsdelivr.net, and that server answers 403 in some networks (for example
through a VPN), which leaves a page without formulas. The shared workflow publish-reusable.yml runs this
script after "make site": it takes the addresses found in the pages, fetches the same version from npm
(npm checks the integrity of the package), copies what a browser needs to <site>/site_libs/mathjax-<version>/
and points the pages there. The settings of Quarto stay untouched.

If anything goes wrong, the pages keep the public address and the publication goes on with a warning.

Usage: python3 scripts/vendor_mathjax.py [_site]
"""

from __future__ import annotations

import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path, PurePosixPath

CDN = re.compile(r"""(?<=["'])https://cdn\.jsdelivr\.net/npm/mathjax@(\d[\w.\-]*)/([^"'?#\s<>]+\.js)""")


def needed_v2(path: PurePosixPath, scripts: set[str]) -> bool:
    """MathJax 2 loads its parts on demand; leave out sources, tests, image fonts and font families other than TeX."""
    p = path.parts
    if p[0] in ("unpacked", "test", "docs"):
        return False
    if p[0] == "config":
        return True
    if p[:2] == ("fonts", "HTML-CSS"):
        return p[2] == "TeX" and p[3] in ("woff", "otf")
    if p[:2] == ("jax", "output") and "fonts" in p:
        # HTML-CSS first looks for STIX fonts installed on the reader's computer and then asks for their table
        return p[p.index("fonts") + 1] in (("TeX", "STIX") if p[2] == "HTML-CSS" else ("TeX",))
    return "mathmaps" not in p


def needed_v3(path: PurePosixPath, scripts: set[str]) -> bool:
    """MathJax 3: the combined scripts named by the pages, the fonts and the parts they load on demand."""
    if path.parts[0] != "es5":
        return False
    return str(path) in scripts or (len(path.parts) > 2 and "mathmaps" not in path.parts)


NEEDED = {"2": needed_v2, "3": needed_v3}


def fetch(spec: str, folder: Path) -> tuple[str, Path]:
    """Download mathjax@<spec> with npm; return the exact version and the archive."""
    folder.mkdir()
    subprocess.run(["npm", "pack", f"mathjax@{spec}", "--silent", "--pack-destination", str(folder)],
                   check=True, stdout=subprocess.DEVNULL, timeout=180)
    archive, = folder.glob("mathjax-*.tgz")
    return archive.name[len("mathjax-"):-len(".tgz")], archive


def unpack(archive: Path, target: Path, needed, scripts: set[str]) -> None:
    with tarfile.open(archive) as tar:
        for member in tar:
            path = PurePosixPath(member.name).relative_to("package")
            if not member.isfile() or ".." in path.parts:
                continue
            if str(path) != "LICENSE" and not needed(path, scripts):
                continue
            out = target / path
            out.parent.mkdir(parents=True, exist_ok=True)
            with tar.extractfile(member) as src, out.open("wb") as dst:
                shutil.copyfileobj(src, dst)
    missing = [s for s in scripts if not (target / s).is_file()]
    if missing:
        raise RuntimeError(f"{archive.name} has no {', '.join(missing)}")


def vendor(site: Path) -> None:
    pages: dict[Path, str] = {}
    wanted: dict[str, set[str]] = {}                       # version as written in the pages -> scripts
    for page in sorted(site.rglob("*.html")):
        text = page.read_bytes().decode("utf-8", errors="surrogateescape")
        found = CDN.findall(text)
        if found:
            pages[page] = text
            for spec, script in found:
                wanted.setdefault(spec, set()).add(script)
    if not pages:
        print("MathJax: no page loads it from cdn.jsdelivr.net")
        return

    folders: dict[str, Path] = {}
    with tempfile.TemporaryDirectory() as tmp:
        ready: dict[str, tuple[Path, set[str]]] = {}       # exact version -> archive, scripts
        exact: dict[str, str] = {}
        for number, (spec, scripts) in enumerate(sorted(wanted.items())):
            if spec.split(".")[0] not in NEEDED:
                print(f"::warning::MathJax {spec} is unknown to vendor_mathjax.py; its pages keep the public address")
                continue
            exact[spec], archive = fetch(spec, Path(tmp) / str(number))
            ready.setdefault(exact[spec], (archive, set()))[1].update(scripts)
        for version, (archive, scripts) in ready.items():
            unpack(archive, Path(tmp) / "out" / version, NEEDED[version.split(".")[0]], scripts)
        for version in ready:                              # everything is at hand: now change the site
            target = site / "site_libs" / f"mathjax-{version}"
            shutil.rmtree(target, ignore_errors=True)
            shutil.copytree(Path(tmp) / "out" / version, target)
            size = sum(f.stat().st_size for f in target.rglob("*") if f.is_file())
            print(f"MathJax {version}: {size / 1e6:.1f} MB in {target}")
        folders = {spec: site / "site_libs" / f"mathjax-{version}" for spec, version in exact.items()}

    changed = 0
    for page, text in pages.items():
        def local(m: re.Match) -> str:
            folder = folders.get(m[1])
            return PurePosixPath(os.path.relpath(folder / m[2], page.parent)).as_posix() if folder else m[0]
        new = CDN.sub(local, text)
        if new != text:
            page.write_bytes(new.encode("utf-8", errors="surrogateescape"))
            changed += 1
    print(f"MathJax: {changed} of {len(pages)} pages now load it from the site")


def main() -> int:
    site = Path(sys.argv[1] if len(sys.argv) > 1 else "_site")
    try:
        vendor(site)
    except Exception as error:                             # formulas from the CDN are better than no publication
        print(f"::warning::MathJax stays on cdn.jsdelivr.net: {type(error).__name__}: {error}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

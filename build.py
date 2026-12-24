#!/usr/bin/env python3
"""Packs src/ into one self-contained index.html (fonts, artwork, CSS and JS inlined).

Run:  python3 build.py
"""
import base64
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "src"
MIME = {".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2"}
WORD_GAP = -30  # the lean lets "SAHSIH" and the line name tuck together


def data_uri(path):
    return f"data:{MIME[path.suffix]};base64,{base64.b64encode(path.read_bytes()).decode()}"


def font(family, file, style, weight):
    return (
        f'@font-face{{font-family:"{family}";font-style:{style};font-weight:{weight};font-display:swap;'
        f'src:url({data_uri(SRC / "fonts" / file)}) format("woff2")}}'
    )


def icon(path):
    body = re.search(r"<svg[^>]*>(.*)</svg>", path.read_text(), re.S)[1]
    return f'<symbol id="i-{path.stem}" viewBox="0 0 256 256">{body}</symbol>'


def paths(word):
    return "".join(f'<path d="{d}"/>' for d in word["d"])


words = json.loads((SRC / "art" / "words.json").read_text())
LINES = ("night", "run", "hydrate")
symbols = []
for name, w in words.items():
    # flavour names stretch to the width of the pack; the logo and line names never distort
    fit = "" if name == "sahsih" or name in LINES else ' preserveAspectRatio="none"'
    symbols.append(f'<symbol id="w-{name}" viewBox="0 0 {w["w"]} {w["h"]}"{fit}>{paths(w)}</symbol>')
for name in LINES:
    x = words["sahsih"]["w"] + WORD_GAP
    symbols.append(
        f'<symbol id="c-{name}" viewBox="0 0 {x + words[name]["w"]} 695">{paths(words["sahsih"])}'
        f'<g transform="translate({x} 0)">{paths(words[name])}</g></symbol>'
    )


def prints():
    """Every print the pages use. The older *-run.webp files, with the smear, are left out: Run shares the clear print of Night."""
    return [p for p in sorted((SRC / "art").glob("*.webp")) if not p.stem.endswith("-run")]


def print_class(stem):
    """The class of a print. Night and Run share one, Hydrate has drops on it."""
    return f".a-{stem},.a-{stem[:-5]}run" if stem.endswith("night") else f".a-{stem}"


if __name__ == "__main__":      # build_shopify.py uses the parts above
    art = []
    for p in prints():
        uri = data_uri(p)
        prop = f"background-image:url({uri})" if p.stem == "foil-shade" else f"-webkit-mask-image:url({uri});mask-image:url({uri})"
        art.append(f"{print_class(p.stem)}{{{prop}}}")

    fonts = "\n".join([
        font("Anton", "anton.woff2", "normal", 400),
        font("Archivo", "archivo.woff2", "normal", "100 900"),
        font("JetBrains Mono", "mono-italic.woff2", "italic", "100 800"),
    ])

    parts = {
        "{{css}}": (SRC / "style.css").read_text().replace("{{fonts}}", fonts) + "\n" + "\n".join(art),
        "{{icons}}": "".join(icon(p) for p in sorted((SRC / "icons").glob("*.svg"))),
        "{{words}}": "".join(symbols),
        "{{data:favicon.png}}": data_uri(SRC / "favicon.png"),
        "{{js}}": re.sub(
            r"\{\{data:([\w./-]+)\}\}",
            lambda m: data_uri(SRC / m[1]),
            (SRC / "main.js").read_text().replace(
                "{{letters}}", json.dumps({k: words[k] for k in ("sahsih", *LINES)}, separators=(",", ":"))
            ),
        ),
    }

    html = (SRC / "page.html").read_text()
    for key, value in parts.items():
        html = html.replace(key, value)
    (ROOT / "index.html").write_text(html)
    print(f"index.html  {len(html) / 1e6:.2f} MB")

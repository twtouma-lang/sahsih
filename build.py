#!/usr/bin/env python3
"""Packs src/ into one self-contained index.html (fonts, images, CSS and JS inlined).

Run:  python3 build.py
"""
import base64
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "src"
MIME = {".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2"}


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


fonts = "\n".join([
    font("Anton", "anton.woff2", "normal", 400),
    font("Playfair Display", "playfair-italic.woff2", "italic", "400 900"),
    font("Archivo", "archivo.woff2", "normal", "100 900"),
])
letters = (SRC / "img" / "letters.json").read_text()
images = {p.stem: data_uri(p) for p in sorted((SRC / "img").glob("*.webp"))}

parts = {
    "{{css}}": (SRC / "style.css").read_text().replace("{{fonts}}", fonts),
    "{{icons}}": "".join(icon(p) for p in sorted((SRC / "icons").glob("*.svg"))),
    "{{data:favicon.png}}": data_uri(SRC / "img" / "favicon.png"),
    "{{images}}": json.dumps(images),
    "{{js}}": (SRC / "main.js").read_text().replace("{{letters}}", letters),
}

html = (SRC / "page.html").read_text()
for key, value in parts.items():
    html = html.replace(key, value)
(ROOT / "index.html").write_text(html)
print(f"index.html  {len(html) / 1e6:.2f} MB")

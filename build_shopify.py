#!/usr/bin/env python3
"""Builds the Shopify theme from the same source as the website and zips it.

Run:  python3 build_shopify.py
Hand-written theme files live in shopify/theme, the script in shopify/theme.src.js, extra styles in shopify/theme.extra.css.
Result: sahsih-shopify-theme.zip, upload it in Shopify under Online Store > Themes > Add theme > Upload zip file.
"""
import csv
import json
import pathlib
import re
import shutil
import zipfile

from build import LINES, ROOT, SRC, icon, paths, print_class, prints, symbols, words

SHOP = ROOT / "shopify"
OUT = SHOP / "build"
ASSETS = OUT / "assets"
FLAVOURS = ("berry", "mango", "pineapple", "watermelon", "citrus")
NOTE = "{%- comment -%} Made by build_shopify.py, do not edit by hand. {%- endcomment -%}\n"

if OUT.exists():
    shutil.rmtree(OUT)
shutil.copytree(SHOP / "theme", OUT)
ASSETS.mkdir(exist_ok=True)

# ---- assets: Shopify keeps them in one flat folder
for folder in ("art", "fonts"):
    for p in (SRC / folder).iterdir():
        if p.suffix in (".webp", ".woff2") and not p.stem.endswith("-run"):
            shutil.copy(p, ASSETS / p.name)
for name in ("pack", "jelly"):
    shutil.copy(SRC / "squeeze" / f"{name}.webp", ASSETS / f"squeeze-{name}.webp")
shutil.copy(SRC / "favicon.png", ASSETS / "favicon.png")
shutil.copy(ROOT / "apple-touch-icon.png", ASSETS / "apple-touch-icon.png")
shutil.copy(SHOP / "share.jpg", ASSETS / "share.jpg")
(ASSETS / "theme.css").write_text((SRC / "style.css").read_text().replace("{{fonts}}\n", "") + (SHOP / "theme.extra.css").read_text())

# ---- script: the blocks marked @shared in the website's script go where theme.src.js says @use
site = (SRC / "main.js").read_text()
shared = dict(re.findall(r"/\* @shared (\w+) \*/\n(.*?)/\* @end \*/", site, re.S))
used = []


def use(m):
    used.append(m[1])
    return shared[m[1]].rstrip()


js = re.sub(r"[ \t]*/\* @use (\w+) \*/", use, (SHOP / "theme.src.js").read_text())
assert sorted(used) == sorted(shared), f"shared blocks not used: {set(shared) ^ set(used)}"
js = js.replace("{{letters}}", json.dumps({k: words[k] for k in ("sahsih", *LINES)}, separators=(",", ":")))
js = re.sub(r"'\{\{data:squeeze/(\w+)\.webp\}\}'", r"data.squeeze.\1", js)
assert "{{" not in js.replace("${{", ""), "a placeholder is left in theme.js"
(ASSETS / "theme.js").write_text(js)

# ---- snippets made from the artwork
snip = OUT / "snippets"
(snip / "symbols.liquid").write_text(
    NOTE + '<svg width="0" height="0" style="position:absolute" aria-hidden="true">'
    + "".join(icon(p) for p in sorted((SRC / "icons").glob("*.svg"))) + "".join(symbols) + "</svg>\n"
)


def url(file):
    return "{{ '" + file + "' | asset_url }}"


def face(family, file, style, weight):
    return f'@font-face{{font-family:"{family}";font-style:{style};font-weight:{weight};font-display:swap;src:url("{url(file)}") format("woff2")}}'


rules = [face("Anton", "anton.woff2", "normal", 400), face("Archivo", "archivo.woff2", "normal", "100 900"), face("JetBrains Mono", "mono-italic.woff2", "italic", "100 800")]
for p in prints():
    u = f'url("{url(p.name)}")'
    rules.append(f"{print_class(p.stem)}{{background-image:{u}}}" if p.stem == "foil-shade" else f"{print_class(p.stem)}{{-webkit-mask-image:{u};mask-image:{u}}}")
(snip / "art-styles.liquid").write_text(NOTE + "<style>\n" + "\n".join(rules) + "\n</style>\n")

cases = "".join(
    f"  {{%- when '{n}' -%}}<svg viewBox=\"0 0 {w} 695\" style=\"--ar:{w / 695:.4f}\" aria-hidden=\"true\"><use href=\"#{ref}\"/></svg>\n"
    for l in LINES for n, w, ref in ((l, words[l]["w"], f"w-{l}"), (f"c-{l}", words["sahsih"]["w"] - 30 + words[l]["w"], f"c-{l}"))
)
(snip / "word.liquid").write_text(NOTE + "{%- comment -%} name: night, run, hydrate, or c-night, c-run, c-hydrate for SAHSIH and the line together {%- endcomment -%}\n{%- case name -%}\n" + cases + "{%- endcase -%}\n")

logo = words["sahsih"]["d"]
(snip / "logo-mark.liquid").write_text(
    NOTE + '<div class="mark" role="img" aria-label="Sahsih" data-mark><svg viewBox="0 0 1561 695">'
    + "".join(f'<path class="base" d="{d}"/>' for d in logo)
    + "".join(f'<path class="fill" data-f="{FLAVOURS[i % 5]}" style="--i:{i}" d="{d}"/>' for i, d in enumerate(logo)) + "</svg></div>\n"
)

# ---- checks Shopify would otherwise make at upload
for p in OUT.rglob("*.json"):
    json.loads(p.read_text())
for p in OUT.rglob("*.liquid"):
    assert p.stat().st_size < 256_000, f"{p.name} is over Shopify's limit"

target = ROOT / "sahsih-shopify-theme.zip"
target.unlink(missing_ok=True)
with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as z:
    for p in sorted(OUT.rglob("*")):
        if p.is_file():
            z.write(p, p.relative_to(OUT))
print(f"{target.name}  {target.stat().st_size / 1e6:.2f} MB, {sum(p.is_file() for p in OUT.rglob('*'))} files")

# ---- products: one per line, six variants each
CSV = [
    ("night", "Sahsih Night", "For hangovers.", "Milk thistle, electrolytes and B vitamins in one 15 g jelly stick. Tear it, squeeze it, own it. No water needed.", "hangover"),
    ("run", "Sahsih Run", "For runners.", "One 15 g jelly stick that fits a shorts pocket and needs no water. Tear it, squeeze it and keep your pace.", "running"),
    ("hydrate", "Sahsih Hydrate", "Full of electrolytes.", "One 15 g jelly stick for hot days, long flights and hard training. No tablet to dissolve and nothing to mix.", "electrolytes"),
]
HEAD = ["Handle", "Title", "Body (HTML)", "Vendor", "Type", "Tags", "Published", "Option1 Name", "Option1 Value", "Variant SKU", "Variant Grams", "Variant Inventory Tracker",
        "Variant Inventory Policy", "Variant Fulfillment Service", "Variant Price", "Variant Compare At Price", "Variant Requires Shipping", "Variant Taxable", "Gift Card", "SEO Title", "SEO Description", "Variant Weight Unit", "Status"]
with open(ROOT / "sahsih-products.csv", "w", newline="", encoding="utf-8") as f:
    out = csv.DictWriter(f, HEAD, restval="")
    out.writeheader()
    for line, title, strong, body, tag in CSV:
        for i, name in enumerate(("Berry", "Mango", "Pineapple", "Watermelon", "Citrus", "Full Set")):
            full = name == "Full Set"
            row = {"Handle": f"sahsih-{line}", "Option1 Value": name, "Variant SKU": f"SAHSIH-{line.upper()}-{name.upper().replace(' ', '-')}", "Variant Grams": 750 if full else 150,
                   "Variant Inventory Policy": "deny", "Variant Fulfillment Service": "manual", "Variant Price": "105.00" if full else "24.00", "Variant Requires Shipping": "TRUE", "Variant Taxable": "TRUE", "Variant Weight Unit": "g"}
            if i == 0:
                row |= {"Title": title, "Body (HTML)": f"<p><strong>{strong}</strong> {body}</p><p>Each box holds 10 sticks of 15 g. The Full Set is five boxes, one of every flavour.</p>", "Vendor": "Sahsih", "Type": "Jelly sticks", "Tags": f"jelly stick, {tag}",
                        "Published": "TRUE", "Option1 Name": "Flavour", "Gift Card": "FALSE", "SEO Title": f"{title} jelly sticks", "SEO Description": f"{strong} {body}", "Status": "active"}
            out.writerow(row)
print("sahsih-products.csv  3 products, 18 variants")

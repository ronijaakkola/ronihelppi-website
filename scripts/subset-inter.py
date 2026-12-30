#!/usr/bin/env python3
"""Build the self-hosted Inter text font: public/fonts/inter-latin-wght.woff2.

Google's and Fontsource's Inter leave out the alternate letters, and a browser
ignores a feature the font doesn't have. So this cuts the full Inter 4
(node_modules/inter-ui, a devDependency) to the Latin range the other fonts use
and keeps the alternates src/styles/global.css turns on:

    cv03  open 6 (reads less like an 8)
    cv04  open 9, to match the 6
    cv05  l with a tail
    cv06  u without the stem's spur
    cv08  I with serifs (so AI and Al differ)

Add a feature here before using it in the CSS. Weight stays variable; optical
size is pinned at 14, the text cut.

    python3 -m pip install fonttools brotli
    python3 scripts/subset-inter.py
    python3 scripts/og-fonts.py
"""
import io
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'node_modules/inter-ui/variable/InterVariable.woff2'
TARGET = ROOT / 'public/fonts/inter-latin-wght.woff2'

# Same Latin range as the @font-face unicode-range in src/styles/global.css
UNICODES = (
    list(range(0x20, 0x7F))
    + list(range(0xA0, 0x100))
    + [0x131, 0x152, 0x153, 0x2BB, 0x2BC, 0x2C6, 0x2DA, 0x2DC, 0x304, 0x308, 0x329]
    + list(range(0x2000, 0x2070))
    + [0x20AC, 0x2122, 0x2191, 0x2193, 0x2212, 0x2215, 0xFEFF, 0xFFFD]
)

font = TTFont(SOURCE)
options = subset.Options()
options.layout_features = [
    'kern', 'mark', 'mkmk', 'calt', 'ccmp', 'locl', 'frac', 'numr', 'dnom', 'pnum', 'tnum',
    'cv03', 'cv04', 'cv05', 'cv06', 'cv08',
]
options.name_IDs = ['*']
options.notdef_outline = True
subsetter = subset.Subsetter(options)
subsetter.populate(unicodes=UNICODES)
subsetter.subset(font)

# Subset first, then instance, as in subset-allo.py
buffer = io.BytesIO()
font.flavor = None
font.save(buffer)
buffer.seek(0)
font = TTFont(buffer)
instantiateVariableFont(font, {'opsz': 14}, inplace=True)

font.flavor = 'woff2'
font.save(TARGET)
print(f'{TARGET.relative_to(ROOT)}: {TARGET.stat().st_size} bytes')

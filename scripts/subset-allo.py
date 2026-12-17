#!/usr/bin/env python3
"""Build the self-hosted Allo heading font: public/fonts/allo-500-rond40-latin.woff2.

Allo's full variable font (node_modules/allo-font, a devDependency) is ~950 KB.
The site only sets headings in one voice, weight 500 at roundness 40 (the
"Allo tuning" frame in design.pen), so this pins both axes, keeps optical size
variable (14-32, so small and display headings each get their own cut), and
keeps the Latin range the other fonts use. The result is ~47 KB.

    python3 -m pip install fonttools brotli
    python3 scripts/subset-allo.py
"""
import io
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'node_modules/allo-font/fonts/webfonts/AlloVariable.woff2'
TARGET = ROOT / 'public/fonts/allo-500-rond40-latin.woff2'

# Same Latin range as the @font-face unicode-range in src/styles/global.css,
# plus the arrows Allo draws for typed -> and <-.
UNICODES = (
    list(range(0x20, 0x7F))
    + list(range(0xA0, 0x100))
    + [0x131, 0x152, 0x153, 0x2BB, 0x2BC, 0x2C6, 0x2DA, 0x2DC]
    + list(range(0x2000, 0x2070))
    + [0x20AC, 0x2122, 0x2190, 0x2191, 0x2192, 0x2193, 0x2212, 0x2215, 0xFEFF, 0xFFFD]
)

font = TTFont(SOURCE)
options = subset.Options()
options.layout_features = ['kern', 'calt', 'case', 'ccmp', 'clig', 'liga', 'locl', 'tnum']
options.name_IDs = ['*']
options.notdef_outline = True
subsetter = subset.Subsetter(options)
subsetter.populate(unicodes=UNICODES)
subsetter.subset(font)

# Subset first, then instance: instancing first leaves glyph variations that
# the subsetter can no longer resolve.
buffer = io.BytesIO()
font.flavor = None
font.save(buffer)
buffer.seek(0)
font = TTFont(buffer)
instantiateVariableFont(font, {'ROND': 40, 'wght': 500, 'opsz': (14, 32)}, inplace=True)

font.flavor = 'woff2'
font.save(TARGET)
print(f'{TARGET.relative_to(ROOT)}: {TARGET.stat().st_size} bytes')

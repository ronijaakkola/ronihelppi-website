#!/usr/bin/env python3
"""Build the fonts the social thumbnails are drawn with (src/og/card.ts):

    src/og/fonts/allo-500-rond40-opsz32.ttf   the title
    src/og/fonts/inter-500-latin.ttf          the site address

Satori, which draws the thumbnails at build time, reads TTF, OTF and WOFF but
not WOFF2, and takes a variable font at its default instance only. So these are
static cuts of the two web fonts in public/fonts: Allo with optical size pinned
at 32 (its display cut; the web font keeps 14-32 variable and browsers pick by
size), Inter with weight pinned at 500 and the alternate letters the site turns
on (font-feature-settings in src/styles/global.css) drawn by default.

    python3 -m pip install fonttools brotli
    python3 scripts/og-fonts.py
"""
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / 'public/fonts'
TARGET = ROOT / 'src/og/fonts'

CUTS = [
    ('allo-500-rond40-latin.woff2', {'opsz': 32}, 'allo-500-rond40-opsz32.ttf'),
    ('inter-latin-wght.woff2', {'wght': 500}, 'inter-500-latin.ttf'),
]

ALTERNATES = {'cv03', 'cv04', 'cv05', 'cv06', 'cv08'}


def use_alternates(font):
    """Point each character at its alternate glyph, where the font has one."""
    gsub = font['GSUB'].table
    swaps = {}
    for record in gsub.FeatureList.FeatureRecord:
        if record.FeatureTag in ALTERNATES:
            for index in record.Feature.LookupListIndex:
                for subtable in gsub.LookupList.Lookup[index].SubTable:
                    swaps.update(getattr(subtable, 'ExtSubTable', subtable).mapping)
    for table in font['cmap'].tables:
        table.cmap = {code: swaps.get(glyph, glyph) for code, glyph in table.cmap.items()}


TARGET.mkdir(parents=True, exist_ok=True)
for source, axes, name in CUTS:
    font = TTFont(FONTS / source)
    # Pin every axis: the named ones as given, any other at its default
    pinned = {axis.axisTag: axes.get(axis.axisTag, axis.defaultValue) for axis in font['fvar'].axes}
    instantiateVariableFont(font, pinned, inplace=True)
    use_alternates(font)
    font.flavor = None
    out = TARGET / name
    font.save(out)
    print(f'{out.relative_to(ROOT)}: {out.stat().st_size} bytes')

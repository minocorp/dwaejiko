#!/usr/bin/env python3

import sys
import tempfile
import urllib.request
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

FONTS = Path(__file__).resolve().parent.parent / "assets" / "fonts"
NOTO_JP = "https://github.com/google/fonts/raw/main/ofl/notosansjp/NotoSansJP%5Bwght%5D.ttf"
SYMBOLS = "·…→←↗×°“”‘’％"
RARE_KANJI = "瞑"


def decode(codec: str, rows: range, columns: range, wrap=lambda pair: pair) -> set[str]:
    chars = set()
    for row in rows:
        for column in columns:
            try:
                chars.add(wrap(bytes([row, column])).decode(codec))
            except UnicodeDecodeError:
                continue
    return chars


def cut(font: TTFont, chars: set[str], features: list[str]) -> None:
    options = subset.Options()
    options.layout_features = features
    options.hinting = False
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes={ord(char) for char in chars})
    subsetter.subset(font)


def rename(font: TTFont, family: str, style: str) -> None:
    postscript = f"{family.replace(' ', '')}-{style}"
    for record in list(font["name"].names):
        if record.nameID in (1, 16):
            record.string = family
        elif record.nameID in (3, 4):
            record.string = f"{family} {style}"
        elif record.nameID == 6:
            record.string = postscript
    if "CFF " in font:
        cff = font["CFF "].cff
        cff.fontNames[0] = postscript
        cff.topDictIndex[0].FullName = f"{family} {style}"
        cff.topDictIndex[0].FamilyName = family


def web_fonts() -> None:
    hangul = decode("euc_kr", range(0xB0, 0xC9), range(0xA1, 0xFF))
    chars = hangul | set(map(chr, range(0x20, 0x7F))) | set(SYMBOLS)
    for style, weight in (("Regular", 400), ("Bold", 700)):
        font = TTFont(FONTS / f"Pretendard-{style}.otf")
        cut(font, chars, ["kern", "tnum", "calt", "ccmp"])
        rename(font, "DWJ Sans", style)
        font.flavor = "woff2"
        font.save(FONTS / f"dwj-sans-{weight}.woff2")


def share_image_kanji(source: Path) -> None:
    kanji = decode("iso2022_jp", range(0x30, 0x50), range(0x21, 0x7F), lambda pair: b"\x1b$B" + pair + b"\x1b(B")
    font = instancer.instantiateVariableFont(TTFont(source), {"wght": 700})
    cut(font, kanji | set(RARE_KANJI), [])
    font.save(FONTS / "NotoSansJP-Kanji-Bold.ttf")


def main() -> int:
    web_fonts()
    with tempfile.TemporaryDirectory() as folder:
        source = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(folder) / "NotoSansJP.ttf"
        if not source.exists():
            urllib.request.urlretrieve(NOTO_JP, source)
        share_image_kanji(source)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

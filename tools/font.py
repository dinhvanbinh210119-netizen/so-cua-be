"""Dựng static/fonts/narrow-h.woff2: chữ HOA dáng Arial Narrow, đủ dấu tiếng Việt, dùng cho tên bé và số đo ở trang chủ.

.VnArial NarrowH là font cũ mã TCVN3, gõ chữ Unicode vào thì hỏng dấu, và dáng chữ của nó thuộc Monotype nên không đưa lên mạng được.
Liberation Sans cùng khổ với Arial và là font mở (OFL 1.1); co ngang còn 82% thì ra đúng khổ Arial Narrow.

    pip install fonttools brotli
    python3 tools/font.py /usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

NAME, WIDTH = "So Be Narrow H", 0.82
OUT = Path(__file__).resolve().parent.parent / "static" / "fonts" / "narrow-h.woff2"
VIET = "ÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬĐÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴ"
CHARS = {chr(c) for c in range(0x20, 0x7F) if not chr(c).islower()} | set(VIET + "ÄÅÆÇËÎÏÑÖØÛÜŒŠŽ" + "–—‘’“”…·•")

font = TTFont(sys.argv[1])
options = subset.Options(hinting=False, layout_features=["kern"], name_IDs=["*"], notdef_outline=True)
options.drop_tables += ["FFTM", "GDEF"]
subsetter = subset.Subsetter(options)
subsetter.populate(unicodes=map(ord, CHARS))
subsetter.subset(font)

glyphs, outlines = font.getGlyphSet(), {}
for name in font.getGlyphOrder():
    record, pen = DecomposingRecordingPen(glyphs), TTGlyphPen(None)
    glyphs[name].draw(record)
    record.replay(TransformPen(pen, (WIDTH, 0, 0, 1, 0, 0)))
    outlines[name] = pen.glyph()
for name, glyph in outlines.items():
    font["glyf"][name] = glyph
    glyph.recalcBounds(font["glyf"])
    font["hmtx"][name] = (round(font["hmtx"][name][0] * WIDTH), getattr(glyph, "xMin", 0))


def narrow(value):
    if value is not None and getattr(value, "XAdvance", 0):
        value.XAdvance = round(value.XAdvance * WIDTH)


for lookup in font["GPOS"].table.LookupList.Lookup if "GPOS" in font else []:
    for table in lookup.SubTable:
        table = getattr(table, "ExtSubTable", table)
        for pairs in getattr(table, "PairSet", []):
            for pair in pairs.PairValueRecord:
                narrow(pair.Value1)
        for first in getattr(table, "Class1Record", []):
            for second in first.Class2Record:
                narrow(second.Value1)

# OFL: bản đã sửa không được mang tên gốc; dòng bản quyền và giấy phép gốc vẫn giữ trong font
names = font["name"]
for record in list(names.names):
    if record.nameID not in (0, 13, 14):
        names.removeNames(nameID=record.nameID)
for key, text in {1: NAME, 2: "Regular", 3: f"{NAME} 1.0", 4: NAME, 5: "Version 1.000", 6: NAME.replace(" ", "")}.items():
    names.setName(text, key, 3, 1, 0x409)
font["OS/2"].usWidthClass, font["OS/2"].usWeightClass, font["OS/2"].fsSelection, font["head"].macStyle = 3, 400, 0x40, 0
font.flavor = "woff2"
OUT.parent.mkdir(parents=True, exist_ok=True)
font.save(OUT)

have = set(map(chr, TTFont(OUT).getBestCmap()))
missing = sorted(CHARS - have)
print(f"{OUT.name}: {OUT.stat().st_size / 1024:.1f} KB, {len(have)} ký tự" + (f", THIẾU {''.join(missing)}" if missing else ""))
sys.exit(bool(missing))

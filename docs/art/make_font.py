"""Turn the lettering in make_art.py into web/pixel.woff2 for the browser player.

    uv run --no-project --with fonttools --with brotli python docs/art/make_font.py
"""
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from make_art import FONT

PX = 100
EXTRA = {
    ':': '..... ..#.. ..#.. ..... ..#.. ..#.. .....', ';': '..... ..#.. ..#.. ..... ..#.. ..#.. .#...',
    '/': '....# ...#. ...#. ..#.. .#... .#... #....', '+': '..... ..#.. ..#.. ##### ..#.. ..#.. .....',
    '&': '.##.. #..#. #.#.. .#... #.#.# #..#. .##.#', '(': '...#. ..#.. ..#.. ..#.. ..#.. ..#.. ...#.',
    ')': '.#... ..#.. ..#.. ..#.. ..#.. ..#.. .#...', '=': '..... ..... ##### ..... ##### ..... .....',
}
shapes = {**FONT, **{c: rows.split() for c, rows in EXTRA.items()}}
glyphs, widths, cmap = {'.notdef': TTGlyphPen(None).glyph()}, {'.notdef': (6 * PX, 0)}, {}
for char, rows in shapes.items():
    name = f'uni{ord(char):04X}'
    narrow = char in "',.!:;"  # these sit in the middle of five columns
    pen = TTGlyphPen(None)
    for r, row in enumerate(rows):
        for c, on in enumerate(row):
            if on == '#':
                x, y = max(0, c - 2 * narrow) * PX, (6 - r) * PX
                for i, point in enumerate(((x, y), (x, y + PX), (x + PX, y + PX), (x + PX, y))):
                    (pen.lineTo if i else pen.moveTo)(point)
                pen.closePath()
    glyphs[name] = pen.glyph()
    widths[name] = ((4 if char == ' ' else 2 if narrow else 6) * PX, 0)
    cmap[ord(char)] = name
    if char.isalpha():
        cmap[ord(char.lower())] = name
font = FontBuilder(9 * PX, isTTF=True)
font.setupGlyphOrder(list(glyphs))
font.setupCharacterMap(cmap)
font.setupGlyf(glyphs)
font.setupHorizontalMetrics(widths)
font.setupHorizontalHeader(ascent=8 * PX, descent=-PX)
font.setupNameTable({'familyName': 'OpenDatoDuo Pixel', 'styleName': 'Regular'})
font.setupOS2(sTypoAscender=8 * PX, sTypoDescender=-PX, usWinAscent=8 * PX, usWinDescent=PX)
font.setupPost()
font.font['head'].created = font.font['head'].modified = 0
font.font.flavor = 'woff2'
target = Path(__file__).resolve().parents[2] / 'web/pixel.woff2'
font.font.recalcTimestamp = False
font.save(target)
print(target.name, target.stat().st_size, 'bytes')

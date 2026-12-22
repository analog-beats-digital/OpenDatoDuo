"""Draw the OpenDatoDuo docs art: ASCII characters on a pixel grid, saved as SVG.

    python3 docs/art/make_art.py

Every sprite is an original drawing typed as text below. One letter is one
pixel. Change a letter, run the script and the picture changes. No libraries.
"""
from pathlib import Path
import math
from xml.sax.saxutils import escape

HERE = Path(__file__).resolve().parent
INK = {
    'k': '#2b2350', 'w': '#fffbe8', 'b': '#3f8cff', 'l': '#a4d8ff', 'B': '#2456c4',
    'g': '#7be04a', 'G': '#2f9e44', 'r': '#ff4d5e', 'R': '#b3203f', 'y': '#ffd93b',
    'o': '#ff9b43', 'O': '#d96b1f', 'p': '#ff8cc6', 'P': '#a463f2', 'v': '#d9b8ff',
    't': '#4fe3d0', 'T': '#1c9c94', 'n': '#b9783f', 'N': '#75431f', 'a': '#9aa0c3',
    'm': '#1f6b46', 'M': '#17503a', 's': '#4a4180',
}
GLYPH = dict(zip(INK, '#@%*&$+&#%=$*@=%*&+@#=#%:'))
VOICES = [('1', 'ORIGINAL DUO', 'o', 'duo'), ('2', 'OCARINA', 'b', 'ocarina'),
          ('3', 'CRYSTAL HARP', 'P', 'harp'), ('4', 'ARCADE', 'r', 'arcade'),
          ('5', 'FROG CHOIR', 'g', 'frog'), ('6', 'WOODLAND FLUTE', 't', 'flute'),
          ('7', 'CATHEDRAL', 'y', 'bell'), ('8', 'CAT PIANO', 'p', 'cat')]

SPRITES = {
'hand': '''
....kk.......
...kwwk......
...kwwk......
...kwwk......
...kwwkkk....
...kwwkwwkkk.
...kwwkwwkwwk
.kkkwwwwwwwwk
kwwkwwwwwwwwk
kwwwwwwwwwwwk
.kwwwwwwwwwwk
..kwwwwwwwwk.
...kwwwwwwwk.
...kbbbbbbbk.
...kkkkkkkkk.
''',
'ocarina': '''
............kkk.....
...........kllbk....
...........klbbk....
....kkkkkkkklbbk....
..kkllllllllbbbkkk..
.kllllbbbbbbbbbbbbkk
kllbbkkbbbkkbbbbbbbk
klbbbkkbbbkkbbbkkbBk
klbbbbbbbbbbbbbkkbBk
kbbbkkbbbkkbbbbbbBk.
.kBbkkbbbkkbbbbBBk..
..kkBBBBBBBBBBBkk...
....kkkkkkkkkkk.....''',
'frog': '''
..kkkk....kkkk..
.kgwwgk..kgwwgk.
.kgwkgkkkkgkwgk.
.kggggggggggggk.
kggggggggggggggk
kggkggggggggkggk
kgpgkkkkkkkkgpgk
.kggggggggggggk.
.kkgyyyyyyyygkk.
kGgkgyyyyyygkgGk
kGggkggggggkggGk
.kkkkkkkkkkkkkk.''',
'cat': '''
.oo..........oo.
.opo........opo.
.oppo......oppo.
.oooooOOOOooooo.
oooooooOOooooooo
ooggkooooookggoo
ooggkooooookggoo
oooooooooooooooo
wwoowwwppwwwooww
ooowwwwkkwwwwooo
wwoowkkwwkkwooww
.oooowwwwwwoooo.
..oooooooooooo..''',
'harp': '''
.kkkkk..........
kvvvvvkk........
kvPPPvvvkkk..kk.
kvPkkPPvvvvkkvvk
kvPk.wkPPPvvvvPk
kvPk.w.wkkPPPPk.
kvPk.w.w.w.kvPk.
kvPk.w.w.wkvPk..
kvPk.w.w.wkvPk..
kvPk.w.wkvvPk...
kvPkkwkkvvPk....
kvPPPkvvPPk.....
.kvvvvvPPk......
..kkkkkkk.......''',
'arcade': '''
..kkkkkkkkkkkk..
.krrrrrrrrrrrrk.
.krwwrwrwrwwrrk.
.kkkkkkkkkkkkkk.
.krkssssssssktk.
.krkssgssgsskrk.
.krksgggggggkrk.
.krksgkggkggkrk.
.krkssgssgsskrk.
.kkkkkkkkkkkkkk.
kRrkrrybrrgrrrRk
kRrkkrrrrrrrrrRk
.kRRRRRRRRRRRRk.
.kRRRkyykRRRRRk.
.kkkkkkkkkkkkkk.''',
'flute': '''
..............kkk...
.............ktttk..
............kttTk...
..........kkttTk..p.
.........kttkTk..pp.
........kttTk....p..
......kkttTk...ppp..
.....kttkTk....pp...
....kttTk...........
..kkttTk............
.kttkTk.............
kttTTk..............
ktTTk...............
.kkk................''',
'bell': '''
.......kk.......
......kyyk......
.....kkyykk.....
....kwyyyyok....
...kwyyyyyyok...
...kwyyyyyyok...
...kwyyyyyyok...
...kwyyyyyyok...
..kwyyyyyyyyok..
..kwyyyyyyyyok..
.kwyyyyyyyyyyok.
kwyyyyyyyyyyyyok
kkkkkkkkkkkkkkkk
......kOOk......
.......kk.......''',
'duo': '''
.kkkkkkkkkkkkkkkkkk.
kwwwwwwwwwwwwwwwwwwk
kwwwwwwkoobbkwwrrwwk
kwyywwkoossbbkwrrwwk
kwyywkppssssPPkwwwwk
kwwwwkppskkssPkwwwwk
kwwwwkyysssrrkkwggwk
kwbbwwkyyggrkwwwggwk
kwbbwwwkkkkkwwwwwwwk
kwwwwwwwwwwwwwwwwwwk
kwrkykgkbkpkrkykgkbk
kwrkykgkbkpkrkykgkbk
kwwwwwwwwwwwwwwwwwwk
.kkkkkkkkkkkkkkkkkk.''',
'heart': '''
.kk.kk.
krrkrrk
krwrrrk
krrrrrk
.krrrk.
..krk..
...k...''',
'gem': '''
..kkk..
.ktttk.
ktwttTk
ktwttTk
ktwttTk
ktwttTk
ktwttTk
.ktTTk.
..kkk..''',
'firefly': '''
w....w.
.ww.ww.
.wwyww.
..yyy..
..yyy..
...y...''',
'note': '''
...yy
...y.y
...y..
.yyy..
yyyy..
.yy...''',
'tree': '''
......mm......
.....mmGm.....
....mmGGmm....
...mmmmGGmm...
..mmmmmmmmmm..
....mmGGmm....
...mmGGGGmm...
..mmmmmGGGmm..
.mmmmmmmmmmmm.
...mmmGGmmm...
..mmmGGGGmmm..
.mmmmmmmmGGmm.
mmmmmmmmmmmmmm
......NN......
......NN......''',
'mushroom': '''
..kkkk..
.krrwrk.
krwrrrrk
krrrrwrk
.kkwwkk.
..kwwk..
..kkkk..''',
'chest': '''
.kkkkkkkkkkkkkk.
knnnnnnnnnnnnnnk
knNNNNNNNNNNNNnk
knnnnnnkknnnnnnk
kkkkkkkyykkkkkkk
kyyyyykyykyyyyyk
kkkkkkkyykkkkkkk
knnnnnnkknnnnnnk
knNNNNNNNNNNNNnk
knnnnnnnnnnnnnnk
.kkkkkkkkkkkkkk.''',
'potion': '''
...kkkk...
...knnk...
....kk....
...kwwk...
..kwrrrk..
.kwrrrrrk.
kwrrrrrrrk
krrwrrrrRk
krrrrwrrRk
.krrrrrRk.
..kkkkkk..''',
'plug': '''
...kk..kk...
...kakkak...
..kkkkkkkk..
.kyyyyyyyyk.
.kykkyyyyok.
.kyyyyyyook.
..kyyyyook..
...kkookk...
.....kk.....
.....kk.....
...kkk......
..kk........''',
'scroll': '''
.kkkkkkkkkkkk.
kwwwwwwwwwwwnk
knkkkkkkkkkkkk
.kwwwwwwwwwwk.
.kwkkkkkkwwwk.
.kwwwwwwwwwwk.
.kwkkkkkkkkwk.
.kwwwwwwwwwwk.
.kwkkkkkwwwwk.
.kwwwwwwwwwwk.
kkkkkkkkkkkknk
kwwwwwwwwwwwnk
.kkkkkkkkkkkk.''',
}

# 5x7 capitals, one string of rows per character.
FONT = {c: rows.split() for c, rows in {
'A': '.###. #...# #...# ##### #...# #...# #...#', 'B': '####. #...# #...# ####. #...# #...# ####.',
'C': '.#### #.... #.... #.... #.... #.... .####', 'D': '####. #...# #...# #...# #...# #...# ####.',
'E': '##### #.... #.... ####. #.... #.... #####', 'F': '##### #.... #.... ####. #.... #.... #....',
'G': '.#### #.... #.... #.### #...# #...# .####', 'H': '#...# #...# #...# ##### #...# #...# #...#',
'I': '##### ..#.. ..#.. ..#.. ..#.. ..#.. #####', 'J': '..### ...#. ...#. ...#. ...#. #..#. .##..',
'K': '#...# #..#. #.#.. ##... #.#.. #..#. #...#', 'L': '#.... #.... #.... #.... #.... #.... #####',
'M': '#...# ##.## #.#.# #.#.# #...# #...# #...#', 'N': '#...# ##..# ##..# #.#.# #..## #..## #...#',
'O': '.###. #...# #...# #...# #...# #...# .###.', 'P': '####. #...# #...# ####. #.... #.... #....',
'Q': '.###. #...# #...# #...# #.#.# #..#. .##.#', 'R': '####. #...# #...# ####. #.#.. #..#. #...#',
'S': '.#### #.... #.... .###. ....# ....# ####.', 'T': '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
'U': '#...# #...# #...# #...# #...# #...# .###.', 'V': '#...# #...# #...# #...# #...# .#.#. ..#..',
'W': '#...# #...# #...# #.#.# #.#.# ##.## #...#', 'X': '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
'Y': '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..', 'Z': '##### ....# ...#. ..#.. .#... #.... #####',
'0': '.###. #...# #..## #.#.# ##..# #...# .###.', '1': '..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.',
'2': '.###. #...# ....# ..##. .#... #.... #####', '3': '####. ....# ....# .###. ....# ....# ####.',
'4': '#..#. #..#. #..#. ##### ...#. ...#. ...#.', '5': '##### #.... ####. ....# ....# #...# .###.',
'6': '.###. #.... #.... ####. #...# #...# .###.', '7': '##### ....# ...#. ..#.. ..#.. ..#.. ..#..',
'8': '.###. #...# #...# .###. #...# #...# .###.', '9': '.###. #...# #...# .#### ....# ....# .###.',
'!': '..#.. ..#.. ..#.. ..#.. ..#.. ..... ..#..', '?': '.###. #...# ....# ..##. ..#.. ..... ..#..',
'.': '..... ..... ..... ..... ..... ..... ..#..', ',': '..... ..... ..... ..... ..#.. ..#.. .#...',
"'": '..#.. ..#.. ..... ..... ..... ..... .....', '-': '..... ..... ..... .###. ..... ..... .....',
' ': '..... ..... ..... ..... ..... ..... .....'}.items()}


class Scene:
    def __init__(self, w, h, label, sky=('#0e0b2b', '#2a1a5e')):
        self.w, self.h = w, h
        self.out = [
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="{escape(label)}">',
            f'<title>{escape(label)}</title>',
            '<style>text{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,"DejaVu Sans Mono",monospace}'
            '.b{animation:b 1.2s steps(1) infinite}.f{animation:f 2.4s steps(4) infinite}'
            '.g{animation:f 3.4s steps(5) infinite}.t{animation:t 2.8s steps(3) infinite}'
            '@keyframes b{60%{opacity:0}}@keyframes f{50%{transform:translateY(-8px)}}'
            '@keyframes t{50%{opacity:.2}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>',
            f'<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="{sky[0]}"/>'
            f'<stop offset="1" stop-color="{sky[1]}"/></linearGradient></defs>',
            f'<rect width="{w}" height="{h}" rx="14" fill="url(#s)"/>']

    def grid(self, rows, x, y, s, cls='', ink=None):
        """One run of color becomes a rect, and every pixel gets its character."""
        self.out.append(f'<g{" class=%r" % cls if cls else ""}>'.replace("'", '"'))
        letters = {}
        for j, row in enumerate(rows):
            i = 0
            while i < len(row):
                c = row[i]
                n = i
                while n < len(row) and row[n] == c:
                    n += 1
                if c != '.':
                    self.out.append(f'<rect x="{x+i*s:g}" y="{y+j*s:g}" width="{(n-i)*s:g}" height="{s}" '
                                    f'fill="{INK[c]}" opacity=".72"/>')
                    letters.setdefault((c, j), []).extend(range(i, n))
                i = n
        for (c, j), cells in letters.items():
            xs = ' '.join(f'{x+(i+.5)*s:g}' for i in cells)
            glyph = escape((ink or GLYPH[c]) * len(cells))
            self.out.append(f'<text x="{xs}" y="{y+(j+.82)*s:g}" font-size="{s*1.12:g}" font-weight="700" '
                            f'text-anchor="middle" fill="{INK[c]}">{glyph}</text>')
        self.out.append('</g>')

    def sprite(self, name, x, y, s, cls=''):
        self.grid(SPRITES[name].strip('\n').split('\n'), x, y, s, cls)

    def title(self, text, y, s, colors, x=None, cls='', shadow=True):
        """Pixel lettering. Colors is one ink per row, or per letter if longer."""
        rows = ['.'.join(FONT[c][r] for c in text) for r in range(7)]
        x = (self.w - len(rows[0]) * s) / 2 if x is None else x
        if shadow:
            self.grid([r.replace('#', 'k') for r in rows], x + s * .6, y + s * .6, s, cls)
        if len(colors) == 7:
            rows = [r.replace('#', colors[i]) for i, r in enumerate(rows)]
        else:
            rows = [''.join(colors[i // 6 % len(colors)] if p == '#' else '.' for i, p in enumerate(r)) for r in rows]
        self.grid(rows, x, y, s, cls)

    def text(self, value, x, y, size=16, fill='#fffbe8', anchor='middle', cls='', weight=600):
        self.out.append(f'<text x="{x:g}" y="{y:g}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" '
                        f'font-weight="{weight}"{f" class={chr(34)}{cls}{chr(34)}" if cls else ""} '
                        f'xml:space="preserve">{escape(value)}</text>')

    def panel(self, x, y, w, h, color, fill='#15103a'):
        self.out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="{color}" stroke-width="3"/>')
        for px, py in ((x, y), (x+w, y), (x, y+h), (x+w, y+h)):
            self.out.append(f'<rect x="{px-5}" y="{py-5}" width="10" height="10" fill="{color}"/>')

    def stars(self, count, height, seed=7):
        # A tiny generator keeps the sky identical on every machine.
        for i in range(count):
            seed = (seed * 1103515245 + 12345) % 2**31
            x = 14 + seed // 7 % (self.w - 28)
            seed = (seed * 1103515245 + 12345) % 2**31
            y = 14 + seed // 11 % height
            self.text('.+*·'[i % 4], x, y, 11 + i % 3 * 3, ['#fffbe8', '#a4d8ff', '#ff8cc6', '#ffd93b'][i % 4],
                      cls='t' if i % 3 == 0 else '')

    def ground(self, y, s=10):
        width = -(-self.w // s)
        rows = [''.join('gGgg.gGg'[(i * 5 + 3) % 8] for i in range(width)), 'G' * width]
        while y + len(rows) * s < self.h:
            rows.append(''.join('mMmmMMm'[(i * 3 + len(rows) * 5) % 7] for i in range(width)))
        self.out.append(f'<clipPath id="c"><rect width="{self.w}" height="{self.h}" rx="14"/></clipPath><g clip-path="url(#c)">')
        self.grid(rows, 0, y, s)
        self.out.append('</g>')

    def save(self, name):
        (HERE / name).write_text('\n'.join(self.out + ['</svg>']) + '\n')
        print(name, (HERE / name).stat().st_size // 1024, 'KB')


def hero():
    a = Scene(1000, 520, 'OpenDatoDuo. Eight voices for the Dato DUO, in a moonlit pixel forest with an ocarina, a frog and a cat.')
    a.stars(60, 330)
    for i in range(3):
        a.sprite('heart', 28 + i * 40, 24, 5)
    a.sprite('gem', 890, 20, 4)
    a.text('x008', 926, 45, 20, '#4fe3d0', 'start')
    a.title('OPENDATODUO', 98, 13, 'yyyooOO')
    a.text('E I G H T   V O I C E S .   O N E   D U O .', 500, 240, 20, '#a4d8ff')
    for x, y, s in ((-20, 262, 12), (128, 316, 9), (770, 316, 9), (866, 262, 12)):
        a.sprite('tree', x, y, s)
    a.ground(440)
    a.sprite('frog', 262, 326, 10)
    a.sprite('ocarina', 420, 274, 9, 'f')
    a.sprite('cat', 612, 312, 10)
    a.sprite('mushroom', 200, 396, 7)
    a.sprite('note', 384, 288, 6, 'g')
    a.sprite('note', 594, 270, 6, 'f')
    a.sprite('firefly', 236, 262, 5, 'g')
    a.sprite('firefly', 752, 254, 5, 'f')
    a.title('PRESS START', 464, 4, 'w', cls='b')
    a.save('hero.svg')


def inventory():
    a = Scene(1000, 560, 'Voice select: ' + ', '.join(n + ' ' + v.title() for n, v, _, _ in VOICES) + '.')
    a.title('VOICE SELECT', 24, 6, 'yyyyooo')
    for i, (n, name, ink, sprite) in enumerate(VOICES):
        x, y = 30 + i % 4 * 240, 92 + i // 4 * 228
        a.panel(x, y, 220, 208, INK[ink])
        rows = SPRITES[sprite].strip('\n').split('\n')
        s = 8
        a.sprite(sprite, x + 110 - max(map(len, rows)) * s / 2, y + 88 - len(rows) * s / 2, s)
        a.title(n, y + 14, 4, ink, x + 12, shadow=False)
        a.text(name, x + 110, y + 192, 17, INK[ink])
    a.save('voices.svg')


def warning():
    a = Scene(1000, 330, "It's dangerous to flash alone. Read this first: unofficial, barely tested, may break your DUO, may void your warranty.",
              ('#1a0612', '#4a0d23'))
    a.panel(22, 22, 956, 286, INK['r'], '#17050f')
    a.sprite('potion', 60, 104, 11)
    a.sprite('scroll', 806, 98, 10)
    a.title("IT'S DANGEROUS", 48, 6, 'rrrrooo')
    a.title('TO FLASH ALONE!', 102, 6, 'rrrrooo')
    a.text('TAKE THIS WARNING.', 500, 180, 20, '#ffd93b', cls='b')
    a.text('UNOFFICIAL  *  BARELY TESTED  *  UNSUPPORTED', 500, 212, 19)
    a.text('It could damage your DUO for good.', 500, 239, 18, '#ff8cc6')
    a.text('It may void your warranty.', 500, 263, 18, '#ff8cc6')
    a.text('Brains 2.1 only. Serial 5000 or higher. Never downgrade from 2.4.0.', 500, 290, 16, '#4fe3d0')
    a.save('warning.svg')


def quest():
    steps = [('scroll', 'READ', 'the warning', 'r'), ('duo', 'CHECK', 'your DUO', 'o'), ('plug', 'CONNECT', 'one USB cable', 'y'),
             ('chest', 'INSTALL', 'and hands off', 'g'), ('ocarina', 'PLAY', 'the frogs', 'b')]
    a = Scene(1000, 270, 'Quest map: read the warning, check your DUO, connect one USB cable, install, play.')
    a.stars(24, 200, 31)
    a.title('QUEST MAP', 20, 5, 'gggGGGG')
    for i, (sprite, verb, rest, ink) in enumerate(steps):
        x = 102 + i * 199
        if i < 4:
            a.text('. . . >', x + 100, 146, 18, '#fffbe8')
        rows = SPRITES[sprite].strip('\n').split('\n')
        a.sprite(sprite, x - max(map(len, rows)) * 3, 140 - len(rows) * 3, 6, 'f' if i == 4 else '')
        a.text(f'{i+1} {verb}', x, 216, 20, INK[ink])
        a.text(rest, x, 240, 15)
    a.save('quest.svg')


def banner(name, words, line, sprites, colors, label):
    a = Scene(1000, 190, label)
    a.stars(28, 160, len(words) * 13)
    a.title(words, 46, 9, colors)
    a.text(line, 500, 152, 19, '#a4d8ff')
    for sprite, x in zip(sprites, (52, 948)):
        rows = SPRITES[sprite].strip('\n').split('\n')
        a.sprite(sprite, x - max(map(len, rows)) * (3.5 if x > 500 else 2), 92 - len(rows) * 3, 6, 'f')
    a.save(name)


# Key numbers, 1 is the lowest key. `scale` names the voice a tune is written for.
KEYS = {
    'ocarina': [62, 65, 69, 71, 74, 76, 77, 79, 81, 83],
    'arcade': [57, 59, 60, 62, 64, 65, 67, 69, 71, 72],
    'cathedral': [50, 52, 53, 55, 57, 59, 60, 62, 64, 65],
    'cat': [48, 50, 52, 55, 57, 60, 62, 64, 67, 69],
}
SONGS = [
    ('HOT CROSS BUNS', 'Ocarina, Harp, Frogs or Flute', 'ocarina', ['10 9 8 - 10 9 8', '8 8 8 8 9 9 9 9 - 10 9 8']),
    ('ODE TO JOY', 'Arcade', 'arcade', ['5 5 6 7 7 6 5 4 3 3 4 5 5 4 4', '5 5 6 7 7 6 5 4 3 3 4 5 4 3 3']),
    ('MARY HAD A LITTLE CAT', 'Cat Piano', 'cat', ['3 2 1 2 3 3 3 - 2 2 2 - 3 4 4', '3 2 1 2 3 3 3 3 2 2 3 2 1']),
    ('OLD MACDONALD HAD A MEOW', 'Cat Piano', 'cat', ['6 6 6 4 5 5 4 - 8 8 7 7 6']),
    ('AMAZING GRACE', 'Cat Piano, very seriously', 'cat', ['4 6 8 6 8 7 6 5 4', '4 6 8 6 8 7 9']),
    ('SCARBOROUGH FAIR', 'Cathedral', 'cathedral', ['1 1 5 5 2 3 2 1', '5 7 8 7 5 6 4 5']),
    ('THE PUDDLE JIG', 'Frog Choir, an OpenDatoDuo original', 'ocarina', ['1 3 4 3 5 4 2 1 - 1 3 4 3 5 7 5']),
    ('MOSS LANTERN', 'Woodland Flute, an OpenDatoDuo original', 'ocarina', ['5 6 7 5 3 4 3 1 - 5 6 7 8 9 7 5']),
    ('FIREFLY SWITCHBACK', 'Ocarina, a forest dance', 'ocarina', ['5 3 5 6 7 6 5 - 5 3 2 1', '5 3 5 6 7 5 9 - 8 6 7 5~', '9 9 8 7 8 6 - 7 7 6 5 6 4', '3 4 5 6 5 3 - 2 3 1~']),
    ('PILLOW MOON', 'Ocarina, a lullaby', 'ocarina', ['2 3 5 6↓ 5 - 3 5 4 1~', '2 3 5 7↘ 6 - 5 6 3 5~', '8↓ 7 6 5 3 - 6↓ 5 3 2~', '1 3 4 6↓ 5 - 3 2 2 1~']),
    ('THUNDER KETTLE', 'Ocarina, a storm song', 'ocarina', ['1 1 3 1 5 3 - 8 7 6 5', '1 1 3 1 5 3 - 2 3 1~', '5 5 9 5 8 7 - 6 7 8 6↓ 5', '5 5 9 5 8 7 - 9↑ 10 9~', '1 1 3 1 5 3 - 2 3 1~']),
    ('GOOD MORNING, RADISH', 'Ocarina, a sunrise call', 'ocarina', ['1 3 5 6↗ 7~ - 9 8 7 5 6~', '1 3 5 8↑ 9~ - 10 9 7 6 5~']),
    ('SLEEPY BROTHER JOHN', 'Ocarina, Flute, Harp or Frogs', 'ocarina', ['5 6 7 5 - 5 6 7 5 - 7 8 9 - 7 8 9', '9 10 9 8 7 5 - 9 10 9 8 7 5', '5 3 5 - 5 3 5']),
    ('AU CLAIR DE LA LUNE', 'Ocarina', 'ocarina', ['7 7 7 8 9 8 - 7 9 8 8 7', '8 8 8 8 5 5 - 8 7 6 5↓', '7 7 7 8 9 8 - 7 9 8 8 7']),
    ('PATAPAN', 'Ocarina, like a tiny drum', 'ocarina', ['5 5 9 9 8 9 7 - 6 7 8 6 9 7 6', '6 7 6 5♭ 5 6 7 - 5 6 7 8 9', '8 9 8 7 6 - 6 7 6 5♭ 5 6 7', '6 7 8 7 6 9 6 5']),
]
KEY_INK = ['#ef473c', '#efd021', '#70be3b', '#428aff', '#e872da']


def ring_spot(i, cx, cy, r):
    # Step 1 is just right of the top, then clockwise, as wired in buttons.h.
    angle = math.radians(i * 45 + 22.5)
    return cx + r * math.sin(angle), cy - r * math.cos(angle)


def duo_front(arrows, lit):
    """A DUO seen from the player's side, 60 by 44 pixels. Gray means ignore it."""
    px = [['.'] * 60 for _ in range(44)]

    def put(x, y, c):
        px[round(y)][round(x)] = c

    def disc(cx, cy, r, c, edge='k'):
        for y in range(44):
            for x in range(60):
                d = math.hypot(x - cx, y - cy)
                if d <= r + .3:
                    put(x, y, c)
                elif d <= r + 1.2:
                    put(x, y, edge)

    for y in range(44):
        left = 11 - round(y * 8 / 43)
        for x in range(left - 3, 63 - left):
            wood = x < left or x > 59 - left
            put(x, y, ('N' if x in (left - 3, 62 - left) or y == 43 else 'n') if wood else 'a' if y == 43 else 'w')
    for x, cap in ((22, 5), (29, 2), (36, 5)):
        for y in range(1, 9):
            put(x, y, 's')
        for dx in (-1, 0, 1):
            put(x + dx, cap, 'k')
            put(x + dx, cap + 1, 'k')
    for x in (15, 44):
        disc(x, 13, 1.5, 'a', 'a')
        disc(x, 21, 1, 's', 's')
    disc(29.5, 20.5, 2.6, 'a', 's')
    for y, n in ((19, 1), (20, 2), (21, 2), (22, 1)):
        for x in range(n):
            put(29 + x, y, 'k')
    for i, (_, _, ink, _) in enumerate(VOICES):
        x, y = ring_spot(i, 29.5, 20.5, 9.6)
        disc(round(x), round(y), 1.4, ink if lit else 'a', ink if lit else 'a')
    for side in (0, 1):
        for i in range(8):
            for y in range(29 - i // 2 - 1, 29 + i // 2 + 2):
                x = 8 + i
                put(59 - x if side else x, y, 'r' if arrows else 'a')
    x = 7
    for i in range(10):
        for dx in range(3):
            for y in range(36, 42):
                put(x + dx, y, 'k' if dx == 1 and y > 36 else 'a')
        x += 7 if i in (1, 4, 6) else 4
    return [''.join(row) for row in px]


def select():
    a = Scene(1000, 1130, 'How to choose a voice. 1: hold the two red arrow buttons together for 2 seconds. '
              '2: let go, and the ring of eight buttons lights up. 3: tap a ring button within 10 seconds. '
              'Clockwise from just right of the top: ' + ', '.join(n + ' ' + v.title() for n, v, _, _ in VOICES) + '.')
    a.stars(50, 1060, 19)
    a.title('INSTRUMENT SELECT', 24, 7, 'yyyyooo')
    steps = [('r', 'HOLD BOTH', 'the two red arrows', 'for 2 seconds'),
             ('t', 'LET GO', 'when the ring', 'lights up'),
             ('g', 'TAP ONE', 'any ring button,', 'within 10 seconds')]
    for i, (ink, verb, one, two) in enumerate(steps):
        x, y = 20 + i * 325, 100
        a.panel(x, y, 310, 424, INK[ink])
        a.title(str(i + 1), y + 16, 6, ink, x + 16, shadow=False)
        a.title(verb, y + 20, 4, ink, x + 64, shadow=False)
        a.grid(duo_front(i == 0, i > 0), x + 5, y + 74, 5)
        if i == 0:
            a.sprite('hand', x + 5 + 5 * 8, y + 74 + 5 * 34, 5, 'f')
            a.sprite('hand', x + 5 + 5 * 42, y + 74 + 5 * 34, 5, 'f')
        if i == 2:
            px, py = ring_spot(4, 29.5, 20.5, 9.6)
            a.sprite('hand', x + 5 + 5 * (px - 4), y + 74 + 5 * (py + 2), 5, 'f')
        a.text(one, x + 155, y + 366, 23)
        a.text(two, x + 155, y + 398, 23, INK[ink], weight=800)
    a.title('WHICH COLOR IS WHICH?', 556, 5, 'yyyyooo')
    a.panel(20, 616, 960, 424, INK['b'])
    cx, cy, r = 500, 828, 128
    dot = ['..####..', '.######.', '########', '########', '########', '########', '.######.', '..####..']
    for i, (n, name, ink, sprite) in enumerate(VOICES):
        x, y = ring_spot(i, cx, cy, r)
        right = i < 4
        row = i if right else 7 - i
        ly = 670 + row * 105
        # A dotted line ties each button to its name.
        ex = 684 if right else 316
        for k in range(1, 9):
            t = k / 9
            px, py = x + (ex - x) * t, y + (ly - y) * t
            if math.hypot(px - x, py - y) > 44:
                a.out.append(f'<rect x="{px-3:.0f}" y="{py-3:.0f}" width="6" height="6" fill="{INK[ink]}"/>')
        a.grid([q.replace('#', ink) for q in dot], x - 36, y - 36, 9)
        a.text(n, x, y + 14, 42, '#14102e', weight=800)
        rows = SPRITES[sprite].strip('\n').split('\n')
        w = max(map(len, rows)) * 4
        a.sprite(sprite, (738 if right else 262) - w / 2, ly - len(rows) * 2, 4)
        words = name.split(' ')
        for j, word in enumerate(words):
            a.text(word, 792 if right else 208, ly + 8 + (j - (len(words) - 1) / 2) * 25, 22, INK[ink],
                   'start' if right else 'end', weight=800)
    a.grid([q.replace('#', 'a') for q in dot], cx - 40, cy - 40, 10)
    a.grid(['k...', 'kkk.', 'kkkk', 'kkk.', 'k...'], cx - 14, cy - 20, 8)
    a.text('Changed your mind? Wait 10 seconds. Your loop keeps playing.', 500, 1090, 21, '#a4d8ff')
    a.save('select.svg')


def songbook():
    height = 150 + sum(52 + 50 * len(lines) for _, _, _, lines in SONGS)
    a = Scene(1000, height, 'Color songbook. The same key numbers are written as text on this page.')
    a.title('SONGBOOK', 26, 7, 'rygbpoyt')
    a.text('Keys 1 to 10, lowest to highest. Arrows are Detune slides. A ~ is Wave vibrato.', 500, 108, 17, '#a4d8ff')
    y = 150
    for name, voice, _, lines in SONGS:
        a.text(name, 40, y, 19, '#ffd93b', 'start')
        a.text(voice, 960, y, 15, '#a4d8ff', 'end')
        y += 14
        for line in lines:
            x = 40
            for token in line.split():
                if token == '-':
                    x += 24
                    continue
                digits = token.rstrip('↑↗↓↘~♭♯')
                k = int(digits) - 1
                a.out.append(f'<rect x="{x}" y="{y}" width="38" height="38" fill="{KEY_INK[k % 5]}" stroke="#fffbe8" '
                             f'stroke-width="{3 if k > 4 else 0}"/>')
                mark = token[len(digits):]
                a.text(digits, x + (13 if mark else 19), y + 26, 19, '#14102e', weight=800)
                if mark:
                    a.text(mark, x + 28, y + 26, 17, '#14102e', weight=800)
                x += 46
            assert x < 980, name
            y += 50
        y += 38
    a.save('songbook.svg')


if __name__ == '__main__':
    for sprite, art in SPRITES.items():
        assert set(art) <= set(INK) | set('.\n'), sprite
    hero()
    inventory()
    warning()
    quest()
    select()
    banner('play.svg', 'HOW TO PLAY', 'pick a color. press a key. be a frog.', ('frog', 'cat'), 'gggtttt', 'How to play')
    banner('install.svg', 'INSTALL', 'slow is smooth. smooth is not bricked.', ('chest', 'plug'), 'yyyoooo', 'Install')
    banner('rescue.svg', 'CONTINUE?', 'an update stopped halfway. breathe first.', ('heart', 'potion'), 'ppprrrr', 'Continue? Help for an interrupted update')
    banner('forge.svg', 'THE FORGE', 'build it yourself from source.', ('mushroom', 'gem'), 'vvvPPPP', 'The forge: build from source')
    songbook()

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
BAND = ['PIP', 'TOOT', 'GLIMMER', 'BLEEP', 'BURPLE', 'FWEE', 'DONGLE', 'MEWZAK']
KINDS = ['pocket synth', 'ocarina snail', 'harp moth', 'arcade crab', 'balloon frog', 'flute heron', 'bell jelly', 'piano-tooth cat']

SPRITES = {
# The band, one creature for each voice.
'duo': '''
.kkkkkkkkkkkkkkkkkk.
kwwwwwwwwwwwwwwwwwwk
kwwwwwwkoobbkwwrrwwk
kwyywwkoossbbkwrrwwk
kwyywkppksskPPkwwwwk
kwwwwkppksskPPkwwwwk
kwwwwkyyssssrrkwggwk
kwbbwwkyyggrkwwwggwk
kwbbwwwkkkkkwwwwwwwk
kwwwwwwwwwwwwwwwwwwk
kwrkykgkbkpkrkykgkbk
kwrkykgkbkpkrkykgkbk
kwwwwwwwwwwwwwwwwwwk
.kkkkkkkkkkkkkkkkkk.
....aa........aa....
...aaa........aaa...''',
'ocarina': '''
.kkk.kkkkkk.........
kyyokoooooOkk..w..w.
.kkowooooooOok.k..k.
.kowookkooooOk.b..b.
.kooookkookkOk.b..b.
kooooooookkkkkkbbbbk
kookkooooookkbbbbbbk
kookkoookkoOkbkbbkbk
kOoooookkkkOkbkbbkbk
.kOookkookOkbpbbbbpk
..kOokkoooOkbbbkkbbk
.kkkOOOOOkkbbbbbbbk.
kbbbbbbbbbbbbbbbbbk.
kBBBBBBBBBBBBBBBBk..
.kkkkkkkkkkkkkkkk...''',
'harp': '''
.......v....v.......
kkkk....v..v....kkkk
kvvvkkk.kkkk.kkkvvvk
kvPPPvvkPPPPkvvPPPvk
kvPwkwPvPwwPvPwkwPvk
kvPwkwkPPkkPPkwkwPvk
kvPwkwkwPPPPwkwkwPvk
.kvPkwkwPppPwkwkPvk.
..kvPwkwPPPPwkwPvk..
...kvPPPPPPPPPPvk...
..kvPkwkPPPPkwkPvk..
..kvPPvPPPPPPvPPvk..
...kkkkkkPPkkkkkk...
.........kk.........''',
'arcade': '''
....kkkkkkkkkkkk....
rr.krrrrrrrrrrrrk.rr
r..krwwyywwyywwrk..r
rrrkkkkkkkkkkkkkkrrr
.rrksssssssssssskrr.
..rkssggssssggsskr..
...kssggssssggssk...
..rksssssssssssskr..
.rrksgssssssssgskrr.
.r.kssggggggggssk.r.
...kkkkkkkkkkkkkk...
..krryrrbrrbrryrrk..
..kRRRRRRRRRRRRRRk..
..kkkkkkkkkkkkkkkk..
..r.r.r......r.r.r..
.r..r..r....r..r..r.''',
'frog': '''
..kkkk......kkkk..
.kgwwgk....kgwwgk.
.kgwkgkkkkkkgkwgk.
.kggggggggggggggk.
kggggggggggggggggk
kgpgkkkkkkkkkkgpgk
.kgggvvvvvvvvgggk.
..kgvvwvvvvwvvgk..
.kkvvvvvvvvvvvvkk.
kGkvvvvvvvvvvvvkGk
kGgkvvPPPPPPvvkgGk
kGGgkkPPPPPPkkgGGk
.kkkkkkkkkkkkkkkk.''',
'flute': '''
.....kkkk...........
....kttttkk.........
....ktwktttkkkkkkkkk
....ktkktttyykyykyyk
....kttttttyyyyyyyyk
.....kttTkkkkkkkkkkk
.....ktTk.......p...
..kk.ktTk.......pp..
.kttkkttTkk.....p...
kttttttttTTk..ppp...
.kTttTTttTTk..pp....
..kTTTtTTTk.........
...kkkkkkk..........
.....o.o............
.....o.o............
....oo.oo...........''',
'bell': '''
.......kk.......
......kyyk......
....kkyyyykk....
...kwyyyyyywk...
..kwyyyyyyyywk..
..kyyyyyyyyyyk..
..kykkyyyykkyk..
.kyykkyyyykkyyk.
.kypyyykkyyypyk.
.kyyyyyyyyyyyyk.
kyyyyyyyyyyyyyyk
kooooooooooooook
kkkkkkkkkkkkkkkk
.y..o..kk..o..y.
.o..y..OO..y..o.
..y..o.OO.o..y..
..o..y....y..o..''',
'cat': '''
.oo..........oo.
.opo........opo.
.oppoooOOoooppo.
oooooooOOooooooo
ooggkooooookggoo
ooggkooooookggoo
oooooowppwoooooo
wwoowwwwwwwwooww
okkkkkkkkkkkkkko
okwkwwkwwkwwkwko
okwkwwkwwkwwkwko
.okwwwwwwwwwwko.
..okkkkkkkkkko..
...oooooooooo...''',
# Things that grow and live around them.
'seed': '''
...gg..
..gg...
.kkgkk.
kyyyyyk
kykykyk
kyyyyyk
.kkkkk.''',
'glowbug': '''
.a.a.
..k..
.kyk.
kyyyk
ywwwy
kyyyk
.kkk.''',
'knob': '''
..kkkk..
.kppppk.
kppwkppk
kppkpppk
.kppppk.
..kkkk..
...Gg...
.g.G....
..gGgg..
...G....''',
'slidertree': '''
...kkkk...
..kggggk..
.kgGkkGgk.
.kgGksGgk.
kgGGksGGgk
kgGaaaaGgk
kgGwwwwGgk
kgGGksGGgk
.kgGksGgk.
..kgkkgk..
...kNNk...
....NN....
....NN....''',
'cloud': '''
.....kkkkk......
...kkaaaaakkk...
..kaaaaaaaaaak..
.kaakkaaaakkaak.
kaaakwkaakwkaaak
kaaaaaaaaaaaaaak
kaaaaakkkkaaaaak
.kkaakaaaakaakk.
...kkkkkkkkkk...
.....yy....yy...
....yyy...yy....
...yyyyy.yyyy...
.....yy....yy...
....yy....yy....
....y.....y.....''',
'manual': '''
kkkkkkkkkkkk
krrrrrrrrrrk
krwwwwwwwwrk
krwwwkkwwwrk
krwwwkkwwwrk
krwwwkkwwwrk
krwwwwwwwwrk
krwwwkkwwwrk
krwwwwwwwwrk
krrrrrrrrrrk
kRRRRRRRRRRk
kkkkkkkkkkkk''',
'chip': '''
..a.a.a.a.a..
.kkkkkkkkkkk.
akgggggggggka
.kgkkgggkkgk.
akgkwgggkwgka
.kgggggggggk.
akggkgggkggka
.kgggkkkgggk.
.kkkkkkkkkkk.
..a.a.a.a.a..
...k.....k...
..kk.....kk..''',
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
...kkkkkkkkk.''',
'note': '''
...yy
...y.y
...y..
.yyy..
yyyy..
.yy...''',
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

    def stars(self, count, height, seed=7, clear=(0, 0, 0, 0)):
        # A tiny generator keeps the sky identical on every machine.
        for i in range(count):
            seed = (seed * 1103515245 + 12345) % 2**31
            x = 14 + seed // 7 % (self.w - 28)
            seed = (seed * 1103515245 + 12345) % 2**31
            y = 14 + seed // 11 % height
            if clear[0] < x < clear[2] and clear[1] < y < clear[3]:
                continue
            self.text('.+*·'[i % 4], x, y, 11 + i % 3 * 3, ['#fffbe8', '#a4d8ff', '#ff8cc6', '#ffd93b'][i % 4],
                      cls='t' if i % 3 == 0 else '')

    def stage(self, y, s=10):
        """The ground is a keyboard in the DUO's five key colors."""
        width = -(-self.w // s)
        colors = 'rygbp'
        cap = ''.join('k' if i % 5 == 4 else colors[i // 5 % 5] for i in range(width))
        key = ''.join('k' if i % 5 == 4 else 'w' for i in range(width))
        rows = [cap, cap]
        while y + len(rows) * s < self.h:
            rows.append(key)
        self.out.append(f'<clipPath id="c"><rect width="{self.w}" height="{self.h}" rx="14"/></clipPath><g clip-path="url(#c)">')
        self.grid(rows, 0, y, s)
        self.out.append('</g>')

    def cable(self, points, color, width=9):
        """A patch cable that hangs between points."""
        d = f'M{points[0][0]} {points[0][1]}'
        for (x0, y0), (x1, y1) in zip(points, points[1:]):
            d += f' C{x0+(x1-x0)*.35:g} {y0+70:g} {x0+(x1-x0)*.65:g} {y1+70:g} {x1} {y1}'
        for ink, w in (('k', width + 6), (color, width)):
            self.out.append(f'<path d="{d}" fill="none" stroke="{INK[ink]}" stroke-width="{w}" stroke-linecap="square"/>')

    def moon(self, cx, cy, r, s):
        """A moon that is also a volume knob."""
        n = 2 * r + 1
        px = [['l' if math.hypot(x - r, y - r) <= r + .3 else '.' for x in range(n)] for y in range(n)]
        for y in range(n):
            for x in range(n):
                if px[y][x] == 'l' and math.hypot(x - r + 2, y - r + 2) > r + .6:
                    px[y][x] = 'b'
        for k in range(2, r):
            px[r - k][r + k // 2] = 'k'
        self.grid([''.join(q) for q in px], cx - n * s / 2, cy - n * s / 2, s)
        for i in range(-4, 5):
            angle = math.radians(i * 34)
            tx, ty = cx + (n * s / 2 + 14) * math.sin(angle), cy - (n * s / 2 + 14) * math.cos(angle)
            self.out.append(f'<rect x="{tx-3:.0f}" y="{ty-3:.0f}" width="6" height="6" fill="{INK["y" if i < 2 else "s"]}"/>')

    def save(self, name):
        (HERE / name).write_text('\n'.join(self.out + ['</svg>']) + '\n')
        print(name, (HERE / name).stat().st_size // 1024, 'KB')


def size(name):
    rows = SPRITES[name].strip('\n').split('\n')
    return max(map(len, rows)), len(rows)


def band(a, floor, s, x0=62, step=125, bob=True):
    """All eight creatures in a row, feet on the floor."""
    for i, (_, _, _, sprite) in enumerate(VOICES):
        w, h = size(sprite)
        a.sprite(sprite, x0 + i * step - w * s / 2, floor - h * s, s, ('f', 'g')[i % 2] if bob else '')


def hero():
    a = Scene(1000, 560, 'OpenDatoDuo. Eight voices, one tiny synth. A band of eight pixel creatures stands on a giant colorful keyboard under a moon shaped like a volume knob.')
    a.stars(70, 340, clear=(60, 40, 940, 250))
    a.moon(890, 262, 9, 6)
    a.title('OPENDATODUO', 46, 13, 'ttbbPPp')
    a.text('EIGHT VOICES. ONE TINY SYNTH.', 440, 196, 31, '#ffd93b', weight=800)
    a.text('ribbit. toot. bong. meow.', 440, 236, 26, '#a4d8ff', cls='t')
    a.sprite('note', 210, 268, 6, 'g')
    a.sprite('note', 560, 262, 6, 'f')
    a.sprite('glowbug', 330, 276, 6, 'f')
    a.sprite('glowbug', 706, 268, 6, 'g')
    a.stage(456)
    band(a, 452, 5.6)
    a.save('hero.svg')


def inventory():
    a = Scene(1000, 640, 'Meet the band: ' + ', '.join(f'{n} {v.title()} is {b.title()} the {k}' for (n, v, _, _), b, k in zip(VOICES, BAND, KINDS)) + '.')
    a.title('MEET THE BAND', 24, 7, 'ygtbPpo')
    for i, (n, name, ink, sprite) in enumerate(VOICES):
        x, y = 26 + i % 4 * 240, 104 + i // 4 * 264
        a.panel(x, y, 228, 244, INK[ink])
        w, h = size(sprite)
        s = 7
        a.sprite(sprite, x + 124 - w * s / 2, y + 88 - h * s / 2, s)
        a.title(n, y + 14, 4, ink, x + 12, shadow=False)
        a.text(BAND[i], x + 114, y + 178, 28, '#fffbe8', weight=800)
        a.text(KINDS[i], x + 114, y + 203, 20, '#a4d8ff')
        a.text(name, x + 114, y + 230, 23, INK[ink], weight=800)
    a.save('voices.svg')


def warning():
    a = Scene(1000, 400, 'Hold your frogs! Read this first: unofficial, barely tested, may break your DUO, may void your warranty.',
              ('#1a0612', '#4a0d23'))
    a.panel(22, 22, 956, 356, INK['r'], '#17050f')
    a.sprite('cloud', 50, 60, 9, 'f')
    a.sprite('frog', 800, 74, 8)
    a.title('HOLD YOUR', 48, 8, 'yyyoooo')
    a.title('FROGS!', 116, 8, 'yyyoooo')
    a.text('Unofficial. Barely tested. Unsupported.', 500, 226, 29, weight=800)
    a.text('It could damage your DUO for good.', 500, 264, 28, '#ff8cc6')
    a.text('It may void your warranty.', 500, 298, 28, '#ff8cc6')
    a.text('Brains 2.1 only. Serial 5000 or higher.', 500, 332, 25, '#4fe3d0')
    a.text('Never downgrade from 2.4.0.', 500, 362, 25, '#4fe3d0')
    a.save('warning.svg')


def trail():
    steps = [('manual', 'READ', 'the warning', 'r'), ('duo', 'CHECK', 'your DUO', 'o'), ('plug', 'CONNECT', 'one cable', 'y'),
             ('chip', 'INSTALL', 'hands off!', 'g'), ('frog', 'PLAY', 'like a frog', 'p')]
    a = Scene(1000, 700, 'The cable trail. 1: read the warning. 2: check your DUO. 3: connect one USB cable. 4: install, hands off. 5: play.')
    a.stars(50, 640, 31)
    a.title('THE CABLE TRAIL', 26, 7, 'ygtbPpo')
    spots = [(180, 208), (500, 208), (820, 208), (330, 510), (670, 510)]
    a.cable([(180, 208), (500, 208), (820, 208)], 'P')
    a.cable([(330, 510), (670, 510)], 'P')
    a.out.append(f'<path d="M820 208 C1010 330 1000 400 820 396 L200 396 C60 400 90 530 330 510" fill="none" stroke="{INK["k"]}" stroke-width="15"/>'
                 f'<path d="M820 208 C1010 330 1000 400 820 396 L200 396 C60 400 90 530 330 510" fill="none" stroke="{INK["P"]}" stroke-width="9"/>')
    for i, ((sprite, verb, rest, ink), (x, y)) in enumerate(zip(steps, spots)):
        w, h = size(sprite)
        a.panel(x - 80, y - 74, 160, 148, INK[ink])
        s = 9 if w < 14 else 7
        a.sprite(sprite, x - w * s / 2, y - h * s / 2, s, 'f' if i == 4 else '')
        a.text(f'{i+1} {verb}', x, y + 112, 32, INK[ink], weight=800)
        a.text(rest, x, y + 143, 26)
    a.save('trail.svg')


def banner(name, words, line, sprites, colors, label):
    a = Scene(1000, 230, label)
    a.stars(28, 190, len(words) * 13)
    a.title(words, 46, 10, colors)
    a.text(line, 500, 176, 28, '#a4d8ff')
    for sprite, x in zip(sprites, (76, 924)):
        w, h = size(sprite)
        a.sprite(sprite, x - w * 3, 88 - h * 3, 6, 'f')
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
    a.title('INSTRUMENT SELECT', 24, 7, 'ygtbPpo')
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


def guide_steps():
    """Four DUOs for a duet, then four for lock: rows of ink, 60 wide and 50 tall."""
    def put(px, rows, x, y):
        for j, row in enumerate(rows):
            for i, c in enumerate(row):
                if c != '.' and 0 <= y + j < 50:
                    px[y + j][x + i] = c

    def step(arrows=False, ring=None, play=None, keys=False, lit=None, hands=(), notes=()):
        px = [list(r) for r in duo_front(arrows, False)] + [['.'] * 60 for _ in range(6)]
        for i, c in enumerate(ring or ''):
            cx, cy = map(round, ring_spot(i, 29.5, 20.5, 9.6))
            for y in range(44):
                for x in range(60):
                    if math.hypot(x - cx, y - cy) <= 2.3:
                        px[y][x] = c
        for y in range(44):
            for x in range(60):
                if play and px[y][x] == 'a' and math.hypot(x - 29.5, y - 20.5) <= 2.9:
                    px[y][x] = play
        x = 7
        for i in range(10):
            for y in range(36, 42):
                for dx in (0, 2):
                    if keys or i == lit:
                        px[y][x + dx] = 'rygbp'[i % 5]
            x += 7 if i in (1, 4, 6) else 4
        for name, places in (('note', notes), ('hand', hands)):
            for x, y in places:
                # Yellow hands and purple notes stand out against the white DUO.
                art = SPRITES[name].replace('w', 'y') if name == 'hand' else SPRITES[name].replace('y', 'P')
                put(px, art.strip('\n').split('\n'), x, y)
        return [''.join(r) for r in px]

    blue = tuple(map(round, ring_spot(1, 29.5, 20.5, 9.6)))
    every = ''.join(v[2] for v in VOICES)
    return [step(ring='g' * 8, play='g', hands=[(26, 22)]),
            step(arrows=True, ring='g' * 8, play='g', hands=[(7, 31), (42, 31)]),
            step(ring=every, play='g', hands=[(blue[0] - 4, blue[1] + 2)]),
            step(ring='g' * 8, play='b', keys=True, hands=[(26, 35)], notes=[(12, 25), (43, 23)])], [
            step(arrows=True, ring='b' * 8, play='b', hands=[(7, 31), (42, 31)]),
            step(ring=every, play='b', hands=[(blue[0] - 4, blue[1] + 2)]),
            step(ring='b' * 8, play='b', lit=4, hands=[(22, 38)], notes=[(12, 25)]),
            step(ring='b' * 8, play='b', lit=4, notes=[(10, 25), (22, 27), (34, 25), (44, 21)])]


DUET = [('g', 'PLAY A LOOP', 'press the middle button'), ('r', 'HOLD BOTH', 'red arrows, 2 seconds. let go.'),
        ('b', 'HOLD A COLOR', 'for 1 second'), ('t', 'SOLO!', 'the loop keeps its voice')]


LOCK = [('r', 'HOLD BOTH', 'red arrows, 2 seconds. let go.'), ('b', 'TAP BLUE', 'in a duet, hold it for 1 second'),
        ('g', 'TAP A KEY', 'it rings on. tap again to stop'), ('t', 'BEND IT!', 'slide Detune with a free hand')]


def duet():
    guide('duet.svg', 'DUET MODE', DUET, guide_steps()[0], 'BACK TO ONE VOICE: open the colors again and tap any one.',
          'Duet mode in four steps. 1: play a loop. 2: hold both red arrow buttons for 2 seconds, then let go. '
          '3: hold a color for 1 second. 4: solo. The loop keeps its voice. To stop, open the colors again and tap any one.')
    guide('lock.svg', 'LOCK MODE', LOCK, guide_steps()[1], 'START WITH the ocarina, loop stopped. Or start in a duet.',
          'Lock mode in four steps, starting with the ocarina on your keys and the loop stopped, or in a duet. '
          '1: hold both red arrow buttons for 2 seconds, then let go. 2: tap blue, or in a duet hold it for 1 second. '
          '3: tap a key. It rings until you tap it again. 4: slide Detune with a free hand to bend it.')


def guide(file, heading, words, pictures, footer, label):
    a = Scene(1000, 1130, label)
    a.stars(30, 80, 19)
    a.title(heading, 24, 7, 'ygtbPpo')
    for i, ((ink, verb, line), rows) in enumerate(zip(words, pictures)):
        x, y = 20 + i % 2 * 490, 100 + i // 2 * 485
        a.panel(x, y, 470, 465, INK[ink])
        a.title(str(i + 1), y + 16, 7, ink, x + 18, shadow=False)
        a.title(verb, y + 22, 5, ink, x + 76, shadow=False)
        a.grid(rows, x + 25, y + 74, 7)
        a.text(line, x + 235, y + 447, 23, weight=800)
    a.text(footer, 500, 1098, 23, '#a4d8ff', weight=800)
    a.save(file)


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
    trail()
    select()
    duet()
    banner('play.svg', 'HOW TO PLAY', 'pick a color. press a key. be a frog.', ('frog', 'cat'), 'ggttbbP', 'How to play. Pick a color, press a key, be a frog.')
    banner('install.svg', 'INSTALL', 'go slow. keep the cable in. breathe.', ('chip', 'plug'), 'yyyoooo', 'Install. Go slow, keep the cable in, breathe.')
    banner('rescue.svg', 'STUCK?', 'an update stopped halfway. breathe first.', ('cloud', 'seed'), 'pppPPPP', 'Stuck? An update stopped halfway. Breathe first.')
    banner('workshop.svg', 'WORKSHOP', 'build it yourself from source.', ('arcade', 'knob'), 'vvvPPPP', 'The workshop. Build it yourself from source.')
    songbook()

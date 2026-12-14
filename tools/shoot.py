#!/usr/bin/env python3
"""shoot.py — stdlib-only PNG screenshots for Karst of Nine Bells.
Draws the game's three scenes (hero encounter, nine-region pass, storm return)
as scenic ASCII screens: big mountain, climber, village lights, storm.
No PIL: a 5x7 bitmap font + zlib/struct PNG encoder. 1280x720, <256 KiB.
"""
import math, os, struct, zlib

W, H = 1280, 720
FONT = {
 'A':'.###./#...#/#...#/#####/#...#/#...#/#...#','B':'####./#...#/#...#/####./#...#/#...#/####.',
 'C':'.####/#..../#..../#..../#..../#..../.####','D':'####./#...#/#...#/#...#/#...#/#...#/####.',
 'E':'#####/#..../#..../####./#..../#..../#####','F':'#####/#..../#..../####./#..../#..../#....',
 'G':'.####/#..../#..../#.###/#...#/#...#/.###.','H':'#...#/#...#/#...#/#####/#...#/#...#/#...#',
 'I':'#####/..#../..#../..#../..#../..#../#####','J':'..###/...#./...#./...#./...#./#..#./.##..',
 'K':'#...#/#..#./#.#../##.../#.#../#..#./#...#','L':'#..../#..../#..../#..../#..../#..../#####',
 'M':'#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#','N':'#...#/##..#/#.#.#/#..##/#...#/#...#/#...#',
 'O':'.###./#...#/#...#/#...#/#...#/#...#/.###.','P':'####./#...#/#...#/####./#..../#..../#....',
 'Q':'.###./#...#/#...#/#...#/#.#.#/#..#./.##.#','R':'####./#...#/#...#/####./#.#../#..#./#...#',
 'S':'.####/#..../#..../.###./....#/....#/####.','T':'#####/..#../..#../..#../..#../..#../..#..',
 'U':'#...#/#...#/#...#/#...#/#...#/#...#/.###.','V':'#...#/#...#/#...#/#...#/#...#/.#.#./..#..',
 'W':'#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#','X':'#...#/.#.#./..#../..#../..#../.#.#./#...#',
 'Y':'#...#/#...#/.#.#./..#../..#../..#../..#..','Z':'#####/....#/...#./..#../.#.../#..../#####',
 '0':'.###./#..##/#.#.#/##..#/#...#/#...#/.###.','1':'..#../.##../..#../..#../..#../..#../#####',
 '2':'.###./#...#/....#/...#./..#../.#.../#####','3':'#####/...#./..#../...#./....#/#...#/.###.',
 '4':'...#./..##./.#.#./#..#./#####/...#./...#.','5':'#####/#..../####./....#/....#/#...#/.###.',
 '6':'.###./#..../#..../####./#...#/#...#/.###.','7':'#####/....#/...#./..#../..#../..#../..#..',
 '8':'.###./#...#/#...#/.###./#...#/#...#/.###.','9':'.###./#...#/#...#/.####/....#/....#/.###.',
 ' ':'...../...../...../...../...../...../.....','.':'...../...../...../...../...../.##../.##..',
 ',':'...../...../...../...../.##../.##../.#...',':':'...../.##../.##../...../.##../.##../.....',
 ';':'...../.##../.##../...../.##../.##../.#...','!':'..#../..#../..#../..#../..#../...../..#..',
 '?':'.###./#...#/....#/...#./..#../...../..#..',"'":'..#../..#../.#.../...../...../...../.....',
 '-':'...../...../...../#####/...../...../.....','+':'...../..#../..#../#####/..#../..#../.....',
 '/':'....#/....#/...#./..#../.#.../#..../#....','\\':'#..../#..../.#.../..#../...#./....#/....#',
 '(':'...#./..#../.#.../.#.../.#.../..#../...#.',' )':'...../...../...../...../...../...../.....',
 ')':'.#.../..#../...#./...#./...#./..#../.#...','=':'...../...../#####/...../#####/...../.....',
 '%':'##..#/##.#./...#./..#../.#.../.#.##/#..##','<':'...#./..#../.#.../#..../.#.../..#../...#.',
 '>':'.#.../..#../...#./....#/..#../.#.../.....','@':'.###./#...#/#.###/#.#.#/#.###/#..../.###.',
 '#':'.#.#./.#.#./#####/.#.#./#####/.#.#./.#.#.','*':'...../.#.#./.###./#####/.###./.#.#./.....',
 '^':'..#../.#.#./#...#/...../...../...../.....','~':'...../...../.##.#/#.##./...../...../.....',
 '_':'...../...../...../...../...../...../#####','|':'..#../..#../..#../..#../..#../..#../..#..',
 '[':'.###./.#.../.#.../.#.../.#.../.#.../.###.',']':'.###./...#./...#./...#./...#./...#./.###.',
 '&':'.##../#..#./#.#../.#.../#.#.#/#..#./.##.#','$':'..#../.####/#.#../.###./..#.#/####./..#..',
 '"':'.#.#./.#.#./.#.#./...../...../...../.....','·':'...../...../...../..#../...../...../.....',
 'w':'...../...../#...#/#.#.#/#.#.#/##.##/.#.#.','v':'...../...../#...#/#...#/#...#/.#.#./..#..',
 'i':'..#../...../.##../..#../..#../..#../.###.',' ':'...../...../...../...../...../...../.....',
}

class Canvas:
    def __init__(self):
        self.px = bytearray(W * H * 3)
    def set(self, x, y, c):
        if 0 <= x < W and 0 <= y < H:
            i = (y * W + x) * 3; self.px[i:i+3] = bytes(c)
    def rect(self, x, y, w, h, c):
        for yy in range(max(0, y), min(H, y + h)):
            i = (yy * W + max(0, x)) * 3
            row = bytes(c) * max(0, min(W, x + w) - max(0, x))
            self.px[i:i+len(row)] = row
    def frame(self, x, y, w, h, c, t=3):
        self.rect(x, y, w, t, c); self.rect(x, y + h - t, w, t, c)
        self.rect(x, y, t, h, c); self.rect(x + w - t, y, t, h, c)
    def disc(self, cx, cy, r, c):
        for yy in range(cy - r, cy + r + 1):
            dx = int(math.sqrt(max(0, r * r - (yy - cy) ** 2)))
            self.rect(cx - dx, yy, dx * 2 + 1, 1, c)
    def line(self, x0, y0, x1, y1, c, t=3):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(n + 1):
            self.disc(int(x0 + (x1 - x0) * i / n), int(y0 + (y1 - y0) * i / n), t, c)
    def text(self, s, x, y, scale, c):
        cx = x
        for ch in str(s):
            ch = ch if ch in FONT else ch.upper()
            glyph = FONT.get(ch, FONT['?']).split('/')
            for gy, row in enumerate(glyph):
                for gx, bit in enumerate(row):
                    if bit == '#':
                        self.rect(cx + gx * scale, y + gy * scale, scale, scale, c)
            cx += 6 * scale
        return cx
    def text_w(self, s, scale): return len(str(s)) * 6 * scale
    def wrap(self, s, x, y, max_chars, scale, c, lh=None):
        lh = lh or (7 * scale + 6)
        words, line = str(s).split(), ''
        for w in words:
            if len((line + ' ' + w).strip()) > max_chars:
                self.text(line.strip(), x, y, scale, c); y += lh; line = w
            else: line += ' ' + w
        if line.strip(): self.text(line.strip(), x, y, scale, c); y += lh
        return y
    def save(self, path):
        raw = b''.join(b'\x00' + bytes(self.px[y*W*3:(y+1)*W*3]) for y in range(H))
        def chunk(tag, data):
            return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
        png = (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', W, H, 8, 2, 0, 0, 0))
               + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))
        open(path, 'wb').write(png)
        return len(png)

INK=(232,242,255); GOLD=(255,215,106); PALE=(207,227,255); DIM=(143,180,221)
RED=(255,179,171); GREEN=(168,230,161); PINK=(242,167,195); DARK=(8,14,28)

def sky(cv, top, bottom, stars=90, seed=7):
    for band in range(36):
        c = tuple(int(top[i] + (bottom[i]-top[i]) * band / 35) for i in range(3))
        cv.rect(0, band * 20, W, 20, c)
    n = seed
    for _ in range(stars):
        n = (n * 1103515245 + 12345) & 0x7fffffff; x = n % W
        n = (n * 1103515245 + 12345) & 0x7fffffff; y = n % 300
        cv.rect(x, y, 3, 3, (255,255,255))

def header(cv, right):
    cv.text('KARST OF NINE BELLS', 24, 18, 4, (255,255,255))
    cv.text('ALTITUDE IS A WEAPON', 26, 56, 2, GOLD)
    cv.text(right, W - 24 - cv.text_w(right, 2), 26, 2, INK)

def panel(cv, x=824, y=92, w=432, h=460, edge=GOLD):
    cv.rect(x, y, w, h, DARK); cv.frame(x, y, w, h, edge, 3)
    return x + 18, y + 16

def logbox(cv, lines):
    cv.rect(16, 564, 1248, 140, DARK); cv.frame(16, 564, 1248, 140, (70,100,140), 2)
    y = 580
    for line in lines:
        y = cv.wrap(line, 32, y, 100, 2, INK, 22)
    cv.text('WASD MOVE - 1-5 PRICED CHOICE - M MAP - N MODES - ? HELP', 32, 678, 2, DIM)

# Scenic slope map: snow peak top-right, ridge diagonal, pine forest and a
# lit village bottom-left, river braid, crevasse slots. Tiles are ASCII glyphs.
TILE_BG = {' ':(13,24,48),'*':(64,89,122),'i':(43,88,120),'^':(44,44,62),'#':(20,24,36),'T':(23,48,31),
 '"':(36,58,38),'.':(46,70,48),',':(61,54,72),'v':(10,28,51),'~':(20,69,110),
 'H':(74,50,32),'O':(51,65,94),'B':(74,58,32),'+':(74,44,28),'=':(90,64,40),'D':(74,106,150)}
TILE_FG = {' ':(255,255,255),'*':(255,255,255),'i':(201,242,255),'^':(170,180,204),'#':(90,110,150),'T':(87,196,106),
 '"':(95,143,90),'.':(157,185,138),',':(203,189,151),'v':(111,211,231),'~':(143,227,255),
 'H':(255,184,77),'O':GOLD,'B':(255,226,138),'+':(255,154,77),'=':GOLD,'D':(255,255,255)}

def slope_tile(x, y, storm=False):
    ridge = 18 - x * 0.38                       # big mountain silhouette vs sky
    n = ((x * 37 + y * 91) % 13) / 13.0
    if y < ridge - 3: return ' '                # open sky, stars drawn as *
    if y < ridge: return '*' if n > 0.3 else 'i'          # snowcap
    if abs(y - ridge) <= 1: return '.'          # route along the ridge
    if x < 9 and y > 17: return 'H' if (x + y) % 3 == 0 else 'T'   # village
    if y > 19 and 12 < x < 30: return '~' if (x + y) % 4 else '.'  # river braid
    if y > ridge + 7: return 'T' if n > 0.35 else '"'              # pine forest
    if y > ridge + 4: return ',' if n > 0.5 else ('D' if storm and n > 0.3 else '*')
    return '^' if n > 0.45 else ','             # rock face

def draw_slope(cv, storm=False):
    tx, ty, ts = 16, 92, 19
    for y in range(24):
        for x in range(42):
            t = slope_tile(x, y, storm)
            cv.rect(tx + x*ts, ty + y*ts, ts-1, ts-1, TILE_BG[t])
            glyph = '*' if t == ' ' and (x*7+y*13) % 9 == 0 else t
            cv.text(glyph, tx + x*ts + 4, ty + y*ts + 3, 2, TILE_FG[t])
    return tx, ty, ts

def hero():
    cv = Canvas(); sky(cv, (16,32,64), (10,16,30))
    cv.disc(1150, 60, 30, (245,240,210)); cv.disc(1136, 50, 26, (16,32,64))  # moon
    header(cv, 'HP 17/24  BREATH 13/20  WIND EAST')
    tx, ty, ts = draw_slope(cv)
    # Crevasse slot + rope anchor + rope line to the climber.
    for (x, y) in [(26,11),(26,12),(26,13),(27,13)]:
        cv.rect(tx+x*ts, ty+y*ts, ts-1, ts-1, TILE_BG['v']); cv.text('v', tx+x*ts+4, ty+y*ts+3, 2, TILE_FG['v'])
    cv.rect(tx+27*ts, ty+10*ts, ts-1, ts-1, TILE_BG['O']); cv.text('O', tx+27*ts+4, ty+10*ts+3, 2, GOLD)
    cv.line(tx+27*ts+9, ty+10*ts+9, tx+24*ts+9, ty+10*ts+9, GOLD, 2)
    # Wolf adjacent below-right, intent arrow; climber @ in a gold disc.
    cv.rect(tx+25*ts, ty+11*ts, ts-1, ts-1, (94,36,48)); cv.text('w', tx+25*ts+4, ty+11*ts+3, 2, RED)
    cv.text('!', tx+26*ts+4, ty+10*ts+3, 2, RED)
    cv.disc(tx+24*ts+9, ty+10*ts+9, 13, GOLD); cv.text('@', tx+24*ts+3, ty+10*ts+2, 2, (26,20,8))
    cv.rect(16, 548, 798, 16, DARK); cv.text('REGION 5/9 CREVASSE TEETH - BAND 51/100 - TURN 68', 24, 550, 2, PALE)
    x, y = panel(cv)
    y = cv.wrap('QUEST: RECOVER NINTH BELL CLAPPER', x, y, 33, 2, GOLD, 22)
    y = cv.wrap('TRUE CLUE: PAST A BLUE CREVASSE IN SUMMIT MAW. CARRY IT HOME.', x, y+2, 33, 2, PALE, 20)
    y = cv.wrap('PACK: ROPE CRAMPONS AXE RATION', x, y+2, 33, 2, GREEN, 21)
    y += 4
    cv.text('ENCOUNTER: ALPHA RIDGE WOLF 13 HP', x, y, 2, RED); y += 24
    y = cv.wrap('INTENT LUNGE DOWNHILL. PRICES EXACT.', x, y, 33, 2, INK, 20); y += 2
    for name, detail in [
        ('1 STRIKE', 'DEAL 9 (7+2 AXE), TAKE 3'),
        ('2 ROPE-SWING', 'INTO CREVASSE - IT FALLS, TAKE 0'),
        ('3 SHOUT AVALANCHE', 'SNOW 6/10: BURY 12, YOU TAKE 2'),
        ('4 DROP PACK, SLIP PAST', 'LOSE RATION, +6 BREATH, SAFE'),
        ('5 BRACE + BREATHE', '+5 BREATH, TAKE 2')]:
        cv.text(name, x, y, 2, GOLD); y += 20
        y = cv.wrap(detail, x+16, y, 31, 2, INK, 19); y += 4
    logbox(cv, ['WIND VEERS: NOW FROM THE EAST. SNOW LOAD 6/10.',
                'ALPHA RIDGE WOLF CLOSES IN - CHOOSE 1-5, PRICED ABOVE. ALTITUDE IS A WEAPON.'])
    return cv

def pass_map():
    cv = Canvas(); sky(cv, (20,36,72), (12,20,38), stars=140, seed=11)
    cv.disc(105, 215, 30, (255,214,120))
    header(cv, 'SEED NINE-BELLS-7')
    cv.text('THE NINE-REGION PASS', 640 - cv.text_w('THE NINE-REGION PASS', 3)//2, 92, 3, (255,255,255))
    names = ['LANTERN VILLAGE','PINE STEPS','RIVER BRAID','SCREE CHOIR','CREVASSE TEETH',
             'WIND GALLERY','THE ICEFALL','BELL SHRINE','SUMMIT MAW']
    icons = ['H','T','~',',','v','^','i','B','*']
    cols = [(255,184,77),(127,208,138),(111,211,231),(216,201,163),(191,233,255),
            (242,167,195),(232,251,255),(255,215,106),(255,255,255)]
    peaks = []
    for i in range(9):
        x = 56 + i * 134; peak_y = 385 - i * 22 - (24 if i % 2 else 0)
        peaks.append((x + 58, peak_y))
        # Mountain body: stacked glyph rows widening downward.
        for row in range(8):
            wdt = 2 + row * 2
            s = ('/' + '*' * max(0, wdt-2) + '\\') if row < 3 else ('/' + '^' * max(0, wdt-2) + '\\')
            cv.text(s, x + 58 - cv.text_w(s, 2)//2, peak_y + row * 17, 2, cols[i] if row < 3 else (150,170,205))
        cv.text('@' if i == 4 else str(i+1), x + 52, peak_y - 26, 3, GOLD if i == 4 else (255,255,255))
        cv.text(icons[i], x + 52, 548, 3, cols[i])
        cv.wrap(names[i], x + 4, 592, 10, 2, cols[i], 20)
        cv.text(f'BAND {5+i*11}', x + 18, 640, 2, DIM)
    for i in range(8):  # dotted route peak to peak
        (x0, y0), (x1, y1) = peaks[i], peaks[i+1]
        for k in range(1, 8):
            cv.disc(int(x0 + (x1-x0)*k/8), int(y0 + (y1-y0)*k/8) + 26, 3, GOLD)
    cv.text('QUEST: RECOVER THE NINTH BELL CLAPPER - THEN COME HOME THROUGH THE CHANGED PASS', 640 - cv.text_w('QUEST: RECOVER THE NINTH BELL CLAPPER - THEN COME HOME THROUGH THE CHANGED PASS', 2)//2, 140, 2, GOLD)
    # Seven modes strip, each its own colour.
    modes = ['EXPEDITION','STORM SEASON','NIGHT BELLS','ROPE SOLO','BEAST HUNT','RELIC RACE','CURSE WINTER']
    for i, m in enumerate(modes):
        x = 24 + i * 178
        cv.rect(x, 668, 168, 38, DARK); cv.frame(x, 668, 168, 38, cols[i % 9], 2)
        cv.text(m, x + 84 - cv.text_w(m, 2)//2, 679, 2, INK)
    cv.text('100 BANDS - 96 SPECIES - 72 GEAR - 36 WARDENS - 7 MODES', 640 - cv.text_w('100 BANDS - 96 SPECIES - 72 GEAR - 36 WARDENS - 7 MODES', 2)//2, 168, 2, PALE)
    return cv

def storm():
    cv = Canvas(); sky(cv, (8,14,34), (6,10,22), stars=25, seed=23)
    header(cv, 'HP 11/24  BREATH 9/20  STORM HERE')
    tx, ty, ts = draw_slope(cv, storm=True)
    # Broken bridge, new crevasse, village lights, climber descending with lantern.
    for (x, y, t) in [(20,15,'v'),(21,15,'v'),(20,16,'v'),(14,18,'v'),(15,18,'v')]:
        cv.rect(tx+x*ts, ty+y*ts, ts-1, ts-1, TILE_BG['v']); cv.text('v', tx+x*ts+4, ty+y*ts+3, 2, TILE_FG['v'])
    # Storm clouds: glyph blobs + lightning.
    for (cx, cy, r) in [(180,120,70),(420,100,90),(700,120,80),(980,95,95),(1180,125,70)]:
        for dx in (-r, -r//2, 0, r//2, r):
            cv.disc(cx + dx, cy + (12 if dx % 2 else 0), r//2, (38,48,78))
        cv.text('~ ~ ~ ~', cx-58, cy-8, 3, (120,150,205))
    bolt = [(760,150),(735,215),(765,215),(725,300)]
    for a, b in zip(bolt, bolt[1:]): cv.line(a[0], a[1], b[0], b[1], (255,240,160), 4)
    cv.disc(tx+18*ts+9, ty+13*ts+9, 26, (120,90,30))
    cv.disc(tx+18*ts+9, ty+13*ts+9, 13, GOLD); cv.text('@', tx+18*ts+3, ty+13*ts+2, 2, (26,20,8))
    cv.text('!', tx+19*ts+4, ty+13*ts+3, 2, GOLD)
    cv.rect(16, 548, 798, 16, DARK); cv.text('RETURN: REGION 3/9 RIVER BRAID - BAND 34/100 - TURN 214', 24, 550, 2, PINK)
    x, y = panel(cv, edge=PINK)
    cv.text('THE PASS HAS CHANGED', x, y, 2, PINK); y += 26
    for line in ['BRIDGES BROKE BEHIND YOU', 'SNOW COVERS THE LOW PATHS',
                 'BEASTS MIGRATE WEST, TOWARD YOU', 'STORM FRONT: REGION 3/9',
                 'VILLAGE BELLS RING BELOW']:
        y = cv.wrap('- ' + line, x, y, 33, 2, INK, 21); y += 3
    y += 8
    cv.text('RUN REPORT', x, y, 2, GOLD); y += 24
    for line in ['QUEST DONE: CLAPPER CARRIED', 'HIGHEST BAND 97/100 - FOES FELLED 9',
                 'PRICED CHOICES MADE 14', 'DEATH ENDS THE RUN. HOME WINS IT.']:
        y = cv.wrap(line, x, y, 33, 2, PALE, 21); y += 3
    y += 10
    y = cv.wrap('ORIGINAL ASCII ART AND CODE. NO EXTERNAL ASSETS.', x, y, 33, 2, DIM, 21)
    logbox(cv, ['THE PASS CHANGES: BRIDGES BREAK, SNOW COVERS THE LOW PATHS, BEASTS MIGRATE WEST.',
                'STORM HERE. LANTERN VILLAGE LIGHTS BELOW - GET HOME.'])
    return cv

if __name__ == '__main__':
    out = os.path.join(os.path.dirname(__file__), '..', 'screenshots')
    os.makedirs(out, exist_ok=True)
    for name, fn in [('01-hero-encounter.png', hero), ('02-nine-region-pass.png', pass_map),
                     ('03-storm-return.png', storm)]:
        size = fn().save(os.path.join(out, name))
        print(name, size, 'bytes')

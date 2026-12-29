"""Draws the Seashell Pattern colouring page (art/pattern.svg): rings of simple closed shapes around a starfish.

Run from anywhere: python3 docs/printables-source/pattern.py
"""
import math, pathlib, re

ART = pathlib.Path(__file__).parent / 'art'
W, H, CX, CY = 3000, 4100, 1500, 2050
out = []


def put(d, x=0, y=0, turn=0, size=1, width=15):
    out.append(f'<path transform="translate({CX + x:.1f} {CY + y:.1f}) rotate({turn:.2f}) scale({size})" d="{d}" stroke-width="{width / size:.1f}"/>')


def ring(n, r, d, size=1, start=0, turn=0, width=15):
    for i in range(n):
        a = 360 / n * i + start
        put(d, r * math.sin(math.radians(a)), -r * math.cos(math.radians(a)), a + turn, size, width)


def circle(r, x=0, y=0, width=15):
    put(f'M{r} 0A{r} {r} 0 1 1 -{r} 0A{r} {r} 0 1 1 {r} 0Z', x, y, width=width)


# Every shape points up from the middle of its foot at 0 0
DROP = 'M0 0C-90 -90 -100 -200 0 -300C100 -200 90 -90 0 0Z'
DROP_IN = 'M0 -60C-45 -110 -50 -170 0 -230C50 -170 45 -110 0 -60Z'
WAVE = 'M-105 20C-105 -120 105 -120 105 20ZM-55 20C-55 -52 55 -52 55 20Z'
FAN = 'M-40 0L-150 -150C-190 -210 -130 -260 -90 -240C-70 -310 0 -320 0 -290C0 -320 70 -310 90 -240C130 -260 190 -210 150 -150L40 0Z'
RIBS = 'M-20 -10L-90 -240M0 -10L0 -290M20 -10L90 -240'
FISH = 'M-195 0C-115 -110 45 -110 105 0C45 110 -115 110 -195 0ZM105 0L195 -85C180 -30 180 30 195 85Z'
SCALES = 'M-100 -65C-60 -25 -60 25 -100 65M-35 -50C-10 -20 -10 20 -35 50'
STAR = 'M' + 'L'.join(f'{r * math.sin(math.pi * i / 5):.1f} {-r * math.cos(math.pi * i / 5):.1f}' for i in range(10) for r in [(260, 125)[i % 2]]) + 'Z'

circle(1440)
circle(1330)
ring(48, 1385, 'M24 0A24 24 0 1 1 -24 0A24 24 0 1 1 24 0Z', width=11)
ring(12, 1010, FAN, 1.0); ring(12, 1010, RIBS, 1.0, width=11)
ring(12, 1010, DROP, .82, start=15); ring(12, 1010, DROP_IN, .82, start=15, width=11)
circle(1000)
ring(12, 850, FISH, .88); ring(12, 850, SCALES, .88, width=11)
ring(12, 850, 'M26 0A26 26 0 1 1 -26 0A26 26 0 1 1 26 0Z', 1, start=15, width=11)
circle(720)
ring(16, 584, WAVE, 1, width=13)
circle(570)
ring(10, 262, DROP, .95); ring(10, 262, DROP_IN, .95, width=11)
circle(262)
put(STAR, size=.88)
circle(48)
ring(5, 105, 'M16 0A16 16 0 1 1 -16 0A16 16 0 1 1 16 0Z', width=10)
# the corners
for sx in (-1, 1):
    for sy in (-1, 1):
        put(STAR, sx * 1130, sy * 1700, 18 * sx * sy, 1.05); circle(42, sx * 1130, sy * 1700)
        put(FAN, sx * 560, sy * 1830 + 130, 0, .95); put(RIBS, sx * 560, sy * 1830 + 130, 0, .95, 11)
        circle(48, sx * 800, sy * 1520); circle(32, sx * 800, sy * 1900); circle(40, sx * 1370, sy * 1330); circle(30, sx * 1250, sy * 1390)
    circle(60, 0, sx * 1800); circle(30, 150 * sx, 1700); circle(30, 150 * sx, -1700)
body = '\n'.join(out)
(ART / 'pattern.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}"><g fill="#fff" stroke="#111" stroke-linejoin="round" stroke-linecap="round">\n{body}\n</g></svg>\n')

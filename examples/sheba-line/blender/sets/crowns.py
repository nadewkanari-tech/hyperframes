"""The line of kings: a long dark colonnade, a crown on a lamp-lit pedestal at every pair of columns,
receding into the dark. Light: lamp."""
import bpy, math
from lib import *

N = 14


def crown(x, y, z, gold, red, green, s=1.0, ink=0.012):
    """An Ethiopian imperial-style crown: tiered gold cylinder, a dome, a cross."""
    cyl((x, y, z + 0.16 * s), 0.26 * s, 0.32 * s, gold, ink, verts=24)
    cyl((x, y, z + 0.36 * s), 0.24 * s, 0.1 * s, red, ink, verts=24)
    cyl((x, y, z + 0.5 * s), 0.27 * s, 0.18 * s, gold, ink, verts=24)
    sphere((x, y, z + 0.6 * s), 0.25 * s, gold, ink, scale=(1, 1, 0.8), seg=20)
    cyl((x, y, z + 0.92 * s), 0.025 * s, 0.3 * s, gold, 0.0, verts=6)
    box((x, y, z + 0.98 * s), (0.18 * s, 0.03 * s, 0.03 * s), gold, 0.0)
    for k in range(8):
        a = k / 8 * math.tau
        sphere((x + 0.265 * s * math.cos(a), y + 0.265 * s * math.sin(a), z + 0.2 * s), 0.035 * s,
               green if k % 2 else red, 0.0, seg=8)


def build(light="lamp"):
    sky("#06050a", "#0c0a12", 1.0, ambient="#20141c", amb_strength=0.3)
    gold = toon("gold", "#f2c14e", "#9a5a26", rim="#fff0b0")
    red = toon("ruby", "#c0303a", "#5a1020", rim="#ff9090")
    green = toon("emerald", "#2f9a6a", "#10402e", rim="#a0ffd0")
    stone = toon("cstone", "#8a6a62", "#2e2028", rim="#ffb070")
    floor = toon("cfloor", "#4a3434", "#1c1216")
    box((0, N * 3, -0.1), (14, N * 6 + 20, 0.2), floor, 0.0)
    box((0, N * 3, 0.01), (2.2, N * 6 + 20, 0.02), toon("runner", "#7a2a3a", "#3a1020"), 0.0)
    lamp = glow("lamp", "#ffb347", 8.0)
    anchors = {}
    for k in range(N):
        y = 4 + k * 6
        for sx in (-1, 1):
            cyl((sx * 4.2, y, 4), 0.42, 8, stone, 0.05, verts=16)
            box((sx * 4.2, y, 8.1), (1.2, 1.2, 0.3), stone, 0.03)
            # pedestal + crown on alternate sides
            if (k % 2 == 0) == (sx < 0):
                px = sx * 2.6
                cyl((px, y, 0.6), 0.5, 1.2, stone, 0.03, verts=16)
                cyl((px, y, 1.24), 0.6, 0.08, gold, 0.01, verts=24)
                crown(px, y, 1.28, gold, red, green, 1.5)
                sphere((px, y + 1.0, 3.2), 0.12, lamp, 0.0, seg=10)
                point((px, y - 0.9, 3.0), 220, "#ffa050", 0.2)
                anchors[f"crown{k}"] = (px, y, 3.0)
    s = sun_to((0.2, 0.9, -0.4), 0.5, "#ffb070", 1.0)
    return anchors

"""Jerusalem on its hill: walls, terraced houses, the Temple with its two bronze pillars, Solomon's palace,
and a palace balcony in the foreground. Lights: dusk, night."""
import bpy, math, random
from lib import *

LIGHTS = {
    "dusk": dict(top="#2a2e66", hor="#f39a6a", sun=(-0.8, 0.45, -0.3), col="#ffb27c", e=5.0,
                 stone=("#e7cfa6", "#8f6e72"), earth=("#b88a5e", "#6a4a4e"), amb="#4a3858", rim="#ffe2b0", win=0.0),
    "night": dict(top="#070b24", hor="#22305e", sun=(-0.4, 0.7, -0.5), col="#8fa8ff", e=2.2,
                  stone=("#8a93c4", "#323a66"), earth=("#4c547e", "#262a4a"), amb="#141a38", rim="#b8c8ff", win=1.0),
}


def build(light="dusk"):
    L = LIGHTS[light]
    sky(L["top"], L["hor"], 1.0, ambient=L["amb"], amb_strength=0.4)
    sun_to(L["sun"], L["e"], L["col"], 1.0)
    stone = toon("jstone", L["stone"][0], L["stone"][1], rim=L["rim"])
    earth = toon("jearth", L["earth"][0], L["earth"][1], rim=L["rim"])
    roof = toon("jroof", "#c9a27a", "#6e4e56") if light == "dusk" else toon("jroof", "#6a6f9c", "#2a2e52")
    gold = toon("gold", "#f2c14e", "#a0662c", rim="#fff0b0")
    bronze = toon("bronze", "#c98a4a", "#6a3a2e", rim="#ffd8a0")
    cedar = toon("cedar", "#9a5a3a", "#4a2a2a", rim=L["rim"])
    cypress = toon("cypress", "#3d6a4a", "#1f3a34", rim=L["rim"])
    win = glow("window", "#ffb85a", 3.0) if L["win"] else toon("winday", "#4a3440", "#2a1e2a")
    # the hill: city centre at (0, 60), top ~ 16 m
    ground(earth, size=800, noise=0.6, seed=8, sub=200, hills=[(0, 60, 42, 16), (-70, 110, 50, 12), (80, 130, 60, 18)])
    rnd = random.Random(13)

    def hz(x, y):  # hill height (no noise) for placing buildings
        h = 0.0
        for hx, hy, hr, hh in [(0, 60, 42, 16), (-70, 110, 50, 12), (80, 130, 60, 18)]:
            h += hh * math.exp(-((x - hx) ** 2 + (y - hy) ** 2) / (hr * hr))
        return h

    # houses on the slope
    for k in range(150):
        a = rnd.uniform(0, math.tau)
        r = rnd.uniform(8, 40)
        x, y = r * math.cos(a), 60 + r * math.sin(a) * 0.8
        if abs(x) < 9 and 52 < y < 72:
            continue
        z = hz(x, y)
        w, d, h = rnd.uniform(2.5, 5), rnd.uniform(2.5, 5), rnd.uniform(2.5, 4.5)
        box((x, y, z + h / 2 - 0.5), (w, d, h), stone, 0.05, rot=(0, 0, rnd.uniform(-0.3, 0.3)))
        box((x, y, z + h - 0.45), (w + 0.3, d + 0.3, 0.2), roof, 0.03, rot=(0, 0, rnd.uniform(-0.3, 0.3)))
        if rnd.random() < 0.6:
            box((x, y - d / 2 - 0.02, z + h * 0.55 - 0.5), (0.5, 0.06, 0.7), win, 0.0)
    # city wall around the hill
    for k in range(64):
        a = k / 64 * math.tau
        x, y = 46 * math.cos(a), 60 + 40 * math.sin(a)
        z = hz(x, y)
        box((x, y, z + 2.2), (4.8, 1.6, 5.4), stone, 0.05, rot=(0, 0, a + math.pi / 2))
        if k % 8 == 0:
            box((x, y, z + 3.6), (3.4, 3.4, 8.0), stone, 0.06, rot=(0, 0, a))
    # temple platform + temple at the summit (0, 66)
    tz = hz(0, 66)
    box((0, 66, tz + 0.6), (30, 26, 2.4), stone, 0.08)
    box((0, 70, tz + 7.5), (10, 22, 12), stone, 0.08)              # house of the Lord
    box((0, 57.5, tz + 10.5), (12, 4, 18), stone, 0.08)            # the tall porch
    box((0, 55.4, tz + 4.5), (3.2, 0.2, 6), toon("tdoor", "#6a4030", "#3a2026"), 0.02)
    box((0, 55.35, tz + 4.5), (3.6, 0.25, 6.4), gold, 0.0)
    for px in (-3.6, 3.6):                                          # Jachin and Boaz
        cyl((px, 54.2, tz + 6.5), 0.75, 11.0, bronze, 0.05, verts=24)
        sphere((px, 54.2, tz + 12.6), 1.2, bronze, 0.04, scale=(1, 1, 0.8), seg=20)
    # Solomon's palace (east of the temple), cedar colonnade
    box((-20, 60, tz - 1.2), (18, 14, 7), stone, 0.08)
    box((-20, 60, tz + 3.6), (19, 15, 0.6), cedar, 0.05)
    for k in range(7):
        cyl((-28 + k * 2.7, 52.7, tz + 1.6), 0.4, 5.0, cedar, 0.04, verts=12)
    # cypresses
    for k in range(40):
        a = rnd.uniform(0, math.tau)
        r = rnd.uniform(10, 44)
        x, y = r * math.cos(a), 60 + r * math.sin(a) * 0.8
        z = hz(x, y)
        cyl((x, y, z + 2.6), 0.8, 6.0, cypress, 0.04, verts=10, r2=0.05)

    # foreground palace balcony (the ring scene), looking north at the temple
    bz = 9.0
    bal = toon("balcony", L["stone"][0], L["stone"][1], rim=L["rim"])
    box((-6, 4, bz - 0.3), (14, 10, 0.6), bal, 0.06)
    for k in range(13):
        cyl((-12.5 + k * 1.05, 8.6, bz + 0.6), 0.14, 1.2, bal, 0.02, verts=10)
    box((-6, 8.6, bz + 1.25), (13.8, 0.5, 0.18), bal, 0.03)
    for cx in (-12.5, 0.5):
        cyl((cx, 0.0, bz + 2.6), 0.45, 5.2, cedar, 0.05, verts=14)
    box((-6, 0, bz + 5.3), (14, 1.2, 0.5), cedar, 0.05)
    box((-6, 4, bz - 6), (14, 10, 11.4), stone, 0.05)
    if L["win"]:
        lamp = glow("lamp", "#ffb347", 8.0)
        for lx in (-11, -1):
            sphere((lx, 7.8, bz + 1.6), 0.16, lamp, 0.0, scale=(1, 1, 1.5), seg=10)
            point((lx, 7.6, bz + 1.9), 260, "#ff9a48", 0.25)
        moon = glow("moon", "#f6f0dc", 6.0)
        sphere((120, 420, 140), 9, moon, 0.0, seg=32)

    anchors = {"bal_l": (-8.5, 5.0, bz), "bal_r": (-4.0, 5.0, bz), "bal_c": (-6.2, 5.0, bz),
               "temple": (0.0, 56.0, tz + 1.8), "gate": (0.0, 20.0, None)}
    return anchors

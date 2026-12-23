"""Solomon's hall: cedar columns, a tiled floor, light through high lattices, and the ivory-and-gold throne
on six steps with a lion at each end of every step (1 Kings 10:18-20). Lights: day, lamp."""
import bpy, math, random
from lib import *

LIGHTS = {
    "day": dict(sun=(0.55, 0.35, -0.75), col="#ffe2b0", e=5.0, amb="#5a4048", ambs=0.55, beam=0.9),
    "lamp": dict(sun=(0.4, 0.6, -0.7), col="#ff9a50", e=2.2, amb="#4a2418", ambs=0.4, beam=0.25),
}


def lion(x, y, z, face, gold, dark):
    """A small seated lion, facing `face` (+1 = toward +x)."""
    parts = []
    parts.append(sphere((x, y, z + 0.35), 0.32, gold, 0.02, scale=(1.3, 0.8, 0.9), seg=14))       # body
    parts.append(sphere((x + 0.28 * face, y, z + 0.72), 0.26, gold, 0.02, scale=(0.9, 0.9, 1.0), seg=14))  # mane
    parts.append(sphere((x + 0.45 * face, y, z + 0.72), 0.14, gold, 0.015, scale=(1.1, 0.9, 0.9), seg=12))  # muzzle
    for ex in (-0.07, 0.07):
        parts.append(sphere((x + 0.5 * face, y + ex, z + 0.8), 0.03, dark, 0.0, seg=8))
    for lx in (-0.18, 0.18):
        parts.append(cyl((x + 0.2 * face + lx * 0.3, y + lx, z + 0.18), 0.07, 0.36, gold, 0.012, verts=8))
    return parts


def build(light="day"):
    L = LIGHTS[light]
    sky("#1a1018", "#2a1a24", 1.0, ambient=L["amb"], amb_strength=L["ambs"])
    s = sun_to(L["sun"], L["e"], L["col"], 0.5)
    rnd = random.Random(4)
    t1 = toon("tile1", "#d9c3a0", "#7a6068", steps=(0.35,))
    t2 = toon("tile2", "#9c6a4e", "#563844", steps=(0.35,))
    wall = toon("hallwall", "#c9a682", "#6a4a52", steps=(0.35,))
    cedar = toon("cedar", "#a5653e", "#4f2c2e", rim="#ffd0a0")
    gold = toon("gold", "#f2c14e", "#a0662c", rim="#fff0b0")
    ivory = toon("ivory", "#f3ead6", "#a8968e", rim="#ffffff")
    purple = toon("purple", "#7a3a7a", "#3a1a40", rim="#e0a0ff")
    dark = toon("dark", "#20141a", "#140c10")
    # floor: 1.5 m tiles, checker
    for i in range(-8, 9):
        for j in range(-4, 22):
            box((i * 1.5, j * 1.5, -0.1), (1.5, 1.5, 0.2), t1 if (i + j) % 2 == 0 else t2, 0.0)
    # walls with high lattice windows (the sun comes through them)
    box((-12.8, 14, 6), (0.6, 40, 12), wall, 0.06)
    box((12.8, 14, 6), (0.6, 40, 12), wall, 0.06)
    box((0, 33.6, 6), (26, 0.6, 12), wall, 0.06)
    box((0, 14, 12.3), (26, 40, 0.6), cedar, 0.06)
    for j in range(0, 30, 5):
        for sx in (-12.8, 12.8):
            box((sx, j, 9.0), (0.7, 2.0, 2.6), dark, 0.0)   # openings
    # cedar beams across the ceiling
    for j in range(-4, 34, 4):
        box((0, j, 11.6), (26, 0.5, 0.6), cedar, 0.04)
    # two rows of cedar columns
    for j in range(0, 30, 5):
        for cx in (-7.5, 7.5):
            cyl((cx, j, 5.6), 0.55, 11.2, cedar, 0.05, verts=16)
            box((cx, j, 11.0), (1.6, 1.6, 0.5), gold, 0.03)
            box((cx, j, 0.25), (1.5, 1.5, 0.5), gold, 0.03)
    # carpet down the middle
    box((0, 8, 0.02), (3.0, 18, 0.04), purple, 0.0)
    # the throne: six steps from y=20
    step_h, step_d = 0.32, 0.55
    for k in range(6):
        w = 7.4 - k * 0.7
        box((0, 20 + k * step_d + (6 - k) * step_d / 2, step_h * (k + 0.5)), (w, step_d * (6 - k) + 2.4, step_h), ivory, 0.04)
        for sxx in (-1, 1):
            lion(sxx * (w / 2 - 0.35), 19.1 + k * step_d, step_h * (k + 1), -sxx, gold, dark)
    tz = step_h * 6
    seat_y = 23.6
    box((0, seat_y, tz + 0.45), (1.9, 1.2, 0.9), ivory, 0.04)
    box((0, seat_y + 0.6, tz + 1.9), (2.0, 0.3, 3.0), ivory, 0.04)
    cyl((0, seat_y + 0.6, tz + 3.4), 1.0, 0.3, gold, 0.03, verts=32, rot=(math.pi / 2, 0, 0))   # round top behind
    for sx in (-1, 1):
        box((sx * 1.1, seat_y, tz + 1.0), (0.3, 1.2, 0.5), gold, 0.02)                            # arm rests
        for p in lion(sx * 1.55, seat_y - 0.1, tz + 0.2, -sx, gold, dark):
            pass
    box((0, seat_y + 0.76, tz + 1.9), (1.4, 0.05, 2.2), purple, 0.0)
    # hanging lamps
    lamp = glow("lamp", "#ffb347", 7.0)
    for j in (4, 12, 18):
        for cx in (-4.5, 4.5):
            cyl((cx, j, 9.0), 0.02, 5.0, gold, 0.0, verts=6)
            sphere((cx, j, 6.4), 0.22, lamp, 0.0, seg=12)
            if light == "lamp":
                point((cx, j, 6.2), 420, "#ff9e50", 0.3)
    point((0, seat_y - 1.5, tz + 3.5), 300 if light == "lamp" else 120, "#ffd080", 0.5)
    anchors = {"seat": (0.0, seat_y - 0.2, tz + 0.9), "floor_c": (0.0, 14.5, 0.0), "floor_l": (-1.6, 15.5, 0.0),
               "floor_r": (1.6, 15.5, 0.0), "step0": (0.0, 18.8, 0.0),
               "fg_l": (-1.1, 15.6, 0.0), "meet": (-0.5, 17.6, 0.0), "foot": (0.0, 18.2, 0.0)}
    return anchors

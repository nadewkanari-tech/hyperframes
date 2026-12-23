"""Aksum: the stelae field under the ambas, Makeda's terrace, and the chapel of Mary of Zion.
Lights: dawn, eve (torches), dusk."""
import bpy, math, random
from lib import *

LIGHTS = {
    "dawn": dict(top="#3a4f86", hor="#f6b179", sun=(0.55, 0.75, -0.42), sun_col="#ffd2a0", e=5.0,
                 stone=("#c9b49a", "#76626a"), earth=("#c99e64", "#8b6250"), hill="#8f93b8", rim="#ffe0b0"),
    "eve": dict(top="#22284d", hor="#d9845a", sun=(-0.7, 0.3, -0.25), sun_col="#ff9a6a", e=2.6,
                stone=("#b0917a", "#4f3f52"), earth=("#a7784e", "#5a3e44"), hill="#5b5a86", rim="#ffb07a"),
    "dusk": dict(top="#1b1d3d", hor="#e0704e", sun=(-0.75, 0.5, -0.3), sun_col="#ff8050", e=4.2,
                 stone=("#b98d72", "#4a3a4e"), earth=("#a06a46", "#523a44"), hill="#4c4a78", rim="#ff9e6a"),
}


def stela(x, y, h, w, d, m, mdark, mbeam, rot=0.0, lean=0.0):
    parts = []
    base = box((x, y, 0.35), (w * 1.9, d * 2.2, 0.7), m, 0.08, bevel=0.05)
    parts.append(base)
    body = box((x, y, 0.7 + h / 2), (w, d, h), m, 0.12, bevel=0.04)
    parts.append(body)
    # rounded head
    hd = cyl((x, y, 0.7 + h), w / 2, d, m, 0.12, verts=32, rot=(math.pi / 2, 0, 0))
    parts.append(hd)
    # storeys: a beam band every 'step', with beam ends and false windows between
    step = h / max(4, int(h / 2.6))
    z = 0.7 + step
    i = 0
    while z < 0.7 + h - step * 0.6:
        parts.append(box((x, y - d / 2 - 0.03, z), (w * 1.02, 0.08, 0.22), mbeam, 0.015))
        n = max(2, int(w / 0.55))
        for k in range(n):
            bx = x - w / 2 + (k + 0.5) * w / n
            parts.append(cyl((bx, y - d / 2 - 0.08, z - 0.32), 0.09, 0.12, mbeam, 0.012, verts=12, rot=(math.pi / 2, 0, 0)))
        # false windows
        nw = 2 if w < 2 else 3
        for k in range(nw):
            wx = x - w / 2 + (k + 0.5) * w / nw
            parts.append(box((wx, y - d / 2 - 0.01, z + step * 0.5), (w / nw * 0.42, 0.06, step * 0.42), mdark, 0.012))
        z += step
        i += 1
    # false door at the foot
    parts.append(box((x, y - d / 2 - 0.02, 0.7 + step * 0.45), (w * 0.38, 0.06, step * 0.75), mdark, 0.015))
    # join into one object and set the pivot at the foot
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    ob = bpy.context.object
    bpy.context.scene.cursor.location = (x, y, 0)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    ob.rotation_euler = (lean, 0, rot)
    return ob


def acacia(x, y, rnd, mt, mc, s=1.0):
    h = rnd.uniform(2.6, 3.6) * s
    t = cyl((x, y, h / 2), 0.12 * s, h, mt, 0.02, verts=8, r2=0.07 * s)
    t.rotation_euler = (rnd.uniform(-0.12, 0.12), rnd.uniform(-0.12, 0.12), 0)
    r = rnd.uniform(1.6, 2.4) * s
    sphere((x + rnd.uniform(-0.3, 0.3), y, h + 0.2), r, mc, 0.03, scale=(1, 0.85, 0.28), seg=16)
    return t


def amba(x, y, r, h, m):
    ob = cyl((x, y, h / 2 - 1), r, h, m, 0.0, verts=10, r2=r * 0.72, smooth=False)
    ob.rotation_euler.z = random.random()
    return ob


def build(light="dawn"):
    L = LIGHTS[light]
    sky(L["top"], L["hor"], 1.0, ambient=L.get("amb", "#3a3048"), amb_strength=0.35)
    sun_to(L["sun"], L["e"], L["sun_col"], 3.0)
    stone = toon("stone", L["stone"][0], L["stone"][1], rim=L["rim"])
    stone_d = toon("stone_dark", "#3d2f3a", "#2a2030")
    beam = toon("beam", "#9a7a62", "#55404c")
    earth = toon("earth", L["earth"][0], L["earth"][1])
    hill = toon("hill", L["hill"], L["hill"], emit=0.0)
    trunk = toon("trunk", "#6a4a3a", "#3a2a2e")
    crown = toon("acacia", "#6d8a4a", "#3b5040", rim=L["rim"])

    ground(earth, size=600, noise=0.08, seed=4, hills=[(-60, 120, 40, 6), (70, 140, 50, 9)])
    # stelae: (x, y, h, w, d, lean)
    specs = [(-9, 14, 20, 2.6, 1.3, 0.0), (-3.5, 9, 14, 2.1, 1.0, 0.0), (2.5, 17, 24, 2.9, 1.5, 0.0),
             (7.5, 10, 11, 1.8, 0.9, 0.0), (12, 22, 17, 2.4, 1.2, 0.03), (-15, 24, 9, 1.6, 0.8, 0.0),
             (-20, 10, 4.5, 1.2, 0.6, 0.0), (17, 13, 6, 1.4, 0.7, 0.0)]
    for i, (x, y, h, w, d, lean) in enumerate(specs):
        ob = stela(x, y, h, w, d, stone, stone_d, beam, rot=random.Random(i).uniform(-0.12, 0.12), lean=lean)
        ob.name = f"stela{i}"
    # small rough standing stones
    scatter(lambda x, y, r: box((x, y, 0.4), (r.uniform(0.3, 0.6), 0.3, r.uniform(0.6, 1.4)), stone, 0.02,
                                rot=(0, 0, r.uniform(0, 3))), 26, (-26, 24, 2, 30), seed=9,
            avoid=[(x, y, 2.2) for x, y, *_ in specs])
    # dry grass tufts and pebbles, and a pale path through the field
    tuft = toon("tuft", "#c8a85a", "#7c6440", rim=L["rim"])
    scatter(lambda x, y, r: cyl((x, y, 0.25), r.uniform(0.15, 0.35), r.uniform(0.3, 0.6), tuft, 0.015, verts=6, r2=0.0,
                                smooth=False), 260, (-40, 40, -30, 40), seed=11)
    scatter(lambda x, y, r: sphere((x, y, 0.05), r.uniform(0.1, 0.3), stone, 0.012, scale=(1.3, 1, 0.6), seg=8), 120,
            (-40, 40, -30, 30), seed=12)
    path = toon("path", "#e2c08a", "#a07c5c")
    bpy.ops.mesh.primitive_plane_add(size=1, location=(1, -8, 0.04))
    p = bpy.context.object
    p.scale = (3.2, 50, 1)
    p.data.materials.append(path)
    # trees
    scatter(lambda x, y, r: acacia(x, y, r, trunk, crown, r.uniform(0.9, 1.3)), 16, (-60, 60, -10, 70), seed=5,
            avoid=[(x, y, 4) for x, y, *_ in specs] + [(30, -6, 12), (-34, -14, 10)])
    # ambas
    rnd = random.Random(7)
    for k in range(9):
        amba(rnd.uniform(-260, 260), rnd.uniform(220, 300), rnd.uniform(25, 55), rnd.uniform(28, 60), hill)

    # Makeda's terrace (x≈30, y≈-6): stepped platform, indented Aksumite walls with timber courses
    wall = toon("wall", "#d0b796", "#7d6468", rim=L["rim"])
    wood = toon("wood", "#7a5240", "#45303a")
    box((30, -6, 0.8), (12, 9, 1.6), wall, 0.05)
    box((30, -11.2, 0.4), (5, 1.6, 0.8), wall, 0.04)          # steps
    box((30, -10.6, 0.95), (5, 0.6, 0.3), wall, 0.03)
    for sx in (-1, 1):                                          # side walls with timber courses
        for k in range(3):
            box((30 + sx * 5.6, -6 + 3.6 - k * 0.05, 1.6 + 0.6 + k * 0.9), (0.8, 1.8 - k * 0.12, 0.6), wall, 0.03)
            box((30 + sx * 5.6, -6 + 3.6, 1.6 + 1.05 + k * 0.9), (0.9, 1.9, 0.14), wood, 0.015)
    box((30, -1.8, 2.8), (12, 0.9, 2.4), wall, 0.04)          # back wall
    for k in range(7):                                         # monkey-head beam ends
        cyl((24.8 + k * 1.73, -2.3, 3.3), 0.13, 0.25, wood, 0.012, verts=10, rot=(math.pi / 2, 0, 0))
    box((30, -1.8, 3.3), (12.1, 1.0, 0.18), wood, 0.015)
    # torches on the terrace
    fire = glow("fire", "#ffb347", 8.0)
    for tx in (25.5, 34.5):
        cyl((tx, -4.2, 2.6), 0.07, 2.0, wood, 0.012, verts=8)
        sphere((tx, -4.2, 3.7), 0.22, fire, 0.0, scale=(1, 1, 1.6), seg=12)
        if light != "dawn":
            point((tx, -4.2, 3.9), 450, "#ff9a40", 0.3)

    # Mary of Zion chapel (x≈-40, y≈-4): square chapel, green dome, iron fence
    green = toon("dome", "#3f8a6a", "#24504a", rim=L["rim"])
    white = toon("chapel", "#e8dcc6", "#8c7c86", rim=L["rim"])
    iron = toon("iron", "#2c2a33", "#1b1a20")
    box((-40, -4, 0.3), (9, 9, 0.6), wall, 0.04)
    box((-40, -4, 3.0), (6, 6, 4.8), white, 0.05)
    box((-40, -4, 5.6), (6.6, 6.6, 0.4), green, 0.04)
    cyl((-40, -4, 6.2), 2.2, 1.0, white, 0.04, verts=32)
    sphere((-40, -4, 6.7), 2.2, green, 0.04, scale=(1, 1, 0.9), seg=32)
    cyl((-40, -4, 9.0), 0.08, 1.2, toon("gold", "#f2c14e", "#a0662c", rim="#fff0b0"), 0.01, verts=8)
    box((-40, -4, 9.25), (0.7, 0.1, 0.1), toon("gold", "#f2c14e", "#a0662c", rim="#fff0b0"), 0.01)
    box((-40, -7.02, 1.9), (1.4, 0.1, 2.6), wood, 0.02, name="zion_door")
    for k in range(-14, 15):                                   # fence
        fx = -40 + k * 0.5
        cyl((fx, -10.5, 1.0), 0.03, 2.0, iron, 0.0, verts=6)
    box((-40, -10.5, 1.95), (14.5, 0.06, 0.08), iron, 0.0)
    box((-40, -10.5, 0.4), (14.5, 0.06, 0.08), iron, 0.0)

    anchors = {
        "terrace_l": (28.0, -6.5, 1.6), "terrace_r": (32.0, -6.5, 1.6), "terrace_c": (30.0, -7.0, 1.6),
        "field_c": (0.0, 4.0, 0.0), "zion_gate": (-40.0, -11.5, 0.0), "zion_door": (-40.0, -7.2, 0.6),
    }
    return anchors

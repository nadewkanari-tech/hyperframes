"""The mountain, the path and the fort, modelled in code; one camera and one light per shot.

  xvfb-run -a blender -b --python blender/world.py -- <shot> [<shot> ...] [--draft]

The amba (a flat-topped mountain) rises from the highlands; a switchback path climbs its near face to an Italian fort
on the summit: curtain walls with merlons, round corner towers, an arched gate with an iron grille, a yard and the
commandant's block. Writes plates/<shot>.jpg, plates/<shot>_d.png and plates/<shot>.json."""
import bpy, sys, os, math, random
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import kit
from kit import *

OUT = os.path.join(os.path.dirname(HERE), "plates")
AC = Vector((0, 300, 0))   # the amba's centre
TOP = 160.0                # summit height
FZ = TOP + 5.0             # the fort stands on a low knoll at the south rim
FORT = Vector((0, 229, FZ))
GATE_Y = 212.0


def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def height(x, y):
    r = math.hypot(x - AC.x, (y - AC.y) * 1.15)
    edge = 125 + 14 * fbm(x, y, 3, 0.02, 4)
    spur = smooth(70, 10, abs(x - AC.x)) * smooth(-40, -140, y - AC.y)                     # a talus spur on the south face, for the path
    cliff = smooth(edge + 55 + 120 * spur, edge - 2, r) ** (0.55 + 0.6 * spur)               # 1 on the summit, 0 below
    plateau = TOP + 1.2 * fbm(x, y, 4, 0.05, 1) * smooth(28, 45, math.hypot(x - FORT.x, (y - FORT.y) * 1.3))
    plateau += (FZ - TOP) * smooth(75, 32, math.hypot(x - FORT.x, (y - FORT.y) * 1.3))
    land = 18 * fbm(x, y, 5, 0.006, 3) + 6 * fbm(x, y, 4, 0.03, 5)                          # the highlands
    land += 110 * max(0.0, ridged(x, y, 0.0035, 7) - 0.3) * smooth(900, 1300, y)            # far ranges
    land *= 1 - 0.85 * smooth(140, 55, math.hypot(x + 35, y + 250))                       # the village sits in a shallow basin
    h = land + (plateau - land) * cliff
    h += 22 * (ridged(x, y, 0.012, 2) - 0.5) * smooth(edge - 6, edge + 25, r) * smooth(edge + 140, edge + 20, r)   # gullies on the face
    return h


PATH = [(-6, 60), (30, 88), (-24, 114), (22, 140), (-10, 162), (6, 186), (0, 200), (0, GATE_Y - 2)]


def trail(pts, m):
    """A worn track: a ribbon 2.4 m wide laid on the ground along the switchbacks."""
    import bmesh
    bm = bmesh.new(); prev = None
    dense = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(1, int(math.hypot(x1 - x0, y1 - y0)))
        dense += [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) for i in range(n)]
    dense.append(pts[-1])
    for i, (x, y) in enumerate(dense):
        a, b = dense[max(0, i - 1)], dense[min(len(dense) - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1
        nx, ny = -dy / L * 1.2, dx / L * 1.2
        v1 = bm.verts.new((x + nx, y + ny, height(x + nx, y + ny) + 0.4)); v2 = bm.verts.new((x - nx, y - ny, height(x - nx, y - ny) + 0.4))
        if prev:
            bm.faces.new((prev[0], prev[1], v2, v1))
        prev = (v1, v2)
    me = bpy.data.meshes.new("trail"); bm.to_mesh(me); bm.free()
    obj("trail", me, mat("trailmat", "#aaa292", 0.9, 0.3, 1.5, 0.5, 6.0))


def build(m):
    terrain("land", (2800, 2800), (760, 760), height, land_mat(), (AC.x, AC.y), 2.0)
    # grassy lower slopes: a second, slightly raised skin cut off where the cliff gets steep
    # the path: a ribbon of flat stones following the switchbacks, sitting on the slope
    pts = []
    for (x0, y0), (x1, y1) in zip(PATH, PATH[1:]):
        for i in range(12):
            u = i / 12
            x, y = x0 + (x1 - x0) * u, y0 + (y1 - y0) * u
            pts.append((x, y))
    pts.append(PATH[-1])
    trail(pts, m)
    random.seed(3)
    for i, (x, y) in enumerate(pts):
        for j in range(5):
            px, py = x + random.uniform(-1.4, 1.4), y + random.uniform(-1.4, 1.4)
            s = box(f"path{i}_{j}", (px, py, height(px, py) - 0.05), (random.uniform(0.6, 1.1), random.uniform(0.5, 0.9), 0.3), m["path"], (0, 0, random.random() * 3))
            roughen(s, 0.08, 2.0, 1)
    # boulders on the slopes
    for i in range(120):
        x, y = random.uniform(-140, 140), random.uniform(20, 190)
        z = height(x, y)
        if z > 45:
            continue
        b = sphere(f"bould{i}", (x, y, z), random.uniform(0.8, 4.0), m["rock"], (1, random.uniform(0.7, 1.3), random.uniform(0.5, 0.9)))
        roughen(b, 0.6, 0.8, 1)
    # the fort
    cx, cy, z0 = FORT
    S = m["stone"]
    hw, hd, wh = 26, 17, 7.5
    for n, a, b in [("wW", (cx - hw, cy - hd), (cx - hw, cy + hd)), ("wE", (cx + hw, cy - hd), (cx + hw, cy + hd)), ("wN", (cx - hw, cy + hd), (cx + hw, cy + hd))]:
        wall(n, a, b, wh, 1.8, S, broken=0.25, seed=len(n), z0=z0)
    # the front wall, with an arched gateway cut through it and a ring of dressed voussoirs round the arch
    fw = wall("wS", (cx - hw, GATE_Y), (cx + hw, GATE_Y), wh, 1.8, S, broken=0.2, seed=7, z0=z0)
    cutb = box("gcut_b", (cx, GATE_Y, z0 + 1.6), (5.2, 4.0, 3.4), None)
    cutc = cyl("gcut_c", (cx, GATE_Y, z0 + 3.3), 2.6, 4.0, None, 40, rot=(math.pi / 2, 0, 0))
    for c in (cutb, cutc):
        bo = fw.modifiers.new("cut" + c.name, "BOOLEAN"); bo.object = c; bo.operation = "DIFFERENCE"
        c.hide_render = True; c.hide_viewport = True
    D = m["stone_dark"]
    for i in range(13):
        a = math.pi * i / 12
        v = box(f"vous{i}", (cx + math.cos(a) * 2.95, GATE_Y - 0.95, z0 + 3.3 + math.sin(a) * 2.95), (0.62, 0.35, 0.95), D, (0, -a + math.pi / 2, 0))
        roughen(v, 0.03, 4, 1)
    for side in (-1, 1):
        for j in range(4):
            p = box(f"jamb{side}{j}", (cx + side * 2.95, GATE_Y - 0.95, z0 + 0.42 + j * 0.84), (0.75, 0.35, 0.8), D); roughen(p, 0.03, 4, 1)
    box("plaque", (cx, GATE_Y - 0.95, z0 + 6.7), (2.6, 0.2, 0.7), D)
    # the iron grille, swung half open
    g = bpy.data.objects.new("grille", None); bpy.context.scene.collection.objects.link(g)
    g.location = (cx - 2.5, GATE_Y - 0.6, z0); g.rotation_euler = (0, 0, math.radians(-55))
    for i in range(9):
        b = cyl(f"bar{i}", (0.3 + i * 0.28, 0, 2.2), 0.04, 4.4, m["iron"], 8); b.parent = g
    for zz in (0.6, 2.4, 4.2):
        b = box(f"rail{zz}", (1.42, 0, zz), (2.6, 0.08, 0.1), m["iron"]); b.parent = g
    # the gate lantern on its hook
    cyl("hook", (cx + 3.4, GATE_Y - 1.2, z0 + 4.2), 0.03, 0.9, m["iron"], 6, rot=(math.pi / 2, 0, 0))
    box("lampcap", (cx + 3.4, GATE_Y - 1.6, z0 + 3.95), (0.26, 0.26, 0.06), m["iron"])
    cyl("lampglass", (cx + 3.4, GATE_Y - 1.6, z0 + 3.7), 0.11, 0.38, glow("lampglow", "#ffb766", 18.0), 12)
    lamp("gatelamp", (cx + 3.4, GATE_Y - 1.75, z0 + 3.7), "#ff9a48", 120, 0.08)
    # corner towers
    for i, (tx, ty) in enumerate([(-hw, -hd), (hw, -hd), (-hw, hd), (hw, hd)]):
        tower(f"tw{i}", (cx + tx, (GATE_Y if ty < 0 else cy + ty)), 3.6, 11 if i != 1 else 7.5, S, crenel=i != 1, z0=z0)
    block(m, cx, cy, z0)
    # the yard floor and rubble
    box("yard", (cx, cy, z0 + 0.05), (hw * 2, hd * 2 + 1, 0.2), mat("yardmud", "#4a443e", 0.75, 0.3, 0.8, 0.15, 3.0))
    for i in range(40):
        if random.random() < 0.5:
            continue
        r = sphere(f"rub{i}", (cx + random.uniform(-hw + 2, hw - 2), random.uniform(GATE_Y + 2, GATE_Y + 9), z0 + 0.1), random.uniform(0.2, 0.7), m["stone_dark"], (1.3, 1, 0.6)); roughen(r, 0.15, 2, 1)
    village(m)
    # eucalyptus on the lower slopes, as dark columns of foliage
    for i in range(36):
        x, y = random.uniform(-200, 200), random.uniform(-120, 60)
        z = height(x, y); hgt = random.uniform(14, 24)
        cyl(f"tr{i}", (x, y, z + hgt * 0.4), 0.35, hgt * 0.8, m["wood"], 8)
        for j in range(3):
            sphere(f"lf{i}{j}", (x + random.uniform(-1.5, 1.5), y + random.uniform(-1.5, 1.5), z + hgt * (0.6 + 0.15 * j)), random.uniform(2.5, 3.5), m["leaf"], (0.8, 0.8, 1.4))


BX, BY = 6.0, 238.0          # the commandant's block (centre); its front wall faces the yard at BY - 4.5
OX = BX - 8.0                # the office: the west end of the ground floor, x from BX - 12 to BX - 4
DESK = Vector((OX, BY + 1.0, 0))


def cut(o, holes):
    for i, (loc, size) in enumerate(holes):
        c = box(f"{o.name}_cut{i}", loc, size, None)
        bo = o.modifiers.new(f"c{i}", "BOOLEAN"); bo.object = c; bo.operation = "DIFFERENCE"
        c.hide_render = True; c.hide_viewport = True
    return o


def block(m, cx, cy, z0):
    """The commandant's block: a hollow two-storey building, its front wall pierced by windows and a door. The west
    end of the ground floor is the office, closed off by a partition with a door into the corridor."""
    P, W_ = m["plaster"], m["wallpaint"]
    bx, by = cx + BX, BY; fy = by - 4.5
    holes = []
    for i in range(6):
        for j in range(2):
            holes.append(((bx - 10 + i * 4, fy, z0 + 2.4 + j * 4.2), (1.3, 1.2, 1.9)))
    holes.append(((bx + 2, fy, z0 + 1.4), (1.8, 1.2, 2.8)))
    front = cut(box("blk_front", (bx, fy + 0.25, z0 + 4.5), (24, 0.5, 9), P), holes)
    for n, loc, size in [("blk_back", (bx, by + 4.25, z0 + 4.5), (24, 0.5, 9)), ("blk_w", (bx - 11.75, by, z0 + 4.5), (0.5, 9, 9)),
                         ("blk_e", (bx + 11.75, by, z0 + 4.5), (0.5, 9, 9))]:
        box(n, loc, size, P)
    # the inside of the office walls: a skin of painted plaster with a dark dado below
    for n, loc, size in [("in_back", (OX, by + 3.98, z0 + 2.2), (8, 0.04, 4.4)), ("in_w", (bx - 11.48, by, z0 + 2.2), (0.04, 8.5, 4.4))]:
        box(n, loc, size, W_)
    box("in_front", (OX, fy + 0.52, z0 + 2.2), (8, 0.04, 4.4), W_)
    cut(bpy.data.objects["in_front"], [((bx - 10, fy + 0.5, z0 + 2.4), (1.3, 0.3, 1.9)), ((bx - 6, fy + 0.5, z0 + 2.4), (1.3, 0.3, 1.9))])
    for n, loc, size in [("dado_b", (OX, by + 3.94, z0 + 0.55), (8, 0.06, 1.1)), ("dado_w", (bx - 11.44, by, z0 + 0.55), (0.06, 8.4, 1.1))]:
        box(n, loc, size, m["dado"])
    box("roof", (bx, by, z0 + 9.3), (25, 10, 0.6), m["stone_dark"])
    box("floor1", (bx, by, z0 + 4.45), (23.4, 8.5, 0.3), m["wood_dark"])
    box("floor0", (bx, by, z0 + 0.02), (23.4, 8.5, 0.06), m["planks"])
    for i in range(5):
        box(f"beam{i}", (bx - 11 + i * 1.9, by, z0 + 4.2), (0.22, 8.5, 0.3), m["wood_dark"])
    # the partition and its door into the corridor (a cold light burns out there, under the door)
    part = cut(box("partition", (bx - 4, by, z0 + 2.2), (0.25, 8.5, 4.4), W_), [((bx - 4, by + 1.5, z0 + 1.1), (0.6, 1.0, 2.2))])
    d = box("odoor", (bx - 4.02, by + 1.5, z0 + 1.13), (0.07, 0.96, 2.14), m["wood_dark"])
    for zz in (0.5, 1.7):
        box(f"odpanel{zz}", (bx - 4.07, by + 1.5, z0 + zz), (0.03, 0.7, 0.8), m["wood"])
    sphere("oknob", (bx - 4.1, by + 1.12, z0 + 1.05), 0.035, m["brass"])
    for zz, h in ((2.25, 0.1),):
        box("odlintel", (bx - 4.05, by + 1.5, z0 + zz), (0.1, 1.2, h), m["wood_dark"])
    lamp("corridor", (bx - 2.6, by + 1.5, z0 + 0.25), "#9ab4d8", 25, 0.3)
    for i, xx in enumerate((bx - 10, bx - 6)):
        box(f"mull_v{i}", (xx, fy + 0.3, z0 + 2.4), (0.06, 0.08, 1.9), m["wood_dark"])
        box(f"mull_h{i}", (xx, fy + 0.3, z0 + 2.6), (1.3, 0.08, 0.06), m["wood_dark"])
        box(f"sill{i}", (xx, fy + 0.62, z0 + 1.43), (1.5, 0.3, 0.06), m["wood_dark"])
    # broken shutters hanging in the office windows
    for i, xx in enumerate((bx - 10, bx - 6)):
        sh = box(f"shutter{i}", (xx - 0.55, fy - 0.15, z0 + 2.3), (0.6, 0.05, 1.8), m["wood"], (0, 0.12 * (1 if i else -1), -0.5))
    # furniture: the desk, its chair, shelves of files, a cabinet, a portrait, a map, a stopped clock
    dx, dy = DESK.x, DESK.y
    box("desk_top", (dx, dy, z0 + 0.78), (1.0, 1.9, 0.06), m["wood"], bevel=0.01)
    for sx in (-1, 1):
        box(f"desk_ped{sx}", (dx, dy + sx * 0.7, z0 + 0.38), (0.9, 0.42, 0.76), m["wood_dark"])
        for k_ in range(3):
            box(f"drawer{sx}{k_}", (dx + 0.46, dy + sx * 0.7, z0 + 0.15 + k_ * 0.24), (0.02, 0.36, 0.2), m["wood"])
    box("chair_seat", (dx + 0.75, dy, z0 + 0.46), (0.46, 0.46, 0.05), m["wood_dark"])
    box("chair_back", (dx + 0.98, dy, z0 + 0.75), (0.04, 0.44, 0.6), m["wood_dark"])
    for sx in (-1, 1):
        for sy in (-1, 1):
            cyl(f"chair_leg{sx}{sy}", (dx + 0.75 + sx * 0.2, dy + sy * 0.2, z0 + 0.22), 0.02, 0.44, m["wood_dark"], 8)
    # the ledger and papers on the desk (the ledger's pages are drawn over the plate; this is the book)
    box("ledger_cover", (dx, dy, z0 + 0.82), (0.56, 0.38, 0.02), m["leather"])
    box("ledger_l", (dx - 0.135, dy, z0 + 0.835), (0.26, 0.36, 0.012), m["paper"], (0, -0.03, 0))
    box("ledger_r", (dx + 0.135, dy, z0 + 0.835), (0.26, 0.36, 0.012), m["paper"], (0, 0.03, 0))
    random.seed(11)
    for i in range(7):
        py = dy + random.choice((-1, 1)) * random.uniform(0.5, 0.85)
        box(f"paper{i}", (dx + random.uniform(-0.3, 0.3), py, z0 + 0.815 + i * 0.002), (0.21, 0.3, 0.002), m["paper"], (0, 0, random.uniform(-0.6, 0.6)))
    for i in range(14):
        box(f"floorpaper{i}", (dx + random.uniform(-2.5, 3), dy + random.uniform(-3, 2.5), z0 + 0.06), (0.21, 0.3, 0.002), m["paper"], (0, 0, random.uniform(0, 3)))
    box("inkwell", (dx - 0.3, dy - 0.75, z0 + 0.84), (0.06, 0.06, 0.06), m["glass"])
    cyl("candle", (dx - 0.32, dy + 0.78, z0 + 0.87), 0.025, 0.16, m["paper"], 10)
    # shelves along the back wall
    for j in range(4):
        box(f"shelf{j}", (OX - 1.5, by + 3.75, z0 + 0.4 + j * 0.5), (3.2, 0.4, 0.04), m["wood_dark"])
        random.seed(20 + j)
        xx = OX - 3.0
        while xx < OX:
            wdt = random.uniform(0.05, 0.1)
            if random.random() > 0.15:
                box(f"file{j}_{xx:.2f}", (xx, by + 3.75, z0 + 0.42 + j * 0.5 + 0.17), (wdt * 0.9, 0.3, random.uniform(0.28, 0.36)),
                    random.choice([m["leather"], m["paper"], m["cloth"], m["wood_dark"]]), (0, random.uniform(-0.15, 0.15) if random.random() < 0.2 else 0, 0))
            xx += wdt
    box("cabinet", (OX + 2.6, by + 3.6, z0 + 0.7), (0.6, 0.6, 1.4), m["iron"])
    for k_ in range(3):
        box(f"cab_d{k_}", (OX + 2.6, by + 3.29, z0 + 0.3 + k_ * 0.45), (0.5, 0.02, 0.36), m["iron"])
    box("portrait", (OX + 1.6, by + 3.95, z0 + 2.4), (0.7, 0.04, 0.9), m["wood_dark"])
    box("portrait_in", (OX + 1.6, by + 3.92, z0 + 2.4), (0.58, 0.02, 0.78), m["cloth"])
    box("map", (bx - 11.45, by - 1.0, z0 + 2.1), (0.02, 1.6, 1.1), m["paper"])
    cyl("clock", (bx - 11.45, by + 2.4, z0 + 2.9), 0.18, 0.05, m["paper"], 24, rot=(0, math.pi / 2, 0))
    cyl("clockrim", (bx - 11.43, by + 2.4, z0 + 2.9), 0.2, 0.04, m["brass"], 24, rot=(0, math.pi / 2, 0))
    # an iron bed frame and a coat left on a hook
    box("coat", (bx - 11.3, by - 3.0, z0 + 1.6), (0.12, 0.5, 1.1), m["cloth"])


def village(m):
    """A village of round thatched houses (tukuls) on the highland at the foot of the amba, with fences of sticks,
    eucalyptus and a muddy track."""
    random.seed(5)
    huts = [(-40, -235), (-22, -262), (-60, -262), (-8, -230), (-78, -228), (-34, -290), (8, -270), (-95, -255), (25, -240), (-55, -205)]
    for i, (x, y) in enumerate(huts):
        z = height(x, y); r = random.uniform(2.8, 3.6); h = random.uniform(2.2, 2.6)
        wl = cyl(f"hut{i}", (x, y, z + h / 2 - 0.3), r, h + 0.6, m["mudwall"], 40); roughen(wl, 0.05, 2, 1)
        rf = cyl(f"roof{i}", (x, y, z + h + 1.55), r + 0.9, 3.7, m["thatch"], 48, 0.08); roughen(rf, 0.12, 1.2, 2)
        cyl(f"fin{i}", (x, y, z + h + 3.6), 0.05, 0.9, m["wood_dark"], 6)
        a = random.uniform(0, 2 * math.pi) if i else -2.0
        box(f"hutdoor{i}", (x + math.cos(a) * (r - 0.02), y + math.sin(a) * (r - 0.02), z + 0.85), (0.1, 0.9, 1.7), glow("doorfire", "#ff7a2a", 2.2) if i == 0 else m["wood_dark"], (0, 0, a))
        for k_ in range(26):      # a stick fence round the compound
            b = a + 0.9 + k_ * 0.18
            fx, fy = x + math.cos(b) * (r + 4.5), y + math.sin(b) * (r + 4.5)
            cyl(f"fence{i}_{k_}", (fx, fy, height(fx, fy) + 0.6), 0.04, random.uniform(1.0, 1.4), m["wood"], 5, rot=(random.uniform(-0.1, 0.1), random.uniform(-0.1, 0.1), 0))
    # the firelit doorway of the first hut
    lamp("hutfire", (-40 + math.cos(-2.0) * 4.2, -235 + math.sin(-2.0) * 4.2, height(-40, -235) + 1.0), "#ff8a3a", 160, 0.6)
    for i in range(60):
        x, y = random.uniform(-150, 80), random.uniform(-330, -170)
        if min(math.hypot(x - hx, y - hy) for hx, hy in huts) < 10 or abs(x + 14) < 10 and y > -300:
            continue
        z = height(x, y); hgt = random.uniform(16, 28)
        cyl(f"vtr{i}", (x, y, z + hgt * 0.45), 0.3, hgt * 0.9, m["wood"], 8, 0.12)
        for j in range(4):
            lf = sphere(f"vlf{i}{j}", (x + random.uniform(-1.6, 1.6), y + random.uniform(-1.6, 1.6), z + hgt * (0.5 + 0.14 * j)), random.uniform(1.8, 3.0), m["leaf"], (0.7, 0.7, 1.6))
            roughen(lf, 0.8, 0.6, 1)


def g(x, y, dz=0.0):
    return (x, y, height(x, y) + dz)


# ---------------------------------------------------------------- shots: camera, light, sky, fog, anchors
def night(fog=0.012, moon=True, clouds=0.85, exp=0.6, mrot=(62, 0, 150)):
    sky("#0b1220", "#3c4c68", 1.4, fog, "#8a9ab8", 0.4, clouds, "#0a0e16")
    exposure(exp)
    if moon:
        sun("moon", mrot, "#a8bce0", 2.4, 0.01)


def moon(p, r):
    sphere("moondisc", p, r, glow("moonglow", "#dfe8f4", 6.0))


def lit_window():
    """One window of the abandoned block burns, faintly."""
    box("litpane", (BX - 6, BY - 4.6, FZ + 2.4), (1.3, 0.1, 1.9), glow("lit", "#ffae5a", 5.0))
    lamp("winlamp", (BX - 6, BY - 3.6, FZ + 2.4), "#ff9a48", 300, 0.5)


def dusk(fog=0.004, exp=0.9):
    sky("#2a3040", "#7c8290", 1.3, fog, "#8a909a", 0.2, 0.9, "#30343e")
    exposure(exp)
    sun("dusk", (84, 0, 205), "#b8b0a8", 1.2, 0.06)


def dawn(fog=0.02, exp=0.9):
    sky("#6a7080", "#c8c4bc", 1.5, fog, "#c8c8c6", 0.1, 0.6, "#8a8c90")
    exposure(exp)
    sun("dawn", (78, 0, 30), "#e8d8c8", 2.2, 0.05)


def office(lit=True, moon_=True, exp=0.7, fog=0.03, dawn_=False):
    """Inside the office: the lantern on the desk, moonlight and fog at the windows (or a grey dawn)."""
    if dawn_:
        dawn(0.03, exp)
    else:
        night(fog, moon_, exp=exp, mrot=(55, 0, 20))
    fogbox("yardfog", (FORT.x, (GATE_Y + BY - 4.5) / 2, FZ + 2.5), (50, BY - 4.5 - GATE_Y - 1, 5), 0.3)
    if lit:
        lamp("deskglass", (DESK.x - 0.3, DESK.y + 0.6, FZ + 1.15), "#ff9a48", 60, 0.06)
        cyl("lantern_g", (DESK.x - 0.3, DESK.y + 0.6, FZ + 1.02), 0.06, 0.2, glow("lg", "#ffb766", 14.0), 12)
    else:
        cyl("lantern_g", (DESK.x - 0.3, DESK.y + 0.6, FZ + 1.02), 0.06, 0.2, kit.M()["glass"], 12)
    cyl("lantern_cap", (DESK.x - 0.3, DESK.y + 0.6, FZ + 1.15), 0.08, 0.04, kit.M()["iron"], 12)
    cyl("lantern_base", (DESK.x - 0.3, DESK.y + 0.6, FZ + 0.88), 0.08, 0.05, kit.M()["iron"], 12)


def yard_rows(n=5, y0=GATE_Y + 5, dy=3.2, x0=-11.0, x1=11.0, step=1.7, skip=None):
    """The dead stand in rows across the yard: one anchor per man, d<row>_<i>, with a little irregularity."""
    rnd = random.Random(41); out = {}
    for j in range(n):
        xs = x0 + (j % 2) * step / 2
        i = 0
        while xs <= x1:
            p = (xs + rnd.uniform(-0.25, 0.25), y0 + j * dy + rnd.uniform(-0.3, 0.3), FZ + 0.15)
            if not (skip and math.hypot(p[0] - skip[0], p[1] - skip[1]) < 1.3):
                out[f"d{j}_{i}"] = p
            xs += step; i += 1
    return out


VIL = (-40, -235)
SHOTS = {
    "dbg_path": lambda: (night(0.0, exp=1.6, mrot=(50, 0, 140)), camera((150, 60, 300), (0, 140, 100), 30), {}),
    "dbg_over": lambda: (night(0.0, exp=1.6, mrot=(50, 0, 140)), camera((500, -500, 520), (0, 230, 120), 30), {}),
    # 1 the title: the amba under a storm, the fort a broken crown, one window burning
    "w01_amba": lambda: (night(0.0009, exp=1.2, mrot=(60, 0, 150)), moon((-420, 1400, 640), 34), lit_window(),
                         camera((170, -150, 215), (0, 229, 160), 34), {"fort": (0, 229, FZ + 4)}),
    # 2 the village at dusk in the rain, the amba behind
    "v02_village": lambda: (dusk(0.003, 0.95), camera(g(-14, -282, 1.7), (-4, 229, 100), 28), {"fort": (0, 229, FZ + 4)}),
    # 3 a herdboy in a field, looking up at the ridge
    "w03_field": lambda: (dusk(0.003, 1.0), camera(g(-14, -168, 1.3), (0, 229, 175), 42), {"boy": g(-12.5, -161)}),
    # 4 Dawit outside the governor's hut at night: lantern, rain
    "v04_dawit": lambda: (night(0.006, exp=1.0, mrot=(60, 0, 210)), camera(g(-45, -249, 1.5), (-40.8, -236.5, height(-41, -237) + 1.9), 30),
                          {"dawit": g(-42.4, -242.2)}),
    # 5 the switchbacks up the spur, the fort above, a tiny lantern climbing
    "w05_path": lambda: (night(0.002, exp=1.15, mrot=(60, 0, 230)), camera((110, 55, 125), (0, 150, 112), 34),
                         {"p0": g(-24, 114), "p1": g(22, 140), "p2": g(-10, 162)}),
    # 6 the gate: the lantern on its hook, the grille half open
    "w06_gate": lambda: (night(0.012, True, exp=0.8, mrot=(65, 0, 215)), lamp("fill", (FORT.x - 14, GATE_Y - 20, FZ + 10), "#6a7a98", 300, 4.0),
                         camera(g(FORT.x - 2.2, GATE_Y - 15, 1.6), (FORT.x + 0.3, GATE_Y, FZ + 3.2), 35),
                         {"gebre": (FORT.x + 0.6, GATE_Y - 0.6, FZ + 0.05), "dawit": (FORT.x - 3.0, GATE_Y - 8.5, FZ + 0.05), "lamp": (FORT.x + 3.4, GATE_Y - 1.75, FZ + 3.7)}),
    "w06_gate_b": lambda: (night(0.012, True, exp=0.8, mrot=(65, 0, 215)), lamp("fill", (FORT.x - 14, GATE_Y - 20, FZ + 10), "#6a7a98", 300, 4.0),
                           camera((FORT.x - 3.6, GATE_Y - 7.0, FZ + 1.6), (FORT.x + 2.0, GATE_Y - 0.4, FZ + 2.0), 35),
                           {"gebre": (FORT.x + 0.8, GATE_Y - 0.6, FZ + 0.05), "lamp": (FORT.x + 3.4, GATE_Y - 1.75, FZ + 3.7)}),
    # 7 the office, Dawit comes in with his lantern
    "i07_office": lambda: (office(False, exp=0.75), lamp("handlamp", (DESK.x + 1.6, DESK.y - 1.6, FZ + 1.0), "#ff9a48", 70, 0.06),
                           camera((DESK.x + 3.2, DESK.y - 3.6, FZ + 1.6), (DESK.x - 1.2, DESK.y + 1.8, FZ + 1.3), 26),
                           {"dawit": (DESK.x + 1.6, DESK.y - 1.4, FZ + 0.05)}),
    # 8 the ledger, from above
    "i08_ledger": lambda: (office(True, exp=0.6), camera((DESK.x + 0.11, DESK.y - 0.02, FZ + 0.84 + 1.12), (DESK.x + 0.11, DESK.y, FZ + 0.84), 35),
                           {"tl": (DESK.x + 0.012, DESK.y + 0.175, FZ + 0.842), "br": (DESK.x + 0.262, DESK.y - 0.175, FZ + 0.842)}),
    "i08_ledger_dawn": lambda: (office(False, exp=0.8, dawn_=True), camera((DESK.x + 0.11, DESK.y - 0.02, FZ + 0.84 + 1.12), (DESK.x + 0.11, DESK.y, FZ + 0.84), 35),
                                {"tl": (DESK.x + 0.012, DESK.y + 0.175, FZ + 0.842), "br": (DESK.x + 0.262, DESK.y - 0.175, FZ + 0.842)}),
    # 9 reading at the desk, in profile
    "i09_reading": lambda: (office(True, exp=0.75), camera((DESK.x + 0.6, DESK.y - 2.6, FZ + 1.25), (DESK.x + 0.4, DESK.y + 0.6, FZ + 1.05), 30),
                            {"dawit": (DESK.x + 0.75, DESK.y, FZ + 0.05)}),
    # 10 the door to the corridor; cold light under it
    "i10_door": lambda: (office(True, exp=0.75), camera((DESK.x + 0.8, DESK.y + 0.6, FZ + 1.3), (BX - 4, BY + 1.5, FZ + 1.15), 30), {}),
    # 11 the window: fog against the glass, the yard beyond
    "i11_window": lambda: (office(True, exp=0.85, fog=0.03), camera((BX - 6.4, BY + 0.5, FZ + 1.6), (BX - 6, BY - 12, FZ + 1.8), 30),
                           yard_rows(4, GATE_Y + 6, 3.6)),
    # 12 the yard: from the block's door, the rows facing us in the fog
    "w12_yard": lambda: (night(0.03, exp=0.95, mrot=(55, 0, 20)), fogbox("yardfog", (FORT.x, FORT.y - 6, FZ + 2), (50, 24, 4), 0.25),
                         camera((BX + 2, BY - 5.5, FZ + 1.7), (0, GATE_Y, FZ + 1.5), 30), yard_rows(5, GATE_Y + 3, 3.4)),
    "w12_yard_b": lambda: (night(0.03, exp=1.25, mrot=(55, 0, 20)), fogbox("yardfog", (FORT.x, FORT.y - 6, FZ + 2), (50, 24, 4), 0.25),
                           camera((-6, BY - 8, FZ + 0.6), (2, GATE_Y + 2, FZ + 2.2), 26), yard_rows(5, GATE_Y + 3, 3.4)),
    # 13 the west wall of the office, lantern-lit, for the shadows
    "i13_terror": lambda: (office(True, exp=0.8), lamp("terrorlamp", (BX - 9.4, BY + 0.2, FZ + 0.9), "#ff9a48", 45, 0.05), camera((BX - 8.6, BY - 0.4, FZ + 1.5), (BX - 12, BY + 0.6, FZ + 1.7), 30), {"wall": (BX - 11.0, BY + 0.45, FZ + 0.05)}),
    # 14 dawn: mist, Gebre climbing the last of the path to the gate
    "w14_dawn": lambda: (dawn(0.02, 0.9), camera(g(16, 192, 1.7), (0, GATE_Y, FZ + 3.0), 32), {"g0": g(5, 199), "g1": g(1.5, 206)}),
    # 15 the office at dawn, empty
    "i15_empty": lambda: (office(False, exp=0.85, dawn_=True), camera((DESK.x + 3.2, DESK.y - 3.6, FZ + 1.6), (DESK.x - 1.2, DESK.y + 1.8, FZ + 1.3), 26), {}),
    # 17 the roll is still called: from the tower, the yard full of rows in the fog and rain
    "w17_final": lambda: (night(0.02, exp=1.0, mrot=(55, 0, 20)), fogbox("yardfog", (FORT.x, FORT.y - 6, FZ + 2), (50, 24, 4), 0.25), lit_window(),
                          camera((-24, GATE_Y + 1, FZ + 12.5), (2, BY - 8, FZ), 30), dict(yard_rows(6, GATE_Y + 3, 3.0, skip=(-1.0, GATE_Y + 12.0)), dawit=(-1.0, GATE_Y + 12.0, FZ + 0.15))),
}


OFFICE_SHELL = ["blk_", "in_", "mull", "sill", "shutter", "dado", "partition", "floor", "beam", "roof", "odoor", "odpanel", "odlintel", "oknob"]
FG = {
    "i09_reading": ["desk_top", "desk_ped-1", "drawer-1", "ledger", "paper", "inkwell", "candle"],
    "i11_window": OFFICE_SHELL + ["desk", "drawer", "chair", "ledger", "paper", "inkwell", "candle", "lantern", "file", "shelf", "cabinet", "cab_", "portrait", "map", "clock", "coat"],
    "w06_gate": ["grille", "bar", "rail"],
}


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    draft = "--draft" in argv or "--tiny" in argv
    for shot in [a for a in argv if not a.startswith("--")]:
        sc = reset()
        if "--final" in argv:
            kit.W, kit.H = 1152, 2016
            sc.render.resolution_x, sc.render.resolution_y = kit.W, kit.H
            sc.eevee.taa_render_samples = 24; sc.eevee.volumetric_tile_size = "8"; sc.eevee.volumetric_samples = 64
        elif "--tiny" in argv:
            kit.W, kit.H = 360, 630
            sc.render.resolution_x, sc.render.resolution_y = kit.W, kit.H
            sc.eevee.taa_render_samples = 8
        elif draft:
            kit.W, kit.H = 576, 1008
            sc.render.resolution_x, sc.render.resolution_y = kit.W, kit.H
            sc.eevee.taa_render_samples = 16
        mats = M()
        if "--anchors" not in argv:
            build(mats)
        anchors = SHOTS[shot]()[-1]
        render(OUT + ("/draft" if draft else ""), shot, anchors, fg=FG.get(shot), anchors_only="--anchors" in argv)

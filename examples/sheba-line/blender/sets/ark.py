"""The inner room of the temple: cedar and gold walls, two great olive-wood cherubim with wings touching
over the Ark of the Covenant (1 Kings 6:23-28; Exodus 25:10-22). Light: the Ark's own glow and a lamp."""
import bpy, math
from lib import *


def wing(x, y, z, side, length, mat, up=0.35, ink=0.02):
    """A swept wing: a flattened, tilted ellipsoid with three feather layers."""
    obs = []
    for k, (sc, dz) in enumerate([(1.0, 0.0), (0.82, -0.12), (0.62, -0.24)]):
        ob = sphere((x + side * length * 0.5 * sc, y - 0.02 * k, z + dz), length * 0.5 * sc, mat, ink,
                    scale=(1.0, 0.12, 0.34), seg=20)
        ob.rotation_euler = (0, -side * up, 0)
        obs.append(ob)
    return obs


def cherub(x, y, z, face, scale, gold, ink=0.02):
    """Kneeling cherub, face toward +y*face, wings forward and up."""
    s = scale
    sphere((x, y, z + 0.35 * s), 0.28 * s, gold, ink, scale=(0.8, 0.9, 1.3), seg=16)   # body
    sphere((x, y + 0.05 * s * face, z + 0.78 * s), 0.16 * s, gold, ink, seg=14)        # head
    for side in (-1, 1):
        wing(x + side * 0.1 * s, y + 0.05 * s * face, z + 0.75 * s, side, 0.9 * s, gold, up=0.6, ink=ink)


def ark(cx, cy, cz, gold, wood, ink=0.02):
    L, W, H = 1.25, 0.75, 0.75
    box((cx, cy, cz + H / 2), (L, W, H), gold, ink, bevel=0.02)
    box((cx, cy, cz + H + 0.04), (L + 0.06, W + 0.06, 0.08), gold, ink)          # mercy seat
    box((cx, cy, cz + H - 0.08), (L + 0.03, W + 0.03, 0.06), toon("crown", "#ffd970", "#b07a30", rim="#fff6d0"), 0.01)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cyl((cx + sx * 0.5, cy + sy * (W / 2 + 0.04), cz + 0.22), 0.05, 0.05, gold, 0.0, verts=10,
                rot=(0, math.pi / 2, 0))
        cyl((cx, cy + sx * (W / 2 + 0.05), cz + 0.22), 0.035, 2.6, wood, 0.012, verts=10, rot=(0, math.pi / 2, 0))
    # two cherubim facing each other on the lid, wings over it
    for sx in (-1, 1):
        x = cx + sx * 0.42
        sphere((x, cy, cz + H + 0.25), 0.14, gold, ink, scale=(0.8, 0.9, 1.4), seg=14)
        sphere((x - sx * 0.04, cy, cz + H + 0.5), 0.09, gold, ink, seg=12)
        for side in (-1, 1):
            ob = sphere((x - sx * 0.2, cy + side * 0.16, cz + H + 0.58), 0.38, gold, ink, scale=(1.0, 0.09, 0.3), seg=16)
            ob.rotation_euler = (side * 0.25, sx * 0.45, 0)
    return (cx, cy, cz + H + 0.4)


def build(light="glow"):
    sky("#08060a", "#100a10", 1.0, ambient="#2a1a20", amb_strength=0.35)
    gold = toon("gold", "#f2c14e", "#9a5a26", rim="#fff0b0")
    cedar = toon("cedar", "#7a4430", "#381c20", rim="#ffb070")
    wallg = toon("wallgold", "#b0843e", "#4a2a26", rim="#ffcf80")
    stone = toon("floor", "#6a4a40", "#2a1a1e")
    box((0, 0, -0.1), (12, 12, 0.2), stone, 0.0)
    box((0, 5.0, 4), (12, 0.4, 8), wallg, 0.04)
    box((-5.0, 0, 4), (0.4, 12, 8), wallg, 0.04)
    box((5.0, 0, 4), (0.4, 12, 8), wallg, 0.04)
    for k in range(-4, 5):                                   # carved palm panels: gold relief strips
        box((k * 1.1, 4.78, 3.5), (0.12, 0.05, 6), gold, 0.0)
        cyl((k * 1.1, 4.75, 6.6), 0.35, 0.05, gold, 0.0, verts=6, rot=(math.pi / 2, 0, 0))
    # two great cherubim behind, wings spanning the room
    for sx in (-1, 1):
        cherub(sx * 2.2, 3.2, 0.0, -1, 3.2, gold, 0.04)
    before = set(bpy.data.objects)
    top = ark(0, 0.6, 0.6, gold, cedar)
    glowm = glow("arkglow", "#ffd27a", 12.0)
    sphere((0, 0.6, 1.85), 0.12, glowm, 0.0, seg=12, name="ark_glow")
    bpy.ops.object.light_add(type="POINT", location=(0, 0.6, 2.2))
    pl = bpy.context.object
    pl.data.energy, pl.data.color, pl.data.shadow_soft_size = 380, hexc("#ffcf70")[:3], 0.6
    parts = [o for o in bpy.data.objects if o not in before and o.type == "MESH"]
    # one object for the Ark (kept out of the static merge), the glow light parented to it
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    A = bpy.context.object
    A.name = "ARK"
    A["keep"] = 1
    bpy.context.scene.cursor.location = (0, 0.6, 0.6)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    pl.parent = A
    pl.matrix_parent_inverse = A.matrix_world.inverted()
    box((0, 0.6, 0.3), (2.0, 1.4, 0.6), stone, 0.02)               # the stone base it rests on
    # lifted to the carriers' shoulders, then carried out toward the camera's right
    fps, n = 24, 125
    keys = [(1, (0, 0.6, 0.6)), (round(2.5 * fps), (0, 0.6, 0.6)), (round(3.5 * fps), (0, 0.6, 1.2)),
            (n, (0.6, -1.6, 1.22))]
    for f, loc in keys:
        A.location = loc
        A.keyframe_insert("location", frame=f)
    for fc in A.animation_data.action.fcurves:
        for k in fc.keyframe_points:
            k.interpolation = "SINE"
            k.easing = "EASE_IN_OUT"
    point((0, -2.5, 3.0), 120, "#ff9a50", 0.3)
    s = sun_to((0.3, 0.6, -0.8), 0.8, "#ffb070", 1.0)
    # pole ends (hands) ride with the Ark; the carriers' feet follow it on the floor
    anchors = {"ark": dict(obj="ARK", off=(0, 0, 0.8)),
               "pole_lf": dict(obj="ARK", off=(-1.3, -0.42, 0.22)), "pole_rf": dict(obj="ARK", off=(1.3, -0.42, 0.22)),
               "foot_l": dict(obj="ARK", off=(-1.55, -0.42, 0), zfix=0.0), "foot_r": dict(obj="ARK", off=(1.55, -0.42, 0), zfix=0.0)}
    return anchors

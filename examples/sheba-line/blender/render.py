"""Build one shot and render it.

  blender -b --python blender/render.py -- <shot> [--still f1,f2,..] [--res 1080x1920] [--from N]

Writes plates/<shot>/f_0001.jpg.. and plates/<shot>/track.json: for every frame, each anchor's screen
position (pixels, top-left origin, at 1080x1920) and its scale (pixels per metre)."""
import bpy, sys, os, json, math, importlib
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
for p in (HERE, HERE + "/sets"):
    if p not in sys.path:
        sys.path.insert(0, p)
import lib
from lib import *
from shots import SHOTS, FPS
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
shot = argv[0]
opts = dict(zip(argv[1::2], argv[2::2]))
S = SHOTS[shot]
W, H = (int(v) for v in opts.get("--res", "1080x1920").split("x"))
OUT = opts.get("--out", os.path.join(os.path.dirname(HERE), "plates", shot))
os.makedirs(OUT, exist_ok=True)


def setup(shot, res=(W, H)):
    S = SHOTS[shot]
    sc = reset(res, FPS)
    lib._mats.clear()
    mod = importlib.import_module(S["set"])
    importlib.reload(mod)
    anchors = mod.build(S["light"])
    # snap anchors without a height onto whatever is below them
    dg = bpy.context.evaluated_depsgraph_get()
    for k, v in list(anchors.items()):
        if isinstance(v, dict):
            continue
        if v[2] is None:
            hit, loc, *_ = sc.ray_cast(dg, Vector((v[0], v[1], 500)), Vector((0, 0, -1)))
            anchors[k] = (v[0], v[1], loc.z if hit else 0.0)
    cam, tgt = camera(S["keys"][0][3])
    n = max(2, round((S["t"][1] - S["t"][0]) * FPS))
    move(cam, tgt, [(1 + round(f * (n - 1)), c, t, l) for f, c, t, l in S["keys"]])
    sc.frame_start, sc.frame_end = 1, n
    # merge every static mesh into one object: much faster in EEVEE
    meshes = [o for o in bpy.data.objects if o.type == "MESH" and not o.get("keep")]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    if meshes:
        bpy.context.view_layer.objects.active = meshes[0]
        bpy.ops.object.convert(target="MESH")
        bpy.ops.object.join()
    ee = sc.eevee
    ee.taa_render_samples = 4
    ee.use_soft_shadows = False
    ee.shadow_cascade_size = "2048"
    for o in bpy.data.objects:
        if o.type == "LIGHT" and o.data.type == "SUN":
            o.data.shadow_cascade_max_distance = 140
            o.data.shadow_buffer_bias = 0.6
    return sc, cam, anchors, n


def track(sc, cam, anchors, n):
    out = {"fps": FPS, "w": W, "h": H, "frames": n, "anchors": {}}
    for k in anchors:
        out["anchors"][k] = []
    for f in range(1, n + 1):
        sc.frame_set(f)
        for k, v in anchors.items():
            if isinstance(v, dict):
                ob = bpy.data.objects[v["obj"]]
                p = ob.matrix_world @ Vector(v["off"])
                if "zfix" in v:
                    p.z = v["zfix"]
            else:
                p = Vector(v)
            a = world_to_camera_view(sc, cam, p)
            b = world_to_camera_view(sc, cam, p + Vector((0, 0, 1)))
            x, y = a.x * 1080, (1 - a.y) * 1920
            ppm = math.hypot((b.x - a.x) * 1080, (b.y - a.y) * 1920)
            out["anchors"][k].append([round(x, 1), round(y, 1), round(ppm, 2), round(a.z, 2)])
    return out


if __name__ == "__main__":
    sc, cam, anchors, n = setup(shot)
    json.dump(track(sc, cam, anchors, n), open(os.path.join(OUT, "track.json"), "w"))
    sc.render.image_settings.file_format = "JPEG"
    sc.render.image_settings.quality = 90
    if "--still" in opts:
        frames = [int(x) for x in opts["--still"].split(",")]
    else:
        frames = range(int(opts.get("--from", 1)), n + 1)
    import time
    t0 = time.time()
    for f in frames:
        path = os.path.join(OUT, f"f_{f:04d}.jpg")
        if "--still" not in opts and os.path.exists(path):
            continue
        sc.frame_set(f)
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)
        print(f"[{shot}] frame {f}/{n}  {time.time() - t0:.0f}s", flush=True)
    print(f"[{shot}] done", flush=True)

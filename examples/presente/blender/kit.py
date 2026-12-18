"""Blender kit for Presente: everything is modelled and textured in code. Procedural stone, rock, plaster, wood, mud
and thatch materials; noise-displaced terrain; a ruined Italian fort; volumetric fog; still renders with a depth map.
EEVEE, Blender 4.0."""
import bpy, bmesh, math, random, json, os
from mathutils import Vector, noise
from bpy_extras.object_utils import world_to_camera_view

W, H = 1152, 2016


def lin(h):
    h = h.lstrip("#")
    return tuple((c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))) + (1,)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
    try:
        sc.render.engine = "BLENDER_EEVEE"
    except TypeError as e:
        print(e)
    ee = sc.eevee
    ee.taa_render_samples = 48
    ee.use_gtao, ee.gtao_distance, ee.gtao_factor = True, 2.0, 1.2
    ee.use_bloom, ee.bloom_intensity, ee.bloom_threshold, ee.bloom_radius = True, 0.06, 0.9, 6.0
    ee.use_soft_shadows = True
    ee.shadow_cube_size, ee.shadow_cascade_size = "1024", "2048"
    ee.use_volumetric_lights, ee.use_volumetric_shadows = True, True
    ee.volumetric_start, ee.volumetric_end, ee.volumetric_tile_size, ee.volumetric_samples = 0.5, 400, "4", 96
    ee.use_ssr = True
    sc.view_settings.view_transform = "Filmic"
    sc.view_settings.look = "Medium High Contrast"
    sc.world = bpy.data.worlds.new("w")
    return sc


# ---------------------------------------------------------------- materials
def _nodes(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    return m, nt, nt.nodes, nt.links, nt.nodes["Principled BSDF"]


def mat(name, base, rough=0.85, var=0.25, scale=3.0, bump=0.3, bscale=12.0, brick=None, emit=None, spec=0.3, floor=False, squash=1.0):
    """A Principled material: base colour varied by noise, roughness, bump from noise (or a brick pattern)."""
    m, nt, N, L, P = _nodes(name)
    tc = N.new("ShaderNodeTexCoord")
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = scale; nz.inputs["Detail"].default_value = 8; nz.inputs["Roughness"].default_value = 0.6
    L.new(tc.outputs["Object"], nz.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB")
    c0 = lin(base); ramp.color_ramp.elements[0].color = tuple(c * (1 - var) for c in c0[:3]) + (1,)
    ramp.color_ramp.elements[1].color = tuple(min(1, c * (1 + var)) for c in c0[:3]) + (1,)
    L.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    col = ramp.outputs["Color"]
    bsrc = None
    if brick:
        br = N.new("ShaderNodeTexBrick")
        br.inputs["Scale"].default_value = brick; br.inputs["Mortar Size"].default_value = 0.025; br.inputs["Mortar Smooth"].default_value = 0.4
        br.offset = 0.5; br.squash = squash
        # bricks run along a wall's length (x or y) and stack up z, whichever way the wall faces
        sp = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Object"], sp.inputs[0])
        cb = N.new("ShaderNodeCombineXYZ")
        if floor:   # boards on a floor run along x and repeat across y
            L.new(sp.outputs["X"], cb.inputs["X"]); L.new(sp.outputs["Y"], cb.inputs["Y"])
        else:
            ad = N.new("ShaderNodeMath"); ad.operation = "ADD"; L.new(sp.outputs["X"], ad.inputs[0]); L.new(sp.outputs["Y"], ad.inputs[1])
            L.new(ad.outputs[0], cb.inputs["X"]); L.new(sp.outputs["Z"], cb.inputs["Y"])
        br.inputs["Color1"].default_value = (1, 1, 1, 1); br.inputs["Color2"].default_value = (0.7, 0.7, 0.7, 1); br.inputs["Mortar"].default_value = (0.25, 0.25, 0.25, 1)
        L.new(cb.outputs[0], br.inputs["Vector"])
        mix = N.new("ShaderNodeMixRGB"); mix.blend_type = "MULTIPLY"; mix.inputs["Fac"].default_value = 1
        L.new(col, mix.inputs[1]); L.new(br.outputs["Color"], mix.inputs[2]); col = mix.outputs[0]
        bsrc = br.outputs["Fac"]
    L.new(col, P.inputs["Base Color"])
    P.inputs["Roughness"].default_value = rough
    P.inputs["Specular IOR Level"].default_value = spec
    nb = N.new("ShaderNodeTexNoise"); nb.inputs["Scale"].default_value = bscale; nb.inputs["Detail"].default_value = 10
    L.new(tc.outputs["Object"], nb.inputs["Vector"])
    bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump
    if bsrc is not None:
        add = N.new("ShaderNodeMath"); add.operation = "ADD"
        mul = N.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = 0.3
        L.new(nb.outputs["Fac"], mul.inputs[0]); L.new(mul.outputs[0], add.inputs[0]); L.new(bsrc, add.inputs[1])
        L.new(add.outputs[0], bp.inputs["Height"])
    else:
        L.new(nb.outputs["Fac"], bp.inputs["Height"])
    L.new(bp.outputs["Normal"], P.inputs["Normal"])
    if emit:
        P.inputs["Emission Color"].default_value = lin(emit[0]); P.inputs["Emission Strength"].default_value = emit[1]
    return m


def land_mat(name="land", rock="#4f4a44", grass="#353b2b", strata="#6a6258"):
    """Terrain: grass where the ground is flat, rock on the steep faces, with banded strata up the cliffs and
    big blotches of colour so it reads from a kilometre away."""
    m, nt, N, L, P = _nodes(name)
    tc = N.new("ShaderNodeTexCoord"); geo = N.new("ShaderNodeNewGeometry")
    sep = N.new("ShaderNodeSeparateXYZ"); L.new(geo.outputs["Normal"], sep.inputs[0])
    # slope mask, broken up by noise so the grass line is ragged
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 0.08; nz.inputs["Detail"].default_value = 6
    L.new(tc.outputs["Object"], nz.inputs["Vector"])
    add = N.new("ShaderNodeMath"); add.operation = "ADD"; L.new(sep.outputs["Z"], add.inputs[0])
    sub = N.new("ShaderNodeMath"); sub.operation = "MULTIPLY_ADD"; sub.inputs[1].default_value = 0.3; sub.inputs[2].default_value = -0.15
    L.new(nz.outputs["Fac"], sub.inputs[0]); L.new(sub.outputs[0], add.inputs[1])
    mr = N.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = 0.72; mr.inputs["From Max"].default_value = 0.86
    L.new(add.outputs[0], mr.inputs["Value"])
    # rock colour: strata bands up the height, mottled
    wv = N.new("ShaderNodeTexWave"); wv.bands_direction = "Z"; wv.inputs["Scale"].default_value = 0.012
    wv.inputs["Distortion"].default_value = 2.5; wv.inputs["Detail"].default_value = 4
    L.new(tc.outputs["Object"], wv.inputs["Vector"])
    rr = N.new("ShaderNodeValToRGB"); rr.color_ramp.elements[0].color = lin(rock); rr.color_ramp.elements[1].color = lin(strata)
    L.new(wv.outputs["Fac"], rr.inputs["Fac"])
    big = N.new("ShaderNodeTexNoise"); big.inputs["Scale"].default_value = 0.01; big.inputs["Detail"].default_value = 5
    L.new(tc.outputs["Object"], big.inputs["Vector"])
    gr = N.new("ShaderNodeValToRGB"); c = lin(grass)
    gr.color_ramp.elements[0].color = tuple(x * 0.6 for x in c[:3]) + (1,); gr.color_ramp.elements[1].color = tuple(min(1, x * 1.5) for x in c[:3]) + (1,)
    L.new(big.outputs["Fac"], gr.inputs["Fac"])
    mx = N.new("ShaderNodeMixRGB"); L.new(mr.outputs["Result"], mx.inputs["Fac"]); L.new(rr.outputs["Color"], mx.inputs[1]); L.new(gr.outputs["Color"], mx.inputs[2])
    L.new(mx.outputs[0], P.inputs["Base Color"])
    P.inputs["Roughness"].default_value = 0.92; P.inputs["Specular IOR Level"].default_value = 0.2
    nb = N.new("ShaderNodeTexNoise"); nb.inputs["Scale"].default_value = 1.5; nb.inputs["Detail"].default_value = 12
    L.new(tc.outputs["Object"], nb.inputs["Vector"])
    bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = 0.6
    L.new(nb.outputs["Fac"], bp.inputs["Height"]); L.new(bp.outputs["Normal"], P.inputs["Normal"])
    return m


def glow(name, col, strength):
    m, nt, N, L, P = _nodes(name)
    P.inputs["Base Color"].default_value = lin(col)
    P.inputs["Emission Color"].default_value = lin(col); P.inputs["Emission Strength"].default_value = strength
    return m


def M():
    """The film's palette of materials (made once per scene)."""
    return {
        "stone": mat("stone", "#6b6660", 0.9, 0.3, 2.0, 0.6, 9.0, brick=3.0),
        "stone_dark": mat("stone_dark", "#4a4744", 0.9, 0.35, 2.5, 0.7, 9.0, brick=3.5),
        "rock": mat("rock", "#4e4a45", 0.95, 0.4, 0.8, 0.9, 4.0),
        "grass": mat("grass", "#3c4230", 0.95, 0.35, 1.2, 0.4, 20.0),
        "mud": mat("mud", "#3a2e24", 0.45, 0.3, 1.5, 0.3, 8.0, spec=0.6),
        "path": mat("path", "#5f5850", 0.8, 0.35, 2.0, 0.6, 10.0),
        "plaster": mat("plaster", "#8c8270", 0.9, 0.3, 1.2, 0.25, 3.0),
        "wood": mat("wood", "#4a3424", 0.75, 0.35, 6.0, 0.25, 40.0),
        "wood_dark": mat("wood_dark", "#2e2018", 0.7, 0.3, 6.0, 0.25, 40.0),
        "iron": mat("iron", "#2a2522", 0.6, 0.4, 8.0, 0.4, 30.0, spec=0.5),
        "thatch": mat("thatch", "#6e5a3a", 0.95, 0.4, 14.0, 1.0, 60.0),
        "mudwall": mat("mudwall", "#6a5038", 0.95, 0.35, 2.0, 0.4, 8.0),
        "cobble": mat("cobble", "#4c4844", 0.35, 0.35, 2.5, 0.7, 6.0, brick=6.0, spec=0.7),
        "paper": mat("paper", "#cdbf9c", 0.9, 0.12, 4.0, 0.05, 20.0),
        "leather": mat("leather", "#3a2216", 0.6, 0.3, 5.0, 0.2, 30.0),
        "leaf": mat("leaf", "#2c3226", 0.9, 0.4, 3.0, 0.4, 10.0),
        "planks": mat("planks", "#3c2c20", 0.7, 0.3, 5.0, 0.08, 30.0, brick=1.2, floor=True, squash=0.15),
        "wallpaint": mat("wallpaint", "#7e7462", 0.92, 0.35, 0.9, 0.2, 4.0),
        "dado": mat("dado", "#3e4a40", 0.8, 0.3, 1.5, 0.2, 6.0),
        "cloth": mat("cloth", "#2a2c30", 0.95, 0.25, 6.0, 0.2, 40.0),
        "brass": mat("brass", "#8a6a30", 0.35, 0.2, 6.0, 0.1, 30.0, spec=0.8),
        "glass": glow("glassdark", "#101418", 0.0),
    }


# ---------------------------------------------------------------- geometry
def obj(name, me, m=None):
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if m:
        o.data.materials.append(m)
    return o


def box(name, loc, size, m, rot=(0, 0, 0), bevel=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = obj(name, me, m); o.location = loc; o.rotation_euler = rot
    if bevel:
        b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 2
    return o


def cyl(name, loc, r, h, m, n=24, r2=None, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = obj(name, me, m); o.location = loc; o.rotation_euler = rot
    return o


def sphere(name, loc, r, m, scale=(1, 1, 1)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=r)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = obj(name, me, m); o.location = loc; o.scale = scale
    return o


def roughen(o, amt=0.15, scale=1.5, sub=2):
    """Subdivide and push vertices along noise: broken stone, rock, ruins."""
    s = o.modifiers.new("s", "SUBSURF"); s.levels = sub; s.render_levels = sub; s.subdivision_type = "SIMPLE"
    t = bpy.data.textures.new(o.name + "_n", "CLOUDS"); t.noise_scale = scale; t.noise_depth = 3
    d = o.modifiers.new("d", "DISPLACE"); d.texture = t; d.strength = amt; d.texture_coords = "GLOBAL"; d.mid_level = 0.5
    return o


def terrain(name, size, res, hfun, m, centre=(0, 0), power=1.0):
    """A height field in world coordinates: hfun(x, y) -> z, over a size[0] x size[1] grid around centre. With
    power > 1 the grid is packed densely near the centre and spreads out towards the edges."""
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=res[0], y_segments=res[1], size=1.0)
    for v in bm.verts:
        u, w = v.co.x, v.co.y
        x = centre[0] + math.copysign(abs(u) ** power, u) * size[0] / 2
        y = centre[1] + math.copysign(abs(w) ** power, w) * size[1] / 2
        v.co = Vector((x, y, hfun(x, y)))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons:
        p.use_smooth = True
    return obj(name, me, m)


def fbm(x, y, oct=5, s=1.0, seed=0):
    return noise.fractal(Vector((x * s + seed * 13.1, y * s - seed * 7.7, seed * 3.3)), 0.5, 2.0, oct, noise_basis="PERLIN_ORIGINAL")


def ridged(x, y, s=1.0, seed=0):
    return noise.ridged_multi_fractal(Vector((x * s + seed, y * s, seed * 2.0)), 1.0, 2.1, 6, 1.0, 2.0, noise_basis="PERLIN_ORIGINAL")


def wall(name, a, b, h, th, m, crenel=True, broken=0.0, seed=0, z0=0.0):
    """A stone curtain wall from a to b (x, y), with merlons on top; `broken` knocks gaps into the top."""
    a, b = Vector((a[0], a[1], 0)), Vector((b[0], b[1], 0))
    d = b - a; L = d.length; ang = math.atan2(d.y, d.x); mid = (a + b) / 2
    o = box(name, (mid.x, mid.y, z0 + h / 2), (L, th, h), m, (0, 0, ang))
    roughen(o, 0.06, 3.0, 2)
    random.seed(seed)
    if crenel:
        n = int(L / 1.6)
        for i in range(n):
            if broken and random.random() < broken:
                continue
            p = a + d * ((i + 0.5) / n)
            mo = box(f"{name}_m{i}", (p.x, p.y, z0 + h + 0.45), (0.9, th * 1.05, 0.9), m, (0, 0, ang))
            roughen(mo, 0.05, 3.0, 1)
    return o


def tower(name, loc, r, h, m, crenel=True, z0=0.0):
    o = cyl(name, (loc[0], loc[1], z0 + h / 2), r, h, m, 40, r * 0.94)
    roughen(o, 0.07, 3.0, 2)
    if crenel:
        n = int(2 * math.pi * r / 1.4)
        for i in range(n):
            if i % 2:
                continue
            a = 2 * math.pi * i / n
            box(f"{name}_m{i}", (loc[0] + math.cos(a) * r * 0.95, loc[1] + math.sin(a) * r * 0.95, z0 + h + 0.4), (0.8, 0.6, 0.8), m, (0, 0, a))
    return o


def lamp(name, loc, col, power, radius=0.05, kind="POINT", shadow=True):
    ld = bpy.data.lights.new(name, kind); ld.energy = power; ld.color = lin(col)[:3]
    if kind != "SUN":
        ld.shadow_soft_size = radius
    ld.use_shadow = shadow
    o = bpy.data.objects.new(name, ld); bpy.context.scene.collection.objects.link(o); o.location = loc
    return o


def sun(name, rot, col, strength, angle=0.02):
    o = lamp(name, (0, 0, 50), col, strength, kind="SUN"); o.rotation_euler = [math.radians(r) for r in rot]; o.data.angle = angle
    return o


def sky(top, horizon, strength=1.0, fog=0.0, fogcol="#8a9098", aniso=0.3, clouds=0.0, cloudcol="#1a2030"):
    """A gradient sky plus, optionally, a layer of torn clouds and volumetric fog filling the world."""
    w = bpy.context.scene.world; w.use_nodes = True
    nt = w.node_tree; N, L = nt.nodes, nt.links
    bg = N["Background"]
    tc = N.new("ShaderNodeTexCoord"); sep = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Generated"], sep.inputs[0])
    # Generated z on the world is the view direction's height
    mr = N.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = 0.45; mr.inputs["From Max"].default_value = 0.85
    L.new(sep.outputs["Z"], mr.inputs["Value"])
    ramp = N.new("ShaderNodeValToRGB"); ramp.color_ramp.elements[0].color = lin(horizon); ramp.color_ramp.elements[1].color = lin(top)
    L.new(mr.outputs["Result"], ramp.inputs["Fac"])
    col = ramp.outputs["Color"]
    if clouds:
        # stretch the noise sideways so the clouds lie in long torn bands
        mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.2, 1.2, 4.5)
        L.new(tc.outputs["Generated"], mp.inputs["Vector"])
        cn = N.new("ShaderNodeTexNoise"); cn.inputs["Scale"].default_value = 2.6; cn.inputs["Detail"].default_value = 12; cn.inputs["Roughness"].default_value = 0.62
        L.new(mp.outputs["Vector"], cn.inputs["Vector"])
        cr = N.new("ShaderNodeMapRange"); cr.inputs["From Min"].default_value = 0.42; cr.inputs["From Max"].default_value = 0.68; cr.inputs["To Max"].default_value = clouds
        L.new(cn.outputs["Fac"], cr.inputs["Value"])
        mx = N.new("ShaderNodeMixRGB"); L.new(cr.outputs["Result"], mx.inputs["Fac"]); L.new(col, mx.inputs[1]); mx.inputs[2].default_value = lin(cloudcol)
        col = mx.outputs[0]
    L.new(col, bg.inputs["Color"])
    bg.inputs["Strength"].default_value = strength
    if fog:
        vs = N.new("ShaderNodeVolumePrincipled"); vs.inputs["Density"].default_value = fog; vs.inputs["Color"].default_value = lin(fogcol); vs.inputs["Anisotropy"].default_value = aniso
        L.new(vs.outputs[0], N["World Output"].inputs["Volume"])


def fogbox(name, loc, size, density, col="#9aa0a8", noise_scale=0.6):
    """A block of patchy fog: density driven by noise, so it drifts in banks."""
    o = box(name, loc, size, None)
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links
    N.remove(N["Principled BSDF"])
    vs = N.new("ShaderNodeVolumePrincipled"); vs.inputs["Color"].default_value = lin(col)
    tc = N.new("ShaderNodeTexCoord"); nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = noise_scale; nz.inputs["Detail"].default_value = 4
    L.new(tc.outputs["Object"], nz.inputs["Vector"])
    mr = N.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = 0.42; mr.inputs["From Max"].default_value = 0.7; mr.inputs["To Max"].default_value = density
    L.new(nz.outputs["Fac"], mr.inputs["Value"]); L.new(mr.outputs["Result"], vs.inputs["Density"])
    L.new(vs.outputs[0], N["Material Output"].inputs["Volume"])
    o.data.materials.append(m)
    return o


def exposure(v):
    bpy.context.scene.view_settings.exposure = v


def camera(loc, look, lens=35):
    cd = bpy.data.cameras.new("cam"); cd.lens = lens; cd.sensor_fit = "VERTICAL"; cd.sensor_height = 24; cd.clip_end = 2000
    c = bpy.data.objects.new("cam", cd); bpy.context.scene.collection.objects.link(c); c.location = loc
    d = Vector(look) - Vector(loc); c.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = c
    return c


# ---------------------------------------------------------------- render a still and its depth
def render(out, name, anchors=None, near=1.0, far=120.0, fg=None, anchors_only=False):
    """Writes <out>/<name>.jpg, <out>/<name>_d.png (white = near) and <out>/<name>.json (anchor screen
    positions as fractions of the image, and pixels per metre at each, at W x H)."""
    sc = bpy.context.scene; cam = sc.camera
    os.makedirs(out, exist_ok=True)
    vl = sc.view_layers[0]; vl.use_pass_mist = True
    sc.world.mist_settings.start = near; sc.world.mist_settings.depth = far; sc.world.mist_settings.falloff = "QUADRATIC"
    sc.use_nodes = True; nt = sc.node_tree; N, L = nt.nodes, nt.links
    for n in list(N):
        N.remove(n)
    rl = N.new("CompositorNodeRLayers"); comp = N.new("CompositorNodeComposite"); L.new(rl.outputs["Image"], comp.inputs["Image"])
    inv = N.new("CompositorNodeInvert"); L.new(rl.outputs["Mist"], inv.inputs["Color"])
    fo = N.new("CompositorNodeOutputFile"); fo.base_path = out; fo.format.file_format = "PNG"; fo.format.color_mode = "BW"; fo.format.color_depth = "8"
    fo.file_slots[0].path = name + "_d"
    L.new(inv.outputs["Color"], fo.inputs[0])
    sc.render.image_settings.file_format = "JPEG"; sc.render.image_settings.quality = 92
    sc.render.filepath = os.path.join(out, name + ".jpg")
    bpy.context.view_layer.update()   # the camera's matrix must be current before projecting anchors
    meta = {"anchors": {}}
    for k, p in (anchors or {}).items():
        a = world_to_camera_view(sc, cam, Vector(p)); b = world_to_camera_view(sc, cam, Vector(p) + Vector((0, 0, 1)))
        meta["anchors"][k] = [round(a.x, 4), round(1 - a.y, 4), round(math.hypot((b.x - a.x) * W, (b.y - a.y) * H), 2)]
    json.dump(meta, open(os.path.join(out, name + ".json"), "w"))
    if anchors_only:
        print("anchors", name, meta["anchors"], flush=True)
        return
    bpy.ops.render.render(write_still=True)
    # the file output node appends the frame number
    for f in os.listdir(out):
        if f.startswith(name + "_d") and f[len(name) + 2:-4].isdigit() and f.endswith(".png"):
            os.replace(os.path.join(out, f), os.path.join(out, name + "_d.png"))
    if fg:
        # the foreground: only the objects named by prefix in fg, on a transparent film, so the cast can stand behind them
        for o in sc.objects:
            if o.type == "MESH" and not o.hide_viewport:
                o.hide_render = not any(o.name.startswith(p) for p in fg)
        sc.render.film_transparent = True; sc.use_nodes = False
        wt = sc.world.node_tree   # no world fog in the foreground layer, or it fills the transparent film
        for l in list(wt.links):
            if l.to_node.type == "OUTPUT_WORLD" and l.to_socket.name == "Volume":
                wt.links.remove(l)
        sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"
        sc.render.filepath = os.path.join(out, name + "_fg.png")
        bpy.ops.render.render(write_still=True)
    print("rendered", name, flush=True)

"""Shared Blender kit for the Sheba film: cel-shaded toon materials, inverted-hull ink outlines,
gradient skies, simple primitives and eased camera moves. EEVEE only (Shader to RGB)."""
import bpy, bmesh, math, random
from mathutils import Vector, Euler

INK = (0.07, 0.05, 0.06, 1)


def hexc(h, a=1.0):
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (*lin, a)


def reset(res=(1080, 1920), fps=24):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.curves):
        for b in list(coll):
            if b.users == 0:
                coll.remove(b)
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    sc.render.fps = fps
    try:
        sc.render.engine = "BLENDER_EEVEE"
    except TypeError as e:
        print(e)
    ee = sc.eevee
    ee.taa_render_samples = 16
    ee.use_gtao = True
    ee.gtao_distance = 1.5
    ee.use_bloom = True
    ee.bloom_intensity = 0.04
    ee.bloom_threshold = 1.2
    ee.use_soft_shadows = True
    ee.shadow_cube_size = "1024"
    ee.shadow_cascade_size = "2048"
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.render.film_transparent = False
    sc.render.image_settings.file_format = "JPEG"
    sc.render.image_settings.quality = 92
    return sc


_mats = {}


def toon(name, lit, shade=None, steps=(0.42,), rim=None, emit=0.0):
    """Two-tone (or more) cel material: Diffuse -> Shader to RGB -> constant ramp -> lit/shade colours.
    Colours are hex. emit>0 adds a self-lit floor so shade never goes fully dark."""
    key = (name, lit, shade, steps, rim, emit)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    dif = nt.nodes.new("ShaderNodeBsdfDiffuse")
    dif.inputs[0].default_value = (1, 1, 1, 1)
    s2r = nt.nodes.new("ShaderNodeShaderToRGB")
    bw = nt.nodes.new("ShaderNodeRGBToBW")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(dif.outputs[0], s2r.inputs[0])
    nt.links.new(s2r.outputs[0], bw.inputs[0])
    nt.links.new(bw.outputs[0], ramp.inputs[0])
    ramp.color_ramp.interpolation = "CONSTANT"
    shade = shade or lit
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, hexc(shade)
    el[1].position, el[1].color = steps[0], hexc(lit)
    for s in steps[1:]:
        e = el.new(s)
        e.color = tuple(min(1, c * 1.25) for c in hexc(lit)[:3]) + (1,)
    col = ramp.outputs[0]
    if rim:
        # Fresnel rim in a light colour, added on top
        fr = nt.nodes.new("ShaderNodeLayerWeight")
        fr.inputs[0].default_value = 0.25
        rr = nt.nodes.new("ShaderNodeValToRGB")
        rr.color_ramp.interpolation = "CONSTANT"
        rr.color_ramp.elements[0].color = (0, 0, 0, 1)
        rr.color_ramp.elements[1].position = 0.72
        rr.color_ramp.elements[1].color = hexc(rim)
        nt.links.new(fr.outputs["Facing"], rr.inputs[0])
        mix = nt.nodes.new("ShaderNodeMixRGB")
        mix.blend_type = "ADD"
        mix.inputs[0].default_value = 0.6
        nt.links.new(col, mix.inputs[1])
        nt.links.new(rr.outputs[0], mix.inputs[2])
        col = mix.outputs[0]
    nt.links.new(col, em.inputs[0])
    em.inputs[1].default_value = 1.0 + emit
    nt.links.new(em.outputs[0], out.inputs[0])
    _mats[key] = m
    return m


def glow(name, color, strength=4.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs[0].default_value = hexc(color)
    em.inputs[1].default_value = strength
    nt.links.new(em.outputs[0], out.inputs[0])
    return m


def ink_mat():
    if "INK" in bpy.data.materials:
        return bpy.data.materials["INK"]
    m = bpy.data.materials.new("INK")
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs[0].default_value = INK
    nt.links.new(em.outputs[0], out.inputs[0])
    m.use_backface_culling = True
    return m


INK_SCALE = [1.0]


def outline(ob, w=0.03):
    """Inverted-hull ink line."""
    if ob.type != "MESH":
        return ob
    w *= INK_SCALE[0]
    ob.data.materials.append(ink_mat())
    mod = ob.modifiers.new("ink", "SOLIDIFY")
    mod.thickness = -w
    mod.use_flip_normals = True
    mod.use_rim = False
    mod.material_offset = len(ob.data.materials) - 1
    mod.offset = 1.0
    return ob


def put(ob, mat, ink=0.03, smooth=False, bevel=0.0):
    if mat is not None:
        ob.data.materials.clear()
        ob.data.materials.append(mat)
    if bevel:
        b = ob.modifiers.new("bev", "BEVEL")
        b.width = bevel
        b.segments = 2
    if smooth:
        for p in ob.data.polygons:
            p.use_smooth = True
    if ink:
        outline(ob, ink)
    return ob


def box(loc, size, mat, ink=0.03, rot=(0, 0, 0), bevel=0.0, name=None):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    ob = bpy.context.object
    ob.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    if name:
        ob.name = name
    return put(ob, mat, ink, bevel=bevel)


def cyl(loc, r, h, mat, ink=0.03, verts=24, rot=(0, 0, 0), r2=None, smooth=True, name=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=h, location=loc, rotation=rot)
    ob = bpy.context.object
    if name:
        ob.name = name
    return put(ob, mat, ink, smooth=smooth)


def sphere(loc, r, mat, ink=0.03, scale=(1, 1, 1), seg=24, name=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc)
    ob = bpy.context.object
    ob.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    if name:
        ob.name = name
    return put(ob, mat, ink, smooth=True)


def ground(mat, size=400, z=0.0, noise=0.0, seed=1, sub=120, name="ground", hills=()):
    """A large plane; optional low-frequency noise and gaussian hills [(x, y, r, h)]."""
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=sub, y_subdivisions=sub, size=size, location=(0, 0, z))
    ob = bpy.context.object
    ob.name = name
    rnd = random.Random(seed)
    ph = [rnd.uniform(0, 6.28) for _ in range(6)]
    for v in ob.data.vertices:
        x, y = v.co.x, v.co.y
        h = 0.0
        if noise:
            h += noise * (math.sin(x * 0.05 + ph[0]) * math.cos(y * 0.043 + ph[1]) + 0.5 * math.sin(x * 0.13 + y * 0.09 + ph[2]))
        for hx, hy, hr, hh in hills:
            d2 = ((x - hx) ** 2 + (y - hy) ** 2) / (hr * hr)
            h += hh * math.exp(-d2)
        v.co.z += h
    for p in ob.data.polygons:
        p.use_smooth = True
    ob.data.materials.append(mat)
    return ob


def sky(top, horizon, strength=1.0, sun_dir=None, sun_col=None, sun_size=0.03, ambient="#202030", amb_strength=1.0):
    """Gradient world: horizon -> top by view elevation; optional bright sun disc."""
    w = bpy.context.scene.world or bpy.data.worlds.new("W")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    half = nt.nodes.new("ShaderNodeMapRange")
    half.inputs[1].default_value = -1
    half.inputs[2].default_value = 1
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs[2], half.inputs[0])
    nt.links.new(half.outputs[0], ramp.inputs[0])
    ramp.color_ramp.elements[0].position = 0.5
    ramp.color_ramp.elements[0].color = hexc(horizon)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = hexc(top)
    col = ramp.outputs[0]
    if sun_dir:
        d = Vector(sun_dir).normalized()
        dot = nt.nodes.new("ShaderNodeVectorMath")
        dot.operation = "DOT_PRODUCT"
        dot.inputs[1].default_value = d
        nt.links.new(tc.outputs["Generated"], dot.inputs[0])
        # Generated coords for world are direction-like; disc via smooth threshold
        sr = nt.nodes.new("ShaderNodeMapRange")
        sr.inputs[1].default_value = 1 - sun_size * 1.6
        sr.inputs[2].default_value = 1 - sun_size
        nt.links.new(dot.outputs["Value"], sr.inputs[0])
        mix = nt.nodes.new("ShaderNodeMixRGB")
        nt.links.new(sr.outputs[0], mix.inputs[0])
        nt.links.new(col, mix.inputs[1])
        mix.inputs[2].default_value = hexc(sun_col or "#fff2c0")
        col = mix.outputs[0]
    nt.links.new(col, bg.inputs[0])
    bg.inputs[1].default_value = strength
    # lighting sees a dim ambient; only the camera sees the painted sky
    amb = nt.nodes.new("ShaderNodeBackground")
    amb.inputs[0].default_value = hexc(ambient)
    amb.inputs[1].default_value = amb_strength
    lp = nt.nodes.new("ShaderNodeLightPath")
    mixs = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(lp.outputs["Is Camera Ray"], mixs.inputs[0])
    nt.links.new(amb.outputs[0], mixs.inputs[1])
    nt.links.new(bg.outputs[0], mixs.inputs[2])
    nt.links.new(mixs.outputs[0], out.inputs[0])
    return w


def sun(rot_deg, energy=3.0, color="#ffffff", angle=2.0):
    bpy.ops.object.light_add(type="SUN", rotation=tuple(math.radians(a) for a in rot_deg))
    s = bpy.context.object
    s.data.energy = energy
    s.data.color = hexc(color)[:3]
    s.data.angle = math.radians(angle)
    return s


def point(loc, energy, color="#ffb060", radius=0.2):
    bpy.ops.object.light_add(type="POINT", location=loc)
    p = bpy.context.object
    p.data.energy = energy
    p.data.color = hexc(color)[:3]
    p.data.shadow_soft_size = radius
    return p


def camera(lens=35):
    bpy.ops.object.camera_add()
    c = bpy.context.object
    c.data.lens = lens
    c.data.clip_end = 2000
    bpy.context.scene.camera = c
    tgt = bpy.data.objects.new("cam_target", None)
    bpy.context.scene.collection.objects.link(tgt)
    con = c.constraints.new("TRACK_TO")
    con.target = tgt
    con.track_axis = "TRACK_NEGATIVE_Z"
    con.up_axis = "UP_Y"
    return c, tgt


def move(cam, tgt, keys, ease="SINE"):
    """keys: [(frame, cam_loc, target_loc, lens)] -> eased keyframes."""
    for f, cl, tl, lens in keys:
        cam.location = cl
        cam.keyframe_insert("location", frame=f)
        tgt.location = tl
        tgt.keyframe_insert("location", frame=f)
        if lens:
            cam.data.lens = lens
            cam.data.keyframe_insert("lens", frame=f)
    for ob in (cam, tgt, cam.data):
        ad = ob.animation_data
        if ad and ad.action:
            for fc in ad.action.fcurves:
                for k in fc.keyframe_points:
                    k.interpolation = ease
                    k.easing = "EASE_IN_OUT"
    sc = bpy.context.scene
    sc.frame_start = keys[0][0]
    sc.frame_end = keys[-1][0]


def scatter(fn, n, area, seed=3, avoid=()):
    rnd = random.Random(seed)
    out = []
    x0, x1, y0, y1 = area
    tries = 0
    while len(out) < n and tries < n * 50:
        tries += 1
        x, y = rnd.uniform(x0, x1), rnd.uniform(y0, y1)
        if any((x - ax) ** 2 + (y - ay) ** 2 < ar * ar for ax, ay, ar in avoid):
            continue
        out.append(fn(x, y, rnd))
    return out


def sun_to(direction, energy=5.0, color="#ffffff", angle=2.0):
    """A sun whose light travels along `direction` (x, y, z with z < 0 = downward)."""
    d = Vector(direction).normalized()
    bpy.ops.object.light_add(type="SUN")
    s = bpy.context.object
    s.rotation_euler = (-d).to_track_quat("Z", "Y").to_euler()
    s.data.energy = energy
    s.data.color = hexc(color)[:3]
    s.data.angle = math.radians(angle)
    return s

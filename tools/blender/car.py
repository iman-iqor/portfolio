"""Builds the VeriClaim car in Blender: X forward, Z up, metres. Run inside Blender.
Every body part gets a "Crash" shape key made by one function, so all parts bend together."""
import math, os
import bpy, bmesh
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

SCENE = "VeriClaim Car"
AXLE, HUB, TRACK, RADIUS = 1.38, 0.4, 0.765, 0.4

# ---------------------------------------------------------------- scene
old = bpy.data.scenes.get(SCENE)
scene = bpy.data.scenes.new(SCENE + " new")
bpy.context.window.scene = scene
if old:
    for o in list(old.objects):
        bpy.data.objects.remove(o)
    bpy.data.scenes.remove(old)
bpy.data.orphans_purge(do_recursive=True)
scene.name = SCENE

def material(name, color, metal, rough, emit=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    b.inputs["Emission Color"].default_value = (*color, 1)
    b.inputs["Emission Strength"].default_value = emit
    m.diffuse_color = (*color, 1)
    return m

PAINT = material("Paint", (0.10, 0.135, 0.155), 0.8, 0.24)
GLASS = material("Glass", (0.006, 0.008, 0.01), 0.3, 0.04)
BLACK = material("Black", (0.008, 0.009, 0.01), 0.0, 0.5)
CHROME = material("Chrome", (0.6, 0.64, 0.67), 1.0, 0.16)
TYRE = material("Tyre", (0.012, 0.012, 0.013), 0.0, 0.75)
RIM = material("Rim", (0.32, 0.35, 0.37), 1.0, 0.25)
WHITE = material("LampWhite", (0.85, 0.94, 1.0), 0.0, 0.3, 6)
RED = material("LampRed", (1.0, 0.03, 0.02), 0.0, 0.3, 4)

def obj(name, verts, faces, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.validate()
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    if smooth:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    return o

def activate(o):
    bpy.context.view_layer.update()
    for x in scene.objects:
        x.select_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active = o

def apply(o):
    activate(o)
    for m in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)

# ---------------------------------------------------------------- body
def curve(*pts):
    """Smooth monotone curve through points."""
    n = len(pts)
    d = [(pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]) for i in range(n - 1)]
    m = [d[0]] + [0 if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) for i in range(1, n - 1)] + [d[-1]]
    def f(x):
        x = max(pts[0][0], min(pts[-1][0], x))
        i = next((k for k in range(n - 1) if x <= pts[k + 1][0]), n - 2)
        h = pts[i + 1][0] - pts[i][0]
        t = (x - pts[i][0]) / h
        return ((2*t**3 - 3*t*t + 1) * pts[i][1] + (t**3 - 2*t*t + t) * h * m[i]
                + (3*t*t - 2*t**3) * pts[i + 1][1] + (t**3 - t*t) * h * m[i + 1])
    return f

top = curve((-2.22, 0.86), (-2.1, 0.975), (-1.85, 1.0), (-1.55, 1.07), (-0.85, 1.34), (-0.3, 1.42), (0.2, 1.38), (1.02, 0.985), (1.5, 0.93), (1.95, 0.81), (2.15, 0.69), (2.22, 0.60))
belt = curve((-2.22, 0.80), (-2.05, 0.91), (-1.4, 0.93), (-0.5, 0.88), (0.5, 0.875), (1.35, 0.895), (1.9, 0.755), (2.15, 0.63), (2.22, 0.55))
floor = curve((-2.22, 0.40), (-2.05, 0.25), (-1.7, 0.19), (1.8, 0.17), (2.05, 0.19), (2.22, 0.26))
wide = curve((-2.22, 0.74), (-2.05, 0.86), (-1.4, 0.92), (-0.3, 0.88), (0.6, 0.88), (1.4, 0.92), (1.85, 0.89), (2.08, 0.77), (2.22, 0.56))

def section(x):
    w, b, f, t = wide(x), belt(x), floor(x), top(x)
    k = max(0, min(1, (t - b - 0.08) / 0.42))
    ry, rz = w * 0.72 * (1 - k) + 0.57 * k, b + (t - b) * (0.80 + 0.12 * k)
    side = [(0, f), (w * 0.6, f), (w * 0.93, f + 0.015), (w * 0.985, f + 0.10), (w * 0.965, f + (b - f) * 0.45),
            (w, b - 0.085), (w * 0.955, b - 0.01), (w * 0.955 * 0.6 + ry * 0.4, b * 0.62 + rz * 0.38 ), (ry * 1.02, rz), (ry * 0.62, t - 0.012 * k), (0, t)]
    return side + [(-y, z) for y, z in side[-2:0:-1]]

xs = [-2.22, -2.17, -2.05, -1.9, -1.7, -1.5, -1.25, -1.0, -0.75, -0.5, -0.25, 0.0, 0.18, 0.35, 0.55, 0.75, 0.92, 1.04, 1.2, 1.4, 1.6, 1.8, 1.95, 2.08, 2.17, 2.22]
verts, faces = [], []
rings = [[Vector((x, y, z)) for y, z in section(x)] for x in xs]
def shrink(r, dx, s):
    c = sum(r, Vector()) / len(r)
    return [Vector((p.x + dx, c.y + (p.y - c.y) * s, c.z + (p.z - c.z) * s)) for p in r]
rings = [shrink(rings[0], -0.012, 0.75)] + rings + [shrink(rings[-1], 0.012, 0.75)]
n = len(rings[0])
for r in rings:
    verts += r
for i in range(len(rings) - 1):
    for j in range(n):
        a, b2 = i * n + j, i * n + (j + 1) % n
        faces.append((a, a + n, b2 + n, b2))
last = (len(rings) - 1) * n
faces += [tuple(range(n)), tuple(reversed(range(last, last + n)))]
body = obj("Body", verts, faces, PAINT)
bm = bmesh.new(); bm.from_mesh(body.data)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
crease = bm.edges.layers.float.get("crease_edge") or bm.edges.layers.float.new("crease_edge")
for e in bm.edges:   # keep the shoulder line crisp
    a, b2 = e.verts[0].index, e.verts[1].index
    if abs(a - b2) == n and a % n in (5, n - 5):
        e[crease] = 0.55
bm.to_mesh(body.data); bm.free()
fine_body = body.copy(); fine_body.data = body.data.copy(); scene.collection.objects.link(fine_body)
for o, level in ((body, 2), (fine_body, 4)):
    o.modifiers.new("Sub", "SUBSURF").levels = level
    apply(o)
    for v in o.data.vertices:   # swollen wheel arches
        x, y, z = v.co
        if abs(y) > 0.55:
            for ax in (-AXLE, AXLE):
                d = math.hypot(x - ax, z - HUB)
                v.co.y += math.copysign(0.028 * math.exp(-((d - 0.44) / 0.15) ** 2), y)

def shell(o):
    bm = bmesh.new(); bm.from_mesh(o.data)
    t = BVHTree.FromBMesh(bm); bm.free()
    return t
skin = shell(fine_body)      # what the details are projected on, smoother than the body itself
bpy.data.objects.remove(fine_body)

def cut(center, r, y0, y1):
    bpy.ops.mesh.primitive_cylinder_add(vertices=72, radius=r, depth=abs(y1 - y0), location=(center, (y0 + y1) / 2, HUB), rotation=(math.pi / 2, 0, 0))
    c = bpy.context.object
    c.data.materials.append(BLACK)
    m = body.modifiers.new("Arch", "BOOLEAN")
    m.operation, m.solver, m.object = "DIFFERENCE", "EXACT", c
    m.material_mode = "TRANSFER"
    apply(body)
    bpy.data.objects.remove(c)
for ax in (-AXLE, AXLE):
    for s in (-1, 1):
        cut(ax, 0.452, s * 0.56, s * 1.3)
activate(body)
bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))

# ---------------------------------------------------------------- things laid on the skin
DIRS = {"front": Vector((-1, 0, 0)), "back": Vector((1, 0, 0)), "left": Vector((0, -1, 0)), "right": Vector((0, 1, 0)), "top": Vector((0, 0, -1))}
def lay(view, a, b, lift):
    """front/back: a=y b=z. left/right: a=x b=z. top: a=x b=y."""
    d = DIRS[view]
    at = Vector((0, a, b)) if view in ("front", "back") else Vector((a, 0, b)) if view in ("left", "right") else Vector((a, b, 0))
    p, nor, _, _ = skin.ray_cast(at - d * 5, d)
    if p is None:
        p, nor, _, _ = skin.find_nearest(at - d * 1.5)
    if nor.dot(d) > 0:
        nor = -nor
    return p + nor * lift

def patch(name, view, corners, mat, nu=24, nv=12, lift=0.004, bend=0.0):
    """A four sided piece: corners go around. The rim lies almost on the body, so its edge stays straight."""
    c = [Vector(p) for p in corners]
    vs, fs = [], []
    for i in range(nu + 1):
        for j in range(nv + 1):
            u, v = i / nu, j / nv
            p = (c[0] * (1 - u) + c[1] * u) * (1 - v) + (c[3] * (1 - u) + c[2] * u) * v
            p.y += bend * 4 * u * (1 - u) * v
            rim = i in (0, nu) or j in (0, nv)
            vs.append(lay(view, p.x, p.y, 0.0025 if rim else lift))
    for i in range(nu):
        for j in range(nv):
            a = i * (nv + 1) + j
            fs.append((a, a + nv + 1, a + nv + 2, a + 1))
    return up(obj(name, vs, fs, mat))

def up(o):
    """Turn the faces away from the car."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    for f in bm.faces:
        c = f.calc_center_median()
        p, nor, _, _ = skin.find_nearest(c)
        if f.normal.dot(nor) < 0:
            f.normal_flip()
    bm.to_mesh(o.data); bm.free()
    return o

def line(name, view, pts, width, mat, lift=0.003, closed=False, step=0.05):
    """A narrow raised strip along a path, such as a door gap or a chrome trim."""
    path, P = [], [Vector(p) for p in pts] + ([Vector(pts[0])] if closed else [])
    for a, b in zip(P, P[1:]):
        k = max(1, round((b - a).length / step))
        path += [a.lerp(b, i / k) for i in range(k)]
    if not closed:
        path.append(P[-1])
    m, vs, fs = len(path), [], []
    for i, p in enumerate(path):
        a = path[(i - 1) % m] if closed or i else p
        b = path[(i + 1) % m] if closed or i < m - 1 else p
        t = (b - a).normalized(); q = Vector((-t.y, t.x)) * width / 2
        for off, h in ((-1, -0.002), (0, lift), (1, -0.002)):
            vs.append(lay(view, p.x + q.x * off, p.y + q.y * off, h))
    for i in range(m if closed else m - 1):
        a, b = i * 3, ((i + 1) % m) * 3
        fs += [(a, b, b + 1, a + 1), (a + 1, b + 1, b + 2, a + 2)]
    return up(obj(name, vs, fs, mat))

def rounded(pts, r=0.05, k=4):
    out, m = [], len(pts)
    for i in range(m):
        a, p, b = Vector(pts[i - 1]), Vector(pts[i]), Vector(pts[(i + 1) % m])
        s, e = p + (a - p).normalized() * r, p + (b - p).normalized() * r
        out += [s * (1 - t) ** 2 + p * 2 * t * (1 - t) + e * t * t for t in [q / k for q in range(k + 1)]]
    return out

parts = []
def keep(o): parts.append(o); return o

for side, s in (("left", 1), ("right", -1)):
    # windows
    w1 = [(0.68, 0.915), (-0.33, 0.93), (-0.33, 1.338), (0.17, 1.312)]
    w2 = [(-0.39, 0.93), (-1.22, 0.985), (-0.94, 1.248), (-0.39, 1.338)]
    keep(patch("Window", side, w1, GLASS, 28, 14)); keep(patch("Window", side, w2, GLASS, 28, 14))
    keep(line("Trim", side, [(0.76, 0.895), (-0.36, 0.91), (-1.30, 0.97), (-0.95, 1.262), (-0.36, 1.350), (0.18, 1.325)], 0.011, CHROME, 0.006, True))
    # doors
    keep(line("Gap", side, rounded([(0.74, 0.87), (0.80, 0.62), (0.76, 0.27), (-0.40, 0.27), (-0.38, 0.89)], 0.05), 0.014, BLACK, 0.0015, True))
    keep(line("Gap", side, [(-0.38, 0.27), (-0.80, 0.27), (-0.93, 0.42), (-0.98, 0.62), (-1.10, 0.80), (-1.12, 0.92)], 0.014, BLACK, 0.0015))
    keep(line("Sill", side, [(0.88, 0.235), (-0.88, 0.235)], 0.05, BLACK, 0.012))
    for hx in (-0.24, -0.93):
        keep(line("Handle", side, [(hx, 0.755), (hx + 0.17, 0.75)], 0.026, CHROME, 0.016))
    # lamps
    keep(patch("Headlamp", "front", [(s * 0.42, 0.565), (s * 0.84, 0.62), (s * 0.84, 0.70), (s * 0.42, 0.615)], GLASS, 16, 5, 0.008))
    keep(line("LampFront", "front", [(s * 0.44, 0.60), (s * 0.63, 0.64), (s * 0.83, 0.686)], 0.018, WHITE, 0.016, step=0.02))
    keep(patch("Intake", "front", [(s * 0.50, 0.29), (s * 0.74, 0.30), (s * 0.77, 0.45), (s * 0.55, 0.41)], BLACK, 8, 6, 0.004))
    keep(line("Blade", "front", [(s * 0.47, 0.29), (s * 0.53, 0.425), (s * 0.79, 0.47)], 0.014, CHROME, 0.012, step=0.03))
    keep(patch("LampRearGlass", "back", [(s * 0.02, 0.765), (s * 0.80, 0.755), (s * 0.80, 0.85), (s * 0.02, 0.815)], GLASS, 20, 4, 0.006))
    keep(line("Gap", "top", [(1.02, s * 0.74), (1.5, s * 0.70), (1.88, s * 0.60), (2.02, s * 0.42), (2.05, 0)], 0.013, BLACK, 0.0015))
    keep(line("Crease", "top", [(1.12, s * 0.42), (1.6, s * 0.36), (1.98, s * 0.26)], 0.03, PAINT, 0.007))
    # mirrors
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=1, location=(0.60, s * 0.985, 0.955))
    m = bpy.context.object; m.name = "Mirror"; m.scale = (0.075, 0.105, 0.055)
    bpy.ops.object.transform_apply(location=True, scale=True, rotation=True)
    for v in m.data.vertices:
        v.co.x = max(v.co.x, 0.555)
        v.co.z += (abs(v.co.y) - 0.985) * 0.12
    m.data.materials.append(PAINT); bpy.ops.object.shade_smooth_by_angle(angle=0.7); keep(m)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0.60, s * 0.87, 0.905))
    m = bpy.context.object; m.name = "MirrorArm"; m.scale = (0.055, 0.16, 0.022); m.rotation_euler.x = s * 0.25
    bpy.ops.object.transform_apply(location=True, scale=True, rotation=True)
    m.data.materials.append(BLACK); keep(m)

keep(line("LampRear", "back", [(-0.79, 0.81), (-0.45, 0.795), (0.45, 0.795), (0.79, 0.81)], 0.022, RED, 0.016, step=0.03))
keep(patch("Windscreen", "top", [(0.97, -0.70), (0.97, 0.70), (0.27, 0.52), (0.27, -0.52)], GLASS, 30, 18))
keep(patch("RearWindow", "top", [(-1.50, -0.60), (-1.50, 0.60), (-0.86, 0.50), (-0.86, -0.50)], GLASS, 30, 18))
keep(patch("Grille", "front", [(-0.42, 0.27), (0.42, 0.27), (0.36, 0.47), (-0.36, 0.47)], BLACK, 16, 6, 0.004))
for z in (0.315, 0.365, 0.415):
    keep(line("Slat", "front", [(-0.38, z), (0.38, z)], 0.012, CHROME, 0.012))
keep(patch("Diffuser", "back", [(-0.58, 0.36), (0.58, 0.36), (0.66, 0.50), (-0.66, 0.50)], BLACK, 16, 4, 0.006))
keep(line("Gap", "back", [(-0.70, 0.74), (-0.52, 0.60), (0.52, 0.60), (0.70, 0.74)], 0.013, BLACK, 0.0015))

# ---------------------------------------------------------------- one detail mesh per material
def join(name, objs):
    activate(objs[0])
    for o in objs:
        o.select_set(True)
    if len(objs) > 1:
        bpy.ops.object.join()
    objs[0].name = objs[0].data.name = name
    return objs[0]
groups = {}
for o in parts:
    groups.setdefault(o.data.materials[0].name, []).append(o)
details = [join(k if k != "Paint" else "PaintDetails", v) for k, v in groups.items()]

# ---------------------------------------------------------------- the crash
def smooth(a, b, x):
    t = max(0, min(1, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
def crash(p):
    x, y, z = p
    deep = max(0, x - 0.72)
    if deep == 0:
        return p.copy()
    k = smooth(0, 0.35, deep)
    side = 0.62 + 0.38 * smooth(0.45, -0.35, y)          # the right front takes the hit
    q = Vector((x * 1.7, y * 1.7, z * 1.7))
    fold = 0.5 - abs(noise.noise(q * 1.5))               # ridged noise folds like sheet metal
    fine = 0.5 - abs(noise.noise(q * 3.6 + Vector((7, 3, 1))))
    hood = smooth(0.62, 0.8, z) * smooth(0.95, 0.55, abs(y))
    ridge = math.exp(-((x - 1.42 - y * 0.12) / 0.17) ** 2)
    out = p.copy()
    out.x -= side * (deep * 0.40 + k * (fold - 0.3) * 0.20 + k * (fine - 0.3) * 0.07)
    out.z += side * (hood * ridge * 0.27 + k * (fold - 0.3) * 0.13 + k * (fine - 0.3) * 0.05 - (1 - hood) * deep * 0.035)
    out.y += side * k * ((noise.noise(q * 2 + Vector((0, 9, 4)))) * 0.13 + math.copysign(min(1, abs(y) * 2), y) * math.exp(-((x - 1.3) / 0.35) ** 2) * 0.05 + deep * 0.06)
    return out
for o in [body] + details:
    o.shape_key_add(name="Basis")
    key = o.shape_key_add(name="Crash", from_mix=False)
    for i, v in enumerate(o.data.vertices):
        key.data[i].co = crash(v.co)

# ---------------------------------------------------------------- wheel, one mesh used four times
def lathe(profile, seg, mat, name):
    vs = [(r * math.cos(a), y, r * math.sin(a)) for a in [i / seg * math.tau for i in range(seg)] for r, y in profile]
    m = len(profile)
    fs = [(i * m + j, i * m + j + 1, ((i + 1) % seg) * m + j + 1, ((i + 1) % seg) * m + j) for i in range(seg) for j in range(m - 1)]
    o = obj(name, vs, fs, mat)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    activate(o); bpy.ops.object.shade_smooth_by_angle(angle=0.6)
    return o
R = RADIUS
wheel = [lathe([(0.285, -0.105), (0.335, -0.112), (0.38, -0.105), (R, -0.075), (R, 0.075), (0.38, 0.105), (0.335, 0.112), (0.285, 0.105), (0.285, -0.105)], 48, TYRE, "t"),
         lathe([(0.265, -0.09), (0.292, 0.10), (0.292, 0.114), (0.276, 0.114), (0.262, 0.09), (0.255, -0.09), (0.265, -0.09)], 48, RIM, "r"),
         lathe([(0.0, 0.0), (0.19, 0.0), (0.19, 0.02), (0.0, 0.02)], 36, CHROME, "disc"),
         lathe([(0.0, 0.092), (0.03, 0.092), (0.048, 0.08), (0.055, 0.03)], 20, RIM, "hub"),
         lathe([(0.0, -0.06), (0.262, -0.06)], 36, BLACK, "back")]
for i in range(10):       # five pairs of spokes
    a = (i // 2) / 5 * math.tau + (0.17 if i % 2 else -0.17)
    a0 = (i // 2) / 5 * math.tau + (0.35 if i % 2 else -0.35)
    ring = []
    for r, ang, hw, y in ((0.035, a0, 0.014, 0.082), (0.15, a * 0.6 + a0 * 0.4, 0.013, 0.082), (0.272, a, 0.017, 0.104)):
        c, t = Vector((math.cos(ang) * r, 0, math.sin(ang) * r)), Vector((-math.sin(ang), 0, math.cos(ang)))
        ring.append([c - t * hw + Vector((0, y - 0.035, 0)), c - t * hw * 0.7 + Vector((0, y, 0)), c + t * hw * 0.7 + Vector((0, y, 0)), c + t * hw + Vector((0, y - 0.035, 0))])
    vs = [v for q in ring for v in q]
    fs = [(k * 4 + j, k * 4 + (j + 1) % 4, (k + 1) * 4 + (j + 1) % 4, (k + 1) * 4 + j) for k in range(2) for j in range(4)]
    o = obj("s", vs, fs, RIM, False)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    wheel.append(o)
w = join("Wheel_FL", wheel)
w.location = (AXLE, TRACK, HUB)
for name, x, s in (("Wheel_FR", AXLE, -1), ("Wheel_RL", -AXLE, 1), ("Wheel_RR", -AXLE, -1)):
    c = bpy.data.objects.new(name, w.data)
    c.location = (x, s * TRACK, HUB)
    c.rotation_euler.z = 0 if s > 0 else math.pi
    scene.collection.objects.link(c)

# ---------------------------------------------------------------- a dark studio, only for pictures
studio = bpy.data.collections.new("Studio"); scene.collection.children.link(studio)
def stage(o):
    for c in list(o.users_collection): c.objects.unlink(o)
    studio.objects.link(o)
bpy.ops.mesh.primitive_plane_add(size=40); f = bpy.context.object; f.name = "Floor"; f.data.materials.append(material("Floor", (0.012, 0.014, 0.016), 0.0, 0.32)); stage(f)
def lamp(name, loc, size, power, color=(0.85, 0.94, 1)):
    d = bpy.data.lights.new(name, "AREA"); d.shape = "RECTANGLE"; d.size, d.size_y, d.energy, d.color = *size, power, color
    o = bpy.data.objects.new(name, d); o.location = loc
    o.rotation_euler = (Vector((0, 0, 0.6)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    studio.objects.link(o)
lamp("Top", (0, 0, 5), (6, 2.2), 320); lamp("Side", (1.5, 6, 1.6), (7, 1.6), 420); lamp("Side2", (0, -6, 1.8), (7, 1.6), 420); lamp("Front", (7, 1, 2), (3, 1), 130); lamp("Rear", (-7, 0, 2.5), (4, 1), 160)
scene.world = bpy.data.worlds.new("Dark"); scene.world.use_nodes = True
for nd in scene.world.node_tree.nodes:
    if nd.type == "BACKGROUND": nd.inputs[0].default_value = (0.02, 0.025, 0.03, 1)
cam = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera")); cam.data.lens = 60; studio.objects.link(cam); scene.camera = cam
scene.render.resolution_x, scene.render.resolution_y = 1280, 720

def shoot(path, at, crash_value, look=(0, 0, 0.62)):
    for o in [body] + details:
        o.data.shape_keys.key_blocks["Crash"].value = crash_value
    for name, dx, dz, turn in (("Wheel_FL", 0.12, 0, 0), ("Wheel_FR", 0.32, 0.05, 0.5)):   # the film moves these two itself
        k = scene.objects[name]
        k.location.x, k.location.z = AXLE - dx * crash_value, HUB + dz * crash_value
        k.rotation_euler.z = (0 if name == "Wheel_FL" else math.pi) - turn * crash_value
    cam.location = at
    cam.rotation_euler = (Vector(look) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True, scene=scene.name)

def export(path):
    for o in [body] + details:
        o.data.shape_keys.key_blocks["Crash"].value = 0
    shoot_reset = {"Wheel_FL": 0, "Wheel_FR": math.pi}
    for name, turn in shoot_reset.items():
        scene.objects[name].location = (AXLE, TRACK if turn == 0 else -TRACK, HUB)
        scene.objects[name].rotation_euler.z = turn
    for o in scene.objects:
        o.select_set(studio not in o.users_collection)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, use_active_scene=True, export_yup=True,
        export_texcoords=False, export_animations=False, export_morph=True, export_morph_normal=True, export_cameras=False, export_lights=False, export_meshopt_compression_enable=True)

result = {"tris": {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in [body] + details + [w]}}

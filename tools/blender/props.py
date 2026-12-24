"""Builds the objects used in the project films. Run inside Blender.
Everything here is written like the site: X right, Y up, Z towards the viewer. V() turns it for Blender.
OUT is the folder for the .glb files."""
import math, os
import bpy, bmesh
from mathutils import Vector

SCENE = "Film objects"
OUT = globals().get("OUT", "public/models")

old = bpy.data.scenes.get(SCENE)
scene = bpy.data.scenes.new(SCENE + " new")
bpy.context.window.scene = scene
if old:
    for o in list(old.objects): bpy.data.objects.remove(o)
    bpy.data.scenes.remove(old)
scene.name = SCENE

def V(x, y, z): return (x, -z, y)
def material(name):
    return bpy.data.materials.get("Film " + name) or bpy.data.materials.new("Film " + name)

def activate(o):
    bpy.context.view_layer.update()
    for x in scene.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o

def solid(verts, faces, mat, bevel=0.0, seg=2, angle=0.6):
    """A closed shape from site coordinates."""
    me = bpy.data.meshes.new("part"); me.from_pydata([V(*v) for v in verts], [], faces); me.materials.append(material(mat))
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("part", me); scene.collection.objects.link(o); activate(o)
    if bevel:
        m = o.modifiers.new("B", "BEVEL"); m.width, m.segments, m.limit_method, m.angle_limit = bevel, seg, "ANGLE", 0.6
        bpy.ops.object.modifier_apply(modifier="B")
    bpy.ops.object.shade_smooth_by_angle(angle=angle)
    return o

def box(size, at, mat, bevel=0.0, seg=2):
    a, b, c = (s / 2 for s in size)
    v = [(at[0] + x * a, at[1] + y * b, at[2] + z * c) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    return solid(v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat, bevel, seg)

def prism(pts, depth, at, mat, bevel=0.0, seg=1):
    """A flat outline (x, y), made thick along z."""
    n = len(pts)
    v = [(at[0] + x, at[1] + y, at[2] + z) for z in (-depth / 2, depth / 2) for x, y in pts]
    return solid(v, [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], mat, bevel, seg)

def lathe(profile, at, mat, seg=28, axis="y", angle=0.6):
    """(radius, height) points turned around an axis."""
    m, v = len(profile), []
    for i in range(seg):
        a = i / seg * math.tau
        for r, h in profile:
            p = (r * math.cos(a), h, r * math.sin(a))
            p = p if axis == "y" else (h, p[0], p[2]) if axis == "x" else (p[0], p[2], h)
            v.append(tuple(c + d for c, d in zip(p, at)))
    f = [(i * m + j, i * m + j + 1, (i + 1) % seg * m + j + 1, (i + 1) % seg * m + j) for i in range(seg) for j in range(m - 1)]
    o = solid(v, f, mat, angle=angle)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    return o
def rod(r, h, at, mat, seg=20, axis="y"): return lathe([(0, -h / 2), (r, -h / 2), (r, h / 2), (0, h / 2)], at, mat, seg, axis)

def bend(path, r, mat, seg=8, closed=False):
    """A round bar along a path."""
    P = [Vector(p) for p in path]; n = len(P); v = []
    for i, p in enumerate(P):
        t = (P[(i + 1) % n if closed else min(i + 1, n - 1)] - P[(i - 1) % n if closed else max(i - 1, 0)]).normalized()
        s = t.cross(Vector((0.13, 0.31, 0.94)).normalized()).normalized(); u = t.cross(s)
        v += [tuple(p + (s * math.cos(a) + u * math.sin(a)) * r) for a in [k / seg * math.tau for k in range(seg)]]
    f = [(i * seg + k, i * seg + (k + 1) % seg, (i + 1) % n * seg + (k + 1) % seg, (i + 1) % n * seg + k) for i in range(n if closed else n - 1) for k in range(seg)]
    if not closed: f += [tuple(range(seg)), tuple(range((n - 1) * seg, n * seg))]
    return solid(v, f, mat)

def cut(a, b, how="DIFFERENCE"):
    activate(a); m = a.modifiers.new("C", "BOOLEAN"); m.operation, m.solver, m.object = how, "EXACT", b
    bpy.ops.object.modifier_apply(modifier="C"); bpy.data.objects.remove(b); activate(a); bpy.ops.object.shade_smooth_by_angle(angle=0.6)
    return a

def turn(o, axis, a, about=(0, 0, 0)):
    from mathutils import Matrix
    c = Vector(V(*about)); ax = Vector(V(*axis))
    o.data.transform(Matrix.Translation(c) @ Matrix.Rotation(a, 4, ax) @ Matrix.Translation(-c))
    return o

def part(name, objs):
    activate(objs[0])
    for o in objs: o.select_set(True)
    if len(objs) > 1: bpy.ops.object.join()
    o = objs[0]; o.name = o.data.name = name
    return o

sets, report = {}, {}
def save(file, objs):
    sets[file] = objs
    bpy.context.view_layer.update()
    for o in scene.objects: o.select_set(o in objs)
    path = os.path.join(OUT, file + ".glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, use_active_scene=True, export_yup=True, export_texcoords=False,
        export_animations=False, export_meshopt_compression_enable=True)
    report[file] = [os.path.getsize(path), {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs}]

# ---------------------------------------------------------------- M3allem
def arch(w, h, k=1.1, n=18):
    """A horseshoe arch: straight sides up to h, then a little more than half a circle."""
    r = w / 2 * k; c = h + math.sqrt(r * r - w * w / 4); a0 = math.atan2(h - c, w / 2)
    return [(-w / 2, 0), (w / 2, 0)] + [(r * math.cos(a), c + r * math.sin(a)) for a in [a0 + (math.pi - 2 * a0) * i / n for i in range(n + 1)]]
def star8(r):
    return [((r if i % 2 == 0 else r * 0.765) * math.cos(i / 16 * math.tau), (r if i % 2 == 0 else r * 0.765) * math.sin(i / 16 * math.tau)) for i in range(16)]

def house(name, w, h, d, windows, extra=()):
    o = [box((w, h, d), (0, h / 2, 0), "Wall", 0.012, 1)]
    t = 0.05
    for x, z, a, b in ((0, d / 2 - t / 2, w, t), (0, -d / 2 + t / 2, w, t), (w / 2 - t / 2, 0, t, d), (-w / 2 + t / 2, 0, t, d)):
        o.append(box((a, 0.09, b), (x, h + 0.045, z), "Wall"))
        o.append(box((a + 0.012, 0.010, b + 0.012), (x, h + 0.095, z), "Edge"))
    o.append(prism(arch(0.2, 0.2, n=8), 0.02, (-w * 0.18, 0, d / 2 + 0.004), "Dark"))
    for side, x, y in windows:
        p = prism(arch(0.09, 0.09, n=6), 0.012, (x, y, 0), "Glow")
        turn(p, (0, 1, 0), side * math.pi / 2)
        off = (d if side % 2 == 0 else w) / 2 + 0.004
        a = side * math.pi / 2
        p.data.transform(__import__("mathutils").Matrix.Translation(V(math.sin(a) * off, 0, math.cos(a) * off)))
        o.append(p)
    return part(name, o + list(extra))
HA = house("HouseA", 0.74, 0.55, 0.74, [(0, 0.18, 0.28), (1, -0.15, 0.28), (1, 0.15, 0.28), (3, 0, 0.28)],
           [box((0.3, 0.2, 0.3), (0.17, 0.66, -0.17), "Wall", 0.01, 1), box((0.32, 0.01, 0.32), (0.17, 0.765, -0.17), "Edge")])
HB = house("HouseB", 0.66, 1.0, 0.66, [(0, 0.15, 0.3), (0, 0.15, 0.66), (0, -0.12, 0.66), (1, -0.14, 0.66), (1, 0.14, 0.66), (1, 0, 0.3), (3, 0.1, 0.66)])
HC = house("HouseC", 0.8, 0.72, 0.7, [(0, 0.12, 0.42), (0, 0.27, 0.42), (1, 0, 0.42), (3, 0, 0.42)],
           [lathe([(0.2, 0.7), (0.2, 0.8), (0.19, 0.88), (0.14, 0.97), (0.07, 1.02), (0, 1.04)], (0.12, 0, -0.08), "Wall", 20), lathe([(0.205, 0.80), (0.212, 0.807), (0.205, 0.814)], (0.12, 0, -0.08), "Edge", 20)])
SW, SH = 1.9, 1.55                                                          # the opening of the big door
wall = cut(box((4.6, 4.3, 0.36), (0, 2.15, 0), "Wall", 0.03), prism(arch(SW, SH), 1, (0, 0, 0), "Wall"))
band = cut(prism(arch(SW + 0.62, SH + 0.08), 0.16, (0, 0, 0.2), "Trim", 0.015), prism([(x, y - (0.4 if y == 0 else 0)) for x, y in arch(SW + 0.06, SH + 0.01)], 1, (0, 0, 0.2), "Trim"))
tiles = []
for i in range(11):
    a = -0.38 + (math.pi + 0.76) * i / 10; c = SH + 0.5
    tiles.append(prism(star8(0.105), 0.03, (math.cos(a) * 1.22, c + math.sin(a) * 1.22, 0.29), "Edge"))
for s in (-1, 1):
    for y in (0.22, 0.6, 0.98, 1.36): tiles.append(prism(star8(0.105), 0.03, (s * 1.12, y, 0.29), "Edge"))
gate = part("Gate", [wall, band] + tiles + [box((4.75, 0.14, 0.52), (0, 4.34, 0), "Trim", 0.02), box((4.75, 0.02, 0.54), (0, 4.42, 0), "Edge")])
leaves = []
inside = arch(SW - 0.02, SH)
def within(x, y): 
    r = SW / 2 * 1.1; c = SH + math.sqrt(r * r - SW * SW / 4)
    return abs(x) < SW / 2 - 0.1 and y > 0.1 and (y < SH or math.hypot(x, y - c) < r - 0.12)
for s, name in ((-1, "LeafL"), (1, "LeafR")):
    leaf = cut(prism(inside, 0.12, (0, 0, 0), "Wood"), box((1.4, 5, 1), (s * 0.704, 2, 0), "Wood"), "INTERSECT")
    bits = [leaf]
    for i in range(5):
        for j in range(13):
            x, y = s * (0.12 + i * 0.175), 0.2 + j * 0.19
            if within(x, y): bits.append(lathe([(0.034, 0.06), (0.026, 0.078), (0, 0.086)], (x, y, 0), "Metal", 8, "z"))
    for y in (0.42, 1.5): bits.append(box((0.74, 0.05, 0.02), (s * 0.53, y + 0.045, 0.068), "Metal", 0.005, 1))
    o = part(name, bits)
    o.data.transform(__import__("mathutils").Matrix.Translation(V(-s * SW / 2, 0, 0)))          # turns around its hinge
    leaves.append(o)
lock = part("Lock", [cut(prism(star8(0.27), 0.06, (0, 0, 0), "Metal", 0.01), prism([(0.03, -0.12), (0.022, 0.0)] + [(0.05 * math.cos(a), 0.04 + 0.05 * math.sin(a)) for a in [-0.6 + i * (math.pi + 1.2) / 10 for i in range(11)]] + [(-0.022, 0.0), (-0.03, -0.12)], 1, (0, 0, 0), "Metal"))])
circle = lambda r, z, n=28, c=(0, 0): [(c[0] + r * math.cos(i / n * math.tau), c[1] + r * math.sin(i / n * math.tau), z) for i in range(n)]
key = part("DoorKey", [bend(circle(0.2, 1.05), 0.035, "Metal", 10, True), rod(0.036, 0.95, (0, 0, 0.38), "Metal", 14, "z"), lathe([(0.06, 0.78), (0.07, 0.8), (0.06, 0.82)], (0, 0, 0), "Metal", 16, "z"),
    box((0.05, 0.17, 0.09), (0, -0.1, 0.0), "Metal", 0.006, 1), box((0.05, 0.12, 0.06), (0, -0.08, 0.13), "Metal", 0.006, 1), prism(star8(0.1), 0.05, (0, 0, 1.05), "Edge")])
phone = part("Phone", [box((1.5, 3.0, 0.15), (0, 0, 0), "Metal", 0.07, 4), box((1.38, 2.86, 0.02), (0, 0, 0.072), "Screen", 0.008, 1), box((0.34, 0.06, 0.012), (0, 1.32, 0.088), "Metal", 0.005, 1),
    box((0.03, 0.34, 0.05), (0.755, 0.6, 0), "Metal", 0.008, 1), box((0.03, 0.2, 0.05), (-0.755, 0.8, 0), "Metal", 0.008, 1)])
pts, R5 = [], [0.5, 0.21]
for i in range(10):
    a = math.pi / 2 + i / 10 * math.tau; pts.append((R5[i % 2] * math.cos(a), R5[i % 2] * math.sin(a), 0))
star = part("Star", [solid(pts + [(0, 0, 0.16), (0, 0, -0.16)], [(i, (i + 1) % 10, 10) for i in range(10)] + [((i + 1) % 10, i, 11) for i in range(10)], "Star", angle=0.1)])
bucket = part("Bucket", [lathe([(0, 0.02), (0.46, 0.02), (0.48, 0.0), (0.64, 0.98), (0.68, 1.0), (0.68, 1.05), (0.63, 1.05), (0.6, 0.98), (0.46, 0.1), (0, 0.1)], (0, 0, 0), "Plastic", 40),
    lathe([(0.565, 0.55), (0.585, 0.56), (0.592, 0.61), (0.578, 0.62)], (0, 0, 0), "Edge", 40), bend([(0.66 * math.cos(a), 0.98 - 0.55 * math.sin(a), 0.4 * math.sin(a) + 0.12) for a in [i / 16 * math.pi for i in range(17)]], 0.022, "Metal", 8)]
    + [lathe([(0, 0.17 * q)] and [(0.17 * q * math.sin(a), -0.17 * q * math.cos(a)) for a in [i / 7 * math.pi for i in range(8)]], (x, 1.0 + 0.05 * q, z), "Foam", 12) for x, z, q in ((0, 0, 1.5), (0.3, 0.1, 1.1), (-0.28, 0.14, 1.25), (0.1, -0.3, 1.2), (-0.2, -0.26, 1), (0.12, 0.34, 1), (0.4, -0.18, 0.8), (-0.44, -0.08, 0.8))])
spray = part("Spray", [lathe([(0, 0), (0.25, 0), (0.28, 0.04), (0.28, 0.62), (0.22, 0.8), (0.1, 0.92), (0.09, 1.02), (0, 1.02)], (0, 0, 0), "Plastic", 28), lathe([(0.283, 0.2), (0.288, 0.21), (0.288, 0.52), (0.283, 0.53)], (0, 0, 0), "Label", 28),
    rod(0.115, 0.1, (0, 1.06, 0), "Metal", 20), prism([(-0.36, 1.12), (-0.33, 1.3), (0.12, 1.32), (0.2, 1.24), (0.12, 1.1), (-0.1, 1.1)], 0.16, (0, 0, 0), "Plastic", 0.02, 2), prism([(-0.2, 1.12), (-0.13, 1.12), (-0.17, 0.95), (-0.24, 0.82), (-0.28, 0.84), (-0.22, 0.98)], 0.07, (0, 0, 0), "Edge", 0.008), rod(0.035, 0.08, (-0.38, 1.22, 0), "Edge", 12, "x")])
bristles = [solid([(x - 0.03, 0.34, z), (x + 0.03, 0.34, z), (x, 0.34, z + 0.05), (x * 1.18 - 0.02, 0, z * 1.5), (x * 1.18 + 0.02, 0, z * 1.5), (x * 1.18, 0, z * 1.5 + 0.03)], [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], "Bristle") for x in [i * 0.062 - 0.434 for i in range(15)] for z in (-0.06, 0.03)]
broom = part("Broom", [rod(0.035, 2.5, (0, 1.68, 0), "Wood", 14), box((0.98, 0.14, 0.2), (0, 0.4, 0), "Plastic", 0.03), rod(0.07, 0.2, (0, 0.53, 0), "Metal", 16)] + bristles)
save("m3allem", [HA, HB, HC, gate, *leaves, lock, key, phone, star, bucket, spray, broom])

# ---------------------------------------------------------------- Inception: a shipping container you can walk through
W, H, D = 4.6, 3.8, 4.4
def corrugated(a, b, lo, hi, side, deep=0.09, step=0.31):
    """A folded steel sheet from a to b (on the floor plan), as tall as lo..hi. `side` points out."""
    A, B, n = Vector((a[0], a[1])), Vector((b[0], b[1])), Vector(side); L = (B - A).length; d = (B - A) / L; line = []
    x, k = 0.0, 0
    while x < L - 1e-4:
        for f, o in ((0, 0), (0.28, 0), (0.42, -1), (0.86, -1)):
            if x + f * step < L: line.append(A + d * (x + f * step) + n * o * deep)
        x += step
    line.append(B)
    m = len(line); v = [(p.x, y, p.y) for y in (lo, hi) for p in line]
    return solid(v, [(i, i + 1, m + i + 1, m + i) for i in range(m - 1)], "Steel", angle=0.2)
h, w, d, q = H / 2, W / 2, D / 2, 0.2
frame_ = [box((q, H, q), (sx * (w - q / 2), 0, sz * (d - q / 2)), "Post", 0.012, 1) for sx in (-1, 1) for sz in (-1, 1)]
frame_ += [box((q, q, D), (sx * (w - q / 2), sy * (h - q / 2), 0), "Post", 0.012, 1) for sx in (-1, 1) for sy in (-1, 1)] + [box((W, q, q), (0, sy * (h - q / 2), sz * (d - q / 2)), "Post", 0.012, 1) for sy in (-1, 1) for sz in (-1, 1)]
frame_ += [box((0.27, 0.24, 0.27), (sx * (w - 0.1), sy * (h - 0.09), sz * (d - 0.1)), "Edge", 0.02, 1) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
walls = [corrugated((sx * (w - 0.03), -d + q), (sx * (w - 0.03), d - q), -h + q, h - q, (sx, 0)) for sx in (-1, 1)]
walls += [corrugated((sx * 1.0, d - 0.04), (sx * (w - q), d - 0.04), -h + q, h - q, (0, 1), 0.07, 0.24) for sx in (-1, 1)]
walls += [box((2.02, H - 2.7 - q, 0.08), (0, h - q - (H - 2.7 - q) / 2, d - 0.06), "Steel"), box((W - 0.1, 0.06, D - 0.1), (0, -h + 0.05, 0), "Steel"), box((W - 0.1, 0.04, D - 0.1), (0, h - 0.05, 0), "Steel")]
rods = [rod(0.03, H - 0.5, (sx * x, 0, d + 0.05), "Post", 10) for sx in (-1, 1) for x in (1.35, 1.85)] + [box((0.3, 0.06, 0.05), (sx * 1.6, y, d + 0.07), "Post", 0.01, 1) for sx in (-1, 1) for y in (-0.5, 0.1)]
save("inception", [part("Container", frame_ + walls + rods)])

# ---------------------------------------------------------------- Webserv: a laptop. The screen's middle is at 0
keys = [box((0.05, 0.012, 0.045), (-0.36 + i * 0.0655, -0.372, 0.12 + j * 0.062), "Key") for i in range(12) for j in range(4)]
laptop = part("Laptop", [box((1.0, 0.74, 0.03), (0, 0, 0), "Metal", 0.012, 2), box((0.94, 0.68, 0.006), (0, 0, 0.016), "Screen"), box((1.0, 0.035, 0.66), (0, -0.395, 0.32), "Metal", 0.012, 2), box((0.26, 0.004, 0.16), (0, -0.376, 0.5), "Key"), rod(0.02, 0.8, (0, -0.375, 0.0), "Metal", 10, "x")] + keys)
save("webserv", [laptop])

# ---------------------------------------------------------------- Minishell: a machine with gears, and a pipe with bolts
def gear(name, r, teeth, mat):
    pts = []
    for i in range(teeth):
        for f, k in ((0.0, 0.86), (0.22, 0.86), (0.32, 1.0), (0.62, 1.0), (0.72, 0.86)):
            a = (i + f) / teeth * math.tau; pts.append((r * k * math.cos(a), r * k * math.sin(a)))
    g = prism(pts, 0.16, (0, 0, 0), mat, 0.008)
    for i in range(5):
        a = i / 5 * math.tau; c = lathe([(0, -0.5), (r * 0.17, -0.5), (r * 0.17, 0.5), (0, 0.5)], (math.cos(a) * r * 0.5, math.sin(a) * r * 0.5, 0), mat, 16, "z"); g = cut(g, c)
    return part(name, [g, rod(r * 0.2, 0.26, (0, 0, 0), "Metal", 20, "z"), lathe([(r * 0.7, 0.082), (r * 0.72, 0.09), (r * 0.74, 0.082)], (0, 0, 0), "Edge", 40, "z")])
S, HH = 0.75, 0.85
casing = [box((0.12, 1.7, 0.12), (sx * (S - 0.06), 0, sz * (S - 0.06)), "Metal", 0.02) for sx in (-1, 1) for sz in (-1, 1)] + [box((1.6, 0.14, 1.6), (0, sy * (HH - 0.03), 0), "Metal", 0.035) for sy in (-1, 1)]
casing += [box((1.62, 0.014, 1.62), (0, sy * (HH - 0.03), 0), "Edge") for sy in (-1, 1)] + [box((1.3, 1.4, 0.04), (0, 0, -S + 0.06), "Panel")] + [box((0.9, 0.02, 0.05), (0, HH + 0.05, z), "Dark") for z in (-0.4, -0.2, 0, 0.2, 0.4)]
def flange(x):
    return [lathe([(0.42, -0.05), (0.62, -0.05), (0.62, 0.05), (0.42, 0.05), (0.42, -0.05)], (x, 0, 0), "Metal", 40, "x"), lathe([(0.622, -0.006), (0.632, 0), (0.622, 0.006)], (x, 0, 0), "Edge", 40, "x")] + [lathe([(0, -0.09), (0.045, -0.09), (0.045, 0.09), (0, 0.09)], (x, 0.52 * math.cos(a), 0.52 * math.sin(a)), "Metal", 6, "x") for a in [i / 8 * math.tau for i in range(8)]]
machine = part("Machine", casing + [box((0.34, 0.34, 0.3), (0.48, 0.99, 0.35), "Metal", 0.03), rod(0.05, 0.05, (0.48, 1.18, 0.35), "Lamp", 16)])
pipe = part("Pipe", flange(-1.12) + flange(1.12) + flange(0))
save("minishell", [machine, gear("GearA", 0.46, 14, "Gear"), gear("GearB", 0.32, 10, "Gear"), pipe])

# ---------------------------------------------------------------- InsightAI: a book that opens
BW, BH = 2.7, 3.6
pages = [box((BW - 0.16, BH - 0.16, 0.3), (0.02, 0, -0.18), "Paper", 0.02)] + [box((BW - 0.145, 0.004, 0.004), (0.02, 0, -0.1), "Dark")]
back = part("Book", [box((BW, BH, 0.06), (0, 0, -0.37), "Leather", 0.02), prism([(-0.06, -BH / 2), (0.06, -BH / 2), (0.06, BH / 2), (-0.06, BH / 2)], 0.4, (-BW / 2, 0, -0.18), "Leather", 0.04, 3)] + pages + [box((0.02, 0.05, 0.42), (-BW / 2 - 0.06, y, -0.18), "Edge") for y in (-1.3, -1.1, 1.1, 1.3)])
cover = part("Cover", [box((BW, BH, 0.06), (BW / 2, 0, 0), "Leather", 0.02)] + [box((a, b, 0.008), (BW / 2 + x, y, 0.032), "Edge") for a, b, x, y in ((BW - 0.4, 0.02, 0, BH / 2 - 0.2), (BW - 0.4, 0.02, 0, -BH / 2 + 0.2), (0.02, BH - 0.4, BW / 2 - 0.2, 0), (0.02, BH - 0.4, -BW / 2 + 0.2, 0))])
save("insightai", [back, cover])
result = report

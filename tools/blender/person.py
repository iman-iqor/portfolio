"""Builds the person who decides, for the VeriClaim film. Run inside Blender.
Sculpted with distance fields: soft shapes melted together, then turned into a mesh.
Working unit: centimetres. The chin is at z = 0, the face looks towards -Y."""
import math
import bpy
import numpy as np
import openvdb
from mathutils import Vector

SCENE = "VeriClaim Person"
SCALE, CHIN = 1 / 17.5, 1.56     # to the film's units, and where the chin goes

# ---------------------------------------------------------------- distance fields
class Space:
    def __init__(self, lo, hi, step):
        self.lo, self.step = np.array(lo, np.float32), step
        axes = [np.arange(a, b, step, dtype=np.float32) for a, b in zip(lo, hi)]
        self.x, self.y, self.z = np.meshgrid(*axes, indexing="ij", sparse=True)
        self.ax = np.abs(self.x)             # the body is symmetrical

    def lifted(self, by):
        """The same space, for a part that sits `by` higher."""
        t = object.__new__(Space); t.__dict__ = {**self.__dict__, "z": self.z - by}
        return t

    def ball(self, c, r, tilt=0.0):
        """An ellipsoid. `tilt` leans it back around the X axis."""
        x, y, z = self.ax - c[0], self.y - c[1], self.z - c[2]
        if tilt:
            k, s = math.cos(tilt), math.sin(tilt)
            y, z = y * k + z * s, z * k - y * s
        a = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2)
        b = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2)
        return a * (a - 1) / np.maximum(b, 1e-6)

    def limb(self, a, b, ra, rb):
        """A line with a round, changing thickness."""
        a, b = np.array(a, np.float32), np.array(b, np.float32)
        d = b - a
        x, y, z = self.ax - a[0], self.y - a[1], self.z - a[2]
        t = np.clip((x * d[0] + y * d[1] + z * d[2]) / float(d @ d), 0, 1)
        return np.sqrt((x - d[0] * t) ** 2 + (y - d[1] * t) ** 2 + (z - d[2] * t) ** 2) - (ra + (rb - ra) * t)

    def mesh(self, name, field, tris, mat):
        g = openvdb.FloatGrid(4.0)
        g.copyFromArray(np.minimum(field, 4.0).astype(np.float32))
        v, t, q = g.convertToPolygons(0.0, 0.0)
        v = v * self.step + self.lo
        v = v * SCALE + np.array([0, 0, CHIN])
        me = bpy.data.meshes.new(name)
        me.from_pydata(v.tolist(), [], t.tolist() + q.tolist())
        me.validate(); me.materials.append(mat)
        o = bpy.data.objects.new(name, me); scene.collection.objects.link(o)
        bpy.context.view_layer.update()
        for x in scene.objects: x.select_set(False)
        o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT")
        m = o.modifiers.new("Smooth", "SMOOTH"); m.factor, m.iterations = 0.5, 3
        full = sum(len(p.vertices) - 2 for p in me.polygons)
        m = o.modifiers.new("Less", "DECIMATE"); m.ratio = min(1, tris / full)
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
        bpy.ops.object.shade_smooth()
        return o

def melt(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25
def carve(a, b, k):
    return -melt(-a, b, k)
def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

# ---------------------------------------------------------------- the person
def skull(s):
    d = s.ball((0, 1.2, 14.9), (7.5, 9.5, 8.1))
    d = melt(d, s.ball((0, -2.4, 12.6), (6.5, 6.5, 8.4)), 2.5)
    return d

def head(s):
    d = skull(s)
    d = melt(d, s.ball((0, -2.8, 6.0), (5.5, 5.6, 5.4)), 2.5)                    # lower face
    d = melt(d, s.limb((5.0, 1.0, 5.6), (1.6, -6.9, 1.5), 1.3, 1.2), 2.2)        # jaw
    d = melt(d, s.ball((0, -7.4, 1.7), (2.1, 1.8, 1.6)), 1.8)                    # chin
    d = melt(d, s.ball((4.5, -4.9, 9.5), (1.9, 2.0, 1.4)), 3.6)                  # cheekbones
    d = melt(d, s.ball((0, -7.2, 5.0), (2.9, 2.2, 2.4)), 2.0)                    # around the mouth
    d = melt(d, s.limb((1.0, -8.5, 13.5), (4.7, -6.9, 13.7), 0.75, 0.6), 1.6)    # brow
    d = carve(d, s.ball((3.1, -9.7, 11.9), (1.9, 1.9, 1.15)), 1.3)               # eye sockets
    eye = s.ball((3.1, -6.95, 11.75), (1.28, 1.28, 1.28))
    lids = np.maximum(s.ball((3.1, -6.95, 11.75), (1.5, 1.5, 1.5)), -s.ball((3.1, -8.6, 11.72), (1.35, 1.6, 0.42)))
    d = melt(d, lids, 0.5)
    d = np.minimum(d, eye)
    d = melt(d, s.limb((0, -8.3, 12.8), (0, -10.6, 8.7), 0.75, 0.85), 1.3)       # nose
    d = melt(d, s.ball((0, -10.6, 8.25), (0.85, 0.9, 0.78)), 0.9)
    d = melt(d, s.ball((1.05, -9.3, 7.85), (0.62, 1.0, 0.62)), 1.0)
    d = carve(d, s.ball((0.62, -10.0, 7.15), (0.30, 0.55, 0.32)), 0.3)
    d = melt(d, s.limb((0.35, -9.55, 5.35), (2.25, -8.35, 4.85), 0.48, 0.22), 0.6)   # lips
    d = melt(d, s.limb((0, -9.35, 4.15), (1.9, -8.35, 4.6), 0.58, 0.25), 0.6)
    d = carve(d, s.limb((0, -10.1, 4.78), (2.5, -8.7, 4.78), 0.13, 0.10), 0.25)
    d = carve(d, s.ball((0, -9.5, 2.95), (1.5, 0.7, 0.45)), 0.9)
    ear = s.ball((7.3, 1.4, 10.9), (0.75, 1.75, 3.0), -0.22)                     # ears
    ear = carve(ear, s.ball((8.0, 1.0, 11.3), (0.55, 1.0, 1.9), -0.22), 0.4)
    d = melt(d, ear, 0.8)
    neck = s.limb((0, 2.4, 7), (0, 3.4, -10), 5.3, 6.0)
    neck = melt(neck, s.limb((5.0, 3.2, 8.5), (1.2, -2.4, -7.5), 0.9, 0.8), 2.2)  # neck muscles
    neck = melt(neck, s.ball((0, -1.7, -1.6), (1.0, 1.4, 1.6)), 2.4)
    return melt(d, neck, 1.6)

def torso(s):
    s = s.lifted(3.5)
    d = s.ball((0, 2.2, -25), (15.8, 9.8, 14.5))
    d = melt(d, s.limb((0, 3.6, -4), (0, 3.6, -14), 5.4, 6.5), 4)
    d = melt(d, s.limb((3, 4.6, -4), (14.0, 3.2, -13.0), 3.2, 2.6), 5)           # from neck to shoulder
    d = melt(d, s.ball((15.6, 2.4, -17), (4.7, 5.2, 6.2)), 4)                    # shoulders
    d = melt(d, s.limb((16.6, 2.6, -17), (17.6, 2.6, -36), 4.3, 4.1), 2.5)       # arms
    d = melt(d, s.ball((6.4, -4.2, -21.5), (7.2, 4.4, 5.8)), 5)                    # chest
    d = melt(d, s.limb((2.0, -3.6, -10.8), (13, 0.2, -11.2), 0.8, 0.8), 2.4)     # collar bones
    return d

def hairline(s):
    """Below this height there is no hair."""
    front = 18.6 - 0.045 * s.ax ** 2 + 0.25 * np.sin(s.x * 1.7)
    side = 12.4 + 0 * s.ax
    back = 4.2 + 0 * s.ax
    h = front + (side - front) * smooth(-7.2, -2.6, s.y)
    return h + (back - side) * smooth(1.4, 6.0, s.y)

def hair(s):
    part = s.x - 3.2                                              # combed away from a side parting
    comb = 0.13 * np.sin(part * 2.6 + s.y * 0.9 + 0.8 * np.sin(s.z * 0.5)) + 0.07 * np.sin(part * 5.3 - s.y * 1.6 + s.z)
    high = s.z - hairline(s)
    thick = -0.25 + 1.0 * smooth(-0.2, 3.2, high) + 0.9 * smooth(17, 22, s.z) * smooth(3, -7, s.y)
    d = skull(s) - thick - comb * smooth(0.3, 2.5, high)
    d = d + 0.55 * np.exp(-((part / 0.55) ** 2)) * smooth(17, 19, s.z) * smooth(4, 0, s.y)
    return np.maximum(d, -high - 0.4)

BOTTOM, BUTTON = -22.0, -20.5
def chest(s):
    return melt(torso(s), s.limb((0, 3.2, -2), (0, 2.4, -9), 6.2, 7.2), 2.5)

def shirt(s):
    d = np.maximum(chest(s) - 0.35, np.abs(s.x) - 9.5)
    d = melt(d, (s.limb((0, -9.2, -30), (0, -4.5, -6.5), 1.6, 1.4)), 2.0)          # where it is buttoned
    top = -2.6 + 0.30 * (s.y - 3.2)                                                # a standing collar
    collar = s.limb((0, 3.0, 0), (0, 2.5, -8), 6.6, 7.1)
    d = melt(d, collar, 0.8)
    d = carve(d, top - s.z, 0.3)
    d = carve(d, s.limb((0, 3.0, 2), (0, 2.5, -9), 6.0, 6.5), 0.2)
    gap = np.maximum(s.ax - 0.42 * (s.z + 7.4), s.y + 1.0)                         # the collar is open in front
    d = carve(d, gap, 0.3)
    return np.maximum(d, BOTTOM + 0.05 - s.z)

def jacket(s):
    front = smooth(1.0, -2.0, s.y)
    opening = 0.60 * (s.z - BUTTON) * smooth(BUTTON - 0.5, BUTTON + 1, s.z) + 0.05
    edge = s.ax - opening                                                          # distance from the opening
    wide = 1.2 + 4.0 * smooth(BUTTON, -11.5, s.z) - 1.5 * smooth(-10.6, -10.2, s.z)     # lapel, with its notch
    notch = np.maximum(np.abs(s.z + 10.4 + 0.25 * (s.ax - 6)) - 0.22, 3.0 - edge)
    lapel = smooth(0.25, -0.25, edge - wide) * smooth(-0.1, 0.1, notch) * front
    d = chest(s) - 1.0 - 0.55 * lapel
    d = d + 0.10 * np.sin(s.ax * 0.8 + s.z * 0.5) * smooth(9, 14, s.ax)
    d = np.maximum(d, -(chest(s) - 0.1))                                           # cloth, not a solid block
    d = carve(d, np.maximum(edge, s.y - 1.0), 0.15)
    neck = -4.2 + 0.30 * (s.y - 3.2)
    d = np.maximum(d, s.z - neck)
    return np.maximum(d, BOTTOM - s.z)

# ---------------------------------------------------------------- scene
old = bpy.data.scenes.get(SCENE)
scene = bpy.data.scenes.new(SCENE + " new")
bpy.context.window.scene = scene
if old:
    for o in list(old.objects): bpy.data.objects.remove(o)
    bpy.data.scenes.remove(old)
scene.name = SCENE

def material(name, color, metal, rough):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rough
    return m

STEP = globals().get("STEP", 0.16)
h = Space((-10, -13, -13), (10, 12, 25), STEP)
b = Space((-24, -13, -24), (24, 14, 0), 0.2)
people = [h.mesh("Skin", np.maximum(head(h), -12.0 - h.z), 15000, material("Skin", (0.16, 0.19, 0.21), 0.75, 0.36)),
          h.mesh("Hair", hair(h), 6000, material("Hair", (0.02, 0.025, 0.03), 0.6, 0.38)),
          b.mesh("Shirt", shirt(b), 4000, material("Shirt", (0.5, 0.56, 0.6), 0.1, 0.5)),
          b.mesh("Jacket", jacket(b), 9000, material("Jacket", (0.03, 0.036, 0.042), 0.3, 0.5))]

studio = bpy.data.collections.new("Studio person"); scene.collection.children.link(studio)
def lamp(name, loc, size, power, color=(0.85, 0.94, 1)):
    d = bpy.data.lights.new(name, "AREA"); d.shape = "RECTANGLE"; d.size, d.size_y, d.energy, d.color = *size, power, color
    o = bpy.data.objects.new(name, d); o.location = loc
    o.rotation_euler = (Vector((0, 0, 1.8)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); studio.objects.link(o)
lamp("Key", (-4, -5, 5), (2, 2), 330); lamp("Rim", (4, 3, 4), (1, 4), 380); lamp("Fill", (5, -5, 1.5), (3, 3), 90); lamp("Rim2", (-5, 3, 2.5), (1, 4), 200)
scene.world = bpy.data.worlds.get("Dark") or bpy.data.worlds.new("Dark")
cam = bpy.data.objects.new("Camera person", bpy.data.cameras.new("Camera person")); cam.data.lens = 70; studio.objects.link(cam); scene.camera = cam
scene.render.resolution_x, scene.render.resolution_y = 800, 800

def shoot(path, at, look=(0, 0, 1.6)):
    cam.location = at; cam.rotation_euler = (Vector(look) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = path; bpy.ops.render.render(write_still=True, scene=scene.name)

def dots(path, face_gap=0.0155, gap=0.031):
    """The person as points of light: where each one is, which way the surface faces there, and how bright it is.
    No two dots are closer than the gap, so the picture stays clean and not noisy like random dots.
    The file is all the positions (3 x int16), then the normals and the tone (4 x int8). The site reads it in films/person.ts."""
    from mathutils.bvhtree import BVHTree
    rng = np.random.default_rng(7)
    trees = [BVHTree.FromPolygons([v.co for v in o.data.vertices], [p.vertices for p in o.data.polygons]) for o in people]
    tone = {"Skin": 0.9, "Hair": 0.42, "Shirt": 1.0, "Jacket": 0.5}
    found = []
    for o in people:
        me = o.data; me.calc_loop_triangles()
        name = me.materials[0].name.split(".")[0]
        co = np.array([v.co for v in me.vertices]); no = np.array([v.normal for v in me.vertices]); tri = np.array([t.vertices for t in me.loop_triangles])
        a, b, c = co[tri[:, 0]], co[tri[:, 1]], co[tri[:, 2]]
        area = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
        mid = (a + b + c) / 3
        face = (name == "Skin") & (mid[:, 2] > CHIN - 0.05) & (mid[:, 1] < 0)                # the face gets more dots
        space = np.where(face, face_gap, gap * (0.75 if name in ("Skin", "Hair") else 1.0))
        weight = area / space ** 2
        pick = rng.choice(len(tri), int(weight.sum() * 6), p=weight / weight.sum())
        u, v = rng.random(len(pick)), rng.random(len(pick)); flip = u + v > 1; u[flip], v[flip] = 1 - u[flip], 1 - v[flip]
        w = 1 - u - v
        p = a[pick] * w[:, None] + b[pick] * u[:, None] + c[pick] * v[:, None]
        m = no[tri[pick, 0]] * w[:, None] + no[tri[pick, 1]] * u[:, None] + no[tri[pick, 2]] * v[:, None]
        m /= np.linalg.norm(m, axis=1)[:, None]
        grid, near = {}, [(x, y, z) for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1)]
        for q, d, far in zip(p, m, space[pick]):
            if d[1] > 0.35: continue                                                       # the back is never seen
            start = Vector(q) + Vector(d) * 0.012
            if any(t.ray_cast(start, Vector(d), 0.25)[0] for t in trees): continue         # inside the clothes
            cell = tuple(int(c // gap) for c in q)
            if any(sum((a - b) ** 2 for a, b in zip(q, o)) < far * far for x, y, z in near for o in grid.get((cell[0] + x, cell[1] + y, cell[2] + z), ())): continue
            grid.setdefault(cell, []).append(tuple(q))
            found.append((q[0], q[2], -q[1], d[0], d[2], -d[1], tone[name]))               # turned for the site: Y up
    found = np.array(found); rng.shuffle(found)
    with open(path, "wb") as f:
        f.write((found[:, :3] * 8000).round().astype("<i2").tobytes()); f.write((found[:, 3:] * 127).round().astype("i1").tobytes())
    return len(found)

result = {o.name: len(o.data.polygons) for o in people}

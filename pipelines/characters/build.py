"""Blender step: a measured body, clothes fitted to it piece by piece, bones for everything that hangs.
Run: blender -b -P build.py -- job.json out.glb
Blender's axes: Z up, the character looks to -Y, its left hand is at +X. Angles go round from the front (0) over its left (+)."""
import bpy, bmesh, json, math, os, random, sys
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

job_file, out = (os.path.abspath(a) for a in sys.argv[sys.argv.index("--") + 1:])
job = json.load(open(job_file, encoding="utf-8"))
REGION = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "regions.json")))
bpy.ops.preferences.addon_enable(module="bl_ext.blender_org.mpfb")
from bl_ext.blender_org.mpfb.services.humanservice import HumanService

random.seed(job.get("seed", 1))
V, PI = Vector, math.pi
M = "mixamorig:"
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete()

# ---------- the body and what is known about it
b = job["body"]
body = HumanService.create_human(macro_detail_dict={
    "gender": b["gender"], "age": b["age"], "muscle": b["muscle"], "weight": b["weight"], "proportions": 1.0, "height": b["height"],
    "cupsize": 0.5, "firmness": 0.5, "race": {"asian": 1.0, "caucasian": 0.0, "african": 0.0}})
rig = HumanService.add_builtin_rig(body, "mixamo")
rig.name = rig.data.name = "rig"
for modifier in [m for m in body.modifiers if m.type == "MASK"]:
    bpy.context.view_layer.objects.active = body
    if body.data.shape_keys:
        bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
    bpy.ops.object.modifier_apply(modifier=modifier.name)
bones = {n.name.removeprefix(M): n for n in rig.data.bones}
joint = lambda name: rig.matrix_world @ bones[name].head_local
end = lambda name: rig.matrix_world @ bones[name].tail_local
names = {g.index: g.name for g in body.vertex_groups}
owner, share = [], []
for v in body.data.vertices:
    w = {names[g.group]: g.weight for g in v.groups if names[g.group].startswith(M) and g.weight > 0.01}
    total = sum(w.values()) or 1
    share.append({k: x / total for k, x in w.items()})
    owner.append(max(w, key=w.get).removeprefix(M) if w else "Hips")
points = [body.matrix_world @ v.co for v in body.data.vertices]
tree = KDTree(len(points))
for i, p in enumerate(points):
    tree.insert(p, i)
tree.balance()


def solid_of(test):
    faces = [tuple(f.vertices) for f in body.data.polygons if any(test(owner[i]) for i in f.vertices)]
    return BVHTree.FromPolygons(points, faces)


side_of = {"Left": 1, "Right": -1}
trunk = solid_of(lambda n: n.startswith(("Hips", "Spine", "Neck")) or n.endswith("Shoulder") or n.endswith("UpLeg"))
neck = solid_of(lambda n: n.startswith(("Neck", "Head", "Spine2")))
arm = {s: solid_of(lambda n: n.startswith(s) and ("Arm" in n or n.endswith(("Shoulder", "Hand")))) for s in side_of}
leg = {s: solid_of(lambda n: n.startswith(s) and ("Leg" in n or "Foot" in n or "Toe" in n)) for s in side_of}


def like_body(p, allow=lambda n: True, count=8):
    out = {}
    for _, i, d in tree.find_n(p, count):
        for k, w in share[i].items():
            if allow(k.removeprefix(M)):
                out[k] = out.get(k, 0) + w / (d + 0.01)
    total = sum(out.values())
    return {k: w / total for k, w in out.items()} if total else {M + "Hips": 1}


def reach(solids, centre, way, clear):
    """how far out something round `centre` must lie to clear the solids in this direction"""
    far = 0
    for s in solids:
        hit, _, _, d = s.ray_cast(centre + way * 0.7, -way, 0.7)
        if hit:
            far = max(far, 0.7 - d)
    return far + clear if far else 0


# ---------- pieces are grids: rows down, columns across, each with its own place on the picture
pieces = []


def piece(name, grid, region, weigh, closed=False, thick=0.0, flip=False, uv=None, smooth=True, line=1.0):
    rows, cols = len(grid), len(grid[0])
    mesh = bpy.data.meshes.new(name)
    faces, places = [], []
    x0, y0, w, h = REGION[region]
    place = uv or (lambda i, j: (j / (cols if closed else cols - 1), i / (rows - 1)))
    pad = 0.03
    for i in range(rows - 1):
        for j in range(cols if closed else cols - 1):
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            faces.append([a * cols + c % cols for a, c in q])
            for a, c in q:
                u, v = place(a, c)
                places.append(((x0 + (pad + u * (1 - 2 * pad)) * w) / 16, 1 - (y0 + (pad + v * (1 - 2 * pad)) * h) / 16))
    mesh.from_pydata([p for row in grid for p in row], [], faces)
    layer = mesh.uv_layers.new(name="UVMap")
    for loop, p in zip(layer.data, places):
        loop.uv = p
    o = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(o)
    for i in range(rows):
        for j in range(cols):
            for bone, x in weigh(i, j, grid[i][j]).items():
                (o.vertex_groups.get(bone) or o.vertex_groups.new(name=bone)).add([i * cols + j], x, "REPLACE")
    bpy.context.view_layer.objects.active = o
    if thick:
        m = o.modifiers.new("thick", "SOLIDIFY")
        m.thickness, m.offset = thick, 0
        bpy.ops.object.modifier_apply(modifier=m.name)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if flip:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    for f in mesh.polygons:
        f.use_smooth = smooth
    mark = mesh.attributes.new("line", "FLOAT", "POINT")
    mark.data.foreach_set("value", [line] * len(mesh.vertices))
    pieces.append(o)
    return o


def solid(o):
    return BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices], [tuple(f.vertices) for f in o.data.polygons])


def curve(keys, t):
    """smooth value through (t, value) keys"""
    for (a, x), (c, y) in zip(keys, keys[1:]):
        if t <= c:
            k = min(1, max(0, (t - a) / (c - a)))
            return x + (y - x) * k * k * (3 - 2 * k)
    return keys[-1][1]


def bend(way, t):
    k = min(len(way) - 2, int(t * (len(way) - 1)))
    a, c, d, e = way[max(0, k - 1)], way[k], way[k + 1], way[min(len(way) - 1, k + 2)]
    x = t * (len(way) - 1) - k
    return 0.5 * ((2 * c) + (d - a) * x + (2 * a - 5 * c + 4 * d - e) * x * x + (3 * c - a - 3 * d + e) * x ** 3)


def loft(way, side, size, rows, cols, solids=(), clear=0.01, arc=(0, 2 * PI), ripple=lambda t, a: 0, shift=lambda t, a: 0, ease=1):
    """rings along a way. size(t) gives the half widths; a ring never cuts into the solids. ease rounds off what the body presses out"""
    grid, open_arc = [], abs(arc[1] - arc[0]) < 2 * PI - 0.01
    for i in range(rows):
        t = i / (rows - 1)
        c, along = bend(way, t), (bend(way, min(1, t + 0.02)) - bend(way, max(0, t - 0.02))).normalized()
        x = (side - along * side.dot(along)).normalized()
        y = along.cross(x)
        rx, ry = size(t)
        rs, ways = [], []
        for j in range(cols):
            a = arc[0] + (arc[1] - arc[0]) * j / (cols - 1 if open_arc else cols)
            d = x * math.sin(a) + y * math.cos(a)
            r = 1 / math.sqrt((math.sin(a) / rx) ** 2 + (math.cos(a) / ry) ** 2)
            rs.append(max(r, reach(solids, c, d, clear)))
            ways.append((a, d))
        for _ in range(ease):
            rs = [max(r, (rs[j - 1] + r + rs[(j + 1) % cols]) / 3) if not open_arc else r for j, r in enumerate(rs)]
        grid.append([c + d * (r + ripple(t, a)) + along * shift(t, a) for r, (a, d) in zip(rs, ways)])
    return grid


def ribbon(guide, wide, onto, off, region, weigh, name, steps=24, thick=0.006, line=0.7):
    """a band laid on a surface: guide points are pulled onto it, the band keeps flat against it"""
    line_points = []
    for i in range(steps):
        p = bend(guide, i / (steps - 1))
        near, normal, _, _ = onto.find_nearest(p)
        if (p - near).dot(normal) < 0:
            normal = normal if normal.dot(p - near) >= 0 else normal
        line_points.append((near + normal * off, normal))
    grid = []
    for i, (p, n) in enumerate(line_points):
        along = (line_points[min(i + 1, steps - 1)][0] - line_points[max(i - 1, 0)][0]).normalized()
        across = along.cross(n).normalized()
        w = wide(i / (steps - 1)) if callable(wide) else wide
        grid.append([p - across * w / 2, p + n * 0.003, p + across * w / 2])
    return piece(name, grid, region, weigh, thick=thick, line=line)


# ---------- extra bones: chains that the game moves by itself
bpy.context.view_layer.objects.active = rig
extra = {}


def chain(name, way, parent):
    extra[name] = ([V(p) for p in way], parent)


def hang(name, i_rows, across=None):
    """weights for a hanging grid: the first row stays with the parent, further down the chain takes over"""
    many = len(across) if across else 1

    def weigh(i, j, p, cols):
        parent, links = extra[name + ("0" if across else "")][1], len(extra[name + ("0" if across else "")][0]) - 1
        t = i / (i_rows - 1) * links
        x = j / (cols - 1) * (many - 1) if across else 0
        out = {}
        for c, cw in ((int(x), 1 - x % 1), (min(many - 1, int(x) + 1), x % 1)):
            tag = f"spring_{name}{c if across else ''}_"
            k, f = min(links - 1, int(t)), t - min(links - 1, int(t))
            soft = min(1, max(0, f))
            last = M + parent if k == 0 else f"{tag}{k - 1}"
            for bone, w in ((last, (1 - soft) * (1 if k == 0 else 0.5)), (f"{tag}{k}", soft if k == 0 else 0.5 + 0.5 * soft)):
                out[bone] = out.get(bone, 0) + w * cw
        return {k: w for k, w in out.items() if w > 0.004}
    return weigh


exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "outfits", job["outfit"] + ".py"), encoding="utf-8").read(), job["outfit"], "exec"))

# ---------- the body itself: only what can be seen
seen = lambda n: any(k in n for k in ("Hand", "Head", "Neck", "Foot", "Toe", "ForeArm")) or (n.endswith("Leg") and "UpLeg" not in n)
bm = bmesh.new()
bm.from_mesh(body.data)
bm.verts.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[f for f in bm.faces if not any(seen(owner[v.index]) for v in f.verts)], context="FACES")
bm.to_mesh(body.data)
bm.free()
bpy.context.view_layer.objects.active = body
m = body.modifiers.new("fewer", "DECIMATE")
m.ratio = job["body"].get("keep", 0.3)
while body.modifiers[0] != m:
    bpy.ops.object.modifier_move_up(modifier=m.name)
bpy.ops.object.modifier_apply(modifier=m.name)
while body.data.uv_layers:
    body.data.uv_layers.remove(body.data.uv_layers[0])
layer = body.data.uv_layers.new(name="UVMap")
x0, y0, w, h = REGION["skin"]
for loop in layer.data:
    loop.uv = ((x0 + 0.5) / 16, 1 - (y0 + 0.5) / 16)
for f in body.data.polygons:
    f.use_smooth = True
body.data.attributes.new("line", "FLOAT", "POINT").data.foreach_set("value", [0.7] * len(body.data.vertices))
for g in [g for g in body.vertex_groups if not g.name.startswith(M)]:
    body.vertex_groups.remove(g)
body.modifiers.clear()

# ---------- bones for the chains, then everything becomes one mesh
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
for name, (way, parent) in extra.items():
    last = rig.data.edit_bones[M + parent]
    for i in range(len(way) - 1):
        e = rig.data.edit_bones.new(name if name in ("sheath", "sheathtip", "sword", "plateLeft", "plateRight") else f"spring_{name}_{i}")
        e.head, e.tail, e.parent = way[i], way[i + 1], last
        last = e
bpy.ops.object.mode_set(mode="OBJECT")

material = bpy.data.materials.new("character")
material.use_nodes = True
bpy.ops.object.select_all(action="DESELECT")
for o in pieces + [body]:
    o.data.materials.clear()
    o.data.materials.append(material)
    o.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
body.name = body.data.name = "character"
body.parent = None

# soft shade in the folds, under the hat and between the layers, kept in the points
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 48
scene.world = scene.world or bpy.data.worlds.new("world")
scene.world.light_settings.distance = 0.35
colour = body.data.color_attributes.new("shade", "FLOAT_COLOR", "POINT")
body.data.color_attributes.active_color = colour
bpy.ops.object.select_all(action="DESELECT")
body.select_set(True)
bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
line = body.data.attributes["line"]
for i, c in enumerate(body.data.color_attributes["shade"].data):
    s = c.color[0]
    c.color = (s, s, s, line.data[i].value)     # the shade, and in the alpha how thick the outline is

body.data.transform(Matrix.Translation((0, 0, LIFT)))
rig.data.transform(Matrix.Translation((0, 0, LIFT)))
arm_mod = body.modifiers.new("rig", "ARMATURE")
arm_mod.object = rig
body.parent = rig
bpy.context.view_layer.objects.active = body
bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)
bpy.ops.object.select_all(action="DESELECT")
rig.select_set(True)
body.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_format="GLB", export_animations=False, export_skins=True, export_all_influences=False,
                          export_vertex_color="ACTIVE", export_yup=True)
print("RESULT " + json.dumps({"points": len(body.data.vertices), "triangles": sum(len(f.vertices) - 2 for f in body.data.polygons), "bones": len(rig.data.bones), "pieces": len(pieces)}))

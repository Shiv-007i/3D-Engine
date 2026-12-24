"""Blender step: one mesh per material, UV0 in metres, UV1 for light, and the soft light baked once.
Run: blender -b --factory-startup -P bake.py -- job.json raw.glb out.glb light_prefix"""
import bpy, bmesh, json, math, os, random, sys
from mathutils import Vector

job_file, raw, out, light = sys.argv[sys.argv.index("--") + 1:]
raw, out, light = (os.path.abspath(p) for p in (raw, out, light))
job = json.load(open(job_file, encoding="utf-8"))
random.seed(7)

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete()
bpy.ops.import_scene.gltf(filepath=raw)
scene = bpy.context.scene


def linear(rgb):
    return [((c / 255 + 0.055) / 1.055) ** 2.4 if c > 10 else c / 255 / 12.92 for c in rgb]


# ---------- one mesh per material
meshes = [o for o in scene.objects if o.type == "MESH"]
bpy.ops.object.select_all(action="DESELECT")
for o in meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.make_single_user(object=True, obdata=True)
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
bpy.ops.object.transform_apply()
groups = {}
for o in meshes:
    groups.setdefault(o.data.materials[0].name.split(".")[0], []).append(o)
parts = []
for name, objects in groups.items():
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    if len(objects) > 1:
        bpy.ops.object.join()
    part = bpy.context.view_layer.objects.active
    part.name = part.data.name = name
    material = part.data.materials[0]
    part.data.materials.clear()
    part.data.materials.append(material)
    material.name = name
    parts.append(part)
for o in [o for o in scene.objects if o.type == "EMPTY"]:
    bpy.data.objects.remove(o)

if job.get("yardRadius"):
    bpy.ops.mesh.primitive_circle_add(vertices=48, radius=job["yardRadius"], fill_type="TRIFAN")
    yard = bpy.context.active_object
    yard.name = yard.data.name = "yard"
    yard.data.materials.append(bpy.data.materials.new("earth"))
    yard.data.materials[0].use_nodes = True
    parts.append(yard)


# ---------- UV0: metres on the surface, wood grain along each piece
def islands(bm):
    seen = set()
    for face in bm.faces:
        if face in seen:
            continue
        stack, island = [face], []
        seen.add(face)
        while stack:
            f = stack.pop()
            island.append(f)
            for v in f.verts:
                for g in v.link_faces:
                    if g not in seen:
                        seen.add(g)
                        stack.append(g)
        yield island


for part in parts:
    key = part.data.materials[0].name
    metres = job["materials"].get(key, {}).get("metres", 1)
    while part.data.uv_layers:
        part.data.uv_layers.remove(part.data.uv_layers[0])
    bm = bmesh.new()
    bm.from_mesh(part.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    uv = bm.loops.layers.uv.new("surface")
    roof = key == "roof_tile"
    for island in islands(bm):
        points = [v.co for f in island for v in f.verts]
        size = [max(p[a] for p in points) - min(p[a] for p in points) for a in range(3)]
        long = size.index(max(size))
        shift = (0, 0) if roof or key in ("earth", "plaster") else (random.random(), random.random())
        for f in island:
            n = [abs(c) for c in f.normal]
            if roof:
                axes, slope = (0, 1), 1.25
            else:
                flat = n.index(max(n))
                axes = [a for a in range(3) if a != flat]
                if key.startswith("wood"):
                    axes.sort(key=lambda a: a != long)
                elif 2 in axes:
                    axes.sort(key=lambda a: a == 2)
                slope = 1
            for loop in f.loops:
                p = loop.vert.co
                v = p[axes[1]] * slope
                if roof and p[1] > 0:
                    v = -v
                loop[uv].uv = (p[axes[0]] / metres + shift[0], v / metres + shift[1])
    bm.to_mesh(part.data)
    bm.free()
    part.data.uv_layers.new(name="light")
    part.data.uv_layers["light"].active = True

# ---------- UV1: every surface once, side by side
for part in parts:
    bpy.ops.object.select_all(action="DESELECT")
    part.select_set(True)
    bpy.context.view_layer.objects.active = part
    if part.name == "roof_tile":
        layer = part.data.uv_layers["light"]
        for f in part.data.polygons:
            under = f.normal.z < 0
            for i in f.loop_indices:
                p = part.data.vertices[part.data.loops[i].vertex_index].co
                level = 0 if abs(p.y) < 0.6 and p.z > 4.95 else 1
                layer.data[i].uv = (p.x, p.y * 1.25 + (40 if under else 0) + 100 * level)
        continue
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0)
    bpy.ops.object.mode_set(mode="OBJECT")

bpy.ops.object.select_all(action="DESELECT")
for part in parts:
    part.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.select_all(action="SELECT")
bpy.ops.uv.average_islands_scale()
bpy.ops.object.mode_set(mode="OBJECT")
for part in parts:
    if part.name == "yard":
        for d in part.data.uv_layers["light"].data:
            d.uv = d.uv * 0.3
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.uv.select_all(action="SELECT")
bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=0.0012)
bpy.ops.object.mode_set(mode="OBJECT")

# ---------- plain colours are enough for the light that bounces
size = job["lightmap"]["size"]
image = bpy.data.images.new("light", size, size, float_buffer=True)
for part in parts:
    material = part.data.materials[0]
    nodes, links = material.node_tree.nodes, material.node_tree.links
    shader = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    tint = job["materials"].get(material.name, {}).get("tint")
    if tint:
        shader.inputs["Base Color"].default_value = (*linear(tint), 1)
    shader.inputs["Metallic"].default_value = 0
    target = nodes.new("ShaderNodeTexImage")
    target.image = image
    nodes.active = target
    for polygon in part.data.polygons:
        polygon.use_smooth = part.name in ("roof_tile", "paper", "cloth")

scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
for kind in ("OPTIX", "CUDA", "NONE"):
    try:
        prefs.compute_device_type = kind
        prefs.get_devices()
        if kind == "NONE" or any(d.type == kind for d in prefs.devices):
            break
    except TypeError:
        continue
for d in prefs.devices:
    d.use = d.type == kind
scene.cycles.device = "CPU" if kind == "NONE" else "GPU"
scene.cycles.samples = job["lightmap"]["samples"]
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 5
scene.render.bake.margin = 6

look = job["light"]
world = scene.world or bpy.data.worlds.new("sky")
scene.world = world
world.use_nodes = True
nodes, links = world.node_tree.nodes, world.node_tree.links
nodes.clear()
place, split = nodes.new("ShaderNodeTexCoord"), nodes.new("ShaderNodeSeparateXYZ")
ramp, back = nodes.new("ShaderNodeValToRGB"), nodes.new("ShaderNodeBackground")
end = nodes.new("ShaderNodeOutputWorld")
ramp.color_ramp.elements[0].color = (*look["sky"]["horizon"], 1)
ramp.color_ramp.elements[1].color = (*look["sky"]["zenith"], 1)
ramp.color_ramp.elements[1].position = 0.7
links.new(place.outputs["Generated"], split.inputs[0])
links.new(split.outputs["Z"], ramp.inputs[0])
links.new(ramp.outputs[0], back.inputs[0])
links.new(back.outputs[0], end.inputs[0])

sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
sun.data.color = look["sun"]["colour"]
sun.data.angle = math.radians(1)
sun.rotation_euler = (-Vector(look["sun"]["from"])).to_track_quat("-Z", "Y").to_euler()
scene.collection.objects.link(sun)

bpy.ops.object.select_all(action="DESELECT")
for part in parts:
    part.select_set(True)
bpy.context.view_layer.objects.active = parts[0]


def bake(name, sky, sunlight, passes):
    back.inputs[1].default_value = sky
    sun.data.energy = sunlight
    bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, use_clear=True)
    image.filepath_raw = f"{light}.{name}.exr"
    image.file_format = "OPEN_EXR"
    image.save()


bake("sky", look["sky"]["strength"], 0, {"DIRECT", "INDIRECT"})
bake("bounce", 0, look["sun"]["strength"], {"INDIRECT"})

# ---------- the sum, 0 to 1 in sRGB, and how much 1 stands for
import numpy as np
total = np.zeros(size * size * 4, dtype=np.float32)
for name in ("sky", "bounce"):
    piece = bpy.data.images.load(f"{light}.{name}.exr")
    data = np.empty_like(total)
    piece.pixels.foreach_get(data)
    total += data
rgb = total.reshape(size, size, 4)[..., :3]
lit = rgb.max(axis=2)
top = float(np.percentile(lit[lit > 0.001], 99.3))
x = np.clip(rgb / top, 0, 1)
srgb = np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(x, 1 / 2.4) - 0.055)
flat = np.ones((size, size, 4), dtype=np.float32)
flat[..., :3] = srgb
result = bpy.data.images.new("result", size, size)
result.colorspace_settings.name = "Non-Color"
result.pixels.foreach_set(flat.ravel())
result.filepath_raw = f"{light}.png"
result.file_format = "PNG"
result.save()

for part in parts:
    part.data.uv_layers["surface"].active = True
    part.data.uv_layers["surface"].active_render = True
bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_format="GLB", export_tangents=False, export_animations=False)
used = float((lit > 0.001).mean())
print("RESULT " + json.dumps({"device": kind, "parts": len(parts), "lightScale": top * math.pi, "atlasUsed": round(used, 2)}))

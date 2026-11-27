"""Render the same upstream architectural geometry used by Architecture Explorer."""

import argparse
import json
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path.cwd()
parser = argparse.ArgumentParser()
parser.add_argument("--project", action="append")
parser.add_argument("--size", type=int, default=1400)
parser.add_argument("--samples", type=int, default=20)
parser.add_argument("--hero-only", action="store_true")
parser.add_argument("--skip-existing", action="store_true")
parser.add_argument("--views", type=int, nargs="+")
parser.add_argument("--portrait", action="store_true")
parser.add_argument("--engine", default="CYCLES")
parser.add_argument("--device", choices=["CPU", "CUDA", "OPTIX"], default="CPU")
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])


def rgb(hex_color):
    values = [int(hex_color[i:i+2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v < .04045 else ((v + .055) / 1.055) ** 2.4 for v in values)


def xyz(v):
    return (v[0], v[2], v[1])


def surface(name, hex_color, roughness):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    color = rgb(hex_color)
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = roughness
    if name == "glass":
        bsdf.inputs["Base Color"].default_value = (.93, .98, .97, 1)
        bsdf.inputs["Transmission Weight"].default_value = .99
        bsdf.inputs["Roughness"].default_value = .05
        bsdf.inputs["IOR"].default_value = 1.46
        return material
    if name == "light":
        bsdf.inputs["Emission Color"].default_value = (1, .65, .35, 1)
        return material
    if name == "metal":
        bsdf.inputs["Metallic"].default_value = .62
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 6 if name in {"oak", "ash", "larch"} else 3.2
    noise.inputs["Detail"].default_value = 4
    coords = nodes.new("ShaderNodeTexCoord")
    mapping = nodes.new("ShaderNodeVectorMath")
    mapping.operation = "MULTIPLY"
    mapping.inputs[1].default_value = (6, 6, .25) if name in {"oak", "ash", "larch"} else (1, 1, 1)
    links.new(coords.outputs["Object"], mapping.inputs[0])
    links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = .23
    ramp.color_ramp.elements[1].position = .81
    factors = (.58, 1.49) if name in {"grass", "foliage", "stone", "sand"} else (.78, 1.19)
    for element, factor in zip(ramp.color_ramp.elements, factors):
        element.color = (*(min(1, c * factor) for c in color), 1)
    links.new(noise.outputs["Fac"], ramp.inputs[0])
    links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    bump = nodes.new("ShaderNodeBump")
    if name == "water":
        noise.inputs["Scale"].default_value = 1.3
        bsdf.inputs["Coat Weight"].default_value = .6
        bsdf.inputs["Coat Roughness"].default_value = .16
    bump.inputs["Strength"].default_value = .23 if name == "water" else .3
    bump.inputs["Distance"].default_value = .06 if name in {"stone", "sand", "water"} else .018
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return material


def prism(name, vertices, edges):
    mesh = bpy.data.meshes.new(name)
    faces = [tuple(reversed(range(edges))), tuple(range(edges, edges * 2))]
    faces += [(i, (i+1) % edges, (i+1) % edges + edges, i + edges) for i in range(edges)]
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def crown(data, materials):
    x,y,z = data["position"]
    w,h,d = data["size"]
    seed = int((x+50)*251+(z+60)*359+y*873)
    rng = random.Random(seed)
    vertices, faces = [], []
    horizontal = w * .73
    for b in range(17):
        direction = b * 2.399 + rng.uniform(-.24,.24)
        outward = Vector((math.cos(direction),math.sin(direction),0))
        side = Vector((-outward.y,outward.x,0))
        radius = horizontal * rng.uniform(.62,1.15)
        stem = Vector((x,z,y - h*.32 + (b%6)*h*.1))
        endpoint = stem + outward * radius + Vector((0,0,rng.uniform(-.19,.27)*h))
        for j in range(60):
            f = rng.uniform(.13,1)
            width = (1-f)*radius*.34
            point = stem.lerp(endpoint,f) + side * rng.uniform(-width,width) + Vector((0,0,rng.uniform(-.17,.27)*h*(1-f)))
            tip = point + outward*rng.uniform(.11,.46)*w + side*rng.uniform(-.23,.23)*w + Vector((0,0,rng.uniform(-.07,.18)*h))
            s = side * rng.uniform(.018,.059)*w
            idx = len(vertices)
            vertices.extend((point-s,point+s,tip))
            faces.append((idx,idx+1,idx+2))
    mesh = bpy.data.meshes.new("Needle canopy")
    mesh.from_pydata(vertices,[],faces)
    obj = bpy.data.objects.new("Needle canopy",mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(materials["foliage"])
    return obj


def add_part(data, materials):
    x, y, z = data["position"]
    w, h, d = data["size"]
    shape, role, key = (data[k] for k in ("shape", "category", "material"))
    if shape == "cone":
        return crown(data,materials)
    if shape in {"gable", "triangle"}:
        outline = [(-w / 2, 0), (w / 2, 0), (0, h)]
        if shape == "gable":
            outline = [(-w/2, 0), (0, h), (w/2, 0), (w/2-.14, -.12), (0, h-.2), (-w/2+.14, -.12)]
        obj = prism(role, [(u, edge, v) for edge in [-d/2, d/2] for u, v in outline], len(outline))
        obj.location = xyz([x, y, z])
    else:
        if shape == "box":
            bpy.ops.mesh.primitive_cube_add(size=1, location=xyz([x, y, z]))
        elif shape == "organic":
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=.5, location=xyz([x, y, z]))
        elif shape == "cone":
            bpy.ops.mesh.primitive_cone_add(vertices=11, radius1=.5, radius2=.07, depth=1, location=xyz([x, y, z]))
        else:
            bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=.5, depth=1, location=xyz([x, y, z]))
        obj = bpy.context.object
        obj.name = role
        obj.scale = (w, d, h)
        if role in {"wall", "furniture", "stair", "slab", "roof"} and key != "glass" and min(w, d, h) > .07:
            bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
            bevel = obj.modifiers.new("Soft edges", "BEVEL")
            bevel.width = .027 if role == "furniture" else .009
            bevel.segments = 2
            normal = obj.modifiers.new("Corner normals", "WEIGHTED_NORMAL")
            normal.keep_sharp = True
        if shape in {"organic", "cylinder"}:
            for face in obj.data.polygons:
                face.use_smooth = shape == "organic" or abs(face.normal.z) < .5
    obj.rotation_euler.z = -data["rotation"]
    obj.data.materials.append(materials[key])
    return obj


def ground(data, materials):
    scene = data["scene"]
    terrain = "sand" if scene in {"dune", "gallery"} else "grass"
    rng = random.Random(16)
    n = 107
    verts, faces = [], []
    for iz in range(n):
        for ix in range(n):
            x, z = (ix-n//2)*1.6, (iz-n//2)*1.6
            radius = max(0, min(1, (max(abs(x)-data["extent"]*.52, abs(z)-7))/8))
            y = -.36 + radius * (.29 * math.sin(x*.42) * math.cos(z*.26) + .19 * math.sin(z*.57+x*.17))
            if scene == "fjord" and z > 6.5:
                y -= min(2.3, (z-6.5)*.4)
                if z > 29:
                    y += max(0, math.sin(x*.07 + z*.015)+.72) * min(12,(z-29)*.47)
            if scene == "dune":
                y += radius * (.85 * math.sin(z*.15+x*.04) ** 2 - .2)
            if scene == "ridge":
                y -= radius * max(0, min(3, z*.12))
            verts.append((x, z, y))
            if ix and iz:
                i = iz*n+ix
                faces.append((i-n-1, i-n, i, i-1))
    mesh = bpy.data.meshes.new("Survey terrain")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new("Survey terrain", mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(materials[terrain])
    for f in mesh.polygons:
        f.use_smooth = True
    if scene in {"fjord", "dune"}:
        bpy.ops.mesh.primitive_plane_add(size=190, location=(0, 102 if scene == "fjord" else 111, -.63))
        bpy.context.object.data.materials.append(materials["water"])
    verts, faces = [], []
    for _ in range(53000 if scene == "dune" else 49000):
        x, z = rng.uniform(-40, 40), rng.uniform(-24, 27)
        if abs(x) < data["extent"]*.53 and -7.9 < z < 7.7:
            continue
        if scene == "fjord" and z > 6.25:
            continue
        if scene == "gallery" and z > 4 and abs(x) < 10:
            continue
        if math.sin(x*.66)*math.cos(z*.49) < -.17:
            continue
        radius = max(0, min(1, (max(abs(x)-data["extent"]*.52, abs(z)-7))/8))
        y = -.36 + radius * (.29*math.sin(x*.42)*math.cos(z*.26)+.19*math.sin(z*.57+x*.17))
        if scene == "dune":
            y += radius * (.85*math.sin(z*.15+x*.04)**2-.2)
        if scene == "ridge":
            y -= radius * max(0, min(3, z*.12))
        blade = rng.uniform(.1, .6 if scene == "dune" else .33)
        w = blade * .085
        i = len(verts)
        verts.extend([(x-w,z,y), (x+w,z,y), (x+blade*.21,z+.08,y+blade)])
        faces.append((i,i+1,i+2))
    mesh = bpy.data.meshes.new("Groundcover")
    mesh.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new("Groundcover", mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(materials["grass"] if scene == "dune" else materials["foliage"])


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


TIMES = {
    "Morning": (.36, -1.13, 2.5, .55, (1, .82, .66)),
    "Daylight": (.77, -.74, 2.85, .5, (1, .94, .84)),
    "Golden Hour": (.36, 1.22, 3.1, .46, (1, .81, .60)),
    "Evening": (.09, .95, .08, .13, (.68, .75, 1)),
    "Night": (.14, .76, .03, .032, (.47, .61, 1)),
}


for source in sorted((ROOT/"public"/"architecture").glob("*.json")):
    model = json.loads(source.read_text(encoding="utf-8"))
    if args.project and model["slug"] not in args.project:
        continue
    output = ROOT/".private"/"renders"/model["slug"]
    output.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = args.engine
    if args.engine == "CYCLES":
        scene.cycles.samples = args.samples
        scene.cycles.use_denoising = True
        scene.cycles.max_bounces = 8
        scene.cycles.transmission_bounces = 6
        if args.device != "CPU":
            preferences = bpy.context.preferences.addons["cycles"].preferences
            preferences.compute_device_type = args.device
            preferences.refresh_devices()
            for device in preferences.devices:
                device.use = device.type == args.device
            if not any(device.use for device in preferences.devices):
                raise RuntimeError(f"{args.device} device unavailable")
            scene.cycles.device = "GPU"
    scene.render.image_settings.file_format = "PNG"
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"
    materials = {name:surface(name,*value) for name,value in model["palette"].items()}
    ground(model, materials)
    lamps, openings = [], []
    for part in model["parts"]:
        obj = add_part(part, materials)
        if part["material"] == "light":
            lamp = bpy.data.lights.new("Pendant light","POINT")
            lamp.color = (1, .66, .37)
            lamp.shadow_soft_size = .33
            fixture = bpy.data.objects.new("Pendant light",lamp)
            bpy.context.collection.objects.link(fixture)
            fixture.location = obj.location - Vector((0,0,.16))
            lamps.append(lamp)
        if part["category"] == "glazing" and part["size"][0] > 1 and part["position"][1] < 2:
            openings.append(part)
    fills = []
    for pane in openings:
        x,y,z = pane["position"]
        light = bpy.data.lights.new("Daylight through glazing","AREA")
        light.shape = "RECTANGLE"
        light.size = min(8, pane["size"][0])
        light.size_y = min(3, pane["size"][1])
        obj = bpy.data.objects.new("Daylight through glazing",light)
        bpy.context.collection.objects.link(obj)
        obj.location = (x,z + (-.18 if z > 0 else .18),y)
        aim(obj,(x,z*.1,max(.6,y-.7)))
        fills.append(light)
    world = bpy.data.worlds.new("Day and atmosphere")
    world.use_nodes = True
    scene.world = world
    background = world.node_tree.nodes.get("Background")
    sky = world.node_tree.nodes.new("ShaderNodeTexSky")
    sky.sky_type = "NISHITA"
    sky.sun_disc = False
    sky.air_density = 1.08
    sky.dust_density = .8
    world.node_tree.links.new(sky.outputs[0],background.inputs["Color"])
    sun = bpy.data.lights.new("Sun","SUN")
    sun.angle = math.radians(7)
    sun_obj = bpy.data.objects.new("Sun",sun)
    bpy.context.collection.objects.link(sun_obj)
    camera_data = bpy.data.cameras.new("Editorial camera")
    camera = bpy.data.objects.new("Editorial camera",camera_data)
    bpy.context.collection.objects.link(camera)
    scene.camera = camera
    for index, view in enumerate(model["views"]):
        if args.portrait and index > 0:
            break
        if args.hero_only and index > 0:
            break
        if args.views and index+1 not in args.views:
            continue
        destination = output / ("portrait.png" if args.portrait else f"{index + 1:02d}.png")
        if args.skip_existing and destination.exists():
            continue
        elevation, rotation, power, ambient, color = TIMES[view["time"]]
        sky.sun_elevation = elevation
        sky.sun_rotation = rotation
        sun_obj.location = (math.cos(rotation)*math.cos(elevation)*20, math.sin(rotation)*math.cos(elevation)*20, math.sin(elevation)*20)
        aim(sun_obj,(0,0,0))
        sun.energy, sun.color = power, color
        background.inputs["Strength"].default_value = ambient
        dark = view["time"] in {"Evening","Night"}
        for lamp in lamps:
            lamp.energy = 420 if dark else 105
        for fill in fills:
            fill.energy = 2 if dark else (185 if view["interior"] else 0)
            fill.color = (.83,.91,1)
        materials["light"].node_tree.nodes.get("Principled BSDF").inputs["Emission Strength"].default_value = 3 if dark else .55
        camera.location = xyz(view["eye"])
        aim(camera, xyz(view["target"]))
        camera_data.lens = view["lens"]
        scene.render.resolution_x = args.size if index == 0 else round(args.size * .82)
        scene.render.resolution_y = round(scene.render.resolution_x / (1.82 if index == 0 else 1.54))
        if args.portrait:
            camera_data.sensor_fit = "HORIZONTAL"
            camera_data.lens = 25
            aim(camera, xyz([2.1, 2.7, .5]))
            scene.render.resolution_y = round(args.size * 1.67)
        scene.render.filepath = str(destination)
        bpy.ops.render.render(write_still=True)

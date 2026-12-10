# The Christmas layer of the Cycles scene: what src/xmas.js adds to the game, read from the file that
# tools/still.mjs --export writes (and fixed.json beside it, for the strings of lights).
#
#   models   the generated models (sleigh, Santa, the reindeer, the tree, presents, ...), each placed by
#            the game's own matrix; the renderer's copies are far heavier than the game's
#   lights   floodlights round the tree, a key and a rim light that travel with the sleigh, lantern, nose
#   bulbs    the tree's and the street trees' lights, the sleigh's trail of sparks, falling snow: spheres
#            drawn as point clouds, seen by the camera and lighting nothing (the lamps above do that)
#   snow     lying snow, mixed into every material by the slope of the surface
#
# blender_scene.py calls build(G, ...) with its own globals G, for its helpers.
import json
import math
import os

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

SNOW = (0.80, 0.85, 0.93)
SNOW_FILL = 0.10    # night: what lying snow gives back of the windows and lamps round it, as a glow of its own
MODEL_FILL = 0.22   # night: the same for the generated models, so that a side away from every lamp is not a hole
BULB_GLOW, STREET_BULB_GLOW, SPARK_GLOW, FLAKE_GLOW = 4.0, 7.0, 14.0, 4.0
# how each model's surface is finished: roughness, clear coat, lying snow (0 = none)
GROUND_FILL = 2.0  # snow on pavements and open ground gives back this much more of the night's glow than snow on a roof: it must read as the brightest ground, not as concrete
FINISH = {
    "xmas_sleigh_hd": (0.32, 0.5, 0.0), "xmas_santa_hd": (0.6, 0.0, 0.0), "xmas_reindeer_hd": (0.62, 0.0, 0.0),
    "xmas_christmas_tree_hd": (0.55, 0.0, 0.22), "xmas_gift_box_hd": (0.3, 0.35, 0.45),
}
DEFAULT_FINISH = (0.5, 0.1, 0.35)


def game_point(p):
    return Vector((p[0], -p[2], p[1]))


def game_points(a):
    a = np.asarray(a, dtype=np.float64).reshape(-1, 3)
    return np.stack([a[:, 0], -a[:, 2], a[:, 1]], axis=1)


# ------------------------------------------------------------------ lying snow
def snow_group(G):
    """Node group: how much snow lies at a point. Keep: how much of the fall stays on this kind of
    surface; Low, High: the slope (normal's z) it starts and is whole at; Patchy: 1 = broken up by drifts."""
    math_node = G["math_node"]
    g = bpy.data.node_groups.new("lying snow", "ShaderNodeTree")
    for name, value in (("Keep", 0.93), ("Low", 0.45), ("High", 0.85), ("Patchy", 1.0)):
        s = g.interface.new_socket(name=name, in_out="INPUT", socket_type="NodeSocketFloat")
        s.default_value = value
    g.interface.new_socket(name="Cover", in_out="OUTPUT", socket_type="NodeSocketFloat")
    g.interface.new_socket(name="Colour", in_out="OUTPUT", socket_type="NodeSocketColor")
    n, L = g.nodes, g.links.new
    gin, gout = n.new("NodeGroupInput"), n.new("NodeGroupOutput")
    geo, sep = n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeSeparateXYZ")
    L(geo.outputs["True Normal"], sep.inputs[0])
    up = n.new("ShaderNodeMapRange")
    up.interpolation_type = "SMOOTHSTEP"
    L(sep.outputs["Z"], up.inputs["Value"])
    L(gin.outputs["Low"], up.inputs["From Min"])
    L(gin.outputs["High"], up.inputs["From Max"])
    drift = n.new("ShaderNodeTexNoise")
    drift.inputs["Scale"].default_value, drift.inputs["Detail"].default_value = 0.05, 3.0
    L(geo.outputs["Position"], drift.inputs["Vector"])
    t = math_node(g, "SUBTRACT", 1.0, gin.outputs["Keep"])
    lies = n.new("ShaderNodeMapRange")
    lies.interpolation_type = "SMOOTHSTEP"
    L(math_node(g, "MULTIPLY_ADD", drift.outputs["Fac"], 0.9, 0.05), lies.inputs["Value"])
    L(math_node(g, "SUBTRACT", t, 0.16), lies.inputs["From Min"])
    L(math_node(g, "ADD", t, 0.16), lies.inputs["From Max"])
    patch = G["mix_float"](g, gin.outputs["Patchy"], gin.outputs["Keep"], lies.outputs["Result"])
    L(math_node(g, "MULTIPLY", up.outputs["Result"], patch), gout.inputs["Cover"])
    grain = n.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value, grain.inputs["Detail"].default_value = 2.5, 2.0
    L(geo.outputs["Position"], grain.inputs["Vector"])
    L(G["mix_colour"](g, grain.outputs["Fac"], tuple(c * 0.9 for c in SNOW), tuple(min(1.0, c * 1.06) for c in SNOW)), gout.inputs["Colour"])
    return g


def lay_snow(G, mat, group, keep, low=0.45, high=0.85, patchy=1.0, dark=1.0, night=0.0, fill=SNOW_FILL):
    """Mix lying snow into a material's colour (and roughness), with the glow snow keeps at night."""
    nt = mat.node_tree
    bsdf = next((x for x in nt.nodes if x.type == "BSDF_PRINCIPLED"), None)
    out = next((x for x in nt.nodes if x.type == "OUTPUT_MATERIAL" and x.is_active_output), None)
    if not bsdf or not out or not out.inputs["Surface"].links:
        return False
    snow = nt.nodes.new("ShaderNodeGroup")
    snow.node_tree = group
    for key, value in (("Keep", keep), ("Low", low), ("High", high), ("Patchy", patchy)):
        snow.inputs[key].default_value = value
    cover = snow.outputs["Cover"]
    base = bsdf.inputs["Base Color"]
    under = base.links[0].from_socket if base.links else tuple(base.default_value)[:3]
    if dark < 1.0:  # what is left bare is wet and trodden
        under = G["mix_colour"](nt, 1.0, under, (dark, dark, dark), "MULTIPLY")
    nt.links.new(G["mix_colour"](nt, cover, under, snow.outputs["Colour"]), base)
    rough = bsdf.inputs["Roughness"]
    nt.links.new(G["mix_float"](nt, cover, rough.links[0].from_socket if rough.links else rough.default_value, 0.62), rough)
    metal = bsdf.inputs["Metallic"]
    if metal.links or metal.default_value > 0:
        nt.links.new(G["mix_float"](nt, cover, metal.links[0].from_socket if metal.links else metal.default_value, 0.0), metal)
    if night > 0 and fill > 0:
        had = bool(bsdf.inputs["Emission Strength"].links) or (bsdf.inputs["Emission Strength"].default_value > 0 and
              (bool(bsdf.inputs["Emission Color"].links) or max(tuple(bsdf.inputs["Emission Color"].default_value)[:3]) > 0))
        glow = nt.nodes.new("ShaderNodeEmission")
        glow.inputs["Color"].default_value = (1.0, 0.9, 0.82, 1.0)
        nt.links.new(G["math_node"](nt, "MULTIPLY", cover, fill * night), glow.inputs["Strength"])
        add = nt.nodes.new("ShaderNodeAddShader")
        nt.links.new(out.inputs["Surface"].links[0].from_socket, add.inputs[0])
        nt.links.new(glow.outputs[0], add.inputs[1])
        nt.links.new(add.outputs[0], out.inputs["Surface"])
        if not had:
            mat.cycles.emission_sampling = "NONE"  # a glow to look at: no light rays are aimed at it
    mat["snowed"] = 1
    return True


def snow_everything(G, amount, night):
    """Roofs, ledges, pavements, parks, car roofs and tree crowns under snow; roads mostly driven clear."""
    group = snow_group(G)
    city = G["city"]
    of = lambda *names: [m for name in names if name in city for m in city[name].data.materials if m]
    done = 0
    rules = [
        (of("roads", "elevated", "crossings"), dict(keep=0.36 * amount, dark=0.72)),
        (of("hard", "foot"), dict(keep=0.8 * amount, fill=SNOW_FILL * GROUND_FILL)),
        (of("ground", "outer_ground"), dict(keep=0.9 * amount, fill=SNOW_FILL * GROUND_FILL)),
        (of("green", "outer_green", "outer_hills", "outer_canopy"), dict(keep=1.0 * amount)),
        (of("buildings", "outer"), dict(keep=0.96 * amount)),
    ]
    library = lambda name: [m for c in bpy.data.collections if c.name.startswith(name) for o in c.objects if o.type == "MESH" for m in o.data.materials if m]
    rules.append((library("car types"), dict(keep=0.85 * amount, low=0.62, high=0.93, patchy=0.0)))
    # a crown in winter: bare twigs, white along the top of every bough
    trees = library("tree sources")
    for mat in trees:
        bsdf = next((x for x in mat.node_tree.nodes if x.type == "BSDF_PRINCIPLED"), None)
        if bsdf and bsdf.inputs["Base Color"].links and not mat.get("snowed"):
            nt = mat.node_tree
            twigs = G["mix_colour"](nt, 0.8 * amount, bsdf.inputs["Base Color"].links[0].from_socket, (0.085, 0.06, 0.045))
            nt.links.new(twigs, bsdf.inputs["Base Color"])
            for link in list(bsdf.inputs["Emission Color"].links):
                nt.links.remove(link)
            bsdf.inputs["Emission Strength"].default_value = 0.0
    rules.append((trees, dict(keep=0.86 * amount, low=-1.1, high=0.4, patchy=0.0, fill=SNOW_FILL * 1.6)))
    skip = set(m for c in bpy.data.collections if c.name.startswith("people") for o in c.objects if o.type == "MESH" for m in o.data.materials if m)
    rest = []
    for mat in bpy.data.materials:
        if not mat.use_nodes or mat in skip or mat.get("snowed") or mat.get("no_snow"):
            continue
        if mat.name.startswith(("Cumulus", "lamp glow", "car lamp", "xmas ")) or "water" in mat.name.lower():
            continue
        if any(mat in mats for mats, _ in rules):
            continue
        bsdf = next((x for x in mat.node_tree.nodes if x.type == "BSDF_PRINCIPLED"), None)
        if not bsdf or (not bsdf.inputs["Base Color"].links and max(tuple(bsdf.inputs["Base Color"].default_value)[:3]) < 0.004):
            continue  # (a lamp, a beam: light and nothing else)
        rest.append(mat)
    rules.append((rest, dict(keep=0.93 * amount)))  # landmarks and whatever else stands in the open
    water = [m for name in ("water", "outer_water") if name in city for m in city[name].data.materials if m]
    for mats, rule in rules:
        for mat in mats:
            if mat in water or mat.get("snowed"):
                continue
            done += bool(lay_snow(G, mat, group, night=night, **rule))
    G["log"]("snow: lying on %d materials" % done)
    return group


# ------------------------------------------------------------------ the models
def in_stride(mesh, standing, belly, phase, reach):
    """A reindeer's legs at this moment of its stride (as the game's vertex shader swings them).
    standing: the model's own vertices, in Blender's axes of the fitted model: game (x, y, z) = (x, z, -y)."""
    co = standing.copy()
    leg = np.clip((belly - co[:, 2]) / belly, 0.0, 1.0)
    fore, beat = np.where(-co[:, 1] > 0, 1.0, -1.0), math.sin(phase)
    co[:, 1] -= fore * beat * leg * leg * reach
    co[:, 2] += leg * (0.5 - 0.5 * beat) * reach * 0.55
    mesh.vertices.foreach_set("co", co.ravel())
    mesh.update()


def place_models(G, payload, folder, night, snow):
    scene, log = G["scene"], G["log"]
    to_blender = G["GAME_TO_BLENDER"]
    to_game = to_blender.inverted()
    sources, placed, standing, strides, moving = {}, [], {}, [], 0
    col = bpy.data.collections.new("xmas models")
    scene.collection.children.link(col)
    for item in payload["models"]:
        name = os.path.splitext(item["file"])[0]
        if item["role"] in ("rig", "balloon"):  # (its place among what a flight moves: src/xmas.js movingState)
            item["moving"] = moving
            moving += 1
        if name not in sources:
            path = os.path.join(folder, item["file"])
            if not os.path.exists(path):
                log("xmas: no model", path)
                sources[name] = None
                continue
            src = G["joined_mesh"](path)
            fit = Matrix([[item["fit"][c * 4 + r] for c in range(4)] for r in range(4)])
            src.data.transform(to_blender @ fit @ to_game)
            src.data.update()
            for poly in src.data.polygons:
                poly.use_smooth = True
            rough, coat, lies = FINISH.get(name, DEFAULT_FINISH)
            for mat in src.data.materials:
                bsdf = next((x for x in mat.node_tree.nodes if x.type == "BSDF_PRINCIPLED"), None) if mat and mat.use_nodes else None
                if not bsdf:
                    continue
                mat.name = "xmas " + name
                nt = mat.node_tree
                bsdf.inputs["Roughness"].default_value, bsdf.inputs["Metallic"].default_value = rough, 0.0
                bsdf.inputs["Coat Weight"].default_value = coat
                links = bsdf.inputs["Base Color"].links
                if links:
                    colour = links[0].from_socket
                    if any("tint" in other for other in payload["models"] if other["file"] == item["file"]):
                        tint = nt.nodes.new("ShaderNodeObjectInfo")  # each copy's own wrapping paper
                        colour = G["mix_colour"](nt, 1.0, colour, tint.outputs["Color"], "MULTIPLY")
                        nt.links.new(colour, bsdf.inputs["Base Color"])
                    if night > 0:
                        nt.links.new(G["mix_colour"](nt, 1.0, colour, (1.0, 0.9, 0.78), "MULTIPLY"), bsdf.inputs["Emission Color"])
                        bsdf.inputs["Emission Strength"].default_value = MODEL_FILL * night
                        mat.cycles.emission_sampling = "NONE"
                if lies > 0 and snow > 0:
                    lay_snow(G, mat, G["XMAS_SNOW"], keep=lies * snow, low=0.55, high=0.95, night=night)
                mat["snowed"] = 1
            sources[name] = src
            log("xmas model: %s, %d faces" % (name, len(src.data.polygons)))
        src = sources[name]
        if src is None:
            continue
        mesh = src.data
        if item.get("stride"):  # a reindeer in mid-stride: each copy's legs where the game had them
            belly, phase, reach = item["stride"]
            mesh = src.data.copy()
            if name not in standing:
                co = np.empty(len(mesh.vertices) * 3)
                mesh.vertices.foreach_get("co", co)
                standing[name] = co.reshape(-1, 3)
            strides.append((mesh, standing[name], belly, reach))
            in_stride(mesh, standing[name], belly, phase, reach)
        obj = bpy.data.objects.new("xmas " + name, mesh)
        obj.matrix_world = G["game_matrix"](item["matrix"])
        tint = item.get("tint") or (1, 1, 1)
        obj.color = (tint[0], tint[1], tint[2], 1.0)
        col.objects.link(obj)
        placed.append((item, obj))
    # the traces from the sleigh to its team: plain leather bars
    if payload.get("bars"):
        import bmesh
        mat, nt, bsdf = G["new_material"]("xmas leather")
        bsdf.inputs["Roughness"].default_value = 0.5
        mat["snowed"] = 1
        for i, bar in enumerate(payload["bars"]):
            mesh = bpy.data.meshes.new("trace %d" % i)
            bm = bmesh.new()
            bmesh.ops.create_cube(bm, size=1.0)
            bm.to_mesh(mesh)
            bm.free()
            mesh.transform(to_blender @ Matrix.Diagonal((*bar["size"], 1.0)) @ to_game)
            mesh.materials.append(mat)
            bsdf.inputs["Base Color"].default_value = (*bar["colour"], 1.0)
            obj = bpy.data.objects.new("xmas trace %d" % i, mesh)
            obj.matrix_world = G["game_matrix"](bar["matrix"])
            col.objects.link(obj)
            placed.append(({"role": "rig", "file": "", "trace": True}, obj))
    log("xmas: %d models placed" % len(placed))
    return placed, strides


# ------------------------------------------------------------------ lamps
def spot(scene, name, at, to, colour, watts, cone=70.0, soft=1.5, blend=0.5):
    lamp = bpy.data.lights.new(name, "SPOT")
    lamp.color, lamp.energy = colour, watts
    lamp.spot_size, lamp.spot_blend, lamp.shadow_soft_size = math.radians(cone), blend, soft
    obj = bpy.data.objects.new(name, lamp)
    obj.location = at
    obj.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(obj)
    return obj


def point(scene, name, at, colour, watts, soft=0.3):
    lamp = bpy.data.lights.new(name, "POINT")
    lamp.color, lamp.energy, lamp.shadow_soft_size = colour, watts, soft
    obj = bpy.data.objects.new(name, lamp)
    obj.location = at
    scene.collection.objects.link(obj)
    return obj


def glow_ball(G, name, at, radius, colour, strength):
    import bmesh
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=radius)
    bm.to_mesh(mesh)
    bm.free()
    mat, nt, bsdf = G["new_material"]("xmas glow " + name)
    bsdf.inputs["Base Color"].default_value = (0, 0, 0, 1)
    bsdf.inputs["Emission Color"].default_value = (*colour, 1)
    bsdf.inputs["Emission Strength"].default_value = strength
    mat.cycles.emission_sampling = "NONE"
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = at
    G["scene"].collection.objects.link(obj)
    return obj


def aim_rig_lamps(rig, centre, eye):
    """The sleigh's own lamps: a warm key from the camera's side, a cold rim from beyond, as the city and the
    moon would give, and a little from below. They keep their places round it as it flies and the camera moves."""
    lamps, away = rig
    to_eye = eye - centre
    flat = Vector((to_eye.x, to_eye.y, 0.0))
    flat = flat.normalized() if flat.length > 0.01 else Vector((1, 0, 0))
    side = Matrix.Rotation(math.radians(38), 3, "Z") @ flat
    places = (centre + side * away * 0.85 + Vector((0, 0, away * 0.5)),
              centre - (Matrix.Rotation(math.radians(-25), 3, "Z") @ flat) * away * 0.8 + Vector((0, 0, away * 0.55)),
              centre + flat * away * 0.5 - Vector((0, 0, away * 0.8)))
    for lamp, at in zip(lamps, places):
        lamp.location = at
        lamp.rotation_euler = (centre - at).to_track_quat("-Z", "Y").to_euler()


def light_it(G, payload, placed, eye, night, tree_bulbs):
    scene = G["scene"]
    if night <= 0.3:
        return {"rig": None, "lamps": []}
    k = night * G["XMAS_LIGHT"]
    # the tree: floodlit from the plaza all round, and lit from within by its own bulbs
    for item, obj in placed:
        if item["role"] != "tree":
            continue
        foot = obj.matrix_world.translation
        height = max((obj.matrix_world @ Vector(c)).z for c in obj.bound_box) - foot.z
        for i in range(6):
            a = i / 6 * math.tau + 0.3
            at = foot + Vector((math.cos(a) * height * 0.75, math.sin(a) * height * 0.75, 0.6))
            spot(scene, "tree flood %d" % i, at, foot + Vector((0, 0, height * 0.5)), (1.0, 0.86, 0.66), 11000 * k, cone=75, soft=0.8)
        if tree_bulbs is not None and len(tree_bulbs):
            for j, p in enumerate(tree_bulbs[:: max(1, len(tree_bulbs) // 36)]):
                out = Vector((p[0] - foot.x, p[1] - foot.y, 0.0))
                at = Vector(p) + (out.normalized() * 0.9 if out.length > 0.01 else Vector((0, 0, 0.9)))
                point(scene, "tree inner %d" % j, at, (1.0, 0.8, 0.5), 110 * k, soft=0.5)
    # the sleigh and its team: a warm key from the camera's side, a cold rim from beyond, as the city and the moon would give
    rig = [obj.matrix_world.translation for item, obj in placed if item["role"] == "rig" and not item.get("trace")]
    kept = {"rig": None, "lamps": []}
    if rig:
        centre = sum(rig, Vector()) / len(rig)
        reach = max((p - centre).length for p in rig) + 4.0
        away = 1.9 * reach
        cone = math.degrees(2 * math.atan(reach / away)) * 1.25
        watts = (away / 26.0) ** 2
        team = bpy.data.collections.new("xmas rig")  # these three light the sleigh and its team, and nothing else
        for item, obj in placed:
            if item["role"] == "rig":
                team.objects.link(obj)
        lamps = [spot(scene, "rig key", centre + Vector((0, 0, 1)), centre, (1.0, 0.82, 0.62), 46000 * watts * k, cone=cone, soft=2.5),
                 spot(scene, "rig rim", centre + Vector((0, 0, 1)), centre, (0.5, 0.68, 1.0), 70000 * watts * k, cone=cone, soft=2.0),
                 spot(scene, "rig under", centre + Vector((0, 0, 1)), centre, (1.0, 0.7, 0.45), 14000 * watts * k, cone=cone, soft=4.0)]
        for lamp in lamps:
            lamp.light_linking.receiver_collection = team
        kept["rig"] = (lamps, away)
        aim_rig_lamps(kept["rig"], centre, eye)
        G["log"]("xmas: sleigh lit, %.0f m from the camera, lamps %.0f m off" % ((eye - centre).length, away))
    # the big pieces: floodlit like any street display, a warm lamp and a cooler one from the camera's side
    # (from the ground in front of what stands, from the street below what floats)
    for item, obj in placed:
        if item["role"] not in ("prop", "balloon") or "gift" in item["file"]:
            continue
        corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
        low, high = min(c.z for c in corners), max(c.z for c in corners)
        tall = high - low
        if tall < 2.5:
            continue
        centre = sum(corners, Vector()) / 8
        flat = Vector((eye.x - centre.x, eye.y - centre.y, 0.0))
        flat = flat.normalized() if flat.length > 0.01 else Vector((1, 0, 0))
        for turn, colour, share in ((38, (1.0, 0.86, 0.68), 1.0), (-42, (0.86, 0.9, 1.0), 0.7)):
            way = Matrix.Rotation(math.radians(turn), 3, "Z") @ flat
            if item["role"] == "balloon":
                at = centre + way * tall * 0.8 - Vector((0, 0, min(tall * 0.8, centre.z - 1.0)))
            else:
                at = Vector((centre.x, centre.y, low + 0.5 + tall * 0.08)) + way * tall * 1.35
            d = (at - centre).length
            spot(scene, "show %s" % obj.name, at, centre + Vector((0, 0, tall * 0.08)), colour, (36.0 if item["role"] == "balloon" else 34.0) * d * d * share * k,
                 cone=math.degrees(2 * math.atan(0.7 * tall / d)) * 1.2, soft=0.25 + tall * 0.02)
    # the heralds along the walk: a small warm lamp at the feet of each, pooling on the snow (the walk's own lamps are out)
    for item, obj in placed:
        if item["role"] == "prop" and "herald" in item["file"]:
            foot = obj.matrix_world.translation
            ahead = obj.matrix_world.to_3x3() @ Vector((0.0, -1.0, 0.0))  # (the fitted model faces game +z: Blender -y)
            ahead.z = 0.0
            point(scene, "pool %s" % obj.name, foot + ahead.normalized() * 1.5 + Vector((0, 0, 0.45)), (1.0, 0.74, 0.42), 260 * k, soft=0.25)
    for lamp in payload.get("lamps", []):
        at, r = game_point(lamp["pos"]), lamp["radius"]
        if lamp["role"] == "star":
            glow_ball(G, "star", at, r * 0.5, lamp["colour"], 220.0 * night)
            point(scene, "star light", at + Vector((0, 0, r)), lamp["colour"], 1400 * k, soft=0.6)
        elif lamp["role"] == "nose":
            kept["lamps"].append((glow_ball(G, "nose", at, r * 0.5, lamp["colour"], 150.0 * night), point(scene, "nose light", at, lamp["colour"], 520 * k, soft=r)))
        else:
            kept["lamps"].append((glow_ball(G, lamp["role"], at, r * 0.45, lamp["colour"], 120.0 * night), point(scene, lamp["role"] + " light", at, lamp["colour"], 1500 * k, soft=r)))
    return kept


# ------------------------------------------------------------------ bulbs, sparks and flakes
def sphere_cloud(G, name, positions, radius, tint, gain, strength, lit=False, colour=(1, 1, 1)):
    """Many small spheres, drawn as a point cloud. radius, gain: one number or one per sphere; tint: one
    colour per sphere. They glow for the camera (and in reflections) and light nothing; with `lit`, they
    are also white bodies that catch the light (snowflakes)."""
    scene, math_node = G["scene"], G["math_node"]
    mesh = cloud_mesh(G, name, positions, radius, tint, gain)
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    mat, nt, bsdf = G["new_material"]("xmas " + name)
    bsdf.inputs["Base Color"].default_value = (*(colour if lit else (0, 0, 0)), 1)
    bsdf.inputs["Roughness"].default_value = 0.7
    if tint is not None:
        attr = nt.nodes.new("ShaderNodeAttribute")
        attr.attribute_name = "tint"
        nt.links.new(attr.outputs["Color"], bsdf.inputs["Emission Color"])
    else:
        bsdf.inputs["Emission Color"].default_value = (*colour, 1)
    g = nt.nodes.new("ShaderNodeAttribute")
    g.attribute_name = "gain"
    path = nt.nodes.new("ShaderNodeLightPath")
    seen = math_node(nt, "MAXIMUM", path.outputs["Is Camera Ray"], path.outputs["Is Glossy Ray"])
    nt.links.new(math_node(nt, "MULTIPLY", math_node(nt, "MULTIPLY", g.outputs["Fac"], strength), seen), bsdf.inputs["Emission Strength"])
    mat.cycles.emission_sampling = "NONE"
    mat["snowed"] = 1
    group = bpy.data.node_groups.new(name, "GeometryNodeTree")
    group.interface.new_socket(name="Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    group.interface.new_socket(name="Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    n, L = group.nodes, group.links.new
    gin, gout = n.new("NodeGroupInput"), n.new("NodeGroupOutput")
    points, size, paint = n.new("GeometryNodeMeshToPoints"), n.new("GeometryNodeInputNamedAttribute"), n.new("GeometryNodeSetMaterial")
    size.data_type = "FLOAT"
    size.inputs["Name"].default_value = "size"
    paint.inputs["Material"].default_value = mat
    L(gin.outputs["Geometry"], points.inputs["Mesh"])
    L(size.outputs["Attribute"], points.inputs["Radius"])
    L(points.outputs["Points"], paint.inputs["Geometry"])
    L(paint.outputs["Geometry"], gout.inputs["Geometry"])
    obj.modifiers.new("points", "NODES").node_group = group
    obj.visible_shadow = False  # (nor do they dim the lamps: a snowflake casts no shadow worth tracing)
    return obj


def seen_size(positions, eye, radius, pixel):
    """A sphere smaller than a pixel flickers: grow it to about a pixel, and dim it by as much as it grew."""
    d = np.linalg.norm(positions - np.array(eye), axis=1)
    r = np.maximum(radius, d * pixel * 0.5)
    return r, (radius / r) ** 2


def cloud_mesh(G, name, positions, radius, tint, gain):
    count = len(positions)
    return G["points_mesh"](name, positions, floats={"size": np.zeros(count) + radius, "gain": np.zeros(count) + gain}, colours={"tint": tint} if tint is not None else None)


def strings_of_lights(G, fixed, eye, pixel, night, eyes=None):
    """eyes: every place the camera will be (a shot): the street's bulbs are kept wherever any of them could make them out."""
    out, kept = {}, []
    for key, s in (fixed or {}).get("strings", {}).items():
        places = game_points(s["places"]) + np.array(game_point(s["origin"]))
        tint = np.array(s["palette"], dtype=np.float64)[np.array(s["index"], dtype=np.int64)]
        if key == "street":  # only what the camera could make out: a million more are a haze of nothing
            near = np.zeros(len(places), dtype=bool)
            for e in ([eye] if eyes is None else eyes):
                near |= np.linalg.norm(places - np.array(e), axis=1) < 2600.0
            places, tint = places[near], tint[near]
        radius = s["radius"] * (0.8 if key == "tree" else 1.15)
        r, gain = seen_size(places, eye, radius, pixel)
        obj = sphere_cloud(G, key + " bulbs", places, r, tint, gain, (BULB_GLOW if key == "tree" else STREET_BULB_GLOW) * night)
        out[key] = places
        kept.append((obj, places, radius, tint))
        G["log"]("xmas: %d %s bulbs" % (len(places), key))
    return out, kept


def spark_cloud(payload, stride, eye, pixel):
    d = np.array(payload.get("dust") or [], dtype=np.float64).reshape(-1, stride)
    places = game_points(d[:, :3]) if len(d) else np.zeros((0, 3))
    r, gain = seen_size(places, eye, d[:, 4] * 0.28, pixel)
    if stride > 5:  # each spark's colour is its own, whatever is alive around it
        a, b = (d[:, 5:6] * 7.919) % 1.0, (d[:, 5:6] * 3.137) % 1.0
    else:
        a, b = np.random.default_rng(7).random((len(d), 1)), np.random.default_rng(8).random((len(d), 1))
    warm = np.array([1.0, 0.78, 0.42]) * (0.55 + 0.45 * a) + np.array([0.0, 0.0, 0.25]) * b
    if SPARK_GOLD > 0:  # deeper gold, for a trail seen as one bright mass (which otherwise burns out to white)
        gold = np.array([1.0, 0.56, 0.13]) * (0.5 + 0.5 * a) + np.array([0.0, 0.08, 0.0]) * b
        warm = warm * (1.0 - SPARK_GOLD) + gold * SPARK_GOLD
    return places, r, warm, gain * d[:, 3]


def sparks(G, payload, eye, pixel, night, always=False):
    stride = int(payload.get("dustStride", 5))
    places, r, warm, gain = spark_cloud(payload, stride, eye, pixel)
    if not len(places) and not always:
        return None
    obj = sphere_cloud(G, "sleigh sparks", places, r, warm, gain, SPARK_GLOW * SPARK_GAIN * max(night, 0.3))
    G["log"]("xmas: %d sparks in the sleigh's trail" % len(places))
    return obj


SPARK_GAIN, SPARK_GOLD = 1.0, 0.0  # (set by build: how bright the sleigh's dust is, and how far towards deep gold)
FLAKES = (("near", 36000, 90.0, 0.016, 1.0), ("mid", 80000, 320.0, 0.03, 1.0), ("far", 90000, 1100.0, 0.06, 0.8))


def flakes(seeds, box, tall, eye, seconds):
    """Where a layer's flakes are: each falls (and drifts a little on the wind) in its own place in the
    world, and the layer is a box round the camera that hands a flake leaving one side back in at the other."""
    eye = np.array(eye)
    size = np.array([box, box, tall])
    p = seeds * size + np.array([0.35, 0.2, -1.4]) * seconds
    p = (p - eye + size * np.array([0.5, 0.5, 0.45])) % size - size * np.array([0.5, 0.5, 0.45]) + eye
    return p[(p[:, 2] > 0.2) & (np.linalg.norm(p - eye, axis=1) > 2.2)]


def snowfall(G, eye, pixel, night, amount, seconds=0.0):
    """Falling snow round the camera: thick close by, thinning into the distance."""
    kept = []
    if amount <= 0:
        return kept
    rng = np.random.default_rng(2026)
    for name, count, box, radius, glow in FLAKES:
        tall = box * (1.0 if name == "near" else 0.55)
        seeds = rng.random((int(count * amount), 3))
        p = flakes(seeds, box, tall, eye, seconds)
        r, gain = seen_size(p, eye, radius, pixel * 0.8)
        obj = sphere_cloud(G, "snowfall " + name, p, r, None, gain * glow, FLAKE_GLOW * max(night, 0.15), lit=True, colour=(0.9, 0.93, 1.0))
        kept.append((obj, seeds, box, tall, radius, glow))
    G["log"]("xmas: snow falling")
    return kept


def snow_drifts(G, payload, night):
    """Drifts of snow lying where the game put them (the gardens' drained pools)."""
    import bmesh
    if not payload.get("drifts"):
        return
    mesh = bpy.data.meshes.new("snow drift")
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1.0)
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    mat, nt, bsdf = G["new_material"]("xmas drift")
    bsdf.inputs["Base Color"].default_value = (*SNOW, 1)
    bsdf.inputs["Roughness"].default_value = 0.85
    bsdf.inputs["Emission Color"].default_value = (*SNOW, 1)
    bsdf.inputs["Emission Strength"].default_value = SNOW_FILL * night
    mat.cycles.emission_sampling = "NONE"
    mat["snowed"] = 1
    mesh.materials.append(mat)
    for i, m in enumerate(payload["drifts"]):
        obj = bpy.data.objects.new("snow drift %d" % i, mesh)
        obj.matrix_world = G["game_matrix"](m)
        G["scene"].collection.objects.link(obj)


# ------------------------------------------------------------------ all of it
# ------------------------------------------------------------------ the street layer (src/street.js)
# (both can be set from outside for a test: STREET_GLOW=14 SIGN_GLOW=1 ./xstill.sh <view>)
STREET_GLOW = float(os.environ.get("STREET_GLOW", 9.0))   # night: how bright a lamp head, a bulb of a string or a lit signal is
SIGN_GLOW = float(os.environ.get("SIGN_GLOW", 0.55))      # night: what a street-name sign or a shop's name gives back of the light round it


def street_layer(G, path, night, snow=None):
    """What stands on the pavements, as the game built it round the camera (tools/still.mjs --export writes
    <view>.street.json): kerbs, lamps with their wreaths, signals, signs, awnings, the strings of lights."""
    import base64
    data = json.load(open(path))
    scene, made = G["scene"], []

    def mesh_of(name, pos):
        p = game_points(pos)
        n = len(p) // 3
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(p[:n * 3], [], np.arange(n * 3, dtype=np.int32).reshape(-1, 3))
        obj = bpy.data.objects.new(name, mesh)
        scene.collection.objects.link(obj)
        made.append(obj)
        return obj, mesh, n * 3

    flat = data["flat"]
    if flat["pos"]:
        obj, mesh, n = mesh_of("street pieces", flat["pos"])
        rgba = np.ones((n, 4), dtype=np.float32)
        rgba[:, :3] = np.asarray(flat["col"], dtype=np.float32).reshape(-1, 3)[:n] / 255.0
        mesh.color_attributes.new("Col", "BYTE_COLOR", "POINT").data.foreach_set("color_srgb", rgba.ravel())
        mat, nt, bsdf = G["new_material"]("street pieces")
        nt.links.new(G["vertex_colour"](nt, obj), bsdf.inputs["Base Color"])
        bsdf.inputs["Roughness"].default_value = 0.62
        mesh.materials.append(mat)
        if snow:
            lay_snow(G, mat, snow, 0.7, low=0.6, high=0.92, night=night)
    glow = data["glow"]
    if glow["pos"]:
        obj, mesh, n = mesh_of("street lights", glow["pos"])
        rgba = np.ones((n, 4), dtype=np.float32)
        rgba[:, :3] = np.asarray(glow["col"], dtype=np.float32).reshape(-1, 3)[:n]
        mesh.color_attributes.new("Col", "FLOAT_COLOR", "POINT").data.foreach_set("color", rgba.ravel())
        mat, nt, bsdf = G["new_material"]("street lights")
        bsdf.inputs["Base Color"].default_value = (0.02, 0.02, 0.02, 1)
        nt.links.new(G["vertex_colour"](nt, obj), bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = STREET_GLOW * (0.1 + 0.9 * night)
        mesh.materials.append(mat)
    for key in ("signs", "shops"):
        part = data[key]
        if not part["pos"]:
            continue
        obj, mesh, n = mesh_of("street " + key, part["pos"])
        mesh.uv_layers.new(name="UVMap").data.foreach_set("uv", np.asarray(part["uv"], dtype=np.float32)[:n * 2])
        file = os.path.splitext(path)[0] + "." + key + ".png"
        open(file, "wb").write(base64.b64decode(part["picture"].split(",")[1]))
        mat, nt, bsdf = G["new_material"]("street " + key)
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(file)
        tex.extension = "EXTEND"
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = SIGN_GLOW * night
        bsdf.inputs["Roughness"].default_value = 0.5
        mat.cycles.emission_sampling = "NONE"
        mesh.materials.append(mat)
    print("street layer: %d triangles, %d lit patches, %d + %d panels" % (len(flat["pos"]) // 9, len(glow["pos"]) // 18, len(data["signs"]["pos"]) // 18, len(data["shops"]["pos"]) // 18))
    return made


def build(G, payload, fixed, folder, eye, fov, height, night, light=1.0, falling=1.0, eyes=None, spark_gain=1.0, spark_gold=0.0):
    """eye: the camera, in Blender's axes; fov: its vertical field of view in degrees; height: of the picture
    in pixels. eyes: for a shot, places along the camera's whole way. Returns what update() needs to move it on."""
    global SPARK_GAIN, SPARK_GOLD
    SPARK_GAIN, SPARK_GOLD = spark_gain, spark_gold
    G["XMAS_LIGHT"] = light
    eye = Vector(eye)
    pixel = math.radians(fov) / height  # the angle one pixel takes up
    amount = float(payload.get("snow", 1.0))
    G["XMAS_SNOW"] = snow_everything(G, amount, night) if amount > 0 else snow_group(G)
    placed, strides = place_models(G, payload, folder, night, amount)
    snow_drifts(G, payload, night)
    bulbs, strings = strings_of_lights(G, fixed, eye, pixel, night, eyes) if night > 0.3 else ({}, [])
    lit = light_it(G, payload, placed, eye, night, bulbs.get("tree"))
    dust = sparks(G, payload, eye, pixel, night, always=eyes is not None)
    snow = snowfall(G, eye, pixel, night, amount * falling, float(payload.get("time", 0.0)))
    return {"placed": placed, "strides": strides, "strings": strings, "lit": lit, "dust": dust, "snow": snow, "night": night,
            "height": height, "stride": int(payload.get("dustStride", 5))}


def moving_objects(state):
    """What a flight moves, in the order its frames list it: the models, then the traces."""
    models = sorted(((item["moving"], obj) for item, obj in state["placed"] if "moving" in item), key=lambda pair: pair[0])
    return models, [obj for item, obj in state["placed"] if item.get("trace")]


def key_motion(G, state, frames):
    """Key the sleigh, its team, the balloons and the lamps they carry for every frame of a shot, so that
    they are where the game had them and Cycles can blur their movement along with the camera's."""
    models, traces = moving_objects(state)

    def key(obj, matrices):
        obj.rotation_mode = "QUATERNION"
        last = None
        for i, m in enumerate(matrices):
            loc, rot, scale = G["game_matrix"](m).decompose()
            if last is not None and rot.dot(last) < 0:
                rot.negate()
            last = rot
            obj.location, obj.rotation_quaternion, obj.scale = loc, rot, scale
            obj.keyframe_insert("location", frame=i)
            obj.keyframe_insert("rotation_quaternion", frame=i)
            obj.keyframe_insert("scale", frame=i)

    for index, obj in models:
        key(obj, [f["moving"][index * 16:index * 16 + 16] for f in frames])
    for index, obj in enumerate(traces):
        key(obj, [f["bars"][index * 16:index * 16 + 16] for f in frames])
    for index, pair in enumerate(state["lit"]["lamps"]):  # (the nose and the lantern: the star stays on its tree)
        for obj in pair:
            for i, f in enumerate(frames):
                obj.location = game_point(f["lamps"][index * 3:index * 3 + 3])
                obj.keyframe_insert("location", frame=i)
    G["log"]("xmas: %d models, %d traces keyed over %d frames" % (len(models), len(traces), len(frames)))


def update(G, state, frame, eye, fov):
    """Move the Christmas layer on to one frame of a shot (after the scene's own frame has been set)."""
    eye = Vector(eye)
    pixel = math.radians(fov) / state["height"]
    night = state["night"]
    # the team's legs
    for (mesh, standing, belly, reach), phase in zip(state["strides"], frame.get("stride") or []):
        in_stride(mesh, standing, belly, phase, reach)
    # the sleigh's lamps keep their places round it
    if state["lit"]["rig"]:
        rig = [game_point(frame["moving"][item["moving"] * 16 + 12:item["moving"] * 16 + 15]) for item, obj in state["placed"] if item["role"] == "rig" and "moving" in item]
        aim_rig_lamps(state["lit"]["rig"], sum(rig, Vector()) / len(rig), eye)
    # its dust, the falling snow, and how large each bulb is drawn from here
    if state["dust"]:
        places, r, warm, gain = spark_cloud(frame, state["stride"], eye, pixel)
        G["refill"]([state["dust"]], cloud_mesh(G, "sleigh sparks", places, r, warm, gain))
    for obj, seeds, box, tall, radius, glow in state["snow"]:
        p = flakes(seeds, box, tall, eye, float(frame.get("time", 0.0)))
        r, gain = seen_size(p, eye, radius, pixel * 0.8)
        G["refill"]([obj], cloud_mesh(G, obj.name, p, r, None, gain * glow))
    for obj, places, radius, tint in state["strings"]:
        r, gain = seen_size(places, eye, radius, pixel)
        G["refill"]([obj], cloud_mesh(G, obj.name, places, r, tint, gain))


def keep_out(state):
    """Where people on foot must not be: [x, y, radius] round every piece standing on the ground."""
    out = []
    for item, obj in state["placed"]:
        if item["role"] not in ("prop", "tree"):
            continue
        corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
        if min(c.z for c in corners) > 2.5:
            continue  # (hung on a wall, well over their heads)
        centre = sum(corners, Vector()) / 8
        out.append((centre.x, centre.y, 0.5 * max(max(c.x for c in corners) - min(c.x for c in corners), max(c.y for c in corners) - min(c.y for c in corners)) + 0.5))
    return out

# Builds the Manhattan scene in Blender from the game's export and renders it with Cycles.
#
#   blender -b --python blender_scene.py -- --root <folder with city.glb, scene.json, models/> \
#       --camera '{"pos":[x,y,z],"yaw":deg,"pitch":deg,"fov":deg}' --out frame.png
#
# or a whole shot, one image per frame, from a file written by tools/bake-shots.mjs (the camera move plus
# where every car and passer-by is, frame by frame):
#
#   blender -b --python blender_scene.py -- --root <folder> --shot shots/01-name.json --out-dir frames/01
#       [--frames first:end:step] [--shutter 0.5]
#
# Rendering a shot can be stopped and started again: frames already on disk are skipped.
#
# The export (tools/export-blender.mjs) carries geometry plus per-vertex numbers; the materials are
# rebuilt here as node trees. Everything in scene.json and on the command line is in the game's axes
# (+x east, +y up, +z south); GAME_TO_BLENDER turns that into Blender's (+x east, +y north, +z up).

import argparse
import json
import math
import os
import re
import sys
import time

import bpy
import numpy as np
from mathutils import Euler, Matrix, Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import blender_empire
import blender_facade

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--root", required=True)
ap.add_argument("--out", default="frame.png")
ap.add_argument("--camera", default=None, help="JSON: pos [x,y,z] in game axes, yaw and pitch in degrees, fov (vertical) in degrees")
ap.add_argument("--width", type=int, default=2560)
ap.add_argument("--height", type=int, default=1440)
ap.add_argument("--samples", type=int, default=160)
ap.add_argument("--night", type=float, default=0.0, help="0 = day, 1 = night (windows lit, sun off)")
ap.add_argument("--exposure", type=float, default=0.0, help="stops added on top of the automatic exposure")
ap.add_argument("--sun-bearing", type=float, default=285.0, help="compass bearing of the sun, degrees clockwise from north")
ap.add_argument("--sun-elevation", type=float, default=20.0, help="degrees above the horizon")
ap.add_argument("--haze", type=float, default=0.28, help="how strongly distance fades into the sky, 0..1")
ap.add_argument("--sky-dust", type=float, default=0.08, help="dust in the air: more makes a paler, hazier sky")
ap.add_argument("--sky-ozone", type=float, default=1.5, help="ozone: more makes the sky a deeper blue, most of all with a low sun")
ap.add_argument("--time", type=float, default=0.0, help="for a still: the moment, in seconds, that moving things (screens) are shown at")
ap.add_argument("--wet", type=float, default=0.0, help="rain-wet streets, 0..1 (default: dry)")
ap.add_argument("--no-trees", action="store_true")
ap.add_argument("--dry-run", action="store_true", help="build the scene and pose a few of the shot's frames, but render nothing (needs no graphics card)")
ap.add_argument("--no-extras", action="store_true", help="skip clouds and the generic city beyond the map")
ap.add_argument("--save-blend", default=None)
ap.add_argument("--shot", default=None, help="a shot baked by tools/bake-shots.mjs: render its frames instead of one still")
ap.add_argument("--out-dir", default=None, help="where a shot's frames go (00000.png, 00001.png, ...)")
ap.add_argument("--frames", default=None, help="first:end:step of the shot's frames to render, like a Python slice")
ap.add_argument("--overwrite", action="store_true", help="render frames again even if their image exists")
ap.add_argument("--filter-width", type=float, default=1.0, help="pixel filter width in pixels: Cycles' own 1.5 is soft, about 1.0 is crisp")
ap.add_argument("--ground-detail", type=int, default=1, help="1: asphalt grain and cracks, pavement flags, mottled grass; 0: the flat colours of before")
ap.add_argument("--shutter", type=float, default=0.0, help="motion blur from the camera's own movement: shutter time in frames (0.5 = 180 degrees), 0 = off")
ap.add_argument("--no-people", action="store_true")
ap.add_argument("--denoiser", default="auto", choices=("auto", "optix", "oidn"), help="auto: OptiX's on an RTX card, else Open Image Denoise")
ap.add_argument("--device", default="auto", choices=("auto", "cpu"), help="cpu: leave the graphics card alone (slow: for small test stills)")
ap.add_argument("--threads", type=int, default=0, help="with --device cpu: how many processor threads to use (0 = all)")
ap.add_argument("--noise", type=float, default=0.02, help="adaptive sampling's noise threshold: lower spends more samples where the picture is still grainy")
ap.add_argument("--game-models", action="store_true", help="use the game's lightened car, tree and landmark models rather than the originals")
ap.add_argument("--empire-top", type=int, default=1, help="1: the Empire State Building above its 81st floor is built to measure (blender_empire.py); 0: the generated model whole")
ap.add_argument("--landmark-maps", type=int, default=1, help="a landmark drawn from its original: 1 keeps its own roughness, metal and relief maps, 0 uses its colour only")
ap.add_argument("--night-sky", type=float, default=2.6, help="night: strength of the glow the sky gives back, which fills every unlit road and wall (0.6: the dark streets of the first probes)")
ap.add_argument("--lamp-glow", type=float, default=520.0, help="night: brightness of a street lamp, and with it of its pool on the pavement and its halo (300: the first probes)")
ap.add_argument("--look", default="AgX - Medium High Contrast", help="the view transform's look, e.g. 'AgX - Base Contrast' for softer shadows")
ap.add_argument("--meter-frames", default=None, help="a shot: meter the exposure over these frames (first:end:step, like --frames) rather than the ones rendered, e.g. to render a single frame exposed as in the whole shot")
ap.add_argument("--hdri", default=None, help="day: a photographed sky (equirectangular .hdr/.exr) as the sky and the light, instead of the Nishita sky and the painted clouds; its sun is turned onto --sun-bearing (its elevation is the photo's own)")
ap.add_argument("--hdri-rotation", type=float, default=0.0, help="with --hdri: degrees to turn the panorama clockwise beyond putting its sun on --sun-bearing (the sun lamp turns with it)")
ap.add_argument("--hdri-strength", type=float, default=1.0, help="with --hdri: brightness of the panorama (and its sun)")
ap.add_argument("--hdri-sun", type=float, default=1.0, help="with --hdri: the sun is cut out of the panorama's light and given to a Sun lamp of the same strength times this (crisp shadows; >1 makes up for a clipped sun); 0 keeps the photographed sun and adds no lamp")
ap.add_argument("--xmas", default=None, help="the Christmas layer: a scene written by tools/still.mjs --export (models, lamps, sparks, the camera); fixed.json beside it holds the strings of lights")
ap.add_argument("--no-street", action="store_true", help="with --xmas: leave out what stands on the pavements (<view>.street.json beside the scene)")
ap.add_argument("--xmas-light", type=float, default=1.0, help="with --xmas: brightness of the lamps on the tree and the sleigh")
ap.add_argument("--snowfall", type=float, default=1.0, help="with --xmas: how thickly snow is falling (0: none)")
ap.add_argument("--xmas-sparks", type=float, default=1.0, help="the Christmas layer: brightness of the sleigh's trail of dust")
ap.add_argument("--xmas-spark-gold", type=float, default=0.0, help="the Christmas layer: 0 the dust's pale warm colours .. 1 deep gold (for a trail seen end-on, which burns out to white)")
args = ap.parse_args(argv)
XMAS = json.load(open(args.xmas)) if args.xmas else None
if XMAS and not args.camera and not args.shot:
    args.camera = json.dumps(XMAS["camera"])
    if XMAS["camera"].get("night") and args.night == 0:
        args.night = 1.0

SHOT = json.load(open(args.shot)) if args.shot else None
if SHOT and SHOT.get("xmas") and not XMAS:  # a flight of the Christmas sleigh brings its own Christmas layer
    XMAS = {"xmas": SHOT["xmas"]}
if SHOT and SHOT.get("night") and args.night == 0:
    args.night = 1.0


T0 = time.time()
log = lambda *a: print("[scene %6.1fs]" % (time.time() - T0), *a, flush=True)
GAME_TO_BLENDER = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
scene = bpy.context.scene
data = json.load(open(os.path.join(args.root, "scene.json")))
# the ground is a stack of thin layers; what the game puts at height 0 stands on its own layer here
ROAD_LEVEL, FOOT_LEVEL = data.get("levels", {}).get("roads", 0.0), data.get("levels", {}).get("foot", 0.0)

# ------------------------------------------------------------------ node helpers
def new_material(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat, nt, bsdf


def math_node(nt, op, a, b=None, c=None):
    """A Math node; a, b, c are sockets or numbers. Returns its output socket."""
    n = nt.nodes.new("ShaderNodeMath")
    n.operation = op
    for i, v in enumerate((a, b, c)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            n.inputs[i].default_value = v
        else:
            nt.links.new(v, n.inputs[i])
    return n.outputs[0]


def mix_float(nt, fac, a, b):
    """a where fac is 0, b where it is 1."""
    n = nt.nodes.new("ShaderNodeMix")
    n.data_type = "FLOAT"
    for sock, v in ((n.inputs[0], fac), (n.inputs[2], a), (n.inputs[3], b)):
        if isinstance(v, (int, float)):
            sock.default_value = v
        else:
            nt.links.new(v, sock)
    return n.outputs[0]


def mix_colour(nt, fac, a, b, blend="MIX"):
    n = nt.nodes.new("ShaderNodeMix")
    n.data_type = "RGBA"
    n.blend_type = blend
    for sock, v in ((n.inputs[0], fac), (n.inputs[6], a), (n.inputs[7], b)):
        if isinstance(v, (int, float)):
            sock.default_value = v
        elif isinstance(v, (tuple, list)):
            sock.default_value = (*v, 1.0)
        else:
            nt.links.new(v, sock)
    return n.outputs[2]


def uv_pair(nt, name):
    """(u, v) of a UV map as the game wrote them (the importer stores v flipped)."""
    uv = nt.nodes.new("ShaderNodeUVMap")
    uv.uv_map = name
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(uv.outputs["UV"], sep.inputs[0])
    return sep.outputs["X"], math_node(nt, "SUBTRACT", 1.0, sep.outputs["Y"])


def vertex_colour(nt, obj):
    n = nt.nodes.new("ShaderNodeVertexColor")
    n.layer_name = obj.data.color_attributes[0].name if obj.data.color_attributes else ""
    return n.outputs["Color"]


def white_noise(nt, x, y):
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    for sock, v in ((comb.inputs[0], x), (comb.inputs[1], y)):
        if isinstance(v, (int, float)):
            sock.default_value = v
        else:
            nt.links.new(v, sock)
    n = nt.nodes.new("ShaderNodeTexWhiteNoise")
    n.noise_dimensions = "2D"
    nt.links.new(comb.outputs[0], n.inputs["Vector"])
    return n.outputs["Value"]


# ------------------------------------------------------------------ materials
def wet_surface(nt, bsdf, base, dry_roughness, wet, pools=1.0):
    """Ground after rain: darker and glossy, with standing water in its hollows, so that lamps, headlights
    and shop windows lie on it as streaks of light. base: the dry colour (a socket)."""
    geo = nt.nodes.new("ShaderNodeNewGeometry")

    def noise(scale, detail):
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = scale, detail
        nt.links.new(geo.outputs["Position"], n.inputs["Vector"])
        return n.outputs["Fac"]

    pool = nt.nodes.new("ShaderNodeMapRange")  # the hollows: wide, soft-edged patches a few metres across
    pool.interpolation_type = "SMOOTHSTEP"
    pool.inputs["From Min"].default_value, pool.inputs["From Max"].default_value = WET_POOLS
    pool.inputs["To Min"].default_value, pool.inputs["To Max"].default_value = 0.0, wet * pools
    nt.links.new(noise(0.11, 3.0), pool.inputs["Value"])
    pool = pool.outputs["Result"]
    damp = mix_colour(nt, 1.0, base, (1.0 - 0.4 * wet,) * 3, "MULTIPLY")
    nt.links.new(mix_colour(nt, pool, damp, (0.55, 0.55, 0.55), "MULTIPLY"), bsdf.inputs["Base Color"])
    nt.links.new(mix_float(nt, pool, dry_roughness + (WET_ROUGHNESS - dry_roughness) * wet, 0.015), bsdf.inputs["Roughness"])
    # the grain of the surface breaks a reflection up into a streak; standing water lies flat
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Distance"].default_value = 0.02
    nt.links.new(noise(7.0, 2.0), bump.inputs["Height"])
    nt.links.new(mix_float(nt, pool, 0.3, 0.0), bump.inputs["Strength"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])


GRID_ANGLE = 0.0  # which way the street grid runs (radians, modulo a quarter turn); set once the roads are in
# per kind of ground: (scale, detail, weight) of its grain, blotches and patches; scale is per metre
GROUND = {
    "asphalt": ((28.0, 4.0, 0.7), (1.3, 3.0, 0.4), (0.08, 2.0, 0.3)),
    "paving": ((22.0, 4.0, 0.4), (0.9, 3.0, 0.24), (0.06, 2.0, 0.16)),
    "grass": ((3.0, 5.0, 0.6), (0.25, 4.0, 0.5), (0.04, 2.0, 0.45)),
}
SLAB = 1.5  # metres: a pavement flag


def street_bearing(obj):
    """The direction most road edges run in, so that paving joints lie along the kerb."""
    co = np.empty(len(obj.data.vertices) * 3)
    obj.data.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3) @ np.array(obj.matrix_world)[:3, :3].T
    ed = np.empty(len(obj.data.edges) * 2, dtype=np.int32)
    obj.data.edges.foreach_get("vertices", ed)
    d = co[ed[1::2], :2] - co[ed[0::2], :2]
    hist, edges = np.histogram(np.degrees(np.arctan2(d[:, 1], d[:, 0])) % 90.0, bins=90, range=(0, 90), weights=d[:, 0] ** 2 + d[:, 1] ** 2)
    return math.radians(edges[np.argmax(hist)] + 0.5)


def ground_detail(nt, bsdf, base, kind, roughness, relief=True):
    """What a flat colour lacks from close by: the grain, blotches, seams and sealed cracks of asphalt, the
    flags, joints and gum spots of a pavement, the mottling of grass. Fine detail fades with distance from
    the camera, where it would only flicker. Returns the colour; sets the roughness, and the relief
    unless a wet surface brings its own."""
    M = lambda op, a, b=None, c=None: math_node(nt, op, a, b, c)
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    position = geo.outputs["Position"]
    cam = nt.nodes.new("ShaderNodeCameraData")

    def near(reach):  # 1 at the lens, 0 from reach metres on
        n = nt.nodes.new("ShaderNodeMapRange")
        n.inputs["From Min"].default_value, n.inputs["From Max"].default_value = 0.0, reach
        n.inputs["To Min"].default_value, n.inputs["To Max"].default_value = 1.0, 0.0
        nt.links.new(cam.outputs["View Distance"], n.inputs["Value"])
        return n.outputs["Result"]

    def noise(scale, detail, vector=position):
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = scale, detail
        nt.links.new(vector, n.inputs["Vector"])
        return n

    def spread(scale, detail):  # noise keeps to the middle of 0..1: stretched to fill it
        n = nt.nodes.new("ShaderNodeMapRange")
        n.inputs["From Min"].default_value, n.inputs["From Max"].default_value = 0.27, 0.73
        nt.links.new(noise(scale, detail).outputs["Fac"], n.inputs["Value"])
        return n.outputs["Result"]

    (fs, fd, fw), (ms, md, mw), (bs, bd, bw) = GROUND[kind]
    # the grain at two sizes: the smaller alone is lost to the denoiser a few metres from the lens
    fine = M("MULTIPLY", M("ADD", spread(fs, fd), spread(fs / 4.0, fd)), 0.5)
    mid, big = spread(ms, md), spread(bs, bd)
    fine_w = M("MULTIPLY", near(60.0 if kind == "grass" else 35.0), fw)
    shade = M("ADD", M("ADD", M("MULTIPLY", M("SUBTRACT", fine, 0.5), fine_w), M("MULTIPLY_ADD", mid, mw, 1.0 - mw / 2)), M("MULTIPLY_ADD", big, bw, -bw / 2))
    height = M("ADD", M("MULTIPLY", fine, 0.6), M("MULTIPLY", mid, 0.4))
    if kind == "grass":
        base = mix_colour(nt, M("MULTIPLY", big, 0.9), base, (1.35, 1.12, 0.55), "MULTIPLY")  # drier, yellower stretches
    colour = mix_colour(nt, 1.0, base, shade, "MULTIPLY")
    if kind == "asphalt":
        # sealed cracks: the edges of irregular cells a few metres across, in some stretches of road only
        warp = nt.nodes.new("ShaderNodeVectorMath")
        warp.operation = "ADD"
        nt.links.new(position, warp.inputs[0])
        nt.links.new(noise(0.6, 2.0).outputs["Color"], warp.inputs[1])
        cells = nt.nodes.new("ShaderNodeTexVoronoi")
        cells.feature = "DISTANCE_TO_EDGE"
        cells.inputs["Scale"].default_value = 0.2
        nt.links.new(warp.outputs[0], cells.inputs["Vector"])
        crack = M("MULTIPLY", M("MULTIPLY", M("LESS_THAN", cells.outputs["Distance"], 0.004), M("GREATER_THAN", big, 0.52)), near(120.0))
        colour = mix_colour(nt, M("MULTIPLY", crack, 0.55), colour, (0.0, 0.0, 0.0))
    elif kind == "paving":
        grid = nt.nodes.new("ShaderNodeMapping")
        grid.inputs["Rotation"].default_value = (0.0, 0.0, -GRID_ANGLE)
        grid.inputs["Scale"].default_value = (1.0 / SLAB,) * 3
        nt.links.new(position, grid.inputs["Vector"])
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(grid.outputs[0], sep.inputs[0])
        gx, gy = sep.outputs["X"], sep.outputs["Y"]
        tint = M("MULTIPLY_ADD", white_noise(nt, M("FLOOR", gx), M("FLOOR", gy)), 0.16, 0.92)  # no two flags the same grey
        to_joint = M("MINIMUM", M("PINGPONG", gx, 0.5), M("PINGPONG", gy, 0.5))
        joint = M("MULTIPLY", M("LESS_THAN", to_joint, 0.009), near(150.0))
        gum = nt.nodes.new("ShaderNodeTexVoronoi")
        gum.inputs["Scale"].default_value = 2.2
        nt.links.new(position, gum.inputs["Vector"])
        spot = M("MULTIPLY", M("MULTIPLY", M("LESS_THAN", gum.outputs["Distance"], 0.045), M("GREATER_THAN", gum.outputs["Color"], 0.6)), near(50.0))
        colour = mix_colour(nt, 1.0, colour, tint, "MULTIPLY")
        colour = mix_colour(nt, M("MAXIMUM", M("MULTIPLY", joint, 0.6), M("MULTIPLY", spot, 0.45)), colour, (0.0, 0.0, 0.0))
        height = M("MULTIPLY", height, M("SUBTRACT", 1.0, joint))
    nt.links.new(M("MULTIPLY_ADD", mid, 0.24, roughness - 0.12), bsdf.inputs["Roughness"])
    if relief:
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Distance"].default_value = 0.05 if kind == "grass" else 0.012
        nt.links.new(height, bump.inputs["Height"])
        nt.links.new(near(80.0), bump.inputs["Strength"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return colour


def plain_material(obj, roughness=0.9, wet=0.0, kind=None):
    mat, nt, bsdf = new_material(obj.name)
    base = vertex_colour(nt, obj)
    bsdf.inputs["Roughness"].default_value = roughness
    if kind and args.ground_detail:
        base = ground_detail(nt, bsdf, base, kind, roughness, relief=wet <= 0)
    nt.links.new(base, bsdf.inputs["Base Color"])
    if wet > 0:
        wet_surface(nt, bsdf, base, roughness, wet, pools=0.6)
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    return mat


# Night is lit by hand rather than measured: these levels and NIGHT_EXPOSURE belong together. A lit window
# is a few stops over mid-grey; a street lamp makes a pool about as bright as mid-grey on the pavement.
LAMP_GLOW, NIGHT_EXPOSURE = args.lamp_glow, -1.0  # (and WINDOW_GLOW in blender_facade.py)
HEADLIGHT, HEADLIGHT_SEEN = 4000.0, 700.0  # what a headlamp throws on the road, and how bright the lamp itself looks
TREE_FILL = 0.24  # night: the glow a tree's leaves keep from the street's lamps and windows
WET_ROUGHNESS, WET_POOLS = 0.22, (0.5, 0.64)  # wet asphalt between the pools; the noise levels a pool forms between
DAYLIGHT_EXPOSURE = -2.6  # stops: what the meter gives for a sunlit skyline under this sky


# The shot's clock, for anything that moves by itself (the screens of Times Square): a Value node in each
# tree that wants one, keyed to run in seconds over the shot.
CLOCKS = []


def clock_of(nt):
    node = nt.nodes.new("ShaderNodeValue")
    node.label = "clock"
    node.outputs[0].default_value = args.time
    CLOCKS.append(node)
    return node.outputs[0]


PAINT_WHITE, PAINT_YELLOW = (0.66, 0.66, 0.63), (0.6, 0.36, 0.03)


def road_material(obj, zebra=False):
    """Asphalt with the game's road paint: lane dashes, parking-lane edges, double yellow centre
    lines, stop lines, nothing inside junctions; or zebra bars for a crossing."""
    mat, nt, bsdf = new_material(obj.name)
    base = vertex_colour(nt, obj)
    M = lambda op, a, b=None, c=None: math_node(nt, op, a, b, c)
    bsdf.inputs["Roughness"].default_value = 0.82
    worn = 1.0  # how much of the paint is left: it wears off in patches
    if args.ground_detail:
        base = ground_detail(nt, bsdf, base, "asphalt", 0.82, relief=args.wet <= 0)
        wear = nt.nodes.new("ShaderNodeTexNoise")
        wear.inputs["Scale"].default_value, wear.inputs["Detail"].default_value = 4.0, 4.0
        nt.links.new(nt.nodes.new("ShaderNodeNewGeometry").outputs["Position"], wear.inputs["Vector"])
        left = nt.nodes.new("ShaderNodeMapRange")
        left.inputs["From Min"].default_value, left.inputs["From Max"].default_value = 0.34, 0.5
        left.inputs["To Min"].default_value, left.inputs["To Max"].default_value = 0.45, 1.0
        nt.links.new(wear.outputs["Fac"], left.inputs["Value"])
        worn = left.outputs["Result"]
    across, along = uv_pair(nt, "UVMap")
    if zebra:
        base = mix_colour(nt, M("MULTIPLY", M("LESS_THAN", M("FRACT", M("DIVIDE", along, 1.3)), 0.5), worn), base, PAINT_WHITE)
    else:
        length, lane_raw = uv_pair(nt, "UVMap.001")
        lanes, flags = uv_pair(nt, "UVMap.002")
        park, _ = uv_pair(nt, "UVMap.003")
        lane = M("MAXIMUM", lane_raw, 0.1)
        one_way = M("MODULO", flags, 2.0)
        two_way = M("SUBTRACT", 1.0, one_way)
        j0 = M("MODULO", M("FLOOR", M("DIVIDE", flags, 2.0)), 2.0)  # junction at the start of this stretch
        j1 = M("MODULO", M("FLOOR", M("DIVIDE", flags, 4.0)), 2.0)  # ... and at its end
        to_end = M("SUBTRACT", length, along)
        clear = M("GREATER_THAN", M("MINIMUM", mix_float(nt, j0, 1000.0, along), mix_float(nt, j1, 1000.0, to_end)), 9.0)
        painted = M("GREATER_THAN", lanes, 0.5)
        side = M("ABSOLUTE", across)
        # lane dividers: dashed, between lanes going the same way
        u = mix_float(nt, one_way, M("DIVIDE", side, lane), M("ADD", M("DIVIDE", across, lane), M("MULTIPLY", lanes, 0.5)))
        k = M("ROUND", u)
        on_line = M("LESS_THAN", M("MULTIPLY", M("ABSOLUTE", M("SUBTRACT", u, k)), lane), 0.07)
        between = M("MULTIPLY", M("GREATER_THAN", k, 0.5), M("LESS_THAN", k, M("SUBTRACT", lanes, 0.5)))
        dash = M("LESS_THAN", M("FRACT", M("DIVIDE", along, 9.0)), 0.33)
        divider = M("MULTIPLY", M("MULTIPLY", on_line, between), dash)
        edge = M("MULTIPLY", M("GREATER_THAN", park, 0.0), M("LESS_THAN", M("ABSOLUTE", M("SUBTRACT", side, park)), 0.06))
        white = M("MULTIPLY", M("MULTIPLY", M("MAXIMUM", divider, edge), clear), painted)
        centre = M("MULTIPLY", M("MULTIPLY", M("MULTIPLY", two_way, clear), painted), M("LESS_THAN", M("ABSOLUTE", M("SUBTRACT", side, 0.17)), 0.06))
        # stop lines, just short of a junction, on the half of the road driving towards it
        width = M("MULTIPLY", lanes, lane)
        in_lanes = M("LESS_THAN", side, mix_float(nt, one_way, width, M("MULTIPLY", width, 0.5)))
        stop_end = M("MULTIPLY", M("MULTIPLY", j1, M("LESS_THAN", M("ABSOLUTE", M("SUBTRACT", to_end, 9.3)), 0.25)), M("MAXIMUM", one_way, M("GREATER_THAN", across, 0.0)))
        stop_start = M("MULTIPLY", M("MULTIPLY", M("MULTIPLY", two_way, j0), M("LESS_THAN", M("ABSOLUTE", M("SUBTRACT", along, 9.3)), 0.25)), M("LESS_THAN", across, 0.0))
        stop = M("MULTIPLY", M("MULTIPLY", M("MAXIMUM", stop_end, stop_start), in_lanes), painted)
        if args.ground_detail:
            # the darker strip engines drip down the middle of each lane
            off_centre = M("MULTIPLY", M("ABSOLUTE", M("SUBTRACT", M("FRACT", u), 0.5)), lane)
            drip = nt.nodes.new("ShaderNodeMapRange")
            drip.inputs["From Min"].default_value, drip.inputs["From Max"].default_value = 0.15, 0.7
            drip.inputs["To Min"].default_value, drip.inputs["To Max"].default_value = 0.3, 0.0
            nt.links.new(off_centre, drip.inputs["Value"])
            base = mix_colour(nt, M("MULTIPLY", M("MULTIPLY", drip.outputs["Result"], painted), in_lanes), base, (0.0, 0.0, 0.0))
        base = mix_colour(nt, M("MULTIPLY", M("MAXIMUM", white, stop), worn), base, PAINT_WHITE)
        base = mix_colour(nt, M("MULTIPLY", centre, worn), base, PAINT_YELLOW)
    nt.links.new(base, bsdf.inputs["Base Color"])
    if args.wet > 0:
        wet_surface(nt, bsdf, base, 0.82, args.wet)
    obj.data.materials.clear()
    obj.data.materials.append(mat)


WIND = math.radians(35.0)  # the way the ripples on the rivers run, as an angle from +x


def water_material(obj):
    """A river in a breeze: swell, waves and chop, each drifting downwind and each fading out where it
    would be finer than a pixel, with the surface turning rougher there instead, so that a reflection is
    drawn out into a streak rather than standing in the water as in a mirror."""
    mat, nt, bsdf = new_material("water")
    M = lambda op, a, b=None, c=None: math_node(nt, op, a, b, c)
    bsdf.inputs["Base Color"].default_value = (0.012, 0.045, 0.07, 1)
    bsdf.inputs["IOR"].default_value = 1.33
    distance = nt.nodes.new("ShaderNodeCameraData").outputs["View Distance"]
    clock = clock_of(nt)

    def fade(start, end):  # 1 up to start metres from the lens, 0 from end metres on
        n = nt.nodes.new("ShaderNodeMapRange")
        n.interpolation_type = "SMOOTHSTEP"
        n.inputs["From Min"].default_value, n.inputs["From Max"].default_value = start, end
        n.inputs["To Min"].default_value, n.inputs["To Max"].default_value = 1.0, 0.0
        nt.links.new(distance, n.inputs["Value"])
        return n.outputs["Result"]

    position = nt.nodes.new("ShaderNodeNewGeometry").outputs["Position"]
    normal = None
    # (waves per metre, height in metres, metres a second downwind, where it fades out)
    for scale, height, speed, (start, end) in ((0.07, 0.3, 1.6, (1500.0, 6000.0)), (0.32, 0.1, 0.9, (350.0, 1600.0)), (1.5, 0.028, 0.5, (90.0, 420.0))):
        drift = nt.nodes.new("ShaderNodeCombineXYZ")
        nt.links.new(M("MULTIPLY", clock, -speed), drift.inputs["X"])
        grid = nt.nodes.new("ShaderNodeMapping")
        grid.vector_type = "POINT"
        grid.inputs["Rotation"].default_value = (0.0, 0.0, -WIND)
        grid.inputs["Scale"].default_value = (1.0, 0.45, 1.0)  # crests lie across the wind
        nt.links.new(position, grid.inputs["Vector"])
        moved = nt.nodes.new("ShaderNodeVectorMath")
        moved.operation = "ADD"
        nt.links.new(grid.outputs[0], moved.inputs[0])
        nt.links.new(drift.outputs[0], moved.inputs[1])
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.noise_dimensions = "4D"
        noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = scale, 2.0
        nt.links.new(moved.outputs[0], noise.inputs["Vector"])
        nt.links.new(M("MULTIPLY", clock, 0.35 * speed), noise.inputs["W"])  # and they change shape as they go
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Distance"].default_value = height
        nt.links.new(fade(start, end), bump.inputs["Strength"])
        nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        if normal is not None:
            nt.links.new(normal, bump.inputs["Normal"])
        normal = bump.outputs["Normal"]
    nt.links.new(normal, bsdf.inputs["Normal"])
    nt.links.new(M("MULTIPLY_ADD", fade(60.0, 1800.0), -0.2, 0.24), bsdf.inputs["Roughness"])  # 0.04 close by, 0.24 far off
    obj.data.materials.clear()
    obj.data.materials.append(mat)


BED_LIMIT = 1500.0  # square metres of green within about 50 m: with less than this around it, a patch is a planted bed, not a lawn


def green_nearby(obj, cell=20.0, reach=2):
    """For each face, how much of the mesh lies in the 100 m square around it. (Connected patches would
    not do: a park's lawns are many pieces that touch without sharing corners.)"""
    me = obj.data
    count = len(me.polygons)
    co = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    corner = np.empty(len(me.loops), dtype=np.int32)
    me.loops.foreach_get("vertex_index", corner)
    total, area, centre = np.empty(count, dtype=np.int32), np.empty(count), np.empty(count * 3)
    me.polygons.foreach_get("loop_total", total)
    me.polygons.foreach_get("area", area)
    me.polygons.foreach_get("center", centre)
    centre = centre.reshape(-1, 3)
    # a face's area is counted at its centre and at each of its corners, so a long one is not all in one place
    share = area / (total + 1)
    points = np.concatenate((centre[:, :2], co[corner, :2]))
    weights = np.concatenate((share, np.repeat(share, total)))
    low = points.min(axis=0) - cell * reach
    size = np.ceil((points.max(axis=0) - low) / cell).astype(int) + reach + 1
    at = ((points - low) / cell).astype(int)
    grid = np.zeros(size)
    np.add.at(grid, (at[:, 0], at[:, 1]), weights)
    around = np.zeros_like(grid)
    for dx in range(-reach, reach + 1):
        for dy in range(-reach, reach + 1):
            around += np.roll(np.roll(grid, dx, axis=0), dy, axis=1)  # (the margin left around the grid keeps this from wrapping)
    return around[at[:count, 0], at[:count, 1]], area


def planted_beds(obj):
    """A small rectangle of lawn in a Midtown pavement reads as a green sticker. Such patches become what
    is really there: a bed of low evergreen planting, dark and uneven."""
    nearby, area = green_nearby(obj)
    small = nearby < BED_LIMIT
    if not small.any():
        return
    mat, nt, bsdf = new_material("planted bed")
    M = lambda op, a, b=None, c=None: math_node(nt, op, a, b, c)
    position = nt.nodes.new("ShaderNodeNewGeometry").outputs["Position"]

    def noise(scale, detail):
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value, n.inputs["Roughness"].default_value = scale, detail, 0.65
        nt.links.new(position, n.inputs["Vector"])
        spread = nt.nodes.new("ShaderNodeMapRange")
        spread.inputs["From Min"].default_value, spread.inputs["From Max"].default_value = 0.3, 0.7
        nt.links.new(n.outputs["Fac"], spread.inputs["Value"])
        return spread.outputs["Result"]

    clumps, leaves, stretch = noise(1.1, 3.0), noise(7.0, 3.0), noise(0.12, 2.0)
    colour = mix_colour(nt, clumps, (0.012, 0.024, 0.01), (0.04, 0.075, 0.022))  # the gaps between plants, their tops
    colour = mix_colour(nt, M("MULTIPLY", leaves, 0.5), colour, (0.075, 0.11, 0.035))
    colour = mix_colour(nt, M("MULTIPLY", stretch, 0.35), colour, (0.05, 0.06, 0.03))
    nt.links.new(colour, bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.55
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Distance"].default_value = 0.35
    nt.links.new(M("ADD", clumps, M("MULTIPLY", leaves, 0.3)), bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    obj.data.materials.append(mat)
    index = np.zeros(len(area), dtype=np.int32)
    index[small] = 1
    obj.data.polygons.foreach_set("material_index", index)
    log("planted beds: %d of %d faces, %d of %d m2 of green" % (int(small.sum()), len(area), int(area[small].sum()), int(area.sum())))


# ------------------------------------------------------------------ the city
WAVES = (SHOT or {}).get("waves") or None  # the light show: [x, z, second it started], from tools/bake-shots.mjs
bpy.ops.import_scene.gltf(filepath=os.path.join(args.root, "city.glb"))
city = {o.name: o for o in scene.objects if o.type == "MESH"}
log("city imported:", ", ".join("%s %d" % (n, len(o.data.polygons)) for n, o in city.items()))
if "roads" in city:
    GRID_ANGLE = street_bearing(city["roads"])
    log("street grid runs at %.1f degrees" % math.degrees(GRID_ANGLE))
    blender_facade.GRID_ANGLE = GRID_ANGLE
if os.path.exists(os.path.join(args.root, "ads.png")):
    blender_facade.ADS = os.path.join(args.root, "ads.png")
for name, obj in city.items():
    for poly in obj.data.polygons:
        poly.use_smooth = False
    if name in ("buildings", "outer"):
        log(name, "materials:", blender_facade.apply(obj, args.night, clock_of, WAVES))
    elif name in ("water", "outer_water"):
        water_material(obj)
    elif name in ("roads", "elevated"):
        road_material(obj)
    elif name == "crossings":
        road_material(obj, zebra=True)
    else:
        plain_material(obj, 1.0 if name in ("green", "ground", "outer_green", "outer_ground", "outer_hills", "outer_canopy") else 0.85,
                       wet=args.wet * 0.8 if name in ("hard", "foot") else 0.0,
                       kind={"green": "grass", "ground": "paving", "hard": "paving", "foot": "paving"}.get(name))
        if name == "green" and args.ground_detail:
            planted_beds(obj)
    if WAVES and name in ("ground", "green", "hard", "foot", "roads", "crossings", "elevated"):
        blender_facade.ground_show(obj.data.materials[0], WAVES, clock_of)

# ------------------------------------------------------------------ landmarks
def import_glb(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.data.objects if o not in before]


def game_matrix(values):
    """A column-major 4x4 in game axes, as a Blender world transform for already-imported objects."""
    m = Matrix([[values[c * 4 + r] for c in range(4)] for r in range(4)])
    return GAME_TO_BLENDER @ m @ GAME_TO_BLENDER.inverted()


originals = []
for lm in data["landmarks"]:
    # The game's copy is cut down to tens of thousands of triangles with a 2K colour picture and nothing else.
    # The original it was made from (about two million triangles, 8K colour, roughness, metal and relief maps)
    # is used where it has been put beside it in raw/: the same shape and size, so the same placement fits.
    light = os.path.join(args.root, "models", lm["file"])
    full = os.path.join(os.path.dirname(light), "raw", os.path.basename(light))
    original = os.path.exists(full) and not args.game_models
    objs = import_glb(full if original else light)
    if original:
        originals.append(lm["id"])
    fit = game_matrix(lm["matrix"])
    for o in objs:
        if o.parent is None:
            o.matrix_world = fit @ o.matrix_world
    if lm["id"] == "empirestate" and args.empire_top:  # its top is built to measure: see blender_empire.py
        bpy.context.view_layer.update()
        blender_empire.cut_above(objs, blender_empire.CUT)
        blender_empire.build(fit, lm["height"], args.night)
    for o in objs:
        for mat in (o.data.materials if o.type == "MESH" else []):
            bsdf = mat.node_tree.nodes.get("Principled BSDF") if mat and mat.use_nodes else None
            if bsdf:
                if not (original and args.landmark_maps):  # colour only: one even, matt surface all over
                    for name in ("Roughness", "Metallic", "Normal"):
                        for link in list(bsdf.inputs[name].links):
                            mat.node_tree.links.remove(link)
                    bsdf.inputs["Roughness"].default_value = 0.6
                    bsdf.inputs["Metallic"].default_value = 0.0
                if args.night > 0:  # floodlit from below the crown, as these buildings are: warm, stronger towards the top
                    colour = bsdf.inputs["Base Color"].links
                    tex = colour[0].from_node if colour and colour[0].from_node.type == "TEX_IMAGE" else \
                        next((n for n in mat.node_tree.nodes if n.type == "TEX_IMAGE"), None)
                    if tex:
                        nt = mat.node_tree
                        geo, sep = nt.nodes.new("ShaderNodeNewGeometry"), nt.nodes.new("ShaderNodeSeparateXYZ")
                        nt.links.new(geo.outputs["Position"], sep.inputs[0])
                        rise = nt.nodes.new("ShaderNodeMapRange")
                        rise.interpolation_type = "SMOOTHSTEP"
                        rise.inputs["From Min"].default_value, rise.inputs["From Max"].default_value = 0.42 * lm["height"], 0.9 * lm["height"]
                        rise.inputs["To Min"].default_value, rise.inputs["To Max"].default_value = 0.22 * args.night, 1.5 * args.night
                        nt.links.new(sep.outputs["Z"], rise.inputs["Value"])
                        nt.links.new(mix_colour(nt, 1.0, tex.outputs["Color"], (1.0, 0.8, 0.52), "MULTIPLY"), bsdf.inputs["Emission Color"])
                        nt.links.new(rise.outputs["Result"], bsdf.inputs["Emission Strength"])
log("landmarks placed:", ", ".join(l["id"] for l in data["landmarks"]))
log("landmarks drawn from their originals:", ", ".join(originals) or "none")

# ------------------------------------------------------------------ trees
def scatter_trees():
    inst = np.array(data["trees"]["instances"], dtype=np.float64).reshape(-1, 5)
    if XMAS:  # at Christmas the Channel Gardens stand open for the heralds (as src/xmas-circuit.js clears them)
        ge = (inst[:, 0] - 465.0) * 0.8746 + (inst[:, 1] + 239.5) * 0.4848
        gn = (inst[:, 0] - 465.0) * 0.4848 - (inst[:, 1] + 239.5) * 0.8746
        inst = inst[~((ge > 25) & (ge < 94) & (np.abs(gn) < 9.5))]
    sources = bpy.data.collections.new("tree sources")  # not linked to the scene: only instanced
    group = bpy.data.node_groups.new("scatter", "GeometryNodeTree")
    group.interface.new_socket(name="Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    group.interface.new_socket(name="Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    group.interface.new_socket(name="Tree", in_out="INPUT", socket_type="NodeSocketObject")
    n = group.nodes
    gin, gout = n.new("NodeGroupInput"), n.new("NodeGroupOutput")
    info = n.new("GeometryNodeObjectInfo")
    info.inputs["As Instance"].default_value = True
    place = n.new("GeometryNodeInstanceOnPoints")
    size, turn = n.new("GeometryNodeInputNamedAttribute"), n.new("GeometryNodeInputNamedAttribute")
    size.data_type = turn.data_type = "FLOAT"
    size.inputs["Name"].default_value, turn.inputs["Name"].default_value = "tree_size", "tree_turn"
    euler, rot = n.new("ShaderNodeCombineXYZ"), n.new("FunctionNodeEulerToRotation")
    L = group.links.new
    L(gin.outputs["Geometry"], place.inputs["Points"])
    L(gin.outputs["Tree"], info.inputs["Object"])
    L(info.outputs["Geometry"], place.inputs["Instance"])
    L(turn.outputs["Attribute"], euler.inputs["Z"])
    L(euler.outputs["Vector"], rot.inputs["Euler"])
    L(rot.outputs["Rotation"], place.inputs["Rotation"])
    L(size.outputs["Attribute"], place.inputs["Scale"])
    L(place.outputs["Instances"], gout.inputs["Geometry"])

    total = 0
    for index, sp in enumerate(data["trees"]["species"]):
        if not sp["file"]:
            continue
        light = os.path.join(args.root, "models", sp["file"])
        full = os.path.join(os.path.dirname(light), "raw", os.path.basename(light))  # the originals, when they are there
        parts = [o for o in import_glb(full if os.path.exists(full) and not args.game_models else light) if o.type == "MESH"]
        for o in parts:
            o.data.transform(o.matrix_world)
            o.matrix_world = Matrix.Identity(4)
        bpy.context.view_layer.objects.active = parts[0]
        for o in bpy.data.objects:
            o.select_set(o in parts)
        if len(parts) > 1:
            bpy.ops.object.join()
        tree = bpy.context.view_layer.objects.active
        # stand it on the origin at its trunk, scaled to the species' height (as the game does)
        co = np.empty(len(tree.data.vertices) * 3)
        tree.data.vertices.foreach_get("co", co)
        co = co.reshape(-1, 3)
        z0, z1 = co[:, 2].min(), co[:, 2].max()
        foot = co[co[:, 2] < z0 + (z1 - z0) * 0.06]
        k = sp["height"] / (z1 - z0)
        tree.data.transform(Matrix.Scale(k, 4) @ Matrix.Translation((-foot[:, 0].mean(), -foot[:, 1].mean(), -z0)))
        for c in tree.users_collection:
            c.objects.unlink(tree)
        sources.objects.link(tree)
        for mat in tree.data.materials:
            bsdf = mat.node_tree.nodes.get("Principled BSDF") if mat and mat.use_nodes else None
            if bsdf:
                bsdf.inputs["Roughness"].default_value = 0.75
                bsdf.inputs["Metallic"].default_value = 0.0
                tex = next((n for n in mat.node_tree.nodes if n.type == "TEX_IMAGE"), None)
                if args.night > 0 and tex:  # or the crowns are black holes against the lit street
                    mat.node_tree.links.new(mix_colour(mat.node_tree, 1.0, tex.outputs["Color"], (1.0, 0.82, 0.6), "MULTIPLY"), bsdf.inputs["Emission Color"])
                    bsdf.inputs["Emission Strength"].default_value = TREE_FILL * args.night

        mine = inst[inst[:, 3] == index]
        mesh = bpy.data.meshes.new("trees " + sp["id"])
        pts = np.zeros((len(mine), 3))
        pts[:, 0], pts[:, 1] = mine[:, 0], -mine[:, 1]  # game (x, z) -> Blender (x, -z)
        mesh.vertices.add(len(mine))
        mesh.vertices.foreach_set("co", pts.ravel())
        mesh.attributes.new("tree_size", "FLOAT", "POINT").data.foreach_set("value", mine[:, 2])
        mesh.attributes.new("tree_turn", "FLOAT", "POINT").data.foreach_set("value", mine[:, 4])
        holder = bpy.data.objects.new("trees " + sp["id"], mesh)
        scene.collection.objects.link(holder)
        mod = holder.modifiers.new("scatter", "NODES")
        mod.node_group = group
        socket = next(s for s in group.interface.items_tree if s.name == "Tree")
        mod[socket.identifier] = tree
        total += len(mine)
    log("trees scattered:", total)


if not args.no_trees:
    scatter_trees()

# ------------------------------------------------------------------ instancing helpers
def points_mesh(name, positions, floats=None, ints=None, colours=None, vectors=None):
    """A mesh of loose vertices carrying per-point attributes, for a geometry-nodes scatter to read."""
    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(len(positions))
    mesh.vertices.foreach_set("co", np.asarray(positions, dtype=np.float64).ravel())
    for key, values in (floats or {}).items():
        mesh.attributes.new(key, "FLOAT", "POINT").data.foreach_set("value", np.asarray(values, dtype=np.float64))
    for key, values in (ints or {}).items():
        mesh.attributes.new(key, "INT", "POINT").data.foreach_set("value", np.asarray(values, dtype=np.int32))
    for key, values in (colours or {}).items():
        rgba = np.ones((len(positions), 4))
        rgba[:, :3] = values
        mesh.attributes.new(key, "FLOAT_COLOR", "POINT").data.foreach_set("color", rgba.ravel())
    for key, values in (vectors or {}).items():
        mesh.attributes.new(key, "FLOAT_VECTOR", "POINT").data.foreach_set("vector", np.asarray(values, dtype=np.float64).ravel())
    return mesh


def point_cloud(name, positions, **attributes):
    obj = bpy.data.objects.new(name, points_mesh(name, positions, **attributes))
    scene.collection.objects.link(obj)
    return obj


def refill(holders, mesh):
    """Give these objects (which share one point mesh) a new one, and throw the old one away."""
    old = holders[0].data
    for h in holders:
        h.data = mesh
    bpy.data.meshes.remove(old)


def pick_scatter_group(name):
    """Geometry nodes: on each point put the child of a collection chosen by the point's integer
    attribute "kind", turned by its "pitch" and "turn" (radians) and sized by "size". Point attributes
    such as "tint" carry over to the instances, where materials can read them."""
    group = bpy.data.node_groups.new(name, "GeometryNodeTree")
    group.interface.new_socket(name="Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    group.interface.new_socket(name="Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    group.interface.new_socket(name="Models", in_out="INPUT", socket_type="NodeSocketCollection")
    n, L = group.nodes, group.links.new
    gin, gout = n.new("NodeGroupInput"), n.new("NodeGroupOutput")
    models = n.new("GeometryNodeCollectionInfo")
    models.inputs["Separate Children"].default_value = True
    models.inputs["Reset Children"].default_value = True
    place = n.new("GeometryNodeInstanceOnPoints")
    place.inputs["Pick Instance"].default_value = True

    def named(key, kind):
        node = n.new("GeometryNodeInputNamedAttribute")
        node.data_type = kind
        node.inputs["Name"].default_value = key
        return node.outputs["Attribute"]

    euler, rot = n.new("ShaderNodeCombineXYZ"), n.new("FunctionNodeEulerToRotation")
    L(gin.outputs["Geometry"], place.inputs["Points"])
    L(gin.outputs["Models"], models.inputs["Collection"])
    L(models.outputs["Instances"], place.inputs["Instance"])
    L(named("kind", "INT"), place.inputs["Instance Index"])
    L(named("pitch", "FLOAT"), euler.inputs["X"])
    L(named("turn", "FLOAT"), euler.inputs["Z"])
    L(euler.outputs["Vector"], rot.inputs["Euler"])
    L(rot.outputs["Rotation"], place.inputs["Rotation"])
    L(named("size", "FLOAT"), place.inputs["Scale"])
    L(place.outputs["Instances"], gout.inputs["Geometry"])
    return group


def attach_scatter(holder, group, collection):
    mod = holder.modifiers.new("scatter", "NODES")
    mod.node_group = group
    mod[next(s for s in group.interface.items_tree if s.name == "Models").identifier] = collection


def joined_mesh(path):
    """Import a model and return it as one mesh object with its transforms applied."""
    parts = [o for o in import_glb(path) if o.type == "MESH"]
    for o in parts:
        o.data.transform(o.matrix_world)
        o.matrix_world = Matrix.Identity(4)
    bpy.context.view_layer.objects.active = parts[0]
    for o in bpy.data.objects:
        o.select_set(o in parts)
    if len(parts) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    for c in obj.users_collection:
        c.objects.unlink(obj)
    return obj


# ------------------------------------------------------------------ cars
def load_cars():
    """One object per car type, in a collection whose (alphabetical) order is the type index.
    Each is fitted the way the game fits it, and ends up nose along +y, wheels on z = 0."""
    library = bpy.data.collections.new("car types")
    to_game = GAME_TO_BLENDER.inverted()
    for index, tp in enumerate(data["cars"]["types"]):
        # the game draws lightened copies; a path tracer can afford the originals they were made from
        light = os.path.join(args.root, "models", tp["file"])
        full = os.path.join(os.path.dirname(light), "raw", os.path.basename(light))
        car = joined_mesh(full if os.path.exists(full) and not args.game_models else light)
        car.name = "car %02d %s" % (index, tp["id"])
        co = np.empty(len(car.data.vertices) * 3)
        car.data.vertices.foreach_get("co", co)
        co = co.reshape(-1, 3)
        gx, gy, gz = co[:, 0], co[:, 2], -co[:, 1]  # back to the game's axes
        turn = (math.pi / 2 if np.ptp(gx) > np.ptp(gz) else 0.0) + (math.pi if tp["flip"] else 0.0)
        c, s_ = math.cos(turn), math.sin(turn)
        rx, rz = gx * c + gz * s_, -gx * s_ + gz * c
        length, width = np.ptp(rz), np.ptp(rx)
        k = min(tp["len"] / length, tp["w"] * 1.06 / width)
        stretch = min(tp["len"] / (length * k), 1.12)
        fit = Matrix.Diagonal((k, k, k * stretch, 1)) @ Matrix.Translation((-(rx.min() + rx.max()) / 2, -gy.min(), -(rz.min() + rz.max()) / 2)) @ Matrix.Rotation(turn, 4, "Y")
        car.data.transform(GAME_TO_BLENDER @ fit @ to_game)
        library.objects.link(car)
        for mat in car.data.materials:
            bsdf = mat.node_tree.nodes.get("Principled BSDF") if mat and mat.use_nodes else None
            if not bsdf:
                continue
            bsdf.inputs["Roughness"].default_value = 0.3
            bsdf.inputs["Metallic"].default_value = 0.0
            bsdf.inputs["Coat Weight"].default_value = 0.4
            links = bsdf.inputs["Base Color"].links
            if links and not tp.get("ownColour"):  # body colour = the model's texture times this car's paint
                nt = mat.node_tree
                paint = nt.nodes.new("ShaderNodeAttribute")
                paint.attribute_type, paint.attribute_name = "INSTANCER", "tint"
                nt.links.new(mix_colour(nt, 1.0, links[0].from_socket, paint.outputs["Color"], "MULTIPLY"), bsdf.inputs["Base Color"])
    return library


CAR_LIBRARY = CAR_GROUP = None
if data.get("cars", {}).get("types"):
    CAR_LIBRARY, CAR_GROUP = load_cars(), pick_scatter_group("car scatter")
    p = np.array(data["cars"]["parked"], dtype=np.float64).reshape(-1, 7)
    zeros = np.zeros(len(p))
    # game (x, z) -> Blender (x, -z); a heading clockwise from north is a turn of -heading about Blender's z
    holder = point_cloud("parked cars", np.stack([p[:, 0], -p[:, 1], zeros + ROAD_LEVEL], axis=1), floats={"turn": -p[:, 2], "pitch": zeros, "size": zeros + 1}, ints={"kind": p[:, 3]}, colours={"tint": p[:, 4:7] ** 2.2})
    attach_scatter(holder, CAR_GROUP, CAR_LIBRARY)
    log("parked cars:", len(p))

# ------------------------------------------------------------------ traffic (a shot's moving cars)
def car_lights():
    """Head and tail lamps for each car type, in the same order as the car library."""
    library = bpy.data.collections.new("car lights")
    lamps = []
    for label, colour, strength in (("head", (1.0, 0.9, 0.74), HEADLIGHT), ("tail", (1.0, 0.04, 0.02), 160.0)):
        mat, nt, bsdf = new_material("car lamp " + label)
        bsdf.inputs["Base Color"].default_value = (0, 0, 0, 1)
        bsdf.inputs["Emission Color"].default_value = (*colour, 1)
        bsdf.inputs["Emission Strength"].default_value = strength * args.night
        if label == "head":  # seen directly, a lamp at full strength floods the lens; it still lights the road in full
            path = nt.nodes.new("ShaderNodeLightPath")
            nt.links.new(mix_float(nt, path.outputs["Is Camera Ray"], strength * args.night, HEADLIGHT_SEEN * args.night), bsdf.inputs["Emission Strength"])
        lamps.append(mat)
    for car in sorted(CAR_LIBRARY.objects, key=lambda o: o.name):
        co = np.empty(len(car.data.vertices) * 3)
        car.data.vertices.foreach_get("co", co)
        co = co.reshape(-1, 3)
        half, y0, y1 = np.ptp(co[:, 0]) / 2, co[:, 1].min(), co[:, 1].max()
        z = min(max(co[:, 2].max() * 0.36, 0.55), 1.0)
        verts, faces = [], []
        for y, face_y in ((y1 + 0.03, 1), (y0 - 0.03, -1)):
            for side in (-1, 1):
                x = side * half * 0.66
                n = len(verts)
                lean = 0.05 * face_y  # the top edge sits further out, so the lamp looks a little down at the road
                verts += [(x - 0.13, y, z - 0.065), (x + 0.13, y, z - 0.065), (x + 0.13, y + lean, z + 0.065), (x - 0.13, y + lean, z + 0.065)]
                faces.append((n, n + 1, n + 2, n + 3) if face_y < 0 else (n + 3, n + 2, n + 1, n))
        mesh = bpy.data.meshes.new(car.name + " lamps")
        mesh.from_pydata(verts, [], faces)
        mesh.materials.append(lamps[0])
        mesh.materials.append(lamps[1])
        mesh.polygons.foreach_set("material_index", [0, 0, 1, 1])
        library.objects.link(bpy.data.objects.new(car.name + " lamps", mesh))
    return library


TRAFFIC = []  # the objects whose points are the moving cars of the current frame
if SHOT and CAR_LIBRARY:
    type_ids = [t["id"] for t in data["cars"]["types"]]
    CAR_INDEX = np.array([type_ids.index(n) if n in type_ids else 0 for n in SHOT["carTypes"]] or [0])
    empty = points_mesh("traffic", np.zeros((0, 3)))
    TRAFFIC.append(bpy.data.objects.new("traffic", empty))
    attach_scatter(TRAFFIC[0], CAR_GROUP, CAR_LIBRARY)
    if args.night > 0.3:
        TRAFFIC.append(bpy.data.objects.new("traffic lamps", empty))
        attach_scatter(TRAFFIC[1], pick_scatter_group("car lamp scatter"), car_lights())
    for o in TRAFFIC:
        scene.collection.objects.link(o)


def place_traffic(values):
    c = np.array(values, dtype=np.float64).reshape(-1, 9)  # x, y, z, heading, pitch, type, r, g, b
    refill(TRAFFIC, points_mesh("traffic", np.stack([c[:, 0], -c[:, 2], c[:, 1] + ROAD_LEVEL], axis=1), floats={"turn": -c[:, 3], "pitch": c[:, 4], "size": np.ones(len(c))}, ints={"kind": CAR_INDEX[c[:, 5].astype(int)]}, colours={"tint": c[:, 6:9] ** 2.2}))


# ------------------------------------------------------------------ passers-by (a shot's people)
IDLE_POSES, WALK_POSES = 64, 48


def load_people(kinds):
    """A library of posed bodies. For each kind of passer-by: IDLE_POSES steps through its idle clip, then
    WALK_POSES through its walk cycle, each fitted the way the game fits them (1.75 m tall, standing
    over its own hips, facing +y). The collection's order is kind, then clip, then pose."""
    library = bpy.data.collections.new("people poses")
    manifest = json.load(open(os.path.join(args.root, "models", "people", "manifest.json")))
    clips = []
    for index, kind in enumerate(kinds):
        known = set(bpy.data.actions)
        objs = import_glb(os.path.join(args.root, "models", "people", manifest[kind]["base"]))
        arm = next(o for o in objs if o.type == "ARMATURE")
        # (the importer also makes a small sphere to draw bones with; the body is the mesh the skeleton moves)
        body = next(o for o in objs if o.type == "MESH" and any(m.type == "ARMATURE" for m in o.modifiers))
        actions = [a for a in bpy.data.actions if a not in known]
        hips = next((b.name for b in arm.pose.bones if re.search("hip|pelvis", b.name, re.I)), arm.pose.bones[0].name)
        for mat in body.data.materials:
            bsdf = mat.node_tree.nodes.get("Principled BSDF") if mat and mat.use_nodes else None
            if bsdf:
                bsdf.inputs["Roughness"].default_value = 0.8
                bsdf.inputs["Metallic"].default_value = 0.0
        anim = arm.animation_data
        for track in anim.nla_tracks:
            track.mute = True
        fit, entry = None, {}
        for clip, count in (("idle", IDLE_POSES), ("walk", WALK_POSES)):
            action = next((a for a in actions if clip in a.name.lower()), actions[0])
            anim.action = action
            if getattr(action, "slots", None):
                anim.action_slot = action.slots[0]
            f0, f1 = action.frame_range
            foot_y, foot = [], None
            for k in range(count):
                t = f0 + (f1 - f0) * k / count
                scene.frame_set(int(t), subframe=t - int(t))
                dg = bpy.context.evaluated_depsgraph_get()
                posed, rig = body.evaluated_get(dg), arm.evaluated_get(dg)
                mesh = bpy.data.meshes.new_from_object(posed, preserve_all_data_layers=True, depsgraph=dg)
                mesh.transform(posed.matrix_world)
                co = np.empty(len(mesh.vertices) * 3)
                mesh.vertices.foreach_get("co", co)
                co = co.reshape(-1, 3)
                if fit is None:
                    fit = (co[:, 2].min(), 1.75 / max(np.ptp(co[:, 2]), 1e-3))
                z0, size = fit
                h = rig.matrix_world @ rig.pose.bones[hips].head
                # imported characters face -y; a half turn about z faces them north, as heading 0 wants
                mesh.transform(Matrix.Diagonal((-size, -size, size, 1)) @ Matrix.Translation((-h.x, -h.y, -z0)))
                if foot is None:
                    foot = int(co[:, 2].argmin())
                foot_y.append(-(co[foot, 1] - h.y) * size)
                library.objects.link(bpy.data.objects.new("p%02d %s %03d" % (index, clip, k), mesh))
            # how far one loop of the clip carries someone, measured from a foot exactly as the game does
            y = np.array(foot_y)
            step = np.roll(y, -1) - y
            sign = np.sign(step)[np.abs(step) >= 0.004 * 40 / count]
            turns = int((sign[1:] != sign[:-1]).sum())
            entry[clip] = {"seconds": (f1 - f0) / scene.render.fps, "metres": max(1.0, turns * np.ptp(y))}
        clips.append(entry)
        for o in objs:
            bpy.data.objects.remove(o)
    return library, clips


PEOPLE = None
if SHOT and SHOT.get("peopleKinds") and not args.no_people and any(f["people"] for f in SHOT["frame"]):
    PEOPLE_LIBRARY, PEOPLE_CLIPS = load_people(SHOT["peopleKinds"])
    PEOPLE = bpy.data.objects.new("people", points_mesh("people", np.zeros((0, 3))))
    scene.collection.objects.link(PEOPLE)
    attach_scatter(PEOPLE, pick_scatter_group("people scatter"), PEOPLE_LIBRARY)
    log("people posed:", ", ".join("%s (walk loop %.2f m)" % (k, c["walk"]["metres"]) for k, c in zip(SHOT["peopleKinds"], PEOPLE_CLIPS)))


def place_people(values, seconds):
    """The same choice of clip and moment as the game's people.js makes."""
    p = np.array(values, dtype=np.float64).reshape(-1, 9)  # x, y, z, heading, kind, phase, speed, scale, tilt
    kind = p[:, 4].astype(int) % len(PEOPLE_CLIPS)
    down = p[:, 8] > 0
    still = (p[:, 6] < 0.25) | down
    walked = p[:, 5] / (2 * math.pi) * 1.4  # the phase turns once per 1.4 m walked
    at = np.where(still, seconds / np.array([c["idle"]["seconds"] for c in PEOPLE_CLIPS])[kind] + p[:, 0] * 0.37, walked / np.array([c["walk"]["metres"] for c in PEOPLE_CLIPS])[kind])
    at -= np.floor(at)
    pose = np.where(still, np.floor(at * IDLE_POSES), IDLE_POSES + np.floor(at * WALK_POSES))
    refill([PEOPLE], points_mesh("people", np.stack([p[:, 0], -p[:, 2], p[:, 1] + FOOT_LEVEL + np.where(down, p[:, 8] * 0.13, 0)], axis=1), floats={"turn": -p[:, 3], "pitch": p[:, 8] * math.pi / 2, "size": np.where(p[:, 7] > 0, p[:, 7], 1.0)}, ints={"kind": kind * (IDLE_POSES + WALK_POSES) + pose}))


# ------------------------------------------------------------------ the light show's balls of light in flight
ORBS = None
if SHOT and any(f.get("orbs") for f in SHOT["frame"]):
    import bmesh
    orb_mesh = bpy.data.meshes.new("orb")
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.4)
    bm.to_mesh(orb_mesh)
    bm.free()
    omat, ont, obsdf = new_material("lamp glow orb")
    obsdf.inputs["Base Color"].default_value = (0, 0, 0, 1)
    obsdf.inputs["Emission Color"].default_value = (0.75, 0.92, 1.0, 1)
    obsdf.inputs["Emission Strength"].default_value = 400.0
    orb_mesh.materials.append(omat)
    orb_lib = bpy.data.collections.new("orb")
    orb_lib.objects.link(bpy.data.objects.new("orb", orb_mesh))
    ORBS = bpy.data.objects.new("orbs", points_mesh("orbs", np.zeros((0, 3))))
    scene.collection.objects.link(ORBS)
    attach_scatter(ORBS, pick_scatter_group("orb scatter"), orb_lib)


def place_orbs(values):
    o = np.array(values, dtype=np.float64).reshape(-1, 3)
    zeros = np.zeros(len(o))
    refill([ORBS], points_mesh("orbs", np.stack([o[:, 0], -o[:, 2], o[:, 1]], axis=1), floats={"turn": zeros, "pitch": zeros, "size": zeros + 1}, ints={"kind": zeros}))


# ------------------------------------------------------------------ the light show's lasers and drones
# Where they are is worked out by src/showfx.js and written into each frame by tools/bake-shots.mjs:
# "beams": 11 numbers a beam (start x, y, z; direction x, y, z; colour r, g, b; strength; length), "drones": x, y, z each.
BEAM_GLOW, DRONE_GLOW = 3.2, 32.0  # how bright a beam and a drone look (a beam much over 4 burns out to white)
BEAM_RADIUS, DRONE_RADIUS, DRONE_FAR = 1.8, 2.6, 1000.0  # as in src/lightshow.js


def seen_only(nt, strength):
    """`strength` (a number or a socket) for the camera's own rays, nothing for the rest: light to look at
    that lights nothing, so hundreds of thin lamps add no noise to the streets below."""
    path = nt.nodes.new("ShaderNodeLightPath")
    return math_node(nt, "MULTIPLY", path.outputs["Is Camera Ray"], strength)


BEAMS = DRONES = None
if SHOT and any(f.get("beams") for f in SHOT["frame"]):
    # a beam: a thin tube along +z, one unit long (stretched to its length), its glow fading towards the far end;
    # it is light and nothing else, so what stands behind it shows through
    sides = 8
    ring = [(BEAM_RADIUS * math.cos(a * 2 * math.pi / sides), BEAM_RADIUS * math.sin(a * 2 * math.pi / sides)) for a in range(sides)]
    tube = bpy.data.meshes.new("beam")
    tube.from_pydata([(x, y, z) for z in (0.0, 1.0) for x, y in ring], [], [(i, (i + 1) % sides, sides + (i + 1) % sides, sides + i) for i in range(sides)])
    along_uv = tube.uv_layers.new(name="UVMap")
    for loop in tube.loops:
        along_uv.data[loop.index].uv = (0.0, tube.vertices[loop.vertex_index].co.z)
    bmat = bpy.data.materials.new("laser beam")
    bmat.use_nodes = True
    bnt = bmat.node_tree
    bnt.nodes.clear()
    bout, glow, clear, both = (bnt.nodes.new(k) for k in ("ShaderNodeOutputMaterial", "ShaderNodeEmission", "ShaderNodeBsdfTransparent", "ShaderNodeAddShader"))
    tint = bnt.nodes.new("ShaderNodeAttribute")
    tint.attribute_type, tint.attribute_name = "INSTANCER", "tint"
    _, along = uv_pair(bnt, "UVMap")  # (uv_pair gives 1 - v: 1 at the beam's foot, 0 at its far end)
    bnt.links.new(tint.outputs["Color"], glow.inputs["Color"])
    bnt.links.new(seen_only(bnt, math_node(bnt, "MULTIPLY", math_node(bnt, "POWER", along, 1.2), BEAM_GLOW)), glow.inputs["Strength"])
    bnt.links.new(glow.outputs[0], both.inputs[0])
    bnt.links.new(clear.outputs[0], both.inputs[1])
    bnt.links.new(both.outputs[0], bout.inputs["Surface"])
    tube.materials.append(bmat)
    beam_source = bpy.data.objects.new("beam", tube)  # not linked to the scene: only instanced

    # on each point one tube, turned to point along the point's "dir" and stretched to its "length"
    bgroup = bpy.data.node_groups.new("beam scatter", "GeometryNodeTree")
    bgroup.interface.new_socket(name="Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    bgroup.interface.new_socket(name="Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    bgroup.interface.new_socket(name="Beam", in_out="INPUT", socket_type="NodeSocketObject")
    bn, BL = bgroup.nodes, bgroup.links.new
    gin, gout, info, place = (bn.new(k) for k in ("NodeGroupInput", "NodeGroupOutput", "GeometryNodeObjectInfo", "GeometryNodeInstanceOnPoints"))
    info.inputs["As Instance"].default_value = True
    aim, length = bn.new("GeometryNodeInputNamedAttribute"), bn.new("GeometryNodeInputNamedAttribute")
    aim.data_type, length.data_type = "FLOAT_VECTOR", "FLOAT"
    aim.inputs["Name"].default_value, length.inputs["Name"].default_value = "dir", "length"
    align, stretch = bn.new("FunctionNodeAlignRotationToVector"), bn.new("ShaderNodeCombineXYZ")
    align.axis = "Z"
    stretch.inputs["X"].default_value = stretch.inputs["Y"].default_value = 1.0
    BL(gin.outputs["Geometry"], place.inputs["Points"])
    BL(gin.outputs["Beam"], info.inputs["Object"])
    BL(info.outputs["Geometry"], place.inputs["Instance"])
    BL(aim.outputs["Attribute"], align.inputs["Vector"])
    BL(align.outputs["Rotation"], place.inputs["Rotation"])
    BL(length.outputs["Attribute"], stretch.inputs["Z"])
    BL(stretch.outputs["Vector"], place.inputs["Scale"])
    BL(place.outputs["Instances"], gout.inputs["Geometry"])
    BEAMS = bpy.data.objects.new("beams", points_mesh("beams", np.zeros((0, 3))))
    scene.collection.objects.link(BEAMS)
    bmod = BEAMS.modifiers.new("scatter", "NODES")
    bmod.node_group = bgroup
    bmod[next(s for s in bgroup.interface.items_tree if s.name == "Beam").identifier] = beam_source
    log("laser beams: up to %d in a frame" % max(len(f.get("beams") or []) // 11 for f in SHOT["frame"]))

if SHOT and any(f.get("drones") for f in SHOT["frame"]):
    import bmesh
    drone_mesh = bpy.data.meshes.new("drone")
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=DRONE_RADIUS)
    bm.to_mesh(drone_mesh)
    bm.free()
    dmat, dnt, dbsdf = new_material("drone light")
    dbsdf.inputs["Base Color"].default_value = (0, 0, 0, 1)
    dbsdf.inputs["Emission Color"].default_value = (0.78, 0.9, 1.0, 1)
    dnt.links.new(seen_only(dnt, DRONE_GLOW), dbsdf.inputs["Emission Strength"])
    drone_mesh.materials.append(dmat)
    drone_lib = bpy.data.collections.new("drone")
    drone_lib.objects.link(bpy.data.objects.new("drone", drone_mesh))
    DRONES = bpy.data.objects.new("drones", points_mesh("drones", np.zeros((0, 3))))
    scene.collection.objects.link(DRONES)
    attach_scatter(DRONES, pick_scatter_group("drone scatter"), drone_lib)
    log("drones: up to %d in a frame" % max(len(f.get("drones") or []) // 3 for f in SHOT["frame"]))


def place_beams(values):
    b = np.array(values, dtype=np.float64).reshape(-1, 11)
    # game (x, y, z) -> Blender (x, -z, y), for places and directions alike
    refill([BEAMS], points_mesh("beams", np.stack([b[:, 0], -b[:, 2], b[:, 1]], axis=1), floats={"length": b[:, 10]},
                                vectors={"dir": np.stack([b[:, 3], -b[:, 5], b[:, 4]], axis=1)}, colours={"tint": b[:, 6:9] ** 2.2 * b[:, 9:10]}))


def place_drones(values, eye):
    d = np.array(values, dtype=np.float64).reshape(-1, 3)
    zeros = np.zeros(len(d))
    # a drone is a point of light: about the same size in the picture near or far (droneSize() in src/lightshow.js)
    size = np.clip(np.linalg.norm(d - np.array(eye, dtype=np.float64), axis=1) / DRONE_FAR, 0.22, 3.0)
    refill([DRONES], points_mesh("drones", np.stack([d[:, 0], -d[:, 2], d[:, 1]], axis=1), floats={"turn": zeros, "pitch": zeros, "size": size}, ints={"kind": zeros}))


# ------------------------------------------------------------------ street lamps (night)
if args.night > 0.3 and data.get("lamps"):
    lamp_mesh = bpy.data.meshes.new("lamp")
    import bmesh
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.32)
    bm.to_mesh(lamp_mesh)
    bm.free()
    glow, gnt, gbsdf = new_material("lamp glow")
    gbsdf.inputs["Emission Color"].default_value = (1.0, 0.62, 0.3, 1)
    gbsdf.inputs["Emission Strength"].default_value = LAMP_GLOW * args.night
    lamp_mesh.materials.append(glow)
    lamp_lib = bpy.data.collections.new("lamp")
    lamp_lib.objects.link(bpy.data.objects.new("lamp", lamp_mesh))
    lp = np.array(data["lamps"], dtype=np.float64).reshape(-1, 3)
    if XMAS:  # the Channel Gardens' own lamps are out at Christmas: the heralds and the tree light the walk
        ge = (lp[:, 0] - 465.0) * 0.8746 + (lp[:, 2] + 239.5) * 0.4848
        gn = (lp[:, 0] - 465.0) * 0.4848 - (lp[:, 2] + 239.5) * 0.8746
        lp = lp[~((ge > 25) & (ge < 84) & (np.abs(gn) < 9.5))]
    zeros = np.zeros(len(lp))
    holder = point_cloud("street lamps", np.stack([lp[:, 0], -lp[:, 2], lp[:, 1]], axis=1), floats={"turn": zeros, "pitch": zeros, "size": zeros + 1}, ints={"kind": zeros})
    attach_scatter(holder, pick_scatter_group("lamp scatter"), lamp_lib)
    log("street lamps:", len(lp))

# ------------------------------------------------------------------ light and sky
# By day one physical sky does everything: Blender's Nishita model with its own sun disc, so the colour
# and strength of sunlight and skylight always belong together (low sun = warm light, long shadows).
# sun_rotation is a compass bearing: 0 puts the sun due north (+y), 90 due east (+x). Measured, not assumed.
day = max(0.0, 1.0 - args.night)
SUN_CORE, SUN_VEIL = (60.0, 0.014), (2.5, 0.11)  # the sun's glare: (brightness at the sun, angle in radians it falls to a third over)
world = bpy.data.worlds.new("sky")
world.use_nodes = True
wn = world.node_tree
wn.nodes.clear()
bg = wn.nodes.new("ShaderNodeBackground")
wout = wn.nodes.new("ShaderNodeOutputWorld")
wn.links.new(bg.outputs["Background"], wout.inputs["Surface"])
HDRI = None
if day > 0.5 and args.hdri:
    # a photographed sky instead (tools/blender_extras.py): the panorama is both the sky seen and the light,
    # turned so that its sun stands on the usual bearing; its sun goes to a Sun lamp for crisp shadows
    import blender_extras as _extras
    HDRI = _extras.hdri_sky(scene, world, args.hdri, args.sun_bearing, turn_deg=args.hdri_rotation,
                            strength=args.hdri_strength, sun_scale=args.hdri_sun)
    log("hdri sky: sun %.1f deg up (the painted sky's: %.1f), bearing %.1f" % (HDRI["sun_elevation"], args.sun_elevation, HDRI["sun_bearing"]))
elif day > 0.5:
    sky = wn.nodes.new("ShaderNodeTexSky")
    sky.sky_type = "NISHITA"
    sky.sun_disc = True
    sky.sun_size = math.radians(0.9)  # a little larger than life: softer shadow edges
    sky.sun_elevation = math.radians(args.sun_elevation)
    sky.sun_rotation = math.radians(args.sun_bearing)
    sky.air_density, sky.dust_density, sky.ozone_density = 1.0, args.sky_dust, args.sky_ozone
    # The glare of the sun: the sky's own disc is a clean white circle, which no lens or eye ever sees.
    # A bright core that swallows the disc's edge and a wide faint veil; for the camera only, so the
    # light on the city stays exactly what it was.
    se, sb = math.radians(args.sun_elevation), math.radians(args.sun_bearing)
    to_sun = wn.nodes.new("ShaderNodeVectorMath")
    to_sun.operation = "DOT_PRODUCT"
    wn.links.new(wn.nodes.new("ShaderNodeTexCoord").outputs["Generated"], to_sun.inputs[0])
    to_sun.inputs[1].default_value = (math.sin(sb) * math.cos(se), math.cos(sb) * math.cos(se), math.sin(se))
    W = lambda op, a, b=None, c=None: math_node(wn, op, a, b, c)
    angle = W("ARCCOSINE", W("MINIMUM", W("MAXIMUM", to_sun.outputs["Value"], -1.0), 1.0))
    glare = W("ADD", W("MULTIPLY", W("EXPONENT", W("MULTIPLY", angle, -1.0 / SUN_CORE[1])), SUN_CORE[0]),
              W("MULTIPLY", W("EXPONENT", W("MULTIPLY", angle, -1.0 / SUN_VEIL[1])), SUN_VEIL[0]))
    glare = W("MULTIPLY", glare, wn.nodes.new("ShaderNodeLightPath").outputs["Is Camera Ray"])
    lit = wn.nodes.new("ShaderNodeMix")
    lit.data_type, lit.blend_type = "RGBA", "ADD"
    lit.inputs[0].default_value = 1.0
    wn.links.new(sky.outputs["Color"], lit.inputs[6])
    tint = wn.nodes.new("ShaderNodeMix")
    tint.data_type, tint.blend_type = "RGBA", "MULTIPLY"
    tint.inputs[0].default_value = 1.0
    tint.inputs[6].default_value = (1.0, 0.9, 0.72, 1.0)
    wn.links.new(glare, tint.inputs[7])
    wn.links.new(tint.outputs[2], lit.inputs[7])
    wn.links.new(lit.outputs[2], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 1.0
else:
    # the deep blue just after dusk, paler and warmer over the city's glow at the horizon
    coord, sep, ramp = wn.nodes.new("ShaderNodeTexCoord"), wn.nodes.new("ShaderNodeSeparateXYZ"), wn.nodes.new("ShaderNodeValToRGB")
    wn.links.new(coord.outputs["Generated"], sep.inputs[0])
    wn.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    stops = ramp.color_ramp.elements
    stops[0].position, stops[0].color = 0.0, (0.17, 0.115, 0.1, 1)
    stops[1].position, stops[1].color = 0.45, (0.008, 0.014, 0.045, 1)
    mid = stops.new(0.12)
    mid.color = (0.05, 0.05, 0.1, 1)
    wn.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = args.night_sky  # the glow a city's sky gives back: unlit walls and roads read as dark, not as holes
scene.world = world

# ------------------------------------------------------------------ clouds, and the city beyond the map
# (tools/blender_extras.py, kept beside this script; the scene still builds without it)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
try:
    import blender_extras
except ImportError:
    blender_extras = None
if blender_extras and not args.no_extras:
    if "outer" not in city:  # (an export from before the game had its own outer city)
        blender_extras.add_surroundings(scene, data)
    if day > 0.5 and not HDRI:  # (a photographed sky brings its own clouds)
        blender_extras.add_clouds(scene, world, sun_bearing_deg=args.sun_bearing, sun_elevation_deg=args.sun_elevation)
    log("extras added")

# ------------------------------------------------------------------ camera
pose = json.loads(args.camera) if args.camera else {"pos": [data["spawn"]["x"], data["spawn"]["y"], data["spawn"]["z"]], "yaw": data["spawn"].get("yaw", 0), "pitch": -9, "fov": 70}
cam_data = bpy.data.cameras.new("camera")
cam_data.sensor_fit = "VERTICAL"
cam_data.angle_y = math.radians(pose.get("fov", 70))
cam_data.clip_start, cam_data.clip_end = 0.4, 30000
cam = bpy.data.objects.new("camera", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
# the game sets camera.rotation = (pitch, -yaw, 0) in 'YXZ' order; a Blender camera looks down its own
# -z with +y up just like a three.js one, so only the world axes need converting
if "quat" in pose:  # (as the game's recorder writes it: three.js order)
    x, y, z, w = pose["quat"]
    game_cam = Matrix.Translation(pose["pos"]) @ Quaternion((w, x, y, z)).to_matrix().to_4x4()
else:
    yaw, pitch = math.radians(pose["yaw"]), math.radians(pose["pitch"])
    game_cam = Matrix.Translation(pose["pos"]) @ Matrix.Rotation(-yaw, 4, "Y") @ Matrix.Rotation(pitch, 4, "X")
cam.matrix_world = GAME_TO_BLENDER @ game_cam

# ------------------------------------------------------------------ Christmas (tools/blender_xmas.py)
XMAS_STATE, PEOPLE_KEPT = None, None
if XMAS:
    import blender_xmas
    fixed = os.path.join(os.path.dirname(os.path.abspath(args.xmas or args.shot)), "fixed.json")
    xmas_eye, xmas_fov, xmas_eyes = tuple(cam.matrix_world.translation), pose.get("fov", 70), None
    if SHOT and not args.camera:  # the layer is built for the shot's first frame, and moved on frame by frame (pose_frame)
        game_eye = lambda f: (f["cam"]["pos"][0], -f["cam"]["pos"][2], f["cam"]["pos"][1])
        xmas_eye, xmas_fov = game_eye(SHOT["frame"][0]), SHOT["frame"][0]["cam"]["fov"]
        xmas_eyes = [game_eye(f) for f in SHOT["frame"][::12]] + [game_eye(SHOT["frame"][-1])]
    XMAS_STATE = blender_xmas.build(globals(), XMAS["xmas"], json.load(open(fixed)) if os.path.exists(fixed) else None,
                                    os.path.join(args.root, "models", "xmas"), xmas_eye, xmas_fov,
                                    args.height, args.night, light=args.xmas_light, falling=args.snowfall, eyes=xmas_eyes,
                                    spark_gain=args.xmas_sparks, spark_gold=args.xmas_spark_gold)
    street_file = os.path.splitext(os.path.abspath(args.xmas))[0] + ".street.json" if args.xmas else None
    if street_file and os.path.exists(street_file) and not args.no_street:
        blender_xmas.street_layer(globals(), street_file, args.night, globals().get("XMAS_SNOW"))
    if SHOT and PEOPLE and len({len(f["people"]) for f in SHOT["frame"]}) == 1:
        # nobody walks through a nutcracker: whoever would, at any moment of the shot, is left out of all of it
        zones = blender_xmas.keep_out(XMAS_STATE)
        PEOPLE_KEPT = np.ones(len(SHOT["frame"][0]["people"]) // 9, dtype=bool)
        for f in SHOT["frame"][::3]:
            p = np.array(f["people"], dtype=np.float64).reshape(-1, 9)
            for x, y, r in zones:
                PEOPLE_KEPT &= np.hypot(p[:, 0] - x, -p[:, 2] - y) > r + 0.4
        log("xmas: %d of %d people kept clear of %d pieces" % (PEOPLE_KEPT.sum(), len(PEOPLE_KEPT), len(zones)))

FRAMES = []
if SHOT:
    # The whole move is keyed, one key per frame, so that Cycles can blur the camera's own motion.
    scene.render.fps = int(round(SHOT["fps"]))
    scene.frame_start, scene.frame_end = 0, max(0, len(SHOT["frame"]) - 1)
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
    cam.rotation_mode = "QUATERNION"
    turn, last = GAME_TO_BLENDER.to_quaternion(), None
    # (with --camera as well, the shot's world is watched from that fixed view instead: handy for checking)
    for i, f in enumerate([] if args.camera else SHOT["frame"]):
        c = f["cam"]
        x, y, z, w = c["quat"]  # three.js order
        q = turn @ Quaternion((w, x, y, z))
        if last is not None and q.dot(last) < 0:
            q.negate()  # the same rotation; keeps in-between frames from spinning the long way round
        last = q
        cam.location = (c["pos"][0], -c["pos"][2], c["pos"][1])
        cam.rotation_quaternion = q
        cam_data.angle_y = math.radians(c["fov"])
        cam.keyframe_insert("location", frame=i)
        cam.keyframe_insert("rotation_quaternion", frame=i)
        cam_data.keyframe_insert("lens", frame=i)
    first, end, step = ([int(v) if v else None for v in args.frames.split(":")] + [None, None, None])[:3] if args.frames else (None, None, None)
    FRAMES = list(range(len(SHOT["frame"])))[slice(first, end, step)]
    for node in CLOCKS:
        for i in (0, len(SHOT["frame"])):
            node.outputs[0].default_value = i / SHOT["fps"]
            node.outputs[0].keyframe_insert("default_value", frame=i)
    # clouds drift with the shot's clock
    layer = bpy.data.objects.get("Cumulus layer")
    if layer and "drift_seconds" in layer:
        for i in (0, len(SHOT["frame"])):
            layer["drift_seconds"] = i / SHOT["fps"]
            layer.keyframe_insert('["drift_seconds"]', frame=i)
    if XMAS_STATE and "xmas" in SHOT["frame"][0]:
        blender_xmas.key_motion(globals(), XMAS_STATE, [f["xmas"] for f in SHOT["frame"]])
    log("shot \"%s\": %d frames at %g fps, rendering %d of them" % (SHOT.get("name", ""), len(SHOT["frame"]), SHOT["fps"], len(FRAMES)))


def pose_frame(i):
    """Put the camera, the traffic and the people where frame i of the shot has them."""
    scene.frame_set(i)
    if TRAFFIC:
        place_traffic(SHOT["frame"][i]["cars"])
    if PEOPLE:
        people = SHOT["frame"][i]["people"]
        place_people(people if PEOPLE_KEPT is None else np.array(people, dtype=np.float64).reshape(-1, 9)[PEOPLE_KEPT], i / SHOT["fps"])
    if ORBS:
        place_orbs(SHOT["frame"][i].get("orbs") or [])
    if BEAMS:
        place_beams(SHOT["frame"][i].get("beams") or [])
    if DRONES:
        place_drones(SHOT["frame"][i].get("drones") or [], SHOT["frame"][i]["cam"]["pos"])
    if XMAS_STATE and "xmas" in SHOT["frame"][i] and not args.camera:
        c = SHOT["frame"][i]["cam"]
        blender_xmas.update(globals(), XMAS_STATE, SHOT["frame"][i]["xmas"], (c["pos"][0], -c["pos"][2], c["pos"][1]), c["fov"])

# ------------------------------------------------------------------ render settings
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
# OptiX on the render server; Metal when trying the script out on a Mac; CPU if there is no GPU
backend = None
for kind in () if args.device == "cpu" else ("OPTIX", "METAL", "CUDA"):
    try:
        prefs.compute_device_type = kind
        prefs.get_devices()
    except Exception:
        continue
    if any(d.type == kind for d in prefs.devices):
        backend = kind
        for d in prefs.devices:
            d.use = d.type == kind
        break
log("render device:", backend or "CPU")
cy = scene.cycles
cy.device = "GPU" if backend else "CPU"
if args.threads > 0:
    scene.render.threads_mode, scene.render.threads = "FIXED", args.threads
cy.samples = args.samples
cy.use_adaptive_sampling = True
cy.adaptive_threshold = args.noise
cy.use_denoising = True
cy.denoiser = "OPTIX" if backend == "OPTIX" and args.denoiser != "oidn" else "OPENIMAGEDENOISE"
if cy.denoiser == "OPENIMAGEDENOISE":
    cy.denoising_prefilter = "ACCURATE"
    if hasattr(cy, "denoising_use_gpu"):
        cy.denoising_use_gpu = bool(backend)
log("denoiser:", cy.denoiser)
cy.filter_width = args.filter_width
cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces, cy.transmission_bounces = 6, 3, 4, 2
cy.sample_clamp_indirect = 8.0
cy.caustics_reflective = cy.caustics_refractive = False
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = args.width, args.height, 100
scene.render.image_settings.file_format = "PNG"
scene.render.dither_intensity = 1.0  # or a night sky's slow gradient shows as bands in 8 bits
scene.render.filepath = os.path.abspath(args.out)
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = args.look

# ------------------------------------------------------------------ air
def add_aerial_perspective():
    """Distance fades everything towards the sky just above the horizon in the direction looked in, so the
    far ground runs into the sky without a seam. It is done inside the materials, by what the camera sees
    only, so that silhouettes stay clean and the sky itself is left alone."""
    group = bpy.data.node_groups.new("aerial perspective", "ShaderNodeTree")
    group.interface.new_socket(name="Shader", in_out="INPUT", socket_type="NodeSocketShader")
    group.interface.new_socket(name="Shader", in_out="OUTPUT", socket_type="NodeSocketShader")
    n, L = group.nodes, group.links.new
    gin, gout = n.new("NodeGroupInput"), n.new("NodeGroupOutput")
    # How much of the view is air: 1 - exp(-((distance - 150) / reach) ^ 1.5). Nothing close by, so streets
    # stay crisp; about an eighth at 2 km, nearly half at 5 km and four fifths at 10 km.
    reach = 3500.0 / max(args.haze, 1e-3)
    far = math_node(group, "MAXIMUM", math_node(group, "SUBTRACT", n.new("ShaderNodeCameraData").outputs["View Distance"], 150.0), 0.0)
    thin = math_node(group, "EXPONENT", math_node(group, "MULTIPLY", math_node(group, "POWER", math_node(group, "DIVIDE", far, reach), 1.5), -1.0))
    amount = math_node(group, "MULTIPLY", math_node(group, "SUBTRACT", 1.0, thin), n.new("ShaderNodeLightPath").outputs["Is Camera Ray"])
    air = n.new("ShaderNodeEmission")
    # the same sky as the world's, without its sun, looked up a little above the horizon
    look, flat, low = n.new("ShaderNodeVectorMath"), n.new("ShaderNodeVectorMath"), n.new("ShaderNodeVectorMath")
    look.operation, flat.operation, low.operation = "SCALE", "MULTIPLY", "ADD"
    L(n.new("ShaderNodeNewGeometry").outputs["Incoming"], look.inputs[0])
    look.inputs["Scale"].default_value = -1.0
    L(look.outputs[0], flat.inputs[0])
    flat.inputs[1].default_value = (1.0, 1.0, 0.0)
    L(flat.outputs[0], low.inputs[0])
    low.inputs[1].default_value = (0.0, 0.0, 0.035)
    if HDRI:
        # under a photographed sky: that sky's own colour just above the horizon, all round (smoothed so no
        # single cloud streaks the haze), turned the same way as the panorama
        turn = n.new("ShaderNodeMapping")
        turn.vector_type = "VECTOR"
        turn.inputs["Rotation"].default_value = (0.0, 0.0, HDRI["rotation"])
        L(low.outputs[0], turn.inputs["Vector"])
        far_sky = n.new("ShaderNodeTexEnvironment")
        far_sky.image = HDRI["horizon"]
        L(turn.outputs["Vector"], far_sky.inputs["Vector"])
        air.inputs["Strength"].default_value = args.hdri_strength
    else:
        far_sky = n.new("ShaderNodeTexSky")
        far_sky.sky_type, far_sky.sun_disc = "NISHITA", False
        far_sky.sun_elevation, far_sky.sun_rotation = math.radians(args.sun_elevation), math.radians(args.sun_bearing)
        far_sky.air_density, far_sky.dust_density, far_sky.ozone_density = 1.0, args.sky_dust, args.sky_ozone
        L(low.outputs[0], far_sky.inputs["Vector"])
    L(far_sky.outputs["Color"], air.inputs["Color"])
    blend = n.new("ShaderNodeMixShader")
    L(amount, blend.inputs[0])
    L(gin.outputs[0], blend.inputs[1])
    L(air.outputs[0], blend.inputs[2])
    L(blend.outputs[0], gout.inputs[0])
    done = 0
    for mat in bpy.data.materials:
        if not mat.use_nodes or mat.name.startswith(("Cumulus", "lamp glow", "car lamp")):
            continue
        nt = mat.node_tree
        out = next((x for x in nt.nodes if x.type == "OUTPUT_MATERIAL" and x.is_active_output), None)
        if not out or not out.inputs["Surface"].links:
            continue
        surface = out.inputs["Surface"].links[0].from_socket
        wrap = nt.nodes.new("ShaderNodeGroup")
        wrap.node_tree = group
        nt.links.new(surface, wrap.inputs[0])
        nt.links.new(wrap.outputs[0], out.inputs["Surface"])
        mat.cycles.emission_sampling = "NONE"  # the air is not a lamp: nothing should aim light rays at it
        done += 1
    log("air: on %d materials" % done)


scene.use_nodes = True
ct = scene.node_tree
ct.nodes.clear()
rl, comp = ct.nodes.new("CompositorNodeRLayers"), ct.nodes.new("CompositorNodeComposite")
final = rl.outputs["Image"]
if args.night > 0.3:  # lamps, headlights and bright windows bleed a little into the dark around them
    glare = ct.nodes.new("CompositorNodeGlare")
    try:
        glare.glare_type = "BLOOM"
    except TypeError:
        glare.glare_type = "FOG_GLOW"
    for key, value in (("Threshold", 2.5), ("Strength", 0.5), ("Size", 0.45)):
        if key in glare.inputs:
            glare.inputs[key].default_value = value
    ct.links.new(final, glare.inputs["Image"])
    final = glare.outputs["Image"]
ct.links.new(final, comp.inputs["Image"])


def measure(folder):
    """Render a thumbnail of the current view and return its average brightness."""
    keep = (scene.render.resolution_x, scene.render.resolution_y, cy.samples, scene.render.filepath, scene.render.use_motion_blur)
    scene.render.resolution_x, scene.render.resolution_y, cy.samples, scene.render.use_motion_blur = 384, 216, 16, False
    scene.render.image_settings.file_format = "OPEN_EXR"
    probe = os.path.join(folder, "exposure_probe.exr")
    scene.render.filepath = probe
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(probe)
    px = np.array(img.pixels[:], dtype=np.float64).reshape(-1, 4)
    lum = 0.2126 * px[:, 0] + 0.7152 * px[:, 1] + 0.0722 * px[:, 2]
    bpy.data.images.remove(img)
    os.remove(probe)
    scene.render.resolution_x, scene.render.resolution_y, cy.samples, scene.render.filepath, scene.render.use_motion_blur = keep
    scene.render.image_settings.file_format = "PNG"
    return math.exp(np.log(np.clip(lum, 1e-5, None)).mean())  # geometric mean: the sun and sky do not dominate


def expose(average):
    """Set the exposure so that mid-tones land mid-grey."""
    if day > 0.5:
        # Metering alone would turn a shaded street as bright as an open skyline and burn out its sky. Like a
        # camera operator, follow the meter only most of the way from the exposure that suits full daylight.
        scene.view_settings.exposure = DAYLIGHT_EXPOSURE + 0.7 * (math.log2(0.2 / average) - DAYLIGHT_EXPOSURE) + args.exposure
    else:  # a night is meant to be dark: the lights set the level, not the average
        scene.view_settings.exposure = NIGHT_EXPOSURE + args.exposure
    log("exposure %+.2f stops (scene average %.4f)" % (scene.view_settings.exposure, average))


if args.dry_run:  # everything is built; pose a few frames to prove the per-frame parts work, and stop before any drawing
    for i in (sorted({FRAMES[0], FRAMES[len(FRAMES) // 2], FRAMES[-1]}) if SHOT and FRAMES else []):
        pose_frame(i)
        deps = bpy.context.evaluated_depsgraph_get()
        made = {}
        for inst in deps.object_instances:
            if inst.is_instance and inst.parent and inst.parent.original in (BEAMS, DRONES, ORBS):
                made[inst.parent.original.name] = made.get(inst.parent.original.name, 0) + 1
        log("dry run, frame %d: %s" % (i, ", ".join("%d %s" % (v, k) for k, v in sorted(made.items())) or "no show pieces"))
    log("dry run: scene built, nothing rendered")
    sys.exit(0)

OUT_DIR = os.path.abspath(args.out_dir or os.path.splitext(args.shot)[0]) if SHOT else os.path.dirname(scene.render.filepath)
os.makedirs(OUT_DIR, exist_ok=True)
if day > 0.5 and args.haze > 0:  # (a night is left clear: its distance is darkness)
    add_aerial_perspective()

if args.save_blend:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args.save_blend))

if not SHOT:
    expose(measure(os.path.dirname(scene.render.filepath)))
    log("scene ready; rendering %dx%d at %d samples" % (args.width, args.height, args.samples))
    bpy.ops.render.render(write_still=True)
    log("rendered ->", scene.render.filepath)
else:
    out_dir = OUT_DIR
    scene.render.use_persistent_data = True  # the city is the same in every frame: keep it on the GPU
    # one exposure for the whole shot (measured at its start, middle and end), so brightness never pumps
    probes = sorted({FRAMES[0], FRAMES[len(FRAMES) // 2], FRAMES[-1]}) if FRAMES else []
    if args.meter_frames:
        metered = list(range(len(SHOT["frame"])))[slice(*[int(v) if v else None for v in (args.meter_frames.split(":") + ["", ""])[:3]])]
        probes = sorted({metered[0], metered[len(metered) // 2], metered[-1]})
    levels = []
    for i in probes:
        pose_frame(i)
        levels.append(math.log(measure(out_dir)))
    if levels:
        expose(math.exp(sum(levels) / len(levels)))
    if args.shutter > 0:
        scene.render.use_motion_blur = True
        scene.render.motion_blur_shutter = args.shutter
    done = 0
    for i in FRAMES:
        target = os.path.join(out_dir, "%05d.png" % i)
        if os.path.exists(target) and not args.overwrite:
            continue
        started = time.time()
        pose_frame(i)
        scene.render.filepath = target
        bpy.ops.render.render(write_still=True)
        done += 1
        log("frame %d (%d of %d) in %.1fs" % (i, FRAMES.index(i) + 1, len(FRAMES), time.time() - started))
    log("shot done: %d frames rendered -> %s" % (done, out_dir))
    log("to make the video: ffmpeg -framerate %g -pattern_type glob -i '%s/*.png' -c:v libx264 -crf 14 -pix_fmt yuv420p shot.mp4" % (SHOT["fps"] / ((FRAMES[1] - FRAMES[0]) if len(FRAMES) > 1 else 1), out_dir))

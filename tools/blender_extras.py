"""Distant buildings and a drifting cumulus layer for the Cycles trailer."""

import math
import time

import bpy
import numpy as np


_GRID_ANGLE = math.radians(29.0)
_COS, _SIN = math.cos(_GRID_ANGLE), math.sin(_GRID_ANGLE)
_CITY_REACH = 11_400.0
_BLOCK_LENGTH, _BLOCK_DEPTH = 174, 78
_MAX_CITY_TRIANGLES = 500_000
_MASK_CELL = 8.0

# Each strip begins just inside a cut in the exported shoreline. The cross
# sections are (west bank x/z, east bank x/z) at successive points downstream.
# These are approximate shorelines in the export's local metre coordinates.
_RIVER_EXTENSIONS = (
    (  # Upper Hudson
        ((-821, -4225), (163, -3748)),
        ((-801.7, -4258.2), (188.1, -3784.7)),
        ((-280, -5210), (811, -4770)),
        ((550, -6820), (1820, -6275)),
        ((1860, -9510), (3210, -8950)),
        ((3910, -13500), (5220, -12900)),
        ((5500, -16100), (6850, -15500)),
    ),
    (  # Lower Hudson to the Battery
        ((-4120, 4520), (-2805, 4520)),
        ((-4128.1, 4545.6), (-2808.6, 4545.6)),
        ((-4375, 5100), (-2600, 5100)),
        ((-4530, 5640), (-2630, 5640)),
        ((-4700, 6150), (-2760, 6150)),
    ),
    (  # Hell Gate and the East River bending into the Sound
        ((3505, -1853), (4165, -1615)),
        ((3530.2, -1896), (4190, -1650)),
        ((3990, -2500), (4600, -2150)),
        ((4810, -2860), (5410, -2260)),
        ((6220, -3340), (6530, -2570)),
        ((8670, -3930), (9040, -2910)),
        ((12100, -4760), (12580, -3470)),
        ((15800, -6330), (16400, -4710)),
    ),
    (  # East River bending west towards the Battery
        ((785, 4520), (1369, 4520)),
        ((777.5, 4545.6), (1361.6, 4545.6)),
        ((449, 5000), (1140, 5140)),
        ((-580, 5440), (220, 5690)),
        ((-1730, 5800), (-760, 5970)),
        ((-2760, 6150), (-1280, 6150)),
    ),
    (  # Upper Bay; shares its northern edge with the two river mouths
        ((-4700, 6150), (-1280, 6150)),
        ((-5170, 7190), (-1700, 7190)),
        ((-5480, 8790), (-2320, 8790)),
        ((-5700, 10800), (-2420, 10800)),
        ((-6080, 13310), (-2860, 13310)),
        ((-6540, 16200), (-3020, 16200)),
    ),
    (  # Newtown Creek at the east cut
        ((4910, 3520), (4910, 4260)),
        ((4945.4, 3502.5), (4945.4, 4279.8)),
        ((5170, 3650), (5160, 4220)),
        ((5440, 3970), (5420, 4110)),
        ((5850, 4210), (5810, 4270)),
    ),
)

# Positions in game axes, radii in street-grid metres, and height contributions.
_CENTRES = (
    (-4100, 4250, 550, 900, 88),   # Jersey City
    (-3600, 1730, 480, 1050, 60),  # Hoboken waterfront
    (-3600, -1600, 650, 1550, 42),
    (2300, 850, 620, 850, 92),     # Long Island City
    (720, 5860, 745, 940, 104),   # Downtown Brooklyn
    (-1910, 5250, 630, 1130, 132), # Lower Manhattan
    (380, -2750, 875, 1650, 72),   # Upper Manhattan
    (4500, -2600, 1300, 1500, 26),
    (7800, 850, 1650, 1650, 28),
    (-8000, 6600, 1700, 2000, 35),
)
_MASONRY = (
    (0.34, 0.30, 0.25), (0.44, 0.40, 0.34), (0.31, 0.25, 0.21),
    (0.49, 0.47, 0.42), (0.27, 0.27, 0.26), (0.41, 0.35, 0.30),
    (0.28, 0.20, 0.16), (0.37, 0.37, 0.35),
)
_GLASS = ((0.15, 0.20, 0.22), (0.17, 0.23, 0.25), (0.22, 0.25, 0.27))


def _street_grid(x, z):
    """Street-grid coordinates with north-east along the avenue axis v."""
    return x * _COS + z * _SIN, x * _SIN - z * _COS


def _blender_xy(u, v):
    return u * _COS + v * _SIN, v * _COS - u * _SIN


def _smoothstep(low, high, value):
    t = np.clip((value - low) / (high - low), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


class _LandMask:
    """Conservative footprint queries using an integral image in street axes."""

    def __init__(self, scene, data, u0, u1, v0, v1):
        self.origin = np.array((u0, v0))
        width, height = np.ceil((np.array((u1, v1)) - self.origin) / _MASK_CELL).astype(int)
        self.cells = np.zeros((height, width), dtype=bool)
        for polygon in data["water"]:
            rings = [np.asarray(polygon["p"]).reshape(-1, 2)]
            rings.extend(np.asarray(hole).reshape(-1, 2) for hole in polygon.get("o", ()))
            self._fill(rings)
        for banks in _RIVER_EXTENSIONS:
            self._fill([np.asarray([pair[0] for pair in banks] + [pair[1] for pair in reversed(banks)])])

        # Let lots tuck into gaps just outside the map. Rasterize the existing
        # roads and buildings in that band so their extremities have priority.
        for name in ("buildings", "roads", "hard", "green"):
            obj = scene.objects.get(name)
            if obj is None or obj.type != "MESH":
                continue
            coords = np.empty(len(obj.data.vertices) * 3, dtype=np.float32)
            obj.data.vertices.foreach_get("co", coords)
            coords = coords.reshape(-1, 3)
            matrix = np.asarray(obj.matrix_world, dtype=np.float32)
            # The glTF importer can keep its axis conversion in matrix_world.
            x = coords @ matrix[0, :3] + matrix[0, 3]
            z = -(coords @ matrix[1, :3] + matrix[1, 3])
            b = data["bounds"]
            edge = (np.maximum(b["x0"] - x, x - b["x1"]) > -180) | (
                np.maximum(b["z0"] - z, z - b["z1"]) > -180
            )
            u, v = _street_grid(x[edge], z[edge])
            col = np.floor((u - u0) / _MASK_CELL).astype(int)
            row = np.floor((v - v0) / _MASK_CELL).astype(int)
            inside = (col >= 0) & (col < width) & (row >= 0) & (row < height)
            self.cells[row[inside], col[inside]] = True

        self.integral = np.zeros((height + 1, width + 1), dtype=np.int32)
        np.cumsum(self.cells, axis=1, dtype=np.int32, out=self.integral[1:, 1:])
        np.cumsum(self.integral, axis=0, dtype=np.int32, out=self.integral)
        del self.cells

    def _fill(self, rings):
        # Even-odd scanline filling retains islands. Mark boundary pixels too,
        # including segments that are narrower than a single cell.
        segments = []
        width = self.cells.shape[1]
        height = self.cells.shape[0]
        for ring in rings:
            if len(ring) < 3:
                continue
            grid = (np.column_stack(_street_grid(*ring.T)) - self.origin) / _MASK_CELL
            starts, ends = grid, np.roll(grid, -1, axis=0)
            segments.extend(zip(starts, ends))
            for p, q in zip(starts, ends):
                steps = max(2, math.ceil(np.max(np.abs(q - p)) * 2) + 1)
                col, row = np.floor(np.linspace(p, q, steps)).astype(int).T
                inside = (col >= 0) & (col < width) & (row >= 0) & (row < height)
                self.cells[row[inside], col[inside]] = True
        if not segments:
            return
        a, b = np.asarray(segments).transpose(1, 2, 0)
        lo, hi = np.minimum(a[1], b[1]), np.maximum(a[1], b[1])
        for row in range(max(0, math.floor(lo.min())), min(height, math.ceil(hi.max()))):
            y = row + 0.5
            hits = (lo <= y) & (y < hi)
            x = np.sort(a[0, hits] + (y - a[1, hits]) * (b[0, hits] - a[0, hits]) / (b[1, hits] - a[1, hits]))
            for start, stop in zip(x[::2], x[1::2]):
                self.cells[row, max(0, math.floor(start)):max(0, min(width, math.ceil(stop)))] = True

    def free(self, u, v, half_u, half_v, clearance=1.0):
        x = (u - self.origin[0]) / _MASK_CELL
        y = (v - self.origin[1]) / _MASK_CELL
        du = (half_u + clearance) / _MASK_CELL
        dv = (half_v + clearance) / _MASK_CELL
        x0, x1 = math.floor(x - du), math.floor(x + du) + 1
        y0, y1 = math.floor(y - dv), math.floor(y + dv) + 1
        t = self.integral
        return t[y1, x1] + t[y0, x0] == t[y0, x1] + t[y1, x0]


class _CityMesh:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colours = []
        self.water_faces = 0
        self.triangles = 0

    def _face(self, indices, colour):
        self.faces.append(indices)
        self.colours.append((*colour, 1.0))
        self.triangles += len(indices) - 2

    def water(self, banks):
        first = len(self.vertices)
        for section in banks:
            self.vertices.extend((x, -z, 0.041) for x, z in section)
        for i in range(first, len(self.vertices) - 2, 2):
            face = (i, i + 1, i + 3, i + 2)
            a, b, c = (self.vertices[k] for k in face[:3])
            if (b[0] - a[0]) * (c[1] - a[1]) < (c[0] - a[0]) * (b[1] - a[1]):
                face = face[::-1]
            self._face(face, (0.017, 0.045, 0.068))
            self.water_faces += 1

    def building(self, u, v, half_u, half_v, base, top, wall, roof):
        first = len(self.vertices)
        footprint = [_blender_xy(u + a * half_u, v + b * half_v)
                     for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        self.vertices.extend((*p, top) for p in footprint)
        self._face(tuple(range(first, first + 4)), roof)
        if base is None:  # a flat parcel underneath a developed block
            return
        self.vertices.extend((*p, base) for p in footprint)
        for i in range(4):
            j = (i + 1) % 4
            self._face((first + i + 4, first + j + 4, first + j, first + i), wall)

    def link(self, scene):
        mesh = bpy.data.meshes.new("Outlying city fabric")
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()

        mat = bpy.data.materials.new("Distant masonry and glass")
        mat.use_nodes = True
        nodes = mat.node_tree.nodes
        attr = nodes.new("ShaderNodeAttribute")
        attr.attribute_name = "parcel_colour"
        surface = nodes.get("Principled BSDF")
        surface.inputs["Roughness"].default_value = 0.83
        mat.node_tree.links.new(attr.outputs["Color"], surface.inputs["Base Color"])
        mesh.materials.append(mat)
        colours = mesh.attributes.new("parcel_colour", "FLOAT_COLOR", "FACE")
        colours.data.foreach_set("color", np.asarray(self.colours, dtype=np.float32).ravel())

        water = scene.objects.get("water")
        if water and len(water.data.materials):
            mesh.materials.append(water.data.materials[0])
            slots = np.zeros(len(self.faces), dtype=np.int32)
            slots[:self.water_faces] = 1
            mesh.polygons.foreach_set("material_index", slots)

        obj = bpy.data.objects.new("Outlying city fabric", mesh)
        scene.collection.objects.link(obj)


def add_surroundings(scene, data, seed=7):
    """Fill the land beyond the map with generic city. data is parsed scene.json."""
    started = time.monotonic()
    rng = np.random.default_rng(seed)
    b = data["bounds"]
    corners = [_street_grid(x, z) for x in (b["x0"], b["x1"]) for z in (b["z0"], b["z1"])]
    cu, cv = np.asarray(corners).T
    extent = _CITY_REACH + 250
    u0, u1, v0, v1 = cu.min() - extent, cu.max() + extent, cv.min() - extent, cv.max() + extent
    mask = _LandMask(scene, data, u0, u1, v0, v1)
    mesh = _CityMesh()
    for extension in _RIVER_EXTENSIONS:
        mesh.water(extension)

    # Keep the street bearings, varying the spacing and staggering the
    # intersections between districts to break the long suburban sightlines.
    widths = rng.uniform(0.76, 1.23, math.ceil((u1 - u0) / _BLOCK_LENGTH) + 3) * _BLOCK_LENGTH
    depths = rng.uniform(0.80, 1.22, math.ceil((v1 - v0) / _BLOCK_DEPTH) + 7) * _BLOCK_DEPTH
    u_axis = u0 + np.cumsum(widths) - widths * 0.5
    v_axis = v0 + np.cumsum(depths) - depths * 0.5
    uu, vv = np.meshgrid(u_axis, v_axis)
    widths, depths = np.broadcast_arrays(widths[None, :], depths[:, None])
    rows, cols = uu.shape
    uu += np.repeat(rng.uniform(-49, 49, (rows + 6) // 7), 7)[:rows, None]
    vv += np.repeat(rng.uniform(-5, 5, (cols + 8) // 9), 9)[None, :cols]
    x, y = _blender_xy(uu, vv)
    z = -y
    edge = np.maximum.reduce((b["x0"] - x, x - b["x1"], b["z0"] - z, z - b["z1"]))
    dist = np.hypot(np.maximum(np.maximum(b["x0"] - x, x - b["x1"]), 0),
                    np.maximum(np.maximum(b["z0"] - z, z - b["z1"]), 0))
    keep = (edge > 37) & (dist < _CITY_REACH)
    u, v, dist, edge, widths, depths = (a[keep] for a in (uu, vv, dist, edge, widths, depths))
    neighbourhood = (0.47 + 0.23 * np.sin(u / 460 + np.cos(v / 910))
                     + 0.17 * np.sin(v / 660 - u / 1250)
                     + 0.11 * np.sin(u / 1430 + v / 1800)
                     + rng.uniform(-0.15, 0.15, len(u)))
    centres = np.zeros(len(u))
    for cx, cz, spread_u, spread_v, strength in _CENTRES:
        a, d = _street_grid(cx, cz)
        centres += strength * np.exp(-0.5 * (((u - a) / spread_u) ** 2 + ((v - d) / spread_v) ** 2))

    keep = rng.random(len(u)) > 0.06 + 0.4 * _smoothstep(7800, _CITY_REACH, dist)
    # Visit the near blocks first so the triangle cap can only affect the
    # furthest fabric. Streets, courts and occasional empty blocks stay open.
    order = np.argsort(dist[keep], kind="stable")
    blocks = zip(*(a[keep][order] for a in (u, v, dist, edge, neighbourhood, centres, widths, depths)))
    for u, v, distance, margin, density, centre, width, depth in blocks:
        if mesh.triangles + 122 > _MAX_CITY_TRIANGLES:
            break
        pad_u, pad_v = (width - 17) * 0.5, (depth - 14) * 0.5
        pad = margin > 155 and distance < 6500 and mask.free(u, v, pad_u, pad_v, 3)
        close = 1.0 - min(1.0, distance / 3600.0)
        taper = 1.0 - 0.6 * min(1.0, distance / _CITY_REACH)
        height = (10 + 20 * density + centre * 0.21) * taper
        if density < 0.27 and rng.random() < 0.42:
            if pad and rng.random() < 0.65:
                mesh.building(u, v, pad_u, pad_v, None, 0.019, (), (0.14, 0.175, 0.119))
            continue
        count = 1 + (rng.random() < 0.21 + 0.59 * close) + (rng.random() < close * 0.85)
        lanes = 1 + (rng.random() < close * (0.65 + 0.2 * density))
        developed_u, developed_v = width - 23, depth - 19
        lot_u, lot_v = developed_u / count, developed_v / lanes
        built = False
        for k in range(count):
            for j in range(lanes):
                a = u - developed_u * 0.5 + lot_u * (k + rng.uniform(0.40, 0.60))
                d = v - developed_v * 0.5 + lot_v * (j + rng.uniform(0.42, 0.58))
                hu = lot_u * rng.uniform(0.23, 0.40)
                hv = lot_v * rng.uniform(0.25, 0.42)
                px, py = _blender_xy(a, d)
                # The nearest corner must clear at least one map edge.
                dx, dz = hu * _COS + hv * _SIN, hu * _SIN + hv * _COS
                if max(b["x0"] - px - dx, px - dx - b["x1"],
                       b["z0"] + py - dz, -py - dz - b["z1"]) < 18:
                    continue
                if not mask.free(a, d, hu, hv, 4):
                    continue

                h = height * rng.lognormal(-0.10, 0.40)
                if centre > 25 and rng.random() < min(0.48, centre / 240):
                    h += centre * taper * rng.uniform(0.50, 1.42)
                h = min(180, max(5, h))
                palette = _GLASS if h > 40 and rng.random() < 0.48 else _MASONRY
                wall = palette[rng.integers(len(palette))]
                tint = rng.uniform(0.84, 1.14)
                wall = tuple(c * tint for c in wall)
                roof = tuple(0.18 + c * rng.uniform(0.32, 0.54) for c in wall)
                setback = h > 40 and close > 0.2 and rng.random() < 0.49
                base_height = h * rng.uniform(0.47, 0.75) if setback else h
                mesh.building(a, d, hu, hv, 0.015, base_height, wall, roof)
                if setback:
                    mesh.building(a + hu * 0.09, d - hv * 0.05, hu * 0.69, hv * 0.72,
                                  base_height, h, wall, roof)
                built = True
        if built and pad:
            tone = rng.uniform(0.179, 0.230)
            mesh.building(u, v, pad_u, pad_v, None, 0.019, (), (tone, tone * 0.99, tone * 0.95))

    mesh.link(scene)
    print(f"[extras] surroundings {mesh.triangles:,} triangles built in {time.monotonic() - started:.2f}s", flush=True)


_CLOUD_BASE = 1150.0
_CLOUD_DEPTH = 480.0
_CLOUD_TILE = 24_576.0
_CLOUD_RESOLUTION = 768
_CLOUD_SLICES = 24
_CLOUD_WIND = (9.0, 3.2, 0.0)  # east and north, in metres per second
_CLOUD_SHADOW = 0.37


def _cloud_noise(rng, resolution, layers, frequency):
    """Yield smoothly interpolated, tileable noise slices."""
    position = np.arange(resolution, dtype=np.float32) * (frequency / resolution)
    lo = position.astype(np.int32)
    hi = (lo + 1) % frequency
    t = (position - lo).astype(np.float32)
    t *= t * (3 - 2 * t)
    planes = rng.random((4, frequency, frequency), dtype=np.float32)
    for layer in range(layers):
        height = 3 * layer / (layers - 1)
        bottom = int(height)
        blend = height - bottom
        blend *= blend * (3 - 2 * blend)
        plane = planes[bottom] * (1 - blend) + planes[min(3, bottom + 1)] * blend
        row = plane[lo] * (1 - t[:, None]) + plane[hi] * t[:, None]
        yield row[:, lo] * (1 - t) + row[:, hi] * t


def _sample_periodic(field, x, y):
    """Sample a periodic 2D field at fractional pixel coordinates."""
    n = field.shape[0]
    ix, iy = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32)
    fx, fy = (x - ix).astype(np.float32), (y - iy).astype(np.float32)
    x0, y0 = ix % n, iy % n
    x1, y1 = (ix + 1) % n, (iy + 1) % n
    a = field[y0, x0] * (1 - fx) + field[y0, x1] * fx
    b = field[y1, x0] * (1 - fx) + field[y1, x1] * fx
    return a * (1 - fy) + b * fy


def _cloud_images(coverage, seed, sun):
    """Build a tile of cumulus and pre-light it by tracing toward the sun."""
    rng = np.random.default_rng(seed)
    n, layers = _CLOUD_RESOLUTION, _CLOUD_SLICES
    cell = _CLOUD_TILE / n
    step = _CLOUD_DEPTH / layers
    heights = ((np.arange(layers, dtype=np.float32) + 0.5) * step)[:, None, None]
    density = np.zeros((layers, n, n), dtype=np.float32)
    # Jitter and skip sites, then grow overlapping rounded turrets. The lower
    # condensation level is shared. Heights and spacing vary within a cluster.
    sites = 11
    for j in range(sites):
        for i in range(sites):
            if rng.random() > min(1.0, coverage * 2.03):
                continue
            x, y = (np.array((i, j)) + rng.uniform(-0.17, 1.17, 2)) * n / sites
            size = rng.uniform(0.58, 1.38) * (0.64 + coverage * 0.9)
            stretch = rng.uniform(0.85, 1.52)
            axis = rng.uniform(0, math.tau)
            ca, sa = math.cos(axis), math.sin(axis)
            for _ in range(rng.integers(10, 23)):
                a, b = rng.normal(0, 0.56, 2)
                px = x + (a * ca * stretch - b * sa) * 710 * size / cell
                py = y + (a * sa * stretch + b * ca) * 710 * size / cell
                radius = rng.uniform(180, 510) * size
                top = rng.uniform(190, 510) * (1.0 - 0.28 * min(1.5, math.hypot(a, b)))
                xs = np.arange(math.floor(px - radius / cell), math.ceil(px + radius / cell) + 1)
                ys = np.arange(math.floor(py - radius / cell), math.ceil(py + radius / cell) + 1)
                planar = (((xs - px) * cell / radius) ** 2
                          + (((ys - py) * cell / radius) ** 2)[:, None]).astype(np.float32)
                r2 = planar + ((heights - top * 0.37) / (top * 0.66)) ** 2
                puff = np.maximum(0, 1 - r2) ** 0.85
                iy, ix = ys[:, None] % n, xs % n
                old = density[:, iy, ix]
                density[:, iy, ix] = np.maximum(old, puff) + 0.12 * np.minimum(old, puff)

    # Distort the envelopes before erosion so small lobes break up the big ones.
    xy = np.arange(n, dtype=np.float32)
    noise = [_cloud_noise(rng, n, layers, size) for size in (79, 79, 120, 256)]
    for layer, (dx, dy, coarse, fine) in enumerate(zip(*noise)):
        warped = _sample_periodic(density[layer], xy + (dx - 0.5) * 6.4,
                                  xy[:, None] + (dy - 0.5) * 6.4)
        density[layer] = warped - 0.49 * coarse - 0.21 * fine

    density = np.maximum(0, density - 0.06)
    density *= np.minimum(heights / 85, 1) * np.minimum((_CLOUD_DEPTH - heights) / 74, 1)
    # March along the slanted sunlight one layer at a time. Reuse the integral
    # from the next layer, and blur each fractional-cell shift bilinearly.
    offset = np.asarray(sun[:2]) * step / (cell * max(0.14, sun[2]))
    ix, iy = np.floor(offset).astype(int)
    fx, fy = offset - (ix, iy)

    def toward_sun(field):
        shift = np.roll(field, (-iy, -ix), axis=(0, 1))
        shift = shift * (1 - fx) + np.roll(shift, -1, axis=1) * fx
        return shift * (1 - fy) + np.roll(shift, -1, axis=0) * fy

    optical_depth = np.zeros((n, n), dtype=np.float32)
    pixel = np.ones((n, n, 4), dtype=np.float32)
    images = []
    for layer in reversed(range(layers)):
        optical_depth = toward_sun(optical_depth)
        voxel = density[layer] * (8.4 / layers)
        pixel[:, :, 0] = np.exp(-1.8 * voxel)
        pixel[:, :, 1] = np.exp(-(optical_depth + 0.48 * voxel) / max(0.24, sun[2]) * 0.71)
        if layer == 0:
            pixel[:, :, 2] = 1 - np.exp(-(optical_depth + voxel) * 1.2)
        image = bpy.data.images.new(f"Cumulus transmittance and light {layer + 1}", n, n, alpha=False)
        image.colorspace_settings.name = "Non-Color"
        image.pixels.foreach_set(pixel.ravel())
        image.pack()
        images.append(image)
        optical_depth += voxel
    return images[::-1]


class _CloudShader:
    def __init__(self, tree):
        self.tree = tree

    def node(self, kind, *inputs):
        n = self.tree.nodes.new(kind)
        for i, value in enumerate(inputs):
            self.set(n.inputs[i], value)
        return n

    def set(self, socket, value):
        if isinstance(value, bpy.types.NodeSocket):
            self.tree.links.new(value, socket)
        else:
            socket.default_value = value

    def math(self, op, *inputs):
        node = self.node("ShaderNodeMath", *inputs)
        node.operation = op
        return node.outputs[0]

    def vector(self, op, a, b):
        node = self.node("ShaderNodeVectorMath", a)
        node.operation = op
        self.set(node.inputs[3 if op == "SCALE" else 1], b)
        return node.outputs["Vector"]

    def channels(self, image, uv):
        node = self.node("ShaderNodeTexImage")
        node.image = image
        self.set(node.inputs["Vector"], uv)
        return self.node("ShaderNodeSeparateColor", node.outputs["Color"]).outputs


def _cloud_coordinates(shader, control, position):
    drift = shader.node("ShaderNodeValue")
    drift.label = "Cumulus layer · drift_seconds"
    driver = drift.outputs[0].driver_add("default_value").driver
    driver.type = "AVERAGE"
    seconds = driver.variables.new()
    seconds.type = "SINGLE_PROP"
    seconds.targets[0].id = control
    seconds.targets[0].data_path = '["drift_seconds"]'
    motion = shader.vector("SCALE", _CLOUD_WIND, drift.outputs[0])
    return shader.vector("SCALE", shader.vector("SUBTRACT", position, motion), 1 / _CLOUD_TILE)


def _cloud_material(images, elevation, control, world):
    mat = bpy.data.materials.new("Cumulus | drift")
    mat.use_nodes = True
    mat.cycles.emission_sampling = "NONE"
    mat.node_tree.nodes.clear()
    s = _CloudShader(mat.node_tree)
    m, vec = s.math, s.vector
    geometry = s.node("ShaderNodeNewGeometry").outputs
    travel = geometry["Incoming"]
    # Incoming points back toward the ray origin. Position is the intersection
    # at cloud base. Follow the ray upward for the virtual layer intersections.
    inc_z = s.node("ShaderNodeSeparateXYZ", travel).outputs["Z"]
    altitude = m("MULTIPLY", inc_z, -1.0)
    divisor = m("MAXIMUM", altitude, 0.205)
    slope = vec("SCALE", travel, m("DIVIDE", -1.0 / _CLOUD_TILE, divisor))
    uv = _cloud_coordinates(s, control, geometry["Position"])
    # The baked tile has one cell every 32 m: its puffs come out as smooth domes. Push the lookup about with
    # noise at two sizes so their outlines billow and break up.
    for size, push in ((1 / 1700.0, 1300.0), (1 / 520.0, 420.0)):
        lumps = s.node("ShaderNodeTexNoise")
        lumps.inputs["Scale"].default_value = size * _CLOUD_TILE
        lumps.inputs["Detail"].default_value = 5.0
        s.set(lumps.inputs["Vector"], uv)
        uv = vec("ADD", uv, vec("SCALE", vec("SUBTRACT", lumps.outputs["Color"], (0.5, 0.5, 0.5)), push / _CLOUD_TILE))
    airmass = m("DIVIDE", 1.0, m("MAXIMUM", altitude, 0.28))

    remaining, lighting = 1.0, 0.0
    for i, image in enumerate(images):
        height = _CLOUD_DEPTH * (i + 0.5) / len(images)
        at = vec("ADD", uv, vec("SCALE", slope, height))
        channels = s.channels(image, at)
        transmittance = m("POWER", channels["Red"], airmass)
        weight = m("MULTIPLY", remaining, m("SUBTRACT", 1, transmittance))
        lighting = m("MULTIPLY_ADD", weight, channels["Green"], lighting)
        remaining = m("MULTIPLY", remaining, transmittance)
    alpha = m("SUBTRACT", 1, remaining)
    sunlight = m("DIVIDE", lighting, m("MAXIMUM", alpha, 0.0001))
    firm = s.node("ShaderNodeMapRange")  # a cloud's edge is a short step, not a long fade
    firm.interpolation_type = "SMOOTHSTEP"
    for label, value in (("Value", alpha), ("From Min", 0.1), ("From Max", 0.6)):
        s.set(firm.inputs[label], value)
    alpha = firm.outputs["Result"]

    # Fade the distant cloud deck into the atmospheric horizon. Above the
    # fade the changing ray spacing gives genuine angular compression.
    horizon = s.node("ShaderNodeMapRange")
    horizon.interpolation_type = "SMOOTHERSTEP"
    for label, value in (("Value", altitude), ("From Min", 0.048), ("From Max", 0.187)):
        s.set(horizon.inputs[label], value)
    alpha = m("MULTIPLY", alpha, horizon.outputs["Result"])

    low = max(0.0, min(1.0, (35 - elevation) / 29))
    ambient = s.node("ShaderNodeRGB")
    ambient.outputs[0].default_value = (3.39 + 0.44 * low, 3.69 - 0.20 * low, 4.05 - 0.84 * low, 1)
    direct = (9.5 + low * 2.9, 9.6 - low * 1.2, 9.1 - low * 3.9)
    colour = vec("ADD", ambient.outputs[0], vec("SCALE", direct, sunlight))
    emission = s.node("ShaderNodeEmission")
    s.set(emission.inputs["Color"], colour)

    background = next((n for n in world.node_tree.nodes if n.type == "BACKGROUND"), None)
    if background is not None:
        emission.inputs["Strength"].default_value = background.inputs["Strength"].default_value
    clear = s.node("ShaderNodeBsdfTransparent").outputs[0]
    clouds = s.node("ShaderNodeMixShader", alpha, clear, emission.outputs[0])
    s.node("ShaderNodeOutputMaterial", clouds.outputs[0])
    return mat


def _shadow_material(image, sun, control):
    mat = bpy.data.materials.new("Cumulus · sun transmission")
    mat.use_nodes = True
    mat.node_tree.nodes.clear()
    s = _CloudShader(mat.node_tree)
    geometry = s.node("ShaderNodeNewGeometry").outputs
    uv = _cloud_coordinates(s, control, geometry["Position"])
    # Apply the pre-integrated transmittance near the sun. The rest of the
    # Nishita hemisphere remains available for skylight.
    dot = s.node("ShaderNodeVectorMath", geometry["Incoming"], tuple(-x for x in sun))
    dot.operation = "DOT_PRODUCT"
    direct = s.math("GREATER_THAN", dot.outputs["Value"], 0.9994)
    amount = s.math("MULTIPLY", s.channels(image, uv)["Blue"], direct)
    shadow = s.node("ShaderNodeBsdfTransparent")
    s.set(shadow.inputs["Color"], s.math("MULTIPLY_ADD", amount, -_CLOUD_SHADOW, 1.0))
    s.node("ShaderNodeOutputMaterial", shadow.outputs[0])
    return mat


def _cloud_plane(scene, name, altitude):
    radius = 34_000
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(-radius, -radius, altitude), (radius, -radius, altitude),
                      (radius, radius, altitude), (-radius, radius, altitude)],
                     [], [(0, 1, 2, 3)])
    obj = bpy.data.objects.new(name, mesh)
    obj.visible_diffuse = False
    obj.visible_transmission = False
    obj.visible_volume_scatter = False
    scene.collection.objects.link(obj)
    return obj


def add_clouds(scene, world, sun_bearing_deg, sun_elevation_deg, coverage=0.4, seed=3):
    """Put clouds above the Nishita world; keyframe Cumulus layer["drift_seconds"]."""
    coverage = min(1.0, max(0.0, coverage))
    if coverage == 0:
        return
    started = time.monotonic()
    bearing, elevation = map(math.radians, (sun_bearing_deg, sun_elevation_deg))
    sun = (math.sin(bearing) * math.cos(elevation),
           math.cos(bearing) * math.cos(elevation), math.sin(elevation))
    images = _cloud_images(coverage, seed, sun)
    layer = _cloud_plane(scene, "Cumulus layer", _CLOUD_BASE)
    layer["drift_seconds"] = 0.0
    layer.id_properties_ui("drift_seconds").update(
        description="Cloud travel in seconds at the wind speed set in blender_extras.py",
        soft_min=0, soft_max=120,
    )
    layer.visible_shadow = False
    layer.data.materials.append(_cloud_material(images, sun_elevation_deg, layer, world))
    if _CLOUD_SHADOW > 0 and sun[2] > 0:
        shadow = _cloud_plane(scene, "Cumulus shadow", _CLOUD_BASE + _CLOUD_DEPTH / _CLOUD_SLICES / 2)
        shadow.visible_camera = False
        shadow.visible_glossy = False
        shadow.data.materials.append(_shadow_material(images[0], sun, layer))
    print(f"[extras] clouds baked in {time.monotonic() - started:.2f}s", flush=True)


# ------------------------------------------------------------------ a photographed sky (opt-in: --hdri)
_LUMA = np.array((0.2126, 0.7152, 0.0722), dtype=np.float32)


def _equirect_bearing(u):
    """Compass bearing (degrees clockwise from north, +y) of an equirectangular column u in 0..1, as Cycles
    maps it: u = (pi - atan2(y, x)) / 2 pi, so north is u = 0.25 and east u = 0.5."""
    return ((u - 0.25) * 360.0) % 360.0


def hdri_sky(scene, world, path, sun_bearing_deg, turn_deg=0.0, strength=1.0, sun_scale=1.0,
             sun_angle_deg=0.9, sun_radius_deg=4.0):
    """Make an equirectangular panorama the visible sky and the light of the scene.

    The panorama is turned about the vertical so that its own sun lands on sun_bearing_deg (+ turn_deg),
    so shadows fall the way they do under the painted sky. With sun_scale > 0 the sun is cut out of the
    panorama for everything but camera rays and handed to a Sun lamp of the same colour and strength
    (crisp shadows, little noise, and a clipped sun can be made up for); the camera still sees the sun
    as photographed. Returns a dict: sun_bearing, sun_elevation (degrees, the panorama's own),
    rotation (radians about z, for any later lookup of the same sky) and horizon (a 512 x 2 image of the
    sky's colour just above the horizon, all round, for the distance haze)."""
    import os
    started = time.monotonic()
    img = bpy.data.images.load(os.path.abspath(path), check_existing=True)
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(h, w, 4)  # row 0 is the bottom of the panorama (straight down)
    lum = px[:, :, :3] @ _LUMA
    elev = ((np.arange(h) + 0.5) / h - 0.5) * math.pi  # radians, per row
    cell = (2 * math.pi / w) * (math.pi / h)  # solid angle of a pixel at the horizon

    # the sun: the brightest 8 x 8 block of the upper half, then the centroid of the pixels near it
    b = 8
    top = lum[h // 2: h // 2 + (h // 2 // b) * b, : (w // b) * b]
    blocks = top.reshape(top.shape[0] // b, b, top.shape[1] // b, b).mean(axis=(1, 3))
    br, bc = np.unravel_index(int(blocks.argmax()), blocks.shape)
    r0, c0 = h // 2 + br * b + b // 2, bc * b + b // 2
    rows = np.arange(max(0, r0 - 2 * b), min(h, r0 + 2 * b + 1))
    cols = (c0 + np.arange(-2 * b, 2 * b + 1)) % w
    win = lum[np.ix_(rows, cols)]
    hot = win >= 0.5 * win.max()
    weight = win * hot
    rs = float((weight.sum(axis=1) * rows).sum() / weight.sum())
    cs = float((weight.sum(axis=0) * (c0 + np.arange(-2 * b, 2 * b + 1))).sum() / weight.sum())
    sun_elev = ((rs + 0.5) / h - 0.5) * 180.0
    sun_bear_pano = _equirect_bearing(((cs + 0.5) / w) % 1.0)
    target = (sun_bearing_deg + turn_deg) % 360.0
    rotation = math.radians(target - sun_bear_pano)  # a lookup vector turned by this (CCW) lands on the panorama's sun
    se, sb = math.radians(sun_elev), math.radians(target)
    sun_dir = np.array((math.sin(sb) * math.cos(se), math.cos(sb) * math.cos(se), math.sin(se)))
    print(f"[extras] hdri {os.path.basename(path)}: {w}x{h}, sun at {sun_elev:.1f} deg elevation, "
          f"bearing {sun_bear_pano:.1f} in the panorama -> turned by {math.degrees(rotation) % 360:.1f} deg to "
          f"{target:.1f}; peak {float(win.max()):.0f}", flush=True)

    # the pixels around the sun (up to 1.5 sun radii away), in the panorama's own frame
    reach = math.radians(sun_radius_deg * 1.5)
    r_lo = max(0, int((math.radians(sun_elev) - reach) / math.pi * h + h / 2) - 2)
    r_hi = min(h, int((math.radians(sun_elev) + reach) / math.pi * h + h / 2) + 3)
    half_cols = min(w // 2, int(reach / max(math.cos(math.radians(sun_elev) + reach), 0.05) / (2 * math.pi) * w) + 3)
    rr = np.arange(r_lo, r_hi)
    cc = (int(round(cs)) + np.arange(-half_cols, half_cols + 1)) % w
    e = elev[rr][:, None]
    bearing = np.radians(_equirect_bearing((cc + 0.5) / w))[None, :]  # in the panorama's own frame
    sun_pano = np.array((math.sin(math.radians(sun_bear_pano)) * math.cos(se),
                         math.cos(math.radians(sun_bear_pano)) * math.cos(se), math.sin(se)))
    dirs = np.stack(np.broadcast_arrays(np.sin(bearing) * np.cos(e), np.cos(bearing) * np.cos(e), np.sin(e)), axis=-1)
    angle = np.degrees(np.arccos(np.clip(dirs @ sun_pano, -1, 1)))
    patch = px[np.ix_(rr, cc)][:, :, :3]
    patch_lum = lum[np.ix_(rr, cc)]
    ring = (angle >= sun_radius_deg) & (angle < sun_radius_deg * 1.5)
    ring_rgb = np.median(patch[ring], axis=0) if ring.any() else np.zeros(3, np.float32)
    ring_lum = float(ring_rgb @ _LUMA)
    disc = (angle < sun_radius_deg) & (patch_lum > 6.0 * max(ring_lum, 1e-6))
    solid = cell * np.cos(e) * np.ones_like(patch_lum)
    sun_rgb = ((patch - ring_rgb) * (solid * disc)[:, :, None]).sum(axis=(0, 1))  # irradiance facing the sun
    sun_rgb = np.maximum(sun_rgb, 0.0)
    up = elev > 0
    sky_flat = float((lum[up].sum(axis=1) * np.sin(elev[up]) * np.cos(elev[up])).sum() * cell)
    sky_flat -= float(sun_rgb @ _LUMA) * math.sin(se)  # skylight on the ground, without the sun
    # A sun hidden by cloud or clipped in the photo shows up weak against its sky: on a sunny day the sun
    # facing it gives several times what the whole sky gives the ground. Then nothing is cut out and the
    # lamp gets 4 times the sky's, in the colour of the brightest spot.
    clipped = float(sun_rgb @ _LUMA) < 1.5 * sky_flat
    if clipped:
        core = patch[angle < 1.0].mean(axis=0) if (angle < 1.0).any() else np.ones(3)
        core = core / max(float(core @ _LUMA), 1e-9)
        sun_rgb = core * 4.0 * sky_flat
        disc[:] = False
    print(f"[extras] hdri light: sun {float(sun_rgb @ _LUMA):.2f} facing it ({int(disc.sum())} px cut out, "
          f"colour {tuple(round(float(v), 3) for v in sun_rgb / max(float(sun_rgb.max()), 1e-9))}), "
          f"sky {sky_flat:.2f} on the flat: sun facing / sky {float(sun_rgb @ _LUMA) / max(sky_flat, 1e-9):.2f}"
          + ("  (the photo's sun is clipped or behind cloud: the lamp's strength is made up)" if clipped else ""), flush=True)

    light_img = img
    src = px
    lamp = None
    if sun_scale > 0 and disc.any():
        src = px.copy()
        sub = src[np.ix_(rr, cc)]
        sub[disc, :3] = ring_rgb
        src[np.ix_(rr, cc)] = sub
        light_img = bpy.data.images.new(img.name + " (sun cut out)", w, h, alpha=False, float_buffer=True)
        light_img.colorspace_settings.name = img.colorspace_settings.name
        light_img.pixels.foreach_set(src.ravel())
        light_img.update()

    # the colour of the sky just above the horizon, all round, smoothed so no single cloud shows
    band = (elev > math.radians(0.5)) & (elev < math.radians(4.0))
    horizon = src[band][:, :, :3].mean(axis=0)  # (w, 3)
    bins = 512
    horizon = horizon[: (w // bins) * bins].reshape(bins, -1, 3).mean(axis=1)
    k = np.exp(-0.5 * ((np.arange(bins) - bins // 2) * 360.0 / bins / 8.0) ** 2)
    k /= k.sum()
    k = np.fft.rfft(np.roll(k, -bins // 2))
    horizon = np.stack([np.fft.irfft(np.fft.rfft(horizon[:, i]) * k, n=bins) for i in range(3)], axis=1)
    horizon_img = bpy.data.images.new("hdri horizon", bins, 2, alpha=False, float_buffer=True)
    horizon_img.colorspace_settings.name = img.colorspace_settings.name
    rgba = np.concatenate([np.maximum(horizon, 0), np.ones((bins, 1))], axis=1).astype(np.float32)
    horizon_img.pixels.foreach_set(np.concatenate([rgba, rgba]).ravel())
    horizon_img.update()
    del src, px, lum

    # the world: the panorama turned into place; camera rays see it whole, every other ray without its sun
    wn = world.node_tree
    bg = next(n for n in wn.nodes if n.type == "BACKGROUND")
    mapping = wn.nodes.new("ShaderNodeMapping")
    mapping.vector_type = "VECTOR"
    mapping.inputs["Rotation"].default_value = (0.0, 0.0, rotation)
    wn.links.new(wn.nodes.new("ShaderNodeTexCoord").outputs["Generated"], mapping.inputs["Vector"])
    seen = wn.nodes.new("ShaderNodeTexEnvironment")
    seen.image = img
    wn.links.new(mapping.outputs["Vector"], seen.inputs["Vector"])
    colour = seen.outputs["Color"]
    if light_img is not img:
        lighting = wn.nodes.new("ShaderNodeTexEnvironment")
        lighting.image = light_img
        wn.links.new(mapping.outputs["Vector"], lighting.inputs["Vector"])
        pick = wn.nodes.new("ShaderNodeMix")
        pick.data_type = "RGBA"
        wn.links.new(wn.nodes.new("ShaderNodeLightPath").outputs["Is Camera Ray"], pick.inputs[0])
        wn.links.new(lighting.outputs["Color"], pick.inputs[6])
        wn.links.new(seen.outputs["Color"], pick.inputs[7])
        colour = pick.outputs[2]
    if sun_scale > 0:
        sun = bpy.data.lights.new("panorama sun", "SUN")
        peak = float(sun_rgb.max())
        sun.color = tuple(float(v) / peak for v in sun_rgb)
        sun.energy = peak * strength * sun_scale
        sun.angle = math.radians(sun_angle_deg)
        lamp = bpy.data.objects.new("panorama sun", sun)
        from mathutils import Vector
        lamp.rotation_euler = Vector(tuple(sun_dir)).to_track_quat("Z", "Y").to_euler()
        scene.collection.objects.link(lamp)
    wn.links.new(colour, bg.inputs["Color"])
    bg.inputs["Strength"].default_value = strength
    print(f"[extras] hdri sky ready in {time.monotonic() - started:.1f}s"
          + (f"; sun lamp {lamp.data.energy:.2f} W/m2, {sun_angle_deg} deg wide" if lamp else "; no sun lamp"), flush=True)
    return {"sun_bearing": target, "sun_elevation": sun_elev, "rotation": rotation, "horizon": horizon_img, "lamp": lamp}

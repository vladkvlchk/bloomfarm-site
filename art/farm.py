"""
The Bloomfarm flower farm, for Blender 5 (Cycles). Every flower has the outline of the app's mark.

  Blender -b --factory-startup -P farm.py -- --shot hill --out out/hill.exr --width 1200 --height 600 --samples 32

The film is transparent: the page draws the sky. Fog and tone are added later, in grade.py. render.sh does both.
"""
import argparse
import json
import math
import re
import sys
from pathlib import Path

import bpy
import numpy as np

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument("--shot", choices=["far", "near", "hill"], required=True)
ap.add_argument("--out", required=True)
ap.add_argument("--width", type=int, default=1200)
ap.add_argument("--height", type=int, default=800)
ap.add_argument("--samples", type=int, default=64)
args = ap.parse_args(argv)
rng = np.random.default_rng(7)

# ------------------------------------------------------------------ the mark, as five petals

JOINTS = np.array([[193.3, 72.5], [95.4, 235.8], [188.8, 383.4], [373, 352.4], [383.8, 150.3]])
EDGES = [
    "171.6 73.9 138.1 83.3 118.8 93.3 62.4 122.6 61.1 192.4 95.4 235.8",
    "8.6 252 -9.2 355.8 68 382.5 106.1 395.7 149.7 393.7 188.8 383.4",
    "193.5 434.9 218.6 479.5 271.3 492.7 374.5 518.5 406.8 417 373 352.4",
    "437.2 354.6 484.6 297.8 462.3 231.5 448.8 191.2 423.7 165.3 383.8 150.3",
    "387.5 109.7 390.9 72.4 359.6 40.3 309.7 -10.8 227.8 15 193.3 72.5",
]
CENTRE = np.array([261.4, 237.3])
RADIUS = 235.0


def outline(petal, steps):
    """`steps` points along the outer edge of one petal, evenly spaced, in units of the flower's radius."""
    nums = np.array([float(n) for n in re.findall(r"-?[\d.]+", EDGES[petal])]).reshape(-1, 2)
    points = [JOINTS[petal]]
    start = JOINTS[petal]
    for c in range(0, len(nums), 3):
        t = np.linspace(0, 1, 60)[1:, None]
        a, b, e = nums[c], nums[c + 1], nums[c + 2]
        points += list((1 - t) ** 3 * start + 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t**2 * b + t**3 * e)
        start = e
    points = np.array(points)
    length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))])
    at = np.linspace(0, length[-1], steps)
    xy = np.stack([np.interp(at, length, points[:, i]) for i in range(2)], axis=1)
    return (xy - CENTRE) / RADIUS * [1, -1]


# ------------------------------------------------------------------ meshes


class Shape:
    """Collects vertices, faces and one colour attribute: (part, along, random, shade)."""

    def __init__(self):
        self.v, self.f, self.c, self.n = [], [], [], 0

    def add(self, v, f, c):
        self.v.append(np.asarray(v, float))
        self.f += [tuple(i + self.n for i in face) for face in f]
        self.c.append(np.asarray(c, float))
        self.n += len(v)

    def mesh(self, name, material):
        v, c = np.concatenate(self.v), np.concatenate(self.c)
        me = bpy.data.meshes.new(name)
        me.from_pydata(v.tolist(), [], self.f)
        me.attributes.new("part", "FLOAT_COLOR", "POINT").data.foreach_set("color", c.ravel())
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
        me.materials.append(material)
        me.update()
        return me


def grid_faces(rows, cols, wrap=False):
    faces = []
    for r in range(rows - 1):
        for c in range(cols if wrap else cols - 1):
            d = (c + 1) % cols
            faces.append((r * cols + c, r * cols + d, (r + 1) * cols + d, (r + 1) * cols + c))
    return faces


def flower(shape, at, tilt, yaw, size, fine):
    """One bloom at `at`. The petals leave the middle, dip and rise again to a shallow bowl."""
    across, along = (13, 9) if fine else (5, 4)
    rnd = rng.random()
    bowl = rng.uniform(0.16, 0.42)
    for p in range(5):
        edge = outline(p, across)
        # each petal is a little wider than its fifth of the circle, so neighbours overlap as real ones do
        mid = edge.mean(axis=0)
        rim = edge + (edge - mid) * 0.035
        s = np.linspace(0.05, 1, along)[:, None, None]
        flat = rim[None] * s
        r = np.linalg.norm(flat, axis=2)
        u = np.linspace(-1, 1, across)[None]
        lift = bowl * r**1.7 - 0.10 * np.exp(-((r / 0.2) ** 2))
        lift += 0.05 * (1 - u**2) * r  # the fold along the petal
        lift += 0.022 * np.sin(u * 7 + p * 2 + rnd * 9) * r**3  # a soft wave on the edge
        lift += 0.03 * u * r  # one side of a petal lies over the next petal
        curl = rng.uniform(-0.05, 0.16)
        lift -= curl * np.clip(r - 0.68, 0, None) ** 1.4 * 3
        v = np.stack([flat[..., 0], flat[..., 1], lift], axis=2).reshape(-1, 3)
        c = np.zeros((len(v), 4))
        c[:, 0] = 0.0  # petal
        c[:, 1] = np.repeat(np.linspace(0.05, 1, along), across)
        c[:, 2] = rnd
        c[:, 3] = np.tile((np.linspace(-1, 1, across) + 1) / 2, along)
        shape.add(turn_with(v * size, tilt, yaw, rnd) + at, grid_faces(along, across), c)
    # the middle: a small green-yellow dome with five dark anthers around it
    seg, rings = (10, 4) if fine else (5, 2)
    a = np.linspace(0, 2 * math.pi, seg, endpoint=False)
    dome = [[0.075 * math.cos(t) * math.cos(k), 0.075 * math.sin(t) * math.cos(k), 0.09 * math.sin(k) - 0.06]
            for k in np.linspace(0, math.pi / 2 * 0.95, rings) for t in a]
    c = np.tile([0.25, 0.5, rnd, 0.5], (len(dome), 1))
    shape.add(turn_with(np.array(dome) * size, tilt, yaw, rnd) + at, grid_faces(rings, seg, True), c)
    if fine:
        for k in range(5):
            t = 2 * math.pi * k / 5 + 0.3
            tip = np.array([0.2 * math.cos(t), 0.2 * math.sin(t), 0.1])
            foot = np.array([0.05 * math.cos(t), 0.05 * math.sin(t), -0.04])
            side = np.array([-math.sin(t), math.cos(t), 0]) * 0.007
            stalk = np.array([foot - side, foot + side, tip + side, tip - side])
            shape.add(turn_with(stalk * size, tilt, yaw, rnd) + at, [(0, 1, 2, 3)], np.tile([0.25, 0.1, rnd, 0.5], (4, 1)))
            o = 0.026
            head = tip + np.array([[o, 0, 0], [0, o, 0], [-o, 0, 0], [0, -o, 0], [0, 0, o], [0, 0, -o]])
            shape.add(turn_with(head * size, tilt, yaw, rnd) + at,
                      [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)],
                      np.tile([0.375, 0.5, rnd, 0.5], (6, 1)))


def turn_with(v, tilt, yaw, rnd):
    """The same turn for every part of one bloom: the spin comes from the bloom's own number."""
    spin = rnd * 2 * math.pi
    cs, sn = math.cos(spin), math.sin(spin)
    v = v @ np.array([[cs, sn, 0], [-sn, cs, 0], [0, 0, 1]])
    ct, st = math.cos(tilt), math.sin(tilt)
    v = v @ np.array([[ct, 0, -st], [0, 1, 0], [st, 0, ct]])
    cy, sy = math.cos(yaw), math.sin(yaw)
    return v @ np.array([[cy, sy, 0], [-sy, cy, 0], [0, 0, 1]])


def stalk(shape, a, b, width, rnd, bend=0.02, steps=5):
    """A thin three-sided stem from a to b."""
    t = np.linspace(0, 1, steps)[:, None]
    sway = rng.normal(0, bend, 3) * [1, 1, 0.3]
    line = a + (b - a) * t + sway * np.sin(t * math.pi)
    ring = [[math.cos(k), math.sin(k), 0] for k in (0, 2.1, 4.2)]
    v = np.concatenate([p + np.array(ring) * width * (1 - 0.4 * q) for p, q in zip(line, t[:, 0])])
    c = np.stack([np.full(len(v), 0.75), np.repeat(t[:, 0], 3), np.full(len(v), rnd), np.full(len(v), 0.5)], axis=1)
    shape.add(v, grid_faces(steps, 3, True), c)


def leaf(shape, foot, heading, length, rise, pairs, fine):
    """A feathery leaf: a rib with narrow leaflets in pairs, as nemophila has."""
    rnd = rng.random()
    side = np.array([-math.sin(heading), math.cos(heading), 0])
    ahead = np.array([math.cos(heading), math.sin(heading), 0])

    def rib(t):
        return foot + ahead * length * t * (1 - 0.15 * t) + np.array([0, 0, rise * (1.7 * t - 1.0 * t * t)])

    for k in range(pairs + 1):
        t = 0.28 + 0.72 * k / pairs
        for s in ((-1, 1) if k < pairs else (0,)):
            base = rib(t if s else 0.93)
            span = length * (0.34 if s else 0.3) * (1 - 0.45 * abs(t - 0.6)) * rng.uniform(0.85, 1.15)
            out = ahead * (0.75 if s else 1) + side * s * 0.85 + np.array([0, 0, rng.uniform(-0.25, 0.35)])
            out /= np.linalg.norm(out)
            wide = np.cross(out, [0, 0, 1])
            wide = wide / (np.linalg.norm(wide) + 1e-9) * span * 0.17
            up = np.cross(wide, out)
            up = up / (np.linalg.norm(up) + 1e-9) * span * 0.05
            v = [base, base + out * span * 0.45 + wide, base + out * span * 0.5 - up, base + out * span * 0.45 - wide,
                 base + out * span]
            c = [[0.5, t * 0.6, rnd, 0.5], [0.5, t, rnd, 0], [0.5, t, rnd, 0.5], [0.5, t, rnd, 1], [0.5, 1, rnd, 0.5]]
            shape.add(v, [(0, 1, 2), (0, 2, 3), (1, 4, 2), (2, 4, 3)], c)
    if fine:
        stalk(shape, foot, rib(0.95), length * 0.012, rnd, 0, 4)


def plant(name, material, blooms, fine, height=0.15, spread=0.13):
    """A low mound of leaves with blooms on thin stems above it."""
    shape = Shape()
    for _ in range(46 if fine else 16):
        a, d = rng.uniform(0, 2 * math.pi), spread * math.sqrt(rng.random()) * 0.75
        foot = np.array([d * math.cos(a), d * math.sin(a), height * rng.uniform(0.0, 0.45)])
        heading = a + rng.normal(0, 0.7)
        leaf(shape, foot, heading, rng.uniform(0.05, 0.085), rng.uniform(0.015, 0.05), 4 if fine else 2, fine)
    for i in range(blooms):
        a = i * 2.39996 + rng.normal(0, 0.25)
        d = spread * math.sqrt((i + 0.5) / blooms) * rng.uniform(0.9, 1.12)
        top = height * (1.02 - 0.3 * (d / spread) ** 2) + rng.normal(0, height * 0.09)
        head = np.array([d * math.cos(a), d * math.sin(a), top])
        tilt = min(0.95, abs(rng.normal(0.12, 0.2)) + 0.55 * (d / spread) ** 1.5)
        yaw = a + rng.normal(0, 0.45)
        if fine:
            stalk(shape, head * [0.45, 0.45, 0.2], head, 0.0011, rng.random())
        flower(shape, head, tilt, yaw, rng.uniform(0.0165, 0.0215), fine)
    return shape.mesh(name, material)


def tuft(name, material, blades=26, height=0.09, spread=0.09):
    """Grass for the strips between the rows."""
    shape = Shape()
    for _ in range(blades):
        a, d = rng.uniform(0, 2 * math.pi), spread * math.sqrt(rng.random())
        foot = np.array([d * math.cos(a), d * math.sin(a), 0])
        lean = rng.uniform(0, 2 * math.pi)
        h, w, bend = height * rng.uniform(0.5, 1.25), 0.0022 * rng.uniform(0.7, 1.4), rng.uniform(0.15, 0.7)
        side = np.array([-math.sin(lean), math.cos(lean), 0]) * w
        ahead = np.array([math.cos(lean), math.sin(lean), 0])
        t = np.linspace(0, 1, 5)
        line = foot + ahead * (h * bend * t[:, None] ** 2) + np.array([0, 0, 1]) * (h * (t - 0.25 * bend * t**2))[:, None]
        taper = (1 - t**2)[:, None]
        v = np.stack([line - side * taper, line + side * taper], axis=1).reshape(-1, 3)
        rnd = rng.random()
        c = np.stack([np.full(10, 1.0), np.repeat(t, 2), np.full(10, rnd), np.tile([0.0, 1.0], 5)], axis=1)
        shape.add(v, grid_faces(5, 2), c)
    return shape.mesh(name, material)


# ------------------------------------------------------------------ materials


def srgb(hex_):
    c = np.array([int(hex_[i : i + 2], 16) / 255 for i in (1, 3, 5)])
    return tuple(np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)) + (1.0,)


class Nodes:
    def __init__(self, tree):
        self.tree = tree
        tree.nodes.clear()

    def __call__(self, kind, inputs=None, **props):
        n = self.tree.nodes.new(kind)
        for k, v in props.items():
            setattr(n, k, v)
        for k, v in (inputs or {}).items():
            if isinstance(v, bpy.types.NodeSocket):
                self.tree.links.new(v, n.inputs[k])
            else:
                n.inputs[k].default_value = v
        return n

    def ramp(self, fac, stops, interpolation="LINEAR"):
        n = self("ShaderNodeValToRGB", {"Fac": fac})
        n.color_ramp.interpolation = interpolation
        e = n.color_ramp.elements
        while len(e) > 1:
            e.remove(e[0])
        e[0].position, e[0].color = stops[0]
        for p, c in stops[1:]:
            e.new(p).color = c
        return n.outputs["Color"]

    def math(self, op, a, b=0.0, c=None, clamp=False):
        n = self("ShaderNodeMath", operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b) if c is None else (a, b, c)):
            if isinstance(v, bpy.types.NodeSocket):
                self.tree.links.new(v, n.inputs[i])
            else:
                n.inputs[i].default_value = v
        return n.outputs[0]

    def mix(self, fac, a, b, blend="MIX"):
        n = self("ShaderNodeMix", data_type="RGBA", blend_type=blend)
        for i, v in ((0, fac), (6, a), (7, b)):
            if isinstance(v, bpy.types.NodeSocket):
                self.tree.links.new(v, n.inputs[i])
            else:
                n.inputs[i].default_value = v
        return n.outputs[2]


def petal_stops(kind):
    if kind == "blue":
        return [(0.0, srgb("#FBFCFF")), (0.32, srgb("#F1F5FF")), (0.5, srgb("#BFCEFF")), (0.76, srgb("#8AA4FF")),
                (1.0, srgb("#7B98FF"))]
    if kind == "deep":
        return [(0.0, srgb("#E9EFFF")), (0.24, srgb("#C6D3FF")), (0.42, srgb("#6E8DFF")), (0.75, srgb("#3E67F5")),
                (1.0, srgb("#315FF4"))]
    return [(0.0, srgb("#EDF3D9")), (0.22, srgb("#FBFCF6")), (0.5, srgb("#FFFFFF")), (1.0, srgb("#F6F8FF"))]


def plant_material(name, kind):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = Nodes(m.node_tree)
    attr = n("ShaderNodeAttribute", attribute_name="part")
    part = n("ShaderNodeSeparateColor", {"Color": attr.outputs["Color"]})
    kindv, along, rnd = part.outputs[0], part.outputs[1], part.outputs[2]
    across = attr.outputs["Alpha"]
    each = n("ShaderNodeObjectInfo").outputs["Random"]

    petal = n.ramp(along, petal_stops(kind))
    # fine veins from the middle to the edge
    vein = n.math("ABSOLUTE", n.math("SINE", n.math("MULTIPLY", across, 34.0)))
    vein = n.math("MULTIPLY", n.math("POWER", vein, 6.0), n.math("MULTIPLY", along, 0.16))
    petal = n.mix(vein, petal, srgb("#2F50C8" if kind != "white" else "#BFCBEA"))
    tone = n("ShaderNodeHueSaturation", {
        "Hue": n.math("ADD", 0.488, n.math("MULTIPLY", rnd, 0.024)),
        "Saturation": n.math("ADD", 0.86, n.math("MULTIPLY", each, 0.24)),
        "Value": n.math("ADD", 0.86, n.math("MULTIPLY", rnd, 0.2)),
        "Color": petal,
    }).outputs["Color"]
    middle = n.ramp(along, [(0.0, srgb("#F6F7E4")), (0.5, srgb("#D9DE7A"))])
    green = n.ramp(n.math("ADD", n.math("MULTIPLY", along, 0.75), n.math("MULTIPLY", rnd, 0.25)),
                   [(0.0, srgb("#24571F")), (0.45, srgb("#4C8F33")), (1.0, srgb("#A3CC52"))])
    green = n("ShaderNodeHueSaturation", {"Hue": n.math("ADD", 0.485, n.math("MULTIPLY", each, 0.03)),
                                          "Value": n.math("ADD", 0.8, n.math("MULTIPLY", rnd, 0.45)),
                                          "Color": green}).outputs["Color"]

    def is_part(value):
        return n.math("COMPARE", kindv, value, 0.05)

    colour = n.mix(is_part(0.25), tone, middle)
    colour = n.mix(is_part(0.375), colour, srgb("#1B1C33"))
    plant_part = n.math("GREATER_THAN", kindv, 0.45)
    colour = n.mix(plant_part, colour, green)

    rough = n.math("ADD", 0.5, n.math("MULTIPLY", plant_part, -0.05))
    body = n("ShaderNodeBsdfPrincipled", {"Base Color": colour, "Roughness": rough, "Specular IOR Level": 0.28})
    through = n("ShaderNodeBsdfTranslucent", {"Color": n.mix(plant_part, colour, srgb("#9CC94F"), "MULTIPLY")})
    share = n.math("ADD", 0.42, n.math("MULTIPLY", plant_part, -0.04))
    out = n("ShaderNodeMixShader", {"Fac": share})
    m.node_tree.links.new(body.outputs[0], out.inputs[1])
    m.node_tree.links.new(through.outputs[0], out.inputs[2])
    n("ShaderNodeOutputMaterial", {"Surface": out.outputs[0]})
    return m


# ------------------------------------------------------------------ scattering


def scatter(name, kinds, xyz, normal, scale, pick):
    """Puts the objects of `kinds` on points, upright on the ground with a random turn."""
    if len(xyz) == 0:
        return None
    col = bpy.data.collections.new(name + "-kinds")
    for i, me in enumerate(kinds):
        ob = bpy.data.objects.new(f"{name}-{i:02d}", me)
        col.objects.link(ob)
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(xyz))
    me.vertices.foreach_set("co", np.asarray(xyz, np.float32).ravel())
    yaw = rng.uniform(0, 2 * math.pi, len(xyz))
    # the plant leans half as much as the ground does: plants grow up, not out
    tilt_x = -np.arctan2(normal[:, 1], normal[:, 2]) * 0.5
    tilt_y = np.arctan2(normal[:, 0], normal[:, 2]) * 0.5
    rot = np.stack([tilt_x, tilt_y, yaw], axis=1)
    me.attributes.new("rot", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", rot.astype(np.float32).ravel())
    me.attributes.new("size", "FLOAT", "POINT").data.foreach_set("value", np.asarray(scale, np.float32))
    me.attributes.new("pick", "INT", "POINT").data.foreach_set("value", np.asarray(pick, np.int32))
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)

    tree = bpy.data.node_groups.new(name, "GeometryNodeTree")
    tree.interface.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    tree.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    n = Nodes(tree)
    gin = n("NodeGroupInput")
    info = n("GeometryNodeCollectionInfo", {"Collection": col, "Separate Children": True, "Reset Children": True})

    def named(kind, attr):
        node = n("GeometryNodeInputNamedAttribute", {"Name": attr}, data_type=kind)
        return next(o for o in node.outputs if o.enabled and o.name == "Attribute")

    inst = n("GeometryNodeInstanceOnPoints", {
        "Points": gin.outputs[0], "Instance": info.outputs[0], "Pick Instance": True,
        "Instance Index": named("INT", "pick"), "Rotation": named("FLOAT_VECTOR", "rot"), "Scale": named("FLOAT", "size"),
    })
    n("NodeGroupOutput", {0: inst.outputs[0]})
    ob.modifiers.new("scatter", "NODES").node_group = tree
    return ob


# ------------------------------------------------------------------ light, camera, render


def light(sun_from, sun_height, sun_power, sky_power):
    """The sky's own colours light the farm, and a low sun comes from the side."""
    w = bpy.data.worlds.new("sky")
    bpy.context.scene.world = w
    w.use_nodes = True
    n = Nodes(w.node_tree)
    up = n("ShaderNodeSeparateXYZ", {"Vector": n("ShaderNodeTexCoord").outputs["Generated"]}).outputs[2]
    sky = n.ramp(up, [(0.0, srgb("#DCE6FF")), (0.12, srgb("#BFD0FF")), (0.45, srgb("#7B98FF")), (1.0, srgb("#4A72F6"))])
    n("ShaderNodeOutputWorld", {"Surface": n("ShaderNodeBackground", {"Color": sky, "Strength": sky_power}).outputs[0]})
    lamp = bpy.data.lights.new("sun", "SUN")
    lamp.energy, lamp.angle, lamp.color = sun_power, math.radians(1.6), (1.0, 0.84, 0.62)
    ob = bpy.data.objects.new("sun", lamp)
    # `sun_from` is the heading the light comes from: 0 is straight ahead of the camera, -90 is the left
    ob.rotation_euler = (math.radians(90 - sun_height), 0, math.radians(180 - sun_from))
    bpy.context.scene.collection.objects.link(ob)


def camera(at, look, lens, focus=None, fstop=4.0, shift_y=0.0):
    cam = bpy.data.cameras.new("cam")
    cam.lens, cam.clip_end, cam.clip_start, cam.shift_y = lens, 5000, 0.02, shift_y
    if focus:
        cam.dof.use_dof, cam.dof.focus_distance, cam.dof.aperture_fstop = True, focus, fstop
    ob = bpy.data.objects.new("cam", cam)
    from mathutils import Vector
    ob.location = at
    ob.rotation_euler = (Vector(look) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.scene.camera = ob
    return ob


def render():
    sc = bpy.context.scene
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "METAL"
    sc.render.engine = "CYCLES"
    sc.cycles.device = "GPU"
    sc.cycles.samples = args.samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.02
    sc.cycles.use_denoising = True
    sc.cycles.use_auto_tile, sc.cycles.tile_size = True, 1024
    sc.cycles.denoiser = "OPENIMAGEDENOISE"
    sc.cycles.max_bounces, sc.cycles.diffuse_bounces, sc.cycles.transmission_bounces = 6, 4, 4
    sc.cycles.sample_clamp_indirect = 4.0
    sc.render.film_transparent = True
    sc.render.threads_mode, sc.render.threads = "FIXED", 4  # leave cores for the rest of the Mac
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = args.width, args.height, 100
    vl = sc.view_layers[0]
    vl.use_pass_z = True
    st = sc.render.image_settings
    if hasattr(st, "media_type"):
        st.media_type = "MULTI_LAYER_IMAGE"
    st.file_format = "OPEN_EXR_MULTILAYER"
    st.color_depth = "16"
    sc.render.filepath = str(Path(args.out).resolve())
    bpy.ops.render.render(write_still=True)


def reset():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)


# ------------------------------------------------------------------ the farm

SPACING = 0.62  # between rows


def gauss(x, y, cx, cy, sx, sy):
    return np.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2)


def normals(height, x, y):
    e = 0.05
    dx = (height(x + e, y) - height(x - e, y)) / (2 * e)
    dy = (height(x, y + e) - height(x, y - e)) / (2 * e)
    n = np.stack([-dx, -dy, np.ones_like(dx)], axis=1)
    return n / np.linalg.norm(n, axis=1, keepdims=True)


def ground(name, height, xs, ys, material, sink=0.0):
    """The terrain as one mesh over the given lines; close lines near the camera, wide ones far away."""
    X, Y = np.meshgrid(xs, ys)
    Z = height(X, Y) - sink
    v = np.stack([X, Y, Z], axis=2).reshape(-1, 3)
    me = bpy.data.meshes.new(name)
    me.from_pydata(v.tolist(), [], grid_faces(len(ys), len(xs)))
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.materials.append(material)
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def soil_material():
    m = bpy.data.materials.new("soil")
    m.use_nodes = True
    n = Nodes(m.node_tree)
    pos = n("ShaderNodeNewGeometry").outputs["Position"]
    a = n("ShaderNodeTexNoise", {"Vector": pos, "Scale": 9.0, "Detail": 6.0}).outputs[0]
    col = n.ramp(a, [(0.3, srgb("#1F3F1C")), (0.55, srgb("#36682A")), (0.75, srgb("#588C38"))])
    n("ShaderNodeOutputMaterial", {"Surface": n("ShaderNodeBsdfPrincipled", {"Base Color": col, "Roughness": 0.9}).outputs[0]})
    return m


# The colours of neighbouring rows. The far hills repeat the same order.
ORDER = ["blue", "white", "blue", "deep", "blue", "white", "deep"]


def far_material(curve_nodes):
    """Hills too far for plants: the rows are stripes in the same order and colours, broken up by noise."""
    m = bpy.data.materials.new("far")
    m.use_nodes = True
    n = Nodes(m.node_tree)
    pos = n("ShaderNodeNewGeometry").outputs["Position"]
    x, y, _ = n("ShaderNodeSeparateXYZ", {"Vector": pos}).outputs
    u = n.math("DIVIDE", curve_nodes(n, x, y), SPACING * 4)  # three rows of one colour stand together
    row = n.math("FLOOR", u)
    inside = n.math("FRACT", u)
    order = ["blue", "white", "green", "deep", "blue", "green", "white", "blue", "green"]
    slot = n.math("DIVIDE", n.math("ADD", n.math("FLOORED_MODULO", row, float(len(order))), 0.5), float(len(order)))
    lit = {"blue": "#93A9F8", "white": "#E6EBFA", "deep": "#4F72EC", "green": "#6FA548"}
    col = n.ramp(slot, [(i / len(order), srgb(lit[k])) for i, k in enumerate(order)], "CONSTANT")
    fine = n("ShaderNodeTexNoise", {"Vector": pos, "Scale": 3.5, "Detail": 8.0, "Roughness": 0.75}).outputs[0]
    wide = n("ShaderNodeTexNoise", {"Vector": pos, "Scale": 0.07, "Detail": 3.0}).outputs[0]
    edge = n.math("ABSOLUTE", n.math("SUBTRACT", inside, 0.5))
    gap = n("ShaderNodeMapRange", {"Value": n.math("ADD", edge, n.math("MULTIPLY", n.math("SUBTRACT", fine, 0.5), 0.35)),
                                   "From Min": 0.27, "From Max": 0.42}).outputs[0]
    specks = n("ShaderNodeMapRange", {"Value": fine, "From Min": 0.47, "From Max": 0.62, "To Max": 0.8}).outputs[0]
    green = n.mix(wide, srgb("#3E7A35"), srgb("#8DBB55"))
    col = n.mix(specks, col, green)
    col = n.mix(gap, col, green)
    close = n.ramp(n("ShaderNodeTexNoise", {"Vector": pos, "Scale": 9.0, "Detail": 6.0}).outputs[0],
                   [(0.3, srgb("#1F3F1C")), (0.55, srgb("#36682A")), (0.75, srgb("#588C38"))])
    away = n("ShaderNodeMapRange", {"Value": y, "From Min": 16.0, "From Max": 95.0}, interpolation_type="SMOOTHSTEP").outputs[0]
    col = n.mix(away, close, col)
    bump = n("ShaderNodeBump", {"Height": fine, "Strength": 0.7, "Distance": 0.25}).outputs[0]
    body = n("ShaderNodeBsdfPrincipled", {"Base Color": col, "Roughness": 0.95, "Normal": bump})
    n("ShaderNodeOutputMaterial", {"Surface": body.outputs[0]})
    return m


def kinds_for(fine_count, rough_count):
    """Plant meshes by colour: close ones with every leaf, far ones lighter."""
    out = {}
    for k in ("blue", "deep", "white"):
        mat = plant_material(k, k)
        out[k] = ([plant(f"{k}-fine-{i}", mat, 24, True) for i in range(fine_count)],
                  [plant(f"{k}-rough-{i}", mat, 22, False) for i in range(rough_count)])
    return out, plant_material("grass", "white")


def sow(height, curve, rows, reach, along, view, near, size=1.0, fines=6, roughs=4, wide=0.035):
    """Plants on every row that the camera sees: `view(x, y)` says which ground is in the picture."""
    kinds, grass = kinds_for(fines, roughs)
    pts, colour = [], []
    for i in range(rows[0], rows[1]):
        y = np.arange(reach[0], reach[1], along)
        y = y + rng.uniform(-0.3, 0.3, len(y)) * along
        x = i * SPACING + curve(y) + rng.uniform(-wide, wide, len(y)) * 1.7
        seen = view(x, y)
        pts.append(np.stack([x[seen], y[seen]], axis=1))
        colour.append(np.full(int(seen.sum()), ["blue", "deep", "white"].index(ORDER[i % len(ORDER)])))
    pts, colour = np.concatenate(pts), np.concatenate(colour)
    # farther plants stand wider apart and are bigger, so the rows stay closed and the count stays low
    d = np.hypot(pts[:, 0], pts[:, 1])
    thin = np.clip(d / 34, 1, 3)
    pick = rng.random(len(pts)) < 1 / thin * np.clip((168 - d) / 84, 0, 1)
    pts, colour, d, thin = pts[pick], colour[pick], d[pick], thin[pick]
    z = height(pts[:, 0], pts[:, 1])
    nor = normals(height, pts[:, 0], pts[:, 1])
    xyz = np.column_stack([pts, z - 0.012])
    scale = size * rng.uniform(0.82, 1.22, len(pts)) * thin**0.5
    meshes, index = [], np.zeros(len(pts), int)
    for c, k in enumerate(("blue", "deep", "white")):
        for lod, group in enumerate(kinds[k]):
            mine = (colour == c) & ((d < near) if lod == 0 else (d >= near))
            index[mine] = len(meshes) + rng.integers(0, len(group), mine.sum())
            meshes += group
    scatter("plants", meshes, xyz, nor, scale, index)
    print("PLANTS", len(pts), "fine", int((d < near).sum()))
    return grass


def turf(height, curve, region, count, view, grass, size=1.0):
    """Grass on the paths between the rows."""
    x = rng.uniform(region[0], region[1], count)
    y = region[2] + (region[3] - region[2]) * rng.random(count) ** 1.6
    off = np.abs(((x - curve(y)) / SPACING + 0.5) % 1 - 0.5)
    ok = view(x, y) & (off > 0.12)
    x, y = x[ok], y[ok]
    xyz = np.column_stack([x, y, height(x, y) - 0.004])
    kinds = [tuft(f"tuft-{i}", grass) for i in range(6)]
    scatter("turf", kinds, xyz, normals(height, x, y), size * rng.uniform(0.6, 1.25, len(x)) * np.clip(y / 14, 1, 3) ** 0.5,
            rng.integers(0, 6, len(x)))
    print("TUFTS", len(x))


def tree(name, material, tall, wide, lumps, leaves):
    """A round field tree: a trunk and a crown of small leaf cards around a few lumps."""
    shape = Shape()
    stalk(shape, np.array([0.0, 0, -0.5]), np.array([0.1, 0, tall * 0.55]), tall * 0.028, 0.1, 0.1, 6)
    for _ in range(lumps):
        a = rng.uniform(0, 2 * math.pi)
        up = rng.uniform(0.34, 0.9)
        r = wide * 0.5 * math.sin(math.pi * min(1, (up - 0.18) / 0.86)) * rng.uniform(0.25, 0.75)
        mid = np.array([r * math.cos(a), r * math.sin(a), tall * up])
        size = wide * rng.uniform(0.16, 0.27)
        d = rng.normal(size=(leaves, 3))
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        at = mid + d * size * rng.uniform(0.72, 1.05, (leaves, 1)) * [1, 1, 0.82]
        t1 = np.cross(d, rng.normal(size=(leaves, 3)))
        t1 /= np.linalg.norm(t1, axis=1, keepdims=True)
        t2 = np.cross(d, t1)
        s = tall * 0.024 * rng.uniform(0.7, 1.4, (leaves, 1))
        v = np.stack([at - t1 * s, at + t2 * s * 0.7, at + t1 * s, at - t2 * s * 0.7], axis=1).reshape(-1, 3)
        rnd = np.repeat(rng.random(leaves), 4)
        c = np.stack([np.full(len(v), 0.5), np.repeat(0.12 + 0.3 * (d[:, 2] > 0), 4), rnd, np.full(len(v), 0.5)], axis=1)
        shape.add(v, [tuple(range(4 * i, 4 * i + 4)) for i in range(leaves)], c)
    return shape.mesh(name, material)


def plant_trees(height, material, spots):
    kinds = [tree(f"tree-{i}", material, 9 + 2 * i, 8 + (i % 2) * 2, 26, 520) for i in range(3)]
    for j, (x, y, k, size) in enumerate(spots):
        ob = bpy.data.objects.new(f"tree-at-{j}", kinds[k % 3])
        ob.location = (x, y, float(height(np.array(float(x)), np.array(float(y)))) - 0.2)
        ob.rotation_euler = (0, 0, rng.uniform(0, 6.28))
        ob.scale = (size,) * 3
        bpy.context.scene.collection.objects.link(ob)


def wedge(half, margin):
    """The ground inside the camera's angle of view, a little wider than the picture."""
    return lambda x, y: (np.abs(x) < y * math.tan(half) + margin) & (y > 0.15)


def shot_far():
    """Behind the window: rows run down a gentle slope and up the hills on both sides."""
    def height(x, y):
        h = -1.9 * (1 - np.exp(-np.clip(y, 0, None) / 26))
        h = h + 0.16 * np.sin(x * 0.33 + 1.1) * np.sin(y * 0.21) * np.clip(y / 10, 0, 1)
        h = h + 25 * gauss(x, y, -128, 205, 82, 92) + 17 * gauss(x, y, 118, 168, 74, 78)
        h = h + 11 * gauss(x, y, -38, 250, 74, 62) + 9 * gauss(x, y, 52, 300, 90, 70)
        h = h + 46 * gauss(x, y, -330, 560, 230, 160) + 60 * gauss(x, y, 260, 640, 300, 170)
        return h + 2.2 * np.sin(x * 0.028 + 0.6) * np.sin(y * 0.024) * np.clip((y - 30) / 90, 0, 1)

    curve = lambda y: 3.4 * np.sin(np.asarray(y) * 0.031 + 0.4) + 5.0 * np.sin(np.asarray(y) * 0.0125)

    def curve_nodes(n, x, y):
        a = n.math("MULTIPLY", n.math("SINE", n.math("MULTIPLY_ADD", y, 0.031, 0.4)), 3.4)
        b = n.math("MULTIPLY", n.math("SINE", n.math("MULTIPLY", y, 0.0125)), 5.0)
        return n.math("SUBTRACT", n.math("SUBTRACT", x, a), b)

    lens = 28
    half = math.atan(18 / lens)
    view = wedge(half, 1.2)
    grass = sow(height, curve, (-190, 190), (1.0, 150), 0.17, view, 9)
    turf(height, curve, (-26, 26, 1.0, 30), 60000, view, grass)
    near_x = np.concatenate([-np.geomspace(700, 0.4, 170), [0], np.geomspace(0.4, 700, 170)])
    near_y = np.concatenate([np.linspace(-1, 1, 6), np.geomspace(1.2, 1100, 420)])
    ground("ground", height, near_x, near_y, far_material(curve_nodes))
    plant_trees(height, grass, [(-112, 186, 0, 0.95), (-128, 204, 2, 0.8), (-104, 190, 1, 0.7), (-60, 232, 1, 0.9),
                                (103, 158, 1, 0.8), (112, 172, 0, 1.05), (122, 176, 2, 0.8), (64, 226, 2, 0.9),
                                (-290, 520, 1, 1.8), (300, 600, 2, 1.9), (330, 606, 1, 1.6), (356, 612, 0, 1.8)])
    light(-58, 21, 5.4, 1.12)
    aspect = args.height / args.width
    camera((0, 0, 1.35), (0, 10, 1.35), lens, focus=14, fstop=5.6, shift_y=-aspect * 0.2)


def shot_near():
    """In front of the window: a low ridge, higher on both sides, so the flowers frame the window's lower edge."""
    def height(x, y):
        ridge = 0.56 * np.abs(x / 1.64) ** 2.3 + 0.04 * np.sin(x * 2.1 + 0.8)
        rise = np.exp(-(((y - 3.1) / 1.5) ** 2))
        return ridge * rise + 0.30 * rise - 0.02 * y + 0.025 * np.sin(x * 5 + y * 3)

    curve = lambda y: 0.25 * np.sin(np.asarray(y) * 0.9 + 0.5)
    lens = 34
    half = math.atan(18 / lens)
    view = wedge(half, 0.5)
    grass = sow(height, curve, (-9, 10), (0.55, 4.8), 0.058, view, 99, fines=9, roughs=1, wide=0.08)
    turf(height, curve, (-3.2, 3.2, 0.4, 4.8), 20000, view, grass)
    ground("soil", height, np.linspace(-5, 5, 180), np.linspace(0.1, 5.2, 120), soil_material())
    light(-58, 21, 5.4, 1.12)
    aspect = args.height / args.width
    camera((0, 0, 0.98), (0, 10, 0.98), lens, focus=2.9, fstop=9, shift_y=-aspect * 0.28)


def price(t):
    """The hill's top, as a price: a climb, a range that leans up, a range that leans down, a drop. 0 <= t <= 1."""
    pts = np.array(PRICE)
    # rounded corners between the points, as a smoothed price has
    fine = np.linspace(-0.02, 1.02, 2081)
    line = np.interp(fine, pts[:, 0], pts[:, 1])
    k = np.exp(-(np.linspace(-3, 3, 25) ** 2) / 2)
    line = np.convolve(np.pad(line, 12, mode="edge"), k / k.sum(), mode="valid")
    return np.interp(t, fine, line)


PRICE = json.loads(Path(__file__).with_name("ridge.json").read_text())  # the page draws its price line from it too
HILL = {"width": 13.0, "rise": 4.3}


def smooth_price(t):
    """The same hill without its waves."""
    fine = np.linspace(-0.4, 1.4, 1801)
    line = price(fine)
    k = np.exp(-(np.linspace(-3, 3, 121) ** 2) / 2)
    return np.interp(t, fine, np.convolve(np.pad(line, 60, mode="edge"), k / k.sum(), mode="valid"))


def shot_hill():
    """One hill for the four markets. Flowers grow on the rolling top only: the steep sides are bare grass."""
    W, R = HILL["width"], HILL["rise"]
    away = 30.0  # the ridge line stands this far from the camera

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        front = away - y  # metres in front of the ridge line
        calm = np.clip(front / 2.6, 0, 1) ** 0.8
        top = (price(x / W + 0.5) * (1 - calm) + smooth_price(x / W + 0.5) * calm) * R
        slope = np.where(front > 0, 0.62 * (np.sqrt(front**2 + 0.12) - 0.346), 0.9 * front**2)
        rough = 0.05 * np.sin(x * 2.3 + y * 1.1) + 0.04 * np.sin(x * 4.1 - y * 2.7 + 1)
        return top - slope + rough * np.clip(front / 1.5, 0, 1)

    def flat(x):
        """1 on the rolling top, 0 on the steep sides."""
        t = np.asarray(x) / W + 0.5
        return np.clip((t - 0.235) / 0.03, 0, 1) * np.clip((0.765 - t) / 0.03, 0, 1)

    view = lambda x, y: np.abs(x) < W / 2 + 0.6
    # rows follow the ridge: each one is the price line again, one step lower
    kinds, grass = kinds_for(7, 1)
    pts, colour = [], []
    for i in range(15):
        front = 0.10 + i * 0.47
        x = np.arange(-W / 2, W / 2, 0.062)
        x = x + rng.uniform(-0.04, 0.04, len(x))
        y = away - front + rng.uniform(-0.085, 0.085, len(x))
        ok = rng.random(len(x)) < flat(x)
        pts.append(np.column_stack([x[ok], y[ok]]))
        colour.append(np.full(int(ok.sum()), ["blue", "deep", "white"].index(["white", "blue", "blue", "deep"][i % 4])))
    # a few plants that grow wild on the slopes
    wild = np.column_stack([rng.uniform(-W / 2, W / 2, 90), away - rng.uniform(0.2, 6.5, 90)])
    pts.append(wild)
    colour.append(rng.integers(0, 3, len(wild)))
    pts, colour = np.concatenate(pts), np.concatenate(colour)
    meshes, index = [], np.zeros(len(pts), int)
    for c, k in enumerate(("blue", "deep", "white")):
        mine = colour == c
        index[mine] = len(meshes) + rng.integers(0, len(kinds[k][0]), mine.sum())
        meshes += kinds[k][0]
    xyz = np.column_stack([pts, height(pts[:, 0], pts[:, 1]) - 0.012])
    scatter("plants", meshes, xyz, normals(height, pts[:, 0], pts[:, 1]), 1.25 * rng.uniform(0.85, 1.2, len(pts)), index)
    n = 52000
    x, y = rng.uniform(-W / 2 - 0.5, W / 2 + 0.5, n), away - rng.uniform(-0.25, 7.6, n)
    tufts = [tuft(f"tuft-{i}", grass) for i in range(6)]
    scatter("turf", tufts, np.column_stack([x, y, height(x, y) - 0.004]), normals(height, x, y),
            1.35 * rng.uniform(0.6, 1.25, n), rng.integers(0, 6, n))
    ground("soil", height, np.linspace(-W / 2 - 1, W / 2 + 1, 700), np.linspace(away - 9, away + 1.2, 160), soil_material())
    light(-84, 38, 5.2, 1.5)
    # the lens takes exactly the hill's width, and looks level, so the ridge line keeps its shape
    lens = 18 / (W / 2 / away)
    aspect = args.height / args.width
    # the lower edge of the picture is where the price is 0
    camera((0, 0, W * aspect / 2), (0, 10, W * aspect / 2), lens)


reset()
{"far": shot_far, "near": shot_near, "hill": shot_hill}[args.shot]()
render()
print("DONE", args.shot)

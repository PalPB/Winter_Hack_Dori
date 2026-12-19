import bpy
import bmesh
import math
import os
from mathutils import Vector

OUT_DIR = "/workspace/assets/models"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.68, metallic=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    vc = nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    mix = nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 0.35
    mix.inputs["A"].default_value = (*color, 1.0)
    links.new(vc.outputs["Color"], mix.inputs["B"])
    links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    return mat


def add_uv_and_ao(obj, top_tint=(1.0, 1.0, 1.0), bot_tint=(0.68, 0.63, 0.58)):
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    bm = bmesh.new()
    bm.from_mesh(mesh)
    uv_layer = bm.loops.layers.uv.verify()
    col_layer = bm.loops.layers.color.verify()

    zs = [v.co.z for v in bm.verts]
    zmin = min(zs) if zs else 0.0
    zmax = max(zs) if zs else 1.0
    zspan = max(zmax - zmin, 1e-4)

    for face in bm.faces:
        for loop in face.loops:
            co = loop.vert.co
            loop[uv_layer].uv = (co.x * 0.5 + co.z * 0.25 + 0.5, co.y * 0.5 + co.z * 0.5 + 0.5)
            t = max(0.0, min(1.0, (co.z - zmin) / zspan))
            r = bot_tint[0] * (1 - t) + top_tint[0] * t
            g = bot_tint[1] * (1 - t) + top_tint[1] * t
            b = bot_tint[2] * (1 - t) + top_tint[2] * t
            loop[col_layer] = (r, g, b, 1.0)

    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True


def add_mesh(name, bm, mat, location=(0, 0, 0), rotation=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    add_uv_and_ao(obj)
    obj.location = location
    obj.rotation_euler = rotation
    return obj


def export_glb(filename):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    # Ground entire scene so min_z = 0
    min_z = 1e9
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            for v in obj.data.vertices:
                wz = (obj.matrix_world @ v.co).z
                if wz < min_z:
                    min_z = wz
    if min_z < 1e8 and abs(min_z) > 1e-5:
        for obj in bpy.context.scene.objects:
            if obj.parent is None:
                obj.location.z -= min_z

    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_lights=False,
        export_image_format="WEBP",
        export_image_quality=85,
        export_vertex_color="ACTIVE",
    )
    print(f"Exported {path}")


def build_dhol():
    clear_scene()
    wood_mat = make_mat("DholWood", (0.48, 0.22, 0.09), roughness=0.52)
    head_mat = make_mat("DholHead", (0.92, 0.85, 0.70), roughness=0.72)
    rope_mat = make_mat("DholRope", (0.86, 0.20, 0.16), roughness=0.82)
    brass_mat = make_mat("DholBrass", (0.85, 0.65, 0.20), roughness=0.32, metallic=0.65)
    stand_mat = make_mat("DholStand", (0.30, 0.16, 0.08), roughness=0.75)

    # Wooden barrel shell (bulged cylinder along X axis)
    bm = bmesh.new()
    segs = 20
    rings = 9
    length = 0.88
    verts_grid = []
    for r in range(rings):
        t = r / (rings - 1)
        x = (t - 0.5) * length
        rad = 0.23 + 0.075 * math.sin(t * math.pi)
        ring_v = []
        for s in range(segs):
            ang = (s / segs) * math.pi * 2
            ring_v.append(bm.verts.new((x, math.cos(ang) * rad, math.sin(ang) * rad + 0.56)))
        verts_grid.append(ring_v)
    for r in range(rings - 1):
        for s in range(segs):
            ns = (s + 1) % segs
            bm.faces.new((verts_grid[r][s], verts_grid[r + 1][s], verts_grid[r + 1][ns], verts_grid[r][ns]))
    add_mesh("DholBarrel", bm, wood_mat)

    # Two parchment drumheads
    for side in (-1, 1):
        bm_h = bmesh.new()
        bmesh.ops.create_cone(
            bm_h, cap_ends=True, cap_tris=False, segments=20,
            radius1=0.235, radius2=0.235, depth=0.04,
        )
        add_mesh(f"DholHead_{side}", bm_h, head_mat, location=(side * 0.44, 0, 0.56), rotation=(0, math.pi / 2, 0))

        # Brass rim hoops
        bm_r = bmesh.new()
        bmesh.ops.create_cone(
            bm_r, cap_ends=True, cap_tris=False, segments=20,
            radius1=0.255, radius2=0.255, depth=0.055,
        )
        add_mesh(f"DholRim_{side}", bm_r, brass_mat, location=(side * 0.41, 0, 0.56), rotation=(0, math.pi / 2, 0))

    # Criss-cross crimson tension ropes around barrel
    for i in range(10):
        ang = (i / 10) * math.pi * 2
        ang2 = ((i + 0.5) / 10) * math.pi * 2
        y1, z1 = math.cos(ang) * 0.25, math.sin(ang) * 0.25 + 0.56
        y2, z2 = math.cos(ang2) * 0.31, math.sin(ang2) * 0.31 + 0.56
        bm_rp = bmesh.new()
        bmesh.ops.create_cone(bm_rp, cap_ends=True, segments=6, radius1=0.014, radius2=0.014, depth=0.82)
        add_mesh(
            f"DholRope_{i}", bm_rp, rope_mat,
            location=(0, (y1 + y2) * 0.5, (z1 + z2) * 0.5),
            rotation=(0, math.pi / 2, 0.14 if i % 2 == 0 else -0.14),
        )

    # Wooden X-cradle stand supporting the dhol
    for sx in (-0.28, 0.28):
        for tilt in (-0.42, 0.42):
            bm_leg = bmesh.new()
            bmesh.ops.create_cube(bm_leg, size=1.0)
            bmesh.ops.scale(bm_leg, vec=(0.06, 0.06, 0.58), verts=bm_leg.verts)
            add_mesh(f"StandLeg_{sx}_{tilt}", bm_leg, stand_mat, location=(sx, tilt * 0.25, 0.26), rotation=(tilt, 0, 0))
    bm_bar = bmesh.new()
    bmesh.ops.create_cube(bm_bar, size=1.0)
    bmesh.ops.scale(bm_bar, vec=(0.62, 0.06, 0.06), verts=bm_bar.verts)
    add_mesh("StandCrossbar", bm_bar, stand_mat, location=(0, 0, 0.22))

    # Two drumsticks resting on top
    for idx, rotz in enumerate((0.35, -0.35)):
        bm_st = bmesh.new()
        bmesh.ops.create_cone(bm_st, cap_ends=True, segments=8, radius1=0.014, radius2=0.022, depth=0.42)
        add_mesh(f"DholStick_{idx}", bm_st, brass_mat, location=(0.0, 0.05 * (idx - 0.5), 0.89), rotation=(0, math.pi / 2, rotz))

    export_glb("dhol.glb")


def build_charpai():
    clear_scene()
    wood_mat = make_mat("CharpaiWood", (0.45, 0.25, 0.12), roughness=0.72)
    rope_mat = make_mat("CharpaiRope", (0.86, 0.72, 0.46), roughness=0.88)
    accent_mat = make_mat("CharpaiAccent", (0.82, 0.22, 0.22), roughness=0.78)

    # 4 turned wooden legs
    for lx in (-0.95, 0.95):
        for ly in (-0.50, 0.50):
            bm_l = bmesh.new()
            bmesh.ops.create_cone(bm_l, cap_ends=True, segments=10, radius1=0.045, radius2=0.055, depth=0.52)
            add_mesh(f"Leg_{lx}_{ly}", bm_l, wood_mat, location=(lx, ly, 0.26))
            # Top finial knob
            bm_k = bmesh.new()
            bmesh.ops.create_uvsphere(bm_k, u_segments=10, v_segments=6, radius=0.06)
            add_mesh(f"Knob_{lx}_{ly}", bm_k, accent_mat, location=(lx, ly, 0.54))

    # Side frame rails
    for ly in (-0.50, 0.50):
        bm_r = bmesh.new()
        bmesh.ops.create_cone(bm_r, cap_ends=True, segments=10, radius1=0.042, radius2=0.042, depth=1.95)
        add_mesh(f"LongRail_{ly}", bm_r, wood_mat, location=(0, ly, 0.44), rotation=(0, math.pi / 2, 0))
    for lx in (-0.95, 0.95):
        bm_r = bmesh.new()
        bmesh.ops.create_cone(bm_r, cap_ends=True, segments=10, radius1=0.042, radius2=0.042, depth=1.04)
        add_mesh(f"ShortRail_{lx}", bm_r, wood_mat, location=(lx, 0, 0.44), rotation=(math.pi / 2, 0, 0))

    # Woven rope mat top (slightly sagging center for authentic look)
    bm_m = bmesh.new()
    bmesh.ops.create_grid(bm_m, x_segments=8, y_segments=5, size=1.0)
    for v in bm_m.verts:
        v.co.x *= 0.91
        v.co.y *= 0.46
        sag = (1.0 - (v.co.x / 0.91) ** 2) * (1.0 - (v.co.y / 0.46) ** 2)
        v.co.z = 0.455 - sag * 0.045
    bmesh.ops.solidify(bm_m, geom=bm_m.faces[:], thickness=0.035)
    add_mesh("WovenBed", bm_m, rope_mat)

    # Folded colourful phulkari bolster cushion on one end
    bm_c = bmesh.new()
    bmesh.ops.create_cone(bm_c, cap_ends=True, segments=12, radius1=0.11, radius2=0.11, depth=0.72)
    add_mesh("Bolster", bm_c, accent_mat, location=(-0.72, 0, 0.56), rotation=(math.pi / 2, 0, 0))

    export_glb("charpai.glb")


def build_package():
    clear_scene()
    cloth_mat = make_mat("BundleCloth", (0.85, 0.32, 0.18), roughness=0.78)
    ribbon_mat = make_mat("BundleRibbon", (0.96, 0.78, 0.22), roughness=0.45, emission=(0.96, 0.72, 0.18), emission_strength=0.18)
    book_mat = make_mat("BundleBook", (0.16, 0.45, 0.62), roughness=0.65)
    page_mat = make_mat("BundlePages", (0.96, 0.92, 0.82), roughness=0.85)

    # Warm clothes box / folded parcel
    bm_b = bmesh.new()
    bmesh.ops.create_cube(bm_b, size=1.0)
    bmesh.ops.scale(bm_b, vec=(0.62, 0.48, 0.34), verts=bm_b.verts)
    add_mesh("ParcelBody", bm_b, cloth_mat, location=(0, 0, 0.17))

    # Crossed golden twine ribbons
    bm_r1 = bmesh.new()
    bmesh.ops.create_cube(bm_r1, size=1.0)
    bmesh.ops.scale(bm_r1, vec=(0.64, 0.08, 0.36), verts=bm_r1.verts)
    add_mesh("RibbonX", bm_r1, ribbon_mat, location=(0, 0, 0.17))

    bm_r2 = bmesh.new()
    bmesh.ops.create_cube(bm_r2, size=1.0)
    bmesh.ops.scale(bm_r2, vec=(0.08, 0.50, 0.36), verts=bm_r2.verts)
    add_mesh("RibbonY", bm_r2, ribbon_mat, location=(0, 0, 0.17))

    # Stacked storybook tied on top
    bm_bk = bmesh.new()
    bmesh.ops.create_cube(bm_bk, size=1.0)
    bmesh.ops.scale(bm_bk, vec=(0.36, 0.28, 0.08), verts=bm_bk.verts)
    add_mesh("BookCover", bm_bk, book_mat, location=(0.04, 0.02, 0.38), rotation=(0, 0, 0.22))

    bm_pg = bmesh.new()
    bmesh.ops.create_cube(bm_pg, size=1.0)
    bmesh.ops.scale(bm_pg, vec=(0.33, 0.25, 0.065), verts=bm_pg.verts)
    add_mesh("BookPages", bm_pg, page_mat, location=(0.05, 0.02, 0.38), rotation=(0, 0, 0.22))

    export_glb("package.glb")


if __name__ == "__main__":
    build_dhol()
    build_charpai()
    build_package()
    print("Punjab Chapter 2 models built successfully.")

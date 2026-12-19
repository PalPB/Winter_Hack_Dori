import bpy
import bmesh
import math
import os
from mathutils import Vector, Euler

OUT_DIR = "/workspace/assets/models"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.65, metallic=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    # Wire vertex color attribute multiplied with base color for subtle AO / shading depth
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


def add_uv_and_ao(obj, top_tint=(1.0, 1.0, 1.0), bot_tint=(0.72, 0.68, 0.65)):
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
            # Simple box/cylindrical projection UVs
            loop[uv_layer].uv = (co.x * 0.5 + co.z * 0.25 + 0.5, co.y * 0.5 + co.z * 0.5 + 0.5)
            t = max(0.0, min(1.0, (co.z - zmin) / zspan))
            r = bot_tint[0] * (1 - t) + top_tint[0] * t
            g = bot_tint[1] * (1 - t) + top_tint[1] * t
            b = bot_tint[2] * (1 - t) + top_tint[2] * t
            loop[col_layer] = (r, g, b, 1.0)

    bm.to_mesh(mesh)
    bm.free()
    # Smooth shading
    for p in mesh.polygons:
        p.use_smooth = True


def create_mesh_obj(name, bm, mat, location=(0, 0, 0), rotation=(0, 0, 0), parent=None):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    add_uv_and_ao(obj)
    obj.location = location
    obj.rotation_euler = rotation
    if parent is not None:
        obj.parent = parent
    return obj


def make_tapered_cylinder(r_bot, r_top, height, segs=12, z_offset=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segs,
        radius1=r_bot,
        radius2=r_top,
        depth=height,
    )
    for v in bm.verts:
        v.co.z += height * 0.5 + z_offset
    return bm


def make_rounded_box(sx, sy, sz, bevel=0.03, z_offset=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z = v.co.z * sz + sz * 0.5 + z_offset
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES', clamp_overlap=True)
    return bm


def make_sphere(rx, ry, rz, segs=14, rings=10, z_offset=0.0):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
    for v in bm.verts:
        v.co.x *= rx
        v.co.y *= ry
        v.co.z = v.co.z * rz + z_offset
    return bm


def make_empty(name, location=(0, 0, 0), parent=None):
    emp = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(emp)
    emp.location = location
    if parent is not None:
        emp.parent = parent
    return emp


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        export_lights=False,
        export_cameras=False,
        export_yup=True,
        export_apply=False,
        export_attributes=True,
        export_image_format='WEBP',
        export_image_quality=85,
    )
    print(f"Exported {path}")


def build_humanoid(filename, kurta_col, vest_col, pants_col, scarf_col, hair_col, skin_col, scale=1.0, is_elder=False):
    clear_scene()
    root = make_empty("Root", (0, 0, 0))

    mat_skin = make_mat("Skin", skin_col, roughness=0.58)
    mat_kurta = make_mat("Kurta", kurta_col, roughness=0.75)
    mat_vest = make_mat("Vest", vest_col, roughness=0.72)
    mat_pants = make_mat("Pants", pants_col, roughness=0.78)
    mat_scarf = make_mat("Scarf", scarf_col, roughness=0.70)
    mat_hair = make_mat("Hair", hair_col, roughness=0.65)
    mat_shoe = make_mat("Shoe", (0.24, 0.14, 0.08), roughness=0.55)
    mat_eye = make_mat("Eye", (0.07, 0.06, 0.06), roughness=0.2)

    # Legs (pivoted at hip z=0.74)
    for side, sx in [("LegL", -0.11), ("LegR", 0.11)]:
        hip = make_empty(side, (sx * scale, 0, 0.74 * scale), parent=root)
        # Upper + lower trouser leg hanging downward from 0 to -0.66
        bm_leg = make_tapered_cylinder(0.062 * scale, 0.082 * scale, 0.64 * scale, segs=10, z_offset=-0.64 * scale)
        create_mesh_obj(f"{side}_Mesh", bm_leg, mat_pants, parent=hip)
        # Shoe at bottom (-0.74 to -0.64)
        bm_shoe = make_rounded_box(0.11 * scale, 0.21 * scale, 0.10 * scale, bevel=0.02 * scale, z_offset=-0.74 * scale)
        for v in bm_shoe.verts:
            v.co.y += 0.03 * scale
        create_mesh_obj(f"{side}_Shoe", bm_shoe, mat_shoe, parent=hip)

    # Torso / Kurta (z=0.66 to 1.28)
    torso = make_empty("Torso", (0, 0, 0.72 * scale), parent=root)
    # Kurta hem flaring gently downward over hips
    bm_hem = make_tapered_cylinder(0.21 * scale, 0.17 * scale, 0.28 * scale, segs=14, z_offset=-0.08 * scale)
    create_mesh_obj("KurtaHem", bm_hem, mat_kurta, parent=torso)
    # Chest / Nehru jacket vest
    bm_chest = make_tapered_cylinder(0.175 * scale, 0.195 * scale, 0.42 * scale, segs=14, z_offset=0.16 * scale)
    create_mesh_obj("ChestVest", bm_chest, mat_vest, parent=torso)
    # Collar / Scarf draped across shoulder
    bm_scarf = make_tapered_cylinder(0.16 * scale, 0.14 * scale, 0.12 * scale, segs=14, z_offset=0.52 * scale)
    create_mesh_obj("ScarfCollar", bm_scarf, mat_scarf, parent=torso)
    # Trailing scarf tail on back/shoulder
    bm_tail = make_rounded_box(0.10 * scale, 0.06 * scale, 0.34 * scale, bevel=0.015 * scale, z_offset=0.22 * scale)
    create_mesh_obj("ScarfTail", bm_tail, mat_scarf, location=(0.13 * scale, -0.14 * scale, 0), rotation=(0.18, 0.08, 0), parent=torso)

    # Arms (pivoted at shoulder z=1.24)
    for side, sx in [("ArmL", -0.23), ("ArmR", 0.23)]:
        sh = make_empty(side, (sx * scale, 0, 1.24 * scale), parent=root)
        bm_sleeve = make_tapered_cylinder(0.052 * scale, 0.066 * scale, 0.44 * scale, segs=10, z_offset=-0.44 * scale)
        create_mesh_obj(f"{side}_Sleeve", bm_sleeve, mat_kurta, parent=sh)
        bm_hand = make_sphere(0.048 * scale, 0.048 * scale, 0.055 * scale, segs=10, rings=8, z_offset=-0.48 * scale)
        create_mesh_obj(f"{side}_Hand", bm_hand, mat_skin, parent=sh)

    # Head (pivoted at neck z=1.32)
    head = make_empty("Head", (0, 0, 1.32 * scale), parent=root)
    bm_neck = make_tapered_cylinder(0.055 * scale, 0.050 * scale, 0.09 * scale, segs=10, z_offset=0.0)
    create_mesh_obj("Neck", bm_neck, mat_skin, parent=head)
    bm_skull = make_sphere(0.135 * scale, 0.145 * scale, 0.155 * scale, segs=16, rings=12, z_offset=0.20 * scale)
    create_mesh_obj("Skull", bm_skull, mat_skin, parent=head)
    # Hair cap
    bm_hair = make_sphere(0.145 * scale, 0.155 * scale, 0.140 * scale, segs=14, rings=10, z_offset=0.25 * scale)
    for v in bm_hair.verts:
        if v.co.y > 0.06 * scale and v.co.z < 0.27 * scale:
            v.co.y *= 0.65
    create_mesh_obj("Hair", bm_hair, mat_hair, location=(0, -0.02 * scale, 0), parent=head)
    if is_elder:
        # Bun at back of head
        bm_bun = make_sphere(0.075 * scale, 0.075 * scale, 0.075 * scale, segs=10, rings=8, z_offset=0.22 * scale)
        create_mesh_obj("HairBun", bm_bun, mat_hair, location=(0, -0.15 * scale, 0), parent=head)
    # Eyes (facing +Y in Blender -> -Z or +Z in Three; let's face +Y so we know forward clearly)
    for ex in [-0.048 * scale, 0.048 * scale]:
        bm_eye = make_sphere(0.018 * scale, 0.015 * scale, 0.020 * scale, segs=8, rings=6, z_offset=0.21 * scale)
        create_mesh_obj("Eye", bm_eye, mat_eye, location=(ex, 0.132 * scale, 0), parent=head)

    export_glb(filename)


def build_chabutra():
    """Iconic Old Ahmedabad ornate octagonal bird-feeding tower (Chabutra)."""
    clear_scene()
    root = make_empty("ChabutraRoot", (0, 0, 0))

    mat_stone = make_mat("Sandstone", (0.82, 0.68, 0.50), roughness=0.78)
    mat_carved = make_mat("CarvedStone", (0.68, 0.50, 0.34), roughness=0.72)
    mat_roof = make_mat("ChabutraRoof", (0.76, 0.32, 0.20), roughness=0.62)
    mat_gold = make_mat("FinialBrass", (0.88, 0.68, 0.22), roughness=0.32, metallic=0.75)

    # Stepped octagonal plinth (z = 0 to 0.7)
    create_mesh_obj("Plinth1", make_tapered_cylinder(1.15, 1.10, 0.35, segs=8, z_offset=0.0), mat_stone, parent=root)
    create_mesh_obj("Plinth2", make_tapered_cylinder(0.92, 0.85, 0.35, segs=8, z_offset=0.35), mat_carved, parent=root)

    # Main carved central pillar (z = 0.7 to 3.1)
    create_mesh_obj("PillarShaft", make_tapered_cylinder(0.38, 0.32, 2.20, segs=8, z_offset=0.70), mat_stone, parent=root)
    create_mesh_obj("PillarRing", make_tapered_cylinder(0.46, 0.44, 0.22, segs=8, z_offset=1.65), mat_carved, parent=root)
    create_mesh_obj("CapitalFlare", make_tapered_cylinder(0.34, 0.95, 0.55, segs=8, z_offset=2.85), mat_carved, parent=root)

    # Bird-feeding platform deck (z = 3.4 to 3.65)
    create_mesh_obj("FeederDeck", make_tapered_cylinder(1.18, 1.22, 0.25, segs=8, z_offset=3.40), mat_stone, parent=root)

    # 8 small ornate columns around the feeder pavilion
    for i in range(8):
        ang = i * (math.pi / 4.0)
        cx = math.cos(ang) * 0.92
        cy = math.sin(ang) * 0.92
        create_mesh_obj(f"PavCol_{i}", make_tapered_cylinder(0.07, 0.06, 0.95, segs=6, z_offset=3.65), mat_carved, location=(cx, cy, 0), parent=root)

    # Cornice & Chhatri dome roof (z = 4.6 to 5.8)
    create_mesh_obj("Cornice", make_tapered_cylinder(1.32, 1.18, 0.22, segs=8, z_offset=4.58), mat_roof, parent=root)
    create_mesh_obj("DomeBase", make_tapered_cylinder(1.05, 0.72, 0.52, segs=8, z_offset=4.80), mat_roof, parent=root)
    create_mesh_obj("DomeTop", make_tapered_cylinder(0.72, 0.14, 0.48, segs=8, z_offset=5.32), mat_roof, parent=root)
    create_mesh_obj("Finial", make_tapered_cylinder(0.10, 0.02, 0.45, segs=8, z_offset=5.78), mat_gold, parent=root)

    export_glb("chabutra.glb")


def build_kite():
    """Traditional Indian diamond Patang kite with bamboo spars and paper tail."""
    clear_scene()
    root = make_empty("KiteRoot", (0, 0, 0))

    mat_sail1 = make_mat("KiteSaffron", (0.96, 0.46, 0.12), roughness=0.55)
    mat_sail2 = make_mat("KiteTeal", (0.12, 0.66, 0.62), roughness=0.55)
    mat_sail3 = make_mat("KiteGold", (0.98, 0.78, 0.16), roughness=0.50)
    mat_bamboo = make_mat("Bamboo", (0.58, 0.42, 0.20), roughness=0.70)

    # Main diamond body (4 triangular panels for two-tone vibrancy, resting min_z = 0)
    # Diamond center at z = 0.72, top = 1.22, bottom = 0.22, width = 0.88
    def make_tri(p0, p1, p2, mat, name):
        bm = bmesh.new()
        v0 = bm.verts.new(p0)
        v1 = bm.verts.new(p1)
        v2 = bm.verts.new(p2)
        v3 = bm.verts.new((p0[0], p0[1] - 0.02, p0[2]))
        v4 = bm.verts.new((p1[0], p1[1] - 0.02, p1[2]))
        v5 = bm.verts.new((p2[0], p2[1] - 0.02, p2[2]))
        bm.faces.new((v0, v1, v2))
        bm.faces.new((v5, v4, v3))
        bm.faces.new((v0, v3, v4, v1))
        bm.faces.new((v1, v4, v5, v2))
        bm.faces.new((v2, v5, v3, v0))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return create_mesh_obj(name, bm, mat, parent=root)

    top = (0.0, 0.0, 1.24)
    bot = (0.0, 0.0, 0.28)
    left = (-0.46, 0.03, 0.76)
    right = (0.46, 0.03, 0.76)
    mid = (0.0, -0.02, 0.76)

    make_tri(top, left, mid, mat_sail1, "PanelTL")
    make_tri(top, mid, right, mat_sail2, "PanelTR")
    make_tri(bot, mid, left, mat_sail2, "PanelBL")
    make_tri(bot, right, mid, mat_sail1, "PanelBR")

    # Tail fan at bottom (z = 0.0 to 0.28)
    make_tri(bot, (-0.16, 0.0, 0.0), (0.16, 0.0, 0.0), mat_sail3, "TailFan")

    # Bamboo vertical spine & horizontal bow spar
    create_mesh_obj("Spine", make_tapered_cylinder(0.015, 0.015, 0.96, segs=6, z_offset=0.28), mat_bamboo, location=(0, -0.02, 0), parent=root)
    create_mesh_obj("BowSpar", make_tapered_cylinder(0.014, 0.014, 0.92, segs=6, z_offset=-0.46), mat_bamboo, location=(0, -0.01, 0.76), rotation=(0, math.pi / 2, 0), parent=root)

    export_glb("kite.glb")


def build_bird():
    """Stylized Indian bird with articulated wings for flapping/flight."""
    clear_scene()
    root = make_empty("BirdRoot", (0, 0, 0))

    mat_body = make_mat("BirdBody", (0.94, 0.86, 0.62), roughness=0.45)
    mat_wing = make_mat("BirdWing", (0.98, 0.72, 0.24), roughness=0.42)
    mat_beak = make_mat("BirdBeak", (0.92, 0.44, 0.14), roughness=0.40)
    mat_eye = make_mat("BirdEye", (0.06, 0.06, 0.06), roughness=0.2)

    # Body (centered above z=0.14 so min_z = 0)
    create_mesh_obj("Body", make_sphere(0.14, 0.24, 0.14, segs=12, rings=10, z_offset=0.14), mat_body, parent=root)
    # Head
    create_mesh_obj("Head", make_sphere(0.10, 0.10, 0.10, segs=10, rings=8, z_offset=0.24), mat_body, location=(0, 0.20, 0), parent=root)
    # Beak
    create_mesh_obj("Beak", make_tapered_cylinder(0.035, 0.005, 0.10, segs=6, z_offset=0.0), mat_beak, location=(0, 0.28, 0.23), rotation=(-math.pi / 2, 0, 0), parent=root)
    # Tail
    create_mesh_obj("Tail", make_rounded_box(0.16, 0.20, 0.03, bevel=0.01, z_offset=0.0), mat_wing, location=(0, -0.26, 0.16), rotation=(0.18, 0, 0), parent=root)
    # Eyes
    for ex in [-0.075, 0.075]:
        create_mesh_obj("Eye", make_sphere(0.018, 0.018, 0.018, segs=6, rings=6, z_offset=0.26), mat_eye, location=(ex, 0.24, 0), parent=root)

    # Articulated Wings
    for side, sx in [("WingL", -0.12), ("WingR", 0.12)]:
        wp = make_empty(side, (sx, 0.02, 0.18), parent=root)
        sign = -1.0 if side == "WingL" else 1.0
        bm_w = make_rounded_box(0.36, 0.18, 0.03, bevel=0.01, z_offset=0.0)
        for v in bm_w.verts:
            v.co.x += sign * 0.18
        create_mesh_obj(f"{side}_Mesh", bm_w, mat_wing, parent=wp)

    export_glb("bird.glb")


if __name__ == "__main__":
    # Protagonist: Young Indian teenager in warm saffron kurta, indigo Nehru vest, crimson festive scarf
    build_humanoid(
        "player.glb",
        kurta_col=(0.94, 0.62, 0.20),
        vest_col=(0.16, 0.26, 0.44),
        pants_col=(0.88, 0.84, 0.74),
        scarf_col=(0.84, 0.22, 0.24),
        hair_col=(0.10, 0.08, 0.07),
        skin_col=(0.74, 0.52, 0.36),
        scale=1.0,
        is_elder=False,
    )
    # Ba / Villager base model (warm maroon/ochre saree/shawl silhouette, reusable & tintable)
    build_humanoid(
        "villager.glb",
        kurta_col=(0.78, 0.26, 0.24),
        vest_col=(0.86, 0.58, 0.18),
        pants_col=(0.72, 0.22, 0.22),
        scarf_col=(0.95, 0.82, 0.44),
        hair_col=(0.72, 0.72, 0.74),
        skin_col=(0.72, 0.50, 0.34),
        scale=0.96,
        is_elder=True,
    )
    build_chabutra()
    build_kite()
    build_bird()
    print("All GLB models built successfully.")

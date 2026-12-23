"""地下城場地的模型套件(柱子、斷柱、牆段)。用 Blender 的 bpy 寫,輸出一個 GLB。

  python3.13 -m pip install bpy
  python3.13 -I tools/blender/dungeon-kit.py <輸出資料夾>

每個物件都是「單位大小」:遊戲裡用 InstancedMesh 縮放、上地區的顏色。
顏色只放一層頂點色:環境光遮蔽(角落、縫裡暗)× 每塊石頭一點深淺,真正的顏色在遊戲裡乘上去。
三角形數:柱子 ~400、斷柱 ~300、牆段 ~260,夠平板一間房放幾十個。"""
import bpy, bmesh, math, random, sys, os
from mathutils import Vector

out = sys.argv[-1] if len(sys.argv) > 1 and not sys.argv[-1].endswith('.py') else '.'
os.makedirs(out, exist_ok=True)
random.seed(20261223)
bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene

def link(ob):
    scn.collection.objects.link(ob); return ob

def mesh_from(bm, name):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return link(bpy.data.objects.new(name, me))

def stone_box(bm, cx, cy, cz, sx, sy, sz, bevel=0.04, jitter=0.0, tilt=0.0):
    """一塊有倒角的石頭(bmesh 直接做,不靠修改器,三角形數好控制)"""
    r = bmesh.ops.create_cube(bm, size=1.0)
    vs = r['verts']
    for v in vs:
        v.co.x = v.co.x * sx + cx + random.uniform(-jitter, jitter)
        v.co.y = v.co.y * sy + cy + random.uniform(-jitter, jitter)
        v.co.z = v.co.z * sz + cz
    if tilt:
        bmesh.ops.rotate(bm, verts=vs, cent=(cx, cy, cz), matrix=__import__('mathutils').Matrix.Rotation(tilt, 3, 'Z'))
    edges = list({e for v in vs for e in v.link_edges})
    bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=1, affect='EDGES', profile=0.5)
    return vs

def cyl(bm, r1, r2, z0, z1, n=8, rot=0.0, bevel=0.03):
    r = bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r1, radius2=r2, depth=z1 - z0)
    for v in r['verts']:
        v.co.z += (z0 + z1) / 2
    bmesh.ops.rotate(bm, verts=r['verts'], cent=(0, 0, 0), matrix=__import__('mathutils').Matrix.Rotation(rot, 3, 'Z'))
    if bevel:
        rim = [e for e in {e for v in r['verts'] for e in v.link_edges} if len(e.link_faces) == 2 and abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-4]
        bmesh.ops.bevel(bm, geom=rim, offset=bevel, segments=1, affect='EDGES', profile=0.5)
    return r['verts']

# ---------- 柱子:直徑 1、高 3.4(底座 0.5、三節柱身 2.5、柱頭 0.4) ----------
def pillar(name, broken):
    bm = bmesh.new()
    cyl(bm, 0.66, 0.68, 0.0, 0.3, 8, math.pi / 8, 0.04)          # 底座下層
    cyl(bm, 0.58, 0.6, 0.3, 0.5, 8, math.pi / 8, 0.03)            # 底座上層
    top = 1.35 if broken else 3.0
    z = 0.5; k = 0
    while z < top - 0.05:
        h = min(0.85 if not broken else 0.45, top - z)
        rr = 0.48 - k * 0.01
        cyl(bm, rr, rr - 0.01, z + 0.02, z + h - 0.02, 8, random.uniform(-0.12, 0.12), 0.035)   # 一節一節,每節歪一點
        z += h; k += 1
    if broken:
        # 斷口:頂上幾塊碎石
        for i in range(3):
            a = random.uniform(0, 6.28)
            stone_box(bm, math.cos(a) * 0.18, math.sin(a) * 0.18, top + 0.08, 0.26, 0.22, 0.18, 0.03, 0.02, a)
    else:
        cyl(bm, 0.5, 0.56, 3.0, 3.16, 8, math.pi / 8, 0.03)        # 柱頭
        cyl(bm, 0.62, 0.62, 3.16, 3.34, 8, math.pi / 8, 0.05)      # 頂板
        cyl(bm, 0.42, 0.3, 3.34, 3.46, 8, math.pi / 8, 0.03)       # 頂上再收一圈(從上面看不會是一大片平的)
    bm.normal_update()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -0.9], context='FACES')   # 底面看不到
    ob = mesh_from(bm, name)
    return ob

# ---------- 牆段(正面 = Blender -y = 遊戲裡 +z,朝房間裡):長 2(x)、厚 0.6(y)、高 1.25(z),兩排錯縫的石磚 + 壓頂 ----------
def wall(name):
    bm = bmesh.new()
    rows = [(0.0, 0.42), (0.42, 0.82)]
    for ri, (z0, z1) in enumerate(rows):
        x = -1.0 + (0.0 if ri == 0 else -random.uniform(0.3, 0.6))
        while x < 1.0 - 1e-3:
            L = random.uniform(0.55, 0.95)
            a, b = max(x, -1.0), min(x + L, 1.0)
            if b - a > 0.08:
                stone_box(bm, (a + b) / 2, random.uniform(-0.02, 0.02), (z0 + z1) / 2, b - a - 0.035, 0.6 - random.uniform(0, 0.04), z1 - z0 - 0.035, 0.035, 0.008)
            x += L
    stone_box(bm, 0, 0, 0.97, 2.0, 0.72, 0.16, 0.04)               # 壓頂石
    bm.normal_update()
    # 看不到的面不要:底面、牆的背面(+y,遊戲裡朝房間外)。三角形少三成多
    dead = [f for f in bm.faces if f.normal.z < -0.9 or f.normal.y > 0.9]
    bmesh.ops.delete(bm, geom=dead, context='FACES')
    ob = mesh_from(bm, name)
    return ob

objs = [pillar('pillar', False), pillar('pillarBroken', True), wall('wall')]
for i, ob in enumerate(objs):
    ob.location.x = i * 4

# ---------- 環境光遮蔽烘進頂點色 ----------
scn.render.engine = 'CYCLES'
scn.cycles.device = 'CPU'
scn.cycles.samples = 64
world = bpy.data.worlds.new('w'); world.color = (1, 1, 1); scn.world = world
# 地面:讓底部也暗一點(像放在地上)
bpy.ops.mesh.primitive_plane_add(size=40, location=(4, 0, 0))
ground = bpy.context.active_object
for ob in objs:
    me = ob.data
    for p in me.polygons: p.use_smooth = False
    attr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    me.color_attributes.active_color = attr
    mat = bpy.data.materials.new(ob.name + 'M'); mat.use_nodes = True
    me.materials.append(mat)
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    # 每一塊(相連的面)多一點深淺
    bm = bmesh.new(); bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    seen, shade = set(), {}
    for v in bm.verts:
        if v.index in seen: continue
        k = random.uniform(0.86, 1.08); stack = [v]
        while stack:
            u = stack.pop()
            if u.index in seen: continue
            seen.add(u.index); shade[u.index] = k
            stack.extend(e.other_vert(u) for e in u.link_edges)
    bm.free()
    for i, c in enumerate(attr.data):
        ao = c.color[0]
        ao = 0.25 + 0.75 * ao                                       # 最暗也留 25%
        s = shade.get(i, 1.0)
        c.color = (ao * s, ao * s, ao * s, 1.0)
    ob.location.x = 0
    print(ob.name, len(me.polygons), 'faces', sum(len(p.vertices) - 2 for p in me.polygons), 'tris')
bpy.data.objects.remove(ground)
# 貼圖座標:讓遊戲裡能貼同一張石紋(grit)
for ob in objs:
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.02, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
# glTF 是 y 朝上:Blender 的 z 朝上會在匯出時自動轉
bpy.ops.export_scene.gltf(filepath=os.path.join(out, 'dungeon-kit.glb'), export_format='GLB', export_apply=True,
                          export_vertex_color='ACTIVE', export_normals=True, export_texcoords=True, export_materials='NONE', use_selection=False)
print('ok', os.path.getsize(os.path.join(out, 'dungeon-kit.glb')))

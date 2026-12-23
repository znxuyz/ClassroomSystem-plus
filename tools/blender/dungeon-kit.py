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

def stone_box(bm, cx, cy, cz, sx, sy, sz, bevel=0.04, jitter=0.0, tilt=0.0, rx=0.0, ry=0.0, off=None):
    """一塊有倒角的石頭(bmesh 直接做,不靠修改器,三角形數好控制)"""
    r = bmesh.ops.create_cube(bm, size=1.0)
    vs = r['verts']
    for v in vs:
        v.co.x = v.co.x * sx + cx + random.uniform(-jitter, jitter)
        v.co.y = v.co.y * sy + cy + random.uniform(-jitter, jitter)
        v.co.z = v.co.z * sz + cz
    if tilt:
        bmesh.ops.rotate(bm, verts=vs, cent=(cx, cy, cz), matrix=__import__('mathutils').Matrix.Rotation(tilt, 3, 'Z'))
    if rx:
        bmesh.ops.rotate(bm, verts=vs, cent=(cx, cy, cz), matrix=__import__('mathutils').Matrix.Rotation(rx, 3, 'X'))
    if ry:
        bmesh.ops.rotate(bm, verts=vs, cent=(cx, cy, cz), matrix=__import__('mathutils').Matrix.Rotation(ry, 3, 'Y'))
    if off:
        bmesh.ops.translate(bm, verts=vs, vec=off)   # 轉完、搬完才倒角(倒角後原本的點會被換掉)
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

# ---------- 營火:石圈(上地區的石色)、木柴(木頭色) ----------
def camp_stones(name):
    bm = bmesh.new()
    for i in range(11):
        a = i / 11 * math.tau + random.uniform(-0.1, 0.1)
        r = random.uniform(0.82, 0.92)
        stone_box(bm, math.cos(a) * r, math.sin(a) * r, 0.13, random.uniform(0.28, 0.4), random.uniform(0.24, 0.32), random.uniform(0.2, 0.3), 0.06, 0.03, a)
    cyl(bm, 0.66, 0.7, 0.0, 0.05, 12, 0, 0)                       # 灰燼底
    ob = mesh_from(bm, name); return ob

def camp_logs(name):
    bm = bmesh.new()
    for i in range(5):
        a = i / 5 * math.pi + 0.3
        vs = cyl(bm, 0.1, 0.12, -0.65, 0.65, 7, 0, 0)
        M = __import__('mathutils').Matrix
        bmesh.ops.rotate(bm, verts=vs, cent=(0, 0, 0), matrix=M.Rotation(math.pi / 2 - 0.25, 3, 'X'))
        bmesh.ops.rotate(bm, verts=vs, cent=(0, 0, 0), matrix=M.Rotation(a, 3, 'Z'))
        bmesh.ops.translate(bm, verts=vs, vec=(0, 0, 0.22 + (i % 2) * 0.1))
    ob = mesh_from(bm, name); ob['base'] = (0.16, 0.08, 0.035); return ob   # 頂點色是線性的:畫面上看到約 (0.44, 0.31, 0.2)

# ---------- 商店攤位:木頭部分、布(布篷與桌巾) ----------
def stall_wood(name):
    bm = bmesh.new()
    for k in range(5):                                             # 桌面一片片木板
        stone_box(bm, -1.2 + k * 0.6, 0, 0.88, 0.58, 1.2, 0.1, 0.02, 0.005)
    for x in (-1.3, 1.3):
        for y in (-0.45, 0.45): stone_box(bm, x, y, 0.42, 0.12, 0.12, 0.84, 0.015)
    for x in (-1.45, 1.45): stone_box(bm, x, 0.65, 1.3, 0.13, 0.13, 2.6, 0.02)       # 撐布篷的柱子(後面)
    stone_box(bm, 0, 0.65, 2.55, 3.1, 0.1, 0.1, 0.02)                                 # 橫樑
    stone_box(bm, -1.0, 1.1, 0.3, 0.6, 0.6, 0.6, 0.03, 0, 0.3)                       # 箱子
    stone_box(bm, -0.4, 1.25, 0.23, 0.45, 0.45, 0.45, 0.03, 0, -0.2)
    stone_box(bm, -1.0, 1.1, 0.75, 0.4, 0.4, 0.3, 0.03, 0, 0.5)
    v = cyl(bm, 0.28, 0.32, 0.0, 0.7, 10, 0, 0)                                      # 木桶
    bmesh.ops.translate(bm, verts=v, vec=(1.0, 1.15, 0))
    for z in (0.15, 0.55):
        v = cyl(bm, 0.335, 0.335, z, z + 0.05, 10, 0, 0)                            # 桶箍
        bmesh.ops.translate(bm, verts=v, vec=(1.0, 1.15, 0))
    ob = mesh_from(bm, name); ob['base'] = (0.2, 0.1, 0.045); return ob

def stall_cloth(name):
    bm = bmesh.new()
    M = __import__('mathutils').Matrix
    stone_box(bm, 0, 0.1, 2.45, 3.4, 1.7, 0.05, 0.01, 0, 0, -0.28)                  # 布篷
    for i in range(7):                                             # 前緣垂下來的一片片
        vs = stone_box(bm, -1.5 + i * 0.5, -0.72, 2.18, 0.46, 0.04, 0.26, 0.01)
    stone_box(bm, 0, -0.62, 0.66, 3.04, 0.04, 0.42, 0.01)                            # 桌巾
    ob = mesh_from(bm, name); return ob

# ---------- 事件石碑:三層台座 + 方尖碑 + 尖頂(上地區石色) ----------
def event_stone(name):
    bm = bmesh.new()
    cyl(bm, 1.3, 1.38, 0.0, 0.2, 8, math.pi / 8, 0.05)
    cyl(bm, 1.05, 1.1, 0.2, 0.38, 8, math.pi / 8, 0.04)
    cyl(bm, 0.62, 0.66, 0.38, 0.52, 8, math.pi / 8, 0.03)
    cyl(bm, 0.36, 0.5, 0.52, 3.2, 4, math.pi / 4, 0.04)
    cyl(bm, 0.38, 0.02, 3.2, 3.7, 4, math.pi / 4, 0.02)
    for i in range(6):                                             # 台座邊上的碎石
        a = random.uniform(0, math.tau)
        stone_box(bm, math.cos(a) * 1.5, math.sin(a) * 1.5, 0.08, 0.22, 0.18, 0.15, 0.03, 0.02, a)
    ob = mesh_from(bm, name); return ob

# ---------- 門框(門的半寬 D = 2.6,跟 js/arcade/03c-maze.js 的 DOOR 一樣):兩根石柱 + 弧形拱,一般 / 南邊矮拱兩種 ----------
# 座標:Blender x = 遊戲 x(橫過門口)、Blender -y = 遊戲 z、Blender z = 遊戲 y(往上)。門檻、符文、火盆、寶石還是遊戲裡畫
def door_frame(name, rise):
    bm = bmesh.new()
    D = 2.6; px = D + 0.35
    for s in (-1, 1):
        x = s * px
        stone_box(bm, x, 0, 0.175, 1.3, 1.3, 0.35, 0.05, 0.015)                     # 柱腳
        z = 0.35
        for h in (0.5, 0.6, 0.5, 0.5):                                               # 柱身一塊一塊疊,每塊歪一點
            stone_box(bm, x + random.uniform(-0.02, 0.02), random.uniform(-0.02, 0.02), z + h / 2, 0.9 - random.uniform(0, 0.05), 0.9 - random.uniform(0, 0.05), h - 0.03, 0.04, 0.01, random.uniform(-0.04, 0.04))
            z += h
        for zz in (0.85, 1.95): stone_box(bm, x, 0, zz, 1.02, 1.02, 0.1, 0.02)       # 兩道箍
        stone_box(bm, x, 0, 2.575, 1.2, 1.2, 0.25, 0.04)                              # 柱頭
    top = 2.7
    R = (px * px + rise * rise) / (2 * rise); cy = top + rise - R
    th0 = math.asin(px / R); N = 9; thick = 0.5
    for i in range(N):
        a = -th0 + (i + 0.5) * (2 * th0 / N); key = i == (N - 1) // 2
        L = (2 * th0 / N) * (R + thick / 2) * 0.93
        stone_box(bm, 0, 0, 0, L * (1.15 if key else 1), (1.0 if key else 0.85), thick * (1.3 if key else 1), 0.05, 0.012,
                  ry=a, off=(math.sin(a) * (R + thick / 2), 0, cy + math.cos(a) * (R + thick / 2)))
    bm.normal_update()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -0.9 and min(v.co.z for v in f.verts) < 0.05], context='FACES')
    return mesh_from(bm, name)

# ---------- 傳送門:三層石台、石環(12 塊拱石拼成)和兩隻支腳。符文圈、符文石、漩渦、光還是遊戲裡畫 ----------
def portal_base(name):
    bm = bmesh.new()
    for i, r in enumerate((3.1, 2.6)):                              # 外面兩層:12 塊弧形石板拼一圈
        n = 12
        for k in range(n):
            am = (k + 0.5) / n * math.tau; w = 2 * r * math.sin(math.pi / n)
            stone_box(bm, math.cos(am) * (r - 0.3), math.sin(am) * (r - 0.3), 0.07 + i * 0.14, 0.6, w * 0.97, 0.135, 0.03, 0.006, am)
    cyl(bm, 2.32, 2.32, 0.0, 0.28, 12, math.pi / 12, 0)                # 中間填滿
    cyl(bm, 2.1, 2.14, 0.28, 0.42, 16, 0, 0.04)                       # 最上層
    bm.normal_update()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -0.9], context='FACES')
    return mesh_from(bm, name)

def portal_ring(name):
    bm = bmesh.new()
    cy, R = 2.3, 1.75; n = 12
    M = __import__('mathutils').Matrix
    for k in range(n):
        a = (k + 0.5) / n * math.tau
        L = 2 * R * math.sin(math.pi / n) * 0.96
        stone_box(bm, 0, 0, 0, L, 0.62, 0.58, 0.06, 0.01, ry=-a + math.pi / 2, off=(math.cos(a) * R, 0, cy + math.sin(a) * R))
    for s in (-1, 1):                                               # 支腳
        stone_box(bm, 0, 0, 0, 0.55, 0.8, 1.2, 0.05, 0.01, ry=-s * 0.5, off=(s * 1.15, 0, 0.75))
    return mesh_from(bm, name)

# ---------- 牆頂的火盆(鐵):碗、外翻的口、三隻爪、底下一截座。原點在碗的中心,遊戲裡放在 y 1.5 ----------
def brazier(name):
    bm = bmesh.new()
    cyl(bm, 0.07, 0.2, -0.15, 0.08, 8, 0, 0.015)                    # 碗
    cyl(bm, 0.22, 0.24, 0.08, 0.12, 8, 0, 0.012)                    # 外翻的口
    cyl(bm, 0.08, 0.1, -0.3, -0.15, 6, 0, 0.01)                     # 底座
    for k in range(3):                                              # 三隻爪扣住碗
        a = k / 3 * math.tau + 0.3
        stone_box(bm, 0, 0, 0, 0.05, 0.05, 0.28, 0.01, 0, 0, 0, ry=0.35, off=(math.cos(a) * 0.2, math.sin(a) * 0.2, 0.02))
    for k in range(5):                                              # 碗裡的炭塊
        a = random.uniform(0, math.tau)
        stone_box(bm, math.cos(a) * 0.08, math.sin(a) * 0.08, 0.08, 0.09, 0.08, 0.06, 0.012, 0.01, a)
    ob = mesh_from(bm, name); ob['base'] = (0.05, 0.042, 0.04); return ob

objs = [pillar('pillar', False), pillar('pillarBroken', True), wall('wall'), camp_stones('campStones'), camp_logs('campLogs'),
        stall_wood('stallWood'), stall_cloth('stallCloth'), event_stone('eventStone'),
        door_frame('doorFrame', 1.1), door_frame('doorFrameLow', 0.8), portal_base('portalBase'), portal_ring('portalRing'), brazier('brazier')]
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
        b = ob.get('base', (1.0, 1.0, 1.0))
        c.color = (ao * s * b[0], ao * s * b[1], ao * s * b[2], 1.0)
    ob.location.x = 0
    print(ob.name, len(me.polygons), 'faces', sum(len(p.vertices) - 2 for p in me.polygons), 'tris')
bpy.data.objects.remove(ground)
# 貼圖座標:讓遊戲裡能貼同一張石紋(grit)
for ob in objs:
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.02, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
# glTF 是 y 朝上:Blender 的 z 朝上會在匯出時自動轉。不匯出法線:遊戲裡全部 flatShading,法線用不到,檔案小三成
bpy.ops.export_scene.gltf(filepath=os.path.join(out, 'dungeon-kit.glb'), export_format='GLB', export_apply=True,
                          export_vertex_color='ACTIVE', export_normals=False, export_texcoords=True, export_materials='NONE', use_selection=False)
print('ok', os.path.getsize(os.path.join(out, 'dungeon-kit.glb')))

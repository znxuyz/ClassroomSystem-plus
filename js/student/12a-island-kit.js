/* ============================================
   守護獸島 · 模型工具箱(IslandKit)
   ────────────────────────────────────────────
   2026-12-26 美術重製(docs/遊戲設計/守護獸島-美術重製計畫.md)。
   島上所有東西都是程式產生的幾何,不用任何圖檔(付費美術不能進這個 repo)。

   · 顏色:島的 renderer 輸出 sRGB + ACES,所以這裡的顏色一律先 lin() 轉成線性再放進頂點色。
     全站共用的 THREE.ColorManagement 不能動(房間、地下城靠 legacy 模式)。
   · Builder:一棟建築的零件全部合併成「一個實心 mesh + 一個發光 mesh」(各一次 draw call),
     零件可以倒角、帶頂點色漸層(底部暗一點 = 接觸陰影)。
   · 材質:實心用一個共用的 PBR 材質,shader 裡加世界座標雜訊當木紋石紋(不用貼圖)。
   · THREE 是晚載入的(PetRoom.loadThree),所以這裡只在函式裡用 THREE。
============================================ */
const IslandKit = (() => {
  const TAU = Math.PI * 2;
  const U = { time: { value: 0 }, wind: { value: 1 }, sunDir: { value: null } };   // 所有島上 shader 共用的時間與風
  const geoCache = new Map();
  let matCache = new Map();

  const lin = c => new THREE.Color(c).convertSRGBToLinear();
  const hash1 = n => { const s = Math.sin(n * 91.345 + 12.9898) * 43758.5453; return s - Math.floor(s); };

  /* ---------- 共用的 GLSL ---------- */
  const NOISE = `
    float isl_h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float isl_n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(isl_h3(i), isl_h3(i + vec3(1,0,0)), f.x), mix(isl_h3(i + vec3(0,1,0)), isl_h3(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(isl_h3(i + vec3(0,0,1)), isl_h3(i + vec3(1,0,1)), f.x), mix(isl_h3(i + vec3(0,1,1)), isl_h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

  /* 世界座標雜訊:木紋、石紋、草地的細碎變化(grain = 強度,0 = 關掉) */
  function addGrain(sh, grain, scale) {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vIslW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 islw = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
          islw = instanceMatrix * islw;
          #endif
          vIslW = (modelMatrix * islw).xyz; }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vIslW;\n' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float g1 = isl_n3(vIslW * ${scale.toFixed(2)}), g2 = isl_n3(vIslW * ${(scale * 4.3).toFixed(2)});
          diffuseColor.rgb *= 1.0 + ${grain.toFixed(3)} * ((g1 - 0.5) * 1.3 + (g2 - 0.5) * 0.7); }`);
  }

  /* 風:植被頂點依高度擺動(InstancedMesh 用每一棵的位置錯開相位) */
  function addWind(sh, amp, stiff) {
    sh.uniforms.islTime = U.time; sh.uniforms.islWind = U.wind;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float islTime; uniform float islWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 ip = vec3(0.0);
          #ifdef USE_INSTANCING
          ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
          #endif
          float hh = max(0.0, position.y - ${stiff.toFixed(2)});
          float ph = islTime * 1.7 + ip.x * 0.37 + ip.z * 0.29;
          float sw = (sin(ph) * 0.7 + sin(ph * 2.3 + 1.7) * 0.3) * ${amp.toFixed(3)} * islWind * hh * hh;
          transformed.x += sw; transformed.z += sw * 0.6;
          transformed.y += sin(islTime * 3.1 + position.x * 4.0 + ip.z) * ${(amp * 0.15).toFixed(4)} * hh; }`);
  }

  /* ---------- 材質(畫質低用 Lambert,中高用 PBR) ---------- */
  function material(kind, opt = {}) {
    const key = kind + JSON.stringify(opt);
    if (matCache.has(key)) return matCache.get(key);
    const pbr = opt.tier !== 'low';
    const base = { vertexColors: true };
    if (opt.side) base.side = opt.side;
    let m;
    if (kind === 'glow') m = new THREE.MeshBasicMaterial(Object.assign(base, { toneMapped: false, fog: true }));
    else if (kind === 'flat') m = new THREE.MeshBasicMaterial(Object.assign(base, { fog: true }));
    else if (pbr) m = new THREE.MeshStandardMaterial(Object.assign(base, { roughness: opt.rough != null ? opt.rough : 0.86, metalness: 0, flatShading: !!opt.flat, envMapIntensity: opt.env != null ? opt.env : 0.55 }));
    else m = new THREE.MeshLambertMaterial(Object.assign(base, { flatShading: !!opt.flat }));
    if (opt.po) { m.polygonOffset = true; m.polygonOffsetFactor = -opt.po; m.polygonOffsetUnits = -opt.po; }
    if (opt.emis && m.emissive) m.emissive.copy(lin(opt.emis));
    if (kind !== 'glow' && kind !== 'flat') {
      const grain = opt.grain != null ? opt.grain : 0.16, scale = opt.scale || 2.6, wind = opt.wind;
      m.onBeforeCompile = sh => { if (wind) addWind(sh, wind[0], wind[1]); if (grain) addGrain(sh, grain, scale); };
      m.customProgramCacheKey = () => key;
    }
    matCache.set(key, m);
    return m;
  }
  function resetMaterials() { matCache.forEach(m => m.dispose()); matCache = new Map(); }

  /* ---------- 幾何 ---------- */
  function G(key, make) { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); }
  /* 倒角方塊(邊緣一圈 45° 斜面,光線打上去會有亮邊,不像塑膠積木) */
  function bbox(w, h, d, b) {
    b = Math.min(b == null ? 0.04 : b, w / 2.2, h / 2.2, d / 2.2);
    if (b < 0.006) return G(`B${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
    return G(`bb${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${b.toFixed(3)}`, () => {
      const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b;
      s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.lineTo(-x, -y);
      const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1 });
      g.translate(0, 0, -(d - 2 * b) / 2); g.deleteAttribute('uv'); return g.toNonIndexed();
    });
  }
  /* 有倒角的圓柱(車床成形:底 → 斜邊 → 身 → 斜邊 → 頂) */
  function bcyl(rt, rb, h, seg = 12, b = 0.03) {
    return G(`bc${rt},${rb},${h},${seg},${b}`, () => {
      b = Math.min(b, rt / 2, rb / 2, h / 3);
      const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(rb - b, 0), new THREE.Vector2(rb, b), new THREE.Vector2(rt, h - b), new THREE.Vector2(rt - b, h), new THREE.Vector2(0, h)];
      const g = new THREE.LatheGeometry(pts, seg); g.translate(0, -h / 2, 0); g.deleteAttribute('uv'); return g;
    });
  }
  const cyl = (rt, rb, h, seg = 10, open) => G(`c${rt},${rb},${h},${seg},${open ? 1 : 0}`, () => { const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, !!open); g.deleteAttribute('uv'); return g; });
  const cone = (r, h, seg = 8) => G(`k${r},${h},${seg}`, () => { const g = new THREE.ConeGeometry(r, h, seg); g.deleteAttribute('uv'); return g; });
  const sph = (r, a = 12, b = 8) => G(`s${r},${a},${b}`, () => { const g = new THREE.SphereGeometry(r, a, b); g.deleteAttribute('uv'); return g; });
  const hemi = (r, a = 14, b = 6) => G(`h${r},${a},${b}`, () => { const g = new THREE.SphereGeometry(r, a, b, 0, TAU, 0, Math.PI / 2); g.deleteAttribute('uv'); return g; });
  const torus = (r, t, a = 8, b = 16, arc = TAU) => G(`t${r},${t},${a},${b},${arc}`, () => { const g = new THREE.TorusGeometry(r, t, a, b, arc); g.deleteAttribute('uv'); return g; });
  const plane = (w, h) => G(`p${w},${h}`, () => { const g = new THREE.PlaneGeometry(w, h); g.deleteAttribute('uv'); return g; });
  const lathe = (key, pts, seg = 14) => G('L' + key, () => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); g.deleteAttribute('uv'); return g; });
  /* 不規則的石頭(十二面體 + 雜訊;seed 不同形狀不同) */
  function rock(seed, detail = 0) {
    return G(`r${seed},${detail}`, () => {
      const g = new THREE.DodecahedronGeometry(1, detail), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const k = 0.78 + 0.42 * hash1(Math.round((x * 13 + y * 7 + z * 5) * 10) + seed * 31);
        p.setXYZ(i, x * k * (1 + 0.15 * hash1(seed)), y * k * (0.7 + 0.25 * hash1(seed + 3)), z * k);
      }
      g.deleteAttribute('uv'); const n = g.toNonIndexed(); n.computeVertexNormals(); return n;
    });
  }
  /* 雲朵狀的一團(幾顆變形的二十面體合在一起) — 樹冠、灌木、雲 */
  function blob(seed, n = 5, detail = 1, squash = 0.85) {
    return G(`bl${seed},${n},${detail},${squash}`, () => {
      const parts = [];
      for (let i = 0; i < n; i++) {
        const a = hash1(seed * 7 + i) * TAU, r = i ? 0.45 + 0.25 * hash1(seed + i * 3) : 0, s = i ? 0.55 + 0.3 * hash1(seed * 5 + i) : 0.85;
        const cx = Math.cos(a) * r, cy = (i ? (hash1(seed + i * 11) - 0.35) * 0.5 : 0), cz = Math.sin(a) * r;
        const g0 = new THREE.IcosahedronGeometry(s, detail), g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position;
        for (let j = 0; j < p.count; j++) {
          const x = p.getX(j), y = p.getY(j), z = p.getZ(j), k = 0.88 + 0.2 * hash1(Math.round((x * 11 + y * 17 + z * 23) * 7) + seed * 13 + i);
          p.setXYZ(j, x * k, y * k * squash, z * k);
        }
        // 法線:大部分跟著球面(圓潤),留一點面的方向(看得出一片片葉叢)
        g.computeVertexNormals();
        const nn = g.attributes.normal, v = new THREE.Vector3(), f = new THREE.Vector3();
        for (let j = 0; j < p.count; j++) { v.set(p.getX(j), p.getY(j) / squash, p.getZ(j)).normalize(); f.set(nn.getX(j), nn.getY(j), nn.getZ(j)); v.lerp(f, 0.32).normalize(); nn.setXYZ(j, v.x, v.y, v.z); }
        g.translate(cx, cy, cz);
        parts.push(g);
      }
      return mergeRaw(parts);
    });
  }
  function mergeRaw(list) {
    let n = 0; for (const g of list) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
    for (const g of list) {
      pos.set(g.attributes.position.array, o * 3);
      if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3);
      o += g.attributes.position.count;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    return out;
  }

  /* ---------- 合併建造器 ----------
     b.add(geo, color, {x,y,z, rx,ry,rz, sx,sy,sz, glow, flat, grad, tone})
     b.at(x,y,z,ry) … b.end():進入/離開一個局部座標(門廊、側翼都可以整組轉)。
     grad:這個零件從底到頂的明暗(0.25 = 底部暗 25%),tone:隨機明暗幅度。 */
  class Builder {
    constructor(seed = 1) { this.solid = []; this.glow = []; this.halos = []; this.stack = [new THREE.Matrix4()]; this.seed = seed; this.k = 0; this.ao = 0.22; }
    at(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));
      this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m)); return this;
    }
    end() { if (this.stack.length > 1) this.stack.pop(); return this; }
    top() { return this.stack[this.stack.length - 1]; }
    add(geo, color, o = {}) {
      const m = new THREE.Matrix4().compose(new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')),
        new THREE.Vector3(o.sx || o.s || 1, o.sy || o.s || 1, o.sz || o.s || 1));
      const g = (geo.index ? geo.toNonIndexed() : geo.clone());
      if (!g.attributes.normal || o.flat) g.computeVertexNormals();
      if (g.attributes.uv) g.deleteAttribute('uv');
      g.applyMatrix4(this.top().clone().multiply(m));
      const c = lin(color), tone = o.tone != null ? o.tone : 0.06;
      if (tone) c.multiplyScalar(1 + (hash1(this.seed * 131 + this.k++) - 0.5) * 2 * tone);
      const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3);
      let y0 = Infinity, y1 = -Infinity;
      if (o.grad) for (let i = 0; i < n; i++) { const y = p.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; }
      for (let i = 0; i < n; i++) {
        let k = 1;
        if (o.grad) k *= 1 - o.grad * (1 - (p.getY(i) - y0) / Math.max(1e-4, y1 - y0));
        if (!o.glow && this.ao) k *= 1 - this.ao * Math.max(0, 1 - Math.max(0, p.getY(i)) / 0.6);   // 貼地的地方暗一點
        col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      (o.glow ? this.glow : this.solid).push(g);
      return this;
    }
    /* 光暈的位置(真正畫在 IslandWorld 的一個 Points 裡) */
    halo(x, y, z, size, color) { const v = new THREE.Vector3(x, y, z).applyMatrix4(this.top()); this.halos.push({ p: v, s: size, c: color }); return this; }
    static merge(list) {
      let n = 0; for (const g of list) n += g.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
      for (const g of list) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; g.dispose(); }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('color', new THREE.BufferAttribute(col, 3));
      out.computeBoundingSphere();
      return out;
    }
    /* 只要合併好的幾何(植被做 InstancedMesh 用) */
    geometry() { const g = this.solid.length ? Builder.merge(this.solid) : null; this.solid = []; return g; }
    build(tier, opt = {}) {
      const grp = new THREE.Group();
      const mk = (list, mat) => {
        if (!list.length) return null;
        const me = new THREE.Mesh(Builder.merge(list), mat); grp.add(me); return me;
      };
      grp.userData.solid = mk(this.solid, material('solid', Object.assign({ tier }, opt.mat || {})));
      grp.userData.glow = mk(this.glow, material('glow', {}));
      grp.userData.halos = this.halos;
      this.solid = []; this.glow = [];
      return grp;
    }
  }

  /* ---------- 常用的建築零件(都畫進 Builder) ---------- */
  /* 雙坡屋頂:屋頂板 + 一排排瓦片 + 屋脊 + 山牆。正面朝 +z,屋脊沿 x。 */
  function gableRoof(b, w, d, rise, o = {}) {
    const ov = o.over != null ? o.over : 0.35, th = o.th || 0.14, col = o.color, dark = o.dark || col, rows = o.rows || 5, tiles = o.tiles !== false;
    const half = d / 2 + ov, slope = Math.atan2(rise, d / 2), len = Math.hypot(half, rise * half / (d / 2));
    for (const side of [1, -1]) {
      b.at(0, rise / 2, side * (d / 4 + ov / 4), 0, side * slope);
      b.add(bbox(w + ov * 2, th, len, 0.03), dark, { y: -0.02 });          // 屋頂板(屋簷有厚度)
      if (tiles) for (let r = 0; r < rows; r++) {                          // 瓦片:一排一排往下疊,每排錯開
        const zz = -len / 2 + (r + 0.5) * len / rows, n = Math.max(4, Math.round((w + ov * 2) / 0.42));
        for (let i = 0; i < n; i++) {
          const tw = (w + ov * 2) / n, x = -(w + ov * 2) / 2 + tw * (i + 0.5) + ((r % 2) ? tw * 0.25 : -tw * 0.25);
          if (Math.abs(x) > (w + ov * 2) / 2 - tw * 0.3) continue;
          b.add(bbox(tw * 0.92, 0.07, len / rows * 1.12, 0.025), col, { x, y: th / 2 + 0.03 + r * 0.004, z: zz * side * -1 * -1, rx: side * 0.05, tone: 0.09 });
        }
      }
      b.end();
    }
    b.add(bcyl(0.1, 0.1, w + ov * 2 + 0.1, 8, 0.02), o.ridge || dark, { y: rise + th * 0.6, rz: Math.PI / 2 });   // 屋脊
    if (o.gable !== false) for (const sx of [-1, 1]) {                       // 山牆三角形
      const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, rise); s.lineTo(-d / 2, 0);
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }); g.deleteAttribute('uv');
      b.add(g, o.wall || 0xf0e3cc, { x: sx * (w / 2 - 0.06) - 0.06, ry: Math.PI / 2, grad: 0.1 });
    }
  }
  /* 四坡(金字塔形)屋頂,一層層疊出瓦片感 */
  function hipRoof(b, r, h, o = {}) {
    const seg = o.seg || 4, layers = o.layers || 4, col = o.color, dark = o.dark || col;
    for (let i = 0; i < layers; i++) {
      const t0 = i / layers, t1 = (i + 1) / layers;
      const g = cyl(r * (1 - t1) + 0.04, r * (1 - t0) + 0.04, h / layers * 1.06, seg);
      b.add(g, i % 2 ? col : dark, { y: h * (t0 + t1) / 2, ry: o.ry != null ? o.ry : Math.PI / seg, tone: 0.05, flat: true });
    }
    if (o.finial !== false) b.add(sph(0.12, 8, 6), o.finial || 0xe8c050, { y: h + 0.1 });
  }
  /* 窗:窗框、十字窗櫺、發光的玻璃、窗台,可加窗板(朝 +z) */
  function windowPart(b, w, h, o = {}) {
    const fr = o.frame || 0x6b4a32, ft = 0.07;
    b.add(plane(w - 0.04, h - 0.04), o.glass || 0xffd890, { z: -0.01, glow: true });
    b.add(bbox(w + ft * 2, ft, 0.1, 0.015), fr, { y: h / 2 }).add(bbox(w + ft * 2, ft, 0.1, 0.015), fr, { y: -h / 2 });
    b.add(bbox(ft, h, 0.1, 0.015), fr, { x: -w / 2 }).add(bbox(ft, h, 0.1, 0.015), fr, { x: w / 2 });
    if (o.cross !== false) { b.add(bbox(0.035, h, 0.05, 0), fr, { z: 0.01 }); b.add(bbox(w, 0.035, 0.05, 0), fr, { z: 0.01 }); }
    b.add(bbox(w + 0.26, 0.07, 0.2, 0.02), o.sill || 0xd8c8b0, { y: -h / 2 - 0.06, z: 0.05 });
    if (o.shutters) for (const sx of [-1, 1]) {
      b.add(bbox(w * 0.5, h + 0.04, 0.05, 0.012), o.shutters, { x: sx * (w * 0.75 + 0.08), z: 0.02 });
      for (let i = 0; i < 4; i++) b.add(bbox(w * 0.46, 0.03, 0.03, 0), mixC(o.shutters, 0x000000, 0.2), { x: sx * (w * 0.75 + 0.08), y: -h / 2 + (i + 0.6) * h / 4, z: 0.05 });
    }
    b.halo(0, 0, 0.12, Math.max(w, h) * 2.0, o.glass || 0xffd890);
  }
  /* 木門:門框 + 直條木板 + 門把(朝 +z) */
  function doorPart(b, w, h, o = {}) {
    const fr = o.frame || 0x5a3e2a, wood = o.wood || 0xa8794e, n = Math.max(3, Math.round(w / 0.2));
    for (let i = 0; i < n; i++) b.add(bbox(w / n * 0.94, h, 0.08, 0.012), wood, { x: -w / 2 + (i + 0.5) * w / n, y: h / 2, tone: 0.1 });
    for (const yy of [0.3, h - 0.35]) b.add(bbox(w * 0.96, 0.08, 0.04, 0.01), mixC(wood, 0x000000, 0.25), { y: yy, z: 0.05 });
    b.add(bbox(0.1, h + 0.1, 0.14, 0.02), fr, { x: -w / 2 - 0.05, y: h / 2 + 0.05 }).add(bbox(0.1, h + 0.1, 0.14, 0.02), fr, { x: w / 2 + 0.05, y: h / 2 + 0.05 });
    b.add(bbox(w + 0.3, 0.12, 0.16, 0.02), fr, { y: h + 0.08 });
    b.add(sph(0.045, 8, 6), 0xe8c050, { x: w / 2 - 0.13, y: h * 0.48, z: 0.07 });
  }
  /* 石頭地基:一圈大小不一的石塊(凹凸、不是一整塊平台) */
  function stoneBase(b, w, d, h, o = {}) {
    const col = o.color || 0xa8a196, n = o.n || 14, R = rngf(o.seed || 7);
    b.add(bbox(w, h, d, 0.05), mixC(col, 0x000000, 0.12), { y: h / 2 - 0.12 });
    const per = 2 * (w + d), step = per / n;
    for (let i = 0; i < n; i++) {
      let s = i * step + R() * 0.2, x, z, ry;
      if (s < w) { x = -w / 2 + s; z = d / 2; ry = 0; } else if ((s -= w) < d) { x = w / 2; z = d / 2 - s; ry = Math.PI / 2; }
      else if ((s -= d) < w) { x = w / 2 - s; z = -d / 2; ry = 0; } else { s -= w; x = -w / 2; z = -d / 2 + s; ry = Math.PI / 2; }
      b.add(rock(30 + (i % 9)), col, { x, y: h * 0.45 - 0.1, z, sx: step * 0.62, sy: h * 0.62, sz: 0.24 + R() * 0.12, ry: ry + (R() - 0.5) * 0.3, flat: true, tone: 0.12 });
    }
  }
  /* 石階(朝 +z 往下) */
  function steps(b, w, n, rise, run, col) {
    for (let i = 0; i < n; i++) b.add(bbox(w, rise * (n - i), run, 0.025), col, { y: rise * (n - i) / 2 - 0.05, z: i * run + run / 2, tone: 0.07 });
  }
  /* 吊燈 / 壁燈(發光 + 光暈) */
  function lamp(b, o = {}) {
    const metal = o.metal || 0x3a3330, c = o.light || 0xffc46a;
    b.add(bbox(0.2, 0.05, 0.2, 0.01), metal, { y: 0.15 }).add(bbox(0.2, 0.05, 0.2, 0.01), metal, { y: -0.15 });
    b.add(bbox(0.15, 0.25, 0.15, 0.01), c, { glow: true });
    for (const [x, z] of [[-0.09, -0.09], [0.09, -0.09], [-0.09, 0.09], [0.09, 0.09]]) b.add(bbox(0.025, 0.3, 0.025, 0), metal, { x, z });
    b.add(cone(0.15, 0.12, 4), metal, { y: 0.24, ry: Math.PI / 4 });
    b.halo(0, 0, 0, o.size || 1.4, c);
  }

  /* ---------- 小工具 ---------- */
  function mixC(a, b2, t) { return new THREE.Color(a).lerp(new THREE.Color(b2), t).getHex(); }
  function rngf(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }
  /* 程式畫的貼圖(不用 canvas,測試環境也能跑) */
  function radialTex(soft, size = 64) {
    const d = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2), a = Math.max(0, 1 - r);
      const v = Math.pow(a, soft), i = (y * size + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * v);
    }
    const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t;
  }
  function disposeAll() { geoCache.forEach(g => g.dispose()); geoCache.clear(); resetMaterials(); }

  return { U, lin, hash1, rngf, mixC, NOISE, material, resetMaterials, disposeAll, addWind, addGrain,
    G, bbox, bcyl, cyl, cone, sph, hemi, torus, plane, lathe, rock, blob, mergeRaw, Builder,
    gableRoof, hipRoof, windowPart, doorPart, stoneBase, steps, lamp, radialTex };
})();

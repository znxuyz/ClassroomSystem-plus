/* 修 Meshy 骨架綁錯的地方:加幾根新骨頭,把一塊區域的頂點改綁過去。打包(pack.mjs)之前跑。
   用法:node rig-fix.mjs in.glb out.glb <名字>      (名字 = 下面 FIX 的一筆)

   FIX 一筆:
     bones  [新骨頭名, 爸爸骨頭名, [x, y, z]](模型座標)
     loose  true:沒跟身體連著的碎塊整個丟掉(只留最大的一塊)
     legs   true:左右腳黏在一起的面切開,不然走路會拉出一條絲
     bind   (x, y, z) → null(不動)或 { 骨頭名: 份量 },份量加起來 0~1,剩下的留給原本綁的骨頭 */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

const ramp = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const FIX = {
  /* 涅墨亞獅:尾巴上方多飄著一團沒連著的毛 */
  nemean: { loose: true, bones: [] },
  /* 海馬駒:尾巴後半段被綁到右後腳和屁股,走路時會被腳拖走 → 接兩節尾巴 */
  hippocampus: {
    bones: [['tailB', 'tail_02', [-0.1, -0.25, -0.36]], ['tailC', 'tailB', [-0.13, -0.42, -0.62]]],
    bind(x, y, z) {
      if (z > -0.22) return null;
      const b = ramp(-z, 0.24, 0.46), c = ramp(-z, 0.52, 0.72);
      return { tail_02: 1 - b, tailB: b * (1 - c), tailC: b * c };
    }
  },
  /* 斯芬克斯:翅膀沒有骨頭,綁在頭、胸口、前腳上 → 兩邊各加 [肩膀, 翅尖]。
     翅膀從上面看是一條斜線:越外面越往後 */
  sphinx: {
    legs: true,
    bones: [['wingL1', 'chest', [0.2, -0.08, 0.42]], ['wingL2', 'wingL1', [0.44, 0.02, 0.21]],
            ['wingR1', 'chest', [-0.2, -0.08, 0.42]], ['wingR2', 'wingR1', [-0.44, 0.02, 0.21]]],
    bind(x, y, z) {
      const a = Math.abs(x), s = x > 0 ? 'L' : 'R';
      if (a < 0.2 || y < -0.29 || Math.abs(z - (0.42 - (a - 0.2) / 1.16)) > 0.11) return null;
      const t = ramp(a, 0.2, 0.31), tip = ramp(a, 0.38, 0.56);
      return { ['wing' + s + '1']: t * (1 - tip), ['wing' + s + '2']: t * tip };
    }
  }
};

const [src, dst, name] = process.argv.slice(2), fix = FIX[name];
if (!fix) { console.error('用法:node rig-fix.mjs in.glb out.glb ' + Object.keys(FIX).join('|')); process.exit(1); }

/* 4x4 矩陣(直的一欄一欄存) */
const mul = (a, b) => { const o = Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const inv = m => {                         // 只有旋轉、等比縮放、平移也適用的一般反矩陣(高斯消去)
  const a = [0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => m[c * 4 + r]).concat([0, 1, 2, 3].map(c => +(c === r))));
  for (let i = 0; i < 4; i++) {
    let p = i; for (let r = i; r < 4; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r;
    [a[i], a[p]] = [a[p], a[i]];
    const d = a[i][i]; a[i] = a[i].map(v => v / d);
    for (let r = 0; r < 4; r++) if (r !== i) { const f = a[r][i]; a[r] = a[r].map((v, c) => v - f * a[i][c]); }
  }
  const o = Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r][c + 4]; return o;
};

/* 丟掉不要的三角形 */
function cut(pr, P, J, W) {
  const ix = [...pr.getIndices().getArray()], names = skin.listJoints().map(j => j.getName()), up = [], at = {}, id = [];
  const top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < P.getCount(); i++) {   // 位置一樣的頂點算同一點(貼圖接縫會把頂點拆開)
    const k = P.getElement(i, []).map(v => v.toFixed(4)).join();
    if (at[k] === undefined) { at[k] = up.length; up.push(up.length); }
    id.push(at[k]);
  }
  for (let t = 0; t < ix.length; t += 3) { up[top(id[ix[t]])] = top(id[ix[t + 1]]); up[top(id[ix[t + 1]])] = top(id[ix[t + 2]]); }
  const n = {}; id.forEach(i => { n[top(i)] = (n[top(i)] || 0) + 1; });
  const main = +Object.entries(n).sort((a, b) => b[1] - a[1])[0][0];
  const legOf = i => {                      // 這個頂點主要是哪隻腳(F/R + L/R),不是腳就空的
    const s = {}, w = W.getElement(i, []);
    J.getElement(i, []).forEach((j, k) => { const m = /^(front|rear)\w+\.([LR])/.exec(names[j]); if (m) s[m[1] + m[2]] = (s[m[1] + m[2]] || 0) + w[k]; });
    return Object.keys(s).find(k => s[k] > 0.6) || '';
  };
  const keep = [];
  for (let t = 0; t < ix.length; t += 3) {
    const v = ix.slice(t, t + 3);
    if (fix.loose && top(id[v[0]]) !== main) continue;
    if (fix.legs && new Set(v.map(legOf).filter(Boolean)).size > 1) continue;
    keep.push(...v);
  }
  console.log(`丟掉 ${(ix.length - keep.length) / 3} 個三角形`);
  pr.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(keep)).setBuffer(root.listBuffers()[0]));
}

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(src), root = doc.getRoot();
const skin = root.listSkins()[0], ibm = skin.getInverseBindMatrices(), mats = [];
const find = n => skin.listJoints().find(j => j.getName() === n);
for (let i = 0; i < ibm.getCount(); i++) mats.push(ibm.getElement(i, []));
for (const [n, parent, at] of fix.bones) {
  const p = find(parent), pi = skin.listJoints().indexOf(p), W = p.getWorldMatrix(), I = inv(W);
  const local = [0, 1, 2].map(r => I[r] * at[0] + I[4 + r] * at[1] + I[8 + r] * at[2] + I[12 + r]);
  const node = doc.createNode(n).setTranslation(local);
  p.addChild(node); skin.addJoint(node);
  mats.push(mul(inv(node.getWorldMatrix()), mul(W, mats[pi])));
}
skin.setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(new Float32Array(mats.flat())).setBuffer(root.listBuffers()[0]));

const idx = Object.fromEntries(skin.listJoints().map((j, i) => [j.getName(), i]));
let hit = 0;
for (const mesh of root.listMeshes()) for (const pr of mesh.listPrimitives()) {
  const P = pr.getAttribute('POSITION'), J = pr.getAttribute('JOINTS_0'), W = pr.getAttribute('WEIGHTS_0');
  if (fix.loose || fix.legs) cut(pr, P, J, W);
  for (let i = 0; fix.bind && i < P.getCount(); i++) {
    const b = fix.bind(...P.getElement(i, []));
    if (!b) continue;
    const sum = Object.values(b).reduce((a, v) => a + v, 0), m = {};
    J.getElement(i, []).forEach((j, k) => { m[j] = (m[j] || 0) + W.getElement(i, [])[k] * (1 - sum); });
    for (const n in b) m[idx[n]] = (m[idx[n]] || 0) + b[n];
    const top = Object.entries(m).sort((x, y) => y[1] - x[1]).slice(0, 4), t = top.reduce((a, v) => a + v[1], 0);
    while (top.length < 4) top.push([0, 0]);
    J.setElement(i, top.map(v => +v[0])); W.setElement(i, top.map(v => v[1] / t));
    hit++;
  }
}
await io.write(dst, doc);
console.log(`${name}:加了 ${fix.bones.length} 根骨頭,改綁 ${hit} 個頂點`);

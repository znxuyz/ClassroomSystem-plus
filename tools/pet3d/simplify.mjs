/* 面數太多的模型簡化成指定的三角面數:node simplify.mjs in.glb out.glb 15000 [--smooth]
   --smooth:Meshy 有時每個面的法線各自獨立(平面著色),頂點合不起來(雲豹 3.6 萬面就有 10.7 萬個頂點)。
            先拿掉法線再合併、簡化,最後自己算平滑法線(同一個位置的頂點一起平均,UV 接縫不會出現折線)。
            有骨架、有動作的打包檔也可以用,骨架權重跟著頂點留下來。 */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, prune, dedup } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
const args = process.argv.slice(2);
const smooth = args.includes('--smooth');
const [src, out, target] = args.filter(a => !a.startsWith('--'));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const prim = () => doc.getRoot().listMeshes()[0].listPrimitives()[0];
const p0 = prim();
if (smooth) { const n = p0.getAttribute('NORMAL'); p0.setAttribute('NORMAL', null); if (n) n.dispose(); }
const tris = p0.getIndices().getCount() / 3;
await MeshoptSimplifier.ready;
await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: (+target) / tris, error: 0.01, lockBorder: false }), dedup(), prune());
const p = prim();
if (smooth) {
  const pos = p.getAttribute('POSITION').getArray(), idx = p.getIndices().getArray(), n = pos.length / 3;
  const key = i => pos[3 * i].toFixed(5) + ',' + pos[3 * i + 1].toFixed(5) + ',' + pos[3 * i + 2].toFixed(5);
  const grp = new Map(), gi = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = key(i); if (!grp.has(k)) grp.set(k, grp.size); gi[i] = grp.get(k); }
  const acc = new Float64Array(grp.size * 3);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const ux = pos[3 * b] - pos[3 * a], uy = pos[3 * b + 1] - pos[3 * a + 1], uz = pos[3 * b + 2] - pos[3 * a + 2];
    const vx = pos[3 * c] - pos[3 * a], vy = pos[3 * c + 1] - pos[3 * a + 1], vz = pos[3 * c + 2] - pos[3 * a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;   // 沒正規化 = 依面積加權
    for (const v of [a, b, c]) { const g = gi[v]; acc[3 * g] += nx; acc[3 * g + 1] += ny; acc[3 * g + 2] += nz; }
  }
  const nor = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const g = gi[i], x = acc[3 * g], y = acc[3 * g + 1], z = acc[3 * g + 2], l = Math.hypot(x, y, z) || 1;
    nor[3 * i] = x / l; nor[3 * i + 1] = y / l; nor[3 * i + 2] = z / l;
  }
  p.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(nor).setBuffer(doc.getRoot().listBuffers()[0]));
}
console.log('tris', tris, '→', p.getIndices().getCount() / 3, 'verts', p.getAttribute('POSITION').getCount());
await io.write(out, doc);

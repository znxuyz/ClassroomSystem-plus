import { NodeIO } from '@gltf-transform/core';
import { textureCompress, prune, dedup, weld, quantize } from '@gltf-transform/functions';
import sharp from 'sharp';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const [,, base, walk, run, out] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(base);
const root = doc.getRoot();
const byName = new Map(root.listNodes().map(n => [n.getName(), n]));
/* --no-anim:丟掉原檔的動作(例如九尾狐:Meshy 把後腳認成尾巴,走路時後腳不動),改由房間程式轉骨頭 */
if (process.argv.includes('--no-anim')) root.listAnimations().forEach(a => {
  a.listChannels().forEach(c => c.dispose()); a.listSamplers().forEach(s => s.dispose()); a.dispose();
});
/* 原檔自己帶動作的(Meshy 匯出成一個 *_animate.glb):名字改成網站認得的 walk、run */
for (const a of root.listAnimations()) {
  const label = /walk/i.test(a.getName()) ? 'walk' : /run/i.test(a.getName()) ? 'run' : null;
  if (label) { console.log('自帶動作', a.getName(), '→', label); a.setName(label); }
}
for (const [file, label] of [[walk, 'walk'], [run, 'run']]) {
  if (!file || file === '-') continue;   // 沒骨架的(魚、靈卵)沒有動作檔,傳 -
  const src = await io.read(file);
  for (const a of src.getRoot().listAnimations()) {
    const na = doc.createAnimation(label);
    let miss = 0;
    for (const ch of a.listChannels()) {
      const tgt = byName.get(ch.getTargetNode().getName());
      if (!tgt) { miss++; continue; }
      const s = ch.getSampler();
      const inp = doc.createAccessor().setArray(s.getInput().getArray().slice()).setType('SCALAR');
      const outp = doc.createAccessor().setArray(s.getOutput().getArray().slice()).setType(s.getOutput().getType());
      const ns = doc.createAnimationSampler().setInput(inp).setOutput(outp).setInterpolation(s.getInterpolation());
      na.addSampler(ns).addChannel(doc.createAnimationChannel().setTargetNode(tgt).setTargetPath(ch.getTargetPath()).setSampler(ns));
    }
    console.log(label, 'channels', a.listChannels().length, 'missing', miss);
  }
}
/* 頭變硬:Q 版大頭只要有一點點權重被脖子、肩膀、手臂分走,走路時就會歪。
   頭骨原點(在下巴、脖子頂端那一帶)以上的頂點,一律 100% 跟頭骨。
   不要的話加 --soft-head。 */
if (!process.argv.includes('--soft-head')) {
  for (const skin of root.listSkins()) {
    const joints = skin.listJoints();
    const hi = joints.findIndex(j => /^head$/i.test(j.getName()));
    if (hi < 0) { console.log('找不到 Head 骨頭,頭不處理'); continue; }
    const headY = joints[hi].getWorldTranslation()[1];
    const top = joints.find(x => /head_?end/i.test(x.getName()));
    const blend = Math.max(0.01, ((top ? top.getWorldTranslation()[1] : headY * 1.6) - headY) * 0.1);
    /* 套骨架時頂點是用「骨頭的世界矩陣 × 反綁定矩陣」換到世界座標,不是用網格節點自己的矩陣
       (Meshy 的網格常常縮在 0.01 裡,用節點矩陣量會差一百倍)。靜止姿勢下每根骨頭算出來都一樣,拿頭骨的來用 */
    const ibm = skin.getInverseBindMatrices().getElement(hi, new Array(16));
    const jw = joints[hi].getWorldMatrix();
    const W = new Array(16);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      let v = 0;
      for (let k = 0; k < 4; k++) v += jw[k * 4 + r] * ibm[c * 4 + k];
      W[c * 4 + r] = v;
    }
    const meshNodes = root.listNodes().filter(n => n.getSkin() === skin && n.getMesh());
    let changed = 0;
    for (const n of meshNodes) {
      for (const prim of n.getMesh().listPrimitives()) {
        const pos = prim.getAttribute('POSITION'), J = prim.getAttribute('JOINTS_0'), Wt = prim.getAttribute('WEIGHTS_0');
        if (!pos || !J || !Wt) continue;
        const p = [0, 0, 0], j = [0, 0, 0, 0], w = [0, 0, 0, 0];
        for (let i = 0; i < pos.getCount(); i++) {
          pos.getElement(i, p);
          const y = W[1] * p[0] + W[5] * p[1] + W[9] * p[2] + W[13];
          if (y < headY) continue;
          // 頭骨原點往上一小段(頭高的 10%)慢慢過渡,再往上全部 100% 跟頭:
          // 肩膀護具的頂端剛好在這一帶,直接切的話走路時會跟肩膀裂開
          const t = Math.min(1, (y - headY) / blend);
          J.getElement(i, j); Wt.getElement(i, w);
          const nw = w.map(x => x * (1 - t));          // 原本的權重全部打 (1-t) 折
          let slot = j.findIndex((x, k) => x === hi && w[k] > 0);
          if (slot < 0) {                                // 原本沒有頭骨:換掉最小的那一格
            slot = nw.indexOf(Math.min(...nw));
            j[slot] = hi; nw[slot] = 0;
          }
          nw[slot] += t;                                 // 頭骨補上 t
          const sum = nw.reduce((a, b) => a + b, 0) || 1;
          J.setElement(i, j); Wt.setElement(i, nw.map(x => x / sum));
          changed++;
        }
      }
    }
    console.log('頭變硬:', changed, '個頂點改成 100% 跟 Head');
  }
}

const buf = root.listBuffers()[0];
root.listAccessors().forEach(a => a.setBuffer(buf));
root.listBuffers().slice(1).forEach(b => b.dispose());
for (const t of root.listTextures()) {
  const slots = doc.getGraph().listParentEdges(t).map(e => e.getName());
  t.setExtras({ slot: slots.join(',') });
}
await doc.transform(
  dedup(), prune(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 85, slots: /baseColor/ }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 90, slots: /normal/ }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 85, slots: /metallicRoughness/ }),
  quantize({ quantizeWeight: 8 })
);
await io.write(out, doc);

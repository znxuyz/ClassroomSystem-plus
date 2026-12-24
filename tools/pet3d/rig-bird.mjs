/* 幫沒有骨架的鳥做一副簡單的骨架(Meshy 沒綁成功、或只給了模型的時候用)。

   node rig-bird.mjs model.glb rigs/<key>.json out.glb

   rigs/<key>.json 寫骨頭的位置(模型座標,公尺;頭朝 +z、+y 朝上、+x 是右邊翅膀):
     hips, chest, head                身體的三個點
     shoulder: [x, y, z]              右邊翅膀的肩膀(左邊自動鏡像)
     elbow:    [x, y, z]              右邊翅膀的手肘(前臂從這裡開始)
     hip:      [x, y, z]              右腿的大腿根
     knee:     [x, y, z]              右腿的膝蓋
     tail:     [x, y, z]              尾巴根
     wingMinY                         比這個低的不算翅膀(避免把尾羽算進去)
     legMaxY, legMinZ                 腳:比 legMaxY 低、z 比 legMinZ 前面
     tailMaxY, tailMaxZ               尾巴:比 tailMaxY 低、z 比 tailMaxZ 後面
     headMinY                         頭:比這個高
     headMaxX                         (可不寫)頭只算到離中線多遠;頭冠比肩膀寬、翅尖又比頭高的要寫(黑面琵鷺)
     beakMinY, beakMinZ               (可不寫)長嘴垂到胸前:比 beakMinY 高、z 比 beakMinZ 前面的也算頭
     blend                            每一段交界的過渡寬度

   骨頭名字固定:hips chest head wingR1 wingR2 wingL1 wingL2 legR1 legR2 legL1 legL2 tail,
   房間程式(PetRoom.MODELS[key].bird)照這些名字找。骨頭都不轉(靜止姿勢的轉向是單位),
   權重用位置分區 + 平滑過渡算出來。 */
import { readFileSync } from 'fs';
import { rig, sm, mir } from './rig-lib.mjs';

const [,, src, cfgPath, out] = process.argv;
if (!out) { console.log('用法:node rig-bird.mjs model.glb rigs/<key>.json out.glb'); process.exit(1); }
const C = JSON.parse(readFileSync(cfgPath, 'utf8'));
const bl = C.blend || 0.06;

await rig(src, out, [
  ['hips', null, C.hips],
  ['chest', 'hips', C.chest],
  ['head', 'chest', C.head],
  ['wingR1', 'chest', C.shoulder],
  ['wingR2', 'wingR1', C.elbow],
  ['wingL1', 'chest', mir(C.shoulder)],
  ['wingL2', 'wingL1', mir(C.elbow)],
  ['legR1', 'hips', C.hip],
  ['legR2', 'legR1', C.knee],
  ['legL1', 'hips', mir(C.hip)],
  ['legL2', 'legL1', mir(C.knee)],
  ['tail', 'hips', C.tail]
], (x, y, z) => {
  const ax = Math.abs(x), R = x >= 0, w = {};
  const add = (k, a) => { if (a > 1e-4) w[k] = (w[k] || 0) + a; };
  // 翅膀:肩膀外側;低於 wingMinY 的(尾羽張開的部分)不算
  let top = sm(C.headMinY - bl, C.headMinY + bl, y);
  if (C.headMaxX) top *= 1 - sm(C.headMaxX - bl, C.headMaxX + bl, ax);
  const wing = (C.headMaxX ? 1 - top : 1) * sm(C.shoulder[0] - bl, C.shoulder[0] + bl, ax) * sm(C.wingMinY - bl, C.wingMinY + bl, y);
  const fore = sm(C.elbow[0] - bl, C.elbow[0] + bl, ax);
  // 腳:低、在前面;尾巴:低、在後面
  const low = 1 - wing;
  const leg = low * (1 - sm(C.legMaxY - bl, C.legMaxY + bl, y)) * sm(C.legMinZ - bl, C.legMinZ + bl, z);
  const shin = 1 - sm(C.knee[1] - bl, C.knee[1] + bl, y);
  const tail = low * (1 - leg) * (1 - sm(C.tailMaxY - bl, C.tailMaxY + bl, y)) * (1 - sm(C.tailMaxZ - bl, C.tailMaxZ + bl, z));
  if (C.beakMinZ != null) top = Math.max(top, sm(C.beakMinY - 0.01, C.beakMinY + 0.01, y) * sm(C.beakMinZ - 0.01, C.beakMinZ + 0.01, z));
  const head = (1 - wing) * top;
  add(R ? 'wingR1' : 'wingL1', wing * (1 - fore));
  add(R ? 'wingR2' : 'wingL2', wing * fore);
  add(R ? 'legR1' : 'legL1', leg * (1 - shin));
  add(R ? 'legR2' : 'legL2', leg * shin);
  add('tail', tail);
  add('head', head);
  const rest = 1 - Object.values(w).reduce((a, b) => a + b, 0);
  if (rest > 0) {
    const up = sm(C.hips[1], C.chest[1], y);
    add('chest', rest * up);
    add('hips', rest * (1 - up));
  }
  return w;
});

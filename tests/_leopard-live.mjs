/* 暫時的檢查(不合併):用正式的 Cloudflare 圖庫,看雲豹 3D 在房間裡有沒有畫出來。chromium + webkit(iPad Safari 的引擎) */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import pw from 'playwright';
import { prepare } from './lib.mjs';
const ROOT = new URL('..', import.meta.url).pathname;
const CDN = 'https://guardian-art.znxuyz103111.workers.dev/';
const OUT = process.env.SHOTS_DIR || '/tmp/shots'; fs.mkdirSync(OUT, { recursive: true });
const T = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.webp':'image/webp', '.json':'application/json', '.svg':'image/svg+xml' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const log = [];
for (const [name, bt, vp] of [['chromium', pw.chromium, { width: 1180, height: 1100 }], ['webkit', pw.webkit, { width: 1180, height: 1100 }]]) {
  const b = await bt.launch(); const page = await b.newPage({ viewport: vp });
  const net = [];
  page.on('response', r => { if (/pets3d|GLTFLoader/.test(r.url())) net.push(r.status() + ' ' + r.url().replace(CDN, 'CDN/')); });
  page.on('pageerror', e => log.push(name + ' 例外: ' + e.message));
  page.on('console', m => { if (/模型|GLTF|WebGL|THREE/i.test(m.text())) log.push(name + ' console: ' + m.text()); });
  await page.route('**/js/01-constants.js*', async route => { const res = await route.fetch(); let t = await res.text();
    t = t.replace(/const ART_BASE = .*/, 'const ART_BASE = ART_CDN;'); route.fulfill({ response: res, body: t }); });
  await page.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
  await page.waitForFunction(() => typeof serializeState === 'function' && typeof NAV_GROUPS !== 'undefined');
  await prepare(page);
  for (const [tag, pts] of [['guardian', 200], ['adult', 60]]) {
    await page.evaluate(p => {
      window.__apply(window.__fixture({ students: 4 }));
      const s = state.students[0]; s.pet = 'leopard'; s.totalPoints = p; s.currentPoints = 10; s.petName = '雲豹';
      showApp(); StudentPreview.studentId = s.id; navGoItem('preview', 'preview', '');
    }, pts);
    await page.waitForTimeout(3000);
    await page.evaluate(() => StudentPreview.setDevice('desktop'));
    await page.waitForTimeout(1500);
    const f = await (await page.waitForSelector('#pvFrame')).contentFrame();
    await f.waitForFunction(() => typeof PetRoom !== 'undefined' && document.querySelector('.room-page'), null, { timeout: 30000 }).catch(e => log.push(name + ' 等不到房間: ' + e.message.split('\n')[0]));
    const st = await f.evaluate(async () => { for (let i = 0; i < 150 && !(PetRoom.petModel); i++) await new Promise(r => setTimeout(r, 100));
      const gl = document.createElement('canvas').getContext('webgl');
      return { src: PetRoom._petSrc, key: PetRoom._modelKey, model: !!PetRoom.petModel, sprite: !!(PetRoom.pet && PetRoom.pet.visible), fx: !!PetRoom.petFx,
        acts: Object.keys(PetRoom.petActs || {}).join(','), webgl: !!gl, yaw: PetRoom.petModel ? +PetRoom.petModel.children[0].rotation.y.toFixed(3) : null }; });
    log.push(`${name} ${tag}: ${JSON.stringify(st)}`); fs.writeFileSync(OUT + '/log.txt', log.join('\n') + '\n');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/${name}-${tag}.png` });
    if (tag === 'guardian' && st.model) {
      for (const variant of ['fixed', 'nofix']) {
        if (variant === 'nofix') {
          await f.evaluate(async () => { PetRoom.MODELS['leopard-guardian'].still = null; PetRoom.MODELS['leopard-guardian'].backwards = false;
            PetRoom.setPetImage(ART_BASE + 'pets/leopard-adult.png'); await new Promise(r => setTimeout(r, 300));
            PetRoom.setPetImage(ART_BASE + 'pets/leopard-guardian.png');
            for (let i = 0; i < 100 && !PetRoom.petModel; i++) await new Promise(r => setTimeout(r, 100)); });
          await page.waitForTimeout(1200);
        }
        const tracks = await f.evaluate(() => { const w = PetRoom.petActs.walk; return w ? w.getClip().tracks.filter(t => /^tail/.test(t.name)).length : -1; });
        log.push(`${name} ${variant} neck tracks in walk: ${tracks}`);
        await f.evaluate(() => PetRoom.goTo(-1.8, 0.3));
        await page.waitForTimeout(350);
        await page.screenshot({ path: `${OUT}/${name}-walk-${variant}.png` });
        await f.evaluate(() => PetRoom.goTo(1.8, 0.3));
        await page.waitForTimeout(450);
        await page.screenshot({ path: `${OUT}/${name}-walk2-${variant}.png` });
      }
    }
  }
  log.push(name + ' net: ' + net.join(' | '));
  await b.close();
}
srv.close();
fs.writeFileSync(OUT + '/log.txt', log.join('\n') + '\n'); console.log(log.join('\n'));

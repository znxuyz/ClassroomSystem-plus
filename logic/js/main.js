// 邏輯挑戰的入口。這一頁放在學園的 iframe 裡(js/student/11-logic.js),只有點進「邏輯挑戰」才會載入。
import { h, $, toast } from './dom.js?v=20261224zzzf';
const home = window.LOGIC;
if (!home) $('#app').replaceChildren(h('p', { class: 'wait' }, '請從守護獸學園的「學習挑戰 → 邏輯挑戰」進來。'));
else {
  try {
    const game = await import('./game.js?v=20261224zzzf');
    // 學園那邊有新資料(積分入帳、讀到自己的紀錄)就叫一聲
    home.changed = (text) => { game.refresh(); if (text) toast(text); };
    home.close = game.close;
    addEventListener('pagehide', game.close);
    game.go();
    game.resend().then(game.refresh);
  } catch (e) {
    console.warn('[邏輯挑戰] 載入失敗:', e);
    $('#app').replaceChildren(h('div', { class: 'wait' }, h('p', {}, '題目沒有載入成功,可能是網路不穩。'), h('button', { type: 'button', class: 'primary', onclick: () => location.reload() }, '再試一次')));
  }
}

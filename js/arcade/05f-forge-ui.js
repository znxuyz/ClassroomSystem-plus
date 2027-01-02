/* ============================================================
   三座熔爐的畫面(3.95.0)
   ============================================================ */

Object.assign(ArcUI, {
  kiln(kind, go) {
    this._shopGo = () => { this.closeModal(); go(); };
    ArcForgeKit.play('open');
    this.nodeModal('kiln', `
      <div class="arc-panel-title">${ArcForgeKit.ico(kind)} ${ArcMaze.KILN_NAME[kind]}</div>
      <div class="arc-panel-sub">你有 <strong>🪙 ${ArcGame.p.gold}</strong> 金幣。爐火正在預熱。</div>
      <div class="arc-panel-foot"><button class="arc-btn is-main" data-fk="go" onclick="ArcUI._shopGo()">離開</button></div>`);
  }
});

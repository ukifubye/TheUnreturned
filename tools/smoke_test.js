/* 此去无归 — 冒烟回归测试（浏览器内运行）
 *
 * 用法：
 *   1) 打开游戏页（本地或线上都行）：
 *        python3 -m http.server 8000  →  http://localhost:8000/beta/
 *   2) 打开控制台（F12），粘贴本文件内容并回车，会打印一张 PASS/FAIL 表。
 *
 * 为什么这样测：rAF 在后台标签页会被浏览器节流，靠"等真实帧"不可靠；
 * 这里直接调用 update()/checkCollisions()/checkGameEnd() 并注入状态，是确定性的。
 *
 * 覆盖：崩溃点、输入层、双人碰撞、平衡（翻滚无敌）、BOSS 计分与判定、关卡流转、重开绑定。
 */
(() => {
  const results = [];
  const ok = (name, cond, detail = '') => results.push({ ok: !!cond, name, detail });
  const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

  const key = (type, code, extra = {}) => {
    const e = new KeyboardEvent(type, Object.assign({ code, key: code, cancelable: true, bubbles: true }, extra));
    window.dispatchEvent(e);
    return e;
  };
  const fresh = (coop = false) => { startGame(coop); gameState = 'playing'; return players; };
  const withWave = (coop = false) => { const ps = fresh(coop); spawnWave(); waveEnemiesTotal = 9999; waveEnemiesKilled = 0; return ps; };

  // ---------- 1. 崩溃点：MAX_ARMOR ----------
  {
    const ps = fresh();
    ok('MAX_ARMOR 已定义', typeof MAX_ARMOR === 'number' && MAX_ARMOR === 5, 'MAX_ARMOR=' + typeof MAX_ARMOR);
    const before = ps[0].maxArmor;
    ALL_UPGRADES.find(c => c.id === 'armor_up').apply(ps[0]);
    ok('「能量甲」卡提升护甲上限', ps[0].maxArmor === before + 3, `maxArmor ${before} → ${ps[0].maxArmor}`);
    ps[0].armor = 0;
    applyPowerUp(ps[0], 'S');
    ok('护甲道具受新上限约束', ps[0].armor === Math.min(ps[0].maxArmor, 3), `armor=${ps[0].armor}/${ps[0].maxArmor}`);
  }

  // ---------- 2. 崩溃点：卡牌界面渲染 + floatingTexts ----------
  {
    const ps = withWave();
    upgradeCards = ALL_UPGRADES.filter(c => ['armor_up', 'dodge_up', 'laser', 'speed'].includes(c.id));
    resetUpgradeSel(); upgradeFromWave = true; upgradeState = 'selecting';
    let renderErr = null;
    try { render(); } catch (e) { renderErr = e.message; }
    ok('含「能量甲」的卡牌界面能完整渲染', renderErr === null, renderErr || '无异常');
    upgradeState = 'none'; upgradeCards = [];

    let lErr = null;
    floatingTexts = [];
    try { applyPowerUp(ps[0], 'L'); } catch (e) { lErr = e.message; }
    ok('拾取 L 道具不报错', lErr === null, lErr || `飘字=${floatingTexts.length} 条`);
  }

  // ---------- 3. 输入层 ----------
  {
    const ps = withWave();
    const p = ps[0];
    const y0 = p.y;
    key('keydown', 'KeyW');
    ok('KeyW 让战机向上移动', keys['KeyW'] === true, 'keys.KeyW=' + keys['KeyW']);
    for (let i = 0; i < 5; i++) update(0.02);
    ok('移动确实生效', p.y < y0, `y ${y0.toFixed(1)} → ${p.y.toFixed(1)}`);
    key('keyup', 'KeyW');

    // 失焦清键
    key('keydown', 'KeyD');
    window.dispatchEvent(new Event('blur'));
    ok('失焦后按键被清空', !keys['KeyD'], 'keys.KeyD=' + keys['KeyD']);

    // preventDefault 白名单
    const f5 = key('keydown', 'F5');
    const ctrlR = key('keydown', 'KeyR', { ctrlKey: true });
    const w = key('keydown', 'KeyW');
    ok('不拦 F5 / Ctrl+R（可刷新页面）', !f5.defaultPrevented && !ctrlR.defaultPrevented,
       `F5=${f5.defaultPrevented} Ctrl+R=${ctrlR.defaultPrevented}`);
    ok('只拦游戏按键', w.defaultPrevented === true, 'KeyW=' + w.defaultPrevented);
    key('keyup', 'KeyW');

    // 大小写 / CapsLock 无关
    key('keydown', 'KeyS', { key: 'S' });
    const y1 = p.y;
    for (let i = 0; i < 5; i++) update(0.02);
    ok('CapsLock 下方向键仍有效', p.y > y1, `y ${y1.toFixed(1)} → ${p.y.toFixed(1)}`);
    key('keyup', 'KeyS');

    // 自动重复不触发技能
    const q = withWave()[0];
    q.dodgeCD = 0; q.dodgeActive = false;
    let acts = 0, was = false;
    for (let i = 0; i < 300; i++) {           // 6 秒，每帧模拟 OS 的 repeat keydown
      key('keydown', 'KeyV', { repeat: true });
      keys['KeyV'] = keys['KeyV'] || false;   // repeat 被忽略，状态不变
      update(0.02);
      if (q.dodgeActive && !was) acts++;
      was = q.dodgeActive;
    }
    ok('忽略按键自动重复（长按不连滚）', acts === 0, `触发 ${acts} 次`);
  }

  // ---------- 4. 选卡：弹出瞬间按住的键不算数 ----------
  {
    withWave();
    keys['KeyW'] = true;
    upgradeCards = ALL_UPGRADES.filter(c => ['speed', 'fire_rate', 'dodge_up', 'laser'].includes(c.id));
    resetUpgradeSel(); upgradeFromWave = true; upgradeState = 'selecting';
    for (let i = 0; i < 80; i++) update(0.02);
    ok('按着方向键打开卡牌层不会自动领卡', upgradeSel[0].done === false && upgradeSel[0].cardIndex === null,
       JSON.stringify(upgradeSel[0]));
    // 松手再按 → 能正常选
    keys['KeyW'] = false; update(0.02);
    keys['KeyW'] = true;
    for (let i = 0; i < 60; i++) update(0.02);
    keys['KeyW'] = false;
    ok('松手后重新按下可以正常选卡', upgradeSel[0].done === true, JSON.stringify(upgradeSel[0]));
    upgradeState = 'none'; upgradeCards = [];
    clearAllKeys();
  }

  // ---------- 5. 平衡：翻滚不再能叠成无敌 ----------
  {
    const p = withWave()[0];
    p.bonuses.dodgeBonus = 9;            // 极端叠满
    p.bonuses.dodgeCDReduction = 9;
    p.dodgeCD = 0; p.invincibleTimer = 0;
    let blocked = 0;
    const N = 1000;                      // 20 秒
    for (let i = 0; i < N; i++) {
      keys['KeyV'] = true;
      update(0.02);
      if (!p.takeDamage(1)) blocked++;
      else { p.invincibleTimer = 0; }    // 重新给机会，测的是"能否一直无伤"
    }
    keys['KeyV'] = false;
    ok('翻滚叠卡后仍存在受伤空窗', blocked < N * 0.95, `${blocked}/${N} 帧免伤`);
  }

  // ---------- 6. 双人碰撞 ----------
  {
    const ps = withWave(true);
    const [p1, p2] = ps;
    p1.lives = 3; p2.lives = 3; p1.armor = 0; p2.armor = 0;
    p1.invincibleTimer = 0; p2.invincibleTimer = 0;
    p1.x = 400; p1.y = 600; p2.x = 410; p2.y = 600;
    bullets = [new Bullet(405, 600, 0, 0, 1, 'enemy')];
    checkCollisions();
    ok('一颗敌弹只打掉一名玩家的血', (p1.lives === 2) !== (p2.lives === 2), `P1=${p1.lives} P2=${p2.lives}`);

    p1.lives = 3; p2.lives = 3; p1.invincibleTimer = 0; p2.invincibleTimer = 0;
    enemies = [new Enemy('A', 405, 600)];
    waveEnemiesKilled = 0;
    checkCollisions();
    ok('一架自爆机只计一次击杀', waveEnemiesKilled === 1, 'killed=' + waveEnemiesKilled);
  }

  // ---------- 7. 护盾与翻滚独立 ----------
  {
    const p = withWave()[0];
    p.energy = 20; p.dodgeCD = 3; p.shieldActive = false;
    keys['KeyG'] = true;
    update(0.02);
    keys['KeyG'] = false;
    ok('翻滚冷却中也能开护盾', p.shieldActive === true, `shieldActive=${p.shieldActive} dodgeCD=${p.dodgeCD.toFixed(1)}`);
  }

  // ---------- 8. BOSS：选卡中被打死也能正确结算 + 计分 200 ----------
  {
    const ps = withWave(true);           // 双人，用于验证均分
    currentLevel = 2; wave = 8; waveEnemiesTotal = 0; waveEnemiesKilled = 0; enemies = [];
    checkWaveProgress(0.1); checkWaveProgress(1.1); checkWaveProgress(1.1);
    const b = boss;
    ok('第 8 波后刷出 BOSS', !!b && b.alive, b ? 'lv' + b.bossLevel : 'null');

    upgradeCards = ALL_UPGRADES.filter(c => ['speed', 'fire_rate'].includes(c.id));
    resetUpgradeSel(); upgradeFromWave = true; upgradeState = 'selecting';
    b.takeDamage(999);
    checkGameEnd(0.1);
    ok('卡牌界面中击杀 BOSS 也会置位 bossDefeated', bossDefeated === true, 'bossDefeated=' + bossDefeated);

    const sum = players.reduce((s, p) => s + p.score, 0);
    ok('BOSS 击杀分 = 200 且总分与个人分一致', sum === 200 && totalScore === 200, `sum=${sum} totalScore=${totalScore}`);

    boss = null;
    upgradeState = 'none'; upgradeFromWave = false;
    for (let i = 0; i < 5; i++) checkWaveProgress(1.1);
    ok('不会被重复刷出 BOSS', boss === null, 'boss=' + (boss ? 'alive' : 'null'));
  }

  // ---------- 9. 卡牌界面不算伤害（激光不再穿透暂停） ----------
  {
    const ps = withWave();
    const p = ps[0];
    p.laserWeaponTimer = 10; p.x = 300; p.y = 700;
    enemies = [new Enemy('B', 300, 100)];
    const hp0 = enemies[0].hp;
    upgradeCards = ALL_UPGRADES.filter(c => ['speed'].includes(c.id));
    resetUpgradeSel(); upgradeFromWave = true; upgradeState = 'selecting';
    for (let i = 0; i < 25; i++) update(0.02);
    ok('卡牌界面期间激光不结算伤害', enemies[0].hp === hp0, `hp ${hp0} → ${enemies[0].hp}`);
    ok('卡牌界面期间激光计时冻结', near(ps[0].laserWeaponTimer, 10), 'timer=' + ps[0].laserWeaponTimer.toFixed(2));
    upgradeState = 'none'; upgradeCards = [];
  }

  // ---------- 10. 终极技不会在复活后白送 ----------
  {
    const ps = withWave(true);
    const p = ps[0];
    p.energy = 20; keys['KeyC'] = true;
    p.update(0.02);
    ok('按 C 消耗能量触发终极技', p.energy === 0 && p.ultimateTriggered === true, `energy=${p.energy}`);
    p.lives = 1; p.invincibleTimer = 0; p.armor = 0;
    p.takeDamage(5);
    ok('阵亡时清掉未消费的终极技', p.ultimateTriggered === false, 'flag=' + p.ultimateTriggered);
  }

  // ---------- 11. 关卡流转：1 关 → 卡牌 → 2 关 → BOSS2 → VICTORY ----------
  {
    withWave();
    currentLevel = 1; wave = 8; waveEnemiesTotal = 0; waveEnemiesKilled = 0; enemies = [];
    checkWaveProgress(0.1); checkWaveProgress(1.1); checkWaveProgress(1.1);
    // 第 1 关 BOSS 有两阶段：第一下只打掉外壳，需要再补一刀
    boss.takeDamage(999);
    if (boss.alive) { boss.invincibleTimer = 0; boss.takeDamage(999); }
    checkGameEnd(0.1);
    const gotCards = upgradeState === 'selecting' && upgradeCards.length === 4;
    upgradeSel.forEach(s => s.done = true);
    upgradeState = 'confirming'; upgradeConfirmTimer = 0.2;
    checkGameEnd(0.3);
    const toLevel2 = levelTransitioning === true;
    checkGameEnd(3.1);
    ok('第 1 关 BOSS → 卡牌 → 进入第 2 关', gotCards && toLevel2 && currentLevel === 2,
       `cards=${gotCards} transition=${toLevel2} level=${currentLevel}`);

    wave = 8; waveEnemiesTotal = 0; waveEnemiesKilled = 0; enemies = [];
    checkWaveProgress(0.1); checkWaveProgress(1.1); checkWaveProgress(1.1);
    boss.takeDamage(999);
    checkGameEnd(0.1);
    checkGameEnd(2.6);
    ok('第 2 关 BOSS 击杀 → VICTORY', gameState === 'victory', 'gameState=' + gameState);
  }

  // ---------- 12. 重开按钮只绑一次 ----------
  {
    const orig = initGame;
    let n = 0;
    initGame = function (c) { n++; return orig(c); };
    document.getElementById('end-btn').click();
    initGame = orig;
    ok('点一次「重新开始」只初始化一次', n === 1, `initGame 调用 ${n} 次`);
  }

  // ---------- 13. 结束画面保留最后一帧 ----------
  {
    withWave();
    render();                                    // 先画一帧
    const c = document.querySelector('canvas');
    const countNonBlack = () => {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let nb = 0;
      for (let i = 0; i < d.length; i += 4000) if (d[i] || d[i + 1] || d[i + 2]) nb++;
      return nb;
    };
    const before = countNonBlack();
    gameState = 'gameover';
    renderUI();
    const after = countNonBlack();
    ok('GAME OVER 不清空战场画面', after >= before, `non-black ${before} → ${after}`);
    gameState = 'playing';
  }

  // ---------- 14. 调试键默认关闭 ----------
  {
    withWave();
    const lvl = currentLevel;
    keys['Digit2'] = true;
    update(0.02);
    keys['Digit2'] = false;
    ok('调试键 2 默认不生效', currentLevel === lvl, `level=${currentLevel}`);
    keys['Digit1'] = true; update(0.02); keys['Digit1'] = false;
    ok('调试键 1 默认不生效', upgradeState === 'none', 'upgradeState=' + upgradeState);
  }

  // ---------- 汇总 ----------
  const pass = results.filter(r => r.ok).length;
  console.table(results.map(r => ({ 结果: r.ok ? '✅ PASS' : '❌ FAIL', 用例: r.name, 详情: r.detail })));
  console.log(`${pass}/${results.length} 通过`);
  return JSON.stringify({ pass, total: results.length, failed: results.filter(r => !r.ok) });
})();

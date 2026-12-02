/* ============ 引擎：状态 · 渲染 · 两键时序 · 触屏 · 四个通道 ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clone = o => JSON.parse(JSON.stringify(o));
const now = () => performance.now();
const pad2 = n => String(n).padStart(2, '0');

/* 模拟时钟：页面打开时是 14:05，下一场会 14:30 */
const T0 = Date.now();
const SIM = { off: 0 };   // MVP：场景里跳到某个钟点（next.js 的 skipTo）
const simMin = () => 14 * 60 + 5 + SIM.off + Math.floor((Date.now() - T0) / 60000);
const hhmm = m => `${pad2(Math.floor(m / 60) % 24)}:${pad2(m % 60)}`;
const clockTxt = () => hhmm(simMin());
const leftMin = () => Math.max(0, 14 * 60 + 30 - simMin());
const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return s >= 3600 ? `${Math.floor(s / 3600)}:${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)}` : `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`; };

function initState() {
  return {
    power: 'off', lit: false, first: true, posture: 'self',
    stack: [{ id: 'home', p: {} }], ov: null,
    meet: null, lastMeet: null,
    todos: clone(TODOS0), xp: 70, lv: 3, queued: null,
    records: [
      { id: 'r1', type: '纪要', t: '昨天 16:00', title: '周会 · 供应链', lines: ['外壳 CNC 排期待确认。', '电池样品下周到。', '样机节点不变。'] },
      { id: 'r2', type: '闪记', t: '今天 09:12', title: '问一下磁吸环的公差', lines: ['问一下磁吸环的公差。'] },
      { id: 'r3', type: '通话', t: '今天 10:40', title: '陈经理 · 报价', lines: ['报价单今天发邮件。', '起订量下周再谈。'] },
    ],
    remind: null, aiIdx: 0,
    dnd: false, aiAnswer: true, aodOn: true, reduce: false, autoDim: false, night: false, quietCele: true, bri: .8, vol: .6, net: 'Office-5G',
    life: false, wx: 'cloud',
    fresh: false, push: null, pushQ: [], pushLog: {}, ride: null, rideAt: '18:20', lux: false, pet: 'glow', petPrev: null, cards: [], xsay: 0, xi: 0, dockApp: 'focus', cups: 3, cnt: 0, coin: '', garden: 2, music: false, acc2: null, trkAll: false, aiForce: null,
    face: 'std', link: true, batt: 76, deny: {}, nudge: { water: true, sit: true, rain: true }, chats: [{ id: 'c0', q: '明天上午十点提醒我交报销', a: '记住了 · 明天 10:00', t: '昨天 18:02', todo: 'x' }],
    focus: null, boardSeen: false, handed: {}, fill: 2, drift: [0, 0], idle: now(), fuOpen: 0,
  };
}
const S = initState();
function resetState() { const n = initState(); for (const k of Object.keys(S)) delete S[k]; Object.assign(S, n); }

const cur = () => S.stack[S.stack.length - 1];
const obActive = () => S.power === 'on' && cur().id === 'ob';
const inCall = () => S.ov && S.ov.id === 'call' && S.ov.phase !== 'sum';
const isSilent = () => !!S.meet || inCall() || S.dnd || S.night;

/* ---------- 渲染 ---------- */
let dev, glass, host;
function mount() {
  dev = $('#dev'); glass = $('#glass'); host = $('#host');
  host.innerHTML = '<div class="os" id="os"><div class="lay" id="scrL"></div><div class="lay" id="banL"></div><div class="lay" id="curL"></div><div class="lay" id="ovL"></div><div class="lay" id="fxL"></div><div class="lay" id="tsL"></div></div>';
}
function screenHTML() {
  if (S.power === 'off') return '';
  if (S.power === 'boot') return SCR.boot();
  if (S.power === 'down') return SCR.down();
  if (S.posture === 'out') return SCR.outBoard();
  if (!S.lit) return SCR.aod();
  if (S.posture === 'dock') return SCR.dock();
  const t = cur();
  if (t.id === 'home' && S.posture === 'up') return SCR.faceup();
  if (t.id === 'home' && S.life) return SCR.life();
  return (SCR[t.id] || SCR.home)(t.p || {});
}
let RENDER_LATE = false;   // 拖主页面板时来的 render('')：等松手、面板落定再画
function render(anim = 'a-fade') {
  if (anim === '' && typeof G !== 'undefined' && G && G.shd) { RENDER_LATE = true; return; }
  const os = $('#os');
  os.classList.toggle('rm', S.reduce);
  $('#scrL').style.filter = S.bri < .99 ? `brightness(${(.35 + .65 * S.bri).toFixed(2)})` : '';
  const cv = cvNow();   // 画布里改过这一屏 → 用画布那一版
  const keepL = anim === '' ? ($('#scrL .list') || {}).scrollTop || 0 : 0, keepR = anim === '' ? ($('#scrL .rail') || { scrollLeft: -1 }).scrollLeft : -1;
  $('#scrL').innerHTML = `<div class="scr ${S.reduce ? '' : anim}">${cv && cv.scr != null ? cv.scr : screenHTML()}</div>`;
  if (keepL) { const l = $('#scrL .list'); if (l) l.scrollTop = keepL; }
  { const r = $('#scrL .rail'); if (r) r.scrollLeft = keepR >= 0 ? keepR : (S.xi || 0) * RAIL_W; }
  if (typeof sheetAfter === 'function') sheetAfter();
  renderBan(); renderOv(); syncChrome(); afterRender(); panelSync();
}
function renderBan() {
  const show = S.power === 'on' && S.meet && S.lit && !S.ov && S.posture !== 'out' && S.posture !== 'dock' && cur().id !== 'meet'
    && !(cur().id === 'home' && !S.life && hv() === 'chat');   // 主页上录音只亮一枚红点（v4.js 的 .hm-rec），不压一条顶条
  $('#banL').innerHTML = show ? `<div class="ban" data-a="goMeet"><i></i>录音中 <span data-mt>${mmss(now() - S.meet.t0)}</span></div>` : '';
}
function renderOv() {
  const cv = S.ov && S.power === 'on' ? cvNow() : null;
  $('#ovL').innerHTML = S.ov && S.power === 'on' ? (cv && cv.ov != null ? cv.ov : OV[S.ov.id] ? OV[S.ov.id](S.ov) : '') : '';
  curSync();
}
/* 画布同步过来的屏（panel.js 维护）；单独打开原型、或画布没改过时返回 null */
function cvNow() { return typeof cvFor === 'function' ? cvFor() : null; }
function setOv(o) { S.ov = o; renderOv(); renderBan(); syncChrome(); panelSync(); }
function closeOv(quiet) {
  if (!S.ov) return;
  const was = S.ov; S.ov = null;
  if (was.id === 'ai' && !was.wasLit && S.posture !== 'out') S.lit = false;
  if (was.id === 'ai' && !was.wasLit) render('a-fade'); else { renderOv(); renderBan(); syncChrome(); panelSync(); }
  if (!quiet && was.id === 'say' && S.remind) { S.remind.stage = 'dot'; if (cur().id === 'home') render('a-fade'); }
}
function ovT(fn, ms) { const tok = S.ov; return setTimeout(() => { if (S.ov === tok && S.power === 'on') fn(); }, ms); }
function scrT(fn, ms) { const tok = cur(); return setTimeout(() => { if (cur() === tok && S.power === 'on') fn(); }, ms); }

/* 导航：push / pop / 回主页。圆键单击一步一步退，最后停在当前模式自己的首页（工作 = 主页，探索 = 探索首页），不会跨模式 */
function go(id, p = {}, anim = 'a-push') { S.stack.push({ id, p }); render(anim); }
function replaceTop(id, p = {}, anim = 'a-fade') { S.stack[S.stack.length - 1] = { id, p }; render(anim); }
function goHome(anim = 'a-up') { S.stack = [{ id: 'home', p: {} }]; render(anim); }
const atRoot = () => { const t = S.life ? '已在探索首页' : '已在主页'; buzz('edge', t); toast(t); };
function back() {
  if (S.ov) { closeOv(); return; }
  if (cur().id === 'home' && hv() === 'chat' && sheet() !== 'mid') return sheetTo('mid', '返回 · 回到两句');   // 主页面板：展开 / 收起时，圆键单击先回到平时
  if (S.stack.length > 1) { buzz('tick', '返回'); const a = S.stack.pop(), b = cur(); render(TAB_IDS.includes(a.id) && TAB_IDS.includes(b.id) ? 'a-fade' : 'a-pop'); return; }
  atRoot();
}

/* ---------- 四个通道：屏幕 · 导光 · 振动 · 声音 ---------- */
/* 振动：每动一下都振，按功能场景分 12 种（设计说明「振动」一节有同一张表）。
   点按 / 切页 / 返回 = 轻点；展开收起 = 柔振；拖过能松手的那条线 = 到位；开始 = 两下；结束 / 发送 = 一下中振；
   办成 = 一短一长；调条件 = 两下极轻；换模式（撕下这一页）= 由弱到强一串再落地；到头 / 不行 = 两下很弱；来电 = 节奏长振；开关机 = 长振；取消区 = 持续弱振。 */
const HAP = { tick: '轻点 · 一下极短', soft: '柔振 · 由弱到强一下', detent: '到位 · 一下清脆', start: '开始 · 两下短振', end: '结束 · 一下中振', done: '办成 · 一短一长',
  step: '调节 · 两下极轻', tear: '撕下 · 由弱到强一串再落地', edge: '到头 · 两下很弱', ring: '来电 · 有节奏的长振', long: '长振', cancel: '取消区 · 持续弱振' };
const HZ = { n: 0 };   // 每振一次 +1：点按如果动作自己没振，补一下默认的
/* 点屏幕上的东西：动作自己没振的，按场景补一下 */
const HZ_TAP = { soft: ['pushYes', 'pushOpen', 'chatOpen', 'chatClose', 'closeOv', 'qsPage', 'tg', 'tact', 'fuOpen', 'rideOpen', 'fullText', 'goMeet', 'bd', 'bg', 'bf', 'recd', 'recc', 'app', 'labApp', 'xmini', 'xgo', 'ev'],
  done: ['rideGo', 'codeDone', 'bdTodo', 'toTodo', 'callTodo', 'aiPkgTodo', 'aiOpenTodo', 'handoff', 'actHand', 'addCal', 'toLark', 'netPick', 'btRepair', 'skinPick', 'sayGo'],
  step: ['pchip', 'slide', 'ccLvl', 'cnt', 'cnt0', 'cup', 'water', 'coin', 'setT', 'tday', 'dockApp', 'rmt', 'btab'],
  start: ['meetStart', 'focusToggle', 'simCall', 'trySay', 'feedAsk', 'skinGen', 'xmk'],
  edge: ['pushNo', 'rideCancel', 'trySkip', 'btOff', 'callRej', 'skipGen', 'undoStop'] };
const HZ_OF = Object.fromEntries(Object.entries(HZ_TAP).flatMap(([k, L]) => L.map(a => [a, k])));
function chan(c, text, ms = 1400) {
  const el = $(`#chan [data-c="${c}"]`); if (!el) return;
  el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), ms);
  if (text) $('#chanT').textContent = text;
}
function buzz(kind, why) {
  HZ.n++;
  dev.className = dev.className.replace(/\s*\bh-\w+/g, ''); dev.classList.remove('buzz'); void dev.offsetWidth; dev.classList.add('buzz', 'h-' + kind);
  chan('hap', `振动：${HAP[kind] || kind}${why ? ' · ' + why : ''}`);
}
function syncChrome() {
  const kL = $('#kL'), kR = $('#kR');
  kL.classList.toggle('rec', !!S.meet && S.power === 'on');
  const aiOn = S.ov && S.ov.id === 'ai' && S.ov.phase !== 'result';
  kR.classList.toggle('ai', false);
  { const kA = $('#kA'); if (kA) kA.classList.toggle('ai', !!aiOn); }
  { const w = $('#ledW'), y = $('#ledY'); if (w) w.classList.toggle('on', !!aiOn && S.power === 'on'); if (y) y.classList.toggle('on', !!S.meet && S.power === 'on'); }   // 屏幕上方两颗灯：白 = AI 在听，黄 = 录音中
  const pw = S.power === 'boot' || S.power === 'down';
  kL.classList.toggle('pw', pw);
  $('#chan [data-c="led"]').classList.toggle('hold', !!S.meet || !!aiOn || pw);
  const os = $('#scrL'); if (os) os.classList.toggle('qs-open', !!(S.ov && S.ov.id === 'tg') && S.power === 'on');
}
/* 11-11：背夹屏幕上不再弹「发生了什么」的小提示条——每次点按的反馈是振动和屏幕本身的变化；
   这句话只写到原型旁边「屏幕」那一栏，给看原型的人知道发生了什么，不出现在背夹上。 */
function toast(msg, ms = 1500) { chan('scr', '（不在屏幕上显示）' + msg, Math.max(ms, 1600)); }

/* ---------- 电源与屏幕 ---------- */
async function powerOn() {
  S.power = 'boot'; S.lit = true; S.ov = null; render('a-fade');
  chan('scr', '屏幕：开机动画 2.6 秒 · 光点 → 字标 → 公仔落下', 2600); chan('led', '导光：长条键红线白色呼吸', 2600);
  await sleep(2700);
  if (S.power !== 'boot') return;
  S.power = 'on';
  if (S.first) S.stack = [{ id: 'ob', p: { i: 0 } }];
  else { S.stack = [{ id: 'home', p: {} }]; pushSeed(); }
  render('a-fade');
}
async function powerOff() {
  if (S.meet) { saveMeet(); toast('录音已保存'); await sleep(900); }
  S.ov = null; S.power = 'down'; S.lit = true; render('a-fade');
  await sleep(1600);
  if (S.power !== 'down') return;
  S.power = 'off'; S.lit = false; S.stack = [{ id: 'home', p: {} }]; S.focus = null; render('a-fade');
  chan('scr', '屏幕：关机');
}
async function reboot() { toast('强制重启'); buzz('long', '两键同按 10 秒'); S.meet = null; await powerOff(); await sleep(500); powerOn(); }
function wake() { buzz('tick', '亮屏'); S.lit = true; S.idle = now(); const home = typeof wakeHome === 'function' && wakeHome(); render('a-wake'); chan('scr', home ? ('屏幕：亮屏 → 主页收起那一档（表盘），有事在底下那枚胶囊里') : '屏幕：亮屏，回到熄屏前那一页'); }
function sleepScreen() {
  if (S.ov && S.ov.id !== 'call') S.ov = null;
  S.lit = false; render('a-fade');
  chan('scr', S.aodOn ? '屏幕：熄屏 → 常显（点亮 1–5%）' : '屏幕：熄屏');
}

/* ---------- 两键时序 ---------- */
const K = { L: { down: false, t0: 0, st: 0 }, R: { down: false, t0: 0, st: 0 }, A: { down: false, t0: 0, st: 0 }, combo: false, comboFired: false, forceFired: false, last: { k: null, dt: 0, at: 0 } };
let raf = 0;
function kDown(k) {
  const s = K[k]; if (s.down) return;
  s.down = true; s.t0 = now(); s.st = 0; S.idle = now();
  $('#k' + k).classList.add('down');
  if (K.L.down && K.R.down) {
    K.combo = true; K.comboFired = false; K.forceFired = false; clearHoldFx();
    if (S.ov && S.ov.id === 'ai' && S.ov.phase === 'listen') closeOv(true);
    chan('hap', '两个键一起按住 2 秒：开机 / 关机（关机先确认）；继续按满 10 秒 = 强制重启');
  }
  if (!raf) raf = requestAnimationFrame(loop);
}
function kUp(k) {
  const s = K[k]; if (!s.down) return;
  s.down = false; const dt = now() - s.t0; S.idle = now();
  $('#k' + k).classList.remove('down');
  K.last = { k, dt, at: now() };
  if (K.combo) { if (!K.L.down && !K.R.down) K.combo = false; return; }
  if (k === 'L') relL(dt, s.st); else if (k === 'R') relR(dt, s.st); else relA(dt, s.st);
}
function loop() {
  raf = 0; const t = now();
  if (K.combo && K.L.down && K.R.down) {
    const held = t - Math.max(K.L.t0, K.R.t0);
    if (!K.comboFired) {
      if (held >= 2000) {
        K.comboFired = true; clearHoldFx();
        if (S.power === 'off') { buzz('long', '开机'); powerOn(); }
        else if (S.power === 'on') { buzz('soft', '关机确认'); setOv({ id: 'pwr' }); }
      } else {
        holdFx('pw', held / 2000, S.power === 'off' ? '继续按住 · 开机' : '继续按住 · 关机确认', '');
      }
    } else if (S.power === 'on' && held > 10000 && !K.forceFired) {
      K.forceFired = true; reboot();
    }
  } else {
    if (K.L.down && !K.combo) holdL(t - K.L.t0);
    if (K.R.down && !K.combo) holdR(t - K.R.t0);
  }
  if (K.A.down) holdA(t - K.A.t0);
  timelineSync(t);
  if (K.L.down || K.R.down || K.A.down) raf = requestAnimationFrame(loop);
}

/* 长条键：1 秒 = 录音就绪，3 秒 = 进入取消区；开 / 关机改成「两个键一起按住 2 秒」。录音在松开时才生效 */
function holdL(dt) {
  const s = K.L;
  if (S.power === 'off') return;   // 关机时：开机 = 两个键一起按 2 秒，单按长条键不响应（防口袋误开）
  if (S.power !== 'on' || s.st >= 3) return;
  const call = inCall(), live = !!S.meet;
  const what = obActive() ? '演示录音' : live ? '结束录音' : '开始录音';
  if (dt >= 250 && dt < 1000) { if (!call) holdFx('rec', dt / 1000, `继续按住 · ${what}`, ''); }
  if (dt >= 1000 && s.st < 1) { s.st = 1; if (!call) buzz('tick', `松开${what}`); }
  if (dt >= 1000 && dt < 3000) {
    if (call) holdFx('grey', (dt - 1000) / 4000, '继续按住 · 取消', '通话中不开录音');
    else holdFx('rec', 1, `松开 · ${what}`, '继续按住 → 取消区');
  }
  if (dt >= 3000 && s.st < 2) { s.st = 2; buzz('start', '进入取消区'); }
  if (dt >= 3000 && s.st < 3) holdFx('grey', Math.min(1, (dt - 3000) / 2000), '松开 = 取消', '关机：两个键一起按 2 秒');
  if (dt >= 5000 && s.st < 3) { s.st = 3; buzz('tick', '松开取消'); }
}
function relL(dt, st) {
  clearHoldFx();
  if (st >= 3 || S.power !== 'on') return;
  if (dt < 1000) return shortL();
  if (dt < 3000) {
    if (inCall()) { toast('通话中，按住不开录音'); return; }
    if (obActive()) return obLearnedL();
    if (S.ov && S.ov.id === 'ai') closeOv(true);
    return S.meet ? stopMeet() : startMeet();
  }
  toast('已取消'); chan('hap', '振动：无 · 松开在取消区，什么都不发生');
}
function mainAction() {
  if (inCall() && S.ov.phase === 'ring') return { lb: '静音铃声', run: callMute };
  if (inCall()) return { lb: '—', run: () => toast('AI 代接中') };
  if (S.meet) return { lb: '标记重点', run: () => markMeet() };
  if (S.lit && S.posture === 'self' && cur().id === 'selfie' && !S.ov) return { lb: '快门', run: shutter };
  return null;
}
function shortL() {
  const a = mainAction();
  if (S.meet && a && !inCall()) return a.run();
  if (!S.lit && S.posture !== 'out') return wake();
  if (typeof okKey === 'function' && okKey()) return;   // MVP：左键 ✓ = 眼前这张卡的主按钮（next.js）
  if (S.posture === 'out') { chan('scr', '屏幕：朝外不亮屏（防误触、防泄露）'); return; }
  if (a) return a.run();
  if (S.deny.palm) return sleepScreen();   // 盖住识别不通时的兜底：长条键短按恢复成熄屏
  toast('盖住屏幕 = 熄屏'); chan('scr', '长条键短按不再熄屏：熄屏用手掌盖一下屏幕（背夹和底座都一样）', 2400);
}

/* 圆键：0.5 秒内松开 = 单击（返回）；按住 ≥ 0.5 秒 = AI 助理，松开发送 */
function holdR(dt) {}   // MVP：右键按住什么都不做（AI 在侧边 AI 键）
function relR(dt, st) {
  clearHoldFx();
  if (S.power !== 'on') return;
  if (dt >= 1500) return;
  if (inCall()) { toast('来电中圆键不响应，防误挂'); chan('hap', '振动：无 · 防误挂'); return; }
  if (!S.lit && S.posture !== 'out') return wake();
  if (S.posture === 'out') return;
  if (S.ov && S.ov.id === 'tg' && S.ov.page) { S.ov.page = null; renderOv(); panelSync(); return; }
  if (S.ov) return closeOv();
  if (obActive()) return obPrev();
  if (S.posture === 'dock') { toast('底座上只有这一页'); return; }
  back();
}

/* 侧边 AI 键（MVP）：按住 ≥ 0.5 秒 = AI 在听，松开发送；短按只提示 */
function holdA(dt) {
  const s = K.A;
  if (S.power !== 'on' || inCall() || !S.lit && S.posture === 'out') return;
  if (typeof aiKeyOk === 'function' && !aiKeyOk()) return;
  if (dt >= 200 && dt < 500 && s.st < 1) holdFx('ai', (dt - 200) / 300);
  if (dt >= 500 && s.st < 1) { s.st = 1; clearHoldFx(); aiStart(); }
  if (dt >= 60000 && s.st < 2) { s.st = 2; aiRelease(dt); }
}
function relA(dt, st) {
  clearHoldFx();
  if (S.power !== 'on' || st >= 2) return;
  if (S.ov && S.ov.id === 'ai' && S.ov.phase === 'listen') return aiRelease(dt);
  if (typeof aiKeyOk === 'function' && !aiKeyOk()) return;
  if (dt < 500) { if (!S.lit) return wake(); buzz('tick', 'AI 键'); toast('按住 AI 键说话'); }
}

/* 按住时屏幕上的提示：长条键的环从左下长出，圆键的光从右下长出 */
function holdFx(kind, p, lb = '', sub = '') {
  const fx = $('#fxL'); if (!fx) return;
  if (kind === 'ai') {
    let g = fx.querySelector('.pre');
    if (!g) { fx.innerHTML = '<div class="aiw pre"><b></b></div>'; g = fx.querySelector('.pre'); }
    g.style.opacity = Math.min(1, p) * .7; return;
  }
  let el = fx.querySelector('.hold');
  if (!el) { fx.innerHTML = '<div class="holdbg"></div><div class="glowL"></div><div class="hold"><div class="ring"></div><div class="lb"><span></span><small></small></div></div>'; el = fx.querySelector('.hold'); }
  el.className = 'hold ' + (kind === 'grey' ? 'grey' : kind === 'pw' ? 'pw' : '');
  const r = el.querySelector('.ring');
  r.style.setProperty('--p', Math.max(0, Math.min(1, p)));
  r.style.setProperty('--c', kind === 'rec' ? 'var(--a)' : kind === 'grey' ? '#6E6A62' : '#EDEAE2');
  el.querySelector('.lb span').textContent = lb; el.querySelector('.lb small').textContent = sub;
  fx.querySelector('.glowL').style.opacity = kind === 'rec' ? 1 : .25;
}
function clearHoldFx() { const fx = $('#fxL'); if (fx) fx.innerHTML = ''; }

/* ---------- 触屏：点 · 左缘右滑返回 · 底边上推 · 顶边下拉 ---------- */
let G = null, lastDrag = 0;
const scaleNow = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s')) || .7;
function bindTouch() {
  glass.addEventListener('pointerdown', e => {
    if (S.power !== 'on') return;
    const r = glass.getBoundingClientRect(), s = scaleNow();
    let lst = e.target.closest('.list'); const rl = e.target.closest('.rail'), y = (e.clientY - r.top) / s;
    const dk = S.lit && !S.ov && S.posture === 'self' ? e.target.closest('[data-deck]') : null;   // （卡片叠 / 一句话方案）那叠卡：左右滑换一件
    /* 主页面板（对话方案）：平时 / 收起时上下拖动面板（顶边 70px 留给控制中心、菜单栏除外）；展开时历史列表照常滚，别处拖动才动面板。
       11-12：手指落在面板上面（时间那一块）时，往上拉照样拉高面板，往下拉 = 控制中心——和探索模式一样「从上面往下拉就出控制中心」；
       落在面板上往下拉才是收起。原来时间那一块往下拉也算收起，工作模式里很难拉出控制中心。 */
    let sh = null; const hx = S.lit && !S.ov && S.posture === 'self' && !S.life && cur().id === 'home' && hv() === 'chat' ? $('#host .hc.hsx') : null;
    if (hx && !e.target.closest('.tbar')) {
      if (sheet() === 'max' && y >= 70) lst = hx.querySelector('.hs');   // 展开：整段对话一起滚；只有顶上的小横条那一截能把面板往下拖
      else if (sheet() === 'max' || y >= 70) {
        if (!hx.dataset.mid) hx.dataset.mid = shMid(hx);
        sh = { h: hx, mode: sheet(), st0: sheet() === 'max' ? 0 : sheet() === 'min' ? SH_MIN : +hx.dataset.mid };
        if (sheet() !== 'max' && y < sh.st0) sh.above = true;   // 落在面板上面：先看往哪拉
      }
    }
    if (hx && sheet() !== 'max' && lst && lst.classList.contains('hs-l')) lst = null;   // 平时 / 收起时历史列表不滚
    G = { x: (e.clientX - r.left) / s, y, cx: e.clientX, cy: e.clientY, moved: false, lst, st: lst ? lst.scrollTop : 0, rl, rs: rl ? rl.scrollLeft : 0, dk, sh };
    S.idle = now();
    const lp = S.lit && !S.ov && S.posture === 'self' && e.target.closest('[data-lp]');
    if (lp) { const g0 = G; G.lpT = setTimeout(() => { if (G === g0 && !g0.moved) { g0.lpFired = true; lastDrag = now(); longPress(lp); } }, 600); }
  });
  window.addEventListener('pointermove', e => {
    if (!G) return;
    if (Math.hypot(e.clientX - G.cx, e.clientY - G.cy) > 10) { G.moved = true; clearTimeout(G.lpT); }
    if (G.lst && G.moved && S.posture !== 'up') G.lst.scrollTop = G.st - (e.clientY - G.cy) / scaleNow();
    if (G.sh && G.sh.above && !G.shd && G.moved && e.clientY - G.cy > 0 && Math.abs(e.clientY - G.cy) > Math.abs(e.clientX - G.cx)) { G.sh = null; G.pull = true; }   // 从面板上面往下拉：不动面板，松手出控制中心
    if (G.sh && G.moved && !G.dkd && (G.shd || Math.abs(e.clientY - G.cy) > Math.abs(e.clientX - G.cx))) {   // 面板上沿 1:1 跟手，超出两头有阻尼
      const dy = (e.clientY - G.cy) / scaleNow(), h = G.sh.h; let st = G.sh.st0 + dy;
      if (st < 0) st = st * .3; if (st > SH_MIN) st = SH_MIN + (st - SH_MIN) * .3;
      if (h.isConnected) { h.classList.remove('snap'); h.classList.add('drag'); shVars(h, st); }
      const t = shTarget(G.sh.mode, dy); if (G.shd && t !== G.sh.t) buzz('detent', { max: '松手 · 展开成完整对话', mid: '松手 · 回到两句', min: '松手 · 收到底部' }[t]); G.sh.t = t;
      G.shd = true;
    }
    if (G.dk && G.moved && !G.shd && (G.dkd || Math.abs(e.clientX - G.cx) > Math.abs(e.clientY - G.cy))) {
      const c = G.dk.querySelector('[data-card]'), dx = (e.clientX - G.cx) / scaleNow();
      if (c) { c.classList.remove('back'); c.classList.add('drag'); c.style.transform = `translateX(${dx}px) rotate(${(dx / 40).toFixed(2)}deg)`; }
      G.dkd = true;
    }
    if (G.rl && G.moved && Math.abs(e.clientX - G.cx) > Math.abs(e.clientY - G.cy)) { G.rl.classList.add('drag'); G.rl.scrollLeft = G.rs - (e.clientX - G.cx) / scaleNow(); G.railed = true; }
    if (G.moved && CUR.on && !CUR.busy && S.ov && S.ov.id === 'tg' && !S.ov.page) { const dy = (e.clientY - G.cy) / scaleNow(); if (dy > 0 || G.cur != null) { G.cur = Math.max(0, dy); curSet(Math.min(600, CUR.y0 + G.cur), false); if ((G.cur > 110) !== !!G.curPast) { G.curPast = G.cur > 110; if (G.curPast) buzz('detent', '拖过了 · 松手就撕下'); } } }
  });
  window.addEventListener('pointerup', e => {
    if (!G) return; const g = G; G = null; clearTimeout(g.lpT);
    if (g.railed) { lastDrag = now(); railSnap(g.rl); return; }
    if (g.shd) {   // 松手：弹到最近一档（同一个画面，不重新渲染）
      lastDrag = now(); const t = shTarget(g.sh.mode, (e.clientY - g.cy) / scaleNow());
      if (g.sh.h.isConnected) sheetTo(t); else { S.sheet = t; render(''); }
      if (RENDER_LATE) setTimeout(() => { if (!G && RENDER_LATE) { RENDER_LATE = false; render(''); } }, 460);
      return;
    }
    if (g.dkd) {
      lastDrag = now(); const dx = (e.clientX - g.cx) / scaleNow(), c = g.dk.querySelector('[data-card]');
      if (Math.abs(dx) > 70 && deckList().length > 1) { chan('scr', dx < 0 ? '触屏：卡片左滑 = 下一件' : '触屏：卡片右滑 = 上一件'); return ACT.deck(dx < 0 ? 1 : -1); }
      if (c) { c.classList.remove('drag'); c.classList.add('back'); c.style.transform = ''; }
      if (Math.abs(dx) > 70) { buzz('edge', '只有这一件'); toast('现在只有这一件要你决定'); }
      return;
    }
    if (g.cur != null && g.cur > 0) { lastDrag = now(); if (g.cur > 110) curGo(); else curSet(CUR.y0, true); return; }
    if (g.lpFired) { lastDrag = now(); return; }
    if (!g.moved) return;
    lastDrag = now();
    const s = scaleNow(); gesture(g, (e.clientX - g.cx) / s, (e.clientY - g.cy) / s);
  });
  host.addEventListener('click', e => {
    if (now() - lastDrag < 80) return;
    if (S.power !== 'on') return;
    S.idle = now();
    if (S.posture === 'out') { toast('朝外 · 触摸已锁定'); chan('scr', '屏幕：朝外锁触摸，只有两个实体键有效'); return; }
    if (!S.lit) { wake(); return; }
    const el = e.target.closest('[data-a]');
    if (el) { const a = el.dataset.a, f = ACT[a]; if (f) { const n0 = HZ.n; f(el.dataset.v, el, e); if (HZ.n === n0) buzz(HZ_OF[a] || 'tick', (el.textContent || '').trim().slice(0, 10) || '点按'); } return; }
    if (S.meet && cur().id === 'meet' && !S.ov && S.posture === 'self') markMeet(e);
  });
}
function gesture(g, dx, dy) {
  if (S.posture === 'out' || S.posture === 'dock' || !S.lit || inCall()) return;
  if (S.posture === 'up') { toast('扣桌时只响应点'); return; }
  if (!S.ov && !S.life && S.posture === 'self' && !g.rl && !g.dkd && !(cur().id === 'home' && sheet() === 'max') && TAB_IDS.includes(cur().id) && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.3) return ACT.tabSwipe(dx < 0 ? 1 : -1);   // 菜单栏的几页之间左右划
  if (g.x < 56 && dx > 70 && Math.abs(dy) < dx && !g.rl) { chan('scr', '触屏：左缘右滑 = 返回'); return S.ov ? closeOv() : obActive() ? obPrev() : back(); }
  if (g.y > 520 && dy < -70) { chan('scr', '触屏：底边上推'); return swipeUp(); }
  if (S.ov && S.ov.id === 'tg' && dy < -60) return closeOv();
  if ((g.y < 70 || g.pull) && dy > 70 && !obActive()) return pullDown();
}
function longPress(el) {
  const v = el.dataset.lp, n = el.dataset.n || '';
  if (v === 'face') { if (cur().id === 'home' && sheet() === 'min') { buzz('long', '长按 · 换表盘'); ACT.facePick(); } return; }   // 收起档长按时钟 = 换表盘
  const icon = (APPS.flatMap(g => g.items).find(t => t[3] === v) || [])[0];
  buzz('tick', '长按 · 管理'); setOv({ id: 'lp', v, n, icon }); chan('scr', '长按 0.6 秒：管理菜单（打开 / 放到首屏 / 详情）');
}
function swipeUp() {
  if (S.ov) closeOv(true);
  if (obActive()) return;
  if (S.stack.length === 1) return atRoot();
  buzz('tick', '回主页'); goHome('a-up');
}

/* ---------- 顶边下拉两级：一级 = 快捷设置，二级 = 生活模式 ⇄ 工作首屏 ---------- */
function pullDown() {
  if (inCall() || obActive()) return;
  if (S.ov && S.ov.id === 'tg') { if (S.ov.page) { S.ov.page = null; renderOv(); } return curGo(); }
  if (S.ov) closeOv(true);
  buzz('soft', '下拉 · 控制中心');
  setOv({ id: 'tg', page: null });
  chan('scr', `顶边下拉 · 一级：控制中心——一排四个圆键，点「${S.life ? '工作' : '探索'}模式」或抓着面板再往下拉 = ${S.life ? '回到工作模式' : '去探索模式'}`, 2600);
}
/* ---------- 往下撕：像撕日历的一页 ----------
   一级下拉打开控制中心时，另一个模式的首屏已经垫在最底下（#curL 在主页和面板下面）。
   抓着面板往下拉：当前这一页（主页 + 面板）跟着手往下走、右边先掉（绕左上角转），上沿是一道锯齿撕口，底下的另一个模式慢慢亮起来；
   拉过 110px 松手 = 这一页掉下去，正好落在另一个模式上；没拉够弹回。 */
const TG_H = 446, RAIL_W = 282;   // TG_H：控制中心的高度
const CUR = { on: false, busy: false, y: 0, y0: 0 };
function otherHomeHTML() {
  const keep = [S.life, S.stack, S.ov]; let h = '';
  S.life = !S.life; S.stack = [{ id: 'home', p: {} }]; S.ov = null;
  try { h = S.life ? SCR.life() : SCR.home(); } finally { [S.life, S.stack, S.ov] = keep; }
  return h;
}
function curHTML() { return `<div class="cur2 ${!S.life ? 'x' : 'w'}"><div class="scr">${otherHomeHTML()}</div></div>`; }
function tearClear() { const os = $('#os'); if (os) { os.classList.remove('tearing', 'tanim', 'toff'); os.style.removeProperty('--td'); os.style.removeProperty('--tp'); } }
function curSync() {
  const L = $('#curL'); if (!L || CUR.busy) return;
  const want = S.power === 'on' && S.ov && S.ov.id === 'tg' && !S.ov.page;
  if (want && !CUR.on) { L.innerHTML = curHTML(); CUR.on = true; CUR.y = CUR.y0 = 0; }
  else if (!want && CUR.on) { L.innerHTML = ''; CUR.on = false; tearClear(); }
}
function curSet(y, anim) {
  const os = $('#os'); if (!os) return;
  CUR.y = y;
  os.classList.toggle('tanim', !!anim);
  if (y > 0) os.classList.add('tearing');
  os.style.setProperty('--td', y + 'px'); os.style.setProperty('--tp', Math.max(0, Math.min(1, y / 320)).toFixed(3));
  if (anim && y === 0) setTimeout(() => { if (CUR.y === 0 && !CUR.busy) os.classList.remove('tearing', 'tanim'); }, 360);
}
function curGo() {
  if (CUR.busy || S.power !== 'on') return;
  const L = $('#curL'), os = $('#os'), to = !S.life, ms = S.reduce ? 0 : 460;
  if (!CUR.on) { L.innerHTML = curHTML(); CUR.on = true; }
  CUR.busy = true;
  os.classList.add('tearing'); void os.offsetWidth;
  os.classList.add('tanim', 'toff'); os.style.setProperty('--td', '660px'); os.style.setProperty('--tp', '1');
  buzz('tear', to ? '撕下来 · 去探索模式' : '撕下来 · 回工作模式');
  chan('scr', '往下撕：这一页像日历一样被撕下来掉下去，底下就是' + (to ? '探索模式' : '工作模式'), 2600);
  setTimeout(() => {
    S.life = to; S.stack = [{ id: 'home', p: {} }]; S.lit = true; S.ov = null; S.lifeSay = null;
    CUR.busy = false; CUR.on = false; L.innerHTML = ''; tearClear(); render('');
    const p = $('#host .hm-pet, #host .xp-pet'); if (p) { p.classList.add('drop'); setTimeout(() => p.classList.remove('drop'), 800); }
  }, ms + 40);
}
function toggleLife() { curGo(); }
function railSnap(rl) {
  if (!rl) return; rl.classList.remove('drag');
  const n = rl.querySelectorAll('.xk').length, i = Math.max(0, Math.min(n - 1, Math.round(rl.scrollLeft / RAIL_W)));
  buzz(i !== S.xi ? 'tick' : 'edge', i !== S.xi ? '翻到下一张卡' : '到头了');   // 卡片栏每翻一张振一下，翻不动了两下很弱
  S.xi = i; rl.scrollTo({ left: i * RAIL_W, behavior: S.reduce ? 'auto' : 'smooth' });
  $$('#host .xp-dots i').forEach((d, j) => d.classList.toggle('on', j === i));
}
/* 熄屏：手掌盖住屏幕（背夹、底座都一样）。来电响铃时盖住 = 静音 */
function palmCover() {
  if (S.power !== 'on') return;
  const hand = $('#hand'); if (hand) { hand.classList.remove('on'); void hand.offsetWidth; hand.classList.add('on'); }
  if (S.deny.palm) { chan('scr', '盖住识别没开通：没有反应，改用长条键短按熄屏', 2600); return; }
  if (inCall() && S.ov.phase === 'ring') { callMute(); toast('盖住 = 静音铃声'); return; }
  if (inCall()) return;
  if (!S.lit || S.posture === 'out') { chan('scr', '已经是熄屏'); return; }
  const ts = $('#tsL'); ts.insertAdjacentHTML('beforeend', '<div class="palm"><i></i></div>');
  buzz('soft', '盖住 · 熄屏'); chan('scr', '手掌盖住屏幕约 0.4 秒：从四周暗下去，进入常显', 2400);
  setTimeout(() => { ts.querySelectorAll('.palm').forEach(x => x.remove()); if (S.power === 'on') sleepScreen(); }, S.reduce ? 0 : 520);
}

/* ---------- 心跳：时钟、计时、常显位移、专注、自动回落 ---------- */
function tick() {
  const t = now();
  if (K.L.down || K.R.down) { cancelAnimationFrame(raf); raf = 0; loop(); }   // 页面在后台时 rAF 不跑，用心跳兜底，长按照样计时
  $$('#host [data-clock]').forEach(e => e.textContent = clockTxt());
  if (typeof faceTick === 'function') faceTick();
  $$('#host [data-left]').forEach(e => e.textContent = leftMin());
  if (S.meet) {
    const el = t - S.meet.t0;
    $$('#host [data-mt]').forEach(e => e.textContent = mmss(el));
    const tl = $('#host [data-tl]'); if (tl) tl.innerHTML = tlHTML();
    const lv = $('#host [data-live]'); if (lv) { const i = Math.floor(el / 4000) % LIVE_LINES.length; if (lv._i !== i) { lv._i = i; lv.innerHTML = `<b>${LIVE_LINES[i]}</b>`; } }
  }
  if (S.ov && S.ov.id === 'ai' && S.ov.phase === 'listen') {
    const e = $('#host [data-ai-say]'); if (e) { const say = AI_SAMPLES[S.ov.k].say; const n = Math.min(say.length, Math.floor((t - S.ov.t0) / 120)); e.innerHTML = say.slice(0, n) + '<span class="cur"></span>'; }
  }
  focusTick(t); callTick(t);
  if (S.power === 'on' && !S.lit && S.posture !== 'out') {
    const a = $('#host .aod'); if (a && (!a._t || t - a._t > 6000)) { a._t = t; S.drift = [Math.round(Math.random() * 8 - 4), Math.round(Math.random() * 8 - 4)]; a.style.transform = `translate(${S.drift[0]}px,${S.drift[1]}px)`; }
  }
  if (S.autoDim && S.power === 'on' && S.lit && !S.ov && !K.L.down && !K.R.down && S.posture === 'self' && t - S.idle > (cur().id === 'home' ? 10000 : 20000) && !obActive() && !['meet', 'selfie', 'focus'].includes(cur().id)) {
    S.idle = t; sleepScreen(); chan('scr', '屏幕：一段时间没操作，自动回落到常显');
  }
}

/* ---------- 姿态 ---------- */
function setPosture(p) {
  if (S.posture === p) return;
  const prev = S.posture; S.posture = p;
  applyPostureChrome();
  if (S.power === 'on') {
    if (S.ov && S.ov.id !== 'call') S.ov = null;
    if (p === 'up' || p === 'dock') S.lit = true;
    if (p === 'self' && prev !== 'self') S.lit = true;
    render('a-fade');
    const why = { self: '朝自己：完整交互', up: '扣桌朝天：大字、只给数量，不响应滑动', out: '朝外：熄屏并锁触摸，只显示告知牌', dock: '放上底座：只有一页——时间、小光、一条可换的小条（番茄钟 / 下一件事 / 音乐 / 只看它）' }[p];
    chan('scr', '姿态 · ' + why, 2200);
  } else panelSync();
}
function applyPostureChrome() {
  const p = S.posture;
  $$('#posture button').forEach(b => b.classList.toggle('on', b.dataset.p === p));
  dev.classList.toggle('dock', p === 'dock'); $('#devWrap').classList.toggle('dock', p === 'dock'); $('#stage').classList.toggle('dockL', p === 'dock');
  fit();
}
function fit() {
  const st = $('#stage'); const W = Math.max(280, st.clientWidth - 8);
  const H = Math.max(440, window.innerHeight - 250);
  const s = S.posture === 'dock' ? Math.min(W / 600, H / 800) : Math.min(W / 524, H / 730);
  document.documentElement.style.setProperty('--s', Math.max(.34, Math.min(.82, s)).toFixed(3));
  const g = $('#glass'), d = $('#dev'), r = $('#ratio');
  if (r && d.offsetWidth) r.textContent = `正面屏占比 ≈ ${Math.round(g.offsetWidth * g.offsetHeight / (d.offsetWidth * d.offsetHeight) * 100)}%`;
}

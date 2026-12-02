/* ============ 流程：AI 助理 · 会议纪要 · 待办 · 看板 · 来电 · 自拍 · 专注 · 引导 ============ */

/* ---------- AI 助理：按住圆键说，松开发送，AI 自己分流 ---------- */
function pickAi() { if (S.aiForce) { const f = S.aiForce; S.aiForce = null; return f; } const v = $('#aiPick').value; return v !== 'auto' ? v : AI_ORDER[S.aiIdx++ % AI_ORDER.length]; }
function aiStart() {
  if (S.ov && S.ov.id === 'ai') return;
  if (typeof chatAiOk === 'function' && chatAiOk()) return chatAiStart();   // 主页对话方案：在对话里说
  const k = S.meet ? 'note' : (obActive() && cur().p.i === 2) ? 'ob' : obActive() ? 'memo' : S.aiForce ? pickAi() : (S.ov && (S.ov.id === 'push' || S.ov.id === 'ride')) ? 'edit' : (cur().id === 'skin' && S.lit) ? 'skin' : (S.life && S.lit && ['home', 'lab'].includes(cur().id)) ? 'mkapp' : pickAi();
  if (typeof aiPrep === 'function') aiPrep(k);
  const wasLit = S.lit && S.posture !== 'out';
  S.ov = null;
  if (!S.lit && S.posture !== 'out') { S.lit = true; render('a-fade'); }
  setOv({ id: 'ai', phase: 'listen', k, t0: now(), wasLit });
  buzz('start', '开始听');
  chan('led', '导光：圆键外圈亮橙 · AI 在听', 2200);
  chan('scr', wasLit ? '屏幕：其余部分压暗，声波从右下（圆键方位）长出' : '屏幕：熄屏时只点亮需要的部分', 2200);
}
function aiRelease() {
  const o = S.ov; if (!o || o.id !== 'ai' || o.phase !== 'listen') return;
  if (o.inChat) return chatAiRelease(o);
  if (now() - o.t0 < 700 && o.k !== 'ob') {
    o.phase = 'result'; o.short = true; renderOv(); syncChrome(); panelSync();
    buzz('edge', '太短，没存'); ovT(() => closeOv(), 3000); return;
  }
  o.phase = 'think'; renderOv(); syncChrome(); panelSync(); buzz('end', '松开 · 发送');
  ovT(() => {
    const A = AI_SAMPLES[o.k];
    o.phase = 'result'; o.off = aiBlocked(o.k); if (!o.off) aiApply(o.k); renderOv(); syncChrome(); panelSync();
    buzz(o.k === 'fail' ? 'tick' : 'done', A.kind);
    if (S.posture === 'out') { chan('snd', `声音：朝外时用声音回复「${A.head}」`, 2600); ovT(() => closeOv(), 1800); return; }
    if (o.k === 'ob') { ovT(() => ACT.obNext(), 4000); return; }
    if (!A.keep || o.off) ovT(() => closeOv(), A.undo && !o.off ? 10000 : 6000);
  }, AI_SAMPLES[o.k].gen && !aiBlocked(o.k) ? 3400 : 750);
}
function aiApply(k) {
  const id = k + Date.now();
  if (k === 'memo') S.records.unshift({ id, type: '闪记', t: '刚刚', title: '下午给供应商回电话', lines: ['下午给供应商回电话。'] });
  if (k === 'todo') S.todos.push({ id, d: TODAY + 1, t: '15:00', tx: '物料清单发给 Alex', src: '语音', done: false });
  if (k === 'fail') S.records.unshift({ id, type: '闪记', t: '刚刚', title: '原声（没听清）', lines: ['录音已存到手机，可以在 App 里听原声。'] });
  if (typeof aiApply2 === 'function') aiApply2(k);
  if (k === 'note' && S.meet) {
    S.meet.notes.push(now() - S.meet.t0);
    const c = $('#host [data-ntc]'); if (c) c.textContent = S.meet.notes.length;
  }
}

/* ---------- 会议纪要：长条键按住 1–3 秒松开开始 / 结束 ---------- */
function startMeet() {
  S.meet = { t0: now(), marks: [], notes: [], title: NEXT.title };
  buzz('start', '开始录音');
  chan('led', '导光：长条键红线常亮红 · 在场的人知道在录', 2800);
  if (S.ov && S.ov.id !== 'call') S.ov = null;
  if (S.lit && (S.posture === 'self' || S.posture === 'up')) {
    if (cur().id === 'meetHome') replaceTop('meet', {}, 'a-up'); else go('meet', {}, 'a-up');
  } else render('a-fade');
  chan('scr', S.lit ? '屏幕：充能环从左下长出 → 进入录音进行态' : '屏幕：不亮屏，常显切到「进行中」', 2000);
}
function saveMeet() {
  const m = S.meet; if (!m) return;
  S.meet = null; S.lastMeet = { ...m, dur: now() - m.t0 };
  S.records.unshift({ id: 'mt' + Date.now(), type: '纪要', t: '刚刚', title: m.title, lines: MINUTES.slice() });
}
function stopMeet() {
  saveMeet();
  buzz('done', '结束录音'); chan('led', '导光：红线熄灭');
  S.stack = S.stack.filter(x => x.id !== 'meet');
  if (S.posture === 'self' || S.posture === 'up') { S.lit = true; S.stack.push({ id: 'minutes', p: { gen: true, t: now() } }); render('a-up'); }
  else { render('a-fade'); toast('纪要已生成'); }
  if (S.queued) { const q = S.queued; S.queued = null; setTimeout(() => { if (S.power === 'on') toast(q, 2800); }, 4200); }
}
function markMeet(e) {
  if (!S.meet) return;
  S.meet.marks.push(now() - S.meet.t0);
  buzz('tick', '标记重点');
  const kL = $('#kL'); kL.classList.remove('blink'); void kL.offsetWidth; kL.classList.add('blink');
  chan('led', '导光：红线闪一下');
  const c = $('#host [data-mkc]'); if (c) c.textContent = S.meet.marks.length;
  const tl = $('#host [data-tl]'); if (tl) tl.innerHTML = tlHTML();
  if (S.lit && S.posture === 'self') {
    let x = 240, y = 400;
    if (e && e.clientX != null) { const r = glass.getBoundingClientRect(), s = scaleNow(); x = (e.clientX - r.left) / s; y = (e.clientY - r.top) / s; }
    const d = document.createElement('div'); d.className = 'tapfx'; d.style.left = x + 'px'; d.style.top = y + 'px';
    $('#tsL').appendChild(d); setTimeout(() => d.remove(), 800);
  } else chan('scr', '屏幕：不亮屏，只在时间线上记一笔');
}

/* ---------- 奖赏：一级（单条）· 二级（清空）· 三级（升级）；会议 / 通话 / 勿扰时静默 ---------- */
function confetti() {
  const ts = $('#tsL'), cols = ['#FF5B3A', '#FFB547', '#4FE3A1', '#8EC5FF', '#F4F1EA'];
  for (let i = 0; i < 30; i++) {
    const d = document.createElement('i'); d.className = 'cf';
    d.style.left = (Math.random() * 460 + 10) + 'px'; d.style.background = cols[i % 5];
    d.style.animationDelay = (Math.random() * .4) + 's'; d.style.animationDuration = (1.4 + Math.random() * .8) + 's';
    ts.appendChild(d); setTimeout(() => d.remove(), 2700);
  }
}
function xpFloat(el, n) {
  if (!el || S.posture !== 'self') return;
  const r = el.getBoundingClientRect(), g = glass.getBoundingClientRect(), s = scaleNow();
  const d = document.createElement('div'); d.className = 'xpf'; d.textContent = `+${n} XP`;
  d.style.left = ((r.right - g.left) / s - 120) + 'px'; d.style.top = ((r.top - g.top) / s + 8) + 'px';
  $('#tsL').appendChild(d); setTimeout(() => d.remove(), 1100);
}
function reward2() {
  if (isSilent()) {
    S.queued = '刚才你清空了今天的待办';
    toast('已完成 · 庆祝留到之后'); chan('scr', '情境静默：只给一级反馈，结束后补一句'); return;
  }
  confetti(); buzz('done', '清空今天 · 二级奖赏');
  chan('scr', '屏幕：Task Complete + 彩纸 + 公仔跳一下');
  $('#tsL').insertAdjacentHTML('beforeend', `<div class="lvup tcx"><div class="tct">Task<br>Complete.</div><b class="n">+60 XP</b>${blob('happy', .8)}<div class="m">今天的待办清空了</div></div>`);
  setTimeout(() => { const e = $('#tsL .tcx'); if (e) e.remove(); if (cur().id === 'todo') render('a-fade'); }, 2200);
}
function reward3() {
  if (isSilent()) return;
  $('#tsL').insertAdjacentHTML('beforeend', `<div class="lvup"><b class="n">${S.lv}</b><div class="h sm">升到 Lv.${S.lv}</div><div class="m">经验只涨不跌</div></div>`);
  buzz('start', '升级 · 三级奖赏'); chan('scr', '屏幕：全屏等级数字 2 秒');
  setTimeout(() => { const e = $('#tsL .lvup'); if (e) e.remove(); }, 2100);
}

/* ---------- 看板：47 → 3 ---------- */
function rollBoard() {
  const n = $('#host [data-roll]'), l = $('#host [data-rolll]'); if (!n) return;
  chan('scr', '屏幕：数字 47 → 3，约 900 ms，随后三张卡片落位', 2000);
  setTimeout(() => {
    const t0 = now();
    const step = () => {
      if (!n.isConnected) return;
      const p = Math.min(1, (now() - t0) / 900), e = 1 - Math.pow(1 - p, 3);
      n.textContent = Math.round(47 - 44 * e);
      if (p < 1) requestAnimationFrame(step); else { l.textContent = '件要紧 · 来自 47 条'; n.style.color = 'var(--amb)'; }
    };
    requestAnimationFrame(step);
  }, 150);
}

/* ---------- 来电：从顶部落下，3 秒后 AI 代接 ---------- */
function simCall() {
  if (S.power !== 'on') { $('#chanT').textContent = '关机时不接来电，先把两个键一起按住 2 秒开机'; return; }
  if (S.ov && S.ov.id === 'call') return;
  if (obActive()) { toast('引导结束后再试'); return; }
  if (!S.lit && S.posture !== 'out') { S.lit = true; render('a-fade'); }
  setOv({ id: 'call', phase: 'ring', t0: now(), muted: false });
  buzz('ring', '来电'); chan('snd', '声音：铃声跟随手机设置', 2400); chan('led', '导光：圆键呼吸', 2400);
  chan('scr', '屏幕：从顶部落下 · 四边光带流动（唯一可越级的打断）', 2400);
}
function callMute() { const o = S.ov; o.muted = true; renderOv(); chan('snd', '声音：铃声已静音（长条键短按）'); }
function callTick(t) {
  const o = S.ov; if (!o || o.id !== 'call' || S.power !== 'on') return;
  if (o.phase === 'ring') {
    const cd = $('#host [data-callcd]'), r = $('#host [data-callring]');
    if (cd && S.aiAnswer) cd.textContent = `${Math.max(1, 3 - Math.floor((t - o.t0) / 1000))} 秒后 AI 代接`;
    if (r) r.style.setProperty('--p', Math.min(1, (t - o.t0) / 3000));
    if (S.aiAnswer && t - o.t0 >= 3000) { o.phase = 'ai'; o.t1 = t; o.n = 1; o.ts = t; renderOv(); panelSync(); chan('snd', '声音：AI 用你设定的声音接听', 2400); buzz('tick', 'AI 已代接'); }
    else if (!S.aiAnswer && t - o.t0 > 12000) { closeOv(true); toast('未接来电'); }
    return;
  }
  if (o.phase === 'ai') {
    const ct = $('#host [data-callt]'); if (ct) ct.textContent = mmss(t - o.t1);
    if (t - o.ts > 2300) {
      o.ts = t;
      if (o.n < CALL.lines.length) { o.n++; renderOv(); }
      else {
        o.phase = 'sum'; o.dur = t - o.t1 + 52000; renderOv(); panelSync(); buzz('done', '通话结束');
        S.records.unshift({ id: 'c' + Date.now(), type: '通话', t: '刚刚', title: `${CALL.name} · 到货`, lines: CALL.sum.slice() });
      }
    }
  }
}

/* ---------- 自拍：长条键短按 = 快门 ---------- */
let shooting = false;
async function shutter() {
  if (shooting) return; shooting = true;
  const ts = $('#tsL'); chan('led', '导光：随倒计时闪', 3000);
  for (const n of [3, 2, 1]) {
    if (cur().id !== 'selfie' || S.power !== 'on') { ts.querySelectorAll('.cd').forEach(e => e.remove()); shooting = false; return; }
    ts.querySelectorAll('.cd').forEach(e => e.remove());
    ts.insertAdjacentHTML('beforeend', `<div class="cd">${n}</div>`);
    await sleep(900);
  }
  ts.querySelectorAll('.cd').forEach(e => e.remove());
  ts.insertAdjacentHTML('beforeend', '<div class="flash"></div><div class="thumb"></div>');
  chan('scr', '屏幕：整屏闪白兼作补光，缩略图飞向手机', 2000); chan('snd', '声音：快门（可选）');
  await sleep(1100);
  ts.querySelectorAll('.flash,.thumb').forEach(e => e.remove());
  toast('已存到 iPhone 相册'); shooting = false;
}

/* ---------- 专注：原型里 1 秒 = 1 分钟 ---------- */
const FOCUS_MS = 25000;
const focusRem = () => { const f = S.focus; if (!f) return FOCUS_MS; return Math.max(0, FOCUS_MS - f.acc - (f.run ? now() - f.start : 0)); };
const fmtFocus = rem => { const s = Math.round(rem / 1000 * 60); return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`; };
function focusTick() {
  const f = S.focus; if (!f || !f.run || S.power !== 'on') return;
  const rem = focusRem();
  $$('#host [data-focus]').forEach(e => e.textContent = fmtFocus(rem));
  $$('#host [data-fring]').forEach(e => { e.style.setProperty('--p', (1 - rem / FOCUS_MS).toFixed(3)); e.parentElement.classList.toggle('near', rem < FOCUS_MS / 5); });
  if (rem <= 0) focusDone();
}
function focusDone() {
  S.focus = null; S.xp = Math.min(99, S.xp + 20);
  if (isSilent()) { toast('专注完成'); render('a-fade'); return; }
  const ts = $('#tsL');
  ts.insertAdjacentHTML('beforeend', `<div class="sun"></div><div class="board" style="animation:aFade .6s .6s both">${blob('happy', .8)}<div class="h sm" style="margin-top:18px">专注完成 · 25 分钟</div></div>`);
  buzz('done', '专注完成'); chan('scr', '屏幕：从底部“日出”渐亮约 1.5 秒，代替响铃', 2600); chan('led', '导光：呼吸三次', 2600);
  setTimeout(() => { ts.querySelectorAll('.sun,.board').forEach(e => e.remove()); render('a-fade'); }, 3200);
}

/* ---------- 首次引导 ---------- */
function obPrev() {
  const i = cur().p.i || 0;
  if (i === 0) { buzz('tick', '已是第一步'); return; }
  replaceTop('ob', { i: i === 2 ? 0 : i - 1 }, 'a-pop');
}
function obLearnedL() {
  if (cur().p.i === 3 && !cur().p.ok) { replaceTop('ob', { i: 3, ok: true }, 'a-fade'); buzz('done', '学会了'); }
  else toast('引导中先不录');
}

/* ---------- 每次渲染后的小动作 ---------- */
function afterRender() {
  if (S.power !== 'on' || !S.lit || S.posture === 'out' || S.posture === 'dock') return;
  const t = cur(), p = t.p || {};
  if (t.id === 'board' && !S.boardSeen) { S.boardSeen = true; rollBoard(); }
  if (t.id === 'minutes') {
    if (p.gen) scrT(() => { p.gen = false; }, 2800);
    if (p.t && now() - p.t < 5000) scrT(() => { p.t = 0; const u = $('#host [data-a="undoStop"]'); if (u) u.remove(); }, 5000 - (now() - p.t));
  }
  if (t.id === 'ob' && p.i === 1) scrT(() => p.ok ? replaceTop('ob', { i: 2 }, 'a-push') : replaceTop('ob', { i: 1, ok: true }, 'a-fade'), p.ok ? 1500 : 2200);
  if (t.id === 'ob' && p.i === 3 && p.ok) scrT(() => replaceTop('ob', { i: 4 }, 'a-push'), 2200);
}

/* ---------- 屏幕上可点的东西 ---------- */
const ACT = {
  go: v => { if (v === 'meetHome' && S.meet) v = 'meet'; go(v, {}, cur().id === 'home' && v === 'list' ? 'a-up' : 'a-push'); },
  goMeet: () => { if (S.meet) go('meet', {}, 'a-up'); },
  home: () => goHome('a-fade'),
  back: () => back(),
  closeOv: () => closeOv(),
  sleep: () => sleepScreen(),
  pet: () => {
    const r = S.remind;
    if (r && r.stage === 'dot') {
      r.stage = 'say'; render('');
      setOv({ id: 'say' }); ovT(() => closeOv(), 8000);
      chan('scr', '公仔三段式：光点 → 一句话 → 操作'); return;
    }
    buzz('tick', '戳一戳'); const b = $('#host .h-pet .blob'); if (b) { b.classList.add('happy'); setTimeout(() => b.classList.remove('happy'), 1400); }
  },
  sayGo: () => { const r = S.remind; S.remind = null; closeOv(true); if (r && r.go) go(r.go[0], r.go[1] || {}, 'a-zoom'); },
  fuOpen: () => { S.fuOpen = now() + 10000; render(''); scrT(() => render(''), 10050); },
  meetStart: () => { if (S.meet) go('meet', {}, 'a-up'); else startMeet(); },
  skipGen: () => { cur().p.gen = false; render(''); },
  undoStop: () => {
    const m = S.lastMeet; if (!m) return;
    S.meet = { t0: m.t0, marks: m.marks, notes: m.notes, title: m.title }; S.records.shift();
    S.stack.pop(); S.stack.push({ id: 'meet', p: {} }); render('a-pop');
    buzz('start', '继续录同一场'); chan('led', '导光：红线重新常亮');
  },
  toTodo: () => {
    const hl = [];
    MINUTE_TODOS.forEach((x, i) => { if (!S.todos.some(t => t.tx === x.tx)) { const id = 'mt' + i + Date.now(); S.todos.push({ id, t: x.t, tx: x.tx, src: x.src, done: false }); hl.push(id); } });
    S.tday = TODAY;
    S.stack = [{ id: 'home', p: {} }, { id: 'todo', p: { hl, fresh: true } }]; render('a-push');
    buzz('tick', '转成待办'); chan('scr', '衔接：纪要 → 待办，新加的三条描红');
  },
  todo: (id, el) => {
    const t = S.todos.find(x => x.id === id); if (!t || t.done) return;
    t.done = true; el.classList.add('done');
    xpFloat(el, 20); S.xp += 20; let up = false; if (S.xp >= 100) { S.xp -= 100; S.lv++; up = true; }
    const b = $('#host [data-xp]'), bt = $('#host [data-xpt]'); if (b) b.style.width = S.xp + '%'; if (bt) bt.textContent = `${S.xp}/100`;
    buzz('tick', '完成一条 · 一级奖赏'); chan('scr', '屏幕：勾选描边、该行淡出、经验条前进');
    cur().p.fresh = false;
    const left = todoLeft();
    if (!left) setTimeout(reward2, 650);
    if (up) setTimeout(reward3, left ? 500 : 2600);
    S.lastDone = { id, t: now() };
    if (typeof scrT === 'function') scrT(() => { if (S.lastDone && S.lastDone.id === id) { S.lastDone = null; if (S.power === 'on' && S.lit) render(''); } }, 5000);
    setTimeout(() => { if (S.power === 'on' && S.lit) render(''); }, 520);   // 我的页：勾掉后重排，进「已完成」
  },
  bd: v => go('boardD', { id: v, kind: 'act' }, 'a-zoom'),
  bg: v => go('boardD', { id: v, kind: 'grp' }, 'a-zoom'),
  bf: v => go('boardD', { id: v, kind: 'feed' }, 'a-zoom'),
  btab: v => { S.btab = v; render(''); chan('scr', `看板 · ${{ act: '要处理', grp: '群聊摘要', feed: '动态' }[v]}`); },
  feedAsk: () => { toast('按住圆键说出想看的话题'); chan('scr', 'AI 会按你说的话题整理「动态」'); },
  bdTodo: (v, el) => {
    S.bdone = S.bdone || {}; if (S.bdone[v]) return;
    const b = BOARD.find(x => x.id === v) || GROUPS.find(x => x.id === v); if (!b) return;
    S.bdone[v] = true; S.todos.push({ id: 'bt' + Date.now(), t: '16:30', tx: b.todo, src: '看板', done: false });
    buzz('tick', '转成待办'); toast('已转成待办 · 今天 16:30'); chan('scr', '衔接：看板 → 待办（带时间进时间轴）'); render('');
  },
  tday: v => { S.tday = +v; render(''); },
  ev: v => { const e = S.todos.find(x => x.id === v); if (e && e.go) go(e.go, {}, 'a-push'); },
  app: v => {
    if (v === 'aiTip') { toast('按住圆键说话，随时都能叫我'); chan('scr', 'AI 助理不占入口：按住圆键就是'); return; }
    if (v === 'life') return toggleLife();
    if (v === 'lab') return go('lab', { k: 'mine' }, 'a-push');
    if (v === 'labSlide') return go('lab', { k: 'slide' }, 'a-push');
    ACT.go(v);
  },
  labApp: v => toast(`打开「${v}」（实验室示意）`),
  lpOpen: () => { const o = S.ov; closeOv(true); if (o.v === 'mine') return toast(`打开「${o.n}」（实验室示意）`); ACT.app(o.v); },
  lpPin: () => { const o = S.ov; closeOv(true); toast(`已把「${o.n}」放到首屏快捷（原型示意）`); },
  lpInfo: () => { const o = S.ov; closeOv(true); toast(`${o.n}：详情在手机 App 里看`); },
  lpDel: () => { const o = S.ov; closeOv(true); toast(`已删除「${o.n}」（原型示意，可在手机上恢复）`); },
  handoff: v => {
    if (cur().id !== 'boardD') return;
    const el = $('#host [data-fly]'); if (el) el.classList.add('fly');
    const a = $('#host .acts'); if (a) a.style.opacity = 0;
    S.handed[v] = true; buzz('tick', '交给手机');
    chan('scr', 'L4 接力：卡片朝手机方向飞出，手机端要有承接', 2200);
    setTimeout(() => { replaceTop('boardD', { id: v, sent: true }, 'a-fade'); scrT(() => { S.stack.pop(); render('a-pop'); }, 1700); }, 600);
  },
  recd: v => go('recD', { id: v }, 'a-zoom'),
  tgAI: () => { S.aiAnswer = !S.aiAnswer; render(''); },
  simCall: () => simCall(),
  focusToggle: () => {
    const f = S.focus;
    if (!f) { S.focus = { start: now(), acc: 0, run: true }; chan('scr', '专注开始：朝外时会变成「专注到 15:30」状态牌'); buzz('start', '开始专注'); }
    else if (f.run) { f.acc += now() - f.start; f.run = false; }
    else { f.start = now(); f.run = true; }
    render('');
  },
  fill: () => { S.fill = (S.fill + 1) % 4; render(''); chan('scr', `屏幕：补光环 ${['关', '低', '中', '高'][S.fill]}`); },
  setT: v => { S[v] = !S[v]; render(''); },
  powerOff: () => powerOff(),
  tg: v => { S[v] = !S[v]; renderOv(); if (v === 'dnd') $('#optNight').checked = S.dnd || S.night; },
  qsPage: v => { S.ov.page = v; renderOv(); panelSync(); },
  slide: (v, el, e) => {
    const bar = el.querySelector('.qbar').getBoundingClientRect();
    const f = Math.max(.05, Math.min(1, (e.clientX - bar.left) / bar.width));
    S[v] = Math.round(f * 20) / 20; render(''); buzz('tick', v === 'bri' ? '亮度' : '音量');
    if (v === 'vol') chan('snd', `声音：音量 ${Math.round(S.vol * 100)}%`); else chan('scr', `屏幕：亮度 ${Math.round(S.bri * 100)}%`);
  },
  netPick: v => {
    const n = NETS.find(x => x[0] === v); if (!n) return;
    if (n[1] === '需要密码') { toast('要输密码：已交给 iPhone 输入'); chan('scr', 'L4 接力：密码在手机上输入，背夹不打字'); return; }
    S.net = v; renderOv(); toast(`已连接 ${v}`);
  },
  btRepair: () => toast('打开手机 App 靠近背夹，重新配对'),
  btOff: () => toast('断开后 AI 和来电都要靠 Wi-Fi，先不断了'),
  poke: () => {
    const o = outfit(), L = [o.say, `今天穿：${o.wear || '什么都没戴'}。`, '下班了？我陪你。', '戳我干嘛，嘿嘿。'];
    S.lifeSay = L[(L.indexOf(S.lifeSay || o.say) + 1) % L.length]; render('');
    buzz('tick', '戳一戳'); const b = $('#host .lf-pet .blob'); if (b) { b.classList.add('happy'); setTimeout(() => b.classList.remove('happy'), 1400); }
  },
  obNext: () => { if (!obActive()) return; const i = cur().p.i || 0; if (S.ov) closeOv(true); replaceTop('ob', { i: Math.min(4, i + 1) }, 'a-push'); },
  obSkip: () => ACT.obNext(),
  obDone: () => {
    S.first = false; S.stack = [{ id: 'home', p: {} }]; S.fresh = true; S.push = null;
    render('a-up');
  },
  aiToTodo: () => { S.todos.push({ id: 'n' + Date.now(), tx: '下午给供应商回电话', src: '来自闪记', done: false }); closeOv(); toast('已转成待办'); },
  aiOpenTodo: () => { closeOv(true); S.lit = true; S.stack = [{ id: 'home', p: {} }, { id: 'todo', p: {} }]; render('a-push'); },
  aiUndo: () => { const o = S.ov; if (!o) return; o.undone = true; renderOv(); buzz('tick', '已撤回'); ovT(() => closeOv(), 2600); },
  aiOpenMinutes: () => { closeOv(true); S.lit = true; go('recD', { id: 'r1' }, 'a-zoom'); },
  callRej: () => { closeOv(true); toast('已拒接，回了一句「稍后回电」'); },
  callMe: () => { closeOv(true); toast('已交给 iPhone 接听'); chan('scr', 'L4 接力：电话回到手机'); },
  callTodo: () => { S.todos.push({ id: 'c' + Date.now(), tx: CALL.todo, src: '来自通话摘要', done: false }); closeOv(true); toast('已加到待办'); },
};

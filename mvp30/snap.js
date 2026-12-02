/* ============ 给画布用：按「版型:状态」摆好状态，出一张静态屏幕（不挂事件、不跑心跳） ============ */
const REM = () => ({ stage: 'dot', hi: true, text: '25 分钟后产品评审。上次周会还有 2 件没跟进，要先看一眼吗？', lb: '看看', go: ['recD', { id: 'r1' }] });
const MEET = () => ({ t0: now() - 754000, marks: [200000, 500000], notes: [400000], title: NEXT.title });
function base(stack = ['home']) {
  resetState(); S.power = 'on'; S.first = false; S.lit = true; S.posture = 'self';
  S.stack = stack.map(x => typeof x === 'string' ? { id: x, p: {} } : x);
}
const PRE = {
  'home:0': () => { base(); pushSeed('msg'); },
  'home:1': () => { base(); pushSeed('ride'); S.ov = { id: 'push' }; },
  'home:3': () => { base(); S.fresh = true; },
  'home:4': () => { base(); },
  'home:5': () => { base(); S.ride = { st: 'called' }; },
  'home:6': () => { base(); S.link = false; },
  'home:7': () => { base(); pushSeed('msg'); S.batt = 12; },
  'home:8': () => { base(); pushSeed('ride'); S.meet = MEET(); },
  'home:9': () => { base(); S.deny = { ride: true }; S.ride = { st: 'phone' }; },
  /* 主页方案（画布「素材」栏）：S.homeV 指定看哪一版，不影响原型实际用的那版 */
  'hdeck:0': () => { base(); S.homeV = 'deck'; pushSeed('ride'); },
  'hdeck:1': () => { base(); S.homeV = 'deck'; pushSeed('ride'); S.push = Object.assign({ id: 'msg' }, PUSHES.msg); },
  'hdeck:2': () => { base(); S.homeV = 'deck'; pushSeed('pkg'); S.pushLog.ride = '已约车'; S.ride = { st: 'called' }; pushNext(); },
  'hdeck:3': () => { base(); S.homeV = 'deck'; pushSeed('ride'); PUSH_ORDER.forEach(k => { S.pushLog[k] = '已处理'; }); pushNext(); },
  'hdeck:4': () => { base(); S.homeV = 'deck'; pushSeed('ride'); S.meet = MEET(); },
  'hdeck:5': () => { base(); S.homeV = 'deck'; S.fresh = true; },
  'hdeck:6': () => { base(); S.homeV = 'deck'; S.link = false; },
  /* 主页面板展开（完整对话）：0 有一件要你决定 · 1 按住圆键在听 · 2 说完一句、小光回了 · 3 都办完了 · 4 新手；hmin 收起到底部 */
  'hmin:0': () => { base(); pushSeed('ride'); S.sheet = 'min'; },
  'hmin:1': () => { base(); pushSeed('ride'); PUSH_ORDER.forEach(k => { S.pushLog[k] = '已处理'; }); pushNext(); S.sheet = 'min'; },
  'hmin:2': () => { base(); pushSeed('pkg'); S.pushLog.ride = '已约车'; S.ride = { st: 'called' }; pushNext(); S.sheet = 'min'; },
  'hmin:3': () => { base(); pushSeed('ride'); S.meet = MEET(); S.sheet = 'min'; },   // 录音中：不占一行，顶上一枚红点
  'face:0': () => { base(); pushSeed('ride'); S.sheet = 'min'; S.face = 'std'; },
  'face:1': () => { base(); pushSeed('ride'); S.sheet = 'min'; S.face = 'neon'; },
  'face:2': () => { base(); pushSeed('ride'); S.sheet = 'min'; S.face = 'pixel'; },
  'face:3': () => { base(); pushSeed('ride'); S.sheet = 'min'; S.face = 'dot'; },
  'face:4': () => { base(); pushSeed('ride'); S.sheet = 'min'; S.face = 'flip'; },
  'face:5': () => { base(); pushSeed('ride'); S.sheet = 'min'; S.face = 'ai'; },
  'face:6': () => { base(); pushSeed('ride'); S.sheet = 'min'; S.face = 'neon'; S.ov = { id: 'face' }; },   // 长按时钟：换表盘
  'face:7': () => { base(); pushSeed('ride'); PUSH_ORDER.forEach(k => { S.pushLog[k] = '已处理'; }); pushNext(); S.sheet = 'min'; S.face = 'ai'; },   // AI 情境：没事时挑下一个日程
  'face:8': () => { base(); pushSeed('pkg'); S.pushLog.ride = '已约车'; S.ride = { st: 'called' }; pushNext(); S.sheet = 'min'; S.face = 'pixel'; },   // 车在路上：一屏只留一条
  'agent:0': () => { base(); S.sheet = 'max'; pushSeed('ride'); },
  'agent:1': () => { base(); S.sheet = 'max'; pushSeed('ride'); S.ov = { id: 'ai', phase: 'listen', k: 'edit', t0: now() - 1500, wasLit: true, inChat: true }; },
  'agent:2': () => { base(); S.sheet = 'max'; pushSeed('ride'); S.rideAt = '18:30'; const A = AI_SAMPLES.edit; talk().push({ t: '14:06', who: 'me', x: A.say }, { who: 'xg', h: A.head, x: A.body, link: A.link }); },
  'agent:4': () => { base(); S.sheet = 'max'; S.fresh = true; },
  'agent:3': () => { base(); S.sheet = 'max'; pushSeed('ride'); [['ride', '已约车'], ['pkg', '已看取件码'], ['msg', '已替你回「接受」'], ['rain', '提醒已改到 08:40']].forEach(([k, st]) => { talkDecided(Object.assign({ id: k }, PUSHES[k]), st); S.pushLog[k] = st; }); S.ride = { st: 'called' }; pushNext(); },
  'hchat:0': () => { base(); S.homeV = 'chat'; pushSeed('ride'); },
  'hchat:1': () => { base(); S.homeV = 'chat'; pushSeed('ride'); S.push = Object.assign({ id: 'msg' }, PUSHES.msg); },
  'hchat:2': () => { base(); S.homeV = 'chat'; pushSeed('pkg'); S.pushLog.ride = '已约车'; S.ride = { st: 'called' }; pushNext(); },
  'hchat:3': () => { base(); S.homeV = 'chat'; pushSeed('ride'); PUSH_ORDER.forEach(k => { S.pushLog[k] = '已处理'; }); pushNext(); },
  'hchat:4': () => { base(); S.homeV = 'chat'; pushSeed('ride'); S.meet = MEET(); },
  'hchat:5': () => { base(); S.homeV = 'chat'; S.fresh = true; },
  'hchat:6': () => { base(); S.homeV = 'chat'; S.link = false; },
  'hchat:7': () => { base(); S.homeV = 'chat'; pushSeed('rain'); },
  'hline:0': () => { base(); S.homeV = 'line'; pushSeed('ride'); },
  'hline:1': () => { base(); S.homeV = 'line'; pushSeed('msg'); },
  'hline:2': () => { base(); S.homeV = 'line'; pushSeed('ride'); PUSH_ORDER.forEach(k => { S.pushLog[k] = '已处理'; }); pushNext(); },
  'hpet:0': () => { base(); S.homeV = 'pet'; pushSeed('msg'); },
  'hpet:1': () => { base(); S.homeV = 'pet'; pushSeed('ride'); S.ov = { id: 'push' }; },
  'push:1': () => { base(); pushSeed('pkg'); S.ov = { id: 'push' }; },
  'push:2': () => { base(); pushSeed('msg'); S.ov = { id: 'push' }; },
  'push:3': () => { base(); pushSeed('rain'); S.ov = { id: 'push' }; },
  'push:4': () => { base(); pushSeed('ride'); S.rideAt = '18:30'; S.lux = true; S.ov = { id: 'push' }; },
  'ride:0': () => { base(); pushSeed('ride'); S.ov = { id: 'ride', phase: 'est' }; },
  'ride:1': () => { base(); S.ride = { st: 'called' }; S.ov = { id: 'ride', phase: 'called' }; },
  'ride:2': () => { base(); S.deny = { ride: true }; pushSeed('ride'); S.ov = { id: 'ride', phase: 'est' }; },
  'ride:3': () => { base(); S.deny = { ride: true }; S.ride = { st: 'phone' }; S.ov = { id: 'ride', phase: 'phone' }; },
  'code:0': () => { base(['home', 'todo']); S.ov = { id: 'code' }; },
  'code:1': () => { base(['home', 'todo']); S.deny = { pkg: true }; S.ov = { id: 'code' }; },
  'todo:3': () => { base(['home', 'todo']); S.ov = { id: 'act', itemId: 'e3' }; },
  'todo:4': () => { base(['home', 'todo']); S.ov = { id: 'act', itemId: 't4' }; },
  'todo:5': () => { base(['home', 'todo']); S.deny = { map: true, pkg: true, ride: true }; },
  'board:4': () => { base(['home', 'board']); S.deny = { digest: true }; },
  'board:6': () => { base(['home', 'board']); S.msgCleared = true; S.stack = [{ id: 'board', p: {} }]; },   // 消息：清空全部消息后的空状态页（大字号）
  'board:5': () => { base(['home', 'board']); S.boardSeen = true; S.btab = 'act'; pushSeed('ride'); S.pushLog = { pkg: '已看取件码' }; },
  'rec:0': () => { base(['home', 'rec']); S.chats.unshift({ id: 'c1', q: '帮我查一下最近的快递', a: '顺丰 · 已到丰巢', t: '刚刚', link: ['待办 · 今天 18:10 取快递', 'aiPkgTodo'] }); },
  'rec:1': () => { base(['home', 'rec', { id: 'recD', p: { chat: 'c0' } }]); },
  'full:0': () => { base(['home', 'fullText']); },
  'full:1': () => { base(['home', 'fullText']); S.deny = { minutes: true }; },
  'ai:3': () => { base(); S.ov = { id: 'ai', phase: 'result', k: 'pkg', t0: now() - 4000, wasLit: true }; },
  'ai:4': () => { base(); S.ov = { id: 'ai', phase: 'result', k: 'code', t0: now() - 4000, wasLit: true }; },
  'ai:5': () => { base(); S.life = true; aiPrep('mkapp'); S.cards = [{ n: '喝水打卡', k: 'water' }]; S.ov = { id: 'ai', phase: 'result', k: 'mkapp', t0: now() - 4000, wasLit: true }; },
  'ai:6': () => { base(); S.link = false; S.ov = { id: 'ai', phase: 'result', k: 'todo', t0: now() - 4000, wasLit: true, off: 'link' }; },
  'ai:7': () => { base(); S.ov = { id: 'ai', phase: 'result', k: 'todo', t0: now() - 4000, wasLit: true }; },
  'gen:0': () => { base(); S.life = true; aiPrep('mkapp'); S.ov = { id: 'ai', phase: 'think', k: 'mkapp', t0: now() - 3000, wasLit: true }; },
  'xp:1': () => { base(); S.life = true; S.cards = [{ n: '喝水打卡', k: 'water' }]; S.xsay = 2; S.xi = 8; },
  'xp:2': () => { base(); S.life = true; S.xi = 4; S.music = true; S.xsay = 4; },
  'xp:3': () => { base(); S.life = true; S.xi = 6; S.xsay = 5; S.focus = { start: now(), acc: 9000, run: false }; },
  'skin:0': () => { base(['home', 'skin']); S.life = true; },
  'skin:1': () => { base(['home', 'skin']); S.life = true; S.pet = 'cat'; S.gens = ['cat']; },
  'skin:2': () => { base(); S.life = true; S.pet = 'cat'; S.gens = ['cat']; },
  'grow:0': () => { base(['home', 'grow']); S.life = true; },
  'remote:0': () => { base(['home', 'remote']); S.life = true; S.music = true; },
  'slide:0': () => { base(['home', { id: 'lab', p: { k: 'slide' } }]); S.life = true; },
  'nudge:0': () => { base(['home', 'nudge']); S.life = true; },
  'lab:0': () => { base(['home', { id: 'lab', p: { k: 'mine' } }]); S.life = true; },
  'lab:1': () => { base(['home', { id: 'lab', p: { k: 'mine' } }]); S.life = true; S.cards = [{ n: '喝水打卡', k: 'water' }]; },
  'mini:0': () => { base(['home', { id: 'mini', p: { n: '喝水打卡' } }]); S.life = true; S.cards = [{ n: '喝水打卡', k: 'water' }]; },
  'mini:1': () => { base(['home', { id: 'mini', p: { n: '抛硬币' } }]); S.life = true; S.cards = [{ n: '抛硬币', k: 'coin' }]; S.coin = '正'; },
  'mini:2': () => { base(['home', { id: 'mini', p: { n: '小花园' } }]); S.life = true; S.garden = 3; },
  'dock:3': () => { base(); S.posture = 'dock'; S.dockApp = 'next'; },
  'dock:4': () => { base(); S.posture = 'dock'; S.dockApp = 'music'; S.music = true; },
  'dock:5': () => { base(); S.posture = 'dock'; S.dockApp = 'pet'; },
  'meetHome:0': () => { base(['home', 'meetHome']); },
  'focus:0': () => { base(['home', 'focus']); S.focus = { start: now(), acc: 9000, run: false }; },
  'settings:0': () => { base(['home', 'settings']); },
  'phone:0': () => { base(['home', 'phone']); },
  'qs:2': () => { base(); S.life = true; S.ov = { id: 'tg', page: null }; },
  'off:0': () => { base(); },
  'home:2': () => { base(); S.posture = 'up'; },
  'dock:0': () => { base(); S.posture = 'dock'; S.focus = { start: now(), acc: 11000, run: false }; },
  'dock:1': () => { base(); S.posture = 'dock'; S.meet = MEET(); },
  'dock:2': () => { base(); S.posture = 'dock'; },
  'board:0': () => { base(['home', 'board']); S.boardSeen = true; S.btab = 'act'; },
  'boardAll:0': () => { base(['home', 'boardAll']); },
  'boardDone:0': () => { base(['home', 'boardDone']); S.pushLog = { ride: '已约车', pkg: '已取件 · 待办已勾掉' }; S.ride = { st: 'called' }; S.replied = { b1: true }; S.handed = { b3: true }; },
  'board:1': () => { base(['home', 'board']); S.boardSeen = true; S.btab = 'grp'; },
  'board:2': () => { base(['home', 'board']); S.boardSeen = true; S.btab = 'feed'; },
  'board:3': () => { base(['home', 'board', { id: 'boardD', p: { id: 'b1', kind: 'act' } }]); S.boardSeen = true; },
  'todo:0': () => { base(['home', 'todo']); },
  'todo:1': () => { base(['home', 'todo']); S.todos.forEach(t => { if (t.kind !== 'ev' && (t.d ?? 1) === 1) t.done = true; }); },
  'todo:2': () => { base(['home', 'todo']); S.tday = 2; },
  'meet:0': () => { base(['home', 'meet']); S.meet = MEET(); },
  'meet:1': () => { base(['home', { id: 'minutes', p: {} }]); S.lastMeet = { title: NEXT.title, dur: 1932000, marks: [1, 2], notes: [] }; },
  'meet:2': () => { base(); S.posture = 'out'; S.meet = MEET(); },
  'ai:0': () => { base(); S.ov = { id: 'ai', phase: 'listen', k: 'memo', t0: now() - 2000, wasLit: true }; },
  'ai:1': () => { base(); S.ov = { id: 'ai', phase: 'result', k: 'cmd', t0: now() - 4000, wasLit: true }; },
  'ai:2': () => { base(); S.ov = { id: 'ai', phase: 'result', k: 'ask', t0: now() - 4000, wasLit: true }; },
  'call:0': () => { base(); S.ov = { id: 'call', phase: 'ring', t0: now() - 1200, muted: false }; },
  'call:1': () => { base(); S.ov = { id: 'call', phase: 'ai', t0: now() - 21000, t1: now() - 18000, n: 3, ts: now() }; },
  'call:2': () => { base(); S.ov = { id: 'call', phase: 'sum', t0: now() - 80000, dur: 72000 }; },
  'selfie:0': () => { base(['home', 'list', 'selfie']); },
  'aod:0': () => { base(); S.lit = false; },
  'aod:1': () => { base(); S.lit = false; S.night = true; },
  'aod:2': () => { base(); S.lit = false; S.meet = MEET(); },
  'ob:0': () => { base([{ id: 'ob', p: { i: 0 } }]); },
  'ob:1': () => { base([{ id: 'ob', p: { i: 2 } }]); },
  'ob:2': () => { base([{ id: 'ob', p: { i: 3 } }]); },
  'list:0': () => { base(['home', 'list']); },
  'list:1': () => { base(['home', 'list']); S.ov = { id: 'lp', v: 'meetHome', n: '会议纪要', icon: 'mic' }; },
  'pwr:0': () => { base(); S.ov = { id: 'pwr' }; },   // 两个键一起按 2 秒：关机确认
  'qs:0': () => { base(); pushSeed('msg'); S.ov = { id: 'tg', page: null }; },
  'qs:1': () => { base(); S.ov = { id: 'tg', page: 'net' }; },
  'qs:3': () => { base(); S.meet = MEET(); S.ov = { id: 'tg', page: null }; },   // 录音中拉下控制中心：顶上那条变成「录音中 + 计时」
  'life:0': () => { base(); S.life = true; S.wx = 'cloud'; },
  'life:1': () => { base(); S.life = true; S.wx = 'rain'; },
  'life:2': () => { base(); S.life = true; S.wx = 'cold'; },
};
function snap(key) {
  if (key === 'gone:0') return '<div class="scr"><div class="board"><div class="h sm">已取消</div><div class="m" style="margin-top:8px">两键口径下不再有这一屏</div></div></div>';
  if (key === 'curtain:0') { PRE['home:0'](); S.ov = { id: 'tg', page: null }; const v = 'style="--td:150px;--tp:.47"'; return `<div class="lay" ${v}>${curHTML()}</div><div class="lay tsheet home" ${v}><div class="scr qs-open">${SCR.home()}</div></div><div class="lay tsheet" ${v}>${OV.tg(S.ov)}</div>`; }
  if (key === 'palm:0') { PRE['home:0'](); return `<div class="scr">${screenHTML()}</div><div class="lay"><div class="palm" style="animation:none;--r:22%"></div></div>`; }
  if (key === 'off:0') return '<div class="scr"></div>';
  const f = PRE[key]; if (!f) return '';
  f();
  const qs = S.ov && S.ov.id === 'tg';
  let h = `<div class="scr${qs ? ' qs-open' : ''}">${screenHTML()}</div>`;
  if (S.life && S.xi && cur().id === 'home' && S.lit) h = h.replace('<div class="rail">', `<div class="rail" style="overflow:visible;transform:translateX(-${Math.min(S.xi, (h.match(/class="xk /g) || []).length - 1) * RAIL_W}px)">`);
  if (S.ov && OV[S.ov.id]) h += `<div class="lay">${OV[S.ov.id](S.ov)}</div>`;
  if (key === 'dock:2') h += `<div class="lay"><div class="sun" style="height:100%;animation:none"></div><div class="board">${blob('happy', .8)}<div class="h sm" style="margin-top:18px">专注完成 · 25 分钟</div></div></div>`;
  if (key === 'ai:0') h = h.replace('data-ai-say><span class="cur"></span>', `data-ai-say>${AI_SAMPLES.memo.say}<span class="cur"></span>`);
  return h;
}
/* 反过来：原型此刻的状态 → 画布上的「版型:状态」。画布改过那一屏时，原型在这个状态下显示画布那一版（见 panel.js 的 cvFor） */
function stateKey() {
  if (S.power !== 'on') return '';
  if (S.posture === 'out') return S.meet ? 'meet:2' : '';
  if (!S.lit) return S.meet ? 'aod:2' : S.night ? 'aod:1' : 'aod:0';
  const o = S.ov && S.ov.id;
  if (o === 'ai' && S.ov.inChat) return S.ov.phase === 'listen' ? 'agent:1' : '';
  if (o === 'ai') return S.ov.phase === 'listen' ? 'ai:0' : S.ov.phase === 'think' ? (AI_SAMPLES[S.ov.k].gen ? 'gen:0' : '') : S.ov.off ? 'ai:6' : ({ ask: 'ai:2', cmd: 'ai:1', pkg: 'ai:3', code: 'ai:4', mkapp: 'ai:5', todo: 'ai:7' }[S.ov.k] || '');
  if (o === 'call') return { ring: 'call:0', ai: 'call:1', sum: 'call:2' }[S.ov.phase] || '';
  if (o === 'face') return 'face:6';
  if (o === 'tg') return S.ov.page === 'net' ? 'qs:1' : S.ov.page ? '' : S.life ? 'qs:2' : S.meet ? 'qs:3' : 'qs:0';
  if (o === 'lp') return 'list:1';
  if (o === 'push') return S.push ? ({ ride: 'home:1', pkg: 'push:1', msg: 'push:2', rain: 'push:3' }[S.push.id] || '') : '';
  if (o === 'ride') return S.ov.phase === 'called' ? 'ride:1' : S.ov.phase === 'phone' ? 'ride:3' : S.deny.ride ? 'ride:2' : 'ride:0';
  if (o === 'code') return S.deny.pkg ? 'code:1' : 'code:0';
  if (o === 'act') return S.ov.itemId === 'e3' ? 'todo:3' : S.ov.itemId === 't4' ? 'todo:4' : '';
  if (o) return '';
  if (S.posture === 'dock') return S.meet ? 'dock:1' : ({ focus: 'dock:0', next: 'dock:3', music: 'dock:4', pet: 'dock:5' }[S.dockApp] || 'dock:0');
  const t = cur();
  switch (t.id) {
    case 'home': return S.posture === 'up' ? 'home:2' : !S.life && hv() === 'chat' && sheet() === 'max' ? (S.fresh ? 'agent:4' : S.push && !isSilent() && S.link ? 'agent:0' : 'agent:3') : !S.life && hv() === 'chat' && sheet() === 'min' ? (faceId() !== 'std' ? 'face:' + FACES.findIndex(f => f[0] === faceId()) : S.meet ? 'hmin:3' : S.ride ? 'hmin:2' : S.push ? 'hmin:0' : 'hmin:1') : S.life ? (S.cards.length || S.xi ? '' : ({ cloud: 'life:0', rain: 'life:1', cold: 'life:2' }[S.wx] || '')) : S.fresh ? 'home:3' : S.ride ? (S.ride.st === 'phone' ? 'home:9' : 'home:5') : !S.link ? 'home:6' : S.meet ? (S.push ? 'home:8' : '') : S.push ? (S.batt <= 15 ? 'home:7' : 'home:0') : 'home:4';
    case 'board': return S.deny.digest ? 'board:4' : ({ act: 'board:0', grp: 'board:1', feed: 'board:2' }[S.btab] || 'board:0');
    case 'boardD': return 'board:3';
    case 'todo': { const day = S.tday ?? TODAY; return day !== TODAY ? 'todo:2' : todoLeft() === 0 ? 'todo:1' : 'todo:0'; }
    case 'rec': return 'rec:0';
    case 'recD': return (t.p || {}).chat ? 'rec:1' : '';
    case 'fullText': return S.deny.minutes ? 'full:1' : 'full:0';
    case 'meet': return S.meet ? 'meet:0' : '';
    case 'meetHome': return 'meetHome:0';
    case 'minutes': return 'meet:1';
    case 'selfie': return 'selfie:0';
    case 'ob': return { 0: 'ob:0', 2: 'ob:1', 3: 'ob:2' }[(t.p || {}).i] || '';
    case 'list': return 'list:0';
    case 'skin': return (S.gens || []).length ? 'skin:1' : 'skin:0';
    case 'grow': return 'grow:0';
    case 'remote': return 'remote:0';
    case 'nudge': return 'nudge:0';
    case 'focus': return 'focus:0';
    case 'settings': return 'settings:0';
    case 'phone': return 'phone:0';
  }
  return '';
}
/* acts：原型里真有的动作名（flows.js 的 ACT）。画布改屏后按它核对 data-a，没有的去掉 */
window.BC = { snap, acts: Object.keys(ACT), CHAINS };

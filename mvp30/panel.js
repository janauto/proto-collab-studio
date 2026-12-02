/* ============ 面板：此刻两键含义 · 按住计时 · 做法与理由 · 场景 · 自动演示 ============ */
function ctxKey() {
  if (S.power === 'off') return 'off';
  if (S.power !== 'on') return 'boot';
  if (S.ov) {
    if (S.ov.id === 'lp') return 'list';
    if (S.ov.id === 'ai' && S.ov.inChat) return 'agent';   // 面板展开时在对话里说
    if (S.ov.id === 'ai') return S.ov.phase === 'think' && AI_SAMPLES[S.ov.k] && AI_SAMPLES[S.ov.k].gen ? 'gen' : S.ov.off === 'link' ? 'offline' : 'ai';
    if (S.ov.id === 'call') return S.ov.phase === 'ai' ? 'callai' : S.ov.phase === 'sum' ? 'callsum' : 'call';
    if (S.ov.id === 'tg') return 'toggles';
    if (S.ov.id === 'say' && S.life) return 'life';
    if (S.ov.id === 'say') return 'bubble';
    if (['push', 'ride', 'code', 'act'].includes(S.ov.id)) return S.ov.id;
  }
  if (S.posture === 'out') return 'out';
  if (!S.lit) return 'aod';
  if (S.posture === 'dock') return 'dock';
  const id = cur().id;
  if (id === 'home') return S.posture === 'up' ? 'faceup' : S.life ? 'life' : !S.link ? 'offline' : hv() === 'chat' && sheet() === 'max' ? 'agent' : 'home';
  return { list: 'list', meetHome: 'meetHome', meet: 'meet', minutes: 'minutes', todo: 'todo', board: 'board', boardD: 'boardDetail', boardAll: 'boardAll', boardDone: 'boardDone', rec: 'records', recD: 'records', phone: 'call', lab: 'lab', fullText: 'full', skin: 'skin', grow: 'grow', remote: 'remote', mini: 'mini', nudge: 'life', focus: 'focus', selfie: 'selfie', settings: 'settings', poweroff: 'settings', ob: 'ob', agent: 'agent' }[id] || 'home';
}
function meanings() {
  const on = S.power === 'on', call = inCall(), ring = call && S.ov.phase === 'ring', ob = on && obActive();
  const out = S.posture === 'out', dark = on && !S.lit && !out;
  const L1 = !on ? '—' : call ? (ring ? '静音铃声' : '不响应') : S.meet ? '标记重点' + (dark ? '（不亮屏）' : '') : dark ? '亮屏' : out ? '不亮屏（防误触）' : (cur().id === 'selfie' && !S.ov) ? '快门（3 秒倒计时）' : (cur().id === 'lab' && cur().p.k === 'slide') ? '下一页' : cur().id === 'remote' ? '播放 / 暂停' : S.deny.palm ? '熄屏（盖住识别没开通时的兜底）' : '不动作（熄屏用手掌盖住）';
  const L2 = !on ? '—' : call ? '不响应' : ob ? (cur().p.i === 3 ? '演示录音圆环' : '引导中不录') : S.meet ? '结束录音，出纪要' : '开始会议录音';
  const L3 = S.power === 'off' ? '开机' : !on ? '—' : S.meet ? '先存录音再关机' : call ? '交回手机再关机' : '关机（会确认）';
  const R1 = !on ? '—' : call ? '不响应（防误挂）' : dark ? '亮屏' : out ? '—' : S.ov && S.ov.page ? '回快捷设置' : S.ov ? '关闭弹出层' : S.life && S.stack.length === 1 ? '不动作（已在探索首页）' : ob ? '上一步' : S.posture === 'dock' ? '—（底座上只有这一页）' : S.stack.length > 1 ? '返回上一层' : '不动作（已在主页）';
  const R2 = !on ? '—' : call ? '不响应' : S.meet ? '私人备注（录音不停）' : ob && cur().p.i === 2 ? '说一句试试' : out ? 'AI 助理（声音回复）' : S.ov && ['push', 'ride', 'act'].includes(S.ov.id) ? '改一句（改条件）' : cur().id === 'skin' ? '说出想要的形象' : S.life && ['home', 'lab'].includes(cur().id) ? '说一句，做一个应用' : typeof chatAiOk === 'function' && hv() === 'chat' && cur().id === 'home' && sheet() === 'max' && !S.ov ? '在对话里说一句' : '唤起 AI 助理';
  const T = !on ? '—' : out ? '已锁定' : dark ? '点一下亮屏' : S.posture === 'up' ? '只响应点' : S.posture === 'dock' ? '点 · 盖住熄屏' : (cur().id === 'meet' && !S.ov) ? '点任意处 = 标记' : '点 · 左缘右滑 · 底边上推 · 顶边下拉 · 盖住熄屏';
  return [['cap', '短按', L1, !L1.startsWith('不动作')], ['cap', '按住 1–3 秒松开', L2, L2 !== '开始会议录音'], ['cap', '两键同按 2 秒', L3, L3 !== '关机'],
    ['rnd', '单击', R1, R1 !== '返回上一层'], ['rnd', '按住', R2, R2 !== '唤起 AI 助理'], ['tch', '触屏', T, false]];
}
const HINT = {
  off: '把 <b>空格 + Enter</b>（长条键 + 圆键）一起按住 2 秒开机；也可以直接按住屏幕下方的两个实体键。点左边「自动演示」看全流程。',
  boot: '开机中……',
  ob: '跟着屏幕学：<b>Enter</b> 是圆键，<b>空格</b> 是长条键；圆键单击 = 上一步。',
  home: '主页像一个 Agent 的主页：左边小光说事实，右边你的数字分身给建议，分身气泡里的按钮拍板 · <b>左右划</b>去菜单栏的其他几页（消息 / 我的 / 记录）· <b>往上拉</b>拉高成完整对话、抓着对话<b>往下拉</b>收到底部、从时间那一块往下拉出控制中心 · 按住 <b>Enter</b>（圆键）叫 AI 助理 · <b>顶边往下拉</b>是控制中心，点里面的「探索模式」换模式 · <b>长按</b>收起档的时钟换表盘 · 按 <b>H</b> 盖住熄屏。',
  agent: '和小光的完整对话：今天说过的、拍过板的都在这里，往下拖看更早的 · 按住 <b>Enter</b> 说一句，松开发送，可以一句接一句 · 底部按钮拍板 · <b>Enter</b> 单击、点顶上那行字或往下拖它，回到平时；中间上下拖是翻聊天记录。',
  faceup: '扣在桌上：点「3 件要紧」看来源；滑动不响应。',
  list: '从下拉面板右上角的齿轮进来；点按打开；<b>长按 0.6 秒</b>出管理菜单；<b>Enter</b> 单击退回原来那页。',
  lab: '实验室示意页；<b>Enter</b> 单击返回。',
  meetHome: '按住 <b>空格</b> 1–3 秒松开开始录音。',
  meet: '点屏幕任意处或单按 <b>空格</b> = 标记；按住 <b>Enter</b> = 私人备注；再按住 <b>空格</b> 1–3 秒结束。',
  minutes: '点「转成待办」；5 秒内可以撤销，继续录同一场。',
  todo: '点标题行右边的小胶囊直接办事（开录 / 回电 / 去消息 / 发到手机 / 看取件码 / 约车）；点复选框 = 完成（5 秒内可撤销）；点整行或 ⋯ 进详情（说明小字在详情里）；点星期条换天。',
  board: '只留小光的建议：按 P0/P1/P2 排；卡片右侧的按钮<b>直接执行</b>（约车直接确认、取件码直接进码页、回复直接发出），点卡片本身才看理由；底部两个入口：已处理 / 全部消息，再往下是<b>「清空全部消息」</b>（清空后回到空状态页，字更大）；底下的菜单栏切页；<b>Enter</b> 单击退回上一个看过的页面。',
  boardAll: '要你拍板 / 群里在聊什么 / 你关注的都在这；点一条进详情；<b>Enter</b> 单击返回消息。',
  boardDone: '处理过的建议和消息都在这；取件码那条点开还能再看；<b>Enter</b> 单击返回消息。',
  boardAll: '要你拍板、群里在聊什么、你关注的都在这；每条只留标题 + 一行来源小字，摘要点开详情看；<b>Enter</b> 单击返回消息。',
  boardDone: '处理过的建议和消息都留在这：已约车 / 已取件 / 已回复 / 已转待办；取件码点开还能再看；<b>Enter</b> 单击返回消息。',
  boardDetail: '点「转待办」（进今天的时间轴）或「交给手机」；<b>Enter</b> 单击返回。',
  records: '听记、闪记、通话、对话都在这；对话右边标着「→ 待办」的，点进去能跳到那条待办。',
  call: '等 3 秒 AI 代接，或点「我来接」；单按 <b>空格</b> 静音；<b>Enter</b> 不响应。',
  callai: 'AI 在替你接；点「我来接」交回 iPhone。',
  callsum: '点「转待办」。',
  focus: '点圆环开始；原型里 1 秒 = 1 分钟，最后 5 分钟环会变亮。',
  dock: '只有一页。点小条右边的名字换应用（只有四个）；点小光它会跳一下；按 <b>H</b> 盖住熄屏。',
  selfie: '单按 <b>空格</b> = 快门；点右上调补光。',
  settings: '打开「自动回落」，屏幕会自己回到常显。',
  aod: '点屏幕或单按任一键亮屏；两个长按熄屏时照样生效。熄屏的动作是 <b>H</b>（手掌盖住）。',
  out: '朝外：触摸已锁定。按住 <b>空格</b> 开会，告知牌会亮。',
  ai: '松开 <b>Enter</b> 发送。下次说什么，可以在下面的下拉框里选。',
  toggles: '点网络 / 手机圆键进子页；亮度、音量圆键点一下换一档；<b>齿轮</b>进应用与设置；点<b>探索模式</b>（或抓着面板再往下拉）= 这一页撕下来换模式；正在录音时顶上一枚小红点，点它回到录音；<b>Enter</b> 单击收起。',
  life: '卡片栏<b>左右拖</b>；卡片上的按钮直接能点（切歌、开始番茄钟、开关提醒）；点小光换一句话；按住 <b>Enter</b> 说一句做一个应用；这里就是探索模式的主页，<b>Enter</b> 单击不会退回工作模式，回工作模式要下拉两次。',
  bubble: '点「看看」或「稍后」；8 秒不动收回成光点。',
  push: '点「帮我约 / 看看」或另一个按钮；<b>中间那排小按钮点一下就改条件</b>；想改别的，按住 <b>Enter</b> 说一句。',
  ride: '「晚 10 分钟」「换成专车」点一下就改；点「确认叫车」，回首屏看小光脚下那一行变成车的状态。',
  code: '站在柜子前看这一屏；点「取到了」，待办一起勾掉。',
  act: '按这条待办的内容给动作；<b>Enter</b> 单击收起。',
  full: '上下拖着看全文；左边有橙线的是会上标记过的句子。',
  skin: '点一个换形象；点「AI 重画」或按住 <b>Enter</b> 让 AI 画一个新的，10 秒内能撤回。',
  grow: '点「摸一摸」「换配饰」；经验来自工作模式里做完的事。',
  remote: '点三个大键；单按 <b>空格</b> = 播放 / 暂停。',
  mini: '点屏幕试试；<b>Enter</b> 单击返回。',
  gen: 'AI 正在做，约三秒（真机二三十秒）。',
  offline: '手机没连上：按住 <b>Enter</b> 说的话会先存着；在下面「状态」里取消勾选就恢复。',
};
function panelSync() {
  const c = ctxKey(), N = (cur().id === 'cv' && typeof cvNote === 'function' && cvNote()) || NOTES[c] || NOTES.home, m = meanings();
  $('#nowT').textContent = N.t; $('#nowLv').textContent = N.lv;
  $('#nowK').innerHTML = m.map(r => `<div class="kr"><span class="kic ${r[0]}"></span><span>${r[1]}</span><b class="${r[3] ? 'chg' : ''}">${r[2]}</b></div>`).join('');
  $('#why').innerHTML = `<h3>做法与理由 <em>${N.lv}</em></h3>${typeof cvLine === 'function' ? cvLine() : ''}${typeof canvasLine === 'function' && cur().id !== 'cv' ? canvasLine(c) : ''}<h5>怎么做</h5><ul>${N.how.map(x => `<li>${x}</li>`).join('')}</ul><h5>为什么</h5><p>${N.why}</p>`;
  $('#hint').innerHTML = (typeof cvFor === 'function' && cvFor() ? '<b>画布版</b> · 下面的操作说明是按基线写的，以屏幕上为准。' : '') + (HINT[c] || '');
  chainRender(c);
  $('#tLx').innerHTML = `此刻：短按 <b>${m[0][2]}</b> · 1–3 秒松开 <b>${m[1][2]}</b> · 满 5 秒 <b>${m[2][2]}</b>`;
  $('#tRx').innerHTML = `此刻：单击 <b>${m[3][2]}</b> · 按住 <b>${m[4][2]}</b>`;
}
function timelineSync() {
  for (const k of ['L', 'A']) {   // MVP：按住计时看左键和侧边 AI 键
    const s = K[k], span = k === 'L' ? 5000 : 3000;
    let dt = null;
    if (s.down) dt = now() - s.t0; else if (K.last.k === k) dt = K.last.dt;
    $('#t' + k + 'b').classList.toggle('on', s.down);
    $('#t' + k + 'v').classList.toggle('on', s.down);
    if (dt == null) continue;
    const p = Math.min(100, dt / span * 100) + '%';
    $('#t' + k + 'n').style.left = p; $('#t' + k + 'f').style.width = p;
    $('#t' + k + 'v').textContent = (dt / 1000).toFixed(1) + ' s' + (s.down ? '' : ' · 已松开');
  }
}

/* ---------- 链路说明：这一屏用到哪些外部链路、门槛是什么、现在的结论；点「看原型」跳到对应场景 ---------- */
const CH_ST = { pass: ['可做', 'ok'], hold: ['待确认', 'hold'], risk: ['有风险', 'risk'] };
let chCtx = '', chSel = '';
function chainRender(c) {
  const el = $('#chain'); if (!el) return; chCtx = c;
  const here = CHAINS.filter(x => x.ctx.includes(c));
  const row = x => `<button class="chh ${here.includes(x) ? 'here' : ''}" data-cm="${x.id}"><i class="st ${S.deny[x.id] ? 'off' : CH_ST[x.st][1]}"></i><b>${x.n}</b><em>${S.deny[x.id] ? '模拟：不通' : CH_ST[x.st][0]}</em></button>`;
  el.innerHTML = `<h3>链路说明 <em>点一条看清楚</em></h3>${here.length ? `<h5>这一屏用到的</h5>${here.map(row).join('')}<h5>其他</h5>` : ''}${CHAINS.filter(x => !here.includes(x)).map(row).join('')}`;
}
function chainModal() {
  const M = $('#chainM'), x = CHAINS.find(c => c.id === chSel) || CHAINS[0], st = CH_ST[x.st], off = !!S.deny[x.id];
  M.hidden = false;
  M.innerHTML = `<div class="cm-bg" data-cmx></div><div class="cm"><aside><h4>全部链路</h4>${CHAINS.map(c => `<button class="${c.id === x.id ? 'on' : ''}" data-cm="${c.id}"><i class="st ${S.deny[c.id] ? 'off' : CH_ST[c.st][1]}"></i><b>${c.n}</b></button>`).join('')}</aside>
    <section><header><div><small>这条链路决定对应的功能做不做</small><h2>${x.n}</h2></div><span class="cm-st ${st[1]}">${st[0]} · ${x.tag}</span><button class="ib" data-cmx>关闭</button></header>
      <div class="cm-path">${x.path.map((p, i) => `<div class="cm-node"><em>${i + 1}</em><b>${p}</b></div>`).join('<i class="cm-arr">→</i>')}</div>
      <div class="cm-2"><div><h5>门槛：能不能做，卡在哪</h5><p>${x.gate}</p></div><div><h5>不通时怎么降级</h5><p>${x.deny}</p></div></div>
      <div class="cm-sim"><div><h5>在原型里试这条链路通和不通</h5><p>${x.sim}</p></div>
        <div class="cm-act"><div class="segc"><button class="${off ? '' : 'on'}" data-cmd="0">通</button><button class="${off ? 'on' : ''}" data-cmd="1">不通</button></div><button class="ib pr" data-cmgo="${x.sc}">到原型里看 →</button></div></div>
    </section></div>`;
}
function chainOpen(id) { chSel = id || (CHAINS.find(x => x.ctx.includes(chCtx)) || CHAINS[0]).id; chainModal(); }
function chainBind() {
  $('#chain').addEventListener('click', e => { const b = e.target.closest('[data-cm]'); if (b) chainOpen(b.dataset.cm); });
  const cb = $('#chainBtn'); if (cb) cb.addEventListener('click', () => chainOpen());
  const rb = $('#refBtn'); if (rb) rb.addEventListener('click', () => {   // 人在浏览器里看到哪一屏，就把这一屏的编号交给 AI
    const sc = ($('#scenes .sc.on') || {}).dataset || {}, ov = S.ov ? ` · 弹出层 ${S.ov.id}` : '';
    const t = `【原型当前屏】${S.life ? '探索模式' : '工作模式'} · 页面 ${cur().id} · 状态 ${typeof stateKey === 'function' ? stateKey() : '?'}${ov}${sc.s ? ` · 场景 ${sc.s}` : ''} · 姿态 ${S.posture}`;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('已复制：' + t), () => prompt('复制下面这行给 AI', t));
  });
  $('#chainM').addEventListener('click', e => {
    if (e.target.closest('[data-cmx]')) { $('#chainM').hidden = true; return; }
    const c = e.target.closest('[data-cm]'); if (c) { chSel = c.dataset.cm; return chainModal(); }
    const d = e.target.closest('[data-cmd]'); if (d) { S.deny[chSel] = d.dataset.cmd === '1'; if (!S.deny[chSel]) delete S.deny[chSel]; if (S.power === 'on') { if (!S.push) pushNext(); render(''); } chainModal(); panelSync(); return; }
    const g = e.target.closest('[data-cmgo]'); if (g && SC[g.dataset.cmgo]) { $('#chainM').hidden = true; $$('#scenes .sc').forEach(x => x.classList.toggle('on', x.dataset.s === g.dataset.cmgo)); SC[g.dataset.cmgo](); }
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') $('#chainM').hidden = true; });
}

/* ---------- 场景：一键跳到某个状态 ---------- */
function quick(stack, extra = {}) {
  demoStop();
  Object.assign(S, { power: 'on', first: false, lit: true, ov: null, meet: null, focus: null, life: false, lifeSay: null, fresh: false, push: null, pushQ: [], pushLog: {}, ride: null, rideAt: '18:20', lux: false, btab: 'act', link: true, batt: 76, xi: 0, tday: TODAY, handed: {}, bdone: {} });
  const e3 = S.todos.find(t => t.id === 'e3'); if (e3) e3.ai = '18:20 出发正好 · 打车约 25 分钟 · ¥38';
  CUR.busy = false; CUR.on = false; const cl = $('#curL'); if (cl) cl.innerHTML = '';
  $('#optLink').checked = false; $('#optLow').checked = false;
  if (S.posture !== 'self') { S.posture = 'self'; applyPostureChrome(); }
  S.stack = stack.map(x => typeof x === 'string' ? { id: x, p: {} } : x);
  Object.assign(S, extra);
  render('a-fade');
}
const withPush = (k, open) => { quick(['home']); pushSeed(k); render(''); if (open && hv() === 'pet') setTimeout(() => { if (S.push && !S.ov) ACT.pushOpen(); }, 900); };   // 卡片叠 / 一句话：卡就在主页上，不用再弹
const SC = {
  s_off: () => { demoStop(); resetState(); applyPostureChrome(); render('a-fade'); },
  s_ob: () => { demoStop(); resetState(); applyPostureChrome(); S.power = 'on'; S.lit = true; S.stack = [{ id: 'ob', p: { i: 0 } }]; render('a-fade'); },
  s_fresh: () => quick(['home'], { fresh: true }),
  s_home: () => withPush('msg'),
  s_ride: () => withPush('ride', true),
  s_pkg: () => withPush('pkg', true),
  s_pushmsg: () => withPush('msg', true),
  s_hv_chat: () => { HOME_TRY = 'chat'; withPush('ride'); toast('主页方案：对话（现用）'); },
  s_agent: () => { HOME_TRY = 'chat'; withPush('ride'); setTimeout(() => sheetTo('max'), 700); },
  s_hmin: () => { HOME_TRY = 'chat'; withPush('ride'); setTimeout(() => sheetTo('min'), 700); },
  s_face: () => { HOME_TRY = 'chat'; withPush('ride'); setTimeout(() => sheetTo('min'), 700); setTimeout(() => { if (cur().id === 'home' && !S.ov) ACT.facePick(); }, 1800); },
  s_hv_deck: () => { HOME_TRY = 'deck'; withPush('ride'); toast('主页方案：卡片叠 · 只在这次打开时有效'); },
  s_hv_line: () => { HOME_TRY = 'line'; withPush('ride'); toast('主页方案：一句话 · 只在这次打开时有效'); },
  s_hv_pet: () => { HOME_TRY = 'pet'; withPush('msg'); toast('主页方案：11-11 定稿版 · 只在这次打开时有效'); },
  s_board: () => { quick(['home', 'board'], { boardSeen: false }); pushSeed('ride'); render(''); },
  s_zero: () => { quick(['home', 'board']); S.msgCleared = true; S.stack = [{ id: 'board', p: {} }]; render('a-fade'); },   // 消息 · 0 条（刚拿到产品）
  s_todo: () => { if (!todoLeft()) S.todos = clone(TODOS0); quick(['home', 'todo']); },
  s_act: () => { if (!todoLeft()) S.todos = clone(TODOS0); quick(['home', 'todo']); setTimeout(() => ACT.tact('e3'), 800); },
  s_rec: () => quick(['home', 'rec']),
  s_list: () => quick(['home', 'list']),
  s_back: () => quick(['home', 'board', { id: 'boardD', p: { id: 'b1' } }], { boardSeen: true }),
  s_meet: () => quick(['home', 'meetHome']),
  s_full: () => quick(['home', 'rec', { id: 'minutes', p: {} }, 'fullText'], { lastMeet: { title: NEXT.title, dur: 1932000, marks: [1, 2, 3], notes: [] } }),
  s_ai: () => quick(['home']),
  s_call: () => { quick(['home']); setTimeout(simCall, 500); },
  s_qs: () => { withPush('msg'); setTimeout(pullDown, 500); },
  s_curtain: () => { withPush('msg'); setTimeout(pullDown, 500); setTimeout(() => { if (S.ov && S.ov.id === 'tg') curGo(); }, 2400); },
  s_life: () => quick(['home'], { life: true }),
  s_selfie: () => quick(['home', 'selfie'], { life: true }),
  s_mkapp: () => { quick(['home'], { life: true, cards: [] }); setTimeout(() => sayFor('mkapp'), 800); },
  s_skin: () => quick(['home', 'skin'], { life: true }),
  s_grow: () => quick(['home', 'grow'], { life: true }),
  s_remote: () => quick(['home', 'remote'], { life: true }),
  s_dock: () => { quick(['home'], { focus: { start: now(), acc: FOCUS_MS - 9000, run: true }, dockApp: 'focus' }); setPosture('dock'); },
  s_palm: () => { withPush('msg'); setTimeout(palmCover, 900); },
  s_aod: () => { quick(['home']); S.lit = false; render('a-fade'); },
  s_up: () => { quick(['home']); setPosture('up'); },
  s_out: () => { quick(['home']); S.meet = { t0: now() - 754000, marks: [], notes: [], title: NEXT.title }; setPosture('out'); syncChrome(); },
  s_offline: () => { quick(['home'], { link: false }); $('#optLink').checked = true; },
  s_low: () => { withPush('msg'); S.batt = 12; $('#optLow').checked = true; render(''); },
  s_quiet: () => { withPush('ride'); S.meet = { t0: now() - 754000, marks: [200000], notes: [], title: NEXT.title }; render(''); syncChrome(); },
  s_empty: () => { quick(['home', 'todo']); S.todos.forEach(t => { if (isTodo(t) && onDay(t, TODAY)) t.done = true; }); render(''); },
  s_deny: () => { S.deny.ride = true; withPush('ride', true); setTimeout(() => { if (S.ov && S.ov.id === 'push') ACT.pushYes(); }, 2200); toast('这次演示：约车链路没开通', 2400); },
};
function scenesRender() {
  $('#scenes').innerHTML = SCENES.map(g => `<div class="sg"><h4>${g.g}</h4>${g.items.map(it => `<button class="sc" data-s="${it[0]}">${it[1]}</button>`).join('')}</div>`).join('') + '<div class="sg" id="cvGen"></div>';
  $('#scenes').addEventListener('click', e => { const c = e.target.closest('[data-cvs]'); if (c) openCv(c.dataset.cvs); });
  $('#scenes').addEventListener('click', e => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    $$('#scenes .sc').forEach(x => x.classList.toggle('on', x === b));
    SC[b.dataset.s]();
    if (window.parent !== window) parent.postMessage({ bc: 'sceneNow', id: b.dataset.s, name: b.textContent }, '*');
  });
}

/* ---------- 自动演示：真的按住键、点屏、滑手势 ---------- */
function fingerAt(x, y) { const d = document.createElement('div'); d.className = 'fdot'; d.style.left = x + 'px'; d.style.top = y + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 600); }
async function hold(k, ms) { kDown(k); await sleep(ms); kUp(k); }
async function combo(ms) { kDown('L'); kDown('R'); await sleep(ms); kUp('L'); kUp('R'); }
async function tapEl(el) {
  if (!el) return;
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  fingerAt(x, y); await sleep(240);
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y }));
}
const tapSel = sel => tapEl($('#host ' + sel));
async function tapGlass(fx, fy) {
  const r = glass.getBoundingClientRect(), x = r.left + r.width * fx, y = r.top + r.height * fy;
  fingerAt(x, y); await sleep(220);
  let el = document.elementFromPoint(x, y); if (!el || !host.contains(el)) el = $('#scrL .scr');
  if (el) el.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y }));
}
async function pullDemo() {
  const r = glass.getBoundingClientRect();
  fingerAt(r.left + r.width / 2, r.top + 16); await sleep(160);
  fingerAt(r.left + r.width / 2, r.top + r.height * .35); await sleep(160);
  pullDown();
}
async function swipeDemo() {
  const r = glass.getBoundingClientRect();
  fingerAt(r.left + r.width / 2, r.bottom - 16); await sleep(160);
  fingerAt(r.left + r.width / 2, r.bottom - r.height * .35); await sleep(160);
  swipeUp();
}
const DEMO = [
  { t: '两个键一起按 2 秒：开机', d: '单按长条键不响应（防口袋误开）；两个键一起按，圆环转满就开机', run: async () => { resetState(); applyPostureChrome(); render(); await sleep(300); await combo(2300); await sleep(3000); } },
  { t: '首次引导：认识两个键', d: '圆键按住说话，长条键按住录会议', run: async () => { await tapSel('[data-a="obNext"]'); await sleep(4200); await hold('R', 2800); await sleep(1500); await tapSel('[data-a="obNext"]'); await sleep(1200); await hold('L', 1500); await sleep(3000); await tapSel('[data-a="obDone"]'); await sleep(1800); } },
  { t: '新手首屏：干净的一页', d: '只有时间和小光一句话；往上拉，三句可以试的在对话里', run: async () => { if (hv() === 'chat' && sheet() !== 'max') { await sleep(1400); sheetTo('max'); await sleep(1400); } await tapSel('[data-a="trySay"][data-v="pkg"]'); await sleep(6400); await tapSel('[data-a="aiPkgTodo"]'); await sleep(2400); } },
  { t: '圆键单击：退一步', d: '从待办退回主页：时间 · 下一件事 · 一段对话', run: async () => { if (S.ov) closeOv(true); await hold('R', 120); await sleep(900); pushSeed('ride'); render('a-fade'); await sleep(1800); } },
  { t: '主动推送：它说，你判断', d: '一个主话题：小光说事实，你的分身给建议；按钮才算拍板', run: async () => { if (hv() === 'pet') { await tapSel('[data-a="pushOpen"]'); await sleep(2400); return; } await sleep(2600); } },
  { t: '往上拉：展开成完整对话，点一下改条件', d: '今天说过的都在里面；「晚 10 分钟出发」：分身的建议跟着变', run: async () => { if (hv() === 'chat' && sheet() !== 'max') { sheetTo('max'); await sleep(1400); } await tapSel('[data-a="pchip"][data-v="late"]'); await sleep(2000); } },
  { t: '约车：估价 → 确认 → 收回主页', d: '时间下面多一行车的状态', run: async () => { await tapSel('[data-a="pushYes"]'); await sleep(2000); await tapSel('[data-a="rideGo"]'); await sleep(2200); if (sheet() === 'max') { closeChat(); await sleep(1200); } } },
  { t: '菜单栏 · 消息', d: '小光的建议 → 要你拍板 → 群聊 → 关注', run: async () => { await tapSel('.tb[data-v="board"]'); await sleep(3000); const l = $('#host .list'); if (l) l.scrollTo({ top: 420, behavior: 'smooth' }); await sleep(1800); if (l) l.scrollTo({ top: 150, behavior: 'smooth' }); await sleep(900); } },
  { t: '零消息：刚拿到产品，一条数据都没有', d: '新用户的消息页：空状态、字大，不空得难看；点「先看看首屏」回主页', run: async () => { if (S.ov) closeOv(true); S.msgCleared = true; S.stack = [{ id: 'board', p: {} }]; render('a-fade'); await sleep(1800); } },
  { t: '消息详情：转待办 / 交给手机', d: '看完就变成要做的事', run: async () => { await tapSel('[data-a="bd"]'); await sleep(1500); await tapSel('[data-a="bdTodo"]'); await sleep(1400); await tapSel('[data-a="handoff"]'); await sleep(3000); } },
  { t: '菜单栏 · 我的', d: '待办下面直接有动作：看取件码', run: async () => { await tapSel('.tb[data-v="todo"]'); await sleep(1800); const l = $('#host .list'); if (l) l.scrollTo({ top: 260, behavior: 'smooth' }); await sleep(1200); await tapSel('.qa[data-a="actCode"]'); await sleep(2400); await tapSel('[data-a="codeDone"]'); await sleep(1500); } },
  { t: '菜单栏 · 记录，再一步步退', d: '切标签也记进历史：记录 → 我的 → 消息 → 主页', run: async () => { if (S.ov) closeOv(true); await tapSel('.tb[data-v="rec"]'); await sleep(1800); for (let i = 0; i < 3 && S.stack.length > 1; i++) { await hold('R', 120); await sleep(1100); } } },
  { t: '下拉面板的齿轮：应用与设置', d: '应用不占菜单栏；圆键单击退回原来那页', run: async () => { if (S.ov) closeOv(true); goHome('a-fade'); await sleep(500); await pullDemo(); await sleep(1300); await tapSel('[data-a="qsApps"]'); await sleep(2000); await hold('R', 120); await sleep(1100); } },
  { t: '按住长条键 1–3 秒：开会', d: '充能环从左下长出，松开开始', run: async () => { goHome('a-fade'); await sleep(500); await hold('L', 1700); await sleep(2000); await tapGlass(.5, .62); await sleep(1200); } },
  { t: '结束 → 纪要 → 全文', d: '三句话逐句浮现；全文整篇回到背夹', run: async () => { await hold('L', 1600); await sleep(3600); await tapSel('[data-a="fullText"]'); await sleep(2400); } },
  { t: '来电：3 秒后 AI 代接', d: '圆键不响应，防误挂', run: async () => { goHome('a-fade'); await sleep(500); simCall(); await sleep(15000); await tapSel('[data-a="callTodo"]'); await sleep(1200); } },
  { t: '从顶边往下拉', d: '控制中心：一排四个圆键，探索模式 + 设置（开始录音只用长条键）', run: async () => { if (S.ov) closeOv(true); goHome('a-fade'); await sleep(600); await pullDemo(); await sleep(2400); } },
  { t: '抓着面板再往下拉', d: '像撕日历：这一页掉下去，底下就是探索模式（点「探索模式」也是这一下）', run: async () => { await dragCurtain(); await sleep(1600); } },
  { t: '探索模式：卡片栏', d: '左右滑；卡片上的按钮直接能点', run: async () => { const r = $('#host .rail'); if (r) { r.scrollTo({ left: RAIL_W * 4, behavior: 'smooth' }); await sleep(1400); railSnap(r); } await tapSel('.rmb[data-v="play"]'); await sleep(1200); if (r) { r.scrollTo({ left: 0, behavior: 'smooth' }); await sleep(900); railSnap(r); } await tapSel('[data-a="poke"]'); await sleep(1400); } },
  { t: '按住圆键：做一个小应用', d: '四步进度 → 变成一张新卡', run: async () => { await hold('R', 2600); await sleep(5200); await tapSel('[data-a="aiOpenApp"]'); await sleep(1400); await tapSel('[data-a="cup"]'); await sleep(900); await hold('R', 120); await sleep(1400); } },
  { t: '换个形象', d: '四套预置，AI 也能重画；圆键单击退到探索首页为止', run: async () => { S.xi = 2; render(''); await sleep(600); await tapSel('.xk[data-v="skin"]'); await sleep(1400); await tapSel('.sko[data-v="mint"]'); await sleep(1400); await tapSel('.sko[data-v="glow"]'); await sleep(900); await hold('R', 120); await sleep(1200); await hold('R', 120); await sleep(1400); } },
  { t: '再拉一次：回工作模式', d: '两个模式互相切都是这个动作', run: async () => { await pullDemo(); await sleep(1600); await dragCurtain(); await sleep(1600); } },
  { t: '手掌盖住：熄屏', d: '背夹和底座都一样；长条键短按不再熄屏', run: async () => { palmCover(); await sleep(2800); } },
  { t: '放上底座：只有一页', d: '时间、小光、一条可换的小条', run: async () => { setPosture('dock'); await sleep(2200); await tapSel('[data-a="dockApp"]'); await sleep(1300); await tapSel('[data-a="dockApp"]'); await sleep(1300); setPosture('self'); await sleep(1000); } },
  { t: '两个键一起按 2 秒：关机（先确认）', d: '弹出「要关机吗」：点「关机」才关，点「取消」回去', run: async () => { await combo(2300); await sleep(1600); await tapSel('[data-a="pwrGo"]'); await sleep(2400); } },
];
async function dragCurtain() {
  if (!(S.ov && S.ov.id === 'tg') || !CUR.on) return;
  const r = glass.getBoundingClientRect(), s = scaleNow();
  for (let i = 1; i <= 8; i++) { const d = i * 18; fingerAt(r.left + r.width * .7, r.top + (200 + d) * s); curSet(Math.min(600, CUR.y0 + d), false); await sleep(70); }
  curGo(); await sleep(900);
}
const demo = { i: 0, cur: -1, run: false, busy: false };
function demoRender() {
  $('#steps').innerHTML = DEMO.map((s, i) => `<button class="stp ${i < demo.i && i !== demo.cur ? 'done' : ''} ${i === demo.cur ? 'on' : ''}" data-i="${i}"><i>${i + 1}</i><span class="st-t"><b>${s.t}</b><span>${s.d}</span></span></button>`).join('');
  $('#demoN').textContent = `${DEMO.length} 步 · 约 3 分钟`;
  $('#dPlay').textContent = demo.run ? '❚❚ 暂停' : (demo.i > 0 && demo.i < DEMO.length ? '▶ 继续' : '▶ 自动演示');
  const on = $('#steps .stp.on'); if (on) on.scrollIntoView({ block: 'nearest' });
}
async function demoStep(i) {
  if (demo.busy) return; demo.busy = true; demo.cur = i; demoRender();
  try { await DEMO[i].run(); } catch (e) { console.warn('演示步骤出错', e); }
  demo.busy = false; demo.cur = -1; demo.i = i + 1; demoRender();
}
async function demoPlay() {
  if (demo.run) { demoStop(); return; }
  if (demo.i >= DEMO.length) demo.i = 0;
  demo.run = true; demoRender();
  while (demo.run && demo.i < DEMO.length) { await demoStep(demo.i); await sleep(400); }
  demo.run = false; demoRender();
}
function demoStop() { demo.run = false; if (typeof demoRender === 'function' && $('#steps')) demoRender(); }

/* ---------- 绑定与启动 ---------- */
function bindKeys() {
  const map = { ' ': 'L', Spacebar: 'L', Enter: 'R', x: 'R', X: 'R', a: 'A', A: 'A' };   // MVP：A = 侧边 AI 键，X / Enter = 右键
  addEventListener('keydown', e => { if ((e.key === 'h' || e.key === 'H') && !(e.target.closest && e.target.closest('select,input,textarea'))) palmCover(); });
  addEventListener('keydown', e => {
    const k = map[e.key]; if (!k) return;
    if (e.target.closest && e.target.closest('select,input,textarea')) return;
    e.preventDefault(); if (e.repeat) return; kDown(k);
  });
  addEventListener('keyup', e => { const k = map[e.key]; if (!k) return; if (e.target.closest && e.target.closest('select,input,textarea')) return; e.preventDefault(); kUp(k); });
  addEventListener('keydown', e => { if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !(e.target.closest && e.target.closest('select,input,textarea'))) { e.preventDefault(); if (typeof volKey === 'function') volKey(e.key === 'ArrowUp' ? 1 : -1); } });
  for (const v of ['VU', 'VD']) { const b = $('#k' + v); if (b) b.addEventListener('click', () => { if (typeof volKey === 'function') volKey(v === 'VU' ? 1 : -1); }); }
  for (const k of ['L', 'R', 'A']) {
    const b = $('#k' + k);
    b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} kDown(k); });
    b.addEventListener('pointerup', () => kUp(k));
    b.addEventListener('pointercancel', () => kUp(k));
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('keydown', e => e.preventDefault());
  }
  addEventListener('blur', () => { kUp('L'); kUp('R'); kUp('A'); });
}
function bindPanel() {
  $('#posture').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) setPosture(b.dataset.p); });
  $('#simCall').addEventListener('click', () => simCall());
  $('#palm').addEventListener('click', () => palmCover());
  chainBind();
  $('#optLink').addEventListener('change', e => { S.link = !e.target.checked; if (S.power === 'on') { if (S.link && !S.push && !S.fresh) pushNext(); render(''); } });
  $('#optLow').addEventListener('change', e => { S.batt = e.target.checked ? 12 : 76; if (S.power === 'on') render(''); });
  $('#optNight').addEventListener('change', e => { S.night = e.target.checked; if (S.power === 'on' && !S.lit) render('a-fade'); });
  $('#wx').addEventListener('change', e => { S.wx = e.target.value; S.lifeSay = null; if (S.power === 'on') render(''); });
  $('#dPlay').addEventListener('click', demoPlay);
  $('#dNext').addEventListener('click', () => { demoStop(); if (demo.i >= DEMO.length) demo.i = 0; demoStep(demo.i); });
  $('#dReset').addEventListener('click', () => { demoStop(); demo.i = 0; SC.s_off(); demoRender(); });
  $('#steps').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b || demo.busy) return; demoStop(); demoStep(+b.dataset.i); });
  addEventListener('resize', fit);
}
/* ---------- 与画布互通（在合成文件里运行时） ---------- */
const IN_PACK = window.parent !== window;
let CANVAS = null;
const CTX2NODE = { home: 'ix-clip', agent: 'ix-clip', faceup: 'ix-switch', out: 'ix-switch', aod: 'ix-clip', list: 'ix-apps', meetHome: 'work-meeting', meet: 'work-meeting', minutes: 'work-meeting', records: 'work-meeting',
  todo: 'work-todo', board: 'work-digest', boardDetail: 'work-digest', boardAll: 'work-digest', boardDone: 'work-digest', ai: 'work-voice', call: 'call-answer', callai: 'call-answer', callsum: 'call-summary', focus: 'work-focus', dock: 'ix-desk',
  selfie: 'life-selfie', bubble: 'ix-pet', ob: 'ix-boot', boot: 'ix-boot', off: 'ix-keys', toggles: 'ix-qs', face: 'ix-clip', life: 'life-mode', settings: 'ix-apps', lab: 'lab-app', push: 'ix-push', ride: 'ix-push', code: 'ix-push', act: 'work-todo', records: 'ix-hub', mini: 'lab-app', gen: 'lab-app', skin: 'life-skin', grow: 'life-pet', remote: 'lab-remote', full: 'work-meeting', offline: 'ix-states' };
function canvasLine(c) {
  const n = CANVAS && CANVAS.get(CTX2NODE[c]); if (!n) return '';
  return `<div class="cnl"><span class="cnp ${n.pri}">${n.pri === 'TBD' ? '待定' : n.pri === 'CUT' ? '砍掉' : n.pri}</span><div><small>画布里对应的卡</small><b>${n.title}</b>${n.verdict ? ` · ${n.verdict}` : ''}</div><button class="ib" data-node="${n.id}">在画布里看 →</button></div>`;
}
/* ---------- 画布改过 / 新画的屏 → 原型：画布每次保存都随 nodes 消息发来 ----------
   改过的基线屏按「版型:状态」(stateKey) 替换原型里的同一屏，按钮的 data-a 保留，照样能点；
   AI 新画的屏放进左栏「画布里的屏」，单击圆键返回。原型这边再清洗一遍（协作时 HTML 来自别人的保存）。 */
let CV = new Map(), CV_GEN = [], CV_ID = new Map(), CV_MISS = new Map(), CV_SIG = '';   // CV_MISS：同一屏里还没跟着改的状态 → 提示
const CV_BASE = new Set();   // 右栏点了「看基线对比」的状态
const cvEsc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function cvParse(html) {
  const tmp = document.createElement('div');
  tmp.innerHTML = `<div class="scr">${cleanHTML(html)}</div>`;
  let scr = tmp.firstElementChild;
  const lays = [...tmp.querySelectorAll(':scope > .lay'), ...scr.querySelectorAll(':scope > .lay, :scope > .scr > .lay')];
  lays.forEach(l => l.remove());
  while (scr.children.length === 1 && scr.firstElementChild.classList.contains('scr')) scr = scr.firstElementChild;
  return { scr: scr.innerHTML, ov: lays.length ? lays.map(l => l.innerHTML).join('') : null };
}
function cvLoad(list) {
  const sig = JSON.stringify(list || []); if (sig === CV_SIG) return false; CV_SIG = sig;
  CV = new Map(); CV_GEN = []; CV_ID = new Map(); CV_MISS = new Map();
  const fams = new Map();   // 卡片 id → {fam: [[key, 状态名]], done: Set(改过的 key)}
  for (const x of list || []) {
    const e = Object.assign(cvParse(x.html), { id: x.id, title: x.title || '', changes: x.changes || [], node: x.node || '', how: x.how || '', sub: x.sub || '', stale: !!x.stale });
    if (x.key && PRE[x.key]) {
      CV.set(x.key, e);
      if (!CV_ID.has(x.id) || x.cur) CV_ID.set(x.id, x.curKey && PRE[x.curKey] ? x.curKey : x.key);
      if (Array.isArray(x.fam)) { const f = fams.get(x.id) || { fam: x.fam, done: new Set() }; f.done.add(x.key); fams.set(x.id, f); }
    } else { CV_GEN.push(e); CV_ID.set(x.id, ''); }
  }
  for (const [id, f] of fams) {
    const names = f.fam.filter(([k]) => f.done.has(k)).map(([, n]) => n);
    for (const [k] of f.fam) if (!f.done.has(k) && !CV.has(k) && PRE[k]) CV_MISS.set(k, { id, names });
  }
  return true;
}
function cvFor() {
  if (cur().id === 'cv') return null;            // 新画的屏走 SCR.cv
  const k = stateKey(); if (!k || CV_BASE.has(k)) return null;
  const e = CV.get(k); if (!e) return null;
  return S.ov ? Object.assign({}, e, { key: k, scr: null, ov: e.ov != null ? e.ov : e.scr }) : Object.assign({}, e, { key: k, ov: null });
}
SCR.cv = p => { const g = CV_GEN.find(x => x.id === p.id); return g ? g.scr : '<div class="board"><div class="h sm">画布里已经没有这一屏</div><div class="m sm">单击圆键返回</div></div>'; };
function openCv(id) {
  const key = CV_ID.get(id);
  if (key === undefined) return toast('画布里没有这一屏了');
  demoStop();
  if (key) { CV_BASE.delete(key); PRE[key](); applyPostureChrome(); render('a-fade'); }
  else quick(['home', { id: 'cv', p: { id } }]);
  $$('#scenes .sc').forEach(x => x.classList.toggle('on', x.dataset.cvs === id));
}
function cvGenRender() {
  const el = $('#cvGen'); if (!el) return;
  const ed = [...new Map([...CV.values()].map(e => [e.id, e])).values()], n = ed.length + CV_GEN.length;   // 一张卡改了几个状态也只列一次
  el.innerHTML = n ? `<h4>画布里的屏 · ${n}</h4>${ed.map(e => `<button class="sc" data-cvs="${cvEsc(e.id)}">✎ ${cvEsc(e.title || '改过的一屏')}</button>`).join('')}${CV_GEN.map(g => `<button class="sc" data-cvs="${cvEsc(g.id)}">✦ ${cvEsc(g.title || '新画的一屏')}</button>`).join('')}` : '';
}
function cvNote() {
  const g = CV_GEN.find(x => x.id === (cur().p || {}).id); if (!g) return null;
  const how = String(g.how || '').split('\n').filter(Boolean);
  return { t: g.title || '画布里新画的一屏', lv: 'AI', how: how.length ? how : ['还没写交互说明：在画布里这张卡旁边的说明卡上补'], why: g.sub || 'AI 在画布里新画的界面，还没并入主线。' };
}
function cvLine() {
  if (cur().id === 'cv') { const g = CV_GEN.find(x => x.id === (cur().p || {}).id); return g ? `<div class="cvn"><b>画布里新画的一屏 · 还没并入主线</b><div class="cvb">${g.node ? `<button class="ib" data-node="${cvEsc(g.node)}">在画布里看 →</button>` : ''}</div></div>` : ''; }
  const k = stateKey(), e = k && CV.get(k);
  if (!e) { const m = k && CV_MISS.get(k); return m ? `<div class="cvn base"><b>这一屏的「${cvEsc(m.names.join(' / '))}」在画布里改过，这个状态还没跟着改</b><small>原型走到这里还是基线。在画布里选中这一屏，点「✦ 把改动同步过去」，其它状态会一起改，并对照基线保留交互。</small><div class="cvb"><button class="ib" data-node="${cvEsc(m.id)}">在画布里看 →</button></div></div>` : ''; }
  const base = CV_BASE.has(k);
  return `<div class="cvn ${base ? 'base' : ''}"><b>${base ? '正在看基线（原型自带的这一屏）' : e.stale ? '这一屏用的是画布里的改版，但它是在旧版原型上改的' : '这一屏用的是画布里改过的版本'}</b>${!base && e.stale ? '<small>原型这一屏后来更新过。点「看基线对比」看新版；到画布里这张屏上选「去掉旧改动，用新版」或「保留这版」。</small>' : ''}${e.changes.length ? `<small>改过：${cvEsc(e.changes.slice(-3).join('；'))}</small>` : ''}<div class="cvb"><button class="ib" data-cvb="${k}">${base ? '换回画布版' : '看基线对比'}</button><button class="ib" data-node="${cvEsc(e.id)}">在画布里看 →</button></div></div>`;
}
addEventListener('message', e => {
  const d = e.data || {};
  if (d.bc === 'nodes') { CANVAS = new Map((d.list || []).map(n => [n.id, n])); if (cvLoad(d.screens)) { cvGenRender(); if (S.power === 'on') render(''); } panelSync(); }
  if (d.bc === 'scene' && typeof d.id === 'string' && d.id.startsWith('cv:')) openCv(d.id.slice(3));
  if (d.bc === 'scene' && SC[d.id]) { $$('#scenes .sc').forEach(x => x.classList.toggle('on', x.dataset.s === d.id)); SC[d.id](); }
});
$('#why').addEventListener('click', e => {
  const cb = e.target.closest('[data-cvb]'); if (cb) { const k = cb.dataset.cvb; if (CV_BASE.has(k)) CV_BASE.delete(k); else CV_BASE.add(k); render(''); return; }
  const b = e.target.closest('[data-node]'); if (b && IN_PACK) parent.postMessage({ bc: 'goNode', id: b.dataset.node }, '*');
});
/* 启动挪到 boot.js：MVP 的覆盖（next.js / phone.js）要在启动前跑完 */

/* ============ 两个模式（11-11 定稿）：覆盖 screens.js / flows.js 里的同名版型和动作 ============
   层级：第一层 首屏（常驻）→ 第二层 菜单栏（消息 / 主页 / 我的 / 记录，主页在第二格）→ 第三层 详情 → 第四层 操作面板或交给手机。
   工作模式 ⇄ 探索模式：屏幕顶边一直垂着一小截灯绳；下拉是快捷设置，小光挂在灯绳上，再拉一下就把另一个模式拉下来（engine.js 的 curGo）。 */
Object.assign(IC, {
  car: '<path d="M5 16l1.5-5.5A2 2 0 0 1 8.4 9h7.2a2 2 0 0 1 1.9 1.5L19 16M4 16h16v3H4z"/><circle cx="7.5" cy="19" r="1.3"/><circle cx="16.5" cy="19" r="1.3"/>',
  box: '<path d="M3 8l9-4 9 4v9l-9 4-9-4z"/><path d="M3 8l9 4 9-4M12 12v9"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  remote: '<rect x="7" y="2" width="10" height="20" rx="4"/><circle cx="12" cy="8" r="2"/><path d="M12 14v3"/>',
  more: '<circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/>',
  nav: '<path d="M21 3L3 10l7 2 2 7z"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<path d="M8 5l11 7-11 7z"/>', pause: '<path d="M8 5v14M16 5v14"/>',
  prev: '<path d="M18 5L8 12l10 7zM6 5v14"/>', next: '<path d="M6 5l10 7-10 7zM18 5v14"/>',
  msg: '<path d="M4 5h16v11H9l-5 4z"/>', grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  umb: '<path d="M3 12a9 9 0 0 1 18 0zM12 12v7a2 2 0 0 1-4 0"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>', coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10h4a1.5 1.5 0 0 1 0 3h-3"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>', leaf: '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14zM5 19l8-8"/>',
  bolt: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',
  chevD: '<path d="M6 9l6 6 6-6"/>',
  chevU: '<path d="M6 15l6-6 6 6"/>',
  home: '<path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M10.3 3h3.4l.5 2.4 1.6.9 2.3-.8 1.7 2.9-1.8 1.6v1.9l1.8 1.6-1.7 2.9-2.3-.8-1.6.9-.5 2.4h-3.4l-.5-2.4-1.6-.9-2.3.8-1.7-2.9 1.8-1.6v-1.9L3.9 8.4l1.7-2.9 2.3.8 1.6-.9z"/>',
  music: '<path d="M9 18V5l10-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  case: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.2A2.2 2.2 0 0 1 11.2 3h1.6A2.2 2.2 0 0 1 15 5.2V7M3 12.5h18"/>', chat: '<path d="M4 6h16v10H10l-4 4v-4H4z"/>',
});
const DATE_TXT = '周四 · 11月26日';   // MVP
const den = k => !!S.deny[k];                       // 这条链路没开通（「链路说明」里可以逐条关，看降级后的样子）
const msgLeft = () => den('digest') || S.fresh || S.msgCleared ? 0 : BOARD.filter(b => !S.handed[b.id] && !(S.bdone && S.bdone[b.id])).length;
const ME = { b1: '结构件延期一天，我可以替你回「接受」', b2: '新报价低 6%，我先记着周四前要回', b3: '我可以帮你回 Alex：7 点能到', g1: '#hardware 聊了 32 条，结论只有一个', g2: '产品群：周五看两版公仔草图' };
const findItem = id => S.todos.find(t => t.id === id) || TRACK.find(t => t.id === id);
const wxTxt = () => (WEATHER[S.wx] || WEATHER.cloud).t;
const ridePrice = () => S.lux ? '专车 · 约 ¥62' : '快车 · 约 ¥38';
const CORD = '';   // 11-11 晚：主页上的灯绳和小红点去掉；11-11 夜：面板上的「往下撕」票根也去掉，换模式点「探索模式」（抓着面板再往下拉照样能撕）

/* 控制中心的实心图标（参考 Apple Watch 控制中心的图标风格：实心、粗线、圆头） */
const FI = {
  wifi: '<path d="M3.6 9.4a12 12 0 0 1 16.8 0M6.9 12.7a7.3 7.3 0 0 1 10.2 0" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="17.2" r="2.1"/>',
  phone: '<rect x="8.4" y="3.2" width="7.2" height="17.6" rx="2.2" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="10.6" y="17" width="2.8" height="1.6" rx=".8"/><path d="M5 8.6a5.6 5.6 0 0 0 0 6.8M19 8.6a5.6 5.6 0 0 1 0 6.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  moon: '<path d="M14.6 3.1a8.9 8.9 0 1 0 6.3 12.1A7.1 7.1 0 0 1 14.6 3.1z"/>',
  sun: '<circle cx="12" cy="12" r="4.3"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.5 1.5M17.1 17.1l1.5 1.5M5.4 18.6l1.5-1.5M17.1 6.9l1.5-1.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  vol: '<path d="M3.5 9.3h3.6L11.8 5v14l-4.7-4.3H3.5z"/><path d="M15 9.2a4.2 4.2 0 0 1 0 5.6M17.8 6.6a8 8 0 0 1 0 10.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  spark: '<path d="M11 2.6l2.1 5.8 5.8 2.1-5.8 2.1L11 18.4l-2.1-5.8-5.8-2.1 5.8-2.1z"/><path d="M18.6 14.6l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z"/>',
  work: '<path fill-rule="evenodd" d="M9.2 3.8h5.6a1.7 1.7 0 0 1 1.7 1.7v1.6h3.4a1.8 1.8 0 0 1 1.8 1.8v9.3a1.8 1.8 0 0 1-1.8 1.8H4.1a1.8 1.8 0 0 1-1.8-1.8V8.9a1.8 1.8 0 0 1 1.8-1.8h3.4V5.5a1.7 1.7 0 0 1 1.7-1.7zm.3 1.9v1.4h5V5.7z"/>',
  gear: '<path fill-rule="evenodd" d="M10.3 2.6h3.4l.5 2.4 1.6.9 2.3-.8 1.7 2.9-1.8 1.6v1.9l1.8 1.6-1.7 2.9-2.3-.8-1.6.9-.5 2.4h-3.4l-.5-2.4-1.6-.9-2.3.8-1.7-2.9 1.8-1.6v-1.9L3.9 8l1.7-2.9 2.3.8 1.6-.9zM12 8.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4z"/>',
};
const fi = n => `<svg class="fi" viewBox="0 0 24 24" fill="currentColor">${FI[n]}</svg>`;

/* ---------- 主动推送：排队，一次只出一条；决定过的留在「消息」里 ---------- */
const pushOk = k => !S.pushLog[k] && !!PUSHES[k] && (typeof trigOk !== 'function' || trigOk(k));   // MVP：每条推送有自己的门槛（next.js 的 TRIG）
function pushNext() { const k = S.pushQ.find(pushOk); S.push = k ? Object.assign({ id: k }, PUSHES[k]) : null; }
function pushSeed(first) { S.pushLog = {}; S.pushQ = PUSH_ORDER.slice(); if (first) S.pushQ = [first].concat(S.pushQ.filter(k => k !== first)); pushNext(); }
function pushDone(st) {
  const p = S.push; if (!p) return;
  const i = S.pushQ.filter(pushOk).indexOf(p.id);
  if (hv() === 'chat') talkDecided(p, st);   // 对话方案：拍过板的事留在对话记录里
  S.pushLog[p.id] = st; S.push = null;
  if (hv() !== 'pet') {   // 卡片叠 / 一句话：后面那张马上补上来（看到第几张就接着第几张），不空等
    const L = S.pushQ.filter(pushOk), k = L.length ? L[i >= 0 && i < L.length ? i : 0] : null;
    if (k && !S.fresh) { S.push = Object.assign({ id: k }, PUSHES[k]); S.deckDir = 1; }
    return;
  }
  setTimeout(() => { if (S.power !== 'on' || S.push || S.fresh) return; pushNext(); if (S.push && cur().id === 'home' && !S.ov && S.lit && !S.life) render(''); }, 2600);
}
const pushWait = () => S.pushQ.filter(pushOk).length;
const deckList = () => S.pushQ.filter(pushOk);      // 还没决定的建议，按队列顺序

/* ---------- 第一层 · 工作首屏：三个方案（画布「素材」栏里都能看，左栏「主页方案」里能试）----------
   deck 卡片叠（11-11 晚采用）：时间缩到左上，小光缩成右上角的头像；要你决定的事直接是主页上的一张卡，
        左右滑看下一件（滑过去不算决定），卡上的按钮才算拍板；条件点一下就改，细节点标题展开。
   line 一句话：时间居中，小光缩成气泡前的头像，一句话 + 两个小按钮，也能左右滑。
   pet  11-11 定稿版：时间 → 下一件事 → 居中的小光，它脚下一行，点开是卡。
   chat 对话（11-11 晚用户选定，从「一句话」长出来）：像 Telegram / WhatsApp / 微信的一个对话，一屏最多两句、一次一个主话题（不左右换；左右划切菜单栏的几页）——
        左边小光说客观信息和分析，右边是你的数字分身给建议、补充信息，决定的按钮就在分身那句话里；左右滑换一件。
   采用哪版改 HOME_V；HOME_TRY 是左栏里试的那一版，只在这次打开时有效；S.homeV 只给截图用。 */
const HOME_V = 'chat';
let HOME_TRY = '';
const hv = () => S.homeV || HOME_TRY || HOME_V;
SCR.home = () => hv() === 'pet' ? homePet() : homeDeck(hv());

const pushTitle = p => p.id === 'ride' ? `我可以帮你约 ${S.rideAt} 的车` : p.tt;
const chipSel = (p, c) => p.id === 'ride' && ((c === 'late' && S.rideAt === '18:30') || (c === 'lux' && S.lux));
const deckIn = () => { const d = S.deckDir || 0; S.deckDir = 0; return d > 0 ? 'in-r' : d < 0 ? 'in-l' : ''; };
function deckCard(p, L) {
  const i = Math.max(0, L.indexOf(p.id)), n = L.length;
  return `<div class="hd-deck" data-deck>${n > 2 ? '<i class="hd-g g2"></i>' : ''}${n > 1 ? '<i class="hd-g g1"></i>' : ''}
    <div class="hd-card ${deckIn()}" data-card>
      <div class="hd-k"><span class="pic">${ic(p.ic)}</span><span>${p.src}</span>${n > 1 ? `<em class="n">${i + 1}<i>/</i>${n}</em>` : ''}</div>
      <div class="hd-t tap" data-a="pushOpen">${pushTitle(p)}</div>
      <div class="hd-b tap" data-a="pushOpen">${p.body}${p.id === 'ride' ? ` ${ridePrice()}。` : ''}</div>
      <div class="hd-c">${p.chips.map(c => `<span class="rp tap ${chipSel(p, c[1]) ? 'sel' : ''}" data-a="pchip" data-v="${c[1]}">${c[0]}</span>`).join('')}</div>
      <div class="hd-btn"><span class="btn a tap" data-a="pushYes">${p.yes}</span><span class="btn g tap" data-a="pushNo">${p.no}</span></div>
    </div></div>`;
}
function lineCard(p, L) {
  const i = Math.max(0, L.indexOf(p.id)), n = L.length;
  return `<div class="hl-say" data-deck><div class="hl-b ${deckIn()}" data-card>
    <div class="hl-t tap" data-a="pushOpen">${p.id === 'ride' ? p.pill.replace('18:20', S.rideAt) : p.pill}</div>
    <div class="hl-btn"><span class="btn a tap" data-a="pushYes">${p.yes}</span><span class="btn g tap" data-a="pushNo">${p.no}</span>${n > 1 ? `<em class="n">${i + 1} / ${n}</em>` : ''}</div></div></div>`;
}
/* 对话方案：主页像一个 Agent 的主页。
   收起时：时间 + 一段两句话的对话（左边小光讲事实和分析，右边你的数字分身给建议，决定的按钮就在分身那句话里）。
   往上拉（或点小光那句话）= 进入 Chat Agent 模式，换一种形态：完整的对话记录，条件和两个决定按钮挪到底部；
   按住圆键（AI 键）就在这个窗口里一句接一句地说。
   圆键单击、点顶上那行字或往下拖它，回到平时。
   字按手表的排版规范换算（这块屏约 236 ppi，Apple Watch 约 329 ppi，手表 17pt 正文 ≈ 这里 24px）：
   正文 24px、辅助 20px、最小 18px；按钮高 60px（≈ 44pt 触控）；每句最多两行（小光一句 ≤ 26 字，分身一句 ≤ 30 字）。 */
const twCar = () => `${S.lux ? '专车' : '快车'}约 ¥${S.lux ? 62 : 38}，${S.rideAt === '18:30' ? '18:55' : '18:45'} 到`;
const TWIN = {
  ride: p => ({ tag: `${S.rideAt} 出发去晚饭`, info: `19:00 鹿港小镇晚饭，路上约 25 分钟，${S.rideAt} 出发${S.rideAt === '18:20' ? '正好' : '也来得及'}`,
    say: den('ride') ? '还不能直接叫车，我把目的地发到你手机滴滴' : `帮你叫${twCar()}`, yes: [den('ride') ? '发到手机' : p.yes, 'pushYes'], chips: p.chips }),
  pkg: p => ({ tag: '快递到丰巢了', info: '键帽样品到楼下丰巢了，今晚 22:00 前要取',
    say: den('pkg') ? '取件码在手机短信里，下楼前看一眼' : '下班路过时取，取件码我记着', yes: [p.yes, 'pushYes'], chips: p.chips }),
  msg: p => ({ tag: 'Mia 在等你答复', info: 'Mia 问外壳能不能顺延到周五，今天要答复',
    say: '建议接受：节点不变，还省下 8% 加急费', yes: ['替我回「接受」', 'pchip', 'reply'], chips: [['先看原文', '', 'pushYes']] }),
  rain: p => ({ tag: '明早有雨', info: '明早有雨，去工厂路上会多 10 分钟左右',
    say: '把提醒改到 08:40 出发，稳一点', yes: [p.yes, 'pushYes'], chips: p.chips }),
};
const twinOf = p => (TWIN[p.id] || (() => ({ info: p.body, say: p.tt, yes: [p.yes, 'pushYes'], chips: p.chips || [] })))(p);

/* 对话记录：今天早些时候的几句 + 拍过板的事 + 按住 AI 键说的话（S.talk，开机时从 TALK0 起头） */
const TALK0 = [   // MVP：早上第一次亮屏的简报也在对话里
  { t: '08:58', who: 'xg', x: '早上好。今天 3 件事：14:30 产品评审，19:00 和 Alex 吃饭，周五去上海' },
  { t: '08:58', who: 'xg', x: '会前 5 分钟叫你入会，晚饭前提醒你叫车，机票我先比着' },
  { who: 'me', x: '好' },
  { t: '11:05', who: 'xg', x: '样机照片发给李娜了，那条待办我勾掉了' },
]
const talk = () => S.talk || (S.talk = TALK0.map(x => Object.assign({}, x)));
const talkDecided = (p, st) => talk().push({ t: clockTxt(), who: 'xg', x: twinOf(p).info }, { who: 'sys', x: st });

const meAv = '<div class="hc-av me">我</div>';
const xgAv = (mood, o) => `<div class="hc-av xg tap" data-a="pet">${blob(mood, .3, '', o.acc)}</div>`;
const xgSay = (av, t, side = '', a = 'chatOpen') => `<div class="hc-m xg">${av}<div class="hc-b tap" data-a="${a}"><div class="hc-t">${t}</div></div>${side}</div>`;
const twinSay = (w, btns = '') => `<div class="hc-m me">${meAv}<div class="hc-b"><div class="hc-k">分身建议</div><div class="hc-t">${w.say}</div>${btns}</div></div>`;
const chipHTML = (p, c) => `<span class="rp tap ${chipSel(p, c[1]) ? 'sel' : ''}" data-a="${c[2] || 'pchip'}" data-v="${c[1]}">${c[0]}</span>`;
const decideBar = (p, w, cls) => `<div class="${cls}"><span class="btn a tap" data-a="${w.yes[1]}" ${w.yes[2] ? `data-v="${w.yes[2]}"` : ''}>${w.yes[0]}</span><span class="btn g tap" data-a="pushNo">${p.no}</span></div>`;
const offText = (k, off) => off === 'link' ? '连不上手机。这句话先存在背夹，连上后我再办' : k === 'mkapp' ? '这台还不能做应用，可以在手机 App 里加现成的' : k === 'skin' ? '现在只能换预置的四套形象' : '取件码在手机短信里，我读不到';
function talkHTML(m) {
  const t = m.t ? `<div class="ag-t n">${m.t}</div>` : '';
  if (m.who === 'sys') return `${t}<div class="ag-sys">${ic('check')}${m.x}</div>`;
  if (m.who === 'me') return `${t}<div class="hc-m me"><div class="hc-b"><div class="hc-t">${m.x}</div></div></div>`;
  const body = m.undone ? `<div class="hc-t"><s>${m.h || m.x}</s></div><div class="ag-un">已撤回</div>` : `<div class="hc-t">${m.h ? `<b>${m.h}</b>${m.x ? '<br>' : ''}` : ''}${m.x || ''}</div>`;
  const act = m.undone ? '' : m.link ? `<div class="ag-link tap" data-a="${m.link[1]}">${m.link[0]}<span class="chev">›</span></div>`
    : m.acts && m.acts.length ? `<div class="ag-acts">${m.acts.map(a => `<span class="btn g tap" data-a="${a[1]}" ${a[2] != null ? `data-v="${a[2]}"` : ''}>${a[0]}</span>`).join('')}</div>` : '';
  return `${t}<div class="hc-m xg"><div class="hc-b">${body}${act}</div></div>`;
}

/* ---------- 主页 = 一张三档高度的底部面板（对话方案）----------
   收起（min）：面板只剩底下一条小痕迹（小光头像 + 一行字），时间放到屏幕中间。
   平时（mid）：时间在上，面板里是眼前这一件的两句话（小光说事实，分身给建议，按钮在分身那句里）。
   展开（max）：面板长到整屏，就是和小光的完整对话；更早的话在两句上面接着，时间被推出顶上，菜单栏沉下去；按住圆键在这里接着说。
   拖动时面板上沿 1:1 跟手（--st），时间、进行中那一行、菜单栏、页头都跟着同一个进度走（--q 展开 / --p 收起），松手弹到最近一档，不重新渲染。 */
const SH_MIN = 444, SH_BOT = 92;   // 收起时面板的上沿；平时面板底边（菜单栏上面）
const sheet = () => hv() === 'chat' ? (S.sheet || 'mid') : 'mid';
function homeChat(st, row) {
  const o = outfit(), p = S.push, quiet = isSilent(), L = deckList(), done = Object.keys(S.pushLog).length, mode = sheet();
  const ai = S.ov && S.ov.id === 'ai' && S.ov.inChat ? S.ov : null;
  const av = xgAv(!S.link ? 'sleep' : S.fresh ? 'happy' : ai || (p && !quiet) ? 'look' : '', o);
  const pend = p && !quiet && S.link && !S.fresh;
  const w = pend ? twinOf(p) : null;
  let now, trace;
  if (S.fresh) {
    now = `${xgSay(av, '我是小光，按住圆键跟我说话')}<div class="hs-xo"><div class="hc-m me">${meAv}<div class="hc-b"><div class="hc-k">你可以这样说<em class="tap" data-a="trySkip">先不用</em></div>${TRY.map(t => `<div class="hc-try tap" data-a="trySay" data-v="${t[0]}">${t[1]}<span class="chev">›</span></div>`).join('')}</div></div></div>`;
    trace = '按住圆键跟我说话';   // 收起时的小痕迹：一行很短的字（≤ 8 个字），不放整句
  } else if (!S.link) { now = xgSay(av, '手机没连上，连上以后我再找你'); trace = '手机没连上'; }
  else if (p && quiet) { now = xgSay(av, `${S.meet ? '开会中' : '勿扰中'}，攒着 ${L.length} 件，结束再说`); trace = `攒着 ${L.length} 件`; }
  else if (pend) {   // 一个主话题：不左右换，拍板后下一件自己补上来；展开后分身那句下面多一排能点着改的条件
    now = `${xgSay(av, w.info)}${twinSay(w, (w.chips && w.chips.length ? `<div class="hs-xo"><div class="hs-c">${w.chips.map(c => chipHTML(p, c)).join('')}</div></div>` : '') + decideBar(p, w, 'hc-btn'))}`;
    trace = w.tag || p.pill;
  } else {
    const ml = msgLeft();
    const meta = ml ? `<div class="hc-meta tap" data-a="tab" data-v="board">消息里还有 ${ml} 件等你看<span class="chev">›</span></div>`
      : `<div class="hc-meta tap" data-a="chatOpen">${done ? `今天替你办了 ${done} 件 · ` : ''}往上拉看今天的对话<span class="chev">›</span></div>`;
    now = `${xgSay(av, done ? '都办完了，有事我再叫你' : '现在没事，有事我再叫你')}${meta}`;
    trace = done ? '都办完了' : '现在没事';
  }
  let hist = (S.fresh && !S.talk ? [] : talk()).map(talkHTML).join('');
  if (ai) { const A = AI_SAMPLES[ai.k];   // 正在说的这一句放在最下面（靠近圆键），说完再记进上面的对话
    now += ai.phase === 'listen' ? '<div class="hc-m me"><div class="hc-b ag-ear"><i></i><i></i><i></i><i></i><i></i><span>在听…</span></div></div>'
      : `<div class="hc-m me"><div class="hc-b"><div class="hc-t">${A.say}</div></div></div><div class="hc-m xg"><div class="hc-b ag-dots"><i></i><i></i><i></i></div></div>`; }
  if (hist && pend) hist += '<div class="ag-t n">现在</div>';
  const status = S.ride ? (S.ride.st === 'phone' ? '<em class="am">等你去手机确认叫车</em>' : '<em class="ok">车还有 3 分钟到</em>')
    : S.meet ? '<em class="rd">录音中</em>' : `<em>${S.link ? '连着你的手机' : '手机没连上'}</em>`;
  const head = `<div class="hs-h tap" data-a="chatClose"><i></i><span>小光 · ${status}</span></div>`;   // 展开后的页头：简约，一枚小横条 + 一行灰字；点它 / 往下拖 = 回到平时
  const hint = !pend ? `<div class="ag-hint hs-hint ${ai ? 'on' : ''}">${ai ? (ai.phase === 'listen' ? '在听 · 松开圆键发送' : '小光在想…') : '按住圆键，接着说'}${ic('mic')}</div>` : '';
  /* 11-12 一条信息：时间下面那一行只给车（车在路上 / 等你去手机确认）；录音不占行，屏幕顶上一枚红点（点它回到录音）。
     收起那一档只留一个信息位（底部那枚胶囊），按 车 > 手机没连上 > 攒着 > 要你决定 > 没事 取一件；进行中那一行收起时淡出，车挪进胶囊。
     来电 / 通话是整屏的通话界面，不在这里排；开机先走引导或回到这一页，同一套规则。 */
  const rideRow = !S.ride ? '' : S.ride.st === 'phone' ? `<div class="hd-row is-wait tap" data-a="rideOpen"><i class="pip"></i><span>去手机滴滴确认叫车 · ${S.rideAt} 出发</span><span class="chev">›</span></div>`
    : '<div class="hd-row is-live tap" data-a="rideOpen"><span class="ldot"></span><span><b>车还有 3 分钟到</b> · 粤B·D2741</span><span class="chev">›</span></div>';
  const live = !S.fresh ? rideRow : '';
  let tone = '', ta = 'sheetUp';
  if (S.ride && !S.fresh) { trace = S.ride.st === 'phone' ? '去手机确认叫车' : '车还有 3 分钟到'; tone = S.ride.st === 'phone' ? 'am' : 'ok'; ta = 'rideOpen'; }
  const fid = faceId(), face = fid !== 'std' ? `<div class="hf" data-lp="face" data-fclk="${fid}" data-t="${clockTxt()}">${faceHTML(fid)}</div>` : '';
  const rec = S.meet ? '<div class="hm-rec tap" data-a="goMeet" title="录音中"><i></i></div>' : '';
  const dt = `<div class="hm-dt"><span>${DATE_TXT.replace(' · ', ' ')}</span><span class="hm-bt ${S.batt <= 15 ? 'low' : ''}"><i style="--b:${(S.batt / 100).toFixed(2)}"></i><b class="n">${S.batt}%</b></span></div>`;   // 收起那一档才出现：时间上面一行星期日期 + 电量
  const vars = mode === 'max' ? 'style="--st:0px;--q:1;--p:0"' : mode === 'min' ? `style="--st:${SH_MIN}px;--q:0;--p:1"` : '';
  return `<div class="hc hsx sh-${mode} ${live ? 'haslive' : ''} ${pend ? '' : 'hashint'} ${fid !== 'std' ? 'fx' : ''} f-${fid}" ${vars}>${CORD}${rec}<div class="hm-st">${st}</div>${dt}<div class="hm-time n" data-clock data-lp="face">${clockTxt()}</div>${face}${live}
    ${head}<div class="hs" data-sheet><i class="hs-grab"></i><div class="hs-trace tap ${tone}" data-a="${ta}">${av}${tone ? '<i class="tdot"></i>' : ''}<span>${trace}</span>${ic('chevU')}</div>
      <div class="hs-body"><div class="list hs-l"><div class="hs-in">${hist}</div></div><div class="hs-now">${now}</div></div></div>${hint}${tabbar('home')}</div>`;
}
/* 面板的三档：上沿位置、展开进度 q、收起进度 p；mid 的上沿按眼前两句的高度量出来 */
const clamp01 = x => Math.max(0, Math.min(1, x));
function shMid(h) { const n = h.querySelector('.hs-now'); return Math.max(140, 600 - SH_BOT - (n ? n.offsetHeight : 150) - 22); }
function shVars(h, st) {
  const mid = +h.dataset.mid || shMid(h);
  h.style.setProperty('--st', st.toFixed(1) + 'px'); h.style.setProperty('--q', clamp01((mid - st) / mid).toFixed(3)); h.style.setProperty('--p', clamp01((st - mid) / (SH_MIN - mid)).toFixed(3));
}
function sheetTo(t, why) {
  const h = $('#host .hc.hsx'); S.sheet = t; if (!h) return render('');
  if (!h.dataset.mid) h.dataset.mid = shMid(h);
  if (!h.style.getPropertyValue('--st')) shVars(h, +h.dataset.mid);   // 从「平时」出发：先把自动高度换成数值，才能过渡
  h.classList.remove('drag', 'sh-min', 'sh-mid', 'sh-max'); h.classList.add('snap', 'sh-' + t); void h.offsetWidth;
  shVars(h, t === 'max' ? 0 : t === 'min' ? SH_MIN : +h.dataset.mid);
  buzz('soft', why || ({ max: '展开对话', mid: '回到两句', min: '收起到底部' })[t]);
  chan('scr', t === 'max' ? '往上拉：时间被推出顶上，面板长成完整对话；按住圆键在这里接着说' : t === 'min' ? '往下拉：面板收到底部只剩一条小痕迹，时间到屏幕中间' : '回到平时：时间在上，眼前这一件的两句话', 2400);
  clearTimeout(h._snapT); h._snapT = setTimeout(() => { h.classList.remove('snap'); if (t === 'mid') ['--st', '--q', '--p'].forEach(k => h.style.removeProperty(k)); if (t === 'max') sheetAfter(); }, 440);
}
function sheetAfter() { const h = $('#host .hc.sh-max:not(.snap):not(.drag) .hs'); if (h) h.scrollTop = 0; }   // 展开时整段对话一起滚（倒着排，0 = 最新一句），画完停在最新一句
const scrollChat = () => setTimeout(sheetAfter, 30);
/* 松手弹到哪一档：从平时拉过 60px 就换档；展开时往下拖过 90px 回平时、拖得很远直接收到底；收起时往上拉过 50px 回平时、拉得很远直接展开 */
function shTarget(mode, dy) {
  if (mode === 'mid') return dy < -60 ? 'max' : dy > 60 ? 'min' : 'mid';
  if (mode === 'max') return dy > 90 ? (dy > 330 ? 'min' : 'mid') : 'max';
  return dy < -50 ? (dy < -260 ? 'max' : 'mid') : 'min';
}
/* 熄屏后再亮：工作模式一律回到主页，按当前状态停在两档之一——
   有要你决定的事（或刚上手）= 平时（时间 + 两句话）；没有 / 开会勿扰中 / 手机没连上 = 收起（时间在中间，底部一枚小胶囊）。
   探索模式、开机引导、来电、扣桌 / 朝外 / 底座这些姿态不动。 */
function wakeHome() {
  if (hv() !== 'chat' || S.life || S.posture !== 'self' || obActive() || inCall()) return false;
  if (S.ov) S.ov = null;
  S.stack = [{ id: 'home', p: {} }];
  S.sheet = 'min';   // 11-12 用户：亮屏一律停在收起那一档（表盘）；要你决定的事在底下那枚胶囊里，点它或往上拉就是两句话
  return true;
}
function closeChat() { if (sheet() !== 'mid') sheetTo('mid', '收起'); }

/* 按住 AI 键：主页上还是原来的 AI 助理（声波从右下长出、结果卡）；面板展开成完整对话时，才直接在对话里说，一句接一句 */
function chatAiOk() { return hv() === 'chat' && S.power === 'on' && S.lit && S.posture === 'self' && !S.ov && !S.meet && !S.life && !obActive() && !inCall() && cur().id === 'home' && sheet() === 'max'; }
function chatAiStart() {
  const k = S.aiForce ? pickAi() : S.push && S.push.id === 'ride' && !S.ride && S.rideAt !== '18:30' ? 'edit' : pickAi();
  aiPrep(k);
  if (S.fresh && !S.talk) S.talk = [{ who: 'xg', x: '我是小光。按住圆键跟我说一句，或者点上面一句试试' }];
  S.ov = { id: 'ai', phase: 'listen', k, t0: now(), wasLit: true, inChat: true };
  render(''); scrollChat();
  buzz('start', '开始听');
  chan('led', '导光：圆键外圈亮橙 · AI 在听', 2200);
  chan('scr', '在对话里接着说：松开发送', 2400);
}
function chatAiRelease(o) {
  if (now() - o.t0 < 700) { S.ov = null; render(''); buzz('edge', '太短，没存'); return toast('太短了，没听清'); }
  const A = AI_SAMPLES[o.k], off = aiBlocked(o.k);
  o.phase = 'think'; render(''); scrollChat(); buzz('end', '松开 · 发送');
  ovT(() => {
    if (!off) aiApply(o.k);
    const T = talk(), acts = (A.acts || []).filter(a => a[1] !== 'closeOv' && a[1] !== 'obNext').map(a => a[1] === 'aiUndo' ? ['撤回', 'talkUndo', T.length + 1] : a).slice(0, 2);
    T.push({ t: clockTxt(), who: 'me', x: A.say });
    T.push(off ? { who: 'xg', x: offText(o.k, off) } : { who: 'xg', h: A.head, x: A.body, link: A.link || null, acts });
    S.ov = null; render(''); scrollChat();
    buzz(o.k === 'fail' ? 'tick' : 'done', A.kind);
  }, A.gen && !off ? 3400 : 900);
}

function homeDeck(v) {
  const o = outfit(), p = S.push, quiet = isSilent(), L = deckList(), done = Object.keys(S.pushLog).length;
  const st = (!S.link ? '<span class="stc">未连手机</span>' : '') + (S.batt <= 15 ? `<span class="stc">电量 ${S.batt}%</span>` : '');
  const pet = `<div class="hd-pet tap" data-a="pet">${blob(!S.link ? 'sleep' : S.fresh ? 'happy' : p && !quiet ? 'look' : '', v === 'deck' ? .4 : .36, '', o.acc)}</div>`;
  const row = S.fresh ? '<div class="hd-row"><span>还没有要做的事</span></div>'
    : S.ride && S.ride.st === 'phone' ? `<div class="hd-row is-wait tap" data-a="rideOpen"><i class="pip"></i><span>去手机滴滴确认叫车 · ${S.rideAt} 出发</span><span class="chev">›</span></div>`
    : S.meet ? `<div class="hd-row tap" data-a="goMeet"><i class="pip rec"></i><span><b>录音中</b> · ${S.meet.title}</span><span class="chev">›</span></div>`
    : S.ride ? '<div class="hd-row is-live tap" data-a="rideOpen"><span class="ldot"></span><span><b>车还有 3 分钟到</b> · 粤B·D2741</span><span class="chev">›</span></div>'
    : `<div class="hd-row tap" data-a="go" data-v="todo"><i class="pip"></i><span><b>${NEXT.time} ${NEXT.title}</b> · <span data-left>${leftMin()}</span> 分钟后</span><span class="chev">›</span></div>`;
  if (v === 'chat') return homeChat(st, row);
  const calm = (t, s, btn = '') => `<div class="hd-card calm"><b>${t}</b><span>${s}</span>${btn}</div>`;
  const body = S.fresh ? `<div class="hd-card tryc"><div class="hd-k"><span>可以试试对我说，或按住圆键说</span><em class="tap" data-a="trySkip">先不用</em></div>${TRY.map(t => `<div class="try tap" data-a="trySay" data-v="${t[0]}">「${t[1]}」<span class="chev">›</span></div>`).join('')}</div>`
    : !S.link ? calm('手机还没连上', '连上以后，我把要你决定的事放在这里。')
    : p && quiet ? calm('先不打扰你', `${S.meet ? '开会中' : '勿扰中'} · 攒着 ${L.length} 件，结束后再给你看`)
    : p ? (v === 'deck' ? deckCard(p, L) : lineCard(p, L))
    : calm('没有要你决定的事了', done ? `今天替你处理了 ${done} 件，有新的我再放到这里。` : '有新的事，我再放到这里。', '<span class="btn g tap" data-a="tab" data-v="board">看看消息</span>');
  if (v === 'deck') return `<div class="hd ${S.meet ? 'onrec' : ''}">${CORD}<div class="hd-top"><div class="hd-time n" data-clock>${clockTxt()}</div><div class="hd-date">${DATE_TXT} · ${wxTxt()}${st}</div>${pet}</div>${row}<div class="hd-area">${body}</div>${tabbar('home')}</div>`;
  return `<div class="hl">${CORD}<div class="hm-st">${st}</div><div class="hm-date">${DATE_TXT} · ${wxTxt()}</div><div class="hm-time n" data-clock>${clockTxt()}</div>${row}<div class="hl-area">${pet}${body}</div>${tabbar('home')}</div>`;
}

/* 11-11 定稿版（pet）：时间 → 下一件事 → 小光；它有话说时脚下多一个气泡 */
function homePet() {
  const o = outfit(), p = S.push, quiet = isSilent();
  const st = (!S.link ? '<span class="stc">未连手机</span>' : '') + (S.batt <= 15 ? `<span class="stc">电量 ${S.batt}%</span>` : '');
  const top = `${CORD}<div class="hm-st">${st}</div><div class="hm-date">${DATE_TXT} · ${wxTxt()}</div><div class="hm-time n" data-clock>${clockTxt()}</div>`;
  if (S.fresh) return `<div class="hm fresh">${top}<div class="hm-next"><span>还没有要做的事</span></div>
    <div class="hm-pet tap" data-a="pet">${blob('happy', .7, '', o.acc)}</div>
    <div class="hm-try"><div class="hm-tryk"><span>可以试试对我说，或按住圆键说</span><span class="tap" data-a="trySkip">先不用</span></div>${TRY.map(t => `<div class="try tap" data-a="trySay" data-v="${t[0]}">「${t[1]}」<span class="chev">›</span></div>`).join('')}</div>
    ${tabbar('home')}</div>`;
  let say = '';
  if (S.ride && S.ride.st === 'phone') say = `<div class="hm-say wait tap" data-a="rideOpen"><span class="pic">${ic('iphone')}</span><span>去手机滴滴确认叫车 · ${S.rideAt} 出发</span><span class="chev">›</span></div>`;
  else if (S.ride) say = `<div class="hm-say live tap" data-a="rideOpen"><span class="ldot"></span><span><b>车还有 3 分钟到</b> · 粤B·D2741</span><span class="chev">›</span></div>`;
  else if (!S.link) say = '<div class="hm-say off"><span>连上手机后，我再帮你看消息和待办</span></div>';
  else if (p && quiet) say = `<div class="hm-say off"><span>先不打扰你 · 攒着 ${pushWait()} 件事</span></div>`;
  else if (p) say = `<div class="hm-say tap" data-a="pushOpen"><span class="pic">${ic(p.ic)}</span><span>${p.id === 'ride' ? p.pill.replace('18:20', S.rideAt) : p.pill}</span><span class="chev">›</span></div>`;
  return `<div class="hm ${say ? 'has' : ''}">${top}
    <div class="hm-next tap" data-a="go" data-v="todo"><i class="pip"></i><span><b>${NEXT.time} ${NEXT.title}</b> · <span data-left>${leftMin()}</span> 分钟后</span></div>
    <div class="hm-pet tap" data-a="pet">${blob(!S.link ? 'sleep' : p && !S.ride && !quiet ? 'look' : '', 1.04, '', o.acc)}</div>${say}
    ${tabbar('home')}</div>`;
}

/* ---------- 菜单栏：消息 / 主页 / 我的 / 记录 ----------
   主页是菜单栏的第二格，首屏上也有这条栏；「应用」不再占一格，挪到下拉面板右上角的齿轮。
   切标签也记进返回历史：圆键单击退回上一个看过的页面，一直退到主页为止。 */
const TABS = [['board', 'msg', '消息'], ['home', 'home', '主页'], ['todo', 'check', '我的'], ['rec', 'doc', '记录']];
const TAB_IDS = TABS.map(t => t[0]);
const tabbar = on => `<div class="fade-b"></div><div class="tbar">${TABS.map(t => `<div class="tb tap ${t[0] === on ? 'on' : ''}" data-a="tab" data-v="${t[0]}">${ic(t[1])}<b>${t[2]}</b>${t[0] === 'board' && on !== 'board' && !S.msgCleared && (pushOpenN() + msgLeft()) ? `<em class="n">${pushOpenN() + msgLeft()}</em>` : ''}</div>`).join('')}</div>`;
const hubHead = (t, sub) => `<div class="hb-h"><div><div class="hb-t">${t}</div>${sub ? `<div class="hb-s">${sub}</div>` : ''}</div><div class="hb-av tap" data-a="home">${blob('', .34)}</div></div>`;
const hubEmpty = (t, s, btn = '') => `<div class="hb-empty">${blob('sleep', .7)}<b>${t}</b><span>${s}</span>${btn}</div>`;
/* 11-11 四次评审：消息页只留「小光的建议」；要你拍板 / 群聊 / 关注收进「全部消息」，处理过的进「已处理」 */
const doneBoardList = () => [...BOARD, ...GROUPS].filter(b => (S.replied && S.replied[b.id]) || (S.handed && S.handed[b.id]) || (S.bdone && S.bdone[b.id]));
const msgSt = id => S.replied && S.replied[id] ? '<span class="bst ok">已回复</span>'
  : S.handed && S.handed[id] ? '<span class="bst">已交给手机</span>'
  : S.bdone && S.bdone[id] ? '<span class="bst ok">已转待办</span>' : '';
const msgRow = (b, a, i, sub) => `<div class="mrow tap" data-a="${a}" data-v="${b.id}" style="animation-delay:${(i * .04).toFixed(2)}s"><span class="src s-${b.s}">${b.sl}</span><div><b>${ME[b.id] || b.tt || b.name}</b><em>${sub}${msgSt(b.id)}</em></div></div>`;
const entRow = (icn, title, sub, to) => `<div class="mrow tap" data-a="go" data-v="${to}"><span class="mic">${ic(icn)}</span><div><b>${title}</b><em>${sub}</em></div><span class="chev" style="align-self:center">›</span></div>`;
const pushOpenN = () => PUSH_ORDER.filter(pushOk).length;

SCR.board = () => {
  // 清空全部消息后：整页空状态（这一页的字比常规空状态更大，屏幕小、要看得清）
  if (S.msgCleared) return hubHead('消息', '还没有消息') + `<div class="hb-empty hb-clear">${blob('sleep', .82)}<b>这里还是空的</b><span>小光开始给你推第一条之后，<br>要你处理的事会出现在这。</span><span class="btn g tap" data-a="trySkip">先看看首屏</span><div class="msg-restore tap" data-a="msgRestore">恢复示例消息</div></div>` + tabbar('board');
  if (den('digest')) return hubHead('消息', '还没连上消息来源') + hubEmpty('这里还是空的', '在手机上连接 Slack、邮件和通知后，我把它们筛成几件事放在这。', '<span class="btn g tap" data-a="actHand">去手机上连接</span>') + tabbar('board');
  // 11-11 四次评审：消息页只留小光的建议；处理过的进「已处理」，其余三段收进「全部消息」
  const sugAll = PUSH_ORDER.filter(k => !(k === 'msg' && den('digest')) && !(k === 'rain' && den('map')));
  const dueOf = k => k === 'ride' ? tmin(S.rideAt) : (PUSHES[k].due || 9999);
  const sug = sugAll.filter(k => !S.pushLog[k]).sort((a, b) => dueOf(a) - dueOf(b));   // 按离现在的时间远近
  const doneN = sugAll.filter(k => S.pushLog[k]).length + doneBoardList().length;
  let h = '<i class="sugcur"></i><div class="sect">小光的建议</div>';
  if (sug.length && S.link){
    h += '<div class="sech">离现在越近越先处理</div>';
    const RANK = ['P0', 'P1', 'P2'];
    for (const [kind, label] of [['work', '工作'], ['life', '生活']]){
      const list = sug.filter(k => (PUSHES[k].kind || 'work') === kind);
      if (!list.length) continue;
      h += `<div class="sug-h">${ic(kind === 'work' ? 'case' : 'leaf')}</div>`;
      h += list.map((k, i) => {
        const p = PUSHES[k], pr = RANK[Math.min(i, 2)], lv = pr.toLowerCase();
        return `<div class="mrow sug ${lv} tap" data-a="sug" data-v="${k}" style="animation-delay:${(i * .05).toFixed(2)}s"><span class="mic">${ic(p.ic)}</span><div><b><i class="pr ${lv}">${pr}</i>${k === 'ride' ? `我可以帮你约 ${S.rideAt} 的车` : p.tt}</b><em><span class="bst cta ${lv} tap" data-a="sugGo" data-v="${k}">${p.cta}</span></em></div></div>`;
      }).join('');
    }
  } else {
    h += `<div class="mnone">${S.link ? '都处理完了 · 去「已处理」看看' : '手机没连上，先不推建议'}</div>`;
  }
  h += '<div class="sect">更多</div>';
  h += entRow('check', '已处理', doneN ? `处理过 ${doneN} 条 · 可回看` : '还没有处理过的', 'boardDone');
  h += entRow('msg', '全部消息', `要你拍板 ${msgLeft()} · 群聊 ${GROUPS.length} · 关注 ${FEED.length}`, 'boardAll');
  h += '<div class="msg-clr tap" data-a="msgClear">清空全部消息</div>';
  const sub = !S.link ? '手机没连上 · 这是 14:00 的内容' : '';   // 11-11 二次评审：页头不再显示总数行
  return hubHead('消息', sub) + `<div class="list hb-l${sub ? '' : ' nosub'}">${h}<div class="hb-pad"></div></div>` + tabbar('board');
};
/* 全部消息：要你拍板 / 群里在聊什么 / 你关注的都收进来（11-11 四次评审） */
SCR.boardAll = () => {
  let h = `<div class="sect">要你拍板</div>${BOARD.length ? BOARD.map((b, i) => msgRow(b, 'bd', i, b.from)).join('') : '<div class="mnone">没有要拍板的</div>'}`;
  h += `<div class="sect">群里在聊什么</div>${GROUPS.map((g, i) => msgRow(g, 'bg', i + 4, `${g.name} · ${g.n} 条${g.at ? ` · @ 你 ${g.at} 次` : ''}`)).join('')}`;
  h += `<div class="sect">你关注的</div>${FEED.map((f, i) => `<div class="mrow tap" data-a="bf" data-v="${f.id}" style="animation-delay:${(i * .04).toFixed(2)}s"><div class="fimg fi-${f.img} sm"><i></i><i></i></div><div><b>${f.tt}</b><em>${f.tag}</em></div></div>`).join('')}`;
  h += `<div class="mrow ask tap" data-a="feedAsk"><span class="mic">${ic('sparkle')}</span><div><b>想看别的？</b><small>按住圆键说：「每天给我看 AI 硬件和供应链」</small></div></div>`;
  return hubHead('全部消息', `要你拍板 ${msgLeft()} · 群聊 ${GROUPS.length} · 关注 ${FEED.length}`) + `<div class="list hb-l">${h}<div class="hb-pad"></div></div>` + tabbar('board');
};
/* 已处理：处理过的建议和消息都留在这，可回看（取件码还能再看） */
SCR.boardDone = () => {
  const sugDone = PUSH_ORDER.filter(k => S.pushLog[k]);
  const bsDone = doneBoardList();
  let h = '';
  if (sugDone.length){
    h += '<div class="sect">处理过的建议</div>';
    h += sugDone.map((k, i) => { const p = PUSHES[k], d = S.pushLog[k];
      return `<div class="mrow tap" data-a="doneOpen" data-v="${k}" style="animation-delay:${(i * .04).toFixed(2)}s"><span class="mic">${ic(p.ic)}</span><div><b>${k === 'ride' ? `我可以帮你约 ${S.rideAt} 的车` : p.tt}</b><em>${d}${k === 'pkg' ? '<span class="bst">再看取件码</span>' : ''}</em></div></div>`; }).join('');
  }
  if (bsDone.length){
    h += '<div class="sect">处理过的消息</div>';
    h += bsDone.map((b, i) => {
      const why = S.replied && S.replied[b.id] ? '已回复' : S.handed && S.handed[b.id] ? '已交给手机' : '已转待办';
      return `<div class="mrow" style="animation-delay:${(i * .04).toFixed(2)}s"><span class="src s-${b.s}">${b.sl}</span><div><b>${ME[b.id] || b.tt || b.name}</b><em>${b.from || b.name} · ${why}</em></div></div>`;
    }).join('');
  }
  if (!h) h = '<div class="mnone">还没有处理过的消息</div>';
  return hubHead('已处理', '今天处理过的建议和消息') + `<div class="list hb-l">${h}<div class="hb-pad"></div></div>` + tabbar('board');
};

function rollBoard() {
  const n = $('#host [data-roll]'), l = $('#host [data-rolll]'); if (!n) return;
  chan('scr', '屏幕：数字从 47 滚到 3，约 0.9 秒，然后各段依次落位', 2000);
  setTimeout(() => {
    const t0 = now();
    const step = () => {
      if (!n.isConnected) return;
      const p = Math.min(1, (now() - t0) / 900), e = 1 - Math.pow(1 - p, 3);
      n.textContent = Math.round(47 - 44 * e);
      if (p < 1) setTimeout(step, 30); else l.textContent = ' 件要你拍板 · 47 条里筛出来的';
    };
    step();
  }, 150);
}

/* ============ 第二层 · 我的（V2 焦点优先 · 11-11 六次评审） ============
   一屏只回答两件事：现在该做什么（下一件事大卡）、今天还剩什么（清单）。
   每条按「这件事在手机上要几步」给一个快捷入口：快递→看取件码、会议→开录、
   带地点→约车 / 导航、回电话→发到手机、看板待办→去消息…点整条进详情。 */
const MEETLIKE = t => /会|评审|周会|站会|复盘|讨论|面试/.test(t.tx || '');
function todoAction(t){
  if (!t || t.done) return null;
  if (t.mcp === 'pkg') return den('pkg') ? { a: 'actHand', label: '取件码在手机', icon: 'iphone' } : { a: 'actCode', label: '看取件码', icon: 'box' };
  if (t.mcp === 'ride') return S.ride
    ? { a: 'rideOpen', label: S.ride.st === 'phone' ? '去手机确认' : '车在路上', icon: 'car' }
    : { a: 'actRide', label: den('ride') ? '去手机约车' : `约车 · ${S.rideAt} 出发`, icon: 'car' };
  if (t.mcp === 'map') return { a: 'actMap', label: '导航', icon: 'nav' };
  if (t.go) return { a: 'ev', v: t.id, label: S.meet ? '回到录音' : '开录', icon: 'mic' };
  if (!isTodo(t)) return MEETLIKE(t) ? { a: 'go', v: 'meetHome', label: '开录', icon: 'mic' } : { a: 'actMap', label: '导航', icon: 'nav' };
  if (t.src === '语音' || t.src === '通话') return { a: 'handCall', v: t.id, label: '回电 → 手机', icon: 'phone' };
  if (t.src === '看板') return { a: 'go', v: 'boardAll', label: '去消息', icon: 'board' };
  if (t.src === '提醒') return { a: 'actHand', label: '发到手机', icon: 'iphone' };
  return null;
}
/* 我的 · 时间轴版（基于用户 11-11 稿重做：页头计数 + 星期条 + 时间轴 + 现在线 + 类型图标）
   主色改用品牌橙红 --a，不再用琥珀；黄色只留给「异常 / 等你在别处做一步」。 */
function myIcon(t){
  if (t.mcp === 'pkg') return ['box', 'tt-pkg'];
  if (t.mcp === 'ride') return ['car', 'tt-ev'];
  if (t.mcp === 'map') return ['nav', 'tt-ev'];
  if (t.go) return ['mic', 'tt-ev'];
  if (!isTodo(t)) return /会|评审|周会|站会|复盘/.test(t.tx || '') ? ['mic', 'tt-ev'] : ['cal', 'tt-ev'];
  if (t.src === '语音' || t.src === '通话') return ['phone', 'tt-call'];
  if (t.src === '看板') return ['board', ''];
  if (t.src === '提醒') return ['bell', ''];
  return ['check', ''];
}
function myPast(t){
  const day = S.tday ?? TODAY;
  if (day !== TODAY || !t.t) return '';
  const d = simMin() - tmin(t.t);
  if (d < 1) return '';
  if (d < 60) return `已过 ${d} 分`;
  if (d < 120) { const m = d - 60; return '已过 1 小时' + (m ? ` ${m} 分` : ''); }
  return `已过 ${Math.floor(d / 60)} 小时`;
}
function myStatus(t){
  if (den('map') && (t.mcp === 'ride' || t.mcp === 'map')) return t.meta || '';
  if (den('pkg') && t.mcp === 'pkg') return '顺丰 15:20 已到丰巢';
  if (t.mcp === 'ride' && t.ai) return t.ai.replace('18:20', S.rideAt);
  return t.ai || t.meta || (t.src ? `来自${t.src}` : '');
}
SCR.todo = p => {
  const day = S.tday ?? TODAY, nowM = simMin();
  const items = S.todos.filter(t => onDay(t, day) && !(den('lark') && !isTodo(t))).sort((a, b) => tmin(a.t) - tmin(b.t));
  const open = items.filter(t => !(isTodo(t) && t.done));
  const doneItems = items.filter(t => isTodo(t) && t.done);
  const left = open.filter(t => isTodo(t)).length, evs = items.filter(t => !isTodo(t)).length;
  const act = x => `<span class="my-act tap" data-a="${x.a}"${x.v ? ` data-v="${x.v}"` : ''}>${ic(x.icon)}${x.label}</span>`;
  const row = (t, i) => {
    const ev = !isTodo(t), qa = todoAction(t), [icn, tint] = myIcon(t), hl = p.hl && p.hl.includes(t.id), pv = myPast(t);
    return `<div class="my-r${ev ? ' ev' : ''}${pv ? ' past' : ''}${hl ? ' hl' : ''}" style="animation-delay:${(i * .04).toFixed(2)}s">
      <span class="my-t n">${t.t || '随时'}</span>
      ${ev ? '<span class="my-bar"></span>' : `<span class="my-ck tap" data-a="todo" data-v="${t.id}">${t.done ? ic('check') : ''}</span>`}
      <span class="my-ic ${tint}">${ic(icn)}</span>
      <div class="my-c tap" data-a="tact" data-v="${t.id}">
        <div class="my-ttl"><b>${hl ? '刚加的 · ' : ''}${t.tx}</b>${qa ? act(qa) : ''}<span class="my-menu tap" data-a="tact" data-v="${t.id}">${ic('more')}</span></div>
        ${pv ? `<div class="my-line2"><i class="my-past">${pv}</i></div>` : ''}
      </div>
    </div>`;
  };
  let rows = '', nowDone = day !== TODAY;
  open.forEach((t, i) => {
    if (!nowDone && tmin(t.t) >= nowM) { nowDone = true; rows += `<div class="my-now"><span>现在 ${clockTxt()}</span><i></i></div>`; }
    rows += row(t, i);
  });
  if (!nowDone && day === TODAY && open.length) rows += `<div class="my-now"><span>现在 ${clockTxt()}</span><i></i></div>`;
  if (!open.length) rows += `<div class="my-empty">${day === TODAY ? '今天的都办完了' : '这天没有安排'}<small>按住圆键说一句，加一件事</small></div>`;
  const trk = (S.trkAll ? TRACK : TRACK.slice(0, 3)).filter(k => !(k.mcp === 'pkg' && den('pkg')) && !(k.mcp === 'ride' && den('map')));
  const track = day === TODAY && S.link && open.length
    ? `<div class="my-trk-h tap" data-a="trkMore">${ic('sparkle')}AI 在跟进 ${TRACK.length} 件<span>${S.trkAll ? '收起' : '看'}</span></div>`
      + (S.trkAll ? trk.map(k => `<div class="my-r trk tap" data-a="tact" data-v="${k.id}"><span class="my-t"></span><span class="my-ck trk">${ic('sparkle')}</span><span class="my-ic trk">${ic('sparkle')}</span><div class="my-c"><div class="my-ttl"><b>${k.tx}</b></div><div class="my-sub"><small>${k.mcp === 'ride' ? `${S.rideAt} 出发正好 · 我已经帮你约了` : k.ai}</small></div></div></div>`).join('') : '')
    : '';
  const doneRow = doneItems.length ? `<div class="my-done tap" data-a="doneAll">${ic('check')}已完成 ${doneItems.length} 项${S.doneAll ? ' · 收起' : ' ›'}</div>` : '';
  const doneList = S.doneAll ? doneItems.map((t, i) => { const [icn, tint] = myIcon(t); return `<div class="my-r dn" style="animation-delay:${(i * .03).toFixed(2)}s"><span class="my-t n">${t.t || ''}</span><span class="my-ck on">${ic('check')}</span><span class="my-ic ${tint}">${ic(icn)}</span><div class="my-c"><div class="my-ttl"><b>${t.tx}</b></div><div class="my-sub"><small>${myStatus(t)}</small></div></div></div>`; }).join('') : '';
  const wk = `<div class="my-wk">${WEEK.map((w, i) => {
    const dayItems = S.todos.filter(t => onDay(t, i)), hasEv = dayItems.some(t => !isTodo(t)), hasTd = dayItems.some(t => isTodo(t));
    return `<div class="my-wd tap ${i === day ? 'on' : ''} ${i === TODAY ? 'today' : ''}" data-a="tday" data-v="${i}"><small>${w[0]}</small><b class="n">${w[1]}</b><i class="${hasEv ? 'ev' : hasTd ? 'td' : ''}"></i></div>`;
  }).join('')}</div>`;
  const lastT = S.lastDone && S.todos.find(t => t.id === S.lastDone.id);
  const undoBar = lastT ? `<div class="my-undo tap" data-a="undoTodo"><span>已完成「${lastT.tx}」</span><b>撤销</b></div>` : '';
  const head = `<div class="my-hd"><div class="big">我的</div><div class="my-av tap" data-a="pet">${blob('', .3)}</div></div>
    <div class="my-meta"><span class="my-cnt"><i class="ic">${ic('check')}</i>${left} 件待办<i class="ic">${ic('cal')}</i>${evs} 个日程</span>
      <span class="my-lv"><b>Lv.${S.lv}</b><i><em style="width:${S.xp}%"></em></i></span></div>`;
  return `${head}${wk}<div class="my-list">${rows}${track}${doneRow}${doneList}</div>${undoBar}<div class="fade-b"></div>${tabbar('todo')}`;
};
SCR.fullText = () => den('minutes')
  ? `<div class="board" style="padding:0 40px;text-align:center">${ic('iphone', 80)}<div class="h sm" style="margin-top:20px">全文在手机上</div><div class="m">背夹上只放三句话。原文和原声，在手机 App 里看。</div></div><div class="acts"><span class="btn a w" data-a="actHand">在手机上打开</span></div>`
  : `<div class="pad" style="padding-bottom:0"><div class="k">听记全文 · ${TRANSCRIPT.length} 句</div><div class="h sm" style="margin-top:6px">${(S.lastMeet || {}).title || NEXT.title}</div></div>
  <div class="list" style="top:112px;left:0;right:0;bottom:0;padding:0 26px">${TRANSCRIPT.map((l, i) => `<div class="tsl ${l[3] ? 'mk' : ''}" style="animation-delay:${i * .04}s"><span class="n">${l[0]}</span><div><em>${l[1]}</em>${l[2]}</div></div>`).join('')}<div class="m sm c" style="margin:14px 0 90px">橙线是会上标记过的句子 · 改字和分享去手机</div></div><div class="fade-b"></div>`;
SCR.phone = () => `<div class="pad"><div class="k">电话助理</div><div class="h sm" style="margin-top:8px">${den('call') ? '来电时<br>告诉你是谁' : '来电 3 秒后<br>AI 帮你接'}</div></div>
  <div style="position:absolute;left:24px;right:24px;top:196px">${den('call') ? '' : `<div class="li tap" data-a="tgAI"><div><b>AI 代接</b><small>开会、专注、没接时自动代接</small></div>${sw(S.aiAnswer)}</div>`}
  <div class="li tap" data-a="recd" data-v="r3"><span class="src s-ph">通</span><div><b>陈经理 · 报价</b><small>今天 10:40 · 摘要 2 句</small></div><span class="chev">›</span></div></div>`;
{ const f = SCR.minutes; SCR.minutes = p => den('lark') ? f(p) : f(p).replace('<div class="acts">', `<div class="m sm tap" data-a="toLark" style="position:absolute;right:30px;bottom:182px;color:var(--t1)">${S.larked ? '已发到飞书文档' : '发到飞书文档 ›'}</div><div class="acts">`); }
{ const f = SCR.focus; SCR.focus = () => f().replace('专注 · 写 PRD', '番茄钟').replace('<div class="m sm" style="margin-top:4px">原型里 1 秒 = 1 分钟</div>', '<div class="m sm" style="margin-top:4px">结束时屏幕会慢慢亮起来</div>'); }
{ const f = SCR.selfie; SCR.selfie = () => f().replace('取景（示意）', ''); }
{ const f = SCR.ob; SCR.ob = p => f(p).replace('开会时就这样开始。短按是熄屏。', '开会时就这样开始。').replace('有事我会亮一个小光点。<br>点我，我才说话。', '有事我会在首屏说一句，由你决定。<br>想让屏幕休息，用手掌盖一下。'); }

/* ---------- 探索模式：小光 + 横向卡片栏（每张卡都是活的） ---------- */
const appKind = n => (S.cards.find(c => c.n === n) || {}).k || (MINE.find(m => m[0] === n) || [])[1] || 'counter';
function xcards() {
  const f = S.focus, rem = f ? focusRem() : FOCUS_MS, o = outfit(), apps = S.cards.map(c => c.n).concat(MINE.map(m => m[0]));
  const k = (cls, a, v, icn, name, tag, body, foot) => `<div class="xk ${cls} tap" data-a="${a}" data-v="${v}"><div class="xk-h"><span class="xi">${ic(icn)}</span><b>${name}</b>${tag ? `<em>${tag}</em>` : ''}</div><div class="xk-b">${body}</div><div class="xk-f">${foot}</div></div>`;
  const L = [
    k('', 'xgo', 'selfie', 'cam', '背屏自拍', '', '<div class="xvf"><i></i><u></u></div>', '后摄拍自己，这块屏当取景'),
    k('', 'xgo', 'grow', 'heart', '我的小光', `Lv.${S.lv}`, `<div class="xgrow">${blob('', .5, '', S.acc2 ? [S.acc2] : o.acc)}<div><div class="gbar"><i style="width:${S.xp}%"></i></div><small>${S.xp} / 100 XP</small></div></div>`, `今天做完 ${S.todos.filter(t => isTodo(t) && t.done).length} 件 · 连续 4 天`),
    k('', 'xgo', 'skin', 'pet', '换个形象', '', `<div class="xskin">${['ember', 'mint', 'sky', 'glow'].filter(x => x !== S.pet).slice(0, 2).concat([S.pet]).map((x, i) => `<span style="--i:${i}">${blob('', .44, '', [], x)}</span>`).join('')}</div>`, den('skin') ? '四套形象可以换' : '说一句，AI 重画一个'),
    k('', 'xgo', 'lab', 'spark2', '我的创作', `${apps.length} 个`, `<div class="xapps">${apps.slice(0, 3).map(n => `<span>${n}</span>`).join('')}</div>`, den('mkapp') ? '点开用' : '按住圆键说一句，做一个新的'),
    den('hid') ? '' : k('', 'xgo', 'remote', 'music', '遥控', S.music ? '播放中' : '', `<div class="xmu"><b>Lo-fi 工作歌单</b><div><span class="rmb tap" data-a="rmt" data-v="prev">${ic('prev')}</span><span class="rmb on tap" data-a="rmt" data-v="play">${ic(S.music ? 'pause' : 'play')}</span><span class="rmb tap" data-a="rmt" data-v="next">${ic('next')}</span></div></div>`, '手机架起来时，它就是遥控器'),
    den('hid') ? '' : k('', 'xgo', 'labSlide', 'slides', '翻页笔', '', '<div class="xbig n">12<small> / 30</small></div>', '长条键下一页 · 圆键上一页'),
    k('', 'xgo', 'focus', 'focus', '番茄钟', f && f.run ? '进行中' : '', `<div class="xfoc"><span class="xring" data-fring style="--p:${(1 - rem / FOCUS_MS).toFixed(3)}"><b class="n" data-focus>${fmtFocus(rem)}</b></span><span class="rmb on tap" data-a="focusToggle">${ic(f && f.run ? 'pause' : 'play')}</span></div>`, f && f.run ? '结束时屏幕会慢慢亮起来' : '点右边直接开始'),
    k('', 'xgo', 'nudge', 'bell', '提醒', '', `<div class="xnu">${NUDGES.map(n => `<div class="tap" data-a="nudgeT" data-v="${n[0]}"><b>${n[1]}</b><small>${n[2]}</small>${sw(S.nudge[n[0]])}</div>`).join('')}</div>`, '到点我会开口叫你'),
  ].filter(Boolean);
  for (const g of S.cards) L.push(k('gen', 'xmini', g.n, g.k === 'water' ? 'drop' : g.k === 'coin' ? 'coin' : 'cal', g.n, 'AI 做的',
    g.k === 'water' ? `<div class="xbig n">${S.cups}<small> / 8 杯</small></div>` : g.k === 'coin' ? `<div class="xbig">${S.coin || '？'}</div>` : '<div class="xbig n">56<small> 天</small></div>',
    g.k === 'water' ? '点开记一杯' : g.k === 'coin' ? '点开抛一次' : '到 1 月 6 日'));
  if (!den('mkapp')) L.push(`<div class="xk add tap" data-a="xmk">${ic('plus')}<b>做一张卡</b><small>按住圆键说一句<br>比如「做一个抛硬币」</small></div>`);
  return L;
}
SCR.life = () => {
  const o = outfit(), c = CHATS[S.xsay % CHATS.length], L = xcards(), xi = Math.min(S.xi || 0, L.length - 1);
  return `<div class="xp">${CORD}<div class="xp-top"><span class="n" data-clock>${clockTxt()}</span><span class="xp-badge">探索模式</span><span class="xp-wx">${wxTxt()}</span></div>
    <div class="xp-hero"><div class="xp-pet tap" data-a="poke">${blob(o.happy ? 'happy' : '', .9, '', S.acc2 ? [S.acc2] : o.acc)}</div>
      <div class="xp-say"><div class="t" data-xsay>${S.lifeSay || c.t}</div><div class="rs"><span class="rp a tap" data-a="xchatGo">${c.lb}</span><span class="rp tap" data-a="poke">换个话题</span></div></div></div>
    <div class="rail">${L.join('')}<i class="rail-end"></i></div>
    <div class="xp-dots">${L.map((_, i) => `<i class="${i === xi ? 'on' : ''}"></i>`).join('')}</div></div>`;
};
SCR.lab = p => p.k === 'slide'
  ? `<div class="pad"><div class="k">翻页笔</div><div class="h sm" style="margin-top:8px">已连上 MacBook</div><div class="m" style="margin-top:8px">长条键下一页，圆键上一页。</div></div><div class="board" style="top:150px"><div class="n" style="font-size:132px;font-weight:200;line-height:1">12<span style="font-size:48px;color:var(--t3)"> / 30</span></div><div class="m">已讲 08:12</div></div><div class="sk"><i></i>下一页</div><div class="sk r">上一页<i></i></div>`
  : `<div class="pad"><div class="k">我的创作</div><div class="h sm" style="margin-top:8px">${den('mkapp') ? '我的小应用' : '说一句，做一个'}</div><div class="m sm" style="margin-top:6px">${den('mkapp') ? '在手机 App 里可以添加' : '按住圆键：「帮我做一个喝水打卡」'}</div></div>
    <div class="list" style="top:150px">${S.cards.map(g => `<div class="li tap" data-a="xmini" data-v="${g.n}" data-lp="mine" data-n="${g.n}"><span class="src s-ai">${g.n[0]}</span><div><b>${g.n}</b><small>AI 做的 · 已在卡片栏</small></div><span class="chev">›</span></div>`).join('')}${MINE.map(m => `<div class="li tap" data-a="xmini" data-v="${m[0]}"><span class="src s-ai">${m[0][0]}</span><div><b>${m[0]}</b><small>${m[2]}</small></div><span class="chev">›</span></div>`).join('')}</div>${den('mkapp') ? '' : '<div class="sk r" style="color:var(--a)">按住 · 做一个新的<i></i></div>'}`;
SCR.mini = p => {
  const n = p.n || '计数器', kd = appKind(n), head = `<div class="pad"><div class="k">${S.cards.some(c => c.n === n) ? 'AI 做的 · ' : ''}${n}</div></div>`;
  if (kd === 'water') return head + `<div class="board tap" data-a="cup" style="gap:18px"><div class="n" style="font-size:140px;font-weight:200;line-height:1">${S.cups}<span style="font-size:44px;color:var(--t3)"> / 8</span></div><div class="cups">${Array.from({ length: 8 }, (_, i) => `<i class="${i < S.cups ? 'on' : ''}"></i>`).join('')}</div><div class="m sm">${S.cups >= 8 ? '今天喝够了' : '点一下记一杯'}</div></div>`;
  if (kd === 'coin') return head + `<div class="board tap" data-a="coin" style="gap:22px"><div class="coin" data-coin>${S.coin || '？'}</div><div class="m sm">${S.coin ? '再点一下，再抛一次' : '点一下抛硬币'}</div></div>`;
  if (kd === 'days') return head + '<div class="board" style="gap:10px"><div class="n" style="font-size:170px;font-weight:200;line-height:1">56</div><div class="h sm">天后 · 展会</div><div class="m sm">2027 年 1 月 6 日</div></div>';
  if (kd === 'garden') { const g = Math.min(4, S.garden); return head + `<div class="board tap" data-a="water" style="gap:16px"><div class="plant g${g}"><i></i><b></b><u></u><s></s></div><div class="m sm">${g >= 4 ? '开花了 · 再点一下重新种' : `点一下浇水 · 还差 ${4 - g} 次开花`}</div></div>`; }
  return head + `<div class="board tap" data-a="cnt" style="gap:14px"><div class="n" style="font-size:170px;font-weight:200;line-height:1">${S.cnt}</div><div class="m sm">点一下 +1</div></div><span class="chip sm g tap" data-a="cnt0" style="position:absolute;right:24px;top:20px">归零</span>`;
};
SCR.skin = () => {
  const gens = S.gens || [], cells = ['glow', 'ember', 'mint', 'sky'].concat(gens);
  return `<div class="pad"><div class="k">换个形象</div><div class="h sm" style="margin-top:8px">想让它长什么样</div></div>
  <div class="skg">${cells.map(k => `<div class="sko tap ${S.pet === k ? 'on' : ''}" data-a="skinPick" data-v="${k}">${blob('', .5, '', [], k)}<b>${SKIN[k].n}</b><small>${SKIN[k].s}</small></div>`).join('')}${den('skin') || gens.length >= 2 ? '' : `<div class="sko add tap" data-a="skinGen">${ic('sparkle')}<b>AI 重画</b><small>说一句就行</small></div>`}</div>
  <div class="m sm" style="position:absolute;left:30px;right:30px;bottom:60px">首屏、底座、熄屏上的它一起换。</div>${den('skin') ? '' : '<div class="sk r" style="color:var(--a)">按住 · 「把你换成…」<i></i></div>'}`;
};
SCR.grow = () => `<div class="pad"><div class="k">我的小光</div><div class="row" style="margin-top:8px;align-items:baseline"><div class="h sm">Lv.${S.lv}</div><span class="m sm">${S.xp} / 100 XP</span></div><div class="gbar"><i style="width:${S.xp}%"></i></div></div>
  <div class="gr-pet tap" data-a="growPet">${blob('', 1.2, '', S.acc2 ? [S.acc2] : outfit().acc)}</div>
  <div class="gr-st"><div><small>今天做完</small><b class="n">${S.todos.filter(t => isTodo(t) && t.done).length}</b></div><div><small>连续</small><b class="n">4<em>天</em></b></div><div><small>番茄</small><b class="n">2</b></div></div>
  <div class="acts"><span class="btn g w" data-a="growAcc">配饰 · ${ACC_NAME[S.acc2] || '跟天气'}</span><span class="btn a w" data-a="growPet">摸一摸</span></div>`;
SCR.remote = () => den('hid')
  ? `<div class="pad"><div class="k">遥控</div><div class="h sm" style="margin-top:8px">相机快门</div><div class="m sm" style="margin-top:4px">手机架远一点，点这里拍</div></div><div class="rm-row"><span class="rm big tap" data-a="rmt" data-v="shot">${ic('cam')}</span></div>`
  : `<div class="pad"><div class="k">遥控</div><div class="h sm" style="margin-top:8px">${S.music ? '正在播放' : '已暂停'}</div><div class="m sm" style="margin-top:4px">手机 · Lo-fi 工作歌单</div></div>
  <div class="rm-row"><span class="rm tap" data-a="rmt" data-v="prev">${ic('prev')}</span><span class="rm big tap" data-a="rmt" data-v="play">${ic(S.music ? 'pause' : 'play')}</span><span class="rm tap" data-a="rmt" data-v="next">${ic('next')}</span></div>
  <div class="acts"><span class="btn g w" data-a="rmt" data-v="shot">${ic('cam')}相机快门</span><span class="btn g w" data-a="xgo" data-v="labSlide">${ic('slides')}翻页笔</span></div><div class="sk"><i></i>播放 / 暂停</div>`;
SCR.nudge = () => `<div class="pad"><div class="k">提醒</div><div class="h sm" style="margin-top:8px">到点我会开口</div><div class="m sm" style="margin-top:4px">只在探索模式和底座上说；开会、勿扰时不说</div></div>
  <div class="list" style="top:156px">${NUDGES.map(n => `<div class="li tap" data-a="nudgeT" data-v="${n[0]}"><div><b>${n[1]}</b><small>${n[2]}</small></div>${sw(S.nudge[n[0]])}</div>`).join('')}</div>`;

/* ---------- 底座：只有一页 ---------- */
SCR.dock = () => {
  const f = S.focus, rem = f ? focusRem() : FOCUS_MS, app = S.meet ? 'meet' : S.dockApp, name = (DOCK_APPS.find(a => a[0] === S.dockApp) || [])[1];
  const bar = app === 'meet' ? `<span class="recdot"></span><b class="n" data-mt>${mmss(now() - S.meet.t0)}</b><small>录音中 · 短按长条键标记</small>`
    : app === 'focus' ? `<span class="dk2-ring tap" data-a="focusToggle"><span class="rg" data-fring style="--p:${(1 - rem / FOCUS_MS).toFixed(3)}"></span>${ic(f && f.run ? 'pause' : 'play')}</span><b class="n" data-focus>${fmtFocus(rem)}</b><small>${f && f.run ? '专注中' : f ? '已暂停' : '番茄钟'}</small>`
    : app === 'next' ? `<i class="pip"></i><b style="font-size:22px;font-weight:600">${NEXT.time} ${NEXT.title}</b><small><span data-left>${leftMin()}</span> 分钟后</small>`
    : app === 'music' ? `<span class="mini tap" data-a="rmt" data-v="prev">${ic('prev')}</span><span class="mini on tap" data-a="rmt" data-v="play">${ic(S.music ? 'pause' : 'play')}</span><span class="mini tap" data-a="rmt" data-v="next">${ic('next')}</span><small>Lo-fi 工作歌单</small>` : '';
  return `<div class="dk2"><div class="dk2-date">${DATE_TXT}<span>${ic('bolt')}${Math.max(S.batt, 82)}%</span></div><div class="dk2-time n" data-clock>${clockTxt()}</div>
    <div class="dk2-pet tap" data-a="dockPet">${blob(f && f.run ? '' : 'look', 1.6, '', outfit().acc)}<i class="dk2-floor"></i></div>
    <div class="dk2-bar ${app === 'pet' ? 'none' : ''}">${bar}${S.meet ? '' : `<span class="dk2-sw tap" data-a="dockApp">${name}<em>换</em></span>`}</div></div>`;
};

/* ---------- 叠加层 ---------- */
OV.tg = o => {
  const head = (t, sub) => `<div class="row" style="justify-content:space-between"><span class="k">${t}</span><span class="k" style="font-size:14px">${sub}</span></div>`;
  const page = inner => `<div class="dim" data-a="closeOv" style="background:rgba(0,0,0,.62)"></div><div class="tg sub">${inner}</div>`;
  if (o.page === 'net') return page(head('网络', '圆键单击返回') + `<div class="qsl">${NETS.map(n => `<div class="li tap" data-a="netPick" data-v="${n[0]}"><span class="qic">${ic('wifi')}</span><div><b>${n[0]}</b><small>${n[0] === S.net ? '已连接' : n[1]}</small></div>${n[0] === S.net ? `<span class="ok">${ic('check')}</span>` : ''}</div>`).join('')}</div><div class="m sm" style="margin-top:10px">要输密码的网络，交给手机输入</div>`);
  if (o.page === 'bt') return page(head('蓝牙 · 手机连接', '圆键单击返回') + `<div class="qsl"><div class="li"><span class="qic">${ic('iphone')}</span><div><b>Alex 的 iPhone</b><small>${S.link ? '已连接 · 通话免提 + 数据' : '没连上 · 靠近手机后会自动重连'}</small></div>${S.link ? `<span class="ok">${ic('check')}</span>` : ''}</div></div><div class="row" style="margin-top:12px"><span class="btn g w" data-a="btRepair">重新配对</span><span class="btn g w" data-a="btOff">断开</span></div>`);
  /* 控制中心（11-11 夜，参考 Apple Watch）：顶上一条录音长条（没在录 = 开始录音；在录 = 录音中 + 计时，点回到录音）；
     一排四个圆键：网络、手机（开着上蓝色）、亮度、音量（外圈一道弧 = 当前档位，点一下换一档）；最后一行「探索模式」长按钮 + 设置圆键。
     电量、勿扰、顶上的时间胶囊和「往下撕」的票根都去掉了：电量挪到主页收起那一档的日期后面；抓着面板再往下拉照样能撕到另一个模式。 */
  const to = S.life ? '工作' : '探索';
  const orb = (cls, a, v, n, l) => `<div class="cc-o ${cls} tap" data-a="${a}" ${v ? `data-v="${v}"` : ''} ${l != null ? `style="--l:${l}"` : ''}>${fi(n)}</div>`;
  /* 11-12 用户：「开始录音」这个按键去掉（录音交给长条键）；只有正在录的时候，顶上一枚小红点 + 计时，点它回到录音 */
  const rec = S.meet ? `<div class="cc-rec tap" data-a="ccRec"><i></i><span class="n" data-mt>${mmss(now() - S.meet.t0)}</span></div>` : '';
  return `<div class="cdim" data-a="closeOv"></div><div class="tg cc">${rec}<div class="cc-g">
      ${orb(S.net ? 'on' : '', 'qsPage', 'net', 'wifi')}${orb(S.link ? 'on' : '', 'qsPage', 'bt', 'phone')}${orb('lv', 'ccLvl', 'bri', 'sun', S.bri)}${orb('lv', 'ccLvl', 'vol', 'vol', S.vol)}
      <div class="cc-x tap" data-a="modeTap">${fi(S.life ? 'work' : 'spark')}<b>${to}模式</b></div>${orb('', 'qsApps', '', 'gear')}
    </div></div>`;
};
OV.push = () => {
  const p = S.push; if (!p) return '';
  const n = pushWait(), sel = c => (p.id === 'ride' && ((c === 'late' && S.rideAt === '18:30') || (c === 'lux' && S.lux)));
  const tl = p.id !== 'ride' ? '' : `<div class="psh-tl"><div><b class="n">${S.rideAt}</b><small>出发</small></div><i></i><div><b class="n">${S.rideAt === '18:30' ? '18:55' : '18:45'}</b><small>到</small></div><i></i><div><b class="n">19:00</b><small>晚饭</small></div></div>`;
  return `<div class="dim" data-a="closeOv" style="background:rgba(0,0,0,.7)"></div><div class="psh"><div class="psh-pet">${blob('look', .46, '', outfit().acc)}</div>
    <div class="psh-k">小光${n > 1 ? `<span>还有 ${n - 1} 件</span>` : ''}</div>
    <div class="psh-t">${p.id === 'ride' ? `我可以帮你约 ${S.rideAt} 的车` : p.tt}</div><div class="psh-b">${p.body}${p.id === 'ride' ? ` ${ridePrice()}。` : ''}</div>${tl}
    <div class="psh-c">${p.chips.map(c => `<span class="rp tap ${sel(c[1]) ? 'sel' : ''}" data-a="pchip" data-v="${c[1]}">${c[0]}</span>`).join('')}</div>
    <div class="row" style="margin-top:14px"><span class="btn a w" data-a="pushYes">${p.yes}</span><span class="btn g" data-a="pushNo">${p.no}</span></div>
    <div class="psh-h">想改别的？按住圆键说一句<i></i></div></div>`;
};
OV.ride = o => o.phase === 'called'
  ? `<div class="dim" data-a="closeOv" style="background:rgba(0,0,0,.7)"></div><div class="psh"><div class="psh-k ok">已叫到车</div><div class="psh-t n" style="font-size:56px;font-weight:300">3 <span style="font-size:22px;font-weight:600">分钟后到</span></div><div class="psh-b">白色比亚迪秦 · 粤B·D2741<br>上车点：公司南门</div><div class="rmap"><i></i><b></b></div>
      <div class="row" style="margin-top:16px"><span class="btn g w" data-a="closeOv">好</span><span class="btn g" data-a="rideCancel">取消行程</span></div></div>`
  : o.phase === 'phone'
  ? `<div class="dim" data-a="closeOv" style="background:rgba(0,0,0,.7)"></div><div class="psh"><div class="psh-k am">等你在手机上确认</div><div class="psh-t">目的地已经发到手机滴滴</div><div class="psh-b">去鹿港小镇 · ${S.rideAt} 出发。在手机上点一下「呼叫」就行。</div>
      <div class="row" style="margin-top:16px"><span class="btn g w" data-a="closeOv">好</span><span class="btn g" data-a="rideCancel">不约了</span></div></div>`
  : `<div class="dim" data-a="closeOv" style="background:rgba(0,0,0,.7)"></div><div class="psh"><div class="psh-k">约车 · ${S.rideAt} 出发</div><div class="psh-t">${ridePrice()}</div>
      <div class="rd"><div><small>去</small><b>鹿港小镇</b></div><div><small>路上</small><b class="n">25 分钟</b></div><div><small>上车点</small><b>公司南门</b></div></div>
      <div class="psh-c"><span class="rp tap ${S.rideAt === '18:30' ? 'sel' : ''}" data-a="pchip" data-v="late">晚 10 分钟出发</span><span class="rp tap ${S.lux ? 'sel' : ''}" data-a="pchip" data-v="lux">换成专车</span></div>
      <div class="row" style="margin-top:14px"><span class="btn a w" data-a="rideGo">${den('ride') ? '去手机滴滴确认' : '确认叫车'}</span><span class="btn g" data-a="closeOv">先不叫</span></div><div class="psh-h">${den('ride') ? '这台还不能直接下单，交给手机完成' : '确认前不会产生费用'}<i></i></div></div>`;
OV.code = () => den('pkg')
  ? `<div class="dim" style="background:#000"></div><div class="pkc"><div class="k">${ic('box')} 顺丰 · 键帽样品</div><div class="h" style="margin-top:14px">已到丰巢</div><div class="m">公司楼下 B 柜 · 今晚 22:00 前取</div><div class="m sm" style="margin-top:8px">取件码在手机短信里</div><div class="acts"><span class="btn a w" data-a="actHand">在手机上看</span><span class="btn g" data-a="closeOv">稍后</span></div></div>`
  : `<div class="dim" style="background:#000"></div><div class="pkc"><div class="k">${ic('box')} 取件码 · 顺丰</div><div class="pk-n n">6-2-1047</div><div class="m">丰巢 · 公司楼下 B 柜</div><div class="m sm">今晚 22:00 前取 · 键帽样品</div>
  <div class="acts"><span class="btn a w" data-a="codeDone">取到了</span><span class="btn g" data-a="closeOv">稍后</span></div></div>`;
OV.act = o => {
  const t = findItem(o.itemId); if (!t) return '';
  const B = { ride: ['actRide', den('ride') ? '去手机约车' : '约车', 'car', 'a'], map: ['actMap', '导航 · 发到手机', 'nav', 'g'], code: ['actCode', den('pkg') ? '在手机上看取件码' : '看取件码', 'box', 'a'], rec: ['actRec', '去开录', 'mic', 'a'], open: ['actOpen', '看详情', 'board', 'a'], done: ['actDone', '完成', 'check', 'g'], hand: ['actHand', '交给手机', 'iphone', 'g'] };
  const ks = t.mcp === 'ride' ? ['ride', 'map', 'hand'] : t.mcp === 'pkg' ? ['code', 'hand'] : t.mcp === 'map' ? ['map', 'hand'] : t.go && Array.isArray(t.go) ? ['open', 'hand'] : t.go ? ['rec', 'hand'] : ['hand'];
  if (isTodo(t) && S.todos.includes(t) && !t.done) ks.push('done');
  return `<div class="dim" data-a="closeOv" style="background:rgba(0,0,0,.62)"></div><div class="sheet"><div class="k">${t.t ? t.t + ' · ' : ''}${t.src || 'AI 在跟进'}</div><div class="h sm" style="font-size:27px;margin-top:6px">${t.tx}</div><div class="m sm" style="margin-top:6px;color:var(--t1)">${t.mcp === 'ride' && t.ai ? t.ai.replace('18:20', S.rideAt) : t.ai || t.meta || ''}</div>
    <div class="shg">${ks.map(k => `<span class="btn ${B[k][3]}" data-a="${B[k][0]}" data-v="${t.id}">${ic(B[k][2])}${B[k][1]}</span>`).join('')}</div><div class="psh-h" style="margin-top:14px">想改？按住圆键说一句<i></i></div></div>`;
};
/* 关机确认：两个键一起按 2 秒弹出（11-12） */
OV.pwr = () => `<div class="dim" data-a="closeOv" style="background:rgba(0,0,0,.62)"></div><div class="sheet">
  <div class="k">关机</div>
  <div class="h sm" style="font-size:28px;margin-top:6px">要关机吗？</div>
  <div class="m sm" style="margin-top:8px;line-height:1.6">录音会先存好，待办和消息都还在。<br>开机同样两个键一起按 2 秒。</div>
  <div class="shg" style="margin-top:18px"><span class="btn a" data-a="pwrGo">关机</span><span class="btn g" data-a="pwrNo">取消</span></div>
</div>`;
/* AI 结果卡：生成类先走四步进度；只看一眼的答案用大字；落到待办的带一条去处；连不上或没开通时说清楚 */
const _ovai = OV.ai;
OV.ai = o => {
  if (o.inChat) return '';   // 在对话里说的：显示在对话页里，不出弹层
  const A = AI_SAMPLES[o.k], bg = o.wasLit ? '' : 'style="background:#000"';
  if (!A || S.posture === 'out' || o.phase === 'listen' || o.short) return _ovai(o);
  const said = `<div class="ai-say" style="opacity:.5"><div class="k">你说</div><div style="margin-top:12px">${A.say}</div></div>`;
  if (o.phase === 'think' && A.gen && !aiBlocked(o.k)) return `<div class="dim" ${bg}></div>${said}<div class="ai-card gen"><div class="k a">${A.kind}</div><div class="t">正在做</div><div class="gsteps">${A.gen.map((s, i) => `<span style="--i:${i}"><i></i>${s}</span>`).join('')}</div><div class="gprog"><i></i></div></div>`;
  if (o.phase === 'result' && o.off) {
    const T = o.off === 'link' ? ['连不上手机', '这句话先存在背夹，连上后我再办。'] : o.k === 'mkapp' ? ['这台还不能做应用', '可以在手机 App 里添加现成的小应用。'] : o.k === 'skin' ? ['现在只能换预置的四套', '去「换个形象」里挑一个。'] : ['取件码在手机短信里', '我能看到快递到了，但读不到短信。'];
    return `<div class="dim" ${bg}></div>${said}<div class="ai-card"><div class="k" style="color:var(--amb)">${o.off === 'link' ? '没连上' : '还没开通'}</div><div class="t">${T[0]}</div><div class="bd">${T[1]}</div><div class="row"><span class="btn g" data-a="closeOv">好</span></div><span class="uline" style="animation-duration:6s;background:#3A3A3C"></span></div>`;
  }
  let h = _ovai(o);
  if (o.phase === 'result' && A.big) h = h.replace('<div class="t">', '<div class="t n big">');
  if (o.phase === 'result' && A.link && !o.undone) h = h.replace('<div class="row">', `<div class="ai-link tap" data-a="${A.link[1]}">${ic('check')}${A.link[0]}<span class="chev">›</span></div><div class="row">`);
  return h;
};

/* ---------- AI：这次说什么、能不能办、办完记到哪 ---------- */
function aiBlocked(k) {
  if (!S.link && !['note', 'ob', 'memo', 'fail'].includes(k)) return 'link';
  if ((k === 'mkapp' && den('mkapp')) || (k === 'skin' && den('skin')) || (k === 'code' && den('pkg'))) return 'deny';
  return '';
}
function aiPrep(k) {
  if (k === 'mkapp') { const m = MKAPPS.find(x => !S.cards.some(c => c.n === x.n)) || MKAPPS[0]; Object.assign(AI_SAMPLES.mkapp, { say: m.say, head: `做好了 · ${m.n}`, body: m.body, m }); }
  if (k === 'skin') { const g = SKIN_GEN.find(x => !(S.gens || []).includes(x.k)) || SKIN_GEN[0]; Object.assign(AI_SAMPLES.skin, { say: g.say, body: `现在是「${SKIN[g.k].n}」。不喜欢可以撤回。`, g: g.k }); }
  if (k === 'pkg') AI_SAMPLES.pkg.body = den('pkg') ? '键帽样品 · 今天 15:20 到 · 取件码在手机短信里' : '键帽样品 · 今天 15:20 到 · 取件码 6-2-1047';
  if (k === 'ride') Object.assign(AI_SAMPLES.ride, { head: ridePrice(), acts: [[den('ride') ? '去手机滴滴确认' : '确认叫车', 'rideGo'], ['先不叫', 'closeOv']] });
}
function sayFor(k) {
  if (S.power !== 'on' || (S.ov && S.ov.id === 'ai')) return;
  S.aiForce = k; aiStart(); chan('scr', '替你说了这一句（真机上是按住圆键说）', 2200);
  setTimeout(() => { if (S.ov && S.ov.id === 'ai' && S.ov.phase === 'listen') aiRelease(); }, 700 + AI_SAMPLES[k].say.length * 120);
}
function aiApply2(k) {
  const A = AI_SAMPLES[k];
  if (k === 'pomo') S.focus = { start: now(), acc: 0, run: true };
  if (k === 'mkapp' && A.m && !S.cards.some(c => c.n === A.m.n)) { S.cards.push({ n: A.m.n, k: A.m.k }); S.xi = 99; }
  if (k === 'skin' && A.g) { S.petPrev = S.pet; S.pet = A.g; S.gens = (S.gens || []).filter(x => x !== A.g).concat([A.g]); }
  if (k === 'edit') { S.rideAt = '18:30'; const e = S.todos.find(t => t.id === 'e3'); if (e) e.ai = '18:30 出发 · 打车约 25 分钟 · ¥38'; }
  if (['pomo', 'pkg', 'code'].includes(k) && S.fresh) { S.fresh = false; pushSeed(); }
  if (hv() === 'chat' && !S.fresh && !(S.ov && S.ov.inChat) && !['note', 'ob'].includes(k)) talk().push({ t: clockTxt(), who: 'me', x: A.say }, { who: 'xg', h: A.head, x: A.body, link: A.link || null });   // 主页上用 AI 助理说的，展开对话时也看得到
  if (!['note', 'ob', 'fail'].includes(k)) S.chats.unshift({ id: 'c' + Date.now(), q: A.say, a: A.head + (k === 'mkapp' || k === 'skin' ? '' : ' · ' + A.body.split(' · ')[0]), t: '刚刚', link: A.link || null });
  if (S.lit && ['home', 'skin', 'todo', 'lab'].includes(cur().id)) render('');
}
const openRide = () => { S.ov = null; setOv({ id: 'ride', phase: S.ride ? (S.ride.st || 'called') : 'est' }); };   // MVP：车的状态多了几种（匹配中 / 到达 / 行程中 / 待付款 / 结果未知），卡片按状态出
const hop = sel => { const b = $('#host ' + sel + ' .blob'); if (b) { b.classList.remove('happy'); void b.offsetWidth; b.classList.add('happy'); setTimeout(() => b.classList.remove('happy'), 1400); } };

/* ---------- 动作 ---------- */
Object.assign(ACT, {
  tab: v => {
    if (cur().id === v) return;
    S.btab = 'act';
    if (v === 'home') { buzz('tick', '回主页'); return goHome('a-fade'); }
    S.stack.push({ id: v, p: {} }); if (S.stack.length > 12) S.stack.splice(1, S.stack.length - 12);
    render('a-fade'); buzz('tick', '切标签');
  },
  qsApps: () => { closeOv(true); S.lit = true; if (cur().id !== 'list') go('list', {}, 'a-up'); buzz('tick', '应用与设置'); chan('scr', '下拉面板右上角的齿轮 → 应用与设置；圆键单击退回原来那页'); },
  modeTap: () => curGo(),
  msgClear: () => { S.msgCleared = true; S.stack = [{ id: 'board', p: {} }]; render('a-fade'); chan('scr', '消息：已清空全部消息，回到空状态'); },
  msgRestore: () => { S.msgCleared = false; render('a-fade'); chan('scr', '消息：已恢复示例消息'); },
  pwrGo: () => { closeOv(true); powerOff(); },
  pwrNo: () => { closeOv(true); buzz('tick', '取消关机'); },
  ccRec: () => {   // 控制中心顶上那枚录音中的小红点：回到录音那页（开始录音只用长条键）
    if (!S.meet) return;
    closeOv(true); S.lit = true; if (cur().id !== 'meet') go('meet', {}, 'a-up'); else render(''); buzz('soft', '回到录音');
  },
  ccLvl: v => { const L = [.3, .6, 1], i = L.findIndex(x => x > S[v] + .01); S[v] = i < 0 ? L[0] : L[i]; render(''); buzz('step', v === 'bri' ? '亮度' : '音量');
    if (v === 'vol') chan('snd', `声音：音量 ${Math.round(S.vol * 100)}%`); else chan('scr', `屏幕：亮度 ${Math.round(S.bri * 100)}%`); },
  pet: () => {
    if (hv() !== 'pet') { buzz('tick', '戳一戳'); hop('.hd-pet'); hop('.hc-av.xg'); return toast('按住圆键，跟我说'); }   // 头像只回应一下，要决定的事在卡上
    if (S.push && !S.ride && !S.fresh && S.link && !isSilent()) return ACT.pushOpen(); buzz('tick', '戳一戳'); hop('.hm-pet');
  },
  trySay: v => sayFor(v),
  trySkip: () => { S.fresh = false; pushSeed('msg'); render('a-fade'); toast('好，有事我再叫你'); },
  pushOpen: () => { if (hv() === 'chat') return ACT.chatOpen(); if (!S.push) return; setOv({ id: 'push' }); buzz('tick', '展开'); chan('scr', hv() === 'pet' ? '主动推送：一行字展开成一张卡，让你判断；能点着改，也能按住圆键说' : '点卡片的字：展开看细节（时间线、价格）；拍板还是那两个按钮', 2600); },
  chatOpen: () => { if (hv() !== 'chat') return; if (sheet() !== 'max') sheetTo('max'); },
  sheetUp: () => sheetTo(sheet() === 'min' ? 'mid' : 'max'),   // 点收起时的小痕迹 = 回到平时
  chatClose: () => closeChat(),
  talkUndo: v => { const m = talk()[+v]; if (m) m.undone = true; buzz('tick', '已撤回'); toast('已撤回'); render(''); },
  tabSwipe: d => {   // 主页和菜单栏的其他几页之间左右划：手往左 = 右边那一格（消息 ← 主页 → 我的 → 记录）
    const i = TAB_IDS.indexOf(cur().id), j = i + d; if (i < 0) return;
    if (j < 0 || j >= TAB_IDS.length) { buzz('edge', '到头了'); return chan('scr', `左右划：已经是${d > 0 ? '最右边' : '最左边'}的一页`, 1600); }
    const v = TAB_IDS[j], anim = d > 0 ? 'a-push' : 'a-pop'; S.btab = 'act';
    if (v === 'home') { S.stack = [{ id: 'home', p: {} }]; render(anim); }
    else { S.stack.push({ id: v, p: {} }); if (S.stack.length > 12) S.stack.splice(1, S.stack.length - 12); render(anim); }
    buzz('tick', '切页'); chan('scr', `左右划：去「${TABS[j][2]}」，和点菜单栏那一格一样`, 1800);
  },
  deck: v => {   // （卡片叠 / 一句话方案）左右滑：换一件看，不算决定
    const L = deckList(); if (!S.push || L.length < 2) return;
    const i = L.indexOf(S.push.id), k = L[(i + (+v) + L.length) % L.length];
    S.push = Object.assign({ id: k }, PUSHES[k]); S.deckDir = +v; buzz('tick', '下一件'); render('');
    chan('scr', '左右滑：看下一件要你决定的事；滑过去不算决定，按钮才算', 2200);
  },
  sug: v => { if (S.pushLog[v]) return toast(`这条：${S.pushLog[v]}`); S.push = Object.assign({ id: v }, PUSHES[v]); setOv({ id: 'push' }); },
  /* 11-11 四次评审：卡片右侧按钮直接执行，不再先进判断卡；整张卡点开才看理由、改条件 */
  sugGo: v => {
    const p = PUSHES[v]; if (!p) return;
    if (S.pushLog[v]) return toast(`这条：${S.pushLog[v]}`);
    if (p.run === 'code') { S.ov = null; setOv({ id: 'code' }); buzz('tick', '取件码'); return; }   // 看码不算处理，可反复看
    S.push = Object.assign({ id: v }, p);
    if (p.run === 'ride') {
      const off = den('ride'); S.ride = { st: off ? 'phone' : 'called' };
      pushDone(off ? '已发到手机' : '已约车');
      setOv({ id: 'ride', phase: off ? 'phone' : 'called' });
      render('');   // 浮层背后的列表也要立刻更新（这条已进「已处理」）
      buzz('done', off ? '交给手机' : '已叫车'); toast(off ? '已发到手机滴滴，去点一下「呼叫」' : '已叫到车 · 3 分钟后到');
      return;
    }
    if (p.run === 'rain') {
      const w = S.todos.find(t => t.id === 'w1'); if (w) w.ai = '08:40 出发 · 提醒已改 · 明早有雨';
      pushDone('提醒已改到 08:40'); buzz('done', '已改'); toast('明早 08:40 提醒你出发'); render(''); return;
    }
    // 回复类：直接发出，并把「要你拍板」里同一条一起结掉
    S.replied = S.replied || {}; S.replied.b1 = true;
    pushDone('已回复 Mia：接受顺延到周五');
    buzz('done', '已回复'); chan('scr', '直接执行：把建议里的回复发出去，消息页那条同时结掉', 2200);
    toast('已回复 Mia：接受顺延到周五'); render('');
  },
  doneOpen: v => {
    const d = S.pushLog[v]; if (!d) return;
    if (v === 'pkg') { S.ov = null; setOv({ id: 'code' }); return; }          // 取件码可以反复看
    if (v === 'ride') { setOv({ id: 'ride', phase: S.ride ? 'called' : 'est' }); return; }
    toast(`这条：${d}`);
  },
  pchip: v => {
    if (v === 'late') { S.rideAt = S.rideAt === '18:30' ? '18:20' : '18:30'; const e = S.todos.find(t => t.id === 'e3'); if (e) e.ai = `${S.rideAt} 出发${S.rideAt === '18:20' ? '正好' : ''} · 打车约 25 分钟 · ¥${S.lux ? 62 : 38}`; }
    else if (v === 'lux') { S.lux = !S.lux; const e = S.todos.find(t => t.id === 'e3'); if (e) e.ai = `${S.rideAt} 出发${S.rideAt === '18:20' ? '正好' : ''} · 打车约 25 分钟 · ¥${S.lux ? 62 : 38}`; }
    else if (v === 'later') { pushDone('18:00 再提醒'); closeOv(true); render(''); return toast('好，下班时再提醒你'); }
    else if (v === 'reply') { S.handed.b1 = true; pushDone('已替你回「接受」'); closeOv(true); render(''); buzz('done', '已回复'); return toast('已替你回 Mia：接受顺延到周五'); }
    else if (v === 'ride2') { const w = S.todos.find(t => t.id === 'w1'); if (w) w.ai = '08:40 出发 · 车已约好 · 明早有雨'; pushDone('提醒改到 08:40 · 车已约'); closeOv(true); render(''); buzz('done', '已办好'); return toast('提醒改到 08:40，车也约好了'); }
    buzz('step', '改条件'); render('');
    chan('scr', '点一下就改条件：卡片上的时间和价格跟着变', 2000);
  },
  pushYes: () => {
    const p = S.push; if (!p) return closeOv();
    if (p.run === 'ride') return openRide();
    if (p.run === 'code') { pushDone(den('pkg') ? '已看' : '已看取件码'); S.ov = null; setOv({ id: 'code' }); if (cur().id === 'home') render(''); return; }
    if (p.run === 'rain') { const w = S.todos.find(t => t.id === 'w1'); if (w) w.ai = '08:40 出发 · 提醒已改 · 明早有雨'; pushDone('提醒已改到 08:40'); closeOv(true); render(''); buzz('done', '已改'); return toast('明早 08:40 提醒你出发'); }
    pushDone('已看'); closeOv(true); S.stack = [{ id: 'home', p: {} }, { id: 'board', p: {} }]; S.boardSeen = true; go('boardD', { id: 'b1', kind: 'act' }, 'a-zoom');
  },
  pushNo: () => { const p = S.push; buzz('edge', p && p.no || '不用'); pushDone(p && p.no === '稍后' ? '稍后再说' : '这次不用'); closeOv(true); render(''); toast(p && p.no === '稍后' ? '好，晚点再提醒你' : '好，这次不提了'); },
  rideOpen: () => openRide(),
  rideGo: () => {
    const off = den('ride'); S.ride = { st: off ? 'phone' : 'called' };
    if (S.push && S.push.id === 'ride') pushDone(off ? '已发到手机' : '已约车'); else S.pushLog.ride = off ? '已发到手机' : '已约车';
    closeOv(true); buzz('done', off ? '交给手机' : '已叫车'); toast(off ? '已发到手机滴滴，去点一下「呼叫」' : '已叫到车 · 3 分钟后到');
    chan('scr', off ? 'L4 接力：这条链路没开通，目的地发到手机滴滴，由手机完成下单' : '回到首屏：小光脚下那一行变成车的状态', 2600); render('');
  },
  rideCancel: () => { S.ride = null; delete S.pushLog.ride; closeOv(true); toast('已取消'); render(''); },
  codeDone: () => { const t = S.todos.find(x => x.id === 't4'); if (t && !t.done) { t.done = true; S.xp = Math.min(99, S.xp + 20); }
    if (!S.pushLog.pkg) S.pushLog.pkg = '已取件 · 待办已勾掉';   // 「取到了」才算处理完，看码不算
    closeOv(true); buzz('done', '已取件'); toast('取到了 · 待办已勾掉'); render(''); },
  tact: v => setOv({ id: 'act', itemId: v }),
  actRide: () => openRide(),
  actMap: () => { closeOv(true); buzz('tick', '发到手机'); toast(den('map') ? '地址已发到手机地图' : '导航已发到手机 · 开车约 52 分钟'); chan('scr', 'L4 接力：路线在手机地图里打开，背夹不显示地图', 2400); },
  actCode: () => { S.ov = null; setOv({ id: 'code' }); },
  actRec: () => { closeOv(true); go(S.meet ? 'meet' : 'meetHome', {}, 'a-push'); },
  actOpen: v => { const t = findItem(v); closeOv(true); if (t && t.go) go(t.go[0], t.go[1] || {}, 'a-zoom'); },
  actHand: () => { if (S.ov) closeOv(true); buzz('tick', '交给手机'); toast('已交给手机接着处理'); chan('scr', 'L4 接力：这件事在手机上继续', 2200); },
  actDone: v => { closeOv(true); const el = $(`#host .trw [data-a="todo"][data-v="${v}"]`); if (el) ACT.todo(v, el); },
  ev: v => { const e = S.todos.find(x => x.id === v); if (e && e.go) go(S.meet ? 'meet' : e.go, {}, 'a-push'); },
  trkMore: () => { S.trkAll = !S.trkAll; render(''); },
  undoTodo: () => { const d = S.lastDone; if (!d) return; const t = S.todos.find(x => x.id === d.id); if (t) { t.done = false; S.xp = Math.max(0, S.xp - 20); } S.lastDone = null; buzz('tick', '已撤回'); toast('已撤回 · 这件事回到待办'); render(''); },
  doneAll: () => { S.doneAll = !S.doneAll; render(''); },
  handCall: () => { buzz('tick', '回电'); toast('号码已发到手机 · 过去就能拨'); chan('scr', 'L4 接力：回电交给手机拨号，背夹不显示键盘', 2400); },
  newGoal: () => sayFor('todo'),
  recc: v => go('recD', { chat: v }, 'a-zoom'),
  addCal: v => { const g = GROUPS.find(x => x.id === v); S.cald = S.cald || {}; if (!g || S.cald[v]) return; S.cald[v] = true; S.todos.push({ id: 'cal' + v, d: g.cal[2], kind: 'ev', t: g.cal[0].split(' ')[1], tx: g.cal[1], meta: `来自 ${g.name}`, src: '日历' }); buzz('done', '加到日程'); toast(`已加到日程 · ${g.cal[0]}`); chan('scr', '从群消息里认出一场会，一步加进日历（飞书 / 日历链路）', 2400); render(''); },
  toLark: () => { if (S.larked) return; S.larked = true; buzz('done', '已发送'); toast('纪要已发到飞书文档，链接在手机上'); chan('scr', '会议纪要一键发到飞书文档（飞书链路）', 2400); render(''); },
  fullText: () => { if (den('minutes')) chan('scr', '听记回传没开通：全文交给手机', 2400); go('fullText', {}, 'a-push'); },
  xgo: v => { if (v === 'lab') return go('lab', { k: 'mine' }, 'a-zoom'); if (v === 'labSlide') return go('lab', { k: 'slide' }, 'a-zoom'); go(v, {}, 'a-zoom'); },
  xmini: v => go('mini', { n: v }, 'a-zoom'),
  xmk: () => sayFor('mkapp'),
  skinGen: () => sayFor('skin'),
  xchatGo: () => {
    const c = CHATS[S.xsay % CHATS.length]; S.lifeSay = null;
    if (c.say) return sayFor(c.say);
    if (c.act === 'cup') { S.cups = Math.min(8, S.cups + 1); S.lifeSay = `第 ${S.cups} 杯，记上了。`; buzz('tick', '+1 杯'); return render(''); }
    if (c.act === 'ok') { S.lifeSay = '好，出门前我再说一次。'; return render(''); }
    ACT.xgo(c.go);
  },
  poke: () => { S.xsay++; S.lifeSay = null; S.idle = now(); render(''); buzz('tick', '戳一戳'); hop('.xp-pet'); },
  nudgeT: v => { S.nudge[v] = !S.nudge[v]; render(''); buzz('tick', S.nudge[v] ? '打开' : '关掉'); },
  labApp: v => go('mini', { n: v }, 'a-zoom'),
  cup: () => { S.cups = S.cups >= 8 ? 0 : S.cups + 1; render(''); buzz('tick', '+1 杯'); },
  cnt: () => { S.cnt++; render(''); buzz('tick', '+1'); },
  cnt0: () => { S.cnt = 0; render(''); },
  coin: () => { S.coin = ''; render(''); const el = $('#host [data-coin]'); if (el) el.classList.add('spin'); buzz('tick', '抛'); scrT(() => { S.coin = Math.random() < .5 ? '正' : '反'; render(''); buzz('done', S.coin + '面'); }, 700); },
  water: () => { if (S.garden >= 4) { S.garden = 0; render(''); return; } S.garden++; render(''); buzz('tick', '浇水'); },
  skinPick: v => { if (S.pet === v) return; S.petPrev = S.pet; S.pet = v; render(''); buzz('tick', '换形象'); chan('scr', '形象替换：首屏、底座、熄屏上的它一起换', 2200); },
  skinUndo: () => { const was = S.pet; S.pet = S.petPrev || 'glow'; S.gens = (S.gens || []).filter(x => x !== was); const o = S.ov; if (o) { o.undone = true; renderOv(); ovT(() => closeOv(), 2200); } render(''); buzz('tick', '已撤回'); },
  growPet: () => { buzz('tick', '摸一摸'); hop('.gr-pet'); },
  growAcc: () => { const L = [null, 'hat', 'scarf', 'shades', 'phones']; S.acc2 = L[(L.indexOf(S.acc2) + 1) % L.length]; render(''); },
  rmt: v => { if (v === 'play') S.music = !S.music; render(''); buzz('tick', { prev: '上一首', next: '下一首', play: S.music ? '播放' : '暂停', shot: '快门' }[v]); if (v === 'shot') toast('已按下手机相机快门'); chan('snd', v === 'shot' ? '经手机 App：触发相机快门' : '蓝牙 HID：媒体键', 1800); },
  dockApp: () => { const i = DOCK_APPS.findIndex(a => a[0] === S.dockApp); S.dockApp = DOCK_APPS[(i + 1) % DOCK_APPS.length][0]; render(''); buzz('tick', '换一个'); chan('scr', '底座上能选的只有四个：番茄钟 / 下一件事 / 音乐 / 只看它', 2200); },
  dockPet: () => { buzz('tick', '戳一戳'); hop('.dk2-pet'); },
  aiOpenFocus: () => { closeOv(true); S.lit = true; go('focus', {}, 'a-zoom'); },
  aiPkgTodo: () => { closeOv(true); S.lit = true; S.tday = TODAY; S.stack = [{ id: 'home', p: {} }, { id: 'todo', p: { hl: ['t4'] } }]; render('a-push'); chan('scr', '衔接：AI 对话 → 待办，对应那条描红'); },
  aiOpenTodo: () => { if (S.ov) closeOv(true); S.lit = true; S.tday = TODAY; S.stack = [{ id: 'home', p: {} }, { id: 'todo', p: { hl: ['e3'] } }]; render('a-push'); chan('scr', '衔接：AI 对话 → 待办，对应那条描红'); },
  aiOpenApp: () => { const m = AI_SAMPLES.mkapp.m; closeOv(true); S.lit = true; go('mini', { n: m ? m.n : '喝水打卡' }, 'a-zoom'); },
  app: v => {
    if (v === 'aiTip') { toast('按住圆键说话，随时都能叫我'); return; }
    if (v === 'life') return toggleLife();
    ACT.go(v);
  },
  lpOpen: () => { const o = S.ov; closeOv(true); if (o.v === 'mine') return go('mini', { n: o.n }, 'a-zoom'); ACT.app(o.v); },
  lpPin: () => { const o = S.ov; closeOv(true); toast(`「${o.n}」已放到应用页最前面`); },
  lpInfo: () => { const o = S.ov; closeOv(true); toast(`${o.n} · 详情在手机 App`); },
  lpDel: () => { const o = S.ov; closeOv(true); S.cards = S.cards.filter(c => c.n !== o.n); render(''); toast(`已删除「${o.n}」，可以在手机上恢复`); },
  feedAsk: () => sayFor('ask'),
});
{ const f = ACT.todo; ACT.todo = (id, el) => f(id, (el && el.closest('.trw')) || el); }

/* 探索首页：没人动的时候，小光每隔一阵自己换一句话 */
setInterval(() => {
  if (typeof document === 'undefined' || S.power !== 'on' || !S.life || !S.lit || S.ov || cur().id !== 'home' || isSilent()) return;
  const el = document.querySelector('#host [data-xsay]'); if (!el || now() - S.idle < 14000) return;
  S.idle = now(); S.xsay++; S.lifeSay = null; render(''); hop('.xp-pet'); chan('scr', '探索模式：一阵没动，小光自己换了一句话', 2200);
}, 2000);

/* ---------- 建议区滚动光标（11-11 五次评审）----------
   竖条不再固定在 P0 卡上：列表一滚，它就跳到当前屏上第一条可见的建议卡，高度跟着那张卡走。 */
function sugCursor(){
  const list = $('#scrL .list');
  if (!list) return;
  const cur = list.querySelector('.sugcur');
  if (!cur) return;
  const rows = [...list.querySelectorAll('.mrow.sug')];
  if (!rows.length){ cur.style.opacity = 0; return; }
  const top = list.scrollTop;
  // 当前光标 = 屏上还露着 24px 以上的第一条建议卡；卡片基本滑出去后再跳到下一张
  const row = rows.find(r => r.offsetTop + r.offsetHeight > top + 24) || rows[rows.length - 1];
  cur.style.opacity = 1;
  cur.style.top = row.offsetTop + 'px';       // 贴着卡片本身，随内容一起滚，天然被列表裁掉上半截
  cur.style.height = row.offsetHeight + 'px';
}
const _afterRender = afterRender;
afterRender = function(){ _afterRender.apply(this, arguments); sugCursor(); };
document.addEventListener('scroll', e => {
  const t = e.target;
  if (t && t.classList && t.classList.contains('list')) sugCursor();
}, true);

/* ============ 收起档的表盘（11-12，用户：时钟日期这一块可以自定义；其中一个是 AI 按你现在的情况推一条） ============
   只作用在主页收起那一档：std 简约就是原来的时间 + 日期电量（跟着拖动变大下移）；其余表盘是叠在上面的一层，收起过半才淡入，
   拖动中不重新渲染，平时 ↔ 收起照样连续。长按时钟（或 设置 → 表盘）换。红色只留给录音，表盘里不用红。 */
const FACES = [['std', '简约'], ['neon', '灯牌'], ['pixel', '像素小恐龙'], ['dot', '点阵'], ['flip', '翻页'], ['ai', 'AI 情境']];
const faceId = () => FACES.some(f => f[0] === S.face) ? S.face : 'std';
const faceName = id => (FACES.find(f => f[0] === id) || FACES[0])[1];
/* 5 × 7 位图数字（像素、点阵两款共用）；冒号一格宽 */
const BM = { 0: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], 1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'], 3: ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], 5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'], 7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], 9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ':': ['0', '0', '1', '0', '1', '0', '0'] };
function bm(txt, c, shape) {   // c = 每格边长；shape: sq 方块 / dot 圆点（点阵里暗的格子也画出来）
  const cols = [];
  [...txt].forEach((ch, i) => { const g = BM[ch]; if (!g) return; if (i) cols.push(null); for (let x = 0; x < g[0].length; x++) cols.push(g.map(r => r[x] === '1')); });
  const W = cols.length * c, H = 7 * c; let s = '';
  cols.forEach((col, x) => { if (!col) return; col.forEach((on, y) => {
    if (shape === 'dot') s += '<circle cx="' + (x * c + c / 2) + '" cy="' + (y * c + c / 2) + '" r="' + (c * .4) + '" class="' + (on ? 'on' : 'off') + '"/>';
    else if (on) s += '<rect x="' + x * c + '" y="' + y * c + '" width="' + c + '" height="' + c + '"/>';
  }); });
  return '<svg class="bm" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' + s + '</svg>';
}
/* 原创像素小恐龙：圆脑袋、背上一排橙色小刺、浅色肚皮、腮红（不是浏览器断网那只灰色霸王龙）。仙人掌、云是同一套像素零件 */
const SPR = {
  dino: ['..........GGGGG...', '.........GGGGGGG..', '........GGGGWKGGG.', '........GGGGKKGGGG', '........GGGGGGGPGG', '...O....GGGGGGGG..',
    '..OGO..GGGGGG.....', '.OGGGOGGGGGGG.....', 'OGGGGGGGGLLLG.GG..', 'GGGGGGGGLLLLGG....', '.GGGGGGGLLLLG.....', '..GGGGGGGLLGG.....',
    '....GGGGGGGG......', '.....GG...GG......', '.....GG...GG......', '....GGG..GGG......'],
  cactus: ['...C...', '..CCC..', '..CCC.C', 'C.CCC.C', 'C.CCCCC', 'CCCCC..', '..CCC..', '..CCC..', '..CCC..', '..CCC..', '..CCC..'],
  cloud: ['....UUU.....', '..UUUUUUU...', '.UUUUUUUUUU.', 'UUUUUUUUUUUU', '.UUUUUUUUUU.'],
};
const SPC = { G: '#67D08A', L: '#CFF3D9', O: '#FF9F43', K: '#0B0B0C', W: '#FFFFFF', P: '#FF9DB0', C: '#3FAE6A', U: '#5A5A62' };
function spr(name, c) {
  const R = SPR[name], W = R[0].length * c, H = R.length * c; let s = '';
  R.forEach((row, y) => [...row].forEach((ch, x) => { if (SPC[ch]) s += '<rect x="' + x * c + '" y="' + y * c + '" width="' + c + '" height="' + c + '" fill="' + SPC[ch] + '"/>'; }));
  return '<svg class="spr" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" shape-rendering="crispEdges">' + s + '</svg>';
}
const faceDate = () => DATE_TXT.replace(' · ', ' ');
const faceBatt = () => '<span class="fb ' + (S.batt <= 15 ? 'low' : '') + '"><i style="--b:' + (S.batt / 100).toFixed(2) + '"></i><b class="n">' + S.batt + '%</b></span>';
/* AI 情境：在现有状态里挑「此刻最该知道的一件」——车 > 要你决定的事 > 下一个日程（原型里是规则，产品里由模型按日程、路况、习惯判断） */
function aiPick() {
  if (S.ride) return S.ride.st === 'phone'
    ? { ic: 'car', tone: 'am', big: '去手机确认叫车', small: S.rideAt + ' 出发去鹿港小镇 · 滴滴里点「呼叫」', why: '车还没叫上', a: 'rideOpen', ring: .2 }
    : { ic: 'car', tone: 'ok', big: '车还有 3 分钟到', small: '白色比亚迪秦 · 粤B·D2741 · 公司南门', why: '你约的车在路上', a: 'rideOpen', ring: .85 };
  const p = S.push, w = p && !isSilent() && S.link && !S.fresh ? twinOf(p) : null;
  if (w) return { ic: p.ic || 'sparkle', tone: '', big: w.tag || p.pill, small: w.info, why: '看了你的日程和路况', a: 'sheetUp', ring: p.id === 'ride' ? .55 : .4 };
  const m = leftMin();
  return { ic: 'cal', tone: '', big: m + ' 分钟后 · ' + NEXT.title, small: NEXT.where + ' · 你一般提前 5 分钟到', why: '按你的日程', a: 'go', v: 'todo', ring: Math.max(.05, 1 - m / 60) };
}
function faceHTML(id, pv) {   // pv = 换表盘面板里的小预览（不挂点按）
  const t = clockTxt(), hh = t.split(':')[0], mm = t.split(':')[1];
  if (id === 'std') return pv ? '<div class="fc f-std"><div class="sd-d">' + faceDate() + faceBatt() + '</div><div class="sd-t n">' + t + '</div></div>' : '';
  if (id === 'neon') return '<div class="fc f-neon"><div class="nn-box"><svg class="nn-ic" viewBox="0 0 24 24"><path d="M15 3.5a8.5 8.5 0 1 0 5.5 12.6A7 7 0 0 1 15 3.5z"/></svg>'
    + '<div class="nn-d">' + faceDate() + '<span class="n">' + S.batt + '%</span></div><div class="nn-t n">' + hh + '<b>:</b>' + mm + '</div></div></div>';
  if (id === 'pixel') {
    const x = ((simMin() % 60) / 60 * 62).toFixed(1);   // 小恐龙跟着这一小时从左走到右
    return '<div class="fc f-pixel"><div class="px-top"><i class="px-cl">' + spr('cloud', 4) + '</i><span>' + faceDate() + '</span>' + faceBatt() + '</div>'
      + '<div class="px-t">' + bm(t, 11, 'sq') + '</div>'
      + '<div class="px-g"><i class="px-dn" style="left:' + x + '%">' + spr('dino', 4) + '</i><i class="px-cc">' + spr('cactus', 4) + '</i><i class="px-gl"></i></div></div>';
  }
  if (id === 'dot') {
    const n = Math.round(S.batt / 10); let d = '';
    for (let i = 0; i < 10; i++) d += '<i class="' + (i < n ? 'on' : '') + '"></i>';
    return '<div class="fc f-dot"><div class="dt-d">' + faceDate() + '</div><div class="dt-t">' + bm(t, 12, 'dot') + '</div><div class="dt-b ' + (S.batt <= 15 ? 'low' : '') + '">' + d + '<b class="n">' + S.batt + '%</b></div></div>';
  }
  if (id === 'flip') return '<div class="fc f-flip"><div class="fl-r"><div class="fl-c"><b class="n">' + hh + '</b></div><div class="fl-c"><b class="n">' + mm + '</b></div></div><div class="fl-d">' + faceDate() + faceBatt() + '</div></div>';
  if (id === 'ai') {
    const k = aiPick(), act = pv ? '' : ' tap" data-a="' + k.a + (k.v ? '" data-v="' + k.v : '');
    return '<div class="fc f-ai"><div class="ai-k">' + ic('sparkle') + 'AI · ' + k.why + '</div><div class="ai-t n">' + t + '</div>'
      + '<div class="ai-c ' + k.tone + act + '"><span class="ai-r" style="--fr:' + k.ring.toFixed(2) + '">' + ic(k.ic) + '</span><div><b>' + k.big + '</b><small>' + k.small + '</small></div></div></div>';
  }
  return '';
}
/* 每分钟走时：画出来的数字（像素 / 点阵 / 翻页 / AI）跟着换；engine 的心跳里调 */
function faceTick() { document.querySelectorAll('#host [data-fclk]').forEach(e => { if (e.dataset.t !== clockTxt()) { e.dataset.t = clockTxt(); e.innerHTML = faceHTML(e.dataset.fclk); } }); }
OV.face = () => '<div class="dim" data-a="closeOv" style="background:#000"></div><div class="fpk"><div class="fpk-h">换个表盘<small>点一下就换 · 圆键单击返回</small></div><div class="fpk-g">'
  + FACES.map(f => '<div class="fpk-i tap ' + (faceId() === f[0] ? 'on' : '') + '" data-a="faceSet" data-v="' + f[0] + '"><div class="fpk-p"><div class="fpv">' + faceHTML(f[0], true) + '</div></div><b>' + f[1] + '</b></div>').join('') + '</div></div>';
Object.assign(ACT, {
  facePick: () => { if (S.ov) closeOv(true); S.lit = true; setOv({ id: 'face' }); buzz('soft', '换表盘'); chan('scr', '长按收起档的时钟（或 设置 → 表盘）：六款表盘，点一下就换'); },
  faceSet: v => { S.face = v; closeOv(true); if (cur().id !== 'home') goHome('a-fade'); else render(''); buzz('done', '换好表盘'); chan('scr', '表盘换成「' + faceName(v) + '」：只在主页收起那一档出现'); },
});

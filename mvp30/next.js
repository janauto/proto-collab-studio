/* ============ PISEN Next MVP：盖在 3.0 两键原型副本上的覆盖（11-27） ============
   3.0 的屏、菜单栏、推送卡、小光、按住计时、链路说明照用；这里只放 MVP 不一样的：
   ① 键位：左键 ✓（短按 = 眼前这张卡的主按钮，按住 1–3 秒录音）、右键 ×（退一步）、侧边 AI 键（按住说话）、音量 + / −
   ② 推送门槛：钉钉会前 5 分钟、打车按路程算出发前 10 分钟、比价看日历里的异地安排
   ③ 钉钉入会、打车（滴滴 Pro 版 MCP 真实链路）、比价、数字工牌这几屏
   ④ 配对与绑定：账号绑定（云端）· BLE Bond（背夹 ↔ 这台 iPhone）· ANCS（iOS 通知），没解绑不能重新配对
   ⑤ 关掉 MVP 里没有的 3.0 功能：探索模式、表盘、快递取件码、电话代接、番茄钟、底座
   所有文件在同一个闭包里拼起来，函数声明可以直接换掉，const 对象只能改内容。 */

Object.assign(IC, {
  video: '<rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10.5l5-3v9l-5-3z"/>',
  plane: '<path d="M10.2 10.4L3 13.2v2l7.4-1.6v4.6L8 19.8V21l4-.9 4 .9v-1.2l-2.4-1.6v-4.6l7.4 1.6v-2l-7.2-2.8V4.6a1.8 1.8 0 0 0-3.6 0z"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16.4c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14.5 10h4M14.5 13.5h3"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/>',
  nfc: '<path d="M7 7.5a6.5 6.5 0 0 1 0 9M10.5 5a10 10 0 0 1 0 14M14 2.8a13 13 0 0 1 0 18.4"/><circle cx="4" cy="12" r="1.4"/>',
  shield: '<path d="M12 3l7 3v5.5c0 4.5-3 7.7-7 9.5-4-1.8-7-5-7-9.5V6z"/><path d="M8.8 12.2l2.2 2.2 4.4-4.6"/>',
  reset: '<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4.5v4h4"/>',
});

/* ---------- 状态：绑定、工牌、比价、钉钉、iPhone ---------- */
const ACCT = '138****6688', DEV_ID = 'PSN-4E1A-07C2', DEV_SHORT = '4E1A', PASS = '482 913';
const BIND0 = () => ({ st: 'bound', cloud: 'bound', bond: true, ancs: true, phone: 'iPhone 15 Pro', devOk: false, phOk: false, taken: '', away: false });
const PH0 = () => ({ pg: 'today', tab: 'today', sys: null, ext: null, who: 'me', steps: 0, msg: '', ban: null, phone: 'iPhone 15 Pro' });
const DENY0 = () => ({ digest: true, pkg: true, call: true, mkapp: true, skin: true, hid: true });
function mvpExtra() {
  return { records: [{ id: 'r1', type: '纪要', t: '昨天 16:00', title: '供应链周会', lines: ['物料清单周四前确认。', '样机这周五出两台。', '外壳排期不变。'] }],
    chats: [{ id: 'c0', q: '下一场会是什么时候', a: '14:30 · 产品评审', t: '今天 09:12', todo: '' }],
    bind: BIND0(), ph: PH0(), deny: DENY0(), badge: { on: false, made: true, got: [], opens: 0, tap: 0 }, price: null, priceAt: '', skip: {}, pushAt: 0, ding: null, direct: false, rideX: {}, org: false, vol: .6, homeV: undefined };
}
{ const f = initState; initState = () => Object.assign(f(), mvpExtra()); Object.assign(S, mvpExtra()); }
const bound = () => S.bind.st === 'bound';
let GEN = 0;
const later = (fn, ms) => { const g = GEN; return setTimeout(() => { if (g === GEN) fn(); }, ms); };
{ const f = resetState; resetState = () => { GEN++; f(); }; }
function skipTo(h, m) { SIM.off += (h * 60 + m) - simMin(); }

/* ---------- 推送门槛（「什么时候推什么」）：门槛不满足的不进队列，满足了才在首屏出现 ---------- */
const TRIG = {
  ding: () => simMin() >= 14 * 60 + 25 && simMin() < 14 * 60 + 40 && !S.meet,          // 日历里的钉钉会议，开始前 5 分钟；会中不再推
  price: () => !S.meet,                                                                // 日历里有周五去上海、还没订票（14 天内、4 小时外、> 800 公里先比机票）
  ride: () => simMin() >= 18 * 60 + 10 && simMin() < 19 * 60 && !S.ride,              // 带地点、相距 > 1.5 公里；高德算路 25 分钟 + 余量 15 分钟 → 18:20 出发（18:45 到），提前 10 分钟推
};
const trigOk = k => !TRIG[k] || TRIG[k]();
/* 每秒看一眼：门槛刚满足、比眼前这件更要紧的，换上来（钉钉 P0 会顶掉比价） */
setInterval(() => {
  if (typeof document === 'undefined' || S.power !== 'on' || !bound() || !S.link || S.fresh || S.ov) return;   // 卡片开着时不换，免得字在眼前变
  const best = PUSH_ORDER.find(pushOk);
  if (S.push && !pushOk(S.push.id) && !S.pushLog[S.push.id]) { S.push = null; }
  if (best && (!S.push || PUSH_ORDER.indexOf(best) < PUSH_ORDER.indexOf(S.push.id))) {
    S.push = Object.assign({ id: best }, PUSHES[best]); S.pushAt = now();
    if (cur().id === 'home' && !S.ov && S.lit) { if (sheet() === 'min') S.sheet = 'mid'; render(''); buzz('soft', '新的一件'); chan('scr', `主动推送：${PUSHES[best].pill}`, 2400); }
  }
}, 1000);

/* ---------- 键位 ---------- */
const tapLike = el => el && el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
/* 左键 ✓：眼前这张卡的主按钮（白色那颗）；配对时 = 配对码一样；主页没有卡时 = 亮出名片。
   主页上的卡刚换成新的一件（钉钉顶掉比价这种）时，1 秒内不响应，免得按到不是你想办的那件 */
const PUSH_GUARD = 1000;
function okKey() {
  if (S.power !== 'on' || !S.lit || S.posture === 'out' || inCall()) return false;
  if (S.ov && S.ov.id === 'ai' && S.ov.phase !== 'result') return false;
  if (S.ov && S.ov.id === 'tg') return false;
  const pick = sel => $('#host ' + sel);
  const el = (S.ov && pick('#ovL [data-k="ok"]')) || (S.ov && pick('#ovL .btn.a')) || (!S.ov && pick('#scrL [data-k="ok"]')) || (!S.ov && cur().id === 'home' && pick('#scrL .hc-btn .btn.a')) || (!S.ov && cur().id === 'ob' && pick('#scrL .acts .btn.a'));
  if (el && !S.ov && cur().id === 'home' && S.push && now() - (S.pushAt || 0) < PUSH_GUARD) { buzz('edge', '刚换了一件'); toast('刚换了一件，看清再按'); chan('scr', '新的一件刚换上来：1 秒内左键不响应，免得按到不是你想办的那件', 2400); return true; }
  if (el) { buzz('tick', '✓ ' + (el.textContent || '').trim().slice(0, 8)); tapLike(el); return true; }
  if (!S.ov && cur().id === 'home' && bound() && S.posture === 'self') { ACT.badgeShow(); return true; }
  return false;
}
/* 侧边 AI 键：没绑定时、配对过程中不响应（引导里教 AI 键那一步除外） */
function aiKeyOk() {
  if (cur().id === 'ob' && (cur().p.i || 0) === 2) return true;
  if (!bound() || cur().id === 'ob' || cur().id === 'pair') { if (K.A.st < 1 && !K.A._t) { K.A._t = 1; setTimeout(() => { K.A._t = 0; }, 600); toast('先和手机绑好，AI 才能用'); } return false; }
  return true;
}
/* 音量 + / −：调播报音量，屏幕左边出一根音量条，一会儿自己收起 */
let volT = 0;
function volKey(d) {
  const b = $('#k' + (d > 0 ? 'VU' : 'VD')); if (b) { b.classList.add('down'); later(() => b.classList.remove('down'), 140); }
  if (S.power !== 'on') return;
  S.vol = Math.max(0, Math.min(1, Math.round((S.vol + d * .1) * 10) / 10));
  if (!S.lit) { S.lit = true; render('a-wake'); }
  let h = $('#volHud'); if (!h) { h = document.createElement('div'); h.id = 'volHud'; $('#glass').appendChild(h); }
  h.innerHTML = `<i style="--v:${S.vol}"></i><b>${Math.round(S.vol * 10)}</b>`; h.classList.add('on');
  clearTimeout(volT); volT = setTimeout(() => h.classList.remove('on'), 1300);
  buzz('step', d > 0 ? '音量 +' : '音量 −'); chan('snd', `声音：播报音量 ${Math.round(S.vol * 100)}%`);
}

/* ---------- 主页两句话：钉钉、比价也有「小光说事实 · 分身给建议」 ---------- */
Object.assign(TWIN, {
  ding: p => ({ tag: '产品评审 5 分钟后', info: '14:30 产品评审，钉钉会议，李娜发起，6 个人',
    say: den('ding') ? '日历连不上，自己在手机钉钉里入会' : '现在加入：先回复「参加」，再打开钉钉', yes: [p.yes, 'pushYes'], chips: p.chips }),
  price: p => ({ tag: '周五去上海还没订票', info: '周五 10:00 去上海见王敏，还没订票，我比了 3 个航班',
    say: S.direct ? '只看直飞：东航 07:50 ¥620，09:55 到虹桥' : '东航 07:50 ¥620 最合适，09:55 到虹桥', yes: [p.yes, 'pushYes'], chips: p.chips }),
});
{ const f = TWIN.ride; TWIN.ride = p => Object.assign(f(p), { info: `19:00 鹿港小镇晚饭，相距 9.6 公里，路上 25 分钟，${S.rideAt} 出发${S.rideAt === '18:20' ? '正好' : '也来得及'}` }); }

/* 车的状态：3.0 只有「车还有 3 分钟到 / 去手机确认」两种，MVP 按滴滴查单的几种状态写 */
const RIDE_TXT = { match: ['正在叫车', '等司机接单'], called: ['车还有 3 分钟到', '粤B·D2741'], arrived: ['司机到了', '公司南门 · 粤B·D2741'], trip: ['行程中', '18:45 到鹿港小镇'], pay: ['到了 · ¥38 待付款', '在滴滴 App 付款'], unknown: ['叫车结果没确认', '去滴滴 App 看看有没有这一单'] };
function rideTxt(h) {
  const st = S.ride && S.ride.st; if (!st || st === 'phone' || st === 'called' || !RIDE_TXT[st]) return h;
  const [a, b] = RIDE_TXT[st], warn = st === 'unknown' || st === 'pay';
  return h.replace('<b>车还有 3 分钟到</b> · 粤B·D2741', `<b>${a}</b> · ${b}`).replace(/<span>车还有 3 分钟到<\/span>/g, `<span>${a}</span>`).replace('<em class="ok">车还有 3 分钟到</em>', `<em class="${warn ? 'am' : 'ok'}">${a}</em>`)
    .replace('<div class="hd-row is-live tap" data-a="rideOpen"><span class="ldot"></span>', warn ? '<div class="hd-row is-wait tap" data-a="rideOpen"><i class="pip"></i>' : '<div class="hd-row is-live tap" data-a="rideOpen"><span class="ldot"></span>');
}
{ const f = homeChat; homeChat = (st, row) => rideTxt(f(st, row)); }

/* ---------- 主动推送卡：3.0 那张，加上钉钉的时间轴、比价的条件 ---------- */
const rideTitle = () => `${S.rideAt} 出发去晚饭，要叫车吗`;
OV.push = () => {
  const p = S.push; if (!p) return '';
  const n = pushWait(), sel = c => (p.id === 'ride' && ((c === 'late' && S.rideAt === '18:30') || (c === 'lux' && S.lux))) || (p.id === 'price' && c === 'direct' && S.direct);
  const tl = p.id === 'ride' ? `<div class="psh-tl"><div><b class="n">${S.rideAt}</b><small>出发</small></div><i></i><div><b class="n">${S.rideAt === '18:30' ? '18:55' : '18:45'}</b><small>到</small></div><i></i><div><b class="n">19:00</b><small>晚饭</small></div></div>`
    : p.id === 'ding' ? '<div class="psh-tl"><div><b class="n">14:25</b><small>现在</small></div><i></i><div><b class="n">14:30</b><small>开始</small></div><i></i><div><b class="n">15:30</b><small>结束</small></div></div>'
    : p.id === 'price' ? `<div class="psh-tl"><div><b class="n">07:50</b><small>深圳起飞</small></div><i></i><div><b class="n">09:55</b><small>虹桥落地</small></div><i></i><div><b class="n">10:00</b><small>拜访</small></div></div>` : '';
  return `<div class="dim" data-a="closeOv" style="background:rgba(0,0,0,.7)"></div><div class="psh"><div class="psh-pet">${blob('look', .46, '', outfit().acc)}</div>
    <div class="psh-k">小光 · ${p.src}${n > 1 ? `<span>还有 ${n - 1} 件</span>` : ''}</div>
    <div class="psh-t">${p.id === 'ride' ? rideTitle() : p.tt}</div><div class="psh-b">${p.body}${p.id === 'ride' ? ` ${ridePrice()}。` : ''}</div>${tl}
    <div class="psh-c">${p.chips.map(c => `<span class="rp tap ${sel(c[1]) ? 'sel' : ''}" data-a="pchip" data-v="${c[1]}">${c[0]}</span>`).join('')}</div>
    <div class="row" style="margin-top:14px"><span class="btn a w" data-a="pushYes">${p.yes}</span><span class="btn g" data-a="pushNo">${p.no}</span></div>
    <div class="psh-h">左键 ✓ ${p.yes} · 右键 × 先放着 · 按住 AI 键改一句<i></i></div></div>`;
};

/* ---------- 钉钉入会：回复「参加」→ 打开钉钉 →「在钉钉打开」（企业应用接入才有「已入会」） ---------- */
const STEP = (L, i, bad) => `<div class="mvp-tk">${L.map((t, j) => `<span class="${j < i ? 'ok' : j === i ? (bad ? 'bad' : 'cur') : ''}"><i>${j < i ? ic('check') : ''}</i>${t}</span>`).join('')}</div>`;
OV.ding = o => {
  const L = S.org ? ['回复参加', '打开钉钉', '已入会'] : ['回复参加', '打开钉钉', '在钉钉里入会'];
  const i = o.phase === 'acc' ? 1 : o.phase === 'open' ? 2 : 3, done = o.phase === 'done';
  const t = done ? (S.org ? '已入会 · 产品评审' : '会议已在钉钉打开') : o.phase === 'acc' ? '已回复「参加」' : '正在打开手机钉钉…';
  const b = done ? (S.org ? '你已经在会里了。麦克风、摄像头按你在钉钉里的设置。' : '在手机钉钉里点「加入」就进会了。') : o.phase === 'acc' ? '李娜那边能看到你会参加。' : '用日程里的入会链接打开钉钉。';
  return `<div class="dim" data-a="closeOv" style="background:rgba(0,0,0,.7)"></div><div class="psh"><div class="psh-k ${done ? 'ok' : ''}">钉钉会议 · 14:30 产品评审</div><div class="psh-t">${t}</div><div class="psh-b">${b}</div>${STEP(L, i)}
    ${done ? '<div class="psh-h" style="margin-top:12px">想录这场会：按住左键，圆环转满就松手<i></i></div>' : ''}
    <div class="row" style="margin-top:14px"><span class="btn ${done ? 'a' : 'g'} w" data-a="closeOv" ${done ? '' : 'data-k="none"'}>好</span></div></div>`;
};
function dingJoin(accOnly) {
  if (S.push && S.push.id === 'ding') pushDone(accOnly ? '已回复「参加」· 没入会' : S.org ? '已入会' : '已在钉钉打开'); else S.pushLog.ding = accOnly ? '已回复「参加」· 没入会' : S.org ? '已入会' : '已在钉钉打开';
  if (accOnly) { closeOv(true); render(''); buzz('done', '已回复'); return toast('已回复「参加」，没有入会'); }
  S.ding = { st: 'acc' }; S.ov = null; setOv({ id: 'ding', phase: 'acc' }); buzz('done', '已回复参加');
  chan('scr', '钉钉日历 MCP：respond(accepted) 写回执 → 用入会链接打开手机钉钉', 2600);
  ovT(() => { S.ov.phase = 'open'; renderOv(); phExt('ding'); }, 1100);
  ovT(() => { S.ov.phase = 'done'; S.ding.st = 'done'; renderOv(); buzz('done', S.org ? '已入会' : '在钉钉打开'); panelSync(); }, 2400);
  later(() => { if (S.ph.ext && S.ph.ext.k === 'ding') { S.ph.ext = null; phSync(); } }, 6000);   // 手机上在钉钉里开会；原型里过一会儿切回 PISEN 看「今天」
}

/* ---------- 打车：估价 → 确认 → 下单 → 每 30 秒查单 → 已接单 → 到了去滴滴付款（司机接单后取消要再确认一次：可能有取消费） ---------- */
const RIDE_L = ['确认', '下单', '匹配', '已接单'];
OV.ride = o => {
  const dim = '<div class="dim" data-a="closeOv" style="background:rgba(0,0,0,.7)"></div>';
  const price = () => `${S.lux ? '专车' : '快车'} · 约 ¥${S.lux ? 62 : (S.rideX.re ? 41 : 38)}`;
  if (o.phase === 'expired') return `${dim}<div class="psh"><div class="psh-k am">价格变了</div><div class="psh-t">刚才的估价过期了</div><div class="psh-b">我重新估了一次：${S.lux ? '专车约 ¥64' : '快车约 ¥41'}，比刚才贵 ¥3。</div>
      <div class="row" style="margin-top:14px"><span class="btn a w" data-a="rideReest">按新价格叫车</span><span class="btn g" data-a="closeOv">先不叫</span></div><div class="psh-h">要你再确认一次，不会按旧价格下单<i></i></div></div>`;
  if (o.phase === 'unknown') return `${dim}<div class="psh"><div class="psh-k am">叫车结果没确认</div><div class="psh-t">下单超时了</div><div class="psh-b">滴滴一直没回音。我没有再叫一次，免得叫出两辆车。去手机滴滴看看有没有这一单。</div>${STEP(RIDE_L, 1, true)}
      <div class="row" style="margin-top:14px"><span class="btn a w" data-a="rideHand">去滴滴 App 看看</span><span class="btn g" data-a="closeOv">好</span></div></div>`;
  if (o.phase === 'submit' || o.phase === 'match') return `${dim}<div class="psh"><div class="psh-k">叫车 · ${S.rideAt} 出发</div><div class="psh-t">${o.phase === 'submit' ? '正在下单…' : '正在找司机'}</div><div class="psh-b">${o.phase === 'submit' ? price() : '有司机接单我马上告诉你。'}</div>${STEP(RIDE_L, o.phase === 'submit' ? 1 : 2)}
      <div class="row" style="margin-top:14px"><span class="btn g w" data-a="closeOv">回主页等</span><span class="btn g" data-a="rideCancel">取消</span></div></div>`;
  if (o.phase === 'cancel') return `${dim}<div class="psh"><div class="psh-k am">${o.back === 'arrived' ? '司机已经到了' : '司机已经接单'}</div><div class="psh-t">现在取消可能要付取消费</div><div class="psh-b">费用按滴滴的规则算，背夹上看不到具体金额。取消后这辆车就走了。</div>
      <div class="row" style="margin-top:14px"><span class="btn a w" data-a="rideKeep" data-k="ok">不取消</span><span class="btn g" data-a="rideCancelGo">还是取消</span></div><div class="psh-h">左键 ✓ = 不取消<i></i></div></div>`;
  if (o.phase === 'called' || o.phase === 'arrived' || o.phase === 'trip') return `${dim}<div class="psh"><div class="psh-k ok">${o.phase === 'called' ? '司机已接单' : o.phase === 'arrived' ? '司机到了' : '行程中'}</div><div class="psh-t n" style="font-size:56px;font-weight:300">${o.phase === 'called' ? '3 <span style="font-size:22px;font-weight:600">分钟后到</span>' : o.phase === 'arrived' ? '<span style="font-size:34px;font-weight:600">公司南门</span>' : '18:45 <span style="font-size:22px;font-weight:600">到</span>'}</div><div class="psh-b">白色比亚迪秦 · 粤B·D2741${o.phase === 'trip' ? '<br>去鹿港小镇 · 还有 9 分钟' : '<br>上车点：公司南门'}</div>${o.phase === 'called' ? STEP(RIDE_L, 4) : '<div class="rmap"><i></i><b></b></div>'}
      <div class="row" style="margin-top:16px"><span class="btn a w" data-a="closeOv">好</span>${o.phase === 'trip' ? '' : '<span class="btn g" data-a="rideCancel">取消行程</span>'}</div>${o.phase === 'trip' ? '' : '<div class="psh-h">上车前能取消；上车后就不能在背夹上取消了<i></i></div>'}</div>`;
  if (o.phase === 'pay') return `${dim}<div class="psh"><div class="psh-k am">到了 · 待付款</div><div class="psh-t n" style="font-size:52px;font-weight:300">¥38</div><div class="psh-b">鹿港小镇 · 行程 24 分钟。付款不经过背夹，在滴滴 App 里付。</div>
      <div class="row" style="margin-top:14px"><span class="btn a w" data-a="ridePay">在手机打开滴滴</span><span class="btn g" data-a="closeOv">稍后</span></div></div>`;
  if (o.phase === 'phone') return `${dim}<div class="psh"><div class="psh-k am">等你在手机上确认</div><div class="psh-t">目的地已经发到手机滴滴</div><div class="psh-b">去鹿港小镇 · ${S.rideAt} 出发。在手机上点一下「呼叫」就行。</div>
      <div class="row" style="margin-top:16px"><span class="btn g w" data-a="closeOv">好</span><span class="btn g" data-a="rideCancel">不叫了</span></div></div>`;
  return `${dim}<div class="psh"><div class="psh-k">叫车 · ${S.rideAt} 出发 · 滴滴估价</div><div class="psh-t">${price()}</div>
      <div class="rd"><div><small>去</small><b>鹿港小镇</b></div><div><small>路上</small><b class="n">25 分钟</b></div><div><small>上车点</small><b>公司南门</b></div></div>
      <div class="psh-c"><span class="rp tap ${S.rideAt === '18:30' ? 'sel' : ''}" data-a="pchip" data-v="late">晚 10 分钟出发</span><span class="rp tap ${S.lux ? 'sel' : ''}" data-a="pchip" data-v="lux">换成专车</span></div>
      <div class="row" style="margin-top:14px"><span class="btn a w" data-a="rideGo">${den('ride') ? '去手机滴滴确认' : '确认叫车'}</span><span class="btn g" data-a="closeOv">先不叫</span></div><div class="psh-h">${den('ride') ? '这台还不能直接下单，交给手机完成' : '确认前不会下单、不会产生费用 · 估价几分钟内有效'}<i></i></div></div>`;
};
let rideTok = 0;
function rideSet(st, phase) { S.ride = Object.assign(S.ride || {}, { st }); if (S.ov && S.ov.id === 'ride') { S.ov.phase = phase || st; renderOv(); } panelSync(); if (cur().id === 'home' && !S.ov) render(''); }
function rideSubmit() {
  const tok = ++rideTok, ok = fn => () => { if (tok === rideTok && S.ride && S.power === 'on') fn(); };
  S.ride = { st: 'match' }; S.ov = null; setOv({ id: 'ride', phase: 'submit' }); buzz('done', '已下单');
  if (S.push && S.push.id === 'ride') pushDone('已叫车'); else S.pushLog.ride = '已叫车';
  chan('scr', '滴滴 Pro 版 MCP：taxi_create_order（没有幂等键，超时不重试）', 2400);
  if (S.rideX.timeout) { later(ok(() => { S.ride.st = 'unknown'; rideSet('unknown'); buzz('edge', '结果未知'); }), 1800); return; }
  later(ok(() => rideSet('match')), 1100);
  later(ok(() => { rideSet('called'); buzz('done', '司机已接单'); chan('scr', 'taxi_query_order：状态 1 = 已接单 → 首屏那一行变成车的状态', 2600); phSync(); }), 3000);
}
function rideArrive() { if (!S.ride) S.ride = { st: 'called' }; rideSet('arrived'); buzz('soft', '司机到了'); }
function rideTrip() { rideSet('trip'); }
function rideFinish() { if (!S.ride) S.ride = { st: 'trip' }; S.ride.st = 'pay'; if (S.ov && S.ov.id === 'ride') { S.ov.phase = 'pay'; renderOv(); } else setOv({ id: 'ride', phase: 'pay' }); buzz('soft', '到了'); phSync(); render(''); }

/* ---------- 比价：三家各一个方案，背夹只放推荐和价格；选了就交接到平台页（不在背夹上下单、付款） ---------- */
const FLIGHTS = [
  { id: 'A', t: '东航 MU5331', d: '07:50 → 09:55', p: 620, pf: '飞猪', how: '跳到飞猪详情页看实时价', rec: true, direct: true },
  { id: 'B', t: '南航 CZ3595', d: '07:20 → 09:40', p: 580, pf: '途牛', how: '能下单到「待支付」，要填乘机人（MVP 不做）', direct: false },
  { id: 'C', t: '吉祥 HO1172', d: '08:05 → 10:15', p: 690, pf: '同程', how: '10:15 到，赶不上 10:00', late: true, direct: true },
];
OV.price = o => {
  const L = FLIGHTS.filter(f => !S.direct || f.direct), pick = o.pick && FLIGHTS.find(f => f.id === o.pick);
  const dim = '<div class="dim" data-a="closeOv" style="background:rgba(0,0,0,.7)"></div>';
  if (pick) return `${dim}<div class="psh"><div class="psh-k ok">已在手机打开${pick.pf}</div><div class="psh-t">${pick.t} · ¥${pick.p}</div><div class="psh-b">在手机上打开了${pick.pf}的详情页，价格以那里为准。还没下单：订好后，行程会回到周五那条日程。</div>${STEP(['比价', '选一个', '在手机打开', '出票'], 3)}
    <div class="row" style="margin-top:14px"><span class="btn a w" data-a="closeOv">好</span></div></div>`;
  return `${dim}<div class="psh pr3"><div class="psh-k">周五去上海 · 3 个方案 · ${S.priceAt || clockTxt()} 查的</div>
    ${L.map(f => `<div class="pr-r tap ${f.rec ? 'rec' : ''} ${f.late ? 'late' : ''}" data-a="pricePick" data-v="${f.id}" ${f.rec ? 'data-k="ok"' : ''}><div><b>${f.t}${f.rec ? '<em>推荐</em>' : ''}</b><small>${f.d} · ${f.pf}${f.late ? ' · 赶不上' : ''}</small></div><span class="n">¥${f.p}</span></div>`).join('')}
    <div class="psh-c" style="margin-top:10px"><span class="rp tap ${S.direct ? 'sel' : ''}" data-a="pchip" data-v="direct">只看直飞</span></div>
    <div class="psh-h">左键 ✓ 选推荐的 · 点一行选别的 · 只查询，下单在平台官方页面<i></i></div></div>`;
};
function priceOpen() { S.priceAt = S.priceAt || clockTxt(); S.ov = null; setOv({ id: 'price' }); buzz('tick', '比价'); chan('scr', '比价：飞猪 FlyAI / 途牛 / 同程程心并行查，背夹只放推荐和价格', 2600); }
function pricePick(v) {
  const f = FLIGHTS.find(x => x.id === v); if (!f) return;
  S.price = { pick: v, st: 'handed' };
  if (S.push && S.push.id === 'price') pushDone(`已在${f.pf}打开`); else S.pushLog.price = `已在${f.pf}打开`;
  const w = S.todos.find(t => t.id === 'w1'); if (w) { w.ai = `${f.t} ¥${f.p} · 已在手机打开${f.pf} · 还没出票`; w.meta = '已打开平台，还没出票'; }
  S.ov.pick = v; renderOv(); buzz('done', '已交接'); phExt('fly', f); render('');
}

/* ---------- 名片（数字工牌）：主页单按左键或右键亮出来；对方扫码或碰一碰；回递的名片挂回对应的事 ---------- */
const PEER = { name: '王敏', org: '星河智能', title: '采购总监' };
const ME_CARD = { name: '陈先生', org: 'PISEN 品胜', title: '产品经理', url: 'pisen.cc/c/4e1a' };
const qrSVG = (n = 21, seed = 7) => { let r = seed, cells = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const fin = (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7); r = (r * 1103515245 + 12345) & 0x7fffffff; const on = fin ? ((x % 6 === 0 || y % 6 === 0 || (x % 6 >= 2 && x % 6 <= 4 && y % 6 >= 2 && y % 6 <= 4)) && !((x === 7 || y === 7) && fin)) : (r >> 16) % 2; if (on) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`; } return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges">${cells}</svg>`; };
SCR.badge = () => {
  const b = S.badge, got = b.got[0];
  return `<div class="bdg"><div class="bdg-k">${ic('card')}我的名片<span>右键 × 收起</span></div>
    <div class="bdg-c"><small>${ME_CARD.org}</small><b>${ME_CARD.name}</b><small>${ME_CARD.title}</small><div class="bdg-q">${qrSVG()}</div></div>
    ${got ? `<div class="bdg-got">${ic('check')}<div><b>${got.name} 回递了名片</b><small>${got.org} · ${got.title}${S.todos.some(t => t.id === 'w1') ? ' · 挂到「周五去上海」' : ''}</small></div></div>`
      : b.opens ? `<div class="bdg-got wait">${ic('nfc')}<div><b>对方打开了你的名片</b><small>等对方回递 · 在对方手机的网页里</small></div></div>`
      : `<div class="bdg-h">${ic('nfc')}让对方用手机碰一碰背夹，或扫上面的码</div>`}</div>`;
};
{ const f = SCR.outBoard; SCR.outBoard = () => S.badge.on && !S.meet ? `<div class="board bdg-out"><div class="bdg-c big"><small>${ME_CARD.org}</small><b>${ME_CARD.name}</b><small>${ME_CARD.title}</small><div class="bdg-q">${qrSVG()}</div></div><div class="bdg-h">碰一碰 · 或扫码</div></div>` : f(); }
function nfcTap() {
  if (!S.badge.on) { ACT.badgeShow(); }
  const w = $('#nfcWave'); if (w) { w.classList.remove('go'); void w.offsetWidth; w.classList.add('go'); }
  S.badge.opens++; buzz('soft', '对方碰了一下'); chan('scr', 'NFC：对方手机读到名片短链，打开网页名片（不用装 App）', 2600); render('');
}
function peerSend() {
  if (!S.badge.got.length) S.badge.got.unshift(Object.assign({}, PEER));
  const w = S.todos.find(t => t.id === 'w1'); if (w) w.ai = (w.ai || '') .replace(/ · 已见过王敏$/, '') + ' · 已见过王敏';
  buzz('done', '收到名片'); chan('scr', '对方在网页上回递名片 → App 里多一张联系人；认出对方就是周五要见的王敏', 2800); render(''); phSync();
}

/* ---------- 动作 ---------- */
Object.assign(ACT, {
  pushYes: () => {
    const p = S.push; if (!p) return closeOv();
    if (p.run === 'ding') return dingJoin(false);
    if (p.run === 'price') return priceOpen();
    if (p.run === 'ride') return openRide();
    closeOv(true); render('');
  },
  /* 三种结果分开：左键 ✓ / 白色按钮 = 办了；「不用」按钮 = 这件不办，不再提；右键 × = 先放着，还在「消息」里 */
  pushNo: () => {
    const p = S.push; if (!p) return closeOv(); buzz('edge', p.no || '不用');
    const st = { ding: '不加入 · 会还在日历里', price: '不比了 · 你自己订', ride: '这次不叫车' }[p.id] || '这次不用';
    S.skip[p.id] = true; pushDone(st); closeOv(true); render('');
    toast({ ding: '好，不加入。会还在日历里', price: '好，你自己订，这件我不再提', ride: '好，这次不叫车' }[p.id] || '好，这件不办了');
  },
  pchip: (v, el) => {
    if (v === 'dingAcc') return dingJoin(true);
    if (v === 'direct') { S.direct = !S.direct; buzz('step', '只看直飞'); render(''); renderOv(); return; }
    if (v === 'late') { S.rideAt = S.rideAt === '18:30' ? '18:20' : '18:30'; }
    else if (v === 'lux') { S.lux = !S.lux; }
    const e = S.todos.find(t => t.id === 'e3'); if (e) e.ai = `${S.rideAt} 出发${S.rideAt === '18:20' ? '正好' : ''} · 路上约 25 分钟 · ${S.lux ? '专车' : '快车'}约 ¥${S.lux ? 62 : 38}`;
    buzz('step', '改条件'); render(''); renderOv(); chan('scr', '点一下就改条件：卡片上的时间和价格跟着变', 2000);
  },
  rideGo: () => {
    if (den('ride')) { S.ride = { st: 'phone' }; if (S.push && S.push.id === 'ride') pushDone('已发到手机'); else S.pushLog.ride = '已发到手机'; closeOv(true); buzz('done', '交给手机'); phExt('didi', 'call'); render(''); return; }
    if (S.rideX.expire && !S.rideX.re) { S.ov = null; setOv({ id: 'ride', phase: 'expired' }); buzz('edge', '报价过期'); chan('scr', 'taxi_create_order 返回 -32021：估价过期 → 重新 taxi_estimate，再让你确认', 2600); return; }
    rideSubmit();
  },
  rideReest: () => { S.rideX.re = true; rideSubmit(); },
  rideHand: () => { closeOv(true); phExt('didi', 'check'); buzz('tick', '交给手机'); render(''); },
  ridePay: () => { closeOv(true); phExt('didi', 'pay'); buzz('tick', '去滴滴付款'); },
  /* 司机接单以后取消可能有取消费：先问一句，左键 ✓ 默认是「不取消」 */
  rideCancel: () => {
    const st = S.ride && S.ride.st;
    if (st === 'called' || st === 'arrived') { S.ov = null; setOv({ id: 'ride', phase: 'cancel', back: st }); buzz('edge', '要取消吗'); return; }
    ACT.rideCancelGo();
  },
  rideCancelGo: () => { rideTok++; S.ride = null; delete S.pushLog.ride; closeOv(true); buzz('edge', '已取消'); toast('已取消'); render(''); phSync(); },
  rideKeep: () => { const b = S.ov && S.ov.back; if (b && S.ride) { S.ov.phase = b; renderOv(); } else closeOv(); buzz('tick', '不取消'); },
  rideOpen: () => openRide(),
  priceOpen: () => priceOpen(),
  pricePick: v => pricePick(v),
  aiOpenTrip: () => { if (S.ov) closeOv(true); S.lit = true; S.tday = 4; S.stack = [{ id: 'home', p: {} }, { id: 'todo', p: { hl: ['w1'] } }]; render('a-push'); },
  badgeShow: () => { if (S.ov) closeOv(true); S.badge.on = true; S.lit = true; if (cur().id !== 'badge') go('badge', {}, 'a-zoom'); buzz('soft', '亮出名片'); chan('scr', '名片：屏幕亮出名片和二维码，NFC 里是名片短链', 2400); },
  app: v => {
    if (v === 'aiTip') { toast('按住侧边 AI 键说话，随时都能叫我'); return; }
    if (v === 'badge') return ACT.badgeShow();
    if (v === 'priceD') return priceOpen();
    ACT.go(v);
  },
  acct: () => go('acct', {}, 'a-push'),
  resetAsk: () => setOv({ id: 'reset' }),
  pairOk: () => pairDevOk(true),
  pairNo: () => pairDevOk(false),
  rejectOk: () => closeOv(),
  trySkip: () => { S.fresh = false; pushSeed(); render('a-fade'); toast('好，有事我再叫你'); },
});
/* 右键 × 在主页最底层（没有卡开着、面板在平时那一档）= 亮出名片：给名片一个固定的键，不跟着推送卡变。
   连按右键回主页时多按的那一下不算（离上一次右键不到 1.5 秒就照旧「已在主页」） */
{ const f = relR; relR = (dt, st) => { S.rPrev = S.rAt || 0; S.rAt = now(); f(dt, st); }; }
{ const f = back; back = () => {
  if (cur().id === 'badge') { S.badge.on = false; }
  const root = !S.ov && S.stack.length === 1 && cur().id === 'home' && sheet() === 'mid' && bound() && S.posture === 'self' && !S.fresh;
  if (root && now() - (S.rPrev || 0) > 1500) return ACT.badgeShow();
  f();
}; }

/* AI 说完以后：打车、比价、工牌接到对应的卡 */
{ const f = aiApply2; aiApply2 = k => { f(k); if (k === 'badge') later(() => { if (S.ov && S.ov.id === 'ai') closeOv(true); ACT.badgeShow(); }, 1600); }; }
{ const f = aiBlocked; aiBlocked = k => (!bound() ? 'link' : f(k)); }

/* ---------- 设置：加「设备与账号」；表盘不在 MVP 里 ---------- */
{ const f = SCR.settings; SCR.settings = () => f().replace(/<div class="li tap" data-a="facePick">[\s\S]*?<\/div><span class="chev">›<\/span><\/div>/, `<div class="li tap" data-a="acct"><div><b>设备与账号</b><small>账号、蓝牙配对、通知共享 · ${!bound() ? '还没绑定' : S.bind.ancs ? '都已绑定' : '已绑定 · 通知没开'}</small></div><span class="chev">›</span></div>`); }
const L3 = () => [
  ['账号绑定', S.bind.cloud === 'pending' ? '云端已标「待解绑」，等背夹确认' : bound() ? `${ACCT} · 云端登记` : '没有绑定', bound() && S.bind.cloud === 'bound'],
  ['蓝牙配对', bound() ? `${S.bind.phone} · 加密配对` : '没有配对的手机', bound() && S.bind.bond],
  ['通知共享', !bound() ? '—' : S.bind.ancs ? 'iPhone 已允许' : '没允许 · 在 iPhone 设置 › 蓝牙里打开', bound() && S.bind.ancs],
];
SCR.acct = () => `<div class="pad"><div class="h sm">设备与账号</div><div class="m sm" style="margin-top:6px">账号和蓝牙绑好就能用；解绑时一起清掉</div></div>
  <div class="list" style="top:128px">${L3().map(r => `<div class="li"><span class="l3 ${r[2] ? 'ok' : ''}">${r[2] ? ic('check') : ''}</span><div><b>${r[0]}</b><small>${r[1]}</small></div></div>`).join('')}
    <div class="li"><div><b>设备 ID</b><small class="n">${DEV_ID} · 固件 1.0.3</small></div></div>
    <div class="li"><div><b>解绑在手机 App 里做</b><small>背夹上不能直接解绑：别人捡到也解不了</small></div></div>
    <div class="li tap" data-a="resetAsk"><div><b>恢复出厂</b><small>清掉本机的绑定和数据 · 要按住左键 5 秒</small></div><span class="chev">›</span></div></div>`;
OV.reset = o => `<div class="dim" data-a="closeOv" style="background:rgba(0,0,0,.7)"></div><div class="sheet"><div class="k" style="color:var(--amb)">恢复出厂</div><div class="h sm" style="font-size:27px;margin-top:6px">清掉这台背夹的绑定？</div>
  <div class="m sm" style="margin-top:8px;line-height:1.6">会删掉蓝牙配对密钥、账号绑定和本机录音（App 里的纪要还在）。<br>${S.bind.cloud === 'pending' ? '你已经在 App 里解绑了，清完就能给别人用。' : `云端还记着 ${ACCT}：你可以直接重新绑定；给别人用要先在 App 里释放。`}</div>
  <div class="rst"><i style="--p:${o.p || 0}"></i><span>${o.p ? '继续按住…' : '按住左键 5 秒恢复出厂'}</span></div><div class="shg" style="margin-top:12px"><span class="btn g" data-a="closeOv">取消</span></div></div>`;
{ const f = holdL; holdL = dt => { if (S.ov && S.ov.id === 'reset') { const p = Math.min(1, dt / 5000); if (Math.abs((S.ov.p || 0) - p) > .03) { S.ov.p = p; renderOv(); } if (dt >= 5000 && !S.ov.fired) { S.ov.fired = true; doReset(); } return; } f(dt); }; }
{ const f = relL; relL = (dt, st) => { if (S.ov && S.ov.id === 'reset') { if (!S.ov.fired) { S.ov.p = 0; renderOv(); if (dt > 300) toast('没按满 5 秒，没恢复'); } return; } f(dt, st); }; }
function doReset() {
  closeOv(true); buzz('long', '恢复出厂');
  const wasPending = S.bind.cloud === 'pending';   // App 里已经解绑、只等背夹确认：恢复出厂就等于确认了，直接放开
  Object.assign(S.bind, { st: 'reset', bond: false, ancs: false, away: false, cloud: wasPending ? 'none' : 'reclaim' });
  S.ride = null; S.push = null; S.badge.on = false;
  S.stack = [{ id: 'pair', p: {} }]; render('a-fade');
  S.ph.tab = 'dev'; S.ph.pg = 'dev'; S.ph.newOwner = false; S.ph.ban = { t: 'PISEN', x: wasPending ? `已解绑的背夹 ${DEV_SHORT} 恢复了出厂，解绑完成了` : `你的背夹 ${DEV_SHORT} 恢复了出厂。是你本人操作的吗？` };
  later(() => { S.ph.ban = null; phSync(); }, 4000);
  later(() => { if (S.bind.st === 'reset') { S.bind.st = 'unbound'; render(''); } }, 4200);
  phSync();
}

/* ---------- 配对与绑定：背夹这一侧（iPhone 那一侧在 phone.js） ----------
   状态：unbound 配对模式 → found 有手机在连 → passkey 核对配对码 → verify 核对一次性令牌 → ancs 等 iOS 允许通知 → test 测试通知 → bound
         bound 下：陌生手机来连 = 拒绝（OV.reject）；App 解绑 = unbinding → unbound；云端先解绑 = pending（连上手机时同步清除）；
         恢复出厂 = reset → unbound（云端 reclaim：原账号可以直接重新绑定，别的账号要等原账号释放；之前已在 App 解绑的直接放开） */
const PAIR_STEPS = ['安全连接', '核对你的账号', '绑到你的账号'];
function pairHTML() {
  const b = S.bind, st = b.st;
  if (st === 'unbound') return `<div class="pr-hd">${ic('bt')}配对模式</div><div class="h sm pr-t">在 iPhone 上打开 PISEN App<br>点「添加设备」</div>
    <div class="pr-id"><div class="pr-q">${qrSVG(21, 4)}</div><div><small>设备 ID</small><b class="n">${DEV_ID}</b><small>包装盒上印着同一个码，扫一下不会认错</small></div></div>
    <div class="pr-ft">${b.cloud === 'reclaim' ? '刚恢复出厂：原账号可以直接重新添加，别的账号要等原账号释放' : '只有这时候能被添加 · 绑定后不再接受别的手机'}</div>`;
  if (st === 'found') return `<div class="pr-hd">${ic('bt')}有一台 iPhone 在连接</div><div class="h sm pr-t">正在核对这台背夹<br>有没有主人…</div><div class="pr-spin"></div><div class="pr-ft">云端设备库：${DEV_ID}</div>`;
  if (st === 'passkey') return `<div class="pr-hd">${ic('lock')}蓝牙配对</div><div class="m pr-t" style="margin-top:42px">和 iPhone 上显示的一样吗？</div><div class="pair n" style="font-size:76px;margin-top:22px">${PASS}</div>
    <div class="pr-ok">${b.devOk ? `${ic('check')}背夹这边已确认，等你在 iPhone 上点「配对」` : 'iPhone 上也会弹出这 6 位数'}</div>
    <div class="acts"><span class="btn ${b.devOk ? 'g' : 'a'} w" data-a="pairOk" data-k="ok">${b.devOk ? '已确认' : '一样'}</span><span class="btn g" data-a="pairNo">不一样</span></div>`;
  if (st === 'verify') return `<div class="pr-hd">${ic('shield')}正在绑定</div><div class="h sm pr-t">核对你的账号</div>
    <div class="pr-steps">${PAIR_STEPS.map((t, j) => `<div class="${j < b.vi ? 'ok' : j === b.vi ? 'cur' : ''}"><i>${j < b.vi ? ic('check') : ''}</i>${t}</div>`).join('')}</div>
    <div class="pr-ft">这次添加 5 分钟内有效，过期要重新添加</div>`;
  if (st === 'ancs') return `<div class="pr-hd">${ic('bell')}最后一步</div><div class="h sm pr-t">在 iPhone 上点「允许」</div><div class="m" style="margin-top:14px">让背夹能显示 iPhone 的通知。<br>不允许也能用，只是背夹上看不到通知。</div><div class="pr-spin"></div>`;
  if (st === 'test') return `<div class="pr-hd">${ic('bell')}测试通知</div><div class="pr-note"><small>PISEN · 刚刚</small><b>这是一条测试通知</b><span>看到它，说明 iPhone 的通知能过来了</span></div><div class="pr-ok">${ic('check')}收到了</div>`;
  if (st === 'done') return `<div class="okc" style="margin:92px auto 0">${ic('check')}</div><div class="h sm" style="text-align:center;margin-top:22px">${b.swap ? '换好了' : '绑好了'}</div><div class="m" style="text-align:center;margin-top:8px">${ACCT} · ${b.phone}${b.ancs ? '' : '<br>通知没允许，之后可以在设置里打开'}</div>
    <div class="acts"><span class="btn a w" data-a="pairDone" data-k="ok">${obActive() ? '下一步：认识按键' : '回到主页'}</span></div>`;
  if (st === 'unbinding') return `<div class="pr-hd">${ic('reset')}正在解绑</div><div class="h sm pr-t">App 发来了解绑命令</div>
    <div class="pr-steps">${['核对云端签名', '删除蓝牙配对密钥', '清除账号、设置和本机录音', '断开手机'].map((t, j) => `<div class="${j < b.vi ? 'ok' : j === b.vi ? 'cur' : ''}"><i>${j < b.vi ? ic('check') : ''}</i>${t}</div>`).join('')}</div><div class="pr-ft">清完回到配对模式</div>`;
  if (st === 'pending') return `<div class="pr-hd">${ic('reset')}云端已解绑</div><div class="h sm pr-t">这台背夹在 App 里<br>已经解绑了</div><div class="m" style="margin-top:14px">你已在 App 里解绑，正在清除这台背夹上的绑定…</div><div class="pr-spin"></div>`;
  if (st === 'reset') return `<div class="pr-hd">${ic('reset')}已恢复出厂</div><div class="h sm pr-t">本机的绑定清掉了</div><div class="m" style="margin-top:14px;line-height:1.6">${b.cloud === 'none' ? '之前已在 App 里解绑，<br>现在可以被新账号添加。' : `云端还登记着 ${ACCT}。<br>原账号可以直接重新添加；<br>给别人用，要先在 App 里释放。`}</div>`;
  return '';
}
SCR.pair = () => `<div class="pa">${pairHTML()}</div>`;
/* 首次引导：第 2 步换成配对绑定，第 3 步认识侧边 AI 键，第 4 步认识左键 */
{ const f = SCR.ob; SCR.ob = p => {
  const i = p.i || 0;
  if (i === 1) return `<div class="dots">${[0, 1, 2, 3, 4].map(j => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div><div class="pa">${pairHTML()}</div>`;
  let h = f(p);
  if (i === 0) h = h.replace('贴在手机背面的工作搭子。<br>先认识一下两个键。', '贴在手机背面的工作搭子。<br>先把我和你的 iPhone 绑在一起。').replace('<span class="btn a w" data-a="obNext">开始</span>', '<span class="btn a w" data-a="obNext" data-k="ok">开始绑定</span>');
  if (i === 2) h = h.replace('第 1 个键 · 右边', '侧边 · 橙色').replace('<div class="h">圆键</div>', '<div class="h">AI 键</div>').replace('单击 = 返回<br>按住 = 叫 AI，边按边说', '按住 = 叫 AI，边按边说<br>松开就发出去').replace('现在按住圆键，说一句话试试', '现在按住 AI 键，说一句话试试').replace(kg('R', '按住我'), '<div class="kg on">按住我<span class="rd" style="width:14px;height:44px;border-radius:7px;background:#F39A1C;box-shadow:none"></span></div>');
  if (i === 3) h = h.replace('第 2 个键 · 左边', '屏幕下面 · 左边').replace('<div class="h">长条键</div>', '<div class="h">左键 ✓</div>').replace('按住 1 秒 = 录会议<br>两个键一起按 2 秒 = 开关机', '单按 = 确认（卡片上的白色按钮）<br>按住到圆环转满 = 录会议').replace('按住长条键，等左下角的圆环转满再松开', '按住左键，等左下角的圆环转满再松开');
  if (i === 4) h = h.replace(/有事我会[\s\S]*?<\/div><\/div>/, '有事我会在主页说一句，左键 ✓ 就办。<br>右键 × 是先放着、退一步。</div></div>');
  return h.replace(/<span class="chip sm g skip" data-a="obSkip">跳过<\/span>/, i === 0 ? '' : '<span class="chip sm g skip" data-a="obSkip">跳过</span>');
}; }
{ const f = ACT.obNext; ACT.obNext = () => { if (obActive() && (cur().p.i || 0) === 1 && !bound()) { toast('先在 iPhone 上完成绑定'); return; } if (obActive() && (cur().p.i || 0) === 0 && S.bind.st !== 'bound') { replaceTop('ob', { i: 1 }, 'a-push'); phSync(); return; } f(); }; }
{ const f = ACT.obSkip; ACT.obSkip = () => { if (obActive() && (cur().p.i || 0) <= 1 && !bound()) { toast('绑定不能跳过'); return; } f(); }; }
{ const f = ACT.obDone; ACT.obDone = () => { f(); S.fresh = false; pushSeed(); render('a-up'); later(() => { if (S.power === 'on' && cur().id === 'home') { S.sheet = 'mid'; render(''); } }, 300); phSync(); }; }
ACT.pairDone = () => { if (obActive()) replaceTop('ob', { i: 2 }, 'a-push'); else goHome('a-fade'); phSync(); };
/* 开机：没绑定 → 首次引导（第 1 步之后就是配对）；恢复出厂 / 解绑之后 → 配对模式 */
{ const f = powerOn; powerOn = async () => { await f(); if (S.power === 'on' && !bound() && !S.first) { S.stack = [{ id: 'pair', p: {} }]; render('a-fade'); } phSync(); }; }
function pairDevOk(yes) {
  const b = S.bind; if (b.st !== 'passkey') return;
  if (!yes) { b.st = 'unbound'; b.devOk = b.phOk = false; S.ph.sys = null; S.ph.pg = 'dev'; S.ph.msg = '配对码不一致，已取消。可能连到了别人的背夹，请靠近再试一次。'; buzz('edge', '不一致'); rerender(); return; }
  b.devOk = true; buzz('tick', '背夹确认'); rerender();
  if (b.phOk) bindVerify();
}
function bindVerify() {
  const b = S.bind; b.st = 'verify'; b.vi = 0; S.ph.sys = null; S.ph.pg = 'binding'; S.ph.steps = 0; rerender();
  const g = GEN, t = setInterval(() => {
    if (b.st !== 'verify' || g !== GEN) return clearInterval(t);
    b.vi++; S.ph.steps = b.vi; rerender();
    if (b.vi >= PAIR_STEPS.length) { clearInterval(t); later(() => { if (b.st !== 'verify') return; Object.assign(b, { st: 'ancs', bond: true, cloud: 'bound' }); S.ph.sys = 'ancs'; rerender(); buzz('done', '绑定写入'); }, 600); }
  }, 750);
}
function ancsAnswer(allow) {
  const b = S.bind; if (b.st !== 'ancs') return;
  b.ancs = !!allow; S.ph.sys = null;
  const pg = b.swap ? 'swapOk' : 'auth';   // 换手机：授权都还在，手机上不再走一遍「用到再授权」
  if (!allow) { b.st = 'done'; S.ph.pg = pg; rerender(); return; }
  b.st = 'test'; S.ph.ban = { t: 'PISEN', x: '这是一条测试通知' }; rerender(); buzz('soft', '测试通知');
  later(() => { if (b.st !== 'test') return; b.st = 'done'; S.ph.ban = null; S.ph.pg = pg; rerender(); buzz('done', b.swap ? '换好了' : '绑好了'); }, 2000);
}
function bindFinish() { S.bind.st = 'bound'; S.bind.devOk = S.bind.phOk = false; S.bind.swap = false; }
const rerender = () => { if (S.power === 'on') render(''); phSync(); panelSync(); };
/* 绑定完成那一屏点「下一步」：状态记为 bound */
{ const f = ACT.pairDone; ACT.pairDone = () => { if (S.bind.st === 'done') bindFinish(); f(); }; }
/* 已绑定时有陌生手机来连：背夹拒绝新的配对请求，只接受原来那台 */
OV.reject = o => `<div class="dim" data-a="closeOv" style="background:rgba(0,0,0,.7)"></div><div class="psh"><div class="psh-k am">${ic('lock')} 有一台新手机想连这台背夹</div><div class="psh-t">没让它配对${o.n > 1 ? `<small style="display:block;font-size:20px;font-weight:500;color:var(--t2);margin-top:6px">已经试了 ${o.n} 次</small>` : ''}</div>
  <div class="psh-b">这台背夹绑在 ${ACCT} 的账号上，只接受原来那台 ${S.bind.phone}。要换手机，请在原来的 App 里解绑，或在新手机上用「换手机」。</div>
  <div class="row" style="margin-top:14px"><span class="btn a w" data-a="rejectOk">知道了</span></div></div>`;
function strangerTry() {
  if (!bound()) return;
  if (S.ov && S.ov.id === 'reject') { S.ov.n = (S.ov.n || 1) + 1; renderOv(); return; }   // 一直有人试：卡片上记次数，不再每次都振
  S.lit = true; S.ov = null; setOv({ id: 'reject', n: 1 }); buzz('edge', '拒绝配对'); chan('scr', '背夹端强制：已绑定状态不进配对模式，陌生手机的配对请求直接拒绝（不靠 App 提示）', 3000); }
/* App 解绑：云端核权限 → 发签名的解绑命令 → 背夹三步清除 → 回到配对模式 */
function devUnbind(then) {
  const b = S.bind; b.st = 'unbinding'; b.vi = 0; S.ov = null; S.lit = true; S.stack = [{ id: 'pair', p: {} }]; rerender();
  const g = GEN, t = setInterval(() => {
    if (b.st !== 'unbinding' || g !== GEN) return clearInterval(t);
    b.vi++; rerender();
    if (b.vi >= 4) { clearInterval(t); later(() => { Object.assign(b, { st: 'unbound', bond: false, ancs: false, cloud: 'none' }); S.ride = null; S.push = null; rerender(); buzz('done', '已解绑'); if (then) then(); }, 500); }
  }, 650);
}

/* ---------- 3.0 里 MVP 不做的：入口藏起来 ---------- */
ACT.modeTap = () => toast('MVP 没有探索模式');
ACT.facePick = () => toast('MVP 没有换表盘');
SCR.home && (() => { const f = SCR.home; SCR.home = () => bound() ? f() : SCR.pair(); })();
{ const f = OV.tg; OV.tg = o => o.page ? f(o) : f(o).replace(/<div class="cc-x tap" data-a="modeTap">[\s\S]*?<\/div>/, `<div class="cc-x tap" data-a="badgeShow">${ic('card')}<b>亮出名片</b></div>`); }
{ const f = SCR.rec; SCR.rec = p => f(p).replace('纪要、闪记、通话摘要，按时间倒序', '会议纪要和对话，按时间倒序'); }
{ const f = SCR.minutes; SCR.minutes = p => f(p).replace(/<div class="m sm tap" data-a="toLark"[\s\S]*?<\/div>(?=<div class="acts">)/, ''); }

/* ---------- 消息：只留小光的建议和已处理（MVP 没有群聊、邮件总结） ----------
   四段：要你决定的（现在能办）· 到点再提醒（还没到点 / 开会中先不推）· 错过的（窗口已过、没处理）· 已处理 */
const PUSH_END = { ding: 14 * 60 + 40, ride: 19 * 60 };          // 过了这个点，这件就不再推，挪到「错过的」
const pushGone = k => PUSH_END[k] != null && simMin() >= PUSH_END[k];
const PR_TXT = { P0: '现在', P1: '今天', P2: '参考' };
const waitTxt = k => S.meet ? (k === 'ding' ? '你在开会 · 不再提醒入会' : '开会中 · 散会后再提醒你')
  : k === 'ride' ? '18:10 提醒你 · 按路上时间算好出发点' : k === 'ding' ? '14:25 提醒你 · 会前 5 分钟' : '条件满足再提醒你';
const missTxt = k => k === 'ding' ? '14:30 的会已经开始，没来得及处理' : k === 'ride' ? '该出发的时间过了，没叫车' : '过了时间';
const pushName = k => k === 'ride' ? '晚饭前叫车' : k === 'ding' ? '产品评审入会' : PUSHES[k].tt;
SCR.board = () => {
  const dueOf = k => k === 'ride' ? tmin(S.rideAt) : (PUSHES[k].due || 9999);
  const live = PUSH_ORDER.filter(k => !S.pushLog[k] && trigOk(k)).sort((a, b) => dueOf(a) - dueOf(b));
  const wait = PUSH_ORDER.filter(k => !S.pushLog[k] && !trigOk(k) && !pushGone(k));   // 不叫 later：会遮住全局的 later() 计时
  const missed = PUSH_ORDER.filter(k => !S.pushLog[k] && !trigOk(k) && pushGone(k));
  const doneN = PUSH_ORDER.filter(k => S.pushLog[k]).length;
  const RANK = ['P0', 'P1', 'P2'];
  let h = '<i class="sugcur"></i><div class="sect">小光的建议</div>';
  if (live.length && S.link) {
    h += '<div class="sech">离现在越近越先处理 · 右边的按钮直接办</div>';
    h += live.map((k, i) => { const q = PUSHES[k], pr = q.p || RANK[Math.min(i, 2)], lv = pr.toLowerCase();
      return `<div class="mrow sug ${lv} tap" data-a="sug" data-v="${k}" style="animation-delay:${(i * .05).toFixed(2)}s"><span class="mic">${ic(q.ic)}</span><div><b><i class="pr ${lv}">${PR_TXT[pr] || pr}</i>${k === 'ride' ? rideTitle() : q.tt}</b><em><span class="bst cta ${lv} tap" data-a="sugGo" data-v="${k}">${q.cta}</span>${q.src}</em></div></div>`; }).join('');
  } else h += `<div class="mnone">${S.link ? '现在没有要你决定的事' : '手机没连上，先不推建议'}</div>`;
  if (wait.length) h += `<div class="sect">到点再提醒</div>` + wait.map(k => `<div class="mrow"><span class="mic">${ic(PUSHES[k].ic)}</span><div><b>${pushName(k)}</b><em>${waitTxt(k)}</em></div></div>`).join('');
  if (missed.length) h += `<div class="sect">错过的</div>` + missed.map(k => `<div class="mrow"><span class="mic">${ic(PUSHES[k].ic)}</span><div><b>${pushName(k)}</b><em>${missTxt(k)}</em></div></div>`).join('');
  h += '<div class="sect">更多</div>' + entRow('check', '已处理', doneN ? `处理过 ${doneN} 条 · 可回看` : '还没有处理过的', 'boardDone');
  return hubHead('消息', !S.link ? '手机没连上' : '') + `<div class="list hb-l${S.link ? ' nosub' : ''}">${h}<div class="hb-pad"></div></div>` + tabbar('board');
};
ACT.sugGo = v => {
  const q = PUSHES[v]; if (!q || S.pushLog[v]) return toast(`这条：${S.pushLog[v] || '没有了'}`);
  S.push = Object.assign({ id: v }, q);
  if (v === 'ding') return dingJoin(false);
  if (v === 'price') return priceOpen();
  if (v === 'ride') return den('ride') ? ACT.rideGo() : ACT.rideOpen();   // 先出估价卡，确认后才下单（和推送卡一样）
};
{ const f = ACT.doneOpen; ACT.doneOpen = v => { if (v === 'price' && S.price) { S.ov = null; return setOv({ id: 'price', pick: S.price.pick }); } if (v === 'ding') return toast(`这条：${S.pushLog.ding}`); f(v); }; }

/* ---------- 我的：日程上直接入会、比价 ---------- */
{ const f = todoAction; todoAction = t => {
  if (!t || t.done) return f(t);
  if (t.mcp === 'price') return S.price ? { a: 'doneOpen', v: 'price', label: '已在飞猪打开', icon: 'plane' } : { a: 'priceOpen', label: '看 3 个方案', icon: 'plane' };
  if (t.mcp === 'ding' && !S.meet && simMin() < 14 * 60 + 40 && !S.pushLog.ding) return { a: 'sugGo', v: 'ding', label: '入会', icon: 'video' };
  const r = f(t);
  if (r && r.label === '开录' && t.t && !S.meet && !t.d) {   // 已经开完的会不再给「开录」
    const dur = +((t.meta || '').match(/(\d+) 分钟/) || [0, 60])[1];
    if (tmin(t.t) + dur <= simMin()) return null;
  }
  return r;
}; }
{ const f = myIcon; myIcon = t => t.mcp === 'price' ? ['plane', 'tt-ev'] : t.mcp === 'ding' ? ['video', 'tt-ev'] : f(t); }
{ const f = OV.act; OV.act = o => {
  const t = findItem(o.itemId); if (!t || t.mcp !== 'price') return f(o).replace(/约车/g, '叫车');
  return `<div class="dim" data-a="closeOv" style="background:rgba(0,0,0,.62)"></div><div class="sheet"><div class="k">${t.t ? t.t + ' · ' : ''}${t.src || 'AI 在跟进'}</div><div class="h sm" style="font-size:27px;margin-top:6px">${t.tx}</div><div class="m sm" style="margin-top:6px">${myStatus(t)}</div>
    <div class="shg"><span class="btn a" data-a="priceOpen">${ic('plane')}看 3 个方案</span><span class="btn g" data-a="actHand">${ic('iphone')}发到手机</span></div><div class="psh-h" style="margin-top:14px">想改？按住 AI 键说一句<i></i></div></div>`;
}; }

/* ---------- 11-27 用户：生活模式不加。控制中心再往下拉也撕不出另一个模式 ---------- */
curSync = () => { const L = $('#curL'); if (L && L.innerHTML) L.innerHTML = ''; CUR.on = false; tearClear(); };
curGo = () => { buzz('edge', '没有生活模式'); toast('MVP 只有工作模式：没有生活 / 探索模式'); };
toggleLife = () => curGo();
pullDown = () => {
  if (inCall() || obActive() || !bound()) return;
  if (S.ov && S.ov.id === 'tg') { if (S.ov.page) { S.ov.page = null; renderOv(); } return; }
  if (S.ov) closeOv(true);
  buzz('soft', '下拉 · 控制中心'); setOv({ id: 'tg', page: null });
  chan('scr', '顶边下拉：控制中心——手机连接、勿扰、亮度、音量；下面「亮出工牌」和设置齿轮（MVP 没有生活 / 探索模式）', 2600);
};

/* ---------- 11-27 用户：着重体现 MCP 要实现的几项 ----------
   ① 右栏「MCP 调用」：每一步背后调了哪个 MCP、哪个工具、拿到什么（工具名按 mvp/开放MCP链路调研_20261127.md）
   ② 首屏没事时，小光说清「到点我来办什么」
   ③ 应用与设置：钉钉会议、打车、比价直接能进 */
const MCPLOG = [];
const MCP_SRV = { ding: '钉钉日历', didi: '滴滴 Pro', amap: '高德', fly: '飞猪 FlyAI', tuniu: '途牛', tc: '同程程心', app: 'PISEN App' };
function mcp(srv, tool, res, warn) {
  MCPLOG.unshift({ t: clockTxt(), srv, tool, res, warn: !!warn }); if (MCPLOG.length > 14) MCPLOG.length = 14;
  mcpRender();
}
function mcpRender() {
  const el = $('#mcpLog'); if (!el) return;
  el.innerHTML = MCPLOG.length ? MCPLOG.map((m, i) => `<div class="ml ${m.warn ? 'w' : ''} ${i === 0 ? 'new' : ''}"><span class="mt">${m.t}</span><span class="ms s-${m.srv}">${MCP_SRV[m.srv] || m.srv}</span><code>${m.tool}</code><em>${m.res}</em></div>`).join('')
    : '<div class="ml0">还没有调用。点左边的场景或「自动演示」，这里按顺序列出背后调了哪些 MCP 工具。</div>';
}
const mcpClear = () => { MCPLOG.length = 0; mcpRender(); };
/* 推送到点进队列时：钉钉先拿入会链接，打车先让高德算路 */
{ const seen = {};
  setInterval(() => {
    if (typeof document === 'undefined' || S.power !== 'on' || !bound() || !S.push) return;
    const k = S.push.id; if (seen[k] === GEN) return; seen[k] = GEN;
    if (k === 'ding') mcp('ding', 'get_calendar_detail', '14:30 产品评审 · 拿到入会链接和会议号');
    if (k === 'ride') { mcp('amap', 'maps_direction_driving', '公司南门 → 鹿港小镇 · 9.6 公里 · 25 分钟'); mcp('app', '出发时间', '19:00 − 路上 25 分钟 − 余量 15 分钟 = 18:20 出发，提前 10 分钟推'); }
    if (k === 'price') { mcp('ding', 'list_calendar_events', '周五 10:00 上海 · 拜访星河智能王敏 · 还没订票'); S.priceAt = S.priceAt || clockTxt(); }
  }, 500); }
{ const f = dingJoin; dingJoin = accOnly => { mcp('ding', 'respond(accepted)', '回执「已接受」已写回日程'); if (!accOnly) later(() => mcp('app', '打开入会链接', '唤起手机钉钉（开放平台没有替用户入会的接口）'), 1100); if (!accOnly && S.org) later(() => mcp('ding', 'meeting_member_status_change', 'user_join · 企业应用订阅到「已入会」'), 2400); f(accOnly); }; }
{ const f = ACT.rideOpen; ACT.rideOpen = () => { if (!S.ride) mcp('didi', 'taxi_estimate', `${S.lux ? '专车 ¥62' : '快车 ¥38'} · 拿到 traceId（几分钟内有效）`); f(); }; }
{ const f = ACT.pushYes; ACT.pushYes = () => { if (S.push && S.push.run === 'ride' && !S.ride) mcp('didi', 'taxi_estimate', `${S.lux ? '专车 ¥62' : '快车 ¥38'} · 拿到 traceId（几分钟内有效）`); f(); }; }
{ const f = ACT.rideGo; ACT.rideGo = () => {
  if (den('ride')) mcp('app', '发到手机滴滴', 'Pro 版没开通：只填好目的地，下单在滴滴 App', true);
  else if (S.rideX.expire && !S.rideX.re) mcp('didi', 'taxi_create_order', '-32021 估价已过期 · 不下单', true);
  f(); }; }
{ const f = ACT.rideReest; ACT.rideReest = () => { mcp('didi', 'taxi_estimate', '重新估价 · 快车 ¥41（比刚才贵 ¥3）'); f(); }; }
{ const f = rideSubmit; rideSubmit = () => {
  mcp('didi', 'taxi_create_order', '已提交 · 没有幂等键，超时不重试');
  if (S.rideX.timeout) later(() => mcp('didi', 'taxi_create_order', '超时没回音 · 结果未知，交给滴滴 App 看', true), 1800);
  else { later(() => mcp('didi', 'taxi_query_order', '状态 0 · 匹配中（每 30 秒查一次）'), 1100); later(() => mcp('didi', 'taxi_query_order', '状态 1 · 已接单 · 粤B·D2741'), 3000); }
  f(); }; }
{ const f = rideArrive; rideArrive = () => { mcp('didi', 'taxi_query_order', '状态 2 · 司机已到达'); f(); }; }
{ const f = rideFinish; rideFinish = () => { mcp('didi', 'taxi_query_order', '状态 4 → 5 · 行程结束 · ¥38 待支付（MCP 里没有付款）'); f(); }; }
{ const f = ACT.rideCancelGo; ACT.rideCancelGo = () => { if (S.ride && S.ride.st !== 'phone') mcp('didi', 'taxi_cancel_order', ['called', 'arrived'].includes(S.ride.st) ? '司机接单后取消 · 你确认过可能有取消费' : '上车前取消 · 已取消'); f(); }; }
{ const f = priceOpen; priceOpen = () => { if (!S.price) { mcp('fly', 'search-flight', '周五 深圳 → 上海 · MU5331 07:50 ¥620'); mcp('tuniu', 'searchLowestPriceFlight', 'CZ3595 07:20 ¥580'); mcp('tc', '程心 · 航班查询', 'HO1172 08:05 ¥690（10:15 到，赶不上）'); } f(); }; }
{ const f = pricePick; pricePick = v => { const x = FLIGHTS.find(y => y.id === v); if (x) mcp(x.id === 'B' ? 'tuniu' : x.id === 'C' ? 'tc' : 'fly', x.id === 'B' ? '下单到「待支付」（要乘机人，MVP 不做）' : 'jumpUrl', `交接到${x.pf}详情页 · 背夹不下单`); f(v); }; }
{ const f = bindFinish; bindFinish = () => { f(); mcp('ding', 'list_calendar_events', '今天 3 个日程：14:30 产品评审 · 19:00 晚饭 · 周五上海'); }; }

/* 首屏没事时：说清楚到点会办什么（来自钉钉日历和高德） */
function upcoming() {
  const m = simMin(), L = [];
  if (!S.pushLog.ding && m < 14 * 60 + 25) L.push('14:25 叫你入会');
  if (!S.pushLog.ride && !S.ride && m < 18 * 60 + 10) L.push('18:10 提醒叫车');
  return L;
}
/* 主页这段对话的几处修正：
   ①「不办」不算办完：「今天替你办了 N 件」只数真办了的
   ② 开会时没有攒着的事，不写「攒着 0 件」
   ③ 叫车有出发时间，开会中也不攒着：主页留一行，点它就是那张推送卡
   ④ 没有公仔以后，右边带「我」头像的「分身建议」读起来像你自己在说话：去掉头像和那行字，建议卡挂在助理那句下面 */
const realDone = () => Object.keys(S.pushLog).filter(k => !S.skip[k]).length;
{ const f = homeChat; homeChat = (st, row) => {
  let h = f(st, row); const u = upcoming(), n = realDone();
  const vis = S.push && S.link && !S.fresh && !isSilent() ? S.push.id : null;   // 主页上看得见的那张卡一换，左键就等 1 秒
  if (vis && vis !== S.shownPush) S.pushAt = now();
  S.shownPush = vis;
  h = h.replace(/今天替你办了 \d+ 件 · /, n ? `今天替你办了 ${n} 件 · ` : '');
  if (!n) h = h.replace('都办完了，有事我再叫你', '现在没事，有事我再叫你').replace('<span>都办完了</span>', '<span>现在没事</span>');
  if (u.length) h = h.replace('现在没事，有事我再叫你', `现在没事。到点我来：${u.join('，')}`).replace('都办完了，有事我再叫你', `办好了。到点我来：${u.join('，')}`);
  h = h.replace(/(开会中|勿扰中)，攒着 0 件，结束再说/, '$1，先不打扰你').replace('<span>攒着 0 件</span>', '<span>先不打扰</span>');
  if (S.push && S.push.id === 'ride' && isSilent() && pushOk('ride'))
    h = h.replace(/data-a="chatOpen"><div class="hc-t">(开会中|勿扰中)，攒着 \d+ 件，结束再说/, `data-a="sug" data-v="ride"><div class="hc-t">${S.rideAt} 该出发去晚饭了。点这里叫车`).replace(/<span>攒着 \d+ 件<\/span>/, '<span>该出发了</span>');
  h = h.replace(/<div class="hc-m me"><div class="hc-av me">我<\/div><div class="hc-b"><div class="hc-k">分身建议<\/div>/g, '<div class="hc-m me sug"><div class="hc-b">');
  return h.replace(/帮你叫(快车|专车)约 ¥(\d+)，/, '叫一辆$1，约 ¥$2，');
}; }
/* 开会中到了叫车的点：振一下（有出发时间的事不攒着） */
setInterval(() => {
  if (typeof document === 'undefined' || S.power !== 'on' || !bound() || !S.link || !isSilent()) return;
  if (!(S.push && S.push.id === 'ride' && pushOk('ride')) || S.rideNudge === GEN) return;
  S.rideNudge = GEN; buzz('soft', '该出发了'); chan('scr', `开会中也提醒：叫车有出发时间，不攒着——振一下，主页留一行「${S.rideAt} 该出发」`, 2800);
  if (cur().id === 'home' && !S.ov) render('');
}, 1000);
/* 关掉卡片回到主页：主页马上按现在的状态重画。原来要等下一次重画，主页上还是关掉前那张（比如已经叫了的车），左键却会办下一件 */
{ const f = closeOv; closeOv = quiet => { const was = S.ov; f(quiet); if (was && !S.ov && S.power === 'on' && S.lit && cur().id === 'home') render(''); }; }
/* 推送换人时记下时间（左键 1 秒内不按新卡）；「不办」的记录跟着当天的推送一起清 */
{ const f = pushDone; pushDone = st => { const a = S.push && S.push.id; f(st); if (S.push && S.push.id !== a) S.pushAt = now(); }; }
{ const f = pushNext; pushNext = () => { const a = S.push && S.push.id; f(); if (S.push && S.push.id !== a) S.pushAt = now(); }; }
{ const f = pushSeed; pushSeed = first => { S.skip = {}; f(first); }; }
/* AI「下一场会」：剩几分钟按现在的时间算，不写死 */
{ const f = aiPrep; aiPrep = k => { f(k); if (k !== 'ask') return;
  const m = 14 * 60 + 30 - simMin(), A = AI_SAMPLES.ask;
  if (m > 5) Object.assign(A, { head: '14:30 · 产品评审', body: `钉钉会议，李娜发起，还有 ${m} 分钟。14:25 我叫你加入。` });
  else if (m > 0) Object.assign(A, { head: '14:30 · 产品评审', body: `钉钉会议，还有 ${m} 分钟，现在就能加入。` });
  else if (m > -60) Object.assign(A, { head: '14:30 · 产品评审', body: `已经开始 ${-m} 分钟了。` });
  else Object.assign(A, { head: '19:00 · 和 Alex 吃饭', body: '鹿港小镇，18:10 提醒你叫车。' });
}; }

/* 应用与设置：MCP 的几项直接能进 */
APPS.length = 0;
APPS.push(
  { g: 'MCP 能办的事', items: [['video', '钉钉会议', '钉钉日历 · 会前 5 分钟叫你', 'dingD'], ['car', '打车', '滴滴 · 高德算路程', 'rideD'], ['plane', '比价', '飞猪 · 途牛 · 同程', 'priceD']] },
  { g: '背夹自己的', items: [['mic', '会议纪要', '按住左键就能录', 'meetHome'], ['card', '名片', '见面时亮出来 · 主页按右键', 'badge'], ['sparkle', 'AI 助理', '按住侧边 AI 键说', 'aiTip']] },
  { g: '更多', items: [['gear', '设置', '设备与账号 · 勿扰 · 关机', 'settings']] },
);
{ const f = ACT.app; ACT.app = v => {
  if (v === 'dingD') { closeOv(true); if (S.pushLog.ding) return toast(`这场会：${S.pushLog.ding}`); S.push = Object.assign({ id: 'ding' }, PUSHES.ding); return setOv({ id: 'push' }); }
  if (v === 'rideD') { closeOv(true); if (!S.ride) mcp('amap', 'maps_direction_driving', '公司南门 → 鹿港小镇 · 9.6 公里 · 25 分钟'); return ACT.rideOpen(); }
  return f(v);
}; }

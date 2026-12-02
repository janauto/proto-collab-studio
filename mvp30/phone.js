/* ============ iPhone：PISEN App + iOS 系统弹窗（MVP 双端，11-27） ============
   3.0 原型只有背夹；MVP 的配对、授权、解绑、交给手机都要在手机上走，所以背夹右边放一台 iPhone。
   页面：今天（背夹推过的事在手机上的样子）· 设备（三层绑定状态、添加 / 解绑 / 换手机）；
   系统层：蓝牙配对请求、允许接收通知、解绑确认；外部 App：钉钉、滴滴、飞猪、iOS 设置 › 蓝牙。 */
const P_IC = {
  today: '<path d="M4 6h16M4 12h16M4 18h10"/>', dev: '<rect x="7" y="3" width="10" height="18" rx="3"/><path d="M10.5 17.5h3"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', chev: '<path d="M9 6l6 6-6 6"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  bt: '<path d="M7 7l10 10-5 4V3l5 4L7 17"/>',
};
const pic = (n, c = '') => `<svg class="${c}" viewBox="0 0 24 24">${P_IC[n]}</svg>`;
const ipEl = () => $('#ip');
const phT = () => clockTxt();

/* 三层绑定状态（手机上的「设备」页） */
const P_L3 = () => [
  ['账号绑定', S.bind.cloud === 'pending' ? '待解绑 · 等背夹确认' : bound() ? `${ACCT} · 云端登记` : '—', bound() && S.bind.cloud === 'bound' ? 'ok' : S.bind.cloud === 'pending' ? 'amb' : ''],
  ['蓝牙配对', bound() ? `${S.bind.phone} · 加密` : '—', bound() ? 'ok' : ''],
  ['通知共享', !bound() ? '—' : S.bind.ancs ? '已允许' : '没开 · 可以在 iOS 设置里打开', bound() && S.bind.ancs ? 'ok' : bound() ? 'amb' : ''],
];
const pSteps = (L, i, bad) => `<div class="li">${L.map((t, j) => `<div><span class="ps ${j < i ? 'ok' : j === i ? (bad ? 'bad' : 'cur') : ''}">${j < i ? pic('check') : ''}</span><span>${t[0]}<small>${t[1] || ''}</small></span></div>`).join('')}</div>`;

function pDev() {
  const ph = S.ph, b = S.bind;
  const nav = t => `<div class="nav" data-p="devHome">${pic('back')}${t}</div>`;
  if (ph.who === 'tool') return `<div class="nav">${pic('back')}蓝牙调试工具</div><h1 style="font-size:26px">附近的设备</h1>
    <div class="li"><div><span>PISEN 背夹<small>信号强 · 可连接</small></span><button class="btn s" data-p="toolPair">配对</button></div></div>
    ${ph.msg ? `<div class="warn">${ph.msg}</div>` : '<div class="note">这是别人的手机，用通用的蓝牙工具绕开 PISEN App 直接去配对。</div>'}`;
  if (ph.pg === 'scan') return `${nav('设备')}<h1>添加设备</h1><div class="sub off"><i></i>只找附近的 PISEN 背夹</div>
    ${ph.found ? `<div class="li"><div data-p="pick"><span class="av">${pic('bt')}</span><span>PISEN 背夹<small>设备 ID 尾号 ${DEV_SHORT} · 信号强</small></span>${pic('chev', 'cv')}</div></div><div class="note">背夹屏幕和包装盒上印着同一个设备 ID，对一下尾号，或点下面扫码。</div><button class="btn s w" data-p="pick">扫背夹上的码</button>`
      : '<div class="gen"><i></i>正在找附近的背夹…</div>'}`;
  if (ph.pg === 'check') return `${nav('设备')}<h1>核对这台设备</h1>${pSteps([['是正品 PISEN 背夹', DEV_ID], [b.cloud === 'reclaim' ? '认出是你恢复过出厂的那台' : '没有绑在别的账号上', ''], ['准备配对', '这次添加 5 分钟内有效']], ph.steps)}`;
  if (ph.pg === 'taken') return `${nav('设备')}<h1>没法添加</h1><div class="warn"><b>这台背夹绑在别的账号上。</b><br>要先由原账号在 App 里解绑，你才能添加。</div>
    <div class="note">二手转让、原账号找不回：提交购买凭证和设备序列号，客服核对后人工释放（1–2 个工作日）。</div><button class="btn p w" data-p="devHome">知道了</button><button class="btn s w" style="margin-top:10px" data-p="release">申请人工释放</button>`;
  if (ph.pg === 'reclaimNew') return `${nav('设备')}<h1>还不能添加</h1><div class="warn"><b>这台背夹刚恢复出厂</b>，还登记在原来的账号下。<br>原账号在 App 里释放，或客服核对购买凭证后，才能绑到你的账号。</div><button class="btn p w" data-p="devHome">知道了</button>`;
  if (ph.pg === 'pairWait') return `${nav('设备')}<h1>蓝牙配对</h1><div class="gen"><i></i>${b.devOk ? '正在建立加密连接…' : `在背夹上按 ✓ 确认配对码 ${PASS}`}</div>`;
  if (ph.pg === 'binding') return `${nav('设备')}<h1>正在绑定</h1>${pSteps([['安全连接', '手机和背夹之间加密'], ['背夹核对你的账号', ''], ['绑到你的账号', ACCT]], ph.steps)}`;
  if (ph.pg === 'auth') return `<h1>绑好了</h1><div class="sub"><i></i>${b.phone} · ${ACCT}${b.ancs ? '' : ' · 通知没允许'}</div>
    <div class="sec">这些用到时再问你</div><div class="li">${[['钉钉日历', '会前提醒、入会'], ['位置', '算什么时候该出发'], ['滴滴出行', '你确认后才下单'], ['飞猪 / 途牛 / 同程', '只查询，下单在平台']].map(r => `<div><span>${r[0]}<small>${r[1]}</small></span><span style="font-size:13px;color:#8E8E93;white-space:nowrap">用到时问</span></div>`).join('')}</div>
    <button class="btn p w" data-p="authDone">好了</button>`;
  if (ph.pg === 'swapOk') return `<h1>换好了</h1><div class="sub"><i></i>${b.phone} · ${ACCT}${b.ancs ? '' : ' · 通知没允许'}</div><div class="note">背夹已经删掉旧手机 ${b.oldPhone || 'iPhone 13'} 的配对，只认这台。之前的授权都还在。</div><button class="btn p w" data-p="authDone">好了</button>`;
  if (ph.pg === 'unbinding') return `${nav('设备')}<h1>正在解绑</h1>${pSteps([['核对是你的账号', ACCT], ['通知背夹解绑', ''], ['背夹清除', '配对 · 账号 · 设置 · 本机录音'], ['解绑完成', '']], ph.steps)}`;
  if (ph.pg === 'forget') return `<h1>还差一步</h1><div class="warn"><b>要你自己在 iPhone 里忽略这台设备。</b>iOS 不让 App 替你做；不清掉，下次配对可能连不上。</div>
    <div class="li"><div><span>打开 设置 › 蓝牙</span></div><div><span>找到「PISEN 背夹」，点右边的 ⓘ</span></div><div><span>点「忽略此设备」</span></div></div>
    <button class="btn p w" data-p="goBtSet">去设置</button><button class="btn s w" style="margin-top:10px" data-p="forgot">我已经忽略了</button>`;
  if (ph.pg === 'pending') return `${nav('设备')}<h1>已标记解绑</h1><div class="warn"><b>背夹不在身边。</b>云端先标成「待解绑」；背夹下次连上手机时，自己清掉配对和账号。在它确认之前，别的账号也绑不了。</div>
    <div class="li">${P_L3().map(r => `<div><span class="ps ${r[2]}">${r[2] === 'ok' ? pic('check') : ''}</span><span>${r[0]}<small>${r[1]}</small></span></div>`).join('')}</div><button class="btn s w" data-p="nearAgain">背夹回到身边了</button>`;
  if (ph.pg === 'swap') return `<h1>设备</h1><div class="sub off"><i></i>${ph.phone} · 新手机</div><div class="cd"><div class="cl"><span class="ty">已登录 ${ACCT}</span></div><div class="ct">这个账号绑着一台背夹</div><div class="cr">PISEN 背夹 · ${DEV_ID}<br>现在配对的是 ${b.phone}</div>
    <div class="cw">换到这台手机：背夹删掉旧手机的配对，再和这台配对。背夹要在身边。</div><div class="ca"><button class="btn p" data-p="swapGo">换到这台手机</button></div></div>`;
  if (ph.pg === 'swapping') return `${nav('设备')}<h1>换手机</h1>${pSteps([['核对是你的账号', ACCT], ['通知背夹换手机', ''], ['背夹删除旧手机的配对', b.oldPhone || 'iPhone 13']], ph.steps)}`;
  if (!bound() && b.cloud === 'reclaim' && ph.who === 'me' && !ph.newOwner) return `<h1>设备</h1><div class="sub off"><i></i>PISEN 背夹 · 恢复了出厂</div><div class="cd"><div class="cl"><span class="ty">还登记在你名下</span></div><div class="ct">是你本人恢复的出厂吗？</div><div class="cr">${DEV_ID}</div>
    <div class="cw">是你：可以直接重新绑定到这台手机；要转给别人，就点「释放」。不是你：保持锁定，别人添加时会被拦下，可以联系客服。</div><div class="ca"><button class="btn p" data-p="rebindMine">是我，重新绑定</button><button class="btn s" data-p="releaseMine">释放给别人</button></div><div class="ca"><button class="btn s" data-p="keepLock">不是我操作的</button></div></div>${ph.msg ? `<div class="warn">${ph.msg}</div>` : ''}`;
  if (!bound()) return `<h1>设备</h1><div class="sub off"><i></i>还没有背夹</div>${ph.msg ? `<div class="warn">${ph.msg}</div>` : ''}<div class="emp">背夹开机后会进入配对模式。添加时会先核对这台背夹有没有主人：一台背夹只能绑一个账号。</div><button class="btn p w" style="margin-top:12px" data-p="add">添加设备</button>`;
  return `<h1>设备</h1><div class="sub ${S.link && S.power === 'on' ? '' : 'off'}"><i></i>PISEN 背夹 · ${S.power !== 'on' ? '关机了' : S.link ? '已连接' : '没连上'}</div>
    ${b.cloud === 'reclaimAsk' ? '' : ''}
    <div class="li">${P_L3().map(r => `<div><span class="ps ${r[2]}">${r[2] === 'ok' ? pic('check') : ''}</span><span>${r[0]}<small>${r[1]}</small></span></div>`).join('')}<div><span>设备 ID<small>${DEV_ID} · 固件 1.0.3</small></span></div></div>
    <div class="note">账号和蓝牙配对绑好就能用；通知共享由你在 iOS 里允许，可以不开。解绑时一起清掉。</div>
    <button class="btn s w" data-p="unbindAsk" style="color:#C2381E">解绑设备</button>`;
}

/* 「今天」：背夹推过的事，手机上同一件 */
function pToday() {
  const cards = [];
  const c = (ty, t, r, w, act = '') => `<div class="cd"><div class="cl"><span class="ty">${ty}</span></div><div class="ct">${t}</div>${r ? `<div class="cr">${r}</div>` : ''}${w ? `<div class="cw">${w}</div>` : ''}${act}</div>`;
  if (S.ride) { const st = S.ride.st, T = { match: '正在叫车', called: '司机已接单 · 3 分钟到', arrived: '司机到了 · 公司南门', trip: '行程中 · 18:45 到', pay: '到了 · ¥38 待付款', unknown: '叫车结果没确认', phone: '等你在滴滴里点「呼叫」' }[st] || '';
    cards.push(c('打车 · 滴滴', T, '去鹿港小镇 · 粤B·D2741', st === 'pay' ? '付款在滴滴 App 里，背夹不碰钱。' : st === 'unknown' ? '滴滴一直没回音，没有再叫一次，免得叫出两辆车；去滴滴看看有没有这一单。' : st === 'phone' ? '在滴滴里点「呼叫」才会叫车。' : '有司机接单、到了，背夹都会告诉你。', st === 'pay' || st === 'unknown' || st === 'phone' ? `<div class="ca"><button class="btn p" data-p="ext" data-v="didi:${st === 'pay' ? 'pay' : st === 'unknown' ? 'check' : 'call'}">打开滴滴</button></div>` : '')); }
  if (S.badge.got.length) cards.push(c('名片', `${S.badge.got[0].name} · ${S.badge.got[0].org}`, S.badge.got[0].title, '晚饭时碰一碰换的；认出是周五在上海要见的人，挂到「周五去上海」。'));
  if (S.price) { const f = FLIGHTS.find(x => x.id === S.price.pick); cards.push(c('比价 · 已在平台打开', `${f.t} · ¥${f.p}`, `${f.d} · ${f.pf}`, '还没下单：在平台页面订好后，行程回到周五那条日程。', `<div class="ca"><button class="btn s" data-p="ext" data-v="fly">回到${f.pf}</button></div>`)); }
  else if (!S.pushLog.price && bound()) cards.push(c('比价 · 要你定', '周五去上海 · 3 个方案', '东航 07:50 ¥620（飞猪）· 南航 ¥580（途牛）· 吉祥 ¥690（同程）', `${S.priceAt ? S.priceAt + ' 查的，' : ''}价格以平台详情页为准。`));
  if (S.lastMeet) cards.push(c('纪要 · 产品评审', '三句话 · 3 条待办', MINUTES.map(x => `· ${x}`).join('<br>'), '待办写进提醒事项前，在这里逐条确认。'));
  if (S.ding) cards.push(c('钉钉会议', S.org ? '已入会 · 产品评审' : '已在钉钉打开 · 产品评审', '14:30 · 李娜发起 · 6 人', S.org ? '钉钉告诉我们你已经进会了。' : '已回复「参加」。进没进会，以钉钉里为准。'));
  return `<h1>今天</h1><div class="sub ${bound() && S.link && S.power === 'on' ? '' : 'off'}"><i></i>${bound() ? (S.power !== 'on' ? '背夹关机了' : S.link ? `背夹已连接 · ${phT()}` : '背夹没连上') : '还没有绑定背夹'}</div>${cards.length ? cards.join('') : `<div class="emp">${bound() ? '背夹上推过、办过的事，会在这里留一份。' : '先在「设备」里添加背夹。'}</div>`}`;
}

/* 外部 App：钉钉 / 滴滴 / 飞猪 / iOS 设置 › 蓝牙 */
function pExt(x) {
  const bk = `<div class="bk" data-p="extClose">${pic('back')}PISEN</div>`;
  if (x.k === 'ding') return `<div class="ext d">${bk}<div class="ea">钉钉 · 会议</div><div class="et">产品评审</div><div class="ex">14:30 · 李娜发起 · 6 人</div><div class="jn"><div>${S.ding && S.ding.st === 'done' ? '会议中' : '<span class="spin2"></span>正在加入'}</div><div>麦克风 · 关</div></div><div class="es">由 PISEN 用日程里的入会链接打开。入会这一步在钉钉里完成。</div></div>`;
  if (x.k === 'didi') return `<div class="ext c">${bk}<div class="ea">滴滴出行</div>${x.v === 'pay' ? '<div class="et">待支付 ¥38</div><div class="ex">鹿港小镇 · 快车 · 24 分钟</div><div class="jn"><div data-p="paid">去支付</div></div><div class="es">付款只在滴滴里做。</div>'
    : x.v === 'check' ? '<div class="et">进行中的订单</div><div class="ex">18:20 · 公司南门 → 鹿港小镇<br>状态：匹配中</div><div class="es">刚才下单超时，其实单已经下上了，所以背夹没有重试。</div>'
    : '<div class="et">去鹿港小镇</div><div class="ex">起点：公司南门 · 快车约 ¥38</div><div class="jn"><div>呼叫快车</div></div><div class="es">PISEN 只帮你填好目的地。</div>'}</div>`;
  if (x.k === 'fly') return `<div class="ext r">${bk}<div class="ea">飞猪 · 机票详情</div><div class="et">东航 MU5331</div><div class="ex">周五 07:50 深圳宝安 → 09:55 上海虹桥<br>实时价 ¥620 · 经济舱</div><div class="jn"><div>去预订</div></div><div class="es">从 PISEN 打开。下单、付款在飞猪里完成。</div></div>`;
  if (x.k === 'btset') return `<div class="ext r ios">${bk}<div class="ea">设置</div><div class="et">蓝牙</div><div class="li" style="margin-top:16px">${S.ph.forgot ? '<div><span>我的设备<small>没有设备</small></span></div>' : `<div><span>PISEN 背夹<small>${bound() ? '已连接' : '未连接'}</small></span>${x.v === 'info' ? '' : `<span data-p="btInfo">${pic('info', 'cv')}</span>`}</div>`}</div>
    ${x.v === 'info' && !S.ph.forgot ? '<div class="li"><div data-p="btForget" style="color:#D6342C;justify-content:center">忽略此设备</div></div>' : ''}<div class="es">这是 iOS 自己的设置，App 碰不到。</div></div>`;
  return '';
}
/* iOS 系统弹窗 */
function pSys() {
  const s = S.ph.sys; if (!s) return '';
  if (s === 'pair') return `<div class="sysd"><div class="al"><b>蓝牙配对请求</b><p>「PISEN 背夹」想要与你的 iPhone 配对。请确认「PISEN 背夹」上显示的代码是 ${PASS.replace(' ', '')}。</p><div class="ab"><span data-p="pairCancel">取消</span><span data-p="pairOk"><b>配对</b></span></div></div></div>`;
  if (s === 'ancs') return `<div class="sysd"><div class="al"><b>允许「PISEN 背夹」接收你的 iPhone 通知？</b><p>「PISEN 背夹」将能显示你 iPhone 上收到的通知。之后可以在 设置 › 蓝牙 里改。</p><div class="ab"><span data-p="ancs" data-v="0">不允许</span><span data-p="ancs" data-v="1"><b>允许</b></span></div></div></div>`;
  if (s === 'unbind') return `<div class="sysd sh"><div class="as"><div class="at"><b>解绑这台背夹？</b><p>会一起清掉：账号绑定、背夹上的蓝牙配对和通知共享，还有背夹上的录音（App 里的纪要还在）。背夹回到配对模式。</p></div><div class="ao" data-p="unbindGo" style="color:#D6342C">解绑</div></div><div class="as"><div class="ao" data-p="sysClose"><b>取消</b></div></div></div>`;
  return '';
}
function phSync() {
  const el = ipEl(); if (!el) return;
  const ph = S.ph, x = ph.ext;
  const tb = `<div class="tb"><button class="${ph.tab === 'today' ? 'on' : ''}" data-p="tab" data-v="today">${pic('today')}今天</button><button class="${ph.tab === 'dev' ? 'on' : ''}" data-p="tab" data-v="dev">${pic('dev')}设备</button></div>`;
  const ban = ph.ban ? `<div class="ban"><span class="bi"></span><div><b>${ph.ban.t}</b><span>${ph.ban.x}</span></div></div>` : '';
  const body = ph.who === 'tool' ? pDev() : ph.tab === 'dev' ? pDev() : pToday();
  el.innerHTML = `<div class="stb"><span>${phT()}</span><span class="r">●●●● <u></u></span></div>${x ? pExt(x) : `<div class="bdy">${body}</div>${ph.who === 'tool' ? '' : tb}`}${ban}${pSys()}`;
  const cap = $('#phCap'); if (cap) cap.innerHTML = ph.who === 'tool' ? '<b>别人的 iPhone</b> · 蓝牙调试工具' : `<b>${ph.phone}</b> · PISEN App · 可点`;
}
function phExt(k, v) { S.ph.ext = { k, v }; phSync(); }

/* 手机上的点按 */
const PHA = {
  tab: v => { S.ph.tab = v; S.ph.ext = null; if (v === 'dev' && ['auth'].includes(S.ph.pg) && bound()) S.ph.pg = 'dev'; phSync(); },
  devHome: () => { S.ph.pg = 'dev'; S.ph.msg = ''; phSync(); },
  add: () => phAdd(),
  pick: () => phPick(),
  pairOk: () => { S.bind.phOk = true; S.ph.sys = null; if (S.bind.devOk) bindVerify(); else { S.ph.pg = 'pairWait'; phSync(); } },
  pairCancel: () => { S.ph.sys = null; S.bind.st = 'unbound'; S.bind.devOk = S.bind.phOk = false; S.ph.pg = 'dev'; S.ph.msg = '已取消配对。'; rerender(); },
  ancs: v => ancsAnswer(v === '1'),
  au: v => { S.ph.au = S.ph.au || {}; S.ph.au[v] = !S.ph.au[v]; phSync(); },
  authDone: () => { S.ph.pg = 'dev'; S.ph.tab = 'today'; if (S.bind.st === 'done') { bindFinish(); if (obActive()) replaceTop('ob', { i: 2 }, 'a-push'); else goHome('a-fade'); } rerender(); },
  unbindAsk: () => { S.ph.sys = 'unbind'; phSync(); },
  sysClose: () => { S.ph.sys = null; phSync(); },
  unbindGo: () => phUnbind(),
  goBtSet: () => phExt('btset'),
  btInfo: () => phExt('btset', 'info'),
  btForget: () => { S.ph.forgot = true; phSync(); later(() => { S.ph.ext = null; S.ph.pg = 'dev'; phSync(); }, 1200); },
  forgot: () => { S.ph.forgot = true; S.ph.pg = 'dev'; phSync(); },
  nearAgain: () => phNear(),
  swapGo: () => phSwap(),
  rebindMine: () => { S.ph.newOwner = true; S.ph.msg = ''; phAdd(); },   // 原账号自己重新绑：云端认出是同一个账号，直接放行
  releaseMine: () => { S.bind.cloud = 'none'; S.ph.msg = '已释放：这台背夹可以被别的账号添加了。'; rerender(); },
  keepLock: () => { S.ph.msg = '好，保持锁定：别人添加这台背夹时会被拦下。'; S.ph.newOwner = true; S.ph.pg = 'dev'; phSync(); },
  release: () => { S.ph.msg = '已提交人工释放申请：客服会核对购买凭证和设备序列号。'; S.ph.pg = 'dev'; phSync(); },
  extClose: () => { S.ph.ext = null; phSync(); },
  ext: v => { const [k, x] = v.split(':'); phExt(k, x); },
  paid: () => { if (S.ride) { S.ride = null; S.pushLog.ride = '已付款 ¥38'; } S.ph.ext = null; rerender(); },
  toolPair: () => { S.ph.msg = '配对被拒绝：这台背夹已绑定，只接受原来的手机。'; phSync(); strangerTry(); },
};
function bindPhone() {
  const el = ipEl(); if (!el) return;
  el.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; const f = PHA[b.dataset.p]; if (f) f(b.dataset.v, b); });
}

/* ---------- 配对与解绑：手机这一侧的流程（背夹那一侧在 next.js） ---------- */
function phAdd() {
  S.ph.tab = 'dev'; S.ph.pg = 'scan'; S.ph.found = false; S.ph.msg = ''; phSync();
  later(() => { if (S.ph.pg === 'scan') { S.ph.found = S.power === 'on' && !bound(); phSync(); if (!S.ph.found) { S.ph.msg = S.power !== 'on' ? '没找到：背夹好像没开机。两颗键一起按 2 秒开机。' : '没找到可以添加的背夹：已绑定的背夹不会进配对模式。'; S.ph.pg = 'dev'; phSync(); } } }, 1100);
}
function phPick() {
  const b = S.bind; S.ph.pg = 'check'; S.ph.steps = 0; if (b.st === 'unbound') b.st = 'found'; rerender();
  const step = (n, ms) => later(() => { if (S.ph.pg === 'check') { S.ph.steps = n; phSync(); } }, ms);
  step(1, 600);
  later(() => {
    if (S.ph.pg !== 'check') return;
    if (b.taken) { S.ph.pg = 'taken'; b.st = 'unbound'; return rerender(); }
    if (b.cloud === 'reclaim' && S.ph.acct && S.ph.acct !== ACCT) { S.ph.pg = 'reclaimNew'; b.st = 'unbound'; return rerender(); }   // 别的账号来加：等原账号释放
    if (b.cloud === 'reclaim') b.cloud = 'none';   // 原账号自己重新绑定：直接放行
    S.ph.steps = 3; phSync();
    later(() => { b.st = 'passkey'; b.devOk = b.phOk = false; S.ph.pg = 'pairWait'; S.ph.sys = 'pair'; rerender(); buzz('soft', '配对码'); }, 500);
  }, 1500);
}
function phUnbind() {
  S.ph.sys = null;
  if (S.bind.away) { S.ph.pg = 'pending'; S.bind.cloud = 'pending'; rerender(); return; }
  S.ph.pg = 'unbinding'; S.ph.steps = 0; phSync();
  later(() => { S.ph.steps = 1; phSync(); }, 600);
  later(() => { S.ph.steps = 2; phSync(); devUnbind(() => { S.ph.steps = 3; phSync(); later(() => { S.ph.steps = 4; S.ph.pg = 'forget'; S.ph.forgot = false; phSync(); }, 600); }); }, 1200);
}
function phNear() {
  S.bind.away = false; S.link = true; S.lit = true; S.bind.st = 'pending'; S.stack = [{ id: 'pair', p: {} }]; rerender();
  later(() => devUnbind(() => { S.ph.pg = 'forget'; S.ph.forgot = false; phSync(); }), 1600);
}
function phSwap() {
  const b = S.bind; b.oldPhone = b.phone; b.swap = true; S.ph.pg = 'swapping'; S.ph.steps = 0; phSync();
  [1, 2, 3].forEach((n, i) => later(() => { S.ph.steps = n; phSync(); }, 600 * (i + 1)));
  later(() => { b.phone = S.ph.phone; b.bond = false; b.st = 'passkey'; b.devOk = b.phOk = false; S.stack = [{ id: 'pair', p: {} }]; S.ph.pg = 'pairWait'; S.ph.sys = 'pair'; rerender(); buzz('soft', '配对码'); }, 2300);
}
bindPhone();

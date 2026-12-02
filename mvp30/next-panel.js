/* ============ PISEN Next MVP：面板这一侧的覆盖（此刻各键含义 · 提示 · 做法与理由 · 场景 · 自动演示） ============ */

/* ---------- 此刻在哪一屏 ---------- */
{ const f = ctxKey; ctxKey = () => {
  if (S.power === 'on' && S.ov) {
    if (S.ov.id === 'ding') return 'ding';
    if (S.ov.id === 'price') return 'price';
    if (S.ov.id === 'reject') return 'pairReject';
    if (S.ov.id === 'reset') return 'acct';
  }
  if (S.power === 'on' && S.lit && S.posture !== 'out') {
    const id = cur().id;
    if (id === 'pair' || (id === 'ob' && (cur().p.i || 0) === 1) || (id === 'home' && !bound())) return 'pair';
    if (id === 'badge') return 'badge';
    if (id === 'acct') return 'acct';
  }
  if (S.power === 'on' && S.posture === 'out' && S.badge.on && !S.meet) return 'badge';
  return f();
}; }

/* ---------- 此刻各键做什么：左键 ✓ · 右键 × · 侧边 AI 键 · 触屏 ---------- */
function okLabel() {
  if (S.power !== 'on' || !S.lit || S.posture === 'out') return '';
  if (S.ov && S.ov.id === 'ai' && S.ov.phase !== 'result') return '';
  if (S.ov && S.ov.id === 'tg') return '';
  const el = (S.ov && ($('#host #ovL [data-k="ok"]') || $('#host #ovL .btn.a'))) || (!S.ov && ($('#host #scrL [data-k="ok"]') || (cur().id === 'home' && $('#host #scrL .hc-btn .btn.a')) || (cur().id === 'ob' && $('#host #scrL .acts .btn.a'))));
  return el ? (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 12) : '';
}
meanings = () => {
  const on = S.power === 'on', ob = on && obActive(), out = S.posture === 'out', dark = on && !S.lit && !out, ok = okLabel(), ib = bound();
  const L1 = !on ? '—' : S.meet ? '标记重点' + (dark ? '（不亮屏）' : '') : dark ? '亮屏' : out ? '不亮屏（防误触）' : ok ? `✓ ${ok}${!S.ov && cur().id === 'home' && S.push && now() - (S.pushAt || 0) < PUSH_GUARD ? '（刚换上来，1 秒后才响应）' : ''}` : cur().id === 'home' && ib && !S.ov ? '亮出名片' : '不动作';
  const L2 = !on ? '—' : S.ov && S.ov.id === 'reset' ? '按满 5 秒 = 恢复出厂' : ob ? ((cur().p.i || 0) === 3 ? '演示录音圆环' : '引导中不录') : !ib ? '没绑定不录' : S.meet ? '结束录音，出纪要' : '开始会议录音';
  const L3 = S.power === 'off' ? '开机' : !on ? '—' : S.meet ? '先存录音再关机' : '关机（会确认）';
  const R1 = !on ? '—' : dark ? '亮屏' : out ? '—' : S.ov && S.ov.page ? '回快捷设置' : S.ov ? '关掉这张（先放着）' : ob ? '上一步' : cur().id === 'badge' ? '收起名片' : S.stack.length > 1 ? '退一步' : cur().id === 'home' && ib && sheet() === 'mid' && !S.fresh ? '亮出名片' : cur().id === 'home' && sheet() !== 'mid' ? '面板回到平时' : '不动作（已在主页）';
  const A = !on ? '—' : ob ? ((cur().p.i || 0) === 2 ? '说一句试试' : '引导中不响应') : !ib ? '不响应（先绑定）' : S.meet ? '私人备注（录音不停）' : out ? 'AI 助理（声音回复）' : S.ov && ['push', 'ride', 'act'].includes(S.ov.id) ? '改一句（改条件）' : '唤起 AI 助理';
  const T = !on ? '—' : out ? '已锁定' : dark ? '点一下亮屏' : S.posture === 'up' ? '只响应点' : (cur().id === 'meet' && !S.ov) ? '点任意处 = 标记' : '点 · 左缘右滑返回 · 左右划换页 · 顶边下拉';
  return [['cap', '左键 · 短按', L1, !L1.startsWith('不动作')], ['cap', '左键 · 按住 1–3 秒', L2, L2 !== '开始会议录音'], ['cap', '两颗键同按 2 秒', L3, L3 !== '关机（会确认）'],
    ['rnd', '右键 · 单按', R1, R1 !== '退一步'], ['ai', 'AI 键 · 按住', A, A !== '唤起 AI 助理'], ['tch', '触屏', T, false]];
};
panelSync = () => {
  const c = ctxKey(), N = (cur().id === 'cv' && typeof cvNote === 'function' && cvNote()) || NOTES[c] || NOTES.home, m = meanings();
  $('#nowT').textContent = fixWords(N.t); $('#nowLv').textContent = N.lv;
  $('#nowK').innerHTML = m.map(r => `<div class="kr"><span class="kic ${r[0]}"></span><span>${r[1]}</span><b class="${r[3] ? 'chg' : ''}">${r[2]}</b></div>`).join('');
  $('#why').innerHTML = fixWords(`<h3>做法与理由 <em>${N.lv}</em></h3>${typeof cvLine === 'function' ? cvLine() : ''}${typeof canvasLine === 'function' && cur().id !== 'cv' ? canvasLine(c) : ''}<h5>怎么做</h5><ul>${N.how.map(x => `<li>${x}</li>`).join('')}</ul><h5>为什么</h5><p>${N.why}</p>`);
  $('#hint').innerHTML = fixWords((typeof cvFor === 'function' && cvFor() ? '<b>画布版</b> · 下面的操作说明是按基线写的，以屏幕上为准。' : '') + (HINT[c] || ''));
  chainRender(c);
  $('#tLx').innerHTML = `此刻：短按 <b>${m[0][2]}</b> · 1–3 秒松开 <b>${m[1][2]}</b> · 两键同按 <b>${m[2][2]}</b>`;
  $('#tAx').innerHTML = `此刻：按住 <b>${m[4][2]}</b> · 右键单按 <b>${m[3][2]}</b>`;
  const st = $('#bindSt'); if (st) st.innerHTML = L3().map(r => `<span class="${r[2] ? 'ok' : ''}">${r[2] ? '✓' : '·'} ${r[0]}</span>`).join('') + `<em>${({ unbound: '配对模式', found: '有手机在连', passkey: '核对配对码', verify: '核对令牌', ancs: '等允许通知', test: '测试通知', done: '刚绑好', bound: '运行中', unbinding: '正在解绑', pending: '同步解绑', reset: '已恢复出厂' })[S.bind.st] || S.bind.st}</em>`;
};

/* ---------- 操作提示（键名按 MVP：空格 = 左键，X / Enter = 右键，A = 侧边 AI 键，↑ ↓ = 音量） ---------- */
Object.assign(HINT, {
  off: '把 <b>空格 + Enter</b>（左键 + 右键）一起按住 2 秒开机；也可以直接按住屏幕下方的两颗键。点左边「自动演示」从配对开始看全流程。',
  ob: '跟着屏幕学：<b>空格</b> = 左键 ✓（卡片上的白色按钮、按住录音），<b>A</b> = 侧边 AI 键（按住说话），<b>Enter</b> = 右键 ×（退一步）。',
  pair: '配对在右边的 iPhone 上走：<b>添加设备 → 选这台 → 核对配对码</b>（背夹按 <b>空格</b> ✓、iPhone 点「配对」）<b>→ 允许通知</b>。背夹上的 6 位数和 iPhone 弹窗里的一样才按 ✓。',
  pairReject: '这是别人的手机用通用蓝牙工具来连：背夹已绑定，直接拒绝新的配对请求（不靠 App 拦）。<b>空格</b> = 知道了。',
  home: '主页像一个 Agent 的主页：小光一句话说事实，下面挂一张建议卡 · <b>空格</b>（左键 ✓）= 建议卡上的白色按钮（新的一件刚换上来的 1 秒内不响应）；没有要决定的事时 = 亮出名片 · <b>Enter</b>（右键 ×）在主页 = 亮出名片 · <b>左右划</b>去菜单栏的其他几页 · <b>往上拉</b>看今天的完整对话 · 顶边<b>往下拉</b>是控制中心 · 按住 <b>A</b> 跟小光说话。',
  agent: '和小光的完整对话：早上的简报、拍过板的事都在这里 · 按住 <b>A</b> 说一句，松开发送 · 底部按钮拍板 · <b>Enter</b> 单击回到平时。',
  push: '<b>空格</b>（✓）= 白色按钮，办；灰色按钮 = 这件不办，不再提；<b>Enter</b>（×）= 先放着，还在「消息」里；中间那排小按钮点一下就改条件；想改别的，按住 <b>A</b> 说一句。',
  ride: '估价卡：<b>空格</b> = 确认叫车（滴滴要求确认后才下单）→ 下单 → 每 30 秒查单 → 司机接单；上车前能取消，司机接单后取消要再确认一次（可能有取消费，<b>空格</b> = 不取消）。',
  ding: '回复「参加」→ 打开手机钉钉 → 在钉钉里入会。<b>空格</b> = 好；想录这场会，按住 <b>空格</b> 到圆环转满。',
  price: '<b>空格</b> = 选推荐的那个；点一行选别的；「只看直飞」点一下就筛。选了以后交接到平台详情页，背夹上不下单。',
  badge: '名片亮着：对方用手机碰一碰背夹，或扫屏幕上的码；<b>Enter</b> 收起。',
  acct: '账号、蓝牙有勾就能用，通知共享可以不开；解绑在手机 App 里做；恢复出厂要按住 <b>空格</b> 5 秒。',
  meetHome: '按住 <b>空格</b> 1–3 秒松开开始录音。',
  meet: '点屏幕任意处或单按 <b>空格</b> = 标记；按住 <b>A</b> = 私人备注；再按住 <b>空格</b> 1–3 秒结束。',
  todo: '日程来自钉钉日历：点标题行右边的小胶囊直接办（入会 / 约车 / 看 3 个方案 / 开录）；点复选框 = 完成；点星期条换天。',
  board: '只留小光的建议：右边的按钮<b>直接办</b>（入会、看估价、看方案），点整条先看理由；还没到点的写在「到点再提醒」，过了点没处理的挪到「错过的」。',
  records: '听记和对话都在这；对话右边标着「→ 日程」的，点进去能跳到那条日程。',
  ai: '松开 <b>A</b> 发送。下次说什么，可以在下面的下拉框里选：问日程、打车、比价、亮出名片、没听清。',
  toggles: '点手机圆键进子页；亮度、音量圆键点一下换一档；<b>亮出名片</b>；<b>齿轮</b>进应用与设置；<b>Enter</b> 单击收起。',
  offline: '手机没连上：按住 <b>A</b> 说的话先记下，连上后问过你再办（叫车不会自己下单）。长期离线也不会解绑。',
  aod: '点屏幕或单按任一键亮屏；熄屏是 <b>H</b>（手掌盖住）。',
  out: '朝外：触摸已锁定。录音时亮告知牌；亮出名片时朝外就是名片。',
});

/* ---------- 做法与理由 ---------- */
Object.assign(NOTES, {
  list: { lv: '下拉面板 · 齿轮', t: '应用与设置：MCP 能办的事放最前', how: ['从顶边往下拉，点面板右上角的齿轮进来。', '第一组「MCP 能办的事」：钉钉会议（钉钉日历）、打车（滴滴 + 高德）、比价（飞猪 / 途牛 / 同程），点一下直接进那张卡，不用等推送。', '第二组是背夹自己的：会议纪要、名片、AI 助理；最后是设置。', 'MVP 没有生活 / 探索模式。'], why: '推送是主入口，但用户想主动办的时候，要一步就能找到这几项 MCP 能力。' },
  off: { lv: '关机', t: '关机', how: ['两颗操控键一起按住 2 秒开机。单按不响应，避免在口袋里误开。', '第一次开机（还没绑定）：小光打招呼后直接进配对。'], why: '实体键组合开机最稳；先配对再教按键，免得学完键还用不了。' },
  pair: { lv: '配对与绑定', t: '配对：一台背夹只绑一个账号', how: ['三层：<b>账号绑定</b>（云端说了算）· <b>蓝牙配对 Bond</b>（背夹和这台 iPhone）· <b>通知共享 ANCS</b>（用户在 iOS 里允许）。', '添加前先问云端：这台有没有主人；有主人就不进配对，提示先在原账号解绑。', '配对码：背夹和 iPhone 显示同一组 6 位数，两边都确认才配上（防连错、防中间人）。', '一次性绑定令牌：约 5 分钟有效、只能用一次，背夹用出厂密钥离线核对；写入走加密连接、带防重放随机数（这些只写在右栏，屏幕和手机上只说「安全连接 · 核对你的账号 · 绑到你的账号」）。', '已绑定时背夹自己拒绝新的配对，只接受原手机回连；进配对模式要实体操作（恢复出厂按住 5 秒）。', '待定：背夹出厂能不能连 Wi-Fi、直接和云端核对令牌；原型按「只靠 App 中转」画。'], why: '「没解绑不能重新配对」必须由背夹自己执行，只靠 App 提示的话，别人用通用蓝牙工具就能绕过。' },
  pairReject: { lv: '配对 · 拒绝', t: '已绑定：陌生手机来连，直接拒绝', how: ['已绑定状态下不进普通配对模式；广播只让已绑定的手机连（Filter Accept List），或仍广播但拒绝所有新的配对请求。', '背夹上说清楚：绑在谁的账号上、要换手机怎么办。'], why: '设备端强制，才挡得住绕开 App 的连接。' },
  acct: { lv: '设置 · 设备与账号', t: '三层绑定状态 · 恢复出厂', how: ['账号绑定、蓝牙配对、通知共享各一行；账号和蓝牙有勾就能用，通知共享可以不开。', '解绑只在手机 App 里做：背夹被别人捡到也解不了。解绑和恢复出厂都会删掉背夹上的录音，App 里的纪要还在。', '恢复出厂要按住左键 5 秒；清掉本机绑定后，云端标「待重新认领」：原账号自己可以直接重新绑定；给别人用要原账号在 App 里释放，或客服审核。', '之前已在 App 里解绑（背夹不在身边、云端标了「待解绑」）的，恢复出厂就算确认了，直接放开。'], why: '只要有一层没清干净，就会出现「账号显示已解绑，但手机还连着」或「背夹还认旧手机」。' },
  ob: { lv: '首次', t: '首次引导：先绑定，再边学边按', how: ['第 1 步：小光打招呼，说明要先和 iPhone 绑在一起。', '第 2 步：配对绑定（右边 iPhone 一起走）。', '第 3 步：按住侧边 AI 键说一句话；第 4 步：按住左键 1 秒（只演示，不真开录）。'], why: '让用户在 30 秒内亲手按到最重要的键，而且一出引导就能用。' },
  home: { lv: '第一层 · 常驻', t: '工作首屏：像一个 Agent 的主页', how: ['顶上是时间；车在路上、录音中时，时间下面多一行。', '中间一段：小光一句话说事实（来自钉钉日历、位置、纪要），下面挂一张浅色建议卡，按钮在卡上。去掉公仔以后，原来右边带「我」头像的「分身建议」读起来像你自己在说话，所以并成一张挂在小光下面的卡。', '左键 ✓ = 建议卡上的白色按钮；新的一件刚换上来（钉钉顶掉比价）的 1 秒内不响应，免得按到不是你想办的那件。没有要决定的事时 = 亮出名片；右键 × 在主页也是亮出名片（名片有一个不跟着推送变的固定键；连按右键回主页时多按的那下不算）。', '推送有门槛：钉钉会前 5 分钟；打车按高德算的路程再留 15 分钟余量（18:20 出发、18:45 到），提前 10 分钟推；比价看日历里有没有没订票的异地安排。', '「今天替你办了 N 件」只数真办了的；点「不用」的不算。'], why: '首屏只回答「现在该干嘛」，并且一键能办。' },
  push: { lv: 'L1 → L2 主动推送', t: '主动推送：它说，你判断', how: ['一次只出一张，其余排队；要紧的（钉钉会前 P0）会顶掉不急的（比价 P1）。', '卡上写清来源和理由：日历里的哪一件、为什么是现在。', '三种结果分开：左键 ✓ / 白色按钮 = 办；灰色按钮（不加入 / 不用 / 我自己订）= 这件不办，不再提；右键 × = 先放着，还在「消息」里。', '中间的小按钮点一下改条件。', '开会、勿扰时先攒着；但叫车有出发时间，不攒着：振一下，主页留一行「18:20 该出发」，点它就是这张卡。'], why: '推错、推多是用户卸载最快的原因；说清楚为什么现在推，用户才信它。' },
  ding: { lv: 'L2 · 钉钉日历 MCP', t: '钉钉入会：回执 → 打开钉钉', how: ['用钉钉官方托管的日历 MCP（个人授权）读日程、拿入会链接。', '确认后先 respond(accepted) 回复「参加」，再用入会链接唤起手机钉钉。', '开放平台没有替用户入会的接口，个人授权也拿不到入会状态，所以屏幕上写「会议已在钉钉打开」；企业应用接入、订阅入离会事件才写「已入会」。', '屏幕上不出现 respond(accepted) 这类接口名，只说发生了什么（已回复「参加」，李娜能看到）。'], why: '只写我们真正知道的结果，不假装帮用户进了会。' },
  ride: { lv: 'L2 · 滴滴 Pro 版 MCP', t: '叫车：估价 → 确认 → 下单 → 查单', how: ['taxi_estimate 估价（带 traceId，几分钟内有效）；高德算路程。', '确认才下单（滴滴要求禁止自动下单）；下单没有幂等键，超时不重试，交给滴滴 App 看。', '没有回调：每 30 秒 taxi_query_order 查单（匹配中 / 已接单 / 已到达 / 行程中 / 完成）。', '上车前能 taxi_cancel_order；司机接单后取消先问一句（可能有取消费），左键 ✓ 默认是「不取消」。', 'MCP 里没有付款，到了去滴滴 App 付。', '「消息」里那条的按钮叫「看估价」：也先出估价卡，确认后才下单。', '屏幕上只说价格和状态，接口名、错误码（-32021 这类）只在右栏的「MCP 调用」里。'], why: '打车花钱，每一步都要看得见、能撤回；拿不准的结果不猜。' },
  price: { lv: 'L2 · 比价', t: '比价：三家各一个方案，背夹只放推荐', how: ['飞猪 FlyAI、途牛、同程程心并行查；美团、携程问道只回文字，不进比价表。', '背夹上三行：航班、时间、平台、价格；赶不上 10:00 的标出来。', '选一个就在手机打开平台详情页（jumpUrl），背夹上不下单、不付款；途牛能下到「待支付」但要乘机人信息，MVP 不做。', '「几点查的」按第一次比价的时间写，不写死。'], why: '比价的价值在「帮你先看过三家」，最后的下单留在平台官方页面更放心。' },
  badge: { lv: '名片', t: '名片：亮出来，碰一碰交换', how: ['主页上单按右键 ×（固定）；没有要决定的事时单按左键也行；或按住 AI 键说「亮出我的名片」；下拉控制中心里也有。', '对方用手机碰一碰背夹，读到 NFC 里的名片短链，网页里打开你的名片，不用装 App；读不到就扫码。NFC 天线放在哪一面，等结构定了再改文案。', '对方回递名片回到 App；认出是周五要见的人，挂到那件事上。', '屏幕上统一叫「名片」（原来工牌、数字工牌、名片混着叫）。'], why: '见面换名片是背夹最自然的一刻：手机拿在手里，背夹朝着对方。' },
  ai: { lv: '实体键直达', t: 'AI 助理（按住侧边 AI 键）', how: ['按住 0.5 秒起开始听；屏幕上方白灯亮。', '松开发送；MVP 只听懂：问日程、打车、比价、亮出名片；没听清就问，不猜。', '结果卡带去处：打车接到估价卡，比价接到 3 个方案，名片直接亮出来。', '手机没连上时：说的话先记下，连上后问过你再办；叫车这类花钱的不会自己下单。'], why: 'AI 键是这台机器的身份；只做 MVP 四件事，做稳。' },
  toggles: { lv: '一级下拉', t: '控制中心', how: ['从顶边往下拉：手机连接、勿扰、亮度、音量；下面「亮出名片」+ 设置齿轮。', '3.0 的「探索模式」不在 MVP 里，这个位置换成名片。'], why: '最常用的开关一拉就到。' },
  records: { lv: '第二层 · 记录', t: '记录：纪要和对话', how: ['按时间倒序：会议纪要、和 AI 的对话。', '3.0 的闪记、通话摘要不在 MVP 里，副标题也跟着改。'], why: '回看「刚才说了什么」。' },
  board: { lv: '第二层 · 消息', t: '消息：小光的建议', how: ['只放小光推过、还没决定的事，按离现在的远近排；右边的按钮直接办（叫车那条是「看估价」，确认后才下单）。', '标签写「现在 / 今天」，不写 P0 / P1。', '还没到点的写在「到点再提醒」，让用户知道它什么时候会来；开会中先不推的写「散会后再提醒你」。', '过了点还没处理的挪到「错过的」，写一句为什么，不再挂在「到点再提醒」里。', '3.0 的群聊、邮件总结不在 MVP 里。'], why: '错过的推送要能找回来。' },
});

/* ---------- 左栏场景 ---------- */
function mvpQuick(stack, extra = {}, at = null) {
  GEN++; SIM.off = 0; mcpClear(); if (at) skipTo(at[0], at[1]);
  Object.assign(S, { bind: BIND0(), ph: PH0(), badge: { on: false, made: true, got: [], opens: 0, tap: 0 }, price: null, ding: null, direct: false, rideX: {}, org: false, deny: DENY0(), sheet: 'mid', talk: null, lastMeet: null, tday: TODAY, todos: clone(TODOS0), records: mvpExtra().records });
  quick(stack, extra); pushSeed(); render(''); phSync();
}
function freshDevice(ob = true) {
  demoStop(); resetState(); mcpClear(); SIM.off = 0; applyPostureChrome();
  Object.assign(S.bind, { st: 'unbound', cloud: 'none', bond: false, ancs: false });
  S.power = 'on'; S.lit = true; S.first = ob; S.stack = [ob ? { id: 'ob', p: { i: 1 } } : { id: 'pair', p: {} }];
  S.ph.tab = 'dev'; S.ph.pg = 'dev'; render('a-fade'); phSync();
}
const openPush = (k, at) => { mvpQuick(['home'], {}, at); pushSeed(k); render(''); setTimeout(() => { if (S.push && !S.ov) setOv({ id: 'push' }); }, 900); };
for (const k of Object.keys(SC)) delete SC[k];
Object.assign(SC, {
  s_off: () => { demoStop(); resetState(); SIM.off = 0; applyPostureChrome(); render('a-fade'); phSync(); },
  pair: () => freshDevice(true),
  pairGo: () => { freshDevice(true); setTimeout(phAdd, 500); setTimeout(phPick, 1900); },
  first: () => { mvpQuick(['home'], {}, [9, 41]); S.first = true; S.stack = [{ id: 'ob', p: { i: 2 } }]; S.ph.tab = 'dev'; S.ph.pg = 'auth'; render('a-fade'); phSync(); },
  pairTaken: () => { freshDevice(false); S.bind.taken = '2391'; setTimeout(phAdd, 500); setTimeout(phPick, 1900); },
  pairReject: () => { mvpQuick(['home']); S.ph.who = 'tool'; S.ph.ext = null; phSync(); setTimeout(() => PHA.toolPair(), 1400); },
  unbind: () => { mvpQuick(['home']); S.ph.tab = 'dev'; S.ph.pg = 'dev'; phSync(); setTimeout(() => PHA.unbindAsk(), 700); },
  unbindAway: () => { mvpQuick(['home'], { link: false }); S.bind.away = true; $('#optLink').checked = true; S.ph.tab = 'dev'; S.ph.pg = 'dev'; render(''); phSync(); setTimeout(() => PHA.unbindAsk(), 700); },
  swap: () => { mvpQuick(['home']); S.bind.phone = 'iPhone 13'; S.ph.phone = 'iPhone 16'; S.ph.tab = 'dev'; S.ph.pg = 'swap'; phSync(); },
  reset: () => { mvpQuick(['home', 'settings', 'acct']); setTimeout(() => ACT.resetAsk(), 700); },
  offlineLong: () => { mvpQuick(['home'], { link: false }); $('#optLink').checked = true; S.ph.tab = 'dev'; S.ph.pg = 'dev'; S.ph.msg = ''; render(''); phSync(); chan('scr', '长期离线：背夹本地仍保持绑定，不因断网解绑；连上时和云端对账（以云端为准）', 3200); },
  home: () => mvpQuick(['home']),
  day: () => { mvpQuick(['home']); demo.i = DEMO.findIndex(d => d.day); demoPlay(); },
  ding: () => openPush('ding', [14, 25]),
  price: () => openPush('price', [14, 6]),
  ride: () => openPush('ride', [18, 10]),
  pages: () => { mvpQuick(['home']); setTimeout(() => ACT.tabSwipe(1), 900); chan('scr', '菜单栏：消息 / 主页 / 我的 / 记录，左右划或点菜单栏换页（代替上一版的首屏左右翻）', 3200); },
  board: () => { mvpQuick(['home', 'board']); },
  todo: () => mvpQuick(['home', 'todo'], {}, [14, 5]),
  act: () => { mvpQuick(['home', 'todo']); setTimeout(() => ACT.tact('e3'), 800); },
  records: () => mvpQuick(['home', 'rec']),
  rec: () => mvpQuick(['home', 'meetHome'], {}, [14, 31]),
  full: () => mvpQuick(['home', 'rec', { id: 'minutes', p: {} }, 'fullText'], { lastMeet: { title: NEXT.title, dur: 1932000, marks: [1, 2, 3], notes: [] } }),
  ai: () => { mvpQuick(['home']); setTimeout(() => sayFor('ask'), 800); },
  badge: () => { mvpQuick(['home'], {}, [19, 5]); setTimeout(() => ACT.badgeShow(), 600); setTimeout(nfcTap, 2200); setTimeout(peerSend, 4200); },
  out: () => { mvpQuick(['home']); S.meet = { t0: now() - 754000, marks: [], notes: [], title: NEXT.title }; setPosture('out'); syncChrome(); },
  qs: () => { mvpQuick(['home']); setTimeout(pullDown, 500); },
  acct: () => mvpQuick(['home', 'settings', 'acct']),
  offline: () => { mvpQuick(['home'], { link: false }); $('#optLink').checked = true; render(''); },
  low: () => { mvpQuick(['home']); S.batt = 12; $('#optLow').checked = true; render(''); },
  quiet: () => { mvpQuick(['home'], {}, [14, 26]); S.meet = { t0: now() - 754000, marks: [200000], notes: [], title: NEXT.title }; render(''); syncChrome(); },
  rideExpire: () => { openPush('ride', [18, 10]); S.rideX.expire = true; },
  rideUnknown: () => { openPush('ride', [18, 10]); S.rideX.timeout = true; },
  dingOrg: () => { openPush('ding', [14, 25]); S.org = true; },
  err: () => { openPush('ride', [18, 10]); S.deny.ride = true; toast('这次演示：滴滴 Pro 版没开通', 2400); },
  meetRide: () => { mvpQuick(['home'], {}, [18, 10]); S.meet = { t0: now() - 2400000, marks: [], notes: [], title: '供应链加开的会' }; render(''); syncChrome(); },
  missed: () => { mvpQuick(['home', 'board'], {}, [19, 20]); },
});

/* ---------- 自动演示：从配对到晚上解绑，一天串起来 ---------- */
const okTap = async () => { await hold('L', 120); };
DEMO.length = 0;
DEMO.push(
  { t: '两颗键一起按 2 秒：开机', d: '还没绑定：打个招呼，直接进配对', run: async () => { resetState(); mcpClear(); SIM.off = 0; skipTo(9, 30); Object.assign(S.bind, { st: 'unbound', cloud: 'none', bond: false, ancs: false }); S.ph.tab = 'dev'; S.ph.pg = 'dev'; applyPostureChrome(); render(); phSync(); await sleep(300); await combo(2300); await sleep(3200); await okTap(); await sleep(1400); } },
  { t: 'iPhone：添加设备 → 核对有没有主人', d: '只找 PISEN 背夹；云端先查这台有没有被别的账号绑着', run: async () => { phAdd(); await sleep(1600); phPick(); await sleep(2600); } },
  { t: '配对码：背夹按 ✓，iPhone 点「配对」', d: '两边显示同一组 6 位数，都确认才配上', run: async () => { await okTap(); await sleep(1000); PHA.pairOk(); await sleep(3600); } },
  { t: '允许通知 → 测试通知 → 绑好了', d: '三层都绑上：账号 · 蓝牙配对 · 通知共享', run: async () => { PHA.ancs('1'); await sleep(2800); PHA.authDone(); await sleep(1200); } },
  { t: '认识 AI 键和左键', d: '按住侧边 AI 键说一句；按住左键，看录音圆环转满', run: async () => { await hold('A', 2600); await sleep(5600); await hold('L', 1500); await sleep(2600); await tapSel('[data-a="obNext"]'); await sleep(900); await tapSel('[data-a="obDone"]'); await sleep(1800); } },
  { t: '主页：助理的建议', d: '早上的简报在对话里；现在推的是周五去上海的比价（钉钉还没到点）', day: true, run: async () => { if (cur().id !== 'home') goHome('a-fade'); SIM.off = 0; skipTo(14, 5); pushSeed(); render(''); await sleep(2600); } },
  { t: '14:25 钉钉会议：左键 ✓ 加入', d: '会前 5 分钟，钉钉顶掉比价（换上来的 1 秒内左键不响应）；回复「参加」→ 打开钉钉 → 在钉钉里入会', run: async () => { skipTo(14, 25); await sleep(2600); await okTap(); await sleep(3400); await hold('R', 120); await sleep(800); } },
  { t: '按住左键 1–3 秒：录这场会', d: '录音时屏幕上方黄灯亮；单按左键标记重点', run: async () => { skipTo(14, 31); await hold('L', 1700); await sleep(1800); await okTap(); await sleep(1500); } },
  { t: '结束 → 三句话纪要', d: '纪要里有「周五去上海见王敏」，接到比价', run: async () => { await hold('L', 1600); await sleep(3800); await hold('R', 120); await sleep(600); goHome('a-fade'); await sleep(1200); } },
  { t: '比价：看 3 个方案 → 在手机打开飞猪', d: '背夹只放推荐和价格；选了就在手机打开飞猪详情页，不在背夹上下单', run: async () => { skipTo(15, 32); pushSeed(); render(''); await sleep(2000); await okTap(); await sleep(1600); await okTap(); await sleep(2800); await hold('R', 120); await sleep(600); } },
  { t: '18:10 叫车：左键 ✓ 两次', d: '按路程算出发时间提前 10 分钟推；估价卡上确认才下单 → 每 30 秒查单 → 司机接单', run: async () => { PHA.extClose(); skipTo(18, 10); await sleep(2600); await okTap(); await sleep(1400); await okTap(); await sleep(3800); await hold('R', 120); await sleep(1400); } },
  { t: '菜单栏 · 我的', d: '日程来自钉钉日历；晚饭那条写着车的状态', run: async () => { await tapSel('.tb[data-v="todo"]'); await sleep(2400); await hold('R', 120); await sleep(800); } },
  { t: '18:45 到了 → 去滴滴付款', d: 'MCP 里没有付款，背夹写「待付款」，左键在手机打开滴滴', run: async () => { skipTo(18, 45); rideArrive(); await sleep(1400); rideFinish(); await sleep(1600); await okTap(); await sleep(1600); PHA.paid(); await sleep(900); } },
  { t: '19:05 亮出名片 → 碰一碰 → 对方回递', d: '主页上单按右键 × 亮出名片（没有卡时左键也行）；对方手机碰一碰打开名片', run: async () => { if (S.ov) closeOv(true); goHome('a-fade'); skipTo(19, 5); await sleep(1800); await hold('R', 120); await sleep(1400); nfcTap(); await sleep(1800); peerSend(); await sleep(2200); await hold('R', 120); await sleep(800); } },
  { t: '下拉 → 设置 → 设备与账号', d: '三层绑定状态；解绑在手机上做，背夹上只有恢复出厂', run: async () => { await pullDemo(); await sleep(1300); await tapSel('[data-a="qsApps"]'); await sleep(1300); await tapSel('[data-v="settings"]'); await sleep(1200); await tapSel('[data-a="acct"]'); await sleep(2400); } },
  { t: 'App 里解绑：三层一起清', d: '云端核权限 → 签名的解绑命令 → 背夹删配对密钥、清账号 → 回到配对模式', run: async () => { S.ph.tab = 'dev'; S.ph.pg = 'dev'; phSync(); await sleep(700); PHA.unbindAsk(); await sleep(1200); PHA.unbindGo(); await sleep(5200); } },
  { t: '最后一步：iOS 里「忽略此设备」', d: 'iOS 不让 App 替你做，只能提示你自己去设置里点', run: async () => { PHA.goBtSet(); await sleep(1200); PHA.btInfo(); await sleep(1200); PHA.btForget(); await sleep(2200); } },
);
demoRender();

/* ---------- 机身和 iPhone 并排：按舞台宽度一起缩放 ---------- */
fit = () => {
  const st = $('#stage'); const W = Math.max(280, st.clientWidth - 8), H = Math.max(440, window.innerHeight - 250);
  const wide = W >= 640, s = wide ? Math.min((W - 40) / (524 + 390 * .86), H / 730) : Math.min(W / 524, H / 730);
  const sv = Math.max(.34, Math.min(.82, s));
  document.documentElement.style.setProperty('--s', sv.toFixed(3));
  document.documentElement.style.setProperty('--ps', (sv * .86).toFixed(3));
  const g = $('#glass'), d = $('#dev'), r = $('#ratio');
  if (r && d.offsetWidth) r.textContent = `正面屏占比 ≈ ${Math.round(g.offsetWidth * g.offsetHeight / (d.offsetWidth * d.offsetHeight) * 100)}%`;
};
{ const b = $('#tNfc'); if (b) b.addEventListener('click', () => { if (!bound()) return toast('先绑定'); if (!S.badge.on) ACT.badgeShow(); nfcTap(); setTimeout(peerSend, 1800); }); }
{ const b = $('#tStr'); if (b) b.addEventListener('click', () => { if (!bound()) return toast('还没绑定，背夹在配对模式里'); S.ph.who = 'tool'; S.ph.ext = null; phSync(); setTimeout(() => PHA.toolPair(), 900); }); }
/* 陌生手机那一屏看完：点「知道了」回到自己的 iPhone */
{ const f = ACT.rejectOk; ACT.rejectOk = () => { f(); S.ph.who = 'me'; S.ph.msg = ''; phSync(); }; }

mcpRender();

/* ---------- 3.0 屏幕上的键名换成 MVP 的：圆键 → 右键 / AI 键，长条键 → 左键；同一件事统一叫法：名片、叫车、主页 ---------- */
const KEYW = [['数字工牌', '名片'], ['亮出工牌', '亮出名片'], ['收起工牌', '收起名片'], ['工牌', '名片'], ['约车', '叫车'], ['首屏', '主页'], ['首页', '主页'], ['这句话先存在背夹，连上后我再办', '这句话先记下，连上后问过你再办'], ['嗨，我是小光', '你好，我是 PISEN 助理'], ['我是小光', '我是 PISEN 助理'], ['小光的建议', '助理的建议'], ['小光 · ', '助理 · '], ['小光', '助理'], ['圆键单击', '右键单按'], ['松开圆键', '松开 AI 键'], ['按住圆键', '按住 AI 键'], ['短按长条键', '单按左键'], ['按住长条键', '按住左键'], ['长条键', '左键'], ['圆键', '右键']];
const fixWords = h => typeof h === 'string' ? KEYW.reduce((x, [a, b]) => x.split(a).join(b), h) : h;
{ const f = screenHTML; screenHTML = () => fixWords(f()); }
for (const k of Object.keys(OV)) { const f = OV[k]; OV[k] = o => fixWords(f(o)); }
{ const f = chan; chan = (c, text, ms) => f(c, fixWords(text), ms); }
{ const f = demoRender; demoRender = () => { f(); const el = $('#steps'); if (el) el.innerHTML = fixWords(el.innerHTML); }; }

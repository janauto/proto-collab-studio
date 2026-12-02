/* ============ 素材栏：每一轮设计出来的板块，按使用顺序放在侧边栏，不进脑图、不动原型 ============
   一组 = 一个要回答的问题（按用户从上往下用到的顺序排）；一条 = 一个方案，截图来自版型库 TPL 里 mat 版型的状态。
   status：use 现用（原型里跑的就是它）/ cand 候选 / old 换下来的。
   换进原型 = 改源码（主页是 src/v4.js 的 HOME_V）+ 把这里的 status 一起改 + 提交，git 和「版本 → 系统版本」里都留痕。
   新一轮设计：先在 TPL 里加 mat 版型（截图键写进 snap.js 的 PRE），再在这里加一条。 */
const MATERIALS = [
  { g: '主页 · 常驻窗口', q: '最常看到的一页：现在几点、有什么要我决定', items: [
    { tpl: 'hv-chat', st: [0], status: 'use', at: '11-11 晚 · 按用户选的「一句话」长出来', title: '对话（像 Agent 的主页）',
      why: ['像 Telegram / WhatsApp / 微信的一个对话，一屏最多两句：左边小光说事实和分析，右边你的数字分身给建议，决定的按钮就在分身那句话里',
        '顶上只有时间：日期、天气、「产品评审 · N 分钟后」都砍掉了；车在路上、录音中这类正在进行的事才在时间下面多一行',
        '字按手表的排版规范换算：正文 24px、最小 18px、按钮 60px 高，每句最多两行',
        '往上拉进入 Chat Agent 模式（见第 3 组），主页本身保持两句'] },
    { tpl: 'hv-line', st: [0], status: 'old', at: '11-11 晚 · Claude', title: '一句话',
      why: ['用户选了这个方向：小光缩成头像，一句话 + 两个按钮', '后来长成了「对话」：多了分身那一句，把事实和建议分开说'] },
    { tpl: 'hv-deck', st: [0], status: 'old', at: '11-11 晚 · Claude', title: '卡片叠',
      why: ['信息最全（来源、理由、条件、按钮都在一张卡上），但更像一张通知卡', '换下来的原因：用户更喜欢对话的感觉'] },
    { tpl: 'hv-pet', st: [0], status: 'old', at: '11-11 定稿', title: '小光居中（11-11 定稿版）',
      why: ['小光在正中、约 150 px，要说的事只在它脚下一行，点开才是一张卡', '换下来的原因：小光占的篇幅太大、有点突兀；要决定的事得多点一下才看得到'] },
  ] },
  { g: '推荐流 · 一件件递给你判断', q: '把背夹知道的上下文递过来，你只回答「是」或「否」', items: [
    { tpl: 'hv-chat', st: [0, 1, 2, 7], status: 'use', at: '11-11 晚', title: '对话：一次一个主话题，分身的按钮拍板',
      why: ['一次只说一个主话题，不能左右换（用户 11-11 要求：一个主话题就好）；左右划留给菜单栏的几页之间切换。分身气泡里的按钮拍板——约车、替你回消息这类有后果的事，不靠手势误触',
        '拍板以后下一件马上补上来；没拍的都留在「消息」里',
        '分身的建议会跟着条件变：在完整对话里点「晚 10 分钟出发」，建议就变成 18:55 到'] },
    { tpl: 'hv-deck', st: [0, 1, 2, 3], status: 'old', at: '11-11 晚', title: '卡片叠：刷着看，按钮拍板', why: ['同一套推荐和刷法，用卡片呈现'] },
  ] },
  { g: '主页面板 · 三档', q: '同一张面板拉高、压低：想细看就拉上去，只想看时间就按下去', items: [
    { tpl: 'home', st: [5], status: 'use', at: '11-11 晚', title: '收起：只剩一枚小胶囊，时间到中间',
      why: ['在主页上往下拉，对话收到底部，只剩小光头像 + 几个字（8 个字以内，不放整句）', '时间移到屏幕中间、放大一点，像一块表盘；车在路上、录音中那一行跟着下来', '点小胶囊或往上拉回到平时', '熄屏后再亮一律停在这一档（表盘），要你决定的事在底下那枚胶囊里（11-12 用户）'] },
    { tpl: 'hv-chat', st: [0], status: 'use', at: '11-11 晚', title: '平时：两句话',
      why: ['时间在上，眼前这一件的两句话；按钮在分身那句里'] },
    { tpl: 'agent', st: [0, 1, 2, 3], status: 'use', at: '11-11 晚', title: '拉高：和小光的完整对话',
      why: ['往上拉时面板上沿 1:1 跟手，时间被推出顶上、菜单栏沉下去，更早的话从两句上面接出来；松手弹到最近一档——同一个画面在动，不另弹页面（前两版是另弹一个面板，像两个割裂的窗口）',
        '整段对话（历史 + 眼前这件）一起滚，眼前这件在最下面，分身那句下面多一排能点着改的条件；按住圆键在这里接着说，正在说的那句也在最下面，靠近圆键（上一版眼前这件钉在底部不动，历史从它后面滑过，看着像重叠）',
        '页头只有一枚小横条 + 一行灰字，去掉了头像和「收起」按钮（用户觉得廉价）',
        '圆键单击、点顶上那行字或往下拖它，回到平时'] },
  ] },
  { g: '什么时候不打扰', q: '开会、刚上手、手机没连上时，主页那两句话变成什么', items: [
    { tpl: 'hv-chat', st: [4, 5, 6, 3], status: 'use', at: '11-11 晚', title: '对话的边界情况',
      why: ['开会、勿扰时只剩小光一句「攒着几件，结束再说」；时间下面一行是录音中', '刚上手：主页只有时间和小光一句「按住圆键跟我说话」；往上拉，对话底部才有三句可以直接点的，不强制',
        '手机没连上：小光睡着，只说连上以后再找你；都办完了：小光一句「都办完了，有事我再叫你」，下面一行灰色小字（消息里还有几件等你看 / 往上拉看今天的对话），不放按钮'] },
  ] },
  { g: '收起档 · 表盘', q: '锁屏回到主页最常看到的那一屏：时钟日期能换样子，一屏只留一条信息', items: [
    { tpl: 'face', st: [0], status: 'use', at: '11-12', title: '简约（默认）',
      why: ['原来的样子：时间上面一行星期日期 + 电量；底下一枚消息胶囊', '这一版把「表盘 + 胶囊」作为一组居中在菜单栏上面，胶囊不再贴着菜单栏（用户：是不是太靠下了）'] },
    { tpl: 'face', st: [1], status: 'cand', at: '11-12', title: '灯牌',
      why: ['青色灯管框、粉色灯管数字，冒号偶尔像真的灯管一样闪一下；右上一枚黄色月亮灯管', '日期和电量也是灯管色的小字'] },
    { tpl: 'face', st: [2, 8], status: 'cand', at: '11-12', title: '像素小恐龙',
      why: ['原创的一只小恐龙（圆脑袋、背上一排橙色小刺、腮红），拆成云、恐龙、仙人掌、地面几样像素零件', '时间是 5 × 7 的像素数字；小恐龙跟着这一小时从左走到右'] },
    { tpl: 'face', st: [3], status: 'cand', at: '11-12', title: '点阵',
      why: ['圆点拼出来的数字，暗的点也留着，像一块点阵屏', '电量是一排十个点'] },
    { tpl: 'face', st: [4], status: 'cand', at: '11-12', title: '翻页',
      why: ['两张翻页卡，中间一道缝', '日期电量在下面一行'] },
    { tpl: 'face', st: [5, 7], status: 'cand', at: '11-12', title: 'AI 情境',
      why: ['AI 按你此刻的情况挑一件最该知道的：车 > 要你决定的事 > 下一个日程；上面一行小字说为什么挑这件', '外圈一道弧 = 离这件事还有多久；它自己就是那一条信息，底下的胶囊不再重复', '原型里按规则挑，产品里由模型按日程、路况、习惯判断'] },
    { tpl: 'face', st: [6], status: 'cand', at: '11-12', title: '换表盘：长按时钟',
      why: ['收起档长按时钟（或 设置 → 表盘）打开，两列小预览，点一下就换', '表盘只管时钟日期这一块，底下的胶囊和菜单栏不变'] },
    { tpl: 'face', st: [9, 8], status: 'use', at: '11-12', title: '一屏只留一条信息',
      why: ['录音不占一行：屏幕顶上一枚红点（点它回到录音）；红色只留给录音，表盘里不用红',
        '车在路上 / 等你去手机确认：平时在时间下面一行；收起时那一行淡出，挪进底下的胶囊',
        '胶囊里按 车 > 手机没连上 > 攒着 > 要你决定 > 没事 取一件；来电 / 通话是整屏的通话界面，开机先走引导，都不在这一屏排'] },
  ] },
  { g: '控制中心 · 换模式', q: '从顶边往下拉：调设置，或者去探索模式', items: [
    { tpl: 'qs', st: [0, 3, 2], status: 'use', at: '11-12', title: '控制中心：一排圆键 + 探索模式',
      why: ['两行：一排四个圆键（网络、手机开着上蓝色；亮度、音量外圈一道弧是档位），「探索模式」长按钮 + 设置圆键',
        '「开始录音」按键去掉了（11-12 用户）：开始录音只用长条键；正在录的时候顶上一枚小红点 + 计时，点它回到录音',
        '更早去掉的：时间胶囊、电量、勿扰、右上角「往下撕」的票根；电量和日期在主页收起那一档，勿扰在设置里',
        '换模式：点「探索模式」，或抓着面板再往下拉，这一页像日历一样被撕下来'] },
  ] },
];

function renderMat(){
  const tag = {use:'现用', cand:'候选', old:'换下来的'};
  let h = `<div class="pn-tip">每一轮设计出来的板块先放在这里，按使用顺序排，不进脑图、不动原型。标「现用」的就是原型里正在跑的那一版；觉得别的更合适，跟 Claude 说一声换进去（改源码、提交留痕）。「在原型里试」只在这次打开时有效。</div>`;
  MATERIALS.forEach((g, gi) => {
    h += `<div class="mt-g"><div class="mt-gh"><span class="mt-n">${gi + 1}</span><div><b>${esc(g.g)}</b><small>${esc(g.q)}</small></div></div>`;
    for (const m of g.items){
      const T = SCR[m.tpl]; if (!T) continue;
      const sts = m.st || T.states.map((_, i) => i);
      h += `<div class="mt ${m.status}"><div class="mt-h"><b>${esc(m.title)}</b><span class="mt-tag ${m.status}">${tag[m.status] || ''}</span></div><small class="mt-at">${esc(m.at || '')}</small>
        <div class="mt-shots ${sts.length > 1 ? 'many' : ''}">${sts.map(i => `<div class="mt-s"><div class="th"><div class="os p"><div class="scr">${T.r(i)}</div></div></div><span>${esc(T.states[i].n)}</span></div>`).join('')}</div>
        <ul class="mt-why">${m.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul>
        <div class="mt-act"><button class="ib" data-mtry="${T.scene}">在原型里试</button><button class="ib" data-mput="${m.tpl}" data-mst="${sts[0]}">放到画布</button></div></div>`;
    }
    h += '</div>';
  });
  $('#matBody').innerHTML = h;
  requestAnimationFrame(() => $$('#matBody .mt-s .th').forEach(th => th.style.setProperty('--ts', th.clientWidth / 480)));
}
$('#matBody').addEventListener('click', e => {
  const t = e.target.closest('[data-mtry]'); if (t) return goScene(t.dataset.mtry);
  const p = e.target.closest('[data-mput]'); if (!p) return;
  const tpl = p.dataset.mput, st = +p.dataset.mst || 0;
  addScreen(tpl);
  const it = S.items[S.items.length - 1];
  if (it && it.type === 'screen' && it.tpl === tpl && st){ it.st = st; render(); save(); }
  toast('已放到画布（没选功能卡时放在视野中间）');
});
function toggleMat(force){
  const on = force ?? !$('#mat').classList.contains('open');
  if (on){ if ($('#lib').classList.contains('open')) toggleLib(false); if ($('#ai').classList.contains('open')) toggleAI(false); }
  $('#mat').classList.toggle('open', on); document.body.classList.toggle('lib-open', on || $('#lib').classList.contains('open') || $('#ai').classList.contains('open')); $('#bMat').classList.toggle('on', on);
  if (on) renderMat();
}
$('#bMat').addEventListener('click', () => toggleMat());
$('#mat [data-close="mat"]').addEventListener('click', () => toggleMat(false));

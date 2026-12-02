/* ============ 项目页（只在协作服务上）：看板 · 甘特图 · 版本 · 成员回放与上下文沉淀 · 动态；右下角「项目助手」悬浮窗 ============
   参照 Linear / 飞书项目的做法：四段状态（待办 → 进行中 → 待验收 → 已验收）、卡片拖拽流转、一行输入建任务、右侧详情抽屉。
   - 悬浮窗、详情抽屉、弹出菜单都挂在 body 上，不放进 #pm：#pm 每 5 秒按需重画，放里面会把正在输入的内容冲掉。
   - 回放只读：只在画布上「定位」改过的卡，不把历史画布灌进画布（否则会被自动保存成新版本）。 */
(() => {
'use strict';
const K = window.__bc; if (!K) return;
const { api, esc, ago, toast, initial, ME, P } = K;
const $ = s => document.querySelector(s);
const root = $('#pm');
const ST = [['todo', '待办'], ['doing', '进行中'], ['review', '待验收'], ['done', '已验收']];
const SN = Object.fromEntries(ST);
const VIEWS = [['board', '看板'], ['gantt', '甘特图'], ['versions', '版本'], ['people', '成员 · 回放'], ['activity', '动态'], ...(ME.role === 'admin' ? [['admin', '后台 · 账号']] : [])];
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem('backclip3.pm.' + k); localStorage.setItem('backclip3.pm.' + k, v); } catch (e) { return null; } };
let view = ls('view') || 'board'; if (!VIEWS.some(v => v[0] === view)) view = 'board';
let filt = ls('filt') || 'all', query = '', who = 0, gx = null;
let D = { tasks: [], revs: [], act: [], pj: {}, ctx: [], adm: { users: [], log: [] } }, sig = '', dragging = false, drawerId = 0;
const RP = { uid: 0, days: 7, steps: [], i: -1, timer: 0, speed: 1, link: true };
const users = () => (K.users() || []).filter(u => !u.disabled);   // 停用的账号不出现在派任务、筛选里；历史记录里的名字照旧

/* ---------- 小工具 ---------- */
const z2 = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${z2(d.getMonth() + 1)}-${z2(d.getDate())}`;
const today = () => iso(new Date());
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return iso(d); };
const dd = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
const md = s => s ? +s.slice(5, 7) + '/' + +s.slice(8, 10) : '';
const late = t => t.due && t.status !== 'done' && t.due < today();
const canAccept = t => ME.role === 'admin' || (t.accept_by ? t.accept_by === ME.id : (t.created_by === ME.id && t.assignee_id !== ME.id));
const COLORS = ['#E3462B', '#2D68C0', '#2E8B57', '#8A5CC2', '#C1840B', '#1F8A8A'];
const ucol = id => COLORS[(+id || 0) % COLORS.length];
const av = (name, id, cls = 'sm') => `<span class="av ${cls}" style="background:${name ? ucol(id) : '#8a857a'}">${esc(initial(name || '?'))}</span>`;
const nodes = () => ((P.nodes() || {}).list || []);
const nodeName = id => (nodes().find(n => n.id === id) || {}).title || id;
const busy = () => dragging || RP.timer || (document.activeElement && root.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName));
const byId = id => D.tasks.find(t => t.id === +id);
async function upd(id, body, okMsg) {
  try { const r = await api(`/api/tasks/${id}`, body); if (okMsg) toast(okMsg); await refresh(); return r; }
  catch (e) { toast(e.message); }
}

/* ---------- 数据 ---------- */
async function load() {
  const [t, r, a, pj, cx, rl] = await Promise.all([api('/api/tasks'), api('/api/revisions?limit=160'), api('/api/activity'), api('/api/project'), api('/api/contexts'), api('/api/releases').catch(() => ({ releases: [], current: '' }))]);
  D = { tasks: t.tasks, revs: r.revisions, act: a.activity, pj, ctx: cx.contexts, rel: rl.releases || [], relCur: rl.current || '', adm: D.adm };
  if (ME.role === 'admin' && view === 'admin') { try { D.adm = await api('/api/admin/users'); } catch (e) {} }
  const s = JSON.stringify([D.adm.users, D.adm.log.slice(0, 3), D.tasks, D.revs.slice(0, 12).map(x => [x.id, x.count]), D.act.slice(0, 3).map(x => x.id), pj, D.ctx.slice(0, 3).map(x => x.id)]);
  const ch = s !== sig; sig = s; return ch;
}
async function refresh() { await load(); render(); fab.draw(); if (drawerId) drawer.draw(); }

/* ---------- 页面骨架 ---------- */
function render() {
  if (root.hidden) return;
  const pj = D.pj, ts = D.tasks, cnt = s => ts.filter(t => t.status === s).length;
  const done = cnt('done'), prog = ts.length ? Math.round(done / ts.length * 100) : 0;
  let span = '设定项目周期后显示进度', tp = 0;
  if (pj.start && pj.end) { const tot = dd(pj.start, pj.end) + 1, cur = Math.min(tot, Math.max(0, dd(pj.start, today()) + 1)); span = `第 ${cur} / ${tot} 天 · 还剩 ${Math.max(0, dd(today(), pj.end))} 天`; tp = Math.round(cur / tot * 100); }
  const sx = root.querySelector('.pbody') ? root.querySelector('.pbody').scrollTop : 0;
  root.innerHTML = `<div class="pmx">
    <header class="ph">
      <div class="ph-t"><div class="ph-row"><h1>${esc(pj.name)}</h1><button class="cb ph-sw" data-switch-product title="切换到别的产品 / 新建产品 / 导出模板">切换产品 ▾</button></div><p>${esc(pj.goal)}</p></div>
      <div class="ph-d"><small>项目周期</small><b>${pj.start ? md(pj.start) : '未设'} → ${pj.end ? md(pj.end) : '未设'}</b><div class="bar t"><i style="width:${tp}%"></i></div><small>${span}${ME.role === 'admin' ? ' · <button class="lk" data-a="pj">设置</button>' : ''}</small></div>
      <div class="ph-d"><small>完成度</small><b>${prog}%</b><div class="bar"><i style="width:${prog}%"></i></div><small>已验收 ${done}/${ts.length} · 待验收 ${cnt('review')} · <span class="${ts.some(late) ? 'late' : ''}">逾期 ${ts.filter(late).length}</span></small></div>
    </header>
    <nav class="pv">${VIEWS.map(([k, l]) => `<button data-v="${k}" class="${view === k ? 'on' : ''}">${l}</button>`).join('')}</nav>
    <div class="pbody">${({ board, gantt, versions, people, activity, admin })[view]()}</div></div>`;
  const pb = root.querySelector('.pbody'); if (pb) pb.scrollTop = sx;
  if (view === 'gantt') ganttAfter();
  if (view === 'people') rpDraw();
}

/* ---------- 看板 ---------- */
const FILTERS = [['all', '全部'], ['mine', '我负责的'], ['acc', '待我验收'], ['late', '已逾期']];
function shown() {
  const q = query.trim();
  return D.tasks.filter(t => (filt === 'mine' ? t.assignee_id === ME.id : filt === 'acc' ? t.status === 'review' && canAccept(t) : filt === 'late' ? late(t) : true)
    && (!q || t.title.includes(q) || ('#' + t.id) === q || (t.assignee || '').includes(q)));
}
function card(t) {
  const acc = t.status === 'review' ? (canAccept(t) ? '<div class="tk-acc"><button data-q="accept" class="ok">✓ 验收通过</button><button data-q="reject">打回</button></div>' : `<div class="tk-acc"><small>等 ${esc(t.acceptor || t.creator || '')} 验收</small></div>`)
    : t.status === 'doing' && t.assignee_id === ME.id ? '<div class="tk-acc"><button data-q="submit">提交验收 →</button></div>' : '';
  return `<div class="tk ${late(t) ? 'is-late' : ''}" draggable="true" data-id="${t.id}">
    <div class="tk-h"><span class="pri ${t.priority || 'P1'}">${t.priority || 'P1'}</span><span class="tid">#${t.id}</span>${t.rework ? `<span class="rw">返工 ${t.rework}</span>` : ''}
      <span class="tk-q"><button data-q="assign" title="派转给别人">⇄ 派转</button><button data-q="del" title="删除（可撤销）">删除</button></span></div>
    <div class="tk-t">${esc(t.title)}</div>
    <div class="tk-m">${av(t.assignee, t.assignee_id)}<span>${esc(t.assignee || '未分配')}</span>${t.due || t.start ? `<span class="dt ${late(t) ? 'late' : ''}">${t.start ? md(t.start) + ' – ' : ''}${md(t.due)}</span>` : ''}</div>
    ${t.node_id ? `<button class="lk node" data-node="${esc(t.node_id)}">▣ ${esc(nodeName(t.node_id))}</button>` : ''}${acc}</div>`;
}
function board() {
  const ts = shown();
  return `<div class="tb">
    <form class="qa" id="qa"><span class="qa-i">＋</span><input name="q" autocomplete="off" placeholder="一行建任务：画待办页 @成员 11-12~11-15 !P0　（回车添加）"><button class="cb pri">添加</button><div class="qa-p" id="qaP">支持 @负责人 · 截止「11-15」「周五」「明天」· 区间「11-12~11-15」· 优先级 !P0 !P1 !P2</div></form>
    <div class="fl">${FILTERS.map(([k, l]) => `<button data-f="${k}" class="${filt === k ? 'on' : ''}">${l}<i>${k === 'all' ? D.tasks.length : D.tasks.filter(t => k === 'mine' ? t.assignee_id === ME.id && t.status !== 'done' : k === 'acc' ? t.status === 'review' && canAccept(t) : late(t)).length}</i></button>`).join('')}
      <input class="sr" id="sr" placeholder="搜索标题 / #编号 / 人" value="${esc(query)}"></div></div>
    <div class="kb4">${ST.map(([k, l]) => { const col = ts.filter(t => t.status === k).sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : 1);
      return `<div class="kc4 s-${k}" data-col="${k}"><h4><i></i>${l}<span>${col.length}</span>${k === 'todo' || k === 'doing' ? `<button class="lk" data-add="${k}" title="在这一列加任务">＋</button>` : ''}</h4>${col.map(card).join('') || `<div class="empty">${k === 'review' ? '做完的任务拖到这里，交给验收人' : k === 'done' ? '验收通过的在这里' : '拖卡片到这里'}</div>`}</div>`; }).join('')}</div>`;
}

/* 一行建任务：@负责人、日期、区间、!优先级 */
const DT = '(今天|明天|后天|下?周[一二三四五六日天]|\\d{4}-\\d{1,2}-\\d{1,2}|\\d{1,2}[-/]\\d{1,2})';
function pd(s) {
  const t = new Date(); t.setHours(0, 0, 0, 0); const T = iso(t);
  if (s === '今天') return T; if (s === '明天') return addDays(T, 1); if (s === '后天') return addDays(T, 2);
  let m = s.match(/^(下)?周([一二三四五六日天])$/);
  if (m) { const w = '日一二三四五六'.indexOf(m[2] === '天' ? '日' : m[2]); let d = (w - t.getDay() + 7) % 7; if (m[1]) d += 7; return addDays(T, d); }
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); if (m) return `${m[1]}-${z2(m[2])}-${z2(m[3])}`;
  m = s.match(/^(\d{1,2})[-/](\d{1,2})$/);
  if (m && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= 31) { let y = t.getFullYear(); const c = `${y}-${z2(m[1])}-${z2(m[2])}`; return dd(T, c) < -60 ? `${y + 1}-${z2(m[1])}-${z2(m[2])}` : c; }
  return null;
}
function parseQuick(s) {
  const o = { assignee_id: null, priority: null, start: null, due: null };
  let x = ' ' + s + ' ';
  x = x.replace(/@(\S+)/g, (m, n) => { const u = users().find(u => u.name === n || u.username === n.toLowerCase() || u.name.includes(n) || u.username.startsWith(n.toLowerCase())); if (u) { o.assignee_id = u.id; return ' '; } return m; });
  x = x.replace(/[!！](P[012])/ig, (m, p) => { o.priority = p.toUpperCase(); return ' '; });
  x = x.replace(new RegExp('\\s' + DT + '\\s*(?:~|～|到|至)\\s*' + DT + '(?=\\s)'), (m, a, b) => { const A = pd(a), Z = pd(b); if (A && Z) { o.start = A; o.due = Z; return ' '; } return m; });
  if (!o.due) x = x.replace(new RegExp('\\s(?:截止|due)?' + DT + '(?=\\s)'), (m, a) => { const d = pd(a); if (d) { o.due = d; return ' '; } return m; });
  o.title = x.replace(/\s+/g, ' ').trim();
  return o;
}
function qaPreview(v) {
  const o = parseQuick(v), el = $('#qaP'); if (!el) return;
  if (!v.trim()) { el.textContent = '支持 @负责人 · 截止「11-15」「周五」「明天」· 区间「11-12~11-15」· 优先级 !P0 !P1 !P2'; el.classList.remove('on'); return; }
  const u = users().find(u => u.id === (o.assignee_id || ME.id));
  el.innerHTML = `→ <b>${esc(o.title || '（还没写标题）')}</b> · 负责 ${esc(u ? u.name : '')} · ${o.priority || 'P1'}${o.start ? ` · ${md(o.start)} 开始` : ''}${o.due ? ` · ${md(o.due)} 截止` : ''}`; el.classList.add('on');
}

/* ---------- 甘特图 ---------- */
const W = 30;
let G = null;
function ganttRange() {
  const pj = D.pj, ds = D.tasks.flatMap(t => [t.start, t.due]).filter(Boolean).sort();
  let a = pj.start || (ds[0] && ds[0] < today() ? ds[0] : today()), b = pj.end || ds[ds.length - 1] || addDays(today(), 14);
  a = addDays(a < today() || pj.start ? a : today(), -2); b = addDays(b > today() ? b : today(), 5);
  if (dd(a, b) < 27) b = addDays(a, 27);
  return [a, b];
}
function gantt() {
  const [a, b] = ganttRange(), n = dd(a, b) + 1, pj = D.pj;
  G = { a, n };
  const sch = D.tasks.filter(t => t.start || t.due), un = D.tasks.filter(t => !t.start && !t.due && t.status !== 'done');
  const groups = users().map(u => [u, sch.filter(t => t.assignee_id === u.id)]).filter(g => g[1].length);
  const noOne = sch.filter(t => !users().some(u => u.id === t.assignee_id)); if (noOne.length) groups.push([{ id: 0, name: '未分配' }, noOne]);
  const days = Array.from({ length: n }, (_, i) => addDays(a, i));
  const x = d => dd(a, d) * W;
  const ms = D.revs.filter(v => v.kind === 'named').map(v => ({ d: iso(new Date(v.created * 1000)), m: v.message, ver: v.version || '' })).filter(v => v.d >= a && v.d <= b);
  const bar = t => { const s = t.start || t.due, e = t.due || t.start;
    return `<div class="gb s-${t.status} ${late(t) ? 'is-late' : ''}" data-id="${t.id}" style="left:${x(s)}px;width:${(dd(s, e) + 1) * W - 4}px" title="#${t.id} ${esc(t.title)} · ${md(s)}–${md(e)} · ${SN[t.status]}"><i class="lz"></i><span>${esc(t.title)}</span><i class="rz"></i></div>`; };
  return `<div class="gt-h"><div class="gl"><b>按负责人</b><small>拖动色条改排期，拖两端改开始 / 截止</small></div></div>
    <div class="gt" id="gt" style="--w:${W}px">
      <div class="gt-l">${'<div class="gr hd"></div><div class="gr hd2"></div>' + groups.map(([u, ts]) => `<div class="gr grp">${av(u.name, u.id)}${esc(u.name)}<small>${ts.length}</small></div>` + ts.map(t => `<div class="gr" data-open="${t.id}"><span class="pri ${t.priority || 'P1'}">${t.priority || 'P1'}</span><span class="gn">#${t.id} ${esc(t.title)}</span></div>`).join('')).join('')}</div>
      <div class="gt-r" id="gtr"><div class="gt-c" style="width:${n * W}px">
        <div class="gbg">${days.map((d, i) => { const w = new Date(d + 'T00:00:00').getDay(); return `<i style="left:${i * W}px" class="${w === 0 || w === 6 ? 'we' : ''} ${(pj.start && d < pj.start) || (pj.end && d > pj.end) ? 'out' : ''}"></i>`; }).join('')}
          ${pj.start ? `<b class="pjl" style="left:${x(pj.start)}px" title="项目开始"></b>` : ''}${pj.end ? `<b class="pjl e" style="left:${x(pj.end) + W}px" title="项目结束"></b>` : ''}
          <b class="tdl" style="left:${x(today()) + W / 2}px" title="今天"></b></div>
        <div class="gr hd">${days.map((d, i) => i === 0 || d.endsWith('-01') ? `<span class="mo" style="left:${i * W}px">${+d.slice(5, 7)} 月</span>` : '').join('')}${ms.map(v => `<span class="ms" style="left:${x(v.d) + W / 2}px" title="大版本 ${esc(v.ver)}：${esc(v.m)}">◆ ${esc(v.m)}</span>`).join('')}</div>
        <div class="gr hd2">${days.map((d, i) => `<span class="dy ${d === today() ? 'td' : ''}" style="left:${i * W}px">${+d.slice(8)}</span>`).join('')}</div>
        ${groups.map(([u, ts]) => '<div class="gr grp"></div>' + ts.map(t => `<div class="gr">${bar(t)}</div>`).join('')).join('')}
      </div></div></div>
    ${un.length ? `<div class="gu"><b>未排期 ${un.length}</b>${un.map(t => `<span class="gu-i" data-open="${t.id}">#${t.id} ${esc(t.title)}<button class="lk" data-sched="${t.id}">排到今天起 3 天</button></span>`).join('')}</div>` : ''}
    ${!groups.length ? '<div class="empty big">还没有排期的任务：在看板上建任务时写上日期（如「11-12~11-15」），或点下面「排到今天起 3 天」。</div>' : ''}`;
}
function ganttAfter() {
  const r = $('#gtr'); if (!r || !G) return;
  r.scrollLeft = gx !== null ? gx : Math.max(0, dd(G.a, today()) * W - 160);
  r.onscroll = () => { gx = r.scrollLeft; };
}
/* 拖色条：整条 = 平移，左右两端 = 改开始 / 截止 */
root.addEventListener('pointerdown', e => {
  const b = e.target.closest('.gb'); if (!b || e.button !== 0) return;
  const t = byId(b.dataset.id); if (!t) return;
  const mode = e.target.classList.contains('lz') ? 'l' : e.target.classList.contains('rz') ? 'r' : 'm';
  const s0 = t.start || t.due, e0 = t.due || t.start, x0 = e.clientX, L = parseFloat(b.style.left), Wd = parseFloat(b.style.width);
  let k = 0; dragging = true; try { b.setPointerCapture(e.pointerId); } catch (err) {} b.classList.add('drag');
  const mv = ev => { k = Math.round((ev.clientX - x0) / W);
    if (mode === 'm') b.style.left = L + k * W + 'px';
    if (mode === 'r') b.style.width = Math.max(W - 4, Wd + k * W) + 'px';
    if (mode === 'l') { const kk = Math.min(k, dd(s0, e0)); b.style.left = L + kk * W + 'px'; b.style.width = Wd - kk * W + 'px'; }
    b.dataset.tip = mode === 'm' ? `${md(addDays(s0, k))} – ${md(addDays(e0, k))}` : mode === 'r' ? `截止 ${md(addDays(e0, Math.max(k, -dd(s0, e0))))}` : `开始 ${md(addDays(s0, Math.min(k, dd(s0, e0))))}`; };
  const up = async () => { b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); b.classList.remove('drag'); delete b.dataset.tip; dragging = false;
    if (!k) { if (mode === 'm') drawer.open(t.id); return; }
    const body = mode === 'm' ? { start: addDays(s0, k), due: addDays(e0, k) } : mode === 'r' ? { start: s0, due: addDays(e0, Math.max(k, -dd(s0, e0))) } : { start: addDays(s0, Math.min(k, dd(s0, e0))), due: e0 };
    await upd(t.id, body, `#${t.id} 排期 ${md(body.start)} – ${md(body.due)}`); };
  b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up);
});

/* ---------- 版本：大版本（自动编号 V主版本-日期-时分）+ 个人版本，单独撤回某人的修改；系统版本（每次部署自动登记） ---------- */
const KIND = { auto: '自动保存', merge: '合并保存', personal: '个人版本', revert: '撤回', restore: '恢复', named: '大版本', baseline: '基线同步' };
const viaAI = a => a ? `<span class="ai-tg" title="这次修改是外部 AI 用这个账号做的">经 AI · ${esc(a)}</span>` : '';
const bjt = t => new Date(t * 1000).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
function releases() {
  const R = D.rel || [];
  return `<section class="pc rls"><h2>系统版本<small>平台程序每部署一次自动登记一条：版本号 = SYS-日期-时分-提交号；部署前自动备份数据库，可以回滚</small></h2>
    ${R.map(r => `<div class="rl2 ${r.version === D.relCur ? 'cur' : ''}"><div class="rl2-h"><code>${esc(r.version)}</code>${r.version === D.relCur ? '<span class="cur">线上就是这一版</span>' : ''}<span class="vm">${bjt(r.deployed)} · ${esc(r.by_name || '')} 部署 · ${esc(r.branch || '')} @ ${esc(r.commit_id || '')}</span>${viaAI(r.agent)}</div>
      ${r.changes && r.changes.length ? `<ul>${r.changes.slice(0, 6).map(x => `<li>${esc(x)}</li>`).join('')}${r.changes.length > 6 ? `<li class="more">还有 ${r.changes.length - 6} 条</li>` : ''}</ul>` : ''}
      ${ME.role === 'admin' && r.version !== D.relCur ? `<div class="rl2-b">回滚到这一版：在部署机上运行 <code>./rollback.sh ${esc(r.version)}</code></div>` : ''}</div>`).join('') || '<div class="empty">还没有系统版本记录。下一次用 deploy.sh 部署后，这里会出现第一条。</div>'}</section>`;
}
function versions() {
  const major = D.revs.filter(v => v.kind === 'named');
  const mine = D.revs.filter(v => v.kind !== 'named' && (!who || v.author_id === who));
  const head = D.revs[0] ? D.revs[0].id : 0;
  return `<div class="vg">
    <section class="pc"><h2>大版本<small>整个项目的里程碑，可整体恢复</small></h2>
      ${ME.role === 'admin' ? '<form class="vf" id="vMajor"><input name="base" class="vb0" placeholder="3.0" title="主版本号，不填沿用上一次"><input name="m" placeholder="这一版是什么，例如：两键口径评审版" required><button class="cb pri">存为大版本</button></form><p class="hint">版本号自动生成：V主版本号-日期-时分（北京时间），如 V3.0-20261111-1530。</p>' : '<p class="hint">大版本由管理员存，版本号自动带日期和时间；你可以在右边存个人版本。</p>'}
      <div class="vt2">${major.map((v, i) => `<div class="mj"><i></i><div>${v.version ? `<code class="vno">${esc(v.version)}</code>` : ''}<b>${esc(v.message)}</b><small>#${v.id} · ${esc(v.author || '')} · ${bjt(v.created)}</small>${viaAI(v.agent)}${i === 0 && v.id === head ? '<span class="cur">当前就是这一版</span>' : `<button class="lk" data-restore="${v.id}">整体恢复到这一版</button>`}</div></div>`).join('') || '<div class="empty">还没有大版本。评审、对外演示前存一个。</div>'}</div></section>
    <section class="pc"><h2>个人版本与修改记录<small>每个人的每次修改都留痕；可以只撤回某个人的某一次修改</small></h2>
      <div class="fl">${[[0, '所有人'], ...users().map(u => [u.id, u.name])].map(([id, n]) => `<button data-who="${id}" class="${who === id ? 'on' : ''}">${id ? av(n, id) : ''}${esc(n)}</button>`).join('')}</div>
      <form class="vf" id="vMine"><input name="m" placeholder="存一个自己的节点，例如：待办页改完第二稿" required><button class="cb">存个人版本</button></form>
      <div class="vl2">${mine.map(v => { const can = ['auto', 'merge', 'revert', 'restore', 'baseline'].includes(v.kind);
        return `<div class="vr2 k-${v.kind}">${av(v.author, v.author_id)}<div class="vb"><div class="vh2"><b>${v.count > 1 ? `#${v.first}–${v.id}` : '#' + v.id}</b><span class="tg">${KIND[v.kind] || v.kind}</span>${v.kind === 'personal' || v.kind === 'baseline' ? `<b>${esc(v.message)}</b>` : ''}<span class="vm">${esc(v.author || '')} · ${ago(v.updated || v.created)}</span>${viaAI(v.agent)}</div>
          <div class="vs">${esc(v.summary || '')}</div>
          <div class="va">${can ? `<button class="lk" data-revert="${v.id}" data-first="${v.first || v.id}" data-who="${esc(v.author || '')}">↶ 只撤回这次修改</button>` : ''}${v.id !== head ? `<button class="lk" data-restore="${v.id}">整体恢复到这里</button>` : '<span class="cur">当前</span>'}</div></div></div>`; }).join('') || '<div class="empty">没有记录</div>'}</div></section></div>${releases()}`;
}

/* ---------- 成员：回放 + 上下文沉淀 ---------- */
const SK = { canvas: '✎', task: '☑', ai: '✦', major: '◆', personal: '◇', revert: '↶', restore: '⟲', system: '⚙', baseline: '⇣' };
function people() {
  const ts = D.tasks, last = uid => D.ctx.find(x => (x.user_id || 0) === uid);
  const cards = [{ id: 0, name: '整个项目', role: '' }, ...users()].map(u => {
    const mine = u.id ? ts.filter(t => t.assignee_id === u.id) : ts, c = last(u.id);
    return `<div class="mc ${RP.uid === u.id ? 'on' : ''}">
      <div class="mc-h">${u.id ? av(u.name, u.id, '') : '<span class="av pj">全</span>'}<div><b>${esc(u.name)}</b><small>${u.id ? (u.role === 'admin' ? '产品经理 · 管理员' : '成员') : '所有人'}</small></div></div>
      <div class="mc-s"><span>进行中 <b>${mine.filter(t => t.status === 'doing').length}</b></span><span>待验收 <b>${mine.filter(t => t.status === 'review').length}</b></span><span>已验收 <b>${mine.filter(t => t.status === 'done').length}</b></span><span class="${mine.some(late) ? 'late' : ''}">逾期 <b>${mine.filter(late).length}</b></span></div>
      <p class="mc-c">${c ? esc(c.data.summary) + `<small>${ago(c.created)} · ${c.source === 'ai' ? 'AI 沉淀' : c.source === 'manual' ? esc(c.author) + ' 手记' : '规则整理'}</small>` : '<small>还没有上下文沉淀</small>'}</p>
      <div class="mc-a"><button class="cb ${RP.uid === u.id ? 'pri' : ''}" data-rp="${u.id}">▶ 回放</button><button class="cb" data-ctx="${u.id}">沉淀上下文</button><button class="cb" data-note="${u.id}">记一笔</button></div></div>`; }).join('');
  const list = D.ctx.filter(x => (x.user_id || 0) === RP.uid);
  const sec = (k, l, d) => d[k] && d[k].length ? `<div class="cx-s"><b>${l}</b><ul>${d[k].map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>` : '';
  return `<div class="mcs">${cards}</div>
    <div class="rg"><section class="pc rp" id="rp"></section>
      <section class="pc cx"><h2>上下文沉淀<small>${esc(RP.uid ? (users().find(u => u.id === RP.uid) || {}).name || '' : '整个项目')} · 给接手的人看</small></h2>
        ${list.map(x => `<div class="cx-i"><div class="cx-h"><b>${ago(x.created)}</b><span class="tg">${x.source === 'ai' ? 'AI' : x.source === 'manual' ? '手记' : '规则'}</span><small>${x.days ? `最近 ${x.days} 天 · ` : ''}${esc(x.author || '')}</small><button class="lk" data-copy="${x.id}">复制</button></div><p>${esc(x.data.summary)}</p>${sec('done', '已完成', x.data)}${sec('doing', '进行中', x.data)}${sec('decisions', '定下的事', x.data)}${sec('risks', '风险 / 卡点', x.data)}${sec('next', '接下来', x.data)}</div>`).join('') || '<div class="empty">点上面的「沉淀上下文」：把这段时间的修改、任务流转、定下的口径整理成一份交接说明。</div>'}</section></div>`;
}
async function rpLoad(uid) {
  rpStop(); RP.uid = uid; RP.i = -1; RP.steps = [];
  render();
  try { RP.steps = (await api(`/api/replay?user_id=${uid}&days=${RP.days}`)).steps; } catch (e) { toast(e.message); }
  RP.i = RP.steps.length ? 0 : -1; rpDraw();
}
function rpDraw() {
  const el = $('#rp'); if (!el) return;
  const s = RP.steps[RP.i], name = RP.uid ? (users().find(u => u.id === RP.uid) || {}).name : '所有人';
  const det = s && s.detail ? ['add', 'chg', 'del', 'mov'].map(k => s.detail[k].length ? `<div class="rd-s"><b>${{ add: '新增', chg: '修改', del: '删除', mov: '挪了位置' }[k]}</b>${s.detail[k].slice(0, 12).map(x => k === 'del' ? `<span class="chip del">${esc(x.title)}</span>` : `<button class="chip" data-node="${esc(x.id)}" title="在画布里定位">${esc(x.title)}</button>`).join('')}${s.detail[k].length > 12 ? `<small>等 ${s.detail[k].length} 张</small>` : ''}</div>` : '').join('') : '';
  el.innerHTML = `<h2>工作回放<small>${esc(name)} · 最近 <select id="rpDays">${[1, 3, 7, 14, 30].map(d => `<option ${RP.days === d ? 'selected' : ''} value="${d}">${d} 天</option>`).join('')}</select> · ${RP.steps.length} 步</small></h2>
    <div class="rc"><button class="cb" data-rc="first" title="第一步">⏮</button><button class="cb" data-rc="prev">‹</button><button class="cb pri" data-rc="play">${RP.timer ? '❚❚ 暂停' : '▶ 播放'}</button><button class="cb" data-rc="next">›</button>
      <select id="rpSpd">${[1, 2, 4].map(v => `<option value="${v}" ${RP.speed === v ? 'selected' : ''}>${v}×</option>`).join('')}</select>
      <label class="ck"><input type="checkbox" id="rpLink" ${RP.link ? 'checked' : ''}>画布跟着定位</label>
      <span class="rpos">${RP.steps.length ? RP.i + 1 + ' / ' + RP.steps.length : ''}</span></div>
    <input type="range" id="rpBar" min="0" max="${Math.max(0, RP.steps.length - 1)}" value="${Math.max(0, RP.i)}" ${RP.steps.length ? '' : 'disabled'}>
    ${s ? `<div class="rd"><div class="rd-h"><span class="sk k-${s.kind}">${SK[s.kind] || '•'}</span><b>${esc(s.user)}</b>${viaAI(s.agent)}<small>${new Date(s.t * 1000).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</small></div>
      <p>${esc(s.text)}${s.count > 1 ? `（连续 ${s.count} 次保存）` : ''}</p>${det}${s.task_id ? `<button class="lk" data-open="${s.task_id}">打开任务 #${s.task_id}</button>` : ''}${s.rev && ['canvas', 'revert', 'restore', 'baseline'].includes(s.kind) ? `<button class="lk" data-revert="${s.rev[1]}" data-first="${s.rev[0]}" data-who="${esc(s.user)}">↶ 撤回这次修改</button>` : ''}</div>` : `<div class="empty">${RP.uid === undefined ? '' : '这段时间没有记录。换个时间范围试试。'}</div>`}
    <ol class="rl">${RP.steps.map((x, i) => `<li data-ri="${i}" class="${i === RP.i ? 'on' : ''} k-${x.kind}"><span class="sk">${SK[x.kind] || '•'}</span><small>${new Date(x.t * 1000).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</small>${RP.uid ? '' : `<b>${esc(x.user)}</b>`}<span>${esc(x.text)}${x.agent ? ' · 经 AI' : ''}</span></li>`).join('')}</ol>`;
  const on = el.querySelector('.rl li.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  if (RP.link && s && s.detail) { const f = s.detail.chg[0] || s.detail.add[0] || s.detail.mov[0]; if (f) P.post('canvas', { bc: 'focus', id: f.id }); }
}
const rpStop = () => { clearInterval(RP.timer); RP.timer = 0; };
function rpGo(i) { RP.i = Math.max(0, Math.min(RP.steps.length - 1, i)); rpDraw(); }
function rpPlay() {
  if (RP.timer) { rpStop(); return rpDraw(); }
  if (RP.i >= RP.steps.length - 1) RP.i = -1;
  RP.timer = setInterval(() => { if (RP.i >= RP.steps.length - 1) { rpStop(); return rpDraw(); } rpGo(RP.i + 1); }, 1600 / RP.speed);
  rpGo(RP.i + 1);
}

/* ---------- 后台 · 账号（只有管理员）：新建、改名、改角色、重置密码、让 TA 下线、停用 / 启用；每一步都进「账号与登录记录」 ---------- */
function admin() {
  if (ME.role !== 'admin') return '<div class="empty big">只有管理员能进后台</div>';
  const U = D.adm.users || [], on = U.filter(u => !u.disabled);
  const st = u => u.disabled ? '<span class="as off">已停用</span>' : u.must_change ? '<span class="as wait">待改密码</span>' : '<span class="as ok">正常</span>';
  const when = t => t ? ago(t) : '从没登录';
  return `<div class="adm">
    <section class="pc"><h2>新建账号<small>建好后会给一个临时密码，只显示一次；把它当面或私信给对方，对方第一次登录要改成自己的密码</small></h2>
      <form class="vf af" id="aNew" autocomplete="off"><input name="name" placeholder="显示名，例如：王小明" maxlength="20" required><input name="username" placeholder="登录名（小写拼音），例如：wangxiaoming" maxlength="32" required pattern="[a-z][a-z0-9._\-]{1,31}" title="小写字母开头，只用字母、数字和 . _ -"><select name="role"><option value="member">成员</option><option value="admin">管理员</option></select><button class="cb pri">新建账号</button></form>
      <p class="hint">管理员能：存大版本、设项目周期、验收任何任务、进后台管理账号。成员能改画布、建任务、存个人版本。</p></section>
    <section class="pc"><h2>账号<small>共 ${U.length} 个 · 在用 ${on.length} 个 · 管理员 ${on.filter(u => u.role === 'admin').length} 个</small></h2>
      <div class="atw"><table class="at"><thead><tr><th>成员</th><th>登录名</th><th>角色</th><th>状态</th><th>最近登录</th><th>登录中的设备</th><th>手上没验收的任务</th><th>操作</th></tr></thead><tbody>
      ${U.map(u => { const me = u.id === ME.id;
        return `<tr class="${u.disabled ? 'off' : ''}"><td>${av(u.name, u.id)}<b>${esc(u.name)}</b>${me ? '<span class="tg">你</span>' : ''}</td><td><code>${esc(u.username)}</code></td>
          <td><select data-arole="${u.id}" ${me || u.disabled ? 'disabled' : ''}><option value="member" ${u.role !== 'admin' ? 'selected' : ''}>成员</option><option value="admin" ${u.role === 'admin' ? 'selected' : ''}>管理员</option></select></td>
          <td>${st(u)}</td><td>${when(u.last_login)}</td><td>${u.sessions || 0}</td><td>${u.open_tasks || 0}</td>
          <td class="aa"><button class="lk" data-adm="name" data-id="${u.id}">改名</button>${me ? '' : `<button class="lk" data-adm="reset" data-id="${u.id}">重置密码</button>${u.sessions ? `<button class="lk" data-adm="logout" data-id="${u.id}">让 TA 下线</button>` : ''}<button class="lk ${u.disabled ? '' : 'danger'}" data-adm="${u.disabled ? 'enable' : 'disable'}" data-id="${u.id}">${u.disabled ? '重新启用' : '停用'}</button>`}</td></tr>`; }).join('')}
      </tbody></table></div>
      <p class="hint">不提供删除：停用后不能登录、会立刻下线，但 TA 做过的修改、任务和记录都留着，随时可以重新启用。自己的角色和账号要由另一位管理员来改；最后一位管理员不能被停用或改成成员。</p></section>
    <section class="pc"><h2>账号与登录记录<small>最近 60 条</small></h2>
      <div class="al2">${(D.adm.log || []).map(x => `<div class="ar2">${av(x.name, (U.find(u => u.name === x.name) || {}).id)}<div><b>${esc(x.name || '')}</b> ${esc(x.text)}${viaAI(x.agent)}<small>${ago(x.created)}</small></div></div>`).join('') || '<div class="empty">还没有记录</div>'}</div></section></div>`;
}
function tempModal(u, temp, title) {
  const url = location.origin + (K.B || '') + '/';
  const line = `产品协作平台 ${url}\n登录名：${u.username}\n临时密码：${temp}\n第一次登录会要求改成自己的密码。`;
  K.modal(`<h3>${esc(title)}<small>临时密码只显示这一次，关掉就看不到了</small></h3>
    <div class="tpw"><div><small>显示名</small><b>${esc(u.name)}</b></div><div><small>登录名</small><code>${esc(u.username)}</code></div><div><small>临时密码</small><code>${esc(temp)}</code></div></div>
    <p class="hint">登录地址：${esc(url)}（注意是 http）。请当面或私信发给 TA，不要发到群里。</p>
    <div class="mrow"><button class="cb pri" data-m="copy">复制给 TA 的话</button><button class="cb" data-x>好了</button></div>`, e => {
    if (!e.target.closest('[data-m="copy"]')) return;
    (navigator.clipboard ? navigator.clipboard.writeText(line) : Promise.reject()).then(() => toast('已复制'), () => prompt('复制下面这段发给 TA', line));
  });
}
async function admDo(id, body, ok) {
  try { const r = await api(`/api/admin/users/${id}`, body); if (r.temp) tempModal(r.user, r.temp, `已重置 ${r.user.name} 的密码`); else toast(ok || r.done.join('；')); await refresh(); await K.reloadUsers?.(); return r; }
  catch (e) { toast(e.message); await refresh(); }
}
function admConfirm(text, sub, go) {
  K.modal(`<h3>${esc(text)}<small>${esc(sub)}</small></h3><div class="mrow"><button class="cb pri" data-m="go">确定</button><button class="cb" data-x>取消</button></div>`, e => { if (e.target.closest('[data-m="go"]')) { K.close(); go(); } });
}
window.__pmGo = v => { if (!VIEWS.some(x => x[0] === v)) return; view = v; ls('view', v); P.tab('pm'); refresh(); };

/* ---------- 动态 ---------- */
function activity() {
  const a = D.act.filter(x => !who || x.name === (users().find(u => u.id === who) || {}).name);
  return `<section class="pc"><div class="fl">${[[0, '所有人'], ...users().map(u => [u.id, u.name])].map(([id, n]) => `<button data-who="${id}" class="${who === id ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>
    <div class="al2">${a.map(x => `<div class="ar2 ${x.kind === 'system' ? 'sys' : ''}">${x.name ? av(x.name, (users().find(u => u.name === x.name) || {}).id) : '<span class="av sy">⚙</span>'}<div><b>${esc(x.name || '系统')}</b> ${esc(x.text)}${viaAI(x.agent)}<small>${ago(x.created)}</small></div></div>`).join('') || '<div class="empty">还没有动态</div>'}</div></section>`;
}

/* ---------- 页面事件 ---------- */
root.addEventListener('click', async e => {
  const el = e.target.closest('[data-v],[data-f],[data-who],[data-a],[data-q],[data-add],[data-node],[data-open],[data-sched],[data-restore],[data-revert],[data-rp],[data-ctx],[data-note],[data-copy],[data-rc],[data-ri],[data-adm]');
  if (!el) { const tk = e.target.closest('.tk'); if (tk) drawer.open(+tk.dataset.id); return; }
  const d = el.dataset, tk = el.closest('.tk'), t = tk && byId(tk.dataset.id);
  if (d.v) { view = d.v; ls('view', view); return view === 'admin' ? refresh() : render(); }
  if (d.adm) { const u = (D.adm.users || []).find(x => x.id === +d.id); if (!u) return;
    if (d.adm === 'name') { const n = prompt(`给 ${u.name} 改一个显示名（1–20 个字，不能和别人重复）`, u.name); if (n && n.trim() && n.trim() !== u.name) admDo(u.id, { name: n.trim() }, '已改名'); return; }
    if (d.adm === 'reset') return admConfirm(`重置 ${u.name} 的密码？`, 'TA 会在所有设备上下线，用新的临时密码登录后要先改密码', () => admDo(u.id, { reset: true }));
    if (d.adm === 'logout') return admDo(u.id, { logout: true }, `已让 ${u.name} 在所有设备上下线`);
    if (d.adm === 'disable') return admConfirm(`停用 ${u.name}？`, 'TA 会立刻下线、不能再登录；做过的修改和记录都保留，随时可以重新启用', () => admDo(u.id, { disabled: true }, `已停用 ${u.name}`));
    if (d.adm === 'enable') return admDo(u.id, { disabled: false }, `已重新启用 ${u.name}`);
    return; }
  if (d.f) { filt = d.f; ls('filt', filt); return render(); }
  if (d.who !== undefined && !d.revert) { who = +d.who; return render(); }
  if (d.a === 'pj') return pjModal();
  if (d.node) { P.tab('canvas'); P.post('canvas', { bc: 'focus', id: d.node }); return; }
  if (d.open) return drawer.open(+d.open);
  if (d.add) { const i = root.querySelector('#qa input'); i.focus(); i.dataset.st = d.add; i.placeholder = `加到「${SN[d.add]}」：标题 @负责人 11-15 !P0`; return; }
  if (d.sched) return upd(+d.sched, { start: today(), due: addDays(today(), 2) }, '已排期');
  if (d.q && t) {
    if (d.q === 'assign') return assignPop(el, t);
    if (d.q === 'del') return delTask(t);
    if (d.q === 'submit') return upd(t.id, { status: 'review' }, `#${t.id} 已提交验收，等 ${t.acceptor || t.creator} 验收`);
    if (d.q === 'accept') return upd(t.id, { action: 'accept' }, `#${t.id} 验收通过`);
    if (d.q === 'reject') return rejectPop(el, t);
  }
  if (d.restore) { if (!confirm(`把整个画布恢复到 #${d.restore}？所有人之后的修改都会退回（会生成一条「恢复」记录，之后还能再恢复回来）。`)) return;
    try { const r = await api(`/api/revisions/${d.restore}/restore`, {}); K.loadCanvas(r.data, r.rev); toast(`已恢复到 #${d.restore}`); refresh(); } catch (err) { toast(err.message); } return; }
  if (d.revert) { const lbl = d.first !== d.revert ? `#${d.first}–${d.revert}` : '#' + d.revert;
    if (!confirm(`只撤回 ${d.who} 的 ${lbl} 这次修改？\n只把这次改的卡、连线退回去；之后别人又改过的卡不动，其他人的工作都保留。`)) return;
    try { await K.push(); const r = await api(`/api/revisions/${d.revert}/revert`, { first: +d.first }); K.loadCanvas(r.data, r.rev);
      toast(r.skipped.length ? `已撤回；${r.skipped.length} 张之后被改过，没动：${r.skipped.slice(0, 3).join('、')}` : '已撤回这次修改'); refresh(); }
    catch (err) { toast(err.message); } return; }
  if (d.rp !== undefined) return rpLoad(+d.rp);
  if (d.ctx !== undefined) { el.disabled = true; el.textContent = '整理中…';
    try { const r = await api('/api/contexts/generate', { user_id: +d.ctx || null, days: RP.days }); RP.uid = +d.ctx; toast(r.source === 'ai' ? 'AI 已沉淀上下文' : '已按记录整理（没用 AI）'); await refresh(); } catch (err) { toast(err.message); el.disabled = false; el.textContent = '沉淀上下文'; } return; }
  if (d.note !== undefined) return notePop(el, +d.note);
  if (d.copy) { const x = D.ctx.find(c => c.id === +d.copy); if (x) { const dt = x.data, L = (l, a) => a.length ? `\n${l}：\n` + a.map(s => '- ' + s).join('\n') : '';
      navigator.clipboard.writeText(`【${x.user || '整个项目'} · 上下文沉淀 · ${new Date(x.created * 1000).toLocaleDateString('zh-CN')}】\n${dt.summary}${L('已完成', dt.done)}${L('进行中', dt.doing)}${L('定下的事', dt.decisions)}${L('风险', dt.risks)}${L('接下来', dt.next)}`).then(() => toast('已复制'), () => toast('复制失败')); } return; }
  if (d.rc) { if (d.rc === 'play') return rpPlay(); rpStop(); return rpGo(d.rc === 'first' ? 0 : RP.i + (d.rc === 'next' ? 1 : -1)); }
  if (d.ri !== undefined) { rpStop(); return rpGo(+d.ri); }
});
root.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target;
  try {
    if (f.id === 'qa') { const inp = f.q, o = parseQuick(inp.value); if (!o.title) return toast('先写任务标题');
      const r = await api('/api/tasks', { ...o, priority: o.priority || 'P1', status: inp.dataset.st || 'todo' });
      inp.value = ''; delete inp.dataset.st; qaPreview(''); toast(`已建 #${r.id}`); await refresh(); root.querySelector('#qa input') && root.querySelector('#qa input').focus(); }
    if (f.id === 'aNew') { const r = await api('/api/admin/users', { name: f.name.value, username: f.username.value, role: f.role.value }); f.reset(); tempModal(r.user, r.temp, `已新建账号：${r.user.name}`); await refresh(); await K.reloadUsers?.(); return; }
    if (f.id === 'vMajor' || f.id === 'vMine') { await K.push(); const r = await api('/api/versions', { message: f.m.value, scope: f.id === 'vMajor' ? 'major' : 'personal', base: f.base ? f.base.value : '' }); toast(f.id === 'vMajor' ? `已存为大版本 ${r.version || ''}` : '已存个人版本'); refresh(); }
  } catch (err) { toast(err.message); }
});
root.addEventListener('input', e => {
  if (e.target.closest('#qa')) qaPreview(e.target.value);
  if (e.target.id === 'sr') { query = e.target.value; const pos = e.target.selectionStart; render(); const s = $('#sr'); s.focus(); s.setSelectionRange(pos, pos); }
  if (e.target.id === 'rpBar') { rpStop(); rpGo(+e.target.value); }
});
root.addEventListener('change', e => {
  if (e.target.id === 'rpDays') { RP.days = +e.target.value; rpLoad(RP.uid); }
  if (e.target.id === 'rpSpd') { RP.speed = +e.target.value; if (RP.timer) { rpStop(); rpPlay(); } }
  if (e.target.id === 'rpLink') RP.link = e.target.checked;
  if (e.target.dataset.arole) { const u = (D.adm.users || []).find(x => x.id === +e.target.dataset.arole), v = e.target.value;
    if (u) admConfirm(v === 'admin' ? `把 ${u.name} 设为管理员？` : `把 ${u.name} 改为成员？`, v === 'admin' ? '管理员能存大版本、设项目周期、验收任何任务、管理账号' : 'TA 将不能再进后台、存大版本', () => admDo(u.id, { role: v }));
    setTimeout(() => refresh(), 50); }
});
root.addEventListener('keydown', e => { if (e.key === 'Escape' && e.target.closest('#qa')) { e.target.value = ''; qaPreview(''); e.target.blur(); } });
/* 看板拖拽：拖到哪一列就是什么状态；拖进「已验收」= 验收通过（要有验收权） */
root.addEventListener('dragstart', e => { const tk = e.target.closest('.tk'); if (!tk) return; dragging = true; e.dataTransfer.setData('text/plain', tk.dataset.id); e.dataTransfer.effectAllowed = 'move'; tk.classList.add('drag'); });
root.addEventListener('dragend', e => { dragging = false; root.querySelectorAll('.drag,.over').forEach(x => x.classList.remove('drag', 'over')); });
root.addEventListener('dragover', e => { const c = e.target.closest('.kc4'); if (!c) return; e.preventDefault(); root.querySelectorAll('.over').forEach(x => x !== c && x.classList.remove('over')); c.classList.add('over'); });
root.addEventListener('drop', async e => {
  const c = e.target.closest('.kc4'); if (!c) return; e.preventDefault(); dragging = false;
  const t = byId(e.dataTransfer.getData('text/plain')), to = c.dataset.col; if (!t || t.status === to) return render();
  if (to === 'done') { if (t.status !== 'review') { toast('先拖到「待验收」，再由验收人验收'); return render(); } if (!canAccept(t)) { toast(`这个任务由 ${t.acceptor || t.creator} 验收`); return render(); } return upd(t.id, { action: 'accept' }, `#${t.id} 验收通过`); }
  if (t.status === 'review' && to === 'doing' && canAccept(t)) return rejectPop(c, t);
  upd(t.id, { status: to }, `#${t.id} → ${SN[to]}`);
});

/* ---------- 弹出菜单 / 撤销条 / 小弹窗 ---------- */
function pop(anchor, html, onClick) {
  let p = $('#pmPop'); if (!p) { p = document.createElement('div'); p.id = 'pmPop'; document.body.appendChild(p); }
  p.innerHTML = html; p.hidden = false;
  const r = anchor.getBoundingClientRect(); p.style.left = Math.min(innerWidth - 270, Math.max(8, r.left)) + 'px'; p.style.top = Math.min(innerHeight - p.offsetHeight - 8, r.bottom + 6) + 'px';
  p.onclick = e => onClick(e, p);
  const inp = p.querySelector('input,textarea'); if (inp) setTimeout(() => inp.focus(), 0);
  setTimeout(() => document.addEventListener('pointerdown', function off(ev) { if (!p.contains(ev.target)) { p.hidden = true; document.removeEventListener('pointerdown', off); } }), 0);
  return p;
}
function assignPop(el, t) {
  pop(el, `<b>派转 #${t.id}</b><small>${esc(t.title)}</small><input id="popWhy" placeholder="派转说明（可不填）">${users().map(u => `<button data-u="${u.id}" class="${u.id === t.assignee_id ? 'cur' : ''}">${av(u.name, u.id)}${esc(u.name)}${u.id === t.assignee_id ? '<small>当前</small>' : ''}</button>`).join('')}`, async (e, p) => {
    const b = e.target.closest('[data-u]'); if (!b || +b.dataset.u === t.assignee_id) return;
    p.hidden = true; const u = users().find(x => x.id === +b.dataset.u);
    await upd(t.id, { assignee_id: u.id, why: p.querySelector('#popWhy').value }, `#${t.id} 已派给 ${u.name}`);
  });
}
function rejectPop(el, t) {
  pop(el, `<b>打回 #${t.id}</b><small>写一句哪里没过，负责人会在任务里看到</small><textarea id="popWhy" rows="3" placeholder="例如：长按 5 秒关机的提示没出来"></textarea><div class="pr"><button data-ok class="pri">打回重做</button></div>`, async (e, p) => {
    if (!e.target.closest('[data-ok]')) return; const v = p.querySelector('#popWhy').value.trim(); if (!v) return toast('写一句原因');
    p.hidden = true; await upd(t.id, { action: 'reject', note: v }, `#${t.id} 已打回`);
  });
}
function notePop(el, uid) {
  const n = uid ? (users().find(u => u.id === uid) || {}).name : '整个项目';
  pop(el, `<b>给「${esc(n)}」记一笔上下文</b><small>定下的口径、交接要点、别人需要知道的事</small><textarea id="popWhy" rows="4"></textarea><div class="pr"><button data-ok class="pri">记下</button></div>`, async (e, p) => {
    if (!e.target.closest('[data-ok]')) return; const v = p.querySelector('#popWhy').value.trim(); if (!v) return;
    p.hidden = true; try { await api('/api/contexts', { user_id: uid || null, text: v }); RP.uid = uid; toast('已记下'); refresh(); } catch (err) { toast(err.message); }
  });
}
let undoT = 0;
async function delTask(t) {
  try { await api(`/api/tasks/${t.id}`, { delete: true }); } catch (e) { return toast(e.message); }
  if (drawerId === t.id) drawer.close();
  await refresh();
  let u = $('#pmUndo'); if (!u) { u = document.createElement('div'); u.id = 'pmUndo'; document.body.appendChild(u); }
  u.innerHTML = `已删除 #${t.id}「${esc(t.title.slice(0, 18))}」<button>撤销</button>`; u.classList.add('on');
  u.querySelector('button').onclick = async () => { u.classList.remove('on'); await upd(t.id, { undelete: true }, '已恢复'); };
  clearTimeout(undoT); undoT = setTimeout(() => u.classList.remove('on'), 7000);
}
function pjModal() {
  const pj = D.pj;
  const m = K.modal(`<h3>项目设置<small>周期会画在甘特图上，助手也按它算进度</small></h3>
    <label>项目名<input id="pjN" value="${esc(pj.name)}"></label><label>目标<input id="pjG" value="${esc(pj.goal)}"></label>
    <div class="two"><label>开始日期<input type="date" id="pjS" value="${esc(pj.start)}"></label><label>结束日期<input type="date" id="pjE" value="${esc(pj.end)}"></label></div>
    <div class="err" id="pjErr"></div><div class="mrow"><button class="cb pri" data-m="save">保存</button></div>`, async e => {
    if (!e.target.closest('[data-m="save"]')) return;
    const s = $('#pjS').value, en = $('#pjE').value; if (s && en && s > en) { $('#pjErr').textContent = '开始日期不能晚于结束日期'; return; }
    try { await api('/api/project', { name: $('#pjN').value, goal: $('#pjG').value, start: s, end: en }); K.close(); toast('项目周期已更新'); refresh(); } catch (err) { $('#pjErr').textContent = err.message; }
  });
  return m;
}

/* ---------- 任务详情抽屉 ---------- */
const drawer = {
  el: null,
  async open(id) { drawerId = id; if (!this.el) { this.el = document.createElement('aside'); this.el.id = 'pmDr'; document.body.appendChild(this.el); this.bind(); } this.el.hidden = false; await this.draw(); },
  close() { drawerId = 0; if (this.el) this.el.hidden = true; },
  async draw() {
    const t = byId(drawerId); if (!t) return this.close();
    if (this.el.contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) return;
    let ev = []; try { ev = (await api(`/api/tasks/${t.id}/events`)).events; } catch (e) {}
    const sel = (f, opts, cur) => `<select data-f="${f}">${opts.map(([v, l, dis]) => `<option value="${esc(v)}" ${String(v) === String(cur ?? '') ? 'selected' : ''} ${dis ? 'disabled' : ''}>${esc(l)}</option>`).join('')}</select>`;
    const uo = users().map(u => [u.id, u.name]);
    const EV = { create: '＋', status: '→', assign: '⇄', accept: '✓', reject: '✗', comment: '💬', plan: '▦', edit: '✎', delete: '×', restore: '↺' };
    this.el.innerHTML = `<div class="dr-h"><span class="tid">#${t.id}</span><span class="st s-${t.status}">${SN[t.status]}</span>${t.rework ? `<span class="rw">返工 ${t.rework}</span>` : ''}<button class="dr-x" data-x title="关闭（Esc）">×</button></div>
      <textarea class="dr-t" data-f="title" rows="2">${esc(t.title)}</textarea>
      ${t.status === 'review' ? `<div class="dr-acc">${canAccept(t) ? `<b>等你验收</b><textarea id="drAccN" rows="2" placeholder="验收意见（打回时必填）"></textarea><div><button class="cb ok" data-act="accept">✓ 验收通过</button><button class="cb" data-act="reject">打回重做</button></div>` : `<b>待 ${esc(t.acceptor || t.creator)} 验收</b>`}</div>`
        : t.status === 'doing' ? `<div class="dr-acc soft"><span>做完了？</span><button class="cb pri" data-act="submit">提交验收 →</button></div>` : ''}
      <div class="dr-g">
        <label>状态</label>${sel('status', ST.map(([k, l]) => [k, l, k === 'done' && t.status !== 'done']), t.status)}
        <label>优先级</label>${sel('priority', [['P0', 'P0 · 必须'], ['P1', 'P1 · 应该'], ['P2', 'P2 · 可以']], t.priority || 'P1')}
        <label>负责人</label><div class="dr-as">${sel('assignee_id', uo, t.assignee_id)}<input id="drWhy" placeholder="派转说明（改负责人时带上）"></div>
        <label>验收人</label>${sel('accept_by', [['', `默认：${t.creator || '建任务的人'}`], ...uo], t.accept_by)}
        <label>开始</label><input type="date" data-f="start" value="${esc(t.start || '')}">
        <label>截止</label><input type="date" data-f="due" value="${esc(t.due || '')}" class="${late(t) ? 'late' : ''}">
        <label>画布卡</label>${sel('node_id', [['', '不关联'], ...nodes().map(n => [n.id, `${n.pri || ''} ${n.title}`])], t.node_id)}
      </div>
      ${t.node_id ? `<button class="lk" data-node="${esc(t.node_id)}">▣ 在画布里打开「${esc(nodeName(t.node_id))}」</button>` : ''}
      <label class="dr-l">描述 / 验收标准</label><textarea class="dr-n" data-f="note" rows="4" placeholder="写清楚做到什么算完成，验收人照这个验">${esc(t.note || '')}</textarea>
      <label class="dr-l">记录与评论</label>
      <div class="dr-ev">${ev.map(x => `<div class="ev k-${x.kind}"><span>${EV[x.kind] || '•'}</span><div><b>${esc(x.name || '')}</b> ${esc(x.text)}<small>${ago(x.created)}</small></div></div>`).join('')}</div>
      <form class="dr-c" id="drC"><input name="c" placeholder="写评论，回车发送" autocomplete="off"><button class="cb">发送</button></form>
      <div class="dr-f"><small>${esc(t.creator || '')} 建于 ${ago(t.created)}</small><button class="lk danger" data-act="del">删除任务</button></div>`;
  },
  bind() {
    const el = this.el;
    el.addEventListener('click', async e => {
      if (e.target.closest('[data-x]')) return this.close();
      const n = e.target.closest('[data-node]'); if (n) { P.tab('canvas'); P.post('canvas', { bc: 'focus', id: n.dataset.node }); return; }
      const a = e.target.closest('[data-act]')?.dataset.act, t = byId(drawerId); if (!a || !t) return;
      if (a === 'del') return delTask(t);
      if (a === 'submit') return upd(t.id, { status: 'review' }, '已提交验收');
      const note = (el.querySelector('#drAccN') || {}).value || '';
      if (a === 'reject' && !note.trim()) { toast('打回要写一句原因'); el.querySelector('#drAccN').focus(); return; }
      upd(t.id, { action: a, note }, a === 'accept' ? '验收通过' : '已打回');
    });
    el.addEventListener('change', e => {
      const f = e.target.dataset.f, t = byId(drawerId); if (!f || !t || f === 'title' || f === 'note') return;
      const body = { [f]: e.target.value || null }; if (f === 'assignee_id') body.why = el.querySelector('#drWhy').value;
      upd(t.id, body);
    });
    el.addEventListener('focusout', e => {
      const f = e.target.dataset.f, t = byId(drawerId); if (!t || (f !== 'title' && f !== 'note')) return;
      const v = e.target.value.trim(); if (f === 'title' && !v) return; if (v !== (t[f] || '')) upd(t.id, { [f]: v });
    });
    el.addEventListener('keydown', e => { if (e.key === 'Escape') this.close(); if (e.key === 'Enter' && !e.shiftKey && e.target.dataset.f === 'title') { e.preventDefault(); e.target.blur(); } });
    el.addEventListener('submit', async e => { e.preventDefault(); const v = e.target.c.value.trim(), t = byId(drawerId); if (!v || !t) return; e.target.c.value = ''; await upd(t.id, { comment: v }); });
  },
};
document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawerId && !$('#pmDr').contains(document.activeElement)) drawer.close(); });

/* ---------- 右下角「项目助手」悬浮窗：我的情况 + 依据项目数据问答 ---------- */
const fab = {
  el: null, open: ls('fab') === '1', hist: (() => { try { return JSON.parse(sessionStorage.getItem('backclip3.pm.chat') || '[]'); } catch (e) { return []; } })(), busy: false,
  init() {
    const el = this.el = document.createElement('div'); el.id = 'pmFab'; document.body.appendChild(el);
    el.addEventListener('click', e => this.click(e)); el.addEventListener('submit', e => { e.preventDefault(); this.ask(e.target.q.value); });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && e.target.name === 'q') { e.preventDefault(); this.ask(e.target.value); } });
    const pos = ls('fabpos'); if (pos) { const [r, b] = pos.split(','); el.style.right = r + 'px'; el.style.bottom = b + 'px'; }
    el.addEventListener('pointerdown', e => { const h = e.target.closest('.as-h'); if (!h || e.target.closest('button')) return;
      const sx = e.clientX, sy = e.clientY, r0 = parseFloat(getComputedStyle(el).right), b0 = parseFloat(getComputedStyle(el).bottom); try { h.setPointerCapture(e.pointerId); } catch (err) {}
      const mv = ev => { el.style.right = Math.max(8, Math.min(innerWidth - 120, r0 - (ev.clientX - sx))) + 'px'; el.style.bottom = Math.max(8, Math.min(innerHeight - 80, b0 - (ev.clientY - sy))) + 'px'; };
      const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); ls('fabpos', parseFloat(el.style.right) + ',' + parseFloat(el.style.bottom)); };
      h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); });
    this.draw();
  },
  stats() {
    const ts = D.tasks, mine = ts.filter(t => t.assignee_id === ME.id && t.status !== 'done');
    return { mine, doing: mine.filter(t => t.status === 'doing'), acc: ts.filter(t => t.status === 'review' && canAccept(t)), late: mine.filter(late),
      soon: mine.filter(t => t.due && !late(t) && dd(today(), t.due) <= 2) };
  },
  draw() {
    if (!this.el) return;
    this.el.hidden = root.hidden;
    const s = this.stats(), badge = s.acc.length + s.late.length + s.soon.length;
    if (!this.open) { this.el.className = 'mini'; this.el.innerHTML = `<button class="as-b" data-t="open">✦ 项目助手${badge ? `<i>${badge}</i>` : ''}</button>`; return; }
    if (this.el.contains(document.activeElement) && document.activeElement.name === 'q' && this.el.querySelector('.as-log')) { this.drawTop(s); return; }
    const other = users().find(u => u.id !== ME.id);
    const sug = this.hist.length ? (this.hist[this.hist.length - 1].suggest || []) : ['我今天该先做什么？', '项目现在有哪些风险和卡点？', '离项目结束还差哪些任务？', other ? `${other.name}最近在做什么？` : '最近谁改了画布？'];
    this.el.className = 'big';
    this.el.innerHTML = `<div class="as-h" title="拖动可以挪位置"><b>✦ 项目助手</b><small>${CFG_AI ? '依据项目实时数据回答' : '服务器没配 AI，只显示任务情况'}</small><button data-t="clear" title="清空对话">清空</button><button data-t="close" title="收起">—</button></div>
      <div class="as-top"></div>
      <div class="as-log">${this.hist.map(h => `<div class="q">${esc(h.q)}</div><div class="a">${h.err ? `<span class="er">${esc(h.err)}</span>` : mdl(h.a)}</div>`).join('') || `<div class="a hi">你好，${esc(ME.name)}。我能看到所有任务、排期、验收状态、每个人的修改记录和上下文沉淀，可以直接问。</div>`}${this.busy ? '<div class="a dots"><i></i><i></i><i></i></div>' : ''}</div>
      ${CFG_AI ? `<div class="as-sg">${sug.map(q => `<button data-sg="${esc(q)}">${esc(q)}</button>`).join('')}</div>
      <form class="as-in"><textarea name="q" rows="1" placeholder="问项目，例如：#12 卡在哪了？" ${this.busy ? 'disabled' : ''}></textarea><button class="cb pri" ${this.busy ? 'disabled' : ''}>问</button></form>` : ''}`;
    this.drawTop(s);
    const log = this.el.querySelector('.as-log'); log.scrollTop = log.scrollHeight;
  },
  drawTop(s) {
    const top = this.el.querySelector('.as-top'); if (!top) return;
    const it = t => `<div class="as-t" data-open="${t.id}"><span class="pri ${t.priority || 'P1'}">${t.priority || 'P1'}</span><span class="nm">#${t.id} ${esc(t.title)}</span><span class="st s-${t.status}">${SN[t.status]}</span>${t.due ? `<small class="${late(t) ? 'late' : ''}">${md(t.due)}</small>` : ''}</div>`;
    const list = [...s.acc, ...s.mine.filter(t => !s.acc.includes(t)).sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : 1)].slice(0, 5);
    top.innerHTML = `<div class="as-c"><button data-fl="mine">我负责 <b>${s.mine.length}</b></button><button data-fl="acc" class="${s.acc.length ? 'hot' : ''}">待我验收 <b>${s.acc.length}</b></button><button data-fl="late" class="${s.late.length ? 'hot' : ''}">逾期 <b>${s.late.length}</b></button><button data-fl="mine">两天内到期 <b>${s.soon.length}</b></button></div>${list.map(it).join('')}`;
  },
  click(e) {
    const b = e.target.closest('[data-t],[data-fl],[data-sg],[data-open],[data-task]'); if (!b) return;
    const d = b.dataset;
    if (d.t === 'open' || d.t === 'close') { this.open = d.t === 'open'; ls('fab', this.open ? '1' : '0'); return this.draw(); }
    if (d.t === 'clear') { this.hist = []; this.save(); return this.draw(); }
    if (d.fl) { filt = d.fl; ls('filt', filt); view = 'board'; ls('view', view); return render(); }
    if (d.sg) return this.ask(d.sg);
    if (d.open || d.task) return drawer.open(+(d.open || d.task));
  },
  save() { try { sessionStorage.setItem('backclip3.pm.chat', JSON.stringify(this.hist.slice(-20))); } catch (e) {} },
  async ask(q) {
    q = (q || '').trim(); if (!q || this.busy) return;
    const h = { q }; this.hist.push(h); this.busy = true; this.draw();
    try { const r = await api('/api/assistant', { question: q, history: this.hist.slice(0, -1).filter(x => x.a).slice(-6).map(x => ({ q: x.q, a: x.a })) }); h.a = r.answer; h.suggest = r.suggest; }
    catch (e) { h.err = e.message; }
    this.busy = false; this.save(); this.draw();
    const i = this.el.querySelector('textarea[name=q]'); if (i) i.focus();
  },
};
const CFG_AI = !!(window.BACKCLIP_SERVER || {}).ai;
/* 回答里的「- 列点」「**粗体**」「#12」做一点排版；#编号点了打开任务 */
function mdl(s) {
  const lines = esc(s || '').split('\n'); let out = '', ul = false;
  for (const l of lines) {
    const li = l.match(/^\s*[-•·*]\s+(.*)$/) || l.match(/^\s*\d+[.、]\s+(.*)$/);
    if (li) { if (!ul) { out += '<ul>'; ul = true; } out += `<li>${li[1]}</li>`; continue; }
    if (ul) { out += '</ul>'; ul = false; }
    if (l.trim()) out += `<p>${l}</p>`;
  }
  if (ul) out += '</ul>';
  return out.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(?<![&\w])#(\d{1,5})(?!\d)/g, (m, n) => byId(n) ? `<button class="tl" data-task="${n}">#${n}</button>` : m);
}

/* ---------- 对外接口（collab.js 调用） ---------- */
new MutationObserver(() => { if (fab.el) fab.draw(); if (root.hidden) { rpStop(); } }).observe(root, { attributes: true, attributeFilter: ['hidden'] });
window.__pm = {
  async draw() { try { await load(); } catch (e) { toast(e.message); } render(); fab.draw(); },
  async tick(open) { if (!open || busy()) return; try { if (await load()) { render(); if (drawerId) drawer.draw(); } fab.draw(); } catch (e) {} },
  async boot() { if (!fab.el) fab.init(); if (!root.hidden) await this.draw(); else { try { await load(); } catch (e) {} fab.draw(); } },
};
})();

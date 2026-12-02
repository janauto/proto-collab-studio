/* ============ 协作（只在协作服务上运行时启用）：同步画布、在线与跟随、项目管理、账号 ============ */
(() => {
'use strict';
const CFG = window.BACKCLIP_SERVER; if (!CFG) return;
const P = window.__pack, $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ME = CFG.user, B = CFG.base || '';   // B：挂在反向代理子路径下时的前缀（如 /backclip）
const PROD = CFG.product || { id: 1, name: 'PISEN Next MVP', kind: 'pisen-mvp' }, PID = PROD.id;   // 当前产品：每个接口请求都带上，服务器按它分开画布、任务和版本
const api = async (path, body, method) => {
  const r = await fetch(B + path, { method: method || (body ? 'POST' : 'GET'), headers: Object.assign({ 'X-Backclip-Product': String(PID) }, body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' });
  if (r.status === 401) { location.href = B + '/login'; throw new Error('请先登录'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d.error || ('HTTP ' + r.status)); e.data = d; throw e; }
  return d;
};
const ago = t => { const s = Math.max(0, Date.now() / 1000 - t); return s < 60 ? '刚刚' : s < 3600 ? Math.floor(s / 60) + ' 分钟前' : s < 86400 ? Math.floor(s / 3600) + ' 小时前' : new Date(t * 1000).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }); };
const initial = n => (n || '?').slice(-2);
let users = [], online = [], follow = null, myScene = '', mySceneId = '', sceneAt = 0, lastFollowAt = 0;

/* ---------- 顶栏：在线头像、跟随、我的账号 ---------- */
$('#tabPM').hidden = false;
$('#tip').hidden = true;
const bar = $('#collab');
function drawBar() {
  const others = online.filter(o => o.id !== ME.id);
  bar.innerHTML = `<div class="who">${online.map(o => `<span class="av ${o.id === ME.id ? 'me' : ''} ${follow === o.id ? 'fol' : ''}" title="${esc(o.name)} · ${o.tab === 'canvas' ? '在画布' : o.tab === 'pm' ? '在项目' : '在原型'}${o.scene ? ' · ' + esc(o.scene) : ''}" data-fol="${o.id}">${esc(initial(o.name))}</span>`).join('')}</div>
    <span class="sync" id="syncSt">${esc(syncText)}</span>
    ${others.length ? `<button class="cb ${follow ? 'on' : ''}" id="bFol">${follow ? '跟随中：' + esc((online.find(o => o.id === follow) || {}).name || '') + ' ×' : '跟随演示'}</button>` : ''}
    <button class="cb" id="bMe">${esc(ME.name)} ▾</button>`;
}
bar.addEventListener('click', e => {
  const f = e.target.closest('[data-fol]'); if (f && +f.dataset.fol !== ME.id) { setFollow(+f.dataset.fol); return; }
  if (e.target.closest('#bFol')) { if (follow) setFollow(null); else { const o = online.find(x => x.id !== ME.id); if (o) setFollow(o.id); } return; }
  if (e.target.closest('#bMe')) return menu();
});
function setFollow(id) { follow = id; lastFollowAt = 0; drawBar(); toast(id ? `跟随 ${(online.find(o => o.id === id) || {}).name}：对方在原型里切场景，你这边一起切` : '已停止跟随'); }
function menu() {
  modal(`<h3>${esc(ME.name)}<small>${ME.role === 'admin' ? '管理员' : '成员'} · ${esc(ME.username)}</small></h3>
    <div class="mrow"><button class="cb pri" data-m="prod">切换产品 / 新建产品</button><button class="cb" data-m="mcp">AI 接入（MCP）</button></div>
    <div class="mrow"><button class="cb" data-m="pw">修改密码</button>${ME.role === 'admin' ? '<button class="cb" data-m="users">后台管理</button>' : ''}<button class="cb" data-m="out">退出登录</button></div>`, e => {
    const m = e.target.closest('[data-m]')?.dataset.m;
    if (m === 'prod') productsModal();
    if (m === 'mcp') mcpModal();
    if (m === 'pw') pwModal(false);
    if (m === 'users') { close(); if (window.__pmGo) window.__pmGo('admin'); else usersModal(); }
    if (m === 'out') api('/api/logout', {}).finally(() => location.href = B + '/login');
  });
}

/* ---------- 多产品：切换、新建（空白 / 复制骨架 / 导入）、导出模板或产品包、归档 ---------- */
const pn = $('#pname');
if (pn) { pn.classList.add('pn'); pn.title = '切换产品 · 新建产品 · 导出模板'; pn.setAttribute('role', 'button'); pn.tabIndex = 0; pn.insertAdjacentHTML('beforeend', '<small>切换 ▾</small>');
  pn.addEventListener('click', () => productsModal()); pn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); productsModal(); } }); }
document.addEventListener('click', e => { if (e.target.closest('[data-switch-product]')) productsModal(); });
const stampNow = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`; };
const fileSafe = s => String(s || '产品').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40);
function saveFile(name, obj) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); }
const OPTS = [['content', '卡片说明（为什么 / 怎么做 / 最小版本 / 风险）', true], ['eval', '优先级和评估（不带就全部重置为待定）', false], ['tasks', '任务清单（全部重置为待办，交给新建的人）', false],
  ['screens', '屏幕（背夹屏的版型和 AI 画的屏）', false], ['notes', '便签', false], ['free', '自由节点', false]];
const optsHTML = (pre, extra) => `<div class="np-opts">${OPTS.concat(extra || []).map(([k, t, on]) => `<label class="ck"><input type="checkbox" data-o="${k}" ${on ? 'checked' : ''}> ${esc(t)}</label>`).join('')}
  <label>把这个名字换成 {产品}<input id="${pre}Token" maxlength="40"></label></div>`;
const readOpts = box => { const o = {}; box.querySelectorAll('[data-o]').forEach(x => { o[x.dataset.o] = x.checked; }); return o; };
async function productsModal() {
  let d; try { d = await api('/api/products'); } catch (e) { toast('取不到产品列表：' + e.message); return; }
  const list = d.products;
  modal(`<div class="wide"><h3>切换产品<small>每个产品是一个独立的项目：画布、任务、版本和动态各自分开；账号大家共用</small></h3>
    <div class="pl">${list.map(p => `<div class="prow ${p.id === PID ? 'cur' : ''}"><div><b>${esc(p.name)}</b><small>${p.kind === 'backclip' ? '两键原型 + 画布 · ' : p.kind === 'pisen-mvp' ? 'MVP 原型 + 画布 · ' : ''}${p.cards} 张卡 · ${p.tasks} 个任务${p.open ? `（${p.open} 个未验收）` : ''} · ${ago(p.updated)}${p.source && p.source.label && p.kind !== 'backclip' ? ' · ' + esc(p.source.label) : ''}</small></div>
      ${p.id === PID ? '<span class="tagc">当前</span>' : `<button class="cb" data-open="${p.id}">打开</button>`}</div>`).join('')}</div>
    <div class="mrow"><button class="cb pri" data-m="new">＋ 新建产品</button><button class="cb" data-m="export">导出当前产品…</button>${ME.role === 'admin' && PID !== 1 ? '<button class="cb" data-m="archive">归档当前产品</button>' : ''}</div></div>`, async e => {
    const o = e.target.closest('[data-open]'); if (o) { location.href = B + '/?p=' + o.dataset.open; return; }
    const m = e.target.closest('[data-m]')?.dataset.m;
    if (m === 'new') newProductModal(list);
    if (m === 'export') exportModal(list.find(p => p.id === PID) || { id: PID, name: PROD.name, token: PROD.name });
    if (m === 'archive' && confirm(`归档「${PROD.name}」？数据都留着，管理员以后可以取消归档；归档后列表里不再显示。`)) {
      try { await api('/api/products/' + PID, { archived: true }); location.href = B + '/?p=1'; } catch (err) { toast(err.message); }
    }
  });
}
function newProductModal(list) {
  const cur = list.find(p => p.id === PID) || list[0];
  const m = modal(`<div class="wide"><h3>新建产品<small>新产品有自己的画布、任务和版本；不带两键原型（那是磁吸背夹专属的）</small></h3>
    <label>产品名称<input id="npName" maxlength="40" placeholder="如：AI 录音卡片" autocomplete="off"></label>
    <label>一句话说明（可选，写进画布中心卡和项目目标）<input id="npBrief" maxlength="200" placeholder="给谁用、解决什么问题" autocomplete="off"></label>
    <div class="np-src">
      <label class="rd"><input type="radio" name="npSrc" value="blank" checked><span><b>空白框架</b><small>定位与用户 · 核心交互 · 核心功能 · 加分功能 · 待拍板 · 约束与里程碑，每区一张起步卡</small></span></label>
      <label class="rd"><input type="radio" name="npSrc" value="clone"><span><b>复制一个产品的骨架</b><small>分区和卡片照搬，名字换成新产品名；原型场景关联不带过去</small>
        <select id="npFrom">${list.map(p => `<option value="${p.id}" ${p.id === cur.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></span></label>
      <div id="npOpts" hidden>${optsHTML('np')}</div>
      <label class="rd"><input type="radio" name="npSrc" value="file"><span><b>导入模板 / 产品包</b><small>别人导出的产品模板、完整产品包，或画布菜单「导出画布（JSON）」的文件</small>
        <input type="file" id="npFile" accept=".json,application/json"></span></label>
    </div>
    <label>原型（可选）<select id="npProto"><option value="">不带原型：只有画布和项目</option><option value="pisen-mvp">PISEN Next MVP 双端原型（背夹 + iPhone）</option></select></label>
    <div class="err" id="npErr"></div>
    <div class="mrow"><button class="cb pri" data-m="create">新建并打开</button></div></div>`, async e => {
    if (!e.target.closest('[data-m="create"]')) return;
    const err = $('#npErr'), name = $('#npName').value.trim(), src = m.querySelector('[name="npSrc"]:checked').value;
    if (!name) { err.textContent = '给新产品起个名字'; $('#npName').focus(); return; }
    const body = { name, brief: $('#npBrief').value.trim(), goal: $('#npBrief').value.trim(), source: { type: src }, proto: $('#npProto').value || undefined };
    if (src === 'clone') body.source = { type: 'clone', pid: +$('#npFrom').value, opts: { ...readOpts($('#npOpts')), token: $('#npToken').value.trim() } };
    if (src === 'file') {
      const f = $('#npFile').files[0]; if (!f) { err.textContent = '选一个 .json 文件'; return; }
      try { body.source = { type: 'file', data: JSON.parse(await f.text()) }; } catch (x) { err.textContent = '这个文件不是 JSON'; return; }
    }
    err.textContent = '正在建…';
    try { const r = await api('/api/products', body); toast(`已新建「${r.name}」：${r.cards} 张卡片${r.tasks ? '、' + r.tasks + ' 个任务' : ''}`); location.href = B + '/?p=' + r.id; }
    catch (x) { err.textContent = x.message; }
  });
  const syncSrc = () => { const v = m.querySelector('[name="npSrc"]:checked').value; $('#npOpts').hidden = v !== 'clone'; };
  const syncTok = () => { const p = list.find(x => x.id === +$('#npFrom').value); $('#npToken').value = p ? p.token || p.name : ''; };
  m.querySelectorAll('[name="npSrc"]').forEach(r => r.addEventListener('change', syncSrc));
  $('#npFrom').addEventListener('change', () => { m.querySelector('[value="clone"]').checked = true; syncSrc(); syncTok(); });
  $('#npFile').addEventListener('change', async () => {
    m.querySelector('[value="file"]').checked = true; syncSrc();
    try { const j = JSON.parse(await $('#npFile').files[0].text()); const nm = j.kind === 'package' ? j.project && j.project.name : ''; if (nm && !$('#npName').value) $('#npName').value = nm;
      $('#npErr').textContent = j.app === 'backclip3-product' ? (j.kind === 'package' ? `产品包「${j.from || ''}」` : `模板「${(j.template && j.template.name) || ''}」`) + ` · ${((j.canvas && j.canvas.items) || []).length} 张卡片` + (j.tasks && j.tasks.length ? ` · ${j.tasks.length} 个任务` : '') : Array.isArray(j.items) ? `画布 JSON · ${j.items.length} 张卡片` : '认不出这个文件';
    } catch (x) { $('#npErr').textContent = '这个文件不是 JSON'; }
  });
  syncTok(); $('#npName').focus();
}
function exportModal(p) {
  const m = modal(`<div class="wide"><h3>导出「${esc(p.name)}」<small>导出的是一个 .json 文件；在「新建产品 → 导入模板 / 产品包」里用</small></h3>
    <div class="np-src">
      <label class="rd"><input type="radio" name="xm" value="template" checked><span><b>产品模板</b><small>给下一个产品复用：去掉原型场景关联，产品名换成 {产品}，内容按需带</small></span></label>
      <div id="xOpts"><label>模板名称<input id="xName" maxlength="40" value="${esc(p.token || p.name)} 的骨架"></label><label>一句话说明<input id="xDesc" maxlength="200" placeholder="适合什么产品、有几支"></label>
        ${optsHTML('x', [['goal', '项目目标', false]])}</div>
      <label class="rd"><input type="radio" name="xm" value="package"><span><b>完整产品包</b><small>画布、项目设置、任务原样打包：备份，或搬到另一台服务器</small></span></label>
    </div>
    <div class="err" id="xErr"></div><div class="mrow"><button class="cb pri" data-m="go">导出</button></div></div>`, async e => {
    if (!e.target.closest('[data-m="go"]')) return;
    const mode = m.querySelector('[name="xm"]:checked').value, q = new URLSearchParams({ mode });
    if (mode === 'template') { const o = readOpts($('#xOpts')); for (const k in o) q.set(k, o[k] ? '1' : '0'); q.set('token', $('#xToken').value.trim()); q.set('tname', $('#xName').value.trim()); q.set('tdesc', $('#xDesc').value.trim()); }
    try {
      const d = await api(`/api/products/${p.id}/export?` + q);
      saveFile(`${fileSafe(mode === 'template' ? d.template.name : p.name)}_${mode === 'template' ? '模板' : '产品包'}_${stampNow()}.json`, d);
      close(); toast(mode === 'template' ? `模板已导出：${d.canvas.items.length} 张卡片${d.tasks.length ? '、' + d.tasks.length + ' 个任务' : ''}` : '完整产品包已导出');
    } catch (x) { $('#xErr').textContent = x.message; }
  });
  $('#xToken').value = p.token || p.name;
  m.querySelectorAll('[name="xm"]').forEach(r => r.addEventListener('change', () => { $('#xOpts').hidden = m.querySelector('[name="xm"]:checked').value !== 'template'; }));
}

/* ---------- AI 接入（MCP，借鉴 EasyDraw）：生成令牌 → 复制一行命令给 Claude Code；令牌随时停用 ---------- */
async function mcpModal(fresh) {
  let d; try { d = await api('/api/tokens'); } catch (e) { toast(e.message); return; }
  const url = location.origin + B + '/mcp';
  const cmd = t => `claude mcp add --transport http backclip ${url} --header "Authorization: Bearer ${t}" --header "X-Backclip-Product: ${PID}"`;
  const live = d.tokens.filter(t => !t.revoked);
  const m = modal(`<div class="wide"><h3>AI 接入（MCP）<small>让 Claude Code 等外部 AI 直接读写这个平台的画布、原型草图和任务。它代表你在改，每次修改都标「经 AI · 名字」，可以在「项目 → 版本」里单独撤回</small></h3>
    ${fresh ? `<div class="mcp-new"><b>令牌只显示这一次</b>，已经填进下面的命令里。复制后在终端运行，再在 Claude Code 里说「看一下 ${esc(PROD.name)} 的画布」。
      <pre id="mcpCmd">${esc(cmd(fresh.token))}</pre><div class="mrow"><button class="cb pri" data-m="copy">复制命令</button><button class="cb" data-m="copytok">只复制令牌</button></div>
      <small>Codex 等只支持本机 MCP 的工具：用仓库里的 <code>tools/backclip_mcp_stdio.py</code> 转一下，环境变量 <code>BACKCLIP_URL=${esc(url)}</code>、<code>BACKCLIP_TOKEN</code>、<code>BACKCLIP_PRODUCT=${PID}</code>。</small></div>` : ''}
    <label>给这个令牌起个名字（会显示在留痕里）<input id="mcpName" maxlength="40" value="Claude Code"></label>
    <div class="mrow"><button class="cb ${fresh ? '' : 'pri'}" data-m="gen">生成令牌</button></div>
    <div class="pl">${d.tokens.length ? d.tokens.map(t => `<div class="prow"><div><b>${esc(t.name)}</b><small>${ME.role === 'admin' && t.user_id !== ME.id ? esc(t.owner) + ' 的 · ' : ''}${ago(t.created)} 生成 · ${t.last ? '最近用过 ' + ago(t.last) : '还没用过'}${t.revoked ? ' · 已停用' : ''}</small></div>${t.revoked ? '' : `<button class="cb" data-rv="${t.id}">停用</button>`}</div>`).join('') : '<small style="color:var(--ink3)">还没有令牌</small>'}</div>
    <div class="err" id="mcpErr"></div></div>`, async e => {
    const x = e.target.closest('[data-m],[data-rv]'); if (!x) return;
    if (x.dataset.rv) { if (!confirm('停用后用这个令牌的 AI 立刻连不上；它之前做的修改都还在。停用？')) return; try { await api(`/api/tokens/${x.dataset.rv}/revoke`, {}); mcpModal(); } catch (err) { $('#mcpErr').textContent = err.message; } return; }
    const k = x.dataset.m;
    if (k === 'gen') { try { const r = await api('/api/tokens', { name: $('#mcpName').value.trim() || 'Claude Code' }); mcpModal(r); } catch (err) { $('#mcpErr').textContent = err.message; } }
    if ((k === 'copy' || k === 'copytok') && fresh) { try { await navigator.clipboard.writeText(k === 'copy' ? cmd(fresh.token) : fresh.token); toast(k === 'copy' ? '命令已复制，粘到终端运行' : '令牌已复制'); } catch (err) { toast('浏览器不让写剪贴板，手动选中复制'); } }
  });
  return m;
}

/* ---------- 弹窗与提示 ---------- */
function modal(html, onClick) {
  let m = $('#cm'); if (!m) { m = document.createElement('div'); m.id = 'cm'; document.body.appendChild(m); }
  m.innerHTML = `<div class="cm-b"><button class="cm-x" data-x>×</button>${html}</div>`; m.hidden = false;
  m.onclick = e => { if (e.target === m || e.target.closest('[data-x]')) { if (!m.dataset.lock) m.hidden = true; return; } onClick && onClick(e); };
  return m;
}
const close = () => { const m = $('#cm'); if (m) { m.hidden = true; delete m.dataset.lock; } };
let tT = 0;
function toast(t) { let el = $('#ct'); if (!el) { el = document.createElement('div'); el.id = 'ct'; document.body.appendChild(el); } el.textContent = t; el.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => el.classList.remove('on'), 2600); }
function pwModal(force) {
  const m = modal(`<h3>${force ? '首次登录：先改一个自己的密码' : '修改密码'}</h3>
    <label>原密码<input type="password" id="pwOld" autocomplete="current-password"></label>
    <label>新密码（至少 8 位）<input type="password" id="pwNew" autocomplete="new-password"></label>
    <div class="err" id="pwErr"></div><div class="mrow"><button class="cb pri" data-m="save">保存</button></div>`, async e => {
    if (!e.target.closest('[data-m="save"]')) return;
    try { await api('/api/password', { old: $('#pwOld').value, new: $('#pwNew').value }); ME.must_change = 0; close(); toast('密码已修改'); boot(); }
    catch (err) { $('#pwErr').textContent = err.message; }
  });
  if (force) m.dataset.lock = '1';
}
async function usersModal() {
  const d = await api('/api/users');
  modal(`<h3>账号管理<small>重置后对方下次登录要先改密码</small></h3><div class="ul">${d.users.map(u => `<div class="urow"><span class="av">${esc(initial(u.name))}</span><div><b>${esc(u.name)}</b><small>${esc(u.username)} · ${u.role === 'admin' ? '管理员' : '成员'}</small></div>${u.id !== ME.id ? `<button class="cb" data-reset="${u.id}">重置密码</button>` : '<small>（我）</small>'}</div>`).join('')}</div><div class="err" id="uMsg"></div>`, async e => {
    const b = e.target.closest('[data-reset]'); if (!b) return;
    try { const r = await api('/api/users/reset', { user_id: +b.dataset.reset }); $('#uMsg').innerHTML = `临时密码（只显示这一次，请当面或私信告诉对方）：<code>${esc(r.temp)}</code>`; }
    catch (err) { $('#uMsg').textContent = err.message; }
  });
}

/* ---------- 画布同步：自动保存 → 服务器三方合并 → 别人改了就拉下来 ---------- */
let rev = 0, pending = null, pendingWhy = '', saving = false, saveT = 0, syncText = '连接中…', canvasReady = false, firstLoad = true;
const setSync = t => { syncText = t; const el = $('#syncSt'); if (el) el.textContent = t; };
async function pull(reason) {
  const d = await api('/api/canvas');
  if (!d.data) { P.post('canvas', { bc: 'getState' }); return; }   // 服务器上还没有：用本机这份当第一版
  // 以服务器为准：画布启动时报上来的本机存档（可能是旧的，或新产品的空壳）不再排队上传，免得盖掉服务器上更新的那份
  pending = null; pendingWhy = ''; clearTimeout(saveT);
  rev = d.rev; P.post('canvas', { bc: 'load', data: d.data });
  setSync(`已同步 #${rev}`);
  if (reason) toast(reason);
}
async function push() {
  if (saving || !pending) return;
  saving = true; const data = pending; pending = null; setSync('保存中…');
  try {
    const why = pendingWhy; pendingWhy = '';
    const r = await api('/api/canvas', { base: rev, data, reason: why });
    rev = r.rev;
    if (r.merged && r.data) { P.post('canvas', { bc: 'load', data: r.data }); toast('和别人的改动合并好了'); }
    setSync(`已保存 #${rev}`);
  } catch (e) { setSync('⚠ 没保存上：' + e.message); pending = pending || data; pendingWhy = pendingWhy || why; }
  saving = false; if (pending) schedule();
}
const schedule = () => { clearTimeout(saveT); saveT = setTimeout(push, 2200); };

window.__collab = {
  onMsg(from, d) {
    if (from === 'canvas' && d.bc === 'nodes' && !canvasReady) { canvasReady = true; if (!ME.must_change) pull(); }
    if (from === 'canvas' && d.bc === 'state') { if (firstLoad && !rev && canvasReady) firstLoad = false; pending = d.data; if (d.reason) pendingWhy = d.reason; if (!ME.must_change) schedule(); }
    if (from === 'proto' && d.bc === 'sceneNow') { mySceneId = d.id; myScene = d.name || d.id; sceneAt = Date.now(); ping(); }
  },
  showPM() { window.__pm && window.__pm.draw(); },
};

/* ---------- 在线、跟随：每 5 秒报一次在哪 ---------- */
async function ping() {
  try {
    const d = await api('/api/presence', { tab: P.cur(), scene: mySceneId, scene_at: sceneAt });
    online = d.online || []; drawBar();
    if (follow) {
      const o = online.find(x => x.id === follow);
      if (!o) { follow = null; drawBar(); toast('对方离线了，已停止跟随'); }
      else if (o.scene && o.scene_at && o.scene_at !== lastFollowAt) { lastFollowAt = o.scene_at; if (P.cur() !== 'proto') P.tab('proto'); P.post('proto', { bc: 'scene', id: o.scene }); }
    }
    if (canvasReady && !ME.must_change && d.rev && d.rev > rev && !pending && !saving) {
      const h = await api('/api/canvas/head');
      await pull(h.author && h.author !== ME.name ? `${h.author} 刚更新了画布，已同步` : '');
    }
    window.__pm && window.__pm.tick(pmOpen());
  } catch (e) { setSync('⚠ 连不上服务器'); }
}
setInterval(ping, 5000);

/* ---------- 给项目页（pm.js）用的工具 ---------- */
const pmOpen = () => !$('#pm').hidden;
window.__bc = { api, esc, ago, toast, modal, close, initial, ME, P, B, reloadUsers: async () => { try { users = (await api('/api/users')).users; } catch (e) {} },
  users: () => users, online: () => online, rev: () => rev, setRev: v => { rev = v; setSync(`已同步 #${rev}`); }, push, pull,
  loadCanvas: (data, r) => { rev = r; P.post('canvas', { bc: 'load', data }); setSync(`已同步 #${rev}`); } };

/* ---------- 启动 ---------- */
async function boot() {
  try { users = (await api('/api/users')).users; } catch (e) {}
  drawBar(); ping(); window.__pm && window.__pm.boot();
  if (canvasReady) pull();
}
drawBar();
if (ME.must_change) pwModal(true); else boot();
})();

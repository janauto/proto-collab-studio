/* ============ 展示码（12-01）：给产品生成公开链接 + 二维码，放展示架上，微信扫码看说明书和原型 ============
   只在协作服务上、kind = pisen-mvp 的产品里出现。内容库（每一节的文案、画面、按键步骤）在 mvp30/展示/content.js，
   访客那一页的代码在 mvp30/展示/visitor.js，build.py 把它们和这个文件拼在一起（LIB / TRUST / LIVE / SC_DEFAULT / SC）。
   接口：GET/POST /api/showcases、POST /api/showcases/<码>（改）、…/publish、…/off、…/on；访客打开 /s/<码>，不用登录。 */
const CFG = window.BACKCLIP_SERVER; if (!CFG) return;
const PROD = CFG.product || {}; if (PROD.kind !== 'pisen-mvp') return;
const B = CFG.base || '', PID = PROD.id;
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const api = async (path, body) => {
  const r = await fetch(B + path, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'X-Backclip-Product': String(PID) }, body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' });
  if (r.status === 401) { location.href = B + '/login'; throw new Error('请先登录'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || ('HTTP ' + r.status));
  return d;
};
const IMG = {}; SC.shots.forEach(n => { IMG[n] = `${B}/showcase/a/${n}.webp`; });
const MB = `${Math.round(SC.protoKB / 102.4) / 10} MB`;
const libFor = c => { const L = clone(LIB); for (const [k, e] of Object.entries((c.cfg && c.cfg.edits) || {})) if (L[k]) Object.assign(L[k], e); return L; };
const ENV = c => ({ IMG, KEYS: SC.keys, LIB: libFor(c), TRUST, LIVE, protoUrl: `${B}/showcase/proto`, protoKB: SC.protoKB });
const toast = (t, ms = 2600) => { const el = $('#scT'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), ms); };

/* ---------- 顶栏按钮 + 面板骨架 ---------- */
const btn = document.createElement('button');
btn.className = 'cb'; btn.id = 'scBtn'; btn.title = '生成公开二维码：放展示架上，微信扫码看这个产品的说明书和原型';
btn.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1.5" y="1.5" width="5" height="5" rx="1"/><rect x="9.5" y="1.5" width="5" height="5" rx="1"/><rect x="1.5" y="9.5" width="5" height="5" rx="1"/><path d="M9.5 9.5h2v2h-2zM13 13h1.5M13 9.5h1.5M9.5 13.5v1"/></svg>展示码';
const slot = $('#collab'); if (slot) slot.before(btn); else $('#bar').appendChild(btn);
document.body.insertAdjacentHTML('beforeend', `<div id="scBk" hidden></div>
<div id="scM" hidden><div class="h"><div><h2>展示码 · 扫码看产品</h2><p>给这个产品生成一个公开链接和二维码：放在展示架上，微信扫一扫就能看说明书和原型，不用登录。内容按画布卡片和原型生成，改了再发布，码不变。</p></div><button class="x" id="scX" title="关闭（Esc）">×</button></div>
  <div class="bd"><aside class="sl" id="scL"></aside><section class="se"><div class="pub" id="scP" hidden></div><div id="scE"></div></section>
    <section class="sp" id="scS"><div class="ph-h"><span>手机预览 · 访客扫码后看到的</span><button id="scPvF">全屏看 ↗</button></div>
      <div class="phone"><div class="scr"><div class="wx"><span class="l">×</span><span class="t" id="scWx">PISEN Next</span><span class="r">···</span></div><iframe id="scPv" title="展示页预览"></iframe></div></div></section></div></div>
<div class="scOv" id="scCard" hidden><div class="ovb"><div class="card" id="scCardV"></div>
  <div class="side"><h3>展示架台卡 · A6</h3><div>105 × 148 mm，竖放在展示架上。打印时选「实际大小」；下载的 PNG 是 300 dpi，交给印刷也行。</div>
    <div>码上是这个展示码的固定链接：以后改内容、发新版，印出去的卡不用换；停用后扫码会看到「已停用」。</div>
    <button class="cb pri" id="scCPrint">打印</button><button class="cb" id="scCPng">下载 PNG（300 dpi）</button><button class="cb" id="scCX">关闭</button></div></div></div>
<div class="scOv" id="scFull" hidden><div class="fb"><iframe id="scFullF" title="访客视角"></iframe><button class="x" id="scFullX">关闭（Esc）</button></div></div>
<div id="scT"></div>`);

let list = [], cur = null, open = null, newing = false, saveT = null, saveP = null, saveSt = '';
const urlOf = c => c.url;
const st = c => ({ live: '已发布', off: '已停用', draft: '草稿' }[c.status]);

/* ---------- 二维码：点阵由服务器算好（server/qr.py） ---------- */
function qrSVG(m, q = 4) { if (!m) return ''; const n = m.length, N = n + 2 * q; let p = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x] === '1') p += `M${x + q} ${y + q}h1v1h-1z`;
  return `<svg viewBox="0 0 ${N} ${N}" shape-rendering="crispEdges"><rect width="${N}" height="${N}" fill="#fff"/><path d="${p}" fill="#111"/></svg>`; }
function qrDraw(ctx, m, x, y, size) { const n = m.length, q = 4, u = size / (n + 2 * q); ctx.fillStyle = '#fff'; ctx.fillRect(x, y, size, size); ctx.fillStyle = '#111';
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (m[j][i] === '1') ctx.fillRect(Math.floor(x + (i + q) * u), Math.floor(y + (j + q) * u), Math.ceil(u), Math.ceil(u)); }

/* ---------- 打开面板 ---------- */
async function openPanel() {
  $('#scM').hidden = $('#scBk').hidden = false; pvSize();
  if (!$('#scPv').srcdoc) $('#scPv').srcdoc = pvDoc('__scReady');
  try {
    const d = await api('/api/showcases');
    if (!d.allowed) { $('#scE').innerHTML = '<div class="scempty">这个产品还不能做展示码（目前只有 PISEN Next MVP）。</div>'; return; }
    list = d.showcases; cur = cur && list.find(c => c.id === cur.id) || list[0] || null; newing = !list.length; drawAll(true);
  } catch (e) { $('#scE').innerHTML = `<div class="scempty">打不开：${esc(e.message)}</div>`; }
}
btn.addEventListener('click', openPanel);
const closePanel = async () => { await flush(); $('#scM').hidden = $('#scBk').hidden = true; };
$('#scX').addEventListener('click', closePanel);
$('#scBk').addEventListener('click', closePanel);
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!$('#scFull').hidden) $('#scFullX').click(); else if (!$('#scCard').hidden) $('#scCX').click(); else if (!$('#scM').hidden) closePanel(); });
addEventListener('resize', () => { if (!$('#scM').hidden) pvSize(); });
function drawAll(top) { drawList(); drawPub(); drawEd(); pvRender(top); }

/* ---------- 左：这个产品的展示码 ---------- */
function drawList() {
  $('#scL').innerHTML = `<h4>这个产品的展示码</h4>${list.map(c => `<button class="code ${c === cur ? 'on' : ''}" data-id="${c.id}"><b>${esc(c.name)}</b>
      <small><span class="scst ${c.status}">${st(c)}</span>${c.status !== 'draft' ? `<span>· 扫码 ${c.scans} 次</span>` : ''}${c.dirty && c.status === 'live' ? '<span>· 有改动</span>' : ''}</small></button>`).join('')}
    ${newing ? `<div class="nf"><label class="scfl">名称（只在平台里看到，例如放在哪）<input id="scNfName" value="展示架 · ${list.length ? '新位置' : '品胜展厅'}" maxlength="30"></label>
      <label class="opt"><input type="checkbox" id="scNfLive" checked><span>放互动原型<small>访客点了才加载，约 ${MB}</small></span></label>
      <div class="row"><button class="cb pri" id="scNfGo">生成</button>${list.length ? '<button class="cb" id="scNfX">取消</button>' : ''}</div>
      <p class="ex" style="margin-top:8px">按画布卡片和原型场景生成 8 节，生成后先是草稿，右边看过再发布。</p></div>` : `<button class="newc" id="scNew">＋ 新建展示码</button>`}
    <div class="ex">每个展示码一个固定链接。放在不同地方用不同的码，就能分开看各扫了多少次。<br>任何人扫码都能看，不用登录；只公开中间勾选的内容。</div>`;
}
$('#scL').addEventListener('click', async e => {
  const b = e.target.closest('.code'); if (b) { await flush(); cur = list.find(c => c.id === b.dataset.id); open = null; newing = false; drawAll(true); return; }
  if (e.target.closest('#scNew')) { newing = true; drawList(); $('#scNfName').select(); return; }
  if (e.target.closest('#scNfX')) { newing = false; drawList(); return; }
  if (e.target.closest('#scNfGo')) {
    const go = e.target.closest('#scNfGo'), name = ($('#scNfName').value || '').trim() || '展示码';
    go.disabled = true; go.innerHTML = '<span class="spin"></span>生成中…';
    try { const c = await api('/api/showcases', { name, cfg: Object.assign(clone(SC_DEFAULT), { live: $('#scNfLive').checked }) });
      list.push(c); cur = c; newing = false; open = null; drawAll(true); toast('生成好了：8 节，来自 8 张画布卡片和原型。右边看一眼，没问题就发布', 3600);
    } catch (err) { go.disabled = false; go.textContent = '生成'; toast('没生成成功：' + err.message); }
  }
});

/* ---------- 中：发布区 ---------- */
function drawPub() {
  const el = $('#scP'), c = cur; el.hidden = !c; if (!c) return;
  const off = c.status === 'off', ss = `<span class="ss" id="scSS">${esc(saveSt)}</span>`;
  if (c.status === 'draft') {
    el.innerHTML = `<div class="qr none">发布后<br>生成二维码</div><div class="r"><div class="scnm"><b>${esc(c.name)}</b><span class="pill draft">草稿 · 还没对外</span>${ss}</div>
      <div class="bt"><button class="cb pri" id="scGo">发布并生成二维码</button></div>
      <p class="note">发布后任何人扫码都能看右边这一页，不用登录。之后改了内容点「更新展示页」，码不变，已经印出去的不用换。</p></div>`;
    return;
  }
  el.innerHTML = `<div class="qr ${off ? 'dim' : ''}">${qrSVG(c.qr)}</div><div class="r">
      <div class="scnm"><b>${esc(c.name)}</b><span class="pill ${off ? 'off' : ''}">${st(c)} · 第 ${c.ver} 版 · ${esc(c.at)}</span>${ss}</div>
      <div class="url">${esc(urlOf(c))}</div>
      <div class="bt"><button class="cb" id="scCopy">复制链接</button><button class="cb" id="scPng">下载二维码</button><button class="cb pri" id="scCardB">打印台卡</button>
        ${off ? '<button class="sclk re" id="scOn">重新启用</button>' : '<button class="sclk" id="scOff">停用这个码</button>'}</div>
      ${c.dirty && !off ? `<div class="dirty"><span><b>有改动还没发布</b> · 访客现在看到的还是第 ${c.ver} 版</span><button class="cb pri" id="scUp">更新展示页</button></div>` : ''}
      <p class="note">${off ? '已停用：扫这个码只会看到「已停用」。' : `${c.cfg.blocks.length} 节 · ${c.cfg.live ? '带互动原型' : '不带互动原型'} · 最后改的人：${esc(c.by || '')}。`}</p></div>
    ${off ? '' : `<div class="stats"><div><b>${c.scans}</b><small>扫码次数</small></div><div><b>${c.today}</b><small>今天</small></div><span class="tag">30 分钟内同一台手机只算一次，不记是谁。</span></div>`}`;
}
$('#scP').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || !cur) return; const c = cur, id = b.id;
  if (id === 'scGo' || id === 'scUp') {
    b.disabled = true; b.innerHTML = '<span class="spin"></span>' + (id === 'scGo' ? '发布中…' : '更新中…');
    try { await flush(); put(await api(`/api/showcases/${c.id}/publish`, {})); drawAll();
      toast(id === 'scGo' ? '发布好了：二维码生成了，可以下载或打印台卡' : `更新好了：访客扫码看到第 ${cur.ver} 版，码没变`, 3000);
    } catch (err) { toast('没发布成功：' + err.message); drawPub(); }
  }
  if (id === 'scCopy') (navigator.clipboard ? navigator.clipboard.writeText(c.url) : Promise.reject()).then(() => toast('链接复制好了'), () => toast(c.url, 5000));
  if (id === 'scPng') { const cv = document.createElement('canvas'); cv.width = cv.height = 1200; qrDraw(cv.getContext('2d'), c.qr, 0, 0, 1200); download(cv, `展示码_${fname(c.name)}_${c.id}.png`); toast('二维码下载好了（1200 × 1200）'); }
  if (id === 'scCardB') cardOpen(c);
  if (id === 'scOff' || id === 'scOn') {
    if (id === 'scOff' && !confirm(`停用「${c.name}」？\n停用后扫这个码只会看到「已停用」，随时可以重新启用。`)) return;
    try { put(await api(`/api/showcases/${c.id}/${id === 'scOff' ? 'off' : 'on'}`, {})); drawAll(); toast(id === 'scOff' ? '停用了：右边手机里就是访客现在看到的' : '重新启用了'); }
    catch (err) { toast('没改成：' + err.message); }
  }
});
function put(it) { const i = list.findIndex(x => x.id === it.id); if (i >= 0) list[i] = it; else list.push(it); if (!cur || cur.id === it.id) cur = it; }
function download(cv, name) { cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); }, 'image/png'); }
const fname = s => String(s).replace(/[\\/:*?"<>|\s·]+/g, '_').replace(/_+/g, '_');

/* ---------- 中：改内容（自动保存） ---------- */
function drawEd() {
  const c = cur; if (!c) { $('#scE').innerHTML = list.length ? '' : '<div class="scempty">还没有展示码。左边起个名字，点「生成」。</div>'; return; }
  const g = c.cfg, L = libFor(c), all = g.blocks.concat(g.off);
  $('#scE').innerHTML = `
  <div class="blk"><h4>封面</h4><div class="f2">
    <label class="scfl">名称 <em>只在平台里看到</em><input data-n="1" value="${esc(c.name)}" maxlength="30"></label>
    <label class="scfl">产品名<input data-f="title" value="${esc(g.title)}" maxlength="24"></label></div>
    <div class="f2" style="margin-top:10px"><label class="scfl">一句话 <em>来自画布「一句话定位」</em><textarea data-f="line" rows="2" maxlength="60">${esc(g.line)}</textarea></label>
    <label class="scfl">副句 <em>可以空着</em><textarea data-f="sub" rows="2" maxlength="40">${esc(g.sub)}</textarea></label></div></div>
  <div class="blk"><h4>展示哪些功能 · ${g.blocks.length} 节 <span style="font-weight:400">（勾掉的不显示；↑↓ 排顺序；点标题改文案）</span></h4><div class="chs">
    ${all.map(k => { const on = g.blocks.includes(k), x = L[k], i = g.blocks.indexOf(k), fr = (x.frames || []).length;
      return `<div class="chr ${on ? '' : 'off'}" data-k="${k}"><input type="checkbox" data-on="${k}" ${on ? 'checked' : ''}><span class="nn">${on ? String(i + 1).padStart(2, '0') : '—'}</span>
        <div class="tt" data-ex="${k}"><b>${esc(x.t)}${g.edits[k] ? '<span class="ed">改过</span>' : ''}</b><small><span class="src">画布 · ${esc(x.src[0])}</span>${esc(x.src[1])} · ${k === 'keys' ? '整机图 + 5 处标注' : fr + ' 张画面'}${x.sc ? ' · 原型场景 ' + x.sc : ''}</small></div>
        <div class="mv"><button data-up="${k}" ${!on || i === 0 ? 'disabled' : ''} title="上移">↑</button><button data-dn="${k}" ${!on || i === g.blocks.length - 1 ? 'disabled' : ''} title="下移">↓</button></div>
        <button class="exb" data-ex="${k}">${open === k ? '收起' : '改'}</button></div>${open === k ? chx(k, x, !!g.edits[k]) : ''}`; }).join('')}</div></div>
  <div class="blk"><h4>页尾</h4>
    <label class="opt"><input type="checkbox" data-o="trust" ${g.trust ? 'checked' : ''}><span>「它不会替你做决定」<small>两条原则，来自画布 edge-2 关键动作保留用户确认、edge-3 不把调用成功当成事情完成</small></span></label>
    <label class="opt"><input type="checkbox" data-o="live" ${g.live ? 'checked' : ''}><span>「上手试试」：放互动原型<small>就是 MVP 原型本身，只留机身，访客点了才加载（约 ${MB}）；每节下面多一个「在原型里自己按一遍」</small></span></label>
    <label class="scfl" style="margin-top:6px">页脚小字<input data-f="foot" value="${esc(g.foot)}" maxlength="40"></label></div>
  <div class="blk"><h4>对外之前看一眼</h4><ul class="chk" id="scChk"></ul></div>`;
  drawChk();
}
function drawChk() {
  const el = $('#scChk'); if (!el || !cur) return; const g = cur.cfg, edN = Object.keys(g.edits).length;
  el.innerHTML = `${g.blocks.includes('keys') ? `<li class="w"><i>!</i><span><b>键位和两颗灯的用途还没定。</b>「认识三个键」按原型现在的写（左 ✓ 右 ×、白灯 AI 在听、黄灯录音）。页脚写着「${esc(g.foot || '（空）')}」。</span></li>` : ''}
    <li><i>✓</i><span><b>只公开这一页。</b>画布、任务、版本、内部说明（MCP 工具名、风险、还没定的事）都不在展示页里；扫码的人进不了平台的其它页面。</span></li>
    <li><i>✓</i><span><b>画面是原型截图</b>（mvp30/展示/capture.py 从 MVP 原型截的）。原型改了，重新截一次再部署。</span></li>
    ${edN ? `<li class="w"><i>!</i><span><b>${edN} 节手改过文案。</b>以后画布卡片再改，这几节不会自动跟着变；想跟着变，点那一节的「恢复成画布卡片的写法」。</span></li>` : ''}`;
}
function chx(k, x, edited) {
  const fr = x.frames || [];
  return `<div class="chx"><label class="scfl">标题<input data-e="t" data-k="${k}" value="${esc(x.t)}" maxlength="24"></label>
    <label class="scfl">一句话<textarea data-e="one" data-k="${k}" rows="3" maxlength="200">${esc(x.one)}</textarea></label>
    ${x.pts ? `<label class="scfl">特点 <em>一行一条，最多 3 条</em><textarea data-e="pts" data-k="${k}" rows="3">${esc(x.pts.join('\n'))}</textarea></label>` : ''}
    <div><span class="scfl">${k === 'keys' ? '整机图' : '画面 · 按顺序播，访客按亮着的键往下走'}</span><div class="thumbs">${k === 'keys' ? `<img src="${IMG.dev_home}" style="background:none">` : fr.map(f => `<img src="${IMG[f.img]}" title="${esc(f.cap)}">`).join('')}</div></div>
    <div class="acts">${edited ? `<button class="cb" data-regen="${k}">恢复成画布卡片的写法</button>` : ''}<small>依据：画布卡片「${esc(x.src[1])}」${x.sc ? '、原型场景 ' + esc(x.sc) : ''}</small></div></div>`;
}
$('#scE').addEventListener('input', e => {
  const t = e.target, c = cur; if (!c) return;
  if (t.dataset.n) { c.name = t.value; drawList(); const nm = $('#scP .scnm b'); if (nm) nm.textContent = t.value; return changed(false); }
  if (t.dataset.f) { c.cfg[t.dataset.f] = t.value; return changed(false); }
  if (t.dataset.e) { const k = t.dataset.k, ed = c.cfg.edits[k] || (c.cfg.edits[k] = {}); ed[t.dataset.e] = t.dataset.e === 'pts' ? t.value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 3) : t.value;
    const row = $(`#scM .chr[data-k="${k}"] .tt b`); if (row && t.dataset.e === 't') row.innerHTML = esc(t.value) + '<span class="ed">改过</span>'; changed(false); }
});
$('#scE').addEventListener('change', e => {
  const t = e.target, g = cur && cur.cfg; if (!g) return;
  if (t.dataset.on) { const k = t.dataset.on; if (t.checked) { g.off = g.off.filter(x => x !== k); g.blocks.push(k); } else { if (g.blocks.length === 1) { t.checked = true; toast('至少留一节'); return; } g.blocks = g.blocks.filter(x => x !== k); g.off.unshift(k); } changed(true); }
  if (t.dataset.o) { g[t.dataset.o] = t.checked; changed(true); }
});
$('#scE').addEventListener('click', e => {
  const g = cur && cur.cfg; if (!g) return;
  const up = e.target.closest('[data-up]'), dn = e.target.closest('[data-dn]'), ex = e.target.closest('[data-ex]'), rg = e.target.closest('[data-regen]');
  if (up || dn) { const k = (up || dn).dataset[up ? 'up' : 'dn'], i = g.blocks.indexOf(k), j = i + (up ? -1 : 1); [g.blocks[i], g.blocks[j]] = [g.blocks[j], g.blocks[i]]; changed(true); pvGo(k); return; }
  if (ex) { const k = ex.dataset.ex; open = open === k ? null : k; drawEd(); if (open) pvGo(k); return; }
  if (rg) { const k = rg.dataset.regen; delete g.edits[k]; changed(true); pvGo(k); toast(`「${LIB[k].t}」换回了按画布卡片「${LIB[k].src[1]}」写的那一版`, 3000); }
});
function changed(full) {
  if (full) drawEd(); else drawChk();
  if (cur.status !== 'draft') cur.dirty = true;
  drawList(); saveSt = '保存中…'; drawPub(); pvRender();
  clearTimeout(saveT); saveT = setTimeout(save, 700);
}
async function save() {
  clearTimeout(saveT); saveT = null; const c = cur; if (!c) return;
  const body = { name: c.name, cfg: c.cfg };
  saveP = api(`/api/showcases/${c.id}`, body).then(it => { Object.assign(c, { dirty: it.dirty, by: it.by, scans: it.scans, today: it.today }); saveSt = '已保存'; },
    err => { saveSt = '没保存上'; toast('没保存上：' + err.message); }).finally(() => { saveP = null; if (cur === c) { const s = $('#scSS'); if (s) s.textContent = saveSt; drawList(); if (!$('#scUp') && c.dirty && c.status === 'live') drawPub(); } });
  return saveP;
}
async function flush() { if (saveT) await save(); else if (saveP) await saveP; }

/* ---------- 右：手机预览（和访客看到的是同一份代码） ---------- */
const PW = 375;
let pvWin = null, pvScale = 1;
function pvDoc(ready) { return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:#F3F0E8}::-webkit-scrollbar{width:0}</style><style>${SC.vcss}</style></head><body><div id="root"></div><script>${SC.vjs.replace(/<\/script/gi, '<\\/script')}<\/script><script>parent.${ready}(window)<\/script></body></html>`; }
window.__scReady = w => { pvWin = w; pvRender(true); };
function pvSize() {
  const sp = $('#scS'), avW = sp.clientWidth - 32 - 22, avH = sp.clientHeight - 30 - 26 - 10 - 22 - 44;
  pvScale = Math.max(.7, Math.min(1, avW / PW)); const ph = Math.max(420, Math.floor(avH / pvScale));
  const f = $('#scPv'); f.style.width = PW + 'px'; f.style.height = ph + 'px'; f.style.transform = `scale(${pvScale})`;
  const scr = $('#scM .phone .scr'); scr.style.width = PW * pvScale + 'px'; scr.style.height = (ph * pvScale + 44) + 'px';
}
const pvCfg = c => Object.assign({}, c.cfg, { status: c.status, ver: c.status === 'draft' ? 0 : c.ver, at: c.at });
function pvRender(top) { if (!pvWin || !cur) return; const y = top ? 0 : pvWin.scrollY; $('#scWx').textContent = cur.cfg.title || ' ';
  pvWin.SV.render(pvWin.document.getElementById('root'), pvCfg(cur), ENV(cur)); pvWin.scrollTo(0, y); }
function pvGo(k) { if (!pvWin) return; const el = pvWin.document.getElementById('sv-' + k); if (!el) return; const nav = pvWin.document.querySelector('.snav');
  pvWin.scrollTo({ top: el.getBoundingClientRect().top + pvWin.scrollY - (nav ? nav.offsetHeight : 0) + 1, behavior: 'smooth' }); }
$('#scPvF').addEventListener('click', () => { if (!cur) return; const f = $('#scFullF'); f.style.width = '390px'; f.style.height = Math.min(844, innerHeight - 110) + 'px'; f.srcdoc = pvDoc('__scFull'); $('#scFull').hidden = false; });
window.__scFull = w => w.SV.render(w.document.getElementById('root'), pvCfg(cur), ENV(cur));
$('#scFullX').addEventListener('click', () => { $('#scFull').hidden = true; $('#scFullF').srcdoc = ''; });

/* ---------- 台卡 ---------- */
function cardOpen(c) {
  $('#scCardV').innerHTML = `<div class="br">PISEN 品胜</div><h1>${esc(c.cfg.title)}</h1><p class="ln">${esc(c.cfg.line)}</p>
    <div class="qq">${qrSVG(c.qr, 2)}</div><div class="cta">微信扫一扫，看 ${c.cfg.blocks.length} 个功能<small>说明书 + 原型${c.cfg.live ? '，能自己按着试' : ''}</small></div>
    <div class="ft"><span>${esc(c.cfg.foot)}</span><span>${esc(c.id)}</span></div>`;
  $('#scCard').hidden = false;
}
$('#scCX').addEventListener('click', () => { $('#scCard').hidden = true; });
$('#scCPrint').addEventListener('click', () => { document.body.classList.add('scPrint'); window.print(); setTimeout(() => document.body.classList.remove('scPrint'), 500); });
$('#scCPng').addEventListener('click', () => {
  const c = cur, g = c.cfg, W = 1240, H = 1748, k = W / 315, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  const F = (w, s) => `${w} ${s * k}px -apple-system,"PingFang SC","Microsoft YaHei",sans-serif`;
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); const L = 24 * k; let y = 26 * k; x.textBaseline = 'top';
  x.fillStyle = '#8a857a'; x.font = F(400, 10); x.fillText('P I S E N   品 胜', L, y); y += 22 * k;
  x.fillStyle = '#111'; x.font = F(700, 30); x.fillText(g.title, L, y); y += 40 * k;
  x.fillStyle = '#3b3934'; x.font = F(400, 12.5); wrap(x, g.line, L, y, W - 2 * L, 19.4 * k);
  const qs = 170 * k, qy = H - (20 + 30 + 12 + 46 + 12) * k - qs; qrDraw(x, c.qr, (W - qs) / 2, qy, qs);
  x.textAlign = 'center'; x.fillStyle = '#111'; x.font = F(650, 15); x.fillText(`微信扫一扫，看 ${g.blocks.length} 个功能`, W / 2, qy + qs + 12 * k);
  x.fillStyle = '#77736a'; x.font = F(400, 11); x.fillText('说明书 + 原型' + (g.live ? '，能自己按着试' : ''), W / 2, qy + qs + 34 * k);
  x.fillStyle = '#eee'; x.fillRect(L, H - 40 * k, W - 2 * L, 2); x.fillStyle = '#9a958a'; x.font = F(400, 9.5); x.textAlign = 'left'; x.fillText(g.foot, L, H - 32 * k); x.textAlign = 'right'; x.fillText(c.id, W - L, H - 32 * k);
  download(cv, `展示架台卡_A6_${fname(c.name)}.png`); toast('台卡下载好了（A6 · 300 dpi）');
});
function wrap(x, t, l, y, w, lh) { let line = ''; for (const ch of t) { if (x.measureText(line + ch).width > w) { x.fillText(line, l, y); y += lh; line = ch; } else line += ch; } if (line) x.fillText(line, l, y); }

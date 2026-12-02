/* ============ 状态、渲染、布局 ============ */
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nl = s => esc(s).replace(/\n/g, '<br>');
/* 多产品（11-15）：在协作服务上打开时，外壳告诉画布这是哪个产品。1 号「磁吸背夹 3.0」有两键原型和原型基线；
   其它产品（GENERIC）是从模板 / 空白框架开的，不并磁吸背夹的基线、不连原型，本机存档也分开放 */
const PRODUCT = (() => { try { return (window.parent !== window && parent.BACKCLIP_SERVER && parent.BACKCLIP_SERVER.product) || null; } catch (e){ return null; } })()
  || {id: 'demo', name: 'PISEN Next MVP', kind: 'pisen-mvp'};   // 公开版：单独打开（不在协作服务上）也是示例产品，画布用 seed.js 里的示例
const GENERIC = !!(PRODUCT && PRODUCT.kind !== 'backclip');
const PNAME = GENERIC ? PRODUCT.name : '磁吸背夹 3.0';
const PH = () => PRODUCT ? {'X-Backclip-Product': String(PRODUCT.id)} : {};   // 画布直接调服务器接口（AI）时带上产品号
const MVP_LABEL = GENERIC ? '最小可行版本' : '首版最小版本';
const STORE = GENERIC ? 'backclip3.canvas.p' + PRODUCT.id : 'backclip3.canvas.v1';   // 1 号产品与旧画布同一个存档键：本机已有改动会被读出来，并提示「基线已更新」
const PRIS = ['P0','P1','P2','TBD','CUT'];
const PRI_NAME = {P0:'必须有', P1:'应该有', P2:'可以有', TBD:'待定', CUT:'砍掉'};
const PRI_LABEL = {P0:'P0', P1:'P1', P2:'P2', TBD:'待定', CUT:'砍掉'};
const PRI_VAR = {P0:'var(--p0)', P1:'var(--p1)', P2:'var(--p2)', TBD:'var(--tbd)', CUT:'var(--cut)'};
const VERDICTS = ['保留','简化','待验证','延后','砍掉'];
const EVIDS = ['实机验证','固件已有','POC 验证','链路待定','未验证'];
const MAT = {'实机验证':5, '固件已有':4, 'POC 验证':3, '链路待定':2, '未验证':1};
const TREE = new Set(['root','region','node','principle','decision']);
const HG = 96, VG = 24, SG = 176, SG2 = 44, LW = 360, LTOP = 150, MW = 1700, MH = 1180;

const S = {items:[], links:[], mode:'tree', layout:'org', view:{x:0, y:0, k:1}, theme:null, filter:new Set(PRIS), seedV:0};   // seedV：这份画布并到了第几版原型基线（随画布数据存到服务器）
const ORDER = ['pos','ix','work','call','life','lab','chain','dec','ms'], IND = 36, CG = 170, VGO = 30, RGAP = 150;
let sel = null;            // {kind:'item'|'link', id}
let editing = null, linkFrom = null;
const els = new Map(), sigs = new Map(), sizes = new Map(), disp = new Map();
const vp = $('#vp'), world = $('#world'), layer = $('#items'), svg = $('#edges'), labels = $('#labels'), overlay = $('#overlay');

const byId = id => S.items.find(i => i.id === id);
const kids = id => S.items.filter(i => i.parent === id && TREE.has(i.type));
const screensOf = id => S.items.filter(i => (i.type === 'screen' || i.type === 'sketch') && i.for === id);   // 草图和屏幕版型一样排在功能卡旁边
const sz = id => sizes.get(id) || {w:300, h:140};
const uid = p => p + '-' + Math.random().toString(36).slice(2, 8);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function descendants(id){ const out = [], st = [id]; while (st.length){ const c = st.pop(); for (const k of kids(c)){ out.push(k.id); st.push(k.id); } } return out; }
function ancestors(it){ const out = []; let p = it.parent, g = 0; while (p && g++ < 60){ const a = byId(p); if (!a) break; out.push(a); p = a.parent; } return out; }
function sideOf(it){
  if (S.layout === 'org' || it.type === 'root') return 1;
  if (it.type === 'region') return it.side === 'L' ? -1 : 1;
  const r = ancestors(it).find(x => x.type === 'region'); if (r) return r.side === 'L' ? -1 : 1;
  const root = byId('root'); return root && it.x < root.x ? -1 : 1;
}
const reason = s => Math.round((s.v*0.6 + s.f*0.4) / 5 * 100);
const feas = s => Math.round((s.k*0.6 + (6 - s.c)*0.4) / 5 * 100);
function quad(s){ const r = reason(s), f = feas(s); return r >= 60 && f >= 60 ? {k:'go', n:'先做'} : r >= 60 ? {k:'hard', n:'攻坚'} : f >= 60 ? {k:'easy', n:'顺手'} : {k:'drop', n:'先放'}; }
const score = it => it.sc ? reason(it.sc) + feas(it.sc) : 0;
function priOf(it){ if (it.type === 'node' || it.type === 'free') return it.pri || 'TBD'; if (it.type === 'screen' || it.type === 'sketch'){ const n = byId(it.for); return n && n.type === 'node' ? (n.pri || 'TBD') : null; } return null; }
const isDim = it => { const p = priOf(it); return !!p && !S.filter.has(p); };
function collapsedHidden(it){
  if (S.mode !== 'tree' || it.type === 'note') return false;
  let base = it;
  if (it.type === 'screen' || it.type === 'sketch'){ base = byId(it.for); if (!base) return false; if (base.collapsed) return true; }
  return ancestors(base).some(a => a.collapsed);
}
function noteRot(id){ let h = 0; for (const c of id) h = (h*31 + c.charCodeAt(0)) | 0; return ((h % 5) - 2) * 0.7; }

/* ---------- 卡片 HTML ---------- */
const priTag = p => `<span class="pri ${p}">${PRI_LABEL[p] || esc(p)}</span>`;
function matHTML(e){ if (!e) return ''; const n = MAT[e] || 1; return `<span class="mat"><i>${[1,2,3,4,5].map(i => `<b class="${i <= n ? 'on' : ''}"></b>`).join('')}</i>${esc(e)}</span>`; }
function cardHTML(it){
  switch (it.type){
  case 'root': return `<div class="rt-mark"><i></i></div><div class="r-latin">${GENERIC ? esc(it.latin || 'Product') : 'Backclip 3.0'}</div><div class="t">${esc(it.title)}</div><div class="s">${nl(it.sub)}</div>`;
  case 'region': {
    const ds = descendants(it.id).map(byId).filter(x => x && x.type === 'node');
    const nv = ds.filter(x => x.verdict === '待验证').length, ns = ds.reduce((a, k) => a + screensOf(k.id).length, 0);
    return `<div class="r-latin">${esc(it.latin || '')}</div><div class="t">${esc(it.title)}</div>${it.sub ? `<div class="s">${nl(it.sub)}</div>` : ''}<div class="r-foot"><span>${kids(it.id).length} 项</span>${nv ? `<span>${nv} 待验证</span>` : ''}${ns ? `<span>${ns} 版型</span>` : ''}</div><button class="tog" title="折叠 / 展开">${it.collapsed ? '+' : '−'}</button>`; }
  case 'node': {
    const q = it.sc ? quad(it.sc) : null, vi = VERDICTS.indexOf(it.verdict);
    return `<div class="n-top">${priTag(it.pri || 'TBD')}${it.tag ? `<span class="n-tag">${esc(it.tag)}</span>` : ''}${it.flag ? '<span class="n-flag">⚑ 头号风险</span>' : ''}</div><div class="t">${esc(it.title)}</div>${it.sub ? `<div class="s">${nl(it.sub)}</div>` : ''}<div class="n-meta">${matHTML(it.evid)}${it.verdict ? `<span class="vd v${vi}">${esc(it.verdict)}</span>` : ''}</div>${q ? `<div class="n-sc"><span>合理 <b>${reason(it.sc)}</b></span><span>可行 <b>${feas(it.sc)}</b></span><span class="qd ${q.k}">${q.n}</span></div>` : ''}${it.scene ? `<button class="scn" data-scene="${esc(it.scene)}">▶ 原型 · ${esc(sceneName(it.scene))}</button>` : ''}`; }
  case 'free': return `<div class="n-top"><span class="fr-k">自由节点</span>${priTag(it.pri || 'TBD')}${it.tag ? `<span class="n-tag">${esc(it.tag)}</span>` : ''}</div><div class="t">${esc(it.title)}</div>${it.sub ? `<div class="s">${nl(it.sub)}</div>` : ''}${it.scene ? `<button class="scn" data-scene="${esc(it.scene)}">▶ 原型 · ${esc(sceneName(it.scene))}</button>` : ''}`;
  case 'principle': return `<div class="pr-k">${esc(it.kind || '原则')}</div><div class="t">${esc(it.title)}</div>${it.sub ? `<div class="s">${nl(it.sub)}</div>` : ''}${it.risk ? `<div class="pr-risk">⚠ ${nl(it.risk)}</div>` : ''}`;
  case 'decision': {
    const opts = (it.sub || '').split('\n').map(s => s.trim()).filter(Boolean), ab = it.about && byId(it.about);
    return `<div class="dc-k">◆ 待拍板</div><div class="t">${esc(it.title)}</div><div class="opts">${opts.map(o => `<div class="opt ${o === it.chosen ? 'on' : ''}">${esc(o)}</div>`).join('')}</div>${ab ? `<div class="dc-about" data-go="${esc(ab.id)}">关联：${esc(ab.title)} →</div>` : ''}`; }
  case 'note': return `<div class="nb">${esc(it.text || '')}</div>`;
  case 'screen': return screenHTML(it);
  case 'sketch': return sketchCardHTML(it);
  }
  return '';
}
function screenHTML(it){
  const custom = typeof it.html === 'string';
  const T = SCR[it.tpl] || (custom ? {name:'AI 生成的界面', o:'p', scene:'', states:[{n:'AI 生成', d:''}], r:() => ''} : null);
  if (!T) return '<div class="f-desc">未知版型</div>';
  const st = custom ? 0 : clamp(it.st || 0, 0, T.states.length - 1), n = byId(it.for);
  if (custom){
    const old = it.edited && typeof staleKeys === 'function' ? staleKeys(it).length : 0;
    const tag = it.edited ? `<span class="aitag">✦ AI 改版 · ${(it.changes || []).length} 处</span>${old ? '<span class="aitag old" title="原型这一屏后来改过，这版改动是在旧版上做的">基于旧版原型</span>' : ''}` : '<span class="aitag">✦ AI 生成</span>';
    const desc = it.edited ? `基于「${esc(T.name)} · ${esc(T.states[clamp(it.st || 0, 0, T.states.length - 1)]?.n || '')}」改：${esc((it.changes || []).slice(-1)[0] || '')}` : esc(it.desc || '');
    const chips = it.edits && SCR[it.tpl] && T.states.length > 1 ? T.states.map((s, i) => `<button class="sp ${i === clamp(it.st || 0, 0, T.states.length - 1) ? 'on' : ''}" data-st="${i}">${esc(s.n)}${editedAt(it, i) ? ' ✎' : ''}</button>`).join('') : '';
    return `<div class="f-cap">${n && (n.type === 'node' || n.type === 'free') ? priTag(n.pri || 'TBD') : ''}<b>${esc(it.title || T.name)}</b><button class="scn sm" data-scene="cv:${esc(it.id)}" title="在两键原型里打开这一屏（画布里的这一版）">▶ 原型</button></div><div class="sps">${chips}${tag}</div><div class="bezel p"><div class="glass"><div class="os"><div class="scr">${it.html}</div></div></div><div class="bk"><i class="c"></i><i class="r"></i></div></div><div class="f-desc">${desc}${it.note ? `<div class="f-note">✎ ${nl(it.note)}</div>` : ''}</div>`;
  }
  return `<div class="f-cap">${n && n.type === 'node' ? priTag(n.pri || 'TBD') : ''}<b>${esc(it.title || T.name)}</b>${it.edits ? `<button class="scn sm" data-scene="cv:${esc(it.id)}" title="在两键原型里打开这一屏（这个状态）">▶ 原型</button>` : T.scene ? `<button class="scn sm" data-scene="${T.scene}" title="在两键原型里打开这个场景">▶ 原型</button>` : ''}</div><div class="sps">${T.states.map((s, i) => `<button class="sp ${i === st ? 'on' : ''}" data-st="${i}">${esc(s.n)}${editedAt(it, i) ? ' ✎' : ''}</button>`).join('')}</div><div class="bezel ${T.o}"><div class="glass"><div class="os">${T.r(st)}</div></div><div class="bk"><i class="c"></i><i class="r"></i></div></div><div class="f-desc">${esc(T.states[st].d)}${it.note ? `<div class="f-note">✎ ${nl(it.note)}</div>` : ''}</div>`;
}
function clsOf(it){
  let c = 'it ' + it.type;
  if (it.type === 'node' || it.type === 'free') c += ' ' + (it.pri || 'TBD');
  if (it.type === 'region' && it.pri) c += ' ' + it.pri;
  if (it.type === 'note') c += ' ' + (it.color || 'y');
  if (it.type === 'sketch') c += ' skc';
  if (it.type === 'screen'){ const T = SCR[it.tpl]; c += ' frame ' + (T ? T.o : 'p') + (typeof it.html === 'string' ? ' custom' : ''); }
  return c;
}

/* ---------- 渲染 ---------- */
function render(){
  world.className = 'mode-' + S.mode;
  const seen = new Set();
  for (const it of S.items){
    seen.add(it.id);
    let el = els.get(it.id);
    if (!el){ el = document.createElement('div'); el.dataset.id = it.id; layer.appendChild(el); els.set(it.id, el); }
    if (editing !== it.id){ const h = cardHTML(it); if (sigs.get(it.id) !== h){ el.innerHTML = h; sigs.set(it.id, h); } }
    const base = clsOf(it);
    if (el.dataset.base !== base){ el.className = base; el.dataset.base = base; }
    el.classList.toggle('sel', !!sel && sel.kind === 'item' && sel.id === it.id);
    el.classList.toggle('dim', isDim(it));
    el.classList.toggle('hid', collapsedHidden(it));
    el.classList.toggle('off', S.mode !== 'tree' && it.type !== 'node');
    el.style.rotate = it.type === 'note' ? noteRot(it.id) + 'deg' : '';
  }
  for (const [id, el] of els) if (!seen.has(id)){ el.remove(); els.delete(id); sigs.delete(id); sizes.delete(id); disp.delete(id); }
  for (const [id, el] of els){ if (el.classList.contains('hid')) continue; sizes.set(id, {w:el.offsetWidth, h:el.offsetHeight}); }
  drawOverlay();
  renderLegend();
}

/* ---------- 布局：结构图（默认，自上而下分栏）/ 左右脑图 ---------- */
function orderedRegions(){
  const root = S.items.find(i => i.type === 'root'); if (!root) return [];
  const rs = kids(root.id), idx = r => { const i = ORDER.indexOf(r.id); return i < 0 ? ORDER.length + rs.indexOf(r) : i; };
  return rs.slice().sort((a, b) => idx(a) - idx(b));
}
function layoutTree(){ return S.layout === 'mind' ? layoutMind() : layoutOrg(); }
function layoutOrg(){
  const root = S.items.find(i => i.type === 'root'); if (!root) return;
  const rs = sz(root.id); root.x = 0; root.y = -rs.h - RGAP;
  const scr = n => n.collapsed ? [] : screensOf(n.id);
  const ch = n => n.collapsed ? [] : kids(n.id);
  let cx = 0;
  for (const r of orderedRegions()){
    let colW = sz(r.id).w;
    r.x = cx; r.y = 0;
    const place = (n, x, y) => {           // 返回该块占用的底边
      const s = sz(n.id); n.x = x; n.y = y;
      let right = x + s.w, bottom = y + s.h, sx = x + s.w + SG;
      for (const q of scr(n)){ const qs = sz(q.id); q.x = sx; q.y = y; sx += qs.w + SG2; right = sx - SG2; bottom = Math.max(bottom, y + qs.h); }
      colW = Math.max(colW, right - cx);
      let cy = bottom + VGO;
      for (const c of ch(n)){ cy = place(c, x + IND, cy) + VGO; }
      return ch(n).length ? cy - VGO : bottom;
    };
    const rh = sz(r.id).h; let cy = rh + 44;
    for (const c of ch(r)) cy = place(c, cx + IND, cy) + VGO;
    for (const q of scr(r)){ q.x = cx + sz(r.id).w + SG; q.y = 0; colW = Math.max(colW, q.x + sz(q.id).w - cx); }
    cx += colW + CG;
  }
}
function layoutMind(){
  const root = S.items.find(i => i.type === 'root'); if (!root) return;
  const rs = sz(root.id); root.x = -rs.w/2; root.y = -rs.h/2;
  const ch = n => n.collapsed ? [] : kids(n.id);
  const scr = n => n.collapsed ? [] : screensOf(n.id);
  const blockW = n => { const s = sz(n.id), sc = scr(n); return s.w + (sc.length ? SG + sc.reduce((a, x) => a + sz(x.id).w, 0) + SG2*(sc.length - 1) : 0); };
  const blockH = n => Math.max(sz(n.id).h, ...scr(n).map(x => sz(x.id).h));
  const gap = d => d === 1 ? 80 : VG;
  const memo = new Map();
  const subH = n => { if (memo.has(n.id)) return memo.get(n.id); const k = ch(n), own = blockH(n);
    const v = k.length ? Math.max(own, k.reduce((a, c) => a + subH(c), 0) + gap(2)*(k.length - 1)) : own; memo.set(n.id, v); return v; };
  for (const side of [1, -1]){
    const top = kids(root.id).filter(r => (r.side === 'L' ? -1 : 1) === side); if (!top.length) continue;
    const maxW = []; const walk = (n, d) => { maxW[d] = Math.max(maxW[d] || 0, blockW(n)); ch(n).forEach(c => walk(c, d + 1)); }; top.forEach(t => walk(t, 1));
    const colX = []; colX[1] = side > 0 ? root.x + rs.w + HG : root.x - HG;
    for (let d = 2; d < maxW.length + 1; d++) colX[d] = colX[d - 1] + side*((maxW[d - 1] || 0) + HG);
    const place = (n, d, yTop) => {
      const h = subH(n), s = sz(n.id);
      n.x = side > 0 ? colX[d] : colX[d] - s.w; n.y = yTop + h/2 - s.h/2;
      let sx = side > 0 ? n.x + s.w + SG : n.x - SG;
      for (const x of scr(n)){ const ss = sz(x.id); if (side > 0){ x.x = sx; sx += ss.w + SG2; } else { x.x = sx - ss.w; sx -= ss.w + SG2; } x.y = yTop + h/2 - ss.h/2; }
      const k = ch(n); if (!k.length) return;
      const sum = k.reduce((a, c) => a + subH(c), 0) + gap(d + 1)*(k.length - 1); let cy = yTop + (h - sum)/2;
      for (const c of k){ place(c, d + 1, cy); cy += subH(c) + gap(d + 1); }
    };
    const total = top.reduce((a, t) => a + subH(t), 0) + gap(1)*(top.length - 1); let y = -total/2;
    for (const t of top){ place(t, 1, y); y += subH(t) + gap(1); }
  }
}

/* ---------- 布局：泳道 / 四象限 ---------- */
let laneH = [];
function laneLayout(){
  const m = new Map(), feats = S.items.filter(i => i.type === 'node'); laneH = [];
  PRIS.forEach((p, i) => { let y = LTOP; feats.filter(f => (f.pri || 'TBD') === p).sort((a, b) => score(b) - score(a))
    .forEach(f => { m.set(f.id, {x:i*LW + 30, y}); y += sz(f.id).h + 16; }); laneH[i] = y; });
  return m;
}
const mxX = v => (v - 20)/80*MW, myY = v => MH - (v - 20)/80*MH;
function matrixLayout(){
  const m = new Map(), placed = [];
  const feats = S.items.filter(i => i.type === 'node');
  const arr = feats.filter(f => f.sc).map(f => { const s = sz(f.id); return {id:f.id, x:clamp(mxX(feas(f.sc)) - s.w/2, -40, MW - s.w + 40), y:myY(reason(f.sc)) - s.h/2, w:s.w, h:s.h}; })
    .sort((a, b) => a.y - b.y || a.x - b.x);
  for (const r of arr){ let moved = true, g = 0;
    while (moved && g++ < 60){ moved = false; for (const q of placed){ if (r.x < q.x + q.w + 8 && r.x + r.w + 8 > q.x && r.y < q.y + q.h + 8 && r.y + r.h + 8 > q.y){ r.y = q.y + q.h + 8; moved = true; } } }
    placed.push(r); m.set(r.id, {x:r.x, y:r.y}); }
  feats.filter(f => !f.sc).forEach((f, i) => m.set(f.id, {x:i*256, y:MH + 140}));
  return m;
}
function targets(){
  const t = new Map();
  for (const it of S.items) t.set(it.id, {x:it.x, y:it.y});
  if (S.mode === 'lane') for (const [id, p] of laneLayout()) t.set(id, p);
  if (S.mode === 'matrix') for (const [id, p] of matrixLayout()) t.set(id, p);
  return t;
}
function drawOverlay(){
  if (S.mode === 'lane'){
    const feats = S.items.filter(i => i.type === 'node'); laneLayout();
    const H = Math.max(640, ...laneH) + 40;
    overlay.innerHTML = PRIS.map((p, i) => { const list = feats.filter(f => (f.pri || 'TBD') === p);
      const q = list.filter(f => f.sc && quad(f.sc).k === 'hard').length;
      return `<div class="lane" data-lane="${p}" style="--lc:${PRI_VAR[p]};left:${i*LW + 12}px;top:0;width:${LW - 24}px;height:${H}px"><div class="lane-h"><div class="lp">${PRI_LABEL[p]}</div><div class="ln">${PRI_NAME[p]}</div><div class="lc">${list.length} 项${q ? ` · ${q} 项要攻坚` : ''} · 拖进来 = 改优先级</div></div></div>`; }).join('');
  } else if (S.mode === 'matrix'){
    const X = mxX(60), Y = myY(60), g = 10;
    overlay.innerHTML = `
      <div class="mx-q hard" style="left:0;top:0;width:${X - g}px;height:${Y - g}px"></div>
      <div class="mx-q go" style="left:${X + g}px;top:0;width:${MW - X - g}px;height:${Y - g}px"></div>
      <div class="mx-q drop" style="left:0;top:${Y + g}px;width:${X - g}px;height:${MH - Y - g}px"></div>
      <div class="mx-q easy" style="left:${X + g}px;top:${Y + g}px;width:${MW - X - g}px;height:${MH - Y - g}px"></div>
      <div class="mx-ql" style="left:28px;top:26px;color:var(--hard)">攻坚<small>值得做，但难或贵。先拆风险、做验证，再决定进不进首版。</small></div>
      <div class="mx-ql" style="left:${MW - 368}px;width:340px;text-align:right;top:26px;color:var(--go)">先做<small>又该做又做得了：首版主路径优先排这里。</small></div>
      <div class="mx-ql" style="left:28px;top:${MH - 120}px;color:var(--drop)">先放<small>价值和把握都不够，砍或往后放。</small></div>
      <div class="mx-ql" style="left:${MW - 368}px;width:340px;text-align:right;top:${MH - 120}px;color:var(--easy)">顺手<small>容易做但不是刚需，彩蛋或后续版本。</small></div>
      <div class="mx-ax" style="left:0;top:${MH + 22}px;width:${MW}px;text-align:center">可行性 →（技术把握 60% + 硬件代价反向 40%）</div>
      <div class="mx-ax" style="left:-34px;top:${MH/2}px;transform:rotate(-90deg) translateX(-50%);transform-origin:0 0">合理性 →（用户价值 60% + 使用频次 40%）</div>`;
  } else overlay.innerHTML = '';
}

/* ---------- 位置同步与连线 ---------- */
let tweenRaf = 0;
function sync(animate){
  const t = targets();
  cancelAnimationFrame(tweenRaf);
  if (!animate){ for (const [id, p] of t) disp.set(id, {x:p.x, y:p.y}); applyAll(); return; }
  const from = new Map(); for (const [id, p] of t) from.set(id, disp.get(id) || p);
  const t0 = performance.now(), D = 560;
  const step = now => { const k = Math.min(1, (now - t0)/D), e = 1 - Math.pow(1 - k, 3);
    for (const [id, p] of t){ const f = from.get(id); disp.set(id, {x:f.x + (p.x - f.x)*e, y:f.y + (p.y - f.y)*e}); }
    applyAll(); if (k < 1) tweenRaf = requestAnimationFrame(step); };
  tweenRaf = requestAnimationFrame(step);
}
function applyAll(ids){
  const list = ids || els.keys();
  for (const id of list){ const el = els.get(id), p = disp.get(id); if (el && p) el.style.transform = `translate(${p.x}px,${p.y}px)`; }
  drawEdges();
}
const visibleEl = id => { const el = els.get(id); return !!el && !el.classList.contains('hid') && !el.classList.contains('off'); };
function rectOf(id){ const p = disp.get(id), s = sz(id); return p ? {x:p.x, y:p.y, w:s.w, h:s.h} : null; }
function curve(a, b){
  const ac = a.x + a.w/2, bc = b.x + b.w/2; let sx, ex;
  if (bc >= ac){ sx = a.x + a.w; ex = b.x; } else { sx = a.x; ex = b.x + b.w; }
  const sy = a.y + a.h/2, ey = b.y + b.h/2, dx = Math.max(30, Math.abs(ex - sx)*0.5)*(ex >= sx ? 1 : -1);
  return {d:`M${sx},${sy} C${sx + dx},${sy} ${ex - dx},${ey} ${ex},${ey}`, mx:(sx + ex)/2, my:(sy + ey)/2};
}
function arc(a, b, side){
  const ax = side > 0 ? a.x + a.w : a.x, bx = side > 0 ? b.x + b.w : b.x, ay = a.y + a.h/2, by = b.y + b.h/2;
  const bulge = Math.min(120, 46 + Math.abs(by - ay)*0.12)*side, ex = side > 0 ? Math.max(ax, bx) : Math.min(ax, bx);
  return {d:`M${ax},${ay} C${ex + bulge},${ay} ${ex + bulge},${by} ${bx},${by}`, mx:ex + bulge*0.75, my:(ay + by)/2};
}
function bus(a, b){            // 根 → 分区：总线式直角折线
  const x1 = a.x + 48, y1 = a.y + a.h, x2 = b.x + 40, y2 = b.y, ym = y2 - 46, r = 14;
  if (Math.abs(x2 - x1) < r*2) return {d:`M${x1},${y1} V${y2}`};
  const s = x2 > x1 ? 1 : -1;
  return {d:`M${x1},${y1} V${ym - r} Q${x1},${ym} ${x1 + s*r},${ym} H${x2 - s*r} Q${x2},${ym} ${x2},${ym + r} V${y2}`};
}
function spine(a, b){           // 父 → 子：左侧脊线
  const x = a.x + 14, y1 = a.y + a.h, ym = b.y + Math.min(b.h/2, 60), r = 10;
  if (b.x < x + r || ym < y1 + r) return curve(a, b);
  return {d:`M${x},${y1} V${ym - r} Q${x},${ym} ${x + r},${ym} H${b.x}`};
}
function drawEdges(){
  if (S.mode !== 'tree') return;
  let h = '', lb = '';
  for (const it of S.items){
    if (!TREE.has(it.type) || !it.parent) continue;
    const p = byId(it.parent); if (!p || !visibleEl(it.id) || !visibleEl(p.id)) continue;
    const a = rectOf(p.id), b = rectOf(it.id); if (!a || !b) continue;
    const col = (it.type === 'node' || it.type === 'region') && it.pri ? PRI_VAR[it.pri] : 'var(--ink3)';
    const g = S.layout === 'org' ? (p.type === 'root' ? bus(a, b) : spine(a, b)) : curve(a, b);
    h += `<path class="e-tree" stroke="${col}" d="${g.d}"/>`;
  }
  for (const it of S.items){
    if (it.type !== 'screen' || !visibleEl(it.id) || !visibleEl(it.for)) continue;
    const a = rectOf(it.for), b = rectOf(it.id); if (!a || !b) continue;
    const my = a.y + Math.min(a.h/2, 60);
    h += `<path class="e-scr" d="${b.x > a.x + a.w && my > b.y + 40 && my < b.y + b.h ? `M${a.x + a.w},${my} H${b.x}` : curve(a, b).d}"/>`;
  }
  /* 关联线（卡与卡之间的「谁通向谁」）：竖排布局下不再画长曲线，改走列与列之间的沟——
     从起点卡左边出来 → 进左侧的沟 → 上到分区标题上方的横向通道 → 到终点那一列的沟 → 下来 → 从左边进终点卡。
     同一列的两张卡只在沟里走一个括号。每条线在沟里、在通道里各占一条车道，互不重叠；终点带箭头。 */
  const regs = S.layout === 'org' ? orderedRegions().filter(r => visibleEl(r.id) && rectOf(r.id)) : [];
  const colOf = it => { let n = it, g = 0; while (n && n.type !== 'region' && g++ < 60) n = byId(n.type === 'screen' || n.type === 'sketch' ? n.for : n.parent); return n && regs.includes(n) ? n : null; };
  const gut = new Map(); let hw = 0;
  const lane = r => { const n = gut.get(r.id) || 0; gut.set(r.id, n + 1); return rectOf(r.id).x - 34 - (n % 9) * 9; };
  const round = (pts, rad = 12) => {
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++){
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const r1 = Math.min(rad, Math.hypot(x1 - x0, y1 - y0)/2, Math.hypot(x2 - x1, y2 - y1)/2);
      const ux = Math.sign(x1 - x0), uy = Math.sign(y1 - y0), vx = Math.sign(x2 - x1), vy = Math.sign(y2 - y1);
      d += ` L${x1 - ux*r1},${y1 - uy*r1} Q${x1},${y1} ${x1 + vx*r1},${y1 + vy*r1}`;
    }
    const e = pts[pts.length - 1]; return d + ` L${e[0]},${e[1]}`;
  };
  for (const l of S.links){
    if (!visibleEl(l.from) || !visibleEl(l.to)) continue;
    const a = rectOf(l.from), b = rectOf(l.to); if (!a || !b) continue;
    const fa = byId(l.from), tb = byId(l.to), ca = colOf(fa), cb = colOf(tb);
    const on = sel && ((sel.kind === 'link' && sel.id === l.id) || (sel.kind === 'item' && (sel.id === l.from || sel.id === l.to)));
    let g;
    if (ca && cb){
      const ay = a.y + Math.min(a.h/2, 60) + 18, by = b.y + Math.min(b.h/2, 60) - 18, ga = lane(ca);
      if (ca === cb) g = {d:round([[a.x, ay], [ga, ay], [ga, by], [b.x - 2, by]]), mx:ga, my:(ay + by)/2, side:1};
      else { const gb = lane(cb), y = -30 - (hw++ % 8) * 10; g = {d:round([[a.x, ay], [ga, ay], [ga, y], [gb, y], [gb, by], [b.x - 2, by]]), mx:(ga + gb)/2, my:y}; }
    } else {
      const side = sideOf(fa), near = Math.abs((a.x + a.w/2) - (b.x + b.w/2)) < 220 && sideOf(tb) === side;
      g = near ? arc(a, b, side) : curve(a, b);
    }
    h += `<path class="e-link ${on ? 'sel' : ''}" data-f="${esc(l.from)}" data-t="${esc(l.to)}" marker-end="url(#lk-arr)" d="${g.d}"/><path class="hit" data-link="${esc(l.id)}" d="${g.d}"/>`;
    if (l.label) lb += `<div class="lk ${on ? 'sel' : ''} ${g.side ? 'gs' : ''}" data-link="${esc(l.id)}" data-f="${esc(l.from)}" data-t="${esc(l.to)}" style="left:${g.mx}px;top:${g.my}px">${esc(l.label)}</div>`;
  }
  const z = freeZone();
  svg.innerHTML = '<defs><marker id="lk-arr" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1 1.5 8.5 5 1 8.5" fill="none" stroke="context-stroke" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>' + z.h + h;
  labels.innerHTML = z.lb + lb;
}
/* 指到一张卡：和它有关的关联线和标签亮起来，其余保持很淡 */
function hotLinks(id){
  svg.querySelectorAll('.e-link').forEach(x => x.classList.toggle('hot', !!id && (x.dataset.f === id || x.dataset.t === id)));
  labels.querySelectorAll('.lk').forEach(x => x.classList.toggle('hot', !!id && (x.dataset.f === id || x.dataset.t === id)));
}
layer.addEventListener('pointerover', e => { const c = e.target.closest('[data-id]'); hotLinks(c ? c.dataset.id : null); });
layer.addEventListener('pointerleave', () => hotLinks(null));

/* ---------- 视图 ---------- */
function applyView(){
  const v = S.view; world.style.transform = `translate(${v.x}px,${v.y}px) scale(${v.k})`;
  let g = 22*v.k; while (g < 9) g *= 4;
  vp.style.backgroundSize = `${g}px ${g}px`; vp.style.backgroundPosition = `${v.x}px ${v.y}px`;
  $('#zl').textContent = Math.round(v.k*100) + '%';
}
let viewRaf = 0;
function animateView(to, D=520){
  const from = {...S.view}, t0 = performance.now(); cancelAnimationFrame(viewRaf);
  const step = now => { const k = Math.min(1, (now - t0)/D), e = 1 - Math.pow(1 - k, 3);
    S.view = {x:from.x + (to.x - from.x)*e, y:from.y + (to.y - from.y)*e, k:from.k + (to.k - from.k)*e}; applyView();
    if (k < 1) viewRaf = requestAnimationFrame(step); else save(); };
  viewRaf = requestAnimationFrame(step);
}
function zoomAt(cx, cy, f){
  const v = S.view, k2 = clamp(v.k*f, 0.08, 2.5), r = k2/v.k;
  S.view = {x:cx - (cx - v.x)*r, y:cy - (cy - v.y)*r, k:k2}; applyView(); save();
}
function fit(animate=true){
  const t = targets(); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x, y, w, h) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + w); y1 = Math.max(y1, y + h); };
  for (const it of S.items){ if (!visibleEl(it.id)) continue; const p = t.get(it.id), s = sz(it.id); if (p) add(p.x, p.y, s.w, s.h); }
  if (S.mode === 'lane') add(0, 0, PRIS.length*LW, 400);
  if (S.mode === 'matrix') add(-80, -20, MW + 120, MH + 80);
  if (!isFinite(x0)) return;
  const W = innerWidth, Hh = innerHeight, padT = 86, padB = 70, padX = 40;
  const k = clamp(Math.min((W - padX*2)/(x1 - x0), (Hh - padT - padB)/(y1 - y0)), 0.08, 1.1);
  const to = {k, x:(W - (x1 - x0)*k)/2 - x0*k, y:padT + (Hh - padT - padB - (y1 - y0)*k)/2 - y0*k};
  if (animate) animateView(to); else { S.view = to; applyView(); }
}
function focusStart(){
  const root = S.items.find(i => i.type === 'root'); if (!root || S.layout !== 'org'){ fit(false); return; }
  const regs = orderedRegions(), stop = regs[3] ? regs[3].x - CG/2 : root.x + 2000;
  const k = clamp((innerWidth - 80)/(stop - root.x), 0.3, 0.8);
  S.view = {k, x:40 - root.x*k, y:96 - root.y*k}; applyView();
}
function flyTo(id){
  const p = disp.get(id), s = sz(id); if (!p) return;
  const k = Math.max(S.view.k, 0.85), W = innerWidth - (document.body.classList.contains('insp-open') ? 384 : 0);
  animateView({k, x:W/2 - (p.x + s.w/2)*k, y:innerHeight/2 - (p.y + s.h/2)*k});
}
const toWorld = (cx, cy) => ({x:(cx - S.view.x)/S.view.k, y:(cy - S.view.y)/S.view.k});

/* ---------- 存储与撤销 ---------- */
let saveT = 0;
function save(){
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    try { localStorage.setItem(STORE, JSON.stringify({v:1, seed:S.seedV, items:S.items, links:S.links, mode:S.mode, layout:S.layout, view:S.view, theme:S.theme, filter:[...S.filter]})); setSave(true); }
    catch (e){ setSave(false); }
    postNodes();
  }, 300);
}
function setSave(ok){ const el = $('#save'); el.classList.toggle('warn', !ok); el.textContent = ok ? (GENERIC ? '' : '11-11 两个模式 · ') + '已自动保存 ' + new Date().toTimeString().slice(0, 5) : '⚠ 浏览器存不了，请导出 JSON'; }
function load(){ try { const raw = localStorage.getItem(STORE); if (!raw) return null; const d = JSON.parse(raw); return d && Array.isArray(d.items) && d.items.length ? d : null; } catch (e){ return null; } }
const undoS = [], redoS = [];
const snap = () => JSON.stringify({items:S.items, links:S.links});
function checkpoint(){ undoS.push(snap()); if (undoS.length > 120) undoS.shift(); redoS.length = 0; }
function restore(s){
  const d = JSON.parse(s); S.items = d.items; S.links = d.links;
  if (sel && !(sel.kind === 'item' ? byId(sel.id) : S.links.find(l => l.id === sel.id))) sel = null;
  render(); sync(false); refreshInspector(); save();
}
function undo(){ if (!undoS.length) return toast('没有可撤销的操作'); redoS.push(snap()); restore(undoS.pop()); toast('已撤销'); }
function redo(){ if (!redoS.length) return toast('没有可重做的操作'); undoS.push(snap()); restore(redoS.pop()); toast('已重做'); }
let toastT = 0;
function toast(msg, act){
  const t = $('#toast'); t.innerHTML = esc(msg) + (act ? `<button>${esc(act.label)}</button>` : '');
  if (act) t.querySelector('button').onclick = () => { act.fn(); t.classList.remove('on'); };
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), act ? 5200 : 2200);
}

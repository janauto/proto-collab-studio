/* ============ 新增：自由节点 · 自由区排列 · AI 生成（Claude）· 与原型互通 ============ */
const FREE_COL = 316, FREE_GAP = 26;

/* ---------- 自由区：放在主线下方，按关联对齐到主线的列，互不干涉 ---------- */
function mainBox(){
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const it of S.items){
    if (it.type === 'free' || it.type === 'note' || !visibleEl(it.id)) continue;
    const r = rectOf(it.id); if (!r) continue;
    x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h);
  }
  return isFinite(x0) ? {x0, y0, x1, y1} : {x0:0, y0:0, x1:1200, y1:600};
}
function anchorOf(f){
  for (const l of S.links){
    const o = l.from === f.id ? l.to : l.to === f.id ? l.from : null; if (!o) continue;
    const t = byId(o); if (t && t.type !== 'free' && t.type !== 'note') return t;
  }
  return null;
}
function arrangeFree(quiet){
  const free = S.items.filter(i => i.type === 'free');
  if (!free.length){ if (!quiet) toast('还没有自由节点：点 ✦ AI 生成，或从版型库拿一张「自由节点」'); return; }
  if (S.mode !== 'tree') setMode('tree');
  if (!quiet) checkpoint();
  const b = mainBox(), top = b.y1 + 220, maxW = Math.max(1400, b.x1 - b.x0);
  const ax = a => (disp.get(a.id) || a).x;
  const list = free.map(f => ({f, a:anchorOf(f), sc:screensOf(f.id)})).sort((p, q) => (p.a ? ax(p.a) : 1e9) - (q.a ? ax(q.a) : 1e9));
  let x = b.x0, y = top, rowH = 0;
  for (const {f, sc} of list){                       // 自由节点 + 它的界面算一个块，从左往右排，满一行换行
    const fs = sz(f.id), w = fs.w + sc.reduce((s, q) => s + SG2 + sz(q.id).w, 0), h = Math.max(fs.h, ...sc.map(q => sz(q.id).h));
    if (x > b.x0 && x + w > b.x0 + maxW){ x = b.x0; y += rowH + 60; rowH = 0; }
    f.x = x; f.y = y; let sx = x + fs.w + SG2;
    for (const q of sc){ q.x = sx; q.y = y; sx += sz(q.id).w + SG2; }
    x += w + 70; rowH = Math.max(rowH, h);
  }
  sync(true); save();
  if (!quiet) toast(`已把 ${free.length} 个自由节点按关联排到自由区`, {label:'撤销', fn:undo});
}
function freeZone(){
  if (S.mode !== 'tree') return {h:'', lb:''};
  const fr = S.items.filter(i => i.type === 'free' && visibleEl(i.id));
  const rs = fr.concat(S.items.filter(i => i.type === 'screen' && fr.some(f => f.id === i.for) && visibleEl(i.id))).map(i => rectOf(i.id)).filter(Boolean);
  if (!rs.length) return {h:'', lb:''};
  const P = 34, x = Math.min(...rs.map(r => r.x)) - P, y = Math.min(...rs.map(r => r.y)) - P - 26;
  const w = Math.max(...rs.map(r => r.x + r.w)) + P - x, h = Math.max(...rs.map(r => r.y + r.h)) + P - y;
  return {h:`<rect class="fz" x="${x}" y="${y}" width="${w}" height="${h}" rx="30"/>`,
    lb:`<div class="fzl" style="left:${x + 22}px;top:${y + 16}px">自由区 · 不影响主线原型 <button data-arr>排列</button></div>`};
}
function newFree(c){
  const p = c || viewCenter();
  addItem({id:uid('free'), type:'free', title:'新的想法', sub:'', pri:'TBD', x:p.x - 140, y:p.y - 60});
  setTimeout(() => startEdit(S.items[S.items.length - 1].id), 30);
}
function mergeFree(it, parent){
  const p = byId(parent); if (!p) return;
  checkpoint();
  it.type = childTypeFor(p) === 'node' ? 'node' : 'node'; it.parent = p.id;
  if (!it.pri || it.pri === 'TBD') it.pri = p.pri || ancestors(p).find(a => a.pri)?.pri || 'TBD';
  it.verdict = it.verdict || '待验证'; it.evid = it.evid || '未验证'; it.sc = it.sc || {v:3, f:3, k:3, c:3};
  render(); placeChild(p, it); sync(true); save(); refreshInspector();
  toast(`「${it.title}」已并入「${p.title}」，成为主线功能卡`, {label:'撤销', fn:undo});
}

/* ---------- 与原型互通（在合成文件里运行时） ---------- */
const IN_PACK = window.parent !== window;
function goScene(k){
  if (GENERIC && !MVP_PROTO) return toast('这个产品还没有可操作的原型：流程用卡片和连线表达');
  if (!k) return toast('这张卡还没关联原型场景：在右侧面板选一个');
  if (IN_PACK) parent.postMessage({bc:'goScene', scene:k}, '*');
  else toast('单独打开画布时没法跳：请打开「磁吸背夹3.0_两键交互原型.html」');
}
const SERVER = (() => { try { return !!(IN_PACK && parent.BACKCLIP_SERVER); } catch (e){ return false; } })();
/* 并入基线更新：只加基线里新出现的卡 / 屏 / 连线，并把这一版改过口径的那些卡（SEED_TOUCH）的文字更新；别的卡、位置、批注都不动。可撤销 */
/* 原型改了（系统升级），画布跟着并入新基线：加新卡 / 新屏 / 新连线，并只更新「这份画布的基线版本之后」改过口径的卡；
   别的卡、位置、批注、团队的修改都不动。auto = 打开画布时发现落后自动并入；存到服务器是一条「基线同步」修订，可撤回 */
let SAVE_REASON = '';
function mergeSeed(auto){
  checkpoint();
  const from = S.seedV || 0, by = typeof SEED_TOUCH_BY === 'object' ? SEED_TOUCH_BY : null;
  const touch = new Set(by ? Object.keys(by).filter(v => +v > from).flatMap(v => by[v]) : SEED_TOUCH);
  const d = seedData(), have = new Set(S.items.map(i => i.id)); let add = 0, upd = 0;
  for (const it of d.items){
    if (!have.has(it.id)){ S.items.push(it); add++; continue; }
    if (!touch.has(it.id)) continue;
    const cur = byId(it.id);
    for (const f of ['title', 'sub', 'why', 'how', 'mvp', 'risk', 'pri', 'verdict', 'scene', 'latin']) if (it[f] !== undefined) cur[f] = it[f];
    upd++;
  }
  for (const l of d.links){ const c = S.links.find(x => x.id === l.id); if (c) c.label = l.label; else if (byId(l.from) && byId(l.to)) S.links.push(l); }
  S.seedV = SEED_VERSION; SAVE_REASON = 'baseline';
  sel = null; sigs.clear(); refreshInspector(); render(); layoutTree(); placeLooseNotes(); if (S.mode !== 'tree') setMode('tree'); sync(false); arrangeFree(true); renderLegend(); focusStart(); save();
  toast(`${auto ? '原型更新了，画布已自动并入' : '已并入'}基线 v${SEED_VERSION}：新增 ${add} 张，更新 ${upd} 张${SERVER ? '（存成一条「基线同步」记录，可在项目 → 版本里撤回）' : ''}`, {label:'撤销', fn:undo});
}
function applyRemote(d){
  if (!d || !Array.isArray(d.items)) return;
  const relayout = !!d.relayout;   // 服务器刚从模板 / 空白框架建好的画布：位置没排过，第一次打开时自动排版并存回去
  S.items = d.items; S.links = Array.isArray(d.links) ? d.links : []; S.seedV = +d.seed || 0;
  if (sel && !(sel.kind === 'item' ? byId(sel.id) : S.links.find(l => l.id === sel.id))) sel = null;
  sigs.clear(); render();
  const placed = placePending();   // 外部 AI 经 MCP 新建的卡片：按真实尺寸排到父卡下面 / 功能卡旁边
  if (relayout){ if (S.mode !== 'tree') setMode('tree'); layoutTree(); placeLooseNotes(); }
  sync(false); refreshInspector(); renderLegend();
  if (relayout){ arrangeFree(true); focusStart(); setTimeout(() => { render(); layoutTree(); placeLooseNotes(); sync(false); arrangeFree(true); focusStart(); save();
    toast('画布建好了：选中一张卡按 Tab 加子卡、Enter 加同级，A 让 AI 起稿，⌘Z 撤销；改动自动保存，大家看到同一份'); }, 300); }
  try { localStorage.setItem(STORE, JSON.stringify({v:1, seed:S.seedV, items:S.items, links:S.links, mode:S.mode, layout:S.layout, view:S.view, theme:S.theme, filter:[...S.filter]})); } catch (e){}
  specMigrate();
  postNodes(true);
  if (placed && !relayout) setTimeout(save, 200);
  if (!GENERIC && S.seedV < SEED_VERSION) setTimeout(() => { if (S.seedV < SEED_VERSION) mergeSeed(true); }, 400);   // 服务器上的画布落后于原型：自动并入，谁先打开谁并（只有磁吸背夹有原型基线）
}
function postNodes(noState){
  if (!IN_PACK) return;
  if (SERVER && !noState) { parent.postMessage({bc:'state', data:{items:S.items, links:S.links, seed:S.seedV}, reason:SAVE_REASON}, '*'); SAVE_REASON = ''; }
  parent.postMessage({bc:'nodes', list:S.items.filter(i => i.type === 'node' || i.type === 'free').map(i => ({id:i.id, type:i.type, title:i.title || '', pri:i.pri || 'TBD', verdict:i.verdict || '', scene:i.scene || '', sub:i.sub || ''})), screens:screensForProto()}, '*');
}
/* ---------- 版型的各个状态：每个状态单独存改版（it.edits[key]），改一处可同步到同一屏的其它状态 ----------
   it.html 始终是「当前显示的状态」那一版（没改过就没有），it.edits 是全部改过的状态；原型按 key 替换同一时刻的屏 */
const tplOf = it => TPL[it.tpl] || TPL[LEGACY_TPL[it.tpl]] || null;
const keyAt = (it, st) => { const T = tplOf(it); return T ? T.st[clamp(st ?? it.st ?? 0, 0, T.st.length - 1)][2] : ''; };
const editedAt = (it, st) => !!(it.edits && it.edits[keyAt(it, st)] != null);
const baseOf = key => (window.BC && key ? window.BC.snap(key) : '');
const fragBody = h => new DOMParser().parseFromString(`<!doctype html><body>${h || ''}</body>`, 'text/html').body;
function unwrapScr(h){ const b = fragBody(h), k = [...b.children]; return k.length === 1 && k[0].classList.contains('scr') && !b.textContent.replace(k[0].textContent, '').trim() ? k[0].innerHTML : h; }
const sameHTML = (a, b) => cleanHTML(unwrapScr(a)).replace(/\s+/g, ' ').trim() === cleanHTML(unwrapScr(b)).replace(/\s+/g, ' ').trim();
/* 这一版型各状态基线里的全部交互（给 AI 当「可用动作」）：{a, v, t} */
function actsOf(T){
  const seen = new Map();
  for (const s of (T ? T.st : [])) for (const el of fragBody(baseOf(s[2])).querySelectorAll('[data-a]')){
    const a = el.dataset.a, v = el.dataset.v || '', k = a + '|' + v;
    if (!seen.has(k)) seen.set(k, {a, v, t:(el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 20)});
  }
  return [...seen.values()];
}
/* 对照原型的动作表：去掉原型里不存在的 data-a；列出「基线有、这一版没有」的交互；none = 基线有交互、这一版一个都没有 */
function bindCheck(html, key){
  const known = new Set((window.BC && window.BC.acts) || []), b = fragBody(html);
  let unknown = 0;
  for (const el of b.querySelectorAll('[data-a]')) if (!known.has(el.dataset.a)){ el.removeAttribute('data-a'); el.removeAttribute('data-v'); unknown++; }
  const have = new Set([...b.querySelectorAll('[data-a]')].map(el => el.dataset.a + '|' + (el.dataset.v || '')));
  const lost = [], seen = new Set(), base = key ? fragBody(baseOf(key)) : null;
  if (base) for (const el of base.querySelectorAll('[data-a]')){
    const k = el.dataset.a + '|' + (el.dataset.v || ''); if (have.has(k) || seen.has(k)) continue; seen.add(k);
    lost.push((el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 12) || el.dataset.a);
  }
  return {html:unknown ? b.innerHTML : html, unknown, lost, none:!!(base && !have.size && base.querySelector('[data-a]'))};
}
function setEdit(it, key, html){ it.edits = it.edits || {}; it.edits[key] = html; it.edited = true; it.editBase = it.editBase || {}; it.editBase[key] = fpOf(key); if (key === keyAt(it)) it.html = html; }
/* 原型这一屏的指纹：去掉时间数字、随机 id，只看结构和文字；原型（系统升级）改了这一屏，指纹就变 */
function fpOf(key){
  const s = baseOf(key).replace(/\s(id|href|xlink:href)="[^"]*"/g, '').replace(/url\(#[^)]*\)/g, '').replace(/\d+/g, '#').replace(/\s+/g, ' ');
  let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h.toString(36);
}
/* 哪些状态的改版是在旧版原型上做的（没有指纹的老改版也算：不知道基于哪一版） */
const staleKeys = it => !it.edits || !tplOf(it) ? [] : Object.keys(it.edits).filter(k => it.edits[k] != null && !(it.editBase && it.editBase[k] && it.editBase[k] === fpOf(k)));
/* AI 回来的 HTML：清洗 → 拆掉孤立的 .scr 外层 → 规范纠正 → 对照动作表 */
function fixEdited(h, key){
  const f = fitSpec(unwrapScr(cleanHTML(h).replace(/\sdata-target="[^"]*"/g, '')));
  const b = bindCheck(f.html, key);
  return {html:b.html, fixed:f.fixed, unknown:b.unknown, lost:b.lost};
}
/* 老存档里 AI 画 / 改过的屏（11-11 之前没经过规范纠正）：打开时纠正一次，记一笔、保存；specV 标记避免反复跑 */
function specMigrate(){
  let n = 0, moved = 0;
  for (const it of S.items){
    if (it.type !== 'screen' || typeof it.html !== 'string') continue;
    if (!(it.specV >= 1)){ const f = fitSpec(cleanHTML(it.html)); if (f.fixed){ it.html = f.html; it.changes = (it.changes || []).concat(`按规范纠正 ${f.fixed} 处`); n++; } }
    if (!(it.specV >= 2) && tplOf(it) && !it.edits){ it.edits = {[keyAt(it)]:it.html}; moved++; }   // 11-11 起每个状态单独存
    it.specV = 2;
  }
  if (n || moved){ sigs.clear(); render(); sync(false); save(); }
  if (n) setTimeout(() => toast(`已按屏幕规范纠正 ${n} 屏 AI 画的界面（字号、写死的颜色、列表行结构）`), 900);
  return n;
}
/* 改过的基线屏带上「版型:状态」（原型按它替换同一屏）；AI 新画的屏 key 为空（原型左栏单独列出） */
function screensForProto(){
  const out = [];
  for (const i of S.items){
    if (i.type !== 'screen') continue;
    const T = tplOf(i), f = byId(i.for), cur = keyAt(i);
    if (T && i.edits){   // 版型屏：每个改过的状态一条；fam = 同一屏的全部状态（原型据此提示「其它状态还没跟着改」）
      const fam = T.st.map(s => [s[2], s[0]]);
      for (const [key, html] of Object.entries(i.edits)){
        const s = T.st.find(x => x[2] === key); if (!s || typeof html !== 'string') continue;
        out.push({id:i.id, key, cur:key === cur, curKey:cur, title:i.title || `${T.name} · ${s[0]}`, html, changes:(i.changes || []).slice(-5), node:i.id, fam, sub:i.desc || '', stale:staleKeys(i).includes(key)});
      }
    } else if (typeof i.html === 'string') out.push({id:i.id, key:'', title:i.title || '', html:i.html, changes:(i.changes || []).slice(-5), node:i.id, how:f && f.type === 'free' ? String(f.how || '') : '', sub:i.desc || (f && f.sub) || ''});
  }
  return out;
}
addEventListener('message', e => {
  const d = e.data || {};
  if (d.bc === 'focus'){ const it = byId(d.id); if (!it) return toast('画布里没有这张卡了'); if (S.mode !== 'tree') setMode('tree'); select({kind:'item', id:it.id}); flyTo(it.id); }
  if (d.bc === 'hello') postNodes(true);
  if (d.bc === 'load') applyRemote(d.data);
  if (d.bc === 'getState') parent.postMessage({bc:'state', data:{items:S.items, links:S.links}}, '*');
});
document.addEventListener('click', e => {
  const a = e.target.closest('[data-nav]'); if (!a || !IN_PACK) return;
  e.preventDefault(); parent.postMessage({bc:'tab', tab:a.dataset.nav}, '*');
});

/* ---------- AI 生成：浏览器 → 本机代理（ai_proxy.py，密钥只在代理里）→ Claude ---------- */
const AI_KEY = 'backclip3.canvas.ai';
const aiCfg = (() => { try { return Object.assign({url:'http://127.0.0.1:8787', n:1, mode:'ui'}, JSON.parse(localStorage.getItem(AI_KEY) || '{}')); } catch (e){ return {url:'http://127.0.0.1:8787', n:1, mode:'ui'}; } })();
if (GENERIC) aiCfg.mode = 'node';   // 新产品没有背夹屏的界面规范，AI 只生成卡片
const aiSave = () => { try { localStorage.setItem(AI_KEY, JSON.stringify({url:aiCfg.url, n:aiCfg.n, mode:aiCfg.mode})); } catch (e){} };
function toggleAI(force){
  const on = force ?? !$('#ai').classList.contains('open');
  if (on && $('#lib').classList.contains('open')) toggleLib(false);
  if (on && $('#mat').classList.contains('open')) toggleMat(false);
  $('#ai').classList.toggle('open', on); document.body.classList.toggle('lib-open', on || $('#lib').classList.contains('open')); $('#bAI').classList.toggle('on', on);
  if (on){ aiFocusUI(); if (!aiCfg.ok) aiPing(); setTimeout(() => $('#aiAsk').focus(), 300); }
}
function aiFocusItem(){ const it = sel && sel.kind === 'item' ? byId(sel.id) : null; return it && ['node','region','free','principle','decision','root'].includes(it.type) ? it : null; }
function aiFocusUI(){
  const it = aiFocusItem();
  $('#aiFocus').innerHTML = it ? `<span class="aif">围绕：<b>${esc(it.title)}</b></span>` : '<span class="aif mute">没选卡片：会围绕整张画布生成。先点一张卡，就围绕它。</span>';
}
function aiStatus(kind, text){ const s = $('#aiSt'); s.className = 'ai-st ' + kind; s.querySelector('span').textContent = text; }
async function aiPing(){
  aiStatus('wait', '正在找本机代理…');
  try {
    const r = await fetch(aiBase() + '/v1/health', {cache:'no-store', headers:PH()});
    const d = await r.json();
    aiCfg.ok = !!d.ok; aiStatus(d.ok ? 'ok' : 'bad', d.ok ? `已连接 · ${d.model}` : (d.error || '代理在，但没有可用的密钥'));
  } catch (e){ aiCfg.ok = false; aiStatus('bad', '没找到代理：在终端运行 ./ai_proxy.sh'); }
}
function outline(){
  const L = [], line = (it, d) => L.push(`${'  '.repeat(d)}- [${it.id}] ${it.title}${it.type === 'node' || it.type === 'free' ? ` (${it.pri || 'TBD'}${it.verdict ? ' · ' + it.verdict : ''})` : ''}${it.sub ? '：' + String(it.sub).replace(/\n/g, ' / ').slice(0, 60) : ''}${it.chosen ? ' → 已定：' + it.chosen : ''}`);
  const walk = (n, d) => { line(n, d); kids(n.id).forEach(c => walk(c, d + 1)); };
  const root = S.items.find(i => i.type === 'root'); if (root) walk(root, 0);
  const free = S.items.filter(i => i.type === 'free'); if (free.length){ L.push('自由区：'); free.forEach(f => line(f, 1)); }
  return L.join('\n').slice(0, 9000);
}
async function aiGenerate(){
  const ask = $('#aiAsk').value.trim(); if (!ask) return toast(aiCfg.mode === 'ui' ? '先写一句想要什么界面' : '先写一句想要什么节点');
  const focus = aiFocusItem(), btn = $('#aiGo');
  const body = {instruction:ask, count:aiCfg.n, outline:outline(),
    focus:focus ? {id:focus.id, type:focus.type, title:focus.title, sub:focus.sub || '', why:focus.why || '', how:focus.how || '', risk:focus.risk || ''} : null};
  btn.disabled = true; btn.textContent = aiCfg.mode === 'ui' ? 'AI 正在画界面…' : 'AI 正在想…'; $('#aiOut').innerHTML = '<div class="ai-wait"><i></i><i></i><i></i></div>';
  try {
    const r = await fetch(aiBase() + (aiCfg.mode === 'ui' ? '/v1/screens' : '/v1/nodes'), {method:'POST', headers:{'content-type':'application/json', ...PH()}, body:JSON.stringify(body)});
    const d = await r.json().catch(() => ({error:'代理返回的不是 JSON'}));
    if (!r.ok || d.error) throw new Error(d.error || ('HTTP ' + r.status));
    aiStatus('ok', `已连接 · ${d.model}`); aiCfg.ok = true;
    if (aiCfg.mode === 'ui') addScreens(d.screens || [], focus); else addGenerated(d.nodes || [], focus);
  } catch (e){
    $('#aiOut').innerHTML = `<div class="ai-err">没生成出来：${esc(e.message)}<br><small>${aiCfg.ok ? '可以再试一次。' : '先在终端运行 ./ai_proxy.sh，再点「测试连接」。'}</small></div>`;
    if (/fetch|Failed|NetworkError|Load failed/i.test(e.message)){ aiCfg.ok = false; aiStatus('bad', '没找到代理：在终端运行 ./ai_proxy.sh'); }
  } finally { btn.disabled = false; btn.textContent = aiCfg.mode === 'ui' ? '✦ 生成界面' : '✦ 生成节点'; }
}
function addGenerated(nodes, focus){
  if (!nodes.length){ $('#aiOut').innerHTML = '<div class="ai-err">AI 没给出节点，换个说法再试。</div>'; return; }
  checkpoint();
  const made = [];
  for (const n of nodes){
    const o = {id:uid('free'), type:'free', ai:true, tag:'✦ AI', title:String(n.title || '未命名').slice(0, 40), sub:n.sub || '', why:n.why || '', how:n.how || '', mvp:n.mvp || '', risk:n.risk || '', pri:['P0','P1','P2','TBD'].includes(n.pri) ? n.pri : 'TBD', x:0, y:0};
    S.items.push(o); made.push(o);
    const rel = (n.relates || []).filter(x => x && byId(x.id) && x.id !== o.id).slice(0, 3);
    if (!rel.length && focus) rel.push({id:focus.id, label:'由此生成'});
    for (const x of rel) S.links.push({id:uid('k'), from:o.id, to:x.id, label:String(x.label || '').slice(0, 16)});
  }
  render(); arrangeFree(true); select({kind:'item', id:made[0].id}); setTimeout(() => flyTo(made[0].id), 620);
  $('#aiOut').innerHTML = `<div class="lib-sec">刚生成 ${made.length} 个 · 在自由区</div>` + made.map(o => `<button class="ai-r" data-fly="${esc(o.id)}"><span class="pri ${o.pri}">${PRI_LABEL[o.pri]}</span><b>${esc(o.title)}</b><small>${esc(o.sub)}</small></button>`).join('');
  toast(`AI 生成了 ${made.length} 个自由节点`, {label:'撤销', fn:undo});
}
$('#aiBody').addEventListener('click', e => {
  const md = e.target.closest('#aiMode [data-v]'); if (md){ aiCfg.mode = md.dataset.v; aiSave(); aiModeUI(); return; }
  const p = e.target.closest('[data-p]'); if (p){ $('#aiAsk').value = p.dataset.p; return; }
  const n = e.target.closest('#aiN [data-v]'); if (n){ aiCfg.n = +n.dataset.v; $$('#aiN button').forEach(b => b.classList.toggle('on', b === n)); aiSave(); return; }
  const f = e.target.closest('[data-fly]'); if (f){ select({kind:'item', id:f.dataset.fly}); flyTo(f.dataset.fly); return; }
  if (e.target.closest('#aiTest')) return aiPing();
  if (e.target.closest('#aiGo')) return aiGenerate();
});
$('#aiUrl').value = aiCfg.url;
if (SERVER){ $('#aiUrl').closest('label').hidden = true; }
$$('#aiN button').forEach(b => b.classList.toggle('on', +b.dataset.v === aiCfg.n));
setTimeout(aiModeUI, 0);   // 等下面的 PRESETS 等常量定义完再画
$('#aiUrl').addEventListener('change', e => { aiCfg.url = e.target.value.trim() || 'http://127.0.0.1:8787'; aiSave(); aiPing(); });
$('#aiAsk').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)){ e.preventDefault(); aiGenerate(); } });
$('#bAI').addEventListener('click', () => toggleAI());
$('#bArr').addEventListener('click', () => arrangeFree(false));
$('#labels').addEventListener('pointerdown', e => { if (e.target.closest('[data-arr]')){ e.stopPropagation(); arrangeFree(false); } });


/* ---------- 以界面为主：Claude 画整屏 + 写交互说明 ---------- */
const aiBase = () => SERVER ? (() => { try { return parent.BACKCLIP_SERVER.base || ''; } catch (e){ return ''; } })() : (aiCfg.url || 'http://127.0.0.1:8787').replace(/\/$/, '');   // 在协作服务上：走同源接口（服务器的密钥）
const PRESETS = {
  ui: [['画一屏', '按两键口径画一屏：'], ['给选中卡出界面', '给选中的卡画它最关键的一屏界面，画清楚主信息和主动作'], ['换一种布局', '同一件事换一种布局方案，信息层级更清楚'], ['补一屏状态', '补它的另一个状态（空状态 / 进行中 / 完成）']],
  node: GENERIC ? [['补子功能', '围绕选中的卡补几个子功能，写清为什么需要、怎么做、最小版本和风险'], ['起一版框架', '按这个产品的定位，给每个分区补 2–3 张最关键的卡'], ['找交互缺口', '按主流程找出交互上还没想清楚的地方，每条写成一张待验证的卡'], ['找风险', '列出第一版最可能翻车的风险，每个写成一张卡，说明怎么提前验证']]
    : [['补子功能', '围绕选中的卡补几个子功能，写清为什么需要、怎么做、最小版本和风险'], ['找交互缺口', '按两键口径（左长条键长按会议纪要、再长按开关机；右圆键单击返回、长按 AI 助理）找出交互上还没想清楚的地方，每条写成一张待验证的卡'], ['找风险', '列出首版前最可能翻车的风险，每个写成一张卡，说明怎么提前验证']],
};
function aiModeUI(){
  const ui = aiCfg.mode === 'ui';
  $$('#aiMode button').forEach(b => b.classList.toggle('on', b.dataset.v === aiCfg.mode));
  $('#aiPresets').innerHTML = PRESETS[ui ? 'ui' : 'node'].map(p => `<button data-p="${esc(p[1])}">${esc(p[0])}</button>`).join('');
  $('#aiAsk').placeholder = ui ? '例如：画一屏「会议结束后的纪要确认」，主动作是转成待办' : GENERIC ? '例如：围绕「主流程」补 3 个第一版就能做的小功能' : '例如：围绕「会议录音」补 3 个第一版就能做的小功能';
  $('#aiN').innerHTML = (ui ? [1, 2, 3] : [1, 3, 5]).map(v => `<button data-v="${v}" class="${v === aiCfg.n ? 'on' : ''}">${v}</button>`).join('');
  if (!$('#aiN .on')){ aiCfg.n = ui ? 1 : 3; $('#aiN button').classList.add('on'); }
  $('#aiGo').textContent = ui ? '✦ 生成界面' : '✦ 生成节点';
}
/* AI 写的 HTML 只留白名单里的标签和属性，去掉脚本、事件、外链 */
/* 清洗 / 规范纠正 / 规范检查在 src/sanitize.js（原型也用同一份） */
function addScreens(list, focus){
  if (!list.length){ $('#aiOut').innerHTML = '<div class="ai-err">AI 没给出界面，换个说法再试。</div>'; return; }
  checkpoint();
  const made = [];
  for (const n of list){
    const f = {id:uid('free'), type:'free', ai:true, tag:'✦ AI 界面', title:String(n.title || '新界面').slice(0, 40), sub:n.sub || '', pri:['P0','P1','P2','TBD'].includes(n.pri) ? n.pri : 'TBD',
      how:[n.entry && '进入：' + n.entry, n.keys && '按键：' + n.keys, n.gestures && '手势：' + n.gestures, n.next && '做完：' + n.next].filter(Boolean).join('\n'), x:0, y:0};
    const sc = {id:uid('scr'), type:'screen', tpl:'gen', for:f.id, ai:true, title:f.title, desc:n.sub || '', html:fitSpec(cleanHTML(n.html)).html, x:0, y:0};
    S.items.push(f, sc); made.push(sc);
    const rel = (n.relates || []).filter(x => x && byId(x.id)).slice(0, 2);
    if (!rel.length && focus) rel.push({id:focus.id, label:'由此生成'});
    for (const x of rel) S.links.push({id:uid('k'), from:f.id, to:x.id, label:String(x.label || '').slice(0, 16)});
  }
  render(); arrangeFree(true); select({kind:'item', id:made[0].id}); setTimeout(() => flyTo(made[0].id), 620);
  $('#aiOut').innerHTML = `<div class="lib-sec">刚画了 ${made.length} 屏 · 在自由区（交互说明在旁边的卡上）</div>` + made.map(o => `<button class="ai-r" data-fly="${esc(o.id)}"><b>▣ ${esc(o.title)}</b><small>${esc(o.desc)}</small></button>`).join('');
  toast(`AI 画了 ${made.length} 屏界面`, {label:'撤销', fn:undo});
}

/* ---------- 局部改：在某一屏上点选一块，告诉 AI 怎么改 ---------- */
let pickFor = null;
function aiEditBlock(it){
  const picked = els.get(it.id)?.querySelector('.glass [data-target]');
  const desc = picked ? (picked.innerText || picked.tagName).replace(/\s+/g, ' ').trim().slice(0, 30) || '（一个图形元素）' : '';
  const spec = typeof it.html === 'string' ? specCheck(els.get(it.id)?.querySelector('.glass .os')) : null;   // 基线屏不查，只查 AI 画的 / 改过的
  const T = tplOf(it), K = keyAt(it), multi = !!(T && T.st.length > 1);
  const others = multi ? T.st.filter(s => s[2] !== K).map(s => s[0]) : [];
  const bind = T && typeof it.html === 'string' ? bindCheck(it.html, K) : null;
  const undone = multi && it.edits ? T.st.filter(s => it.edits[s[2]] == null).map(s => s[0]) : [];
  const bindHTML = bind ? (bind.none ? `<div class="spec bad"><b>交互对不上：这一状态的按钮没有动作绑定</b><div>原型里点了没反应（11-11 之前改的屏会这样）。点下面的按钮，AI 会对照基线把动作补回去。</div><button class="ib" data-ae="fam">✦ 对照基线补回交互${undone.length ? '，并同步到其它状态' : ''}</button></div>`
    : bind.lost.length ? `<div class="spec warn"><b>和基线比，去掉了这些交互</b><div>${bind.lost.map(esc).join('、')}（如果不是有意删的，用「✦ 对照基线补回交互」）</div></div>` : '<div class="spec ok">交互对照 · 基线里的动作都还在</div>') : '';
  const undoneHTML = undone.length && !(bind && bind.none) ? `<div class="spec warn"><b>还有 ${undone.length} 个状态没跟着改：${undone.map(esc).join(' / ')}</b><div>原型走到这些状态时还是基线。</div><button class="ib" data-ae="fam">✦ 把改动同步过去（对照基线保留交互）</button></div>` : '';
  return `<div class="in-sec">✦ 用 AI 改这一屏</div>
    ${spec ? (spec.length ? `<div class="spec bad"><b>规范检查 · ${spec.length} 处</b><ul>${spec.map(x => `<li>${esc(x)}</li>`).join('')}</ul><button class="ib" data-ae="spec">✦ 按规范修</button></div>` : '<div class="spec ok">规范检查 · 通过（字号、颜色、可点区、手势区、边界）</div>') : ''}
    ${bindHTML}${undoneHTML}
    <div class="aed">
      <div class="chips"><button data-ae="pick" class="${pickFor === it.id ? 'on' : ''}">${pickFor === it.id ? '点屏幕上的一块…' : '◎ 点选要改的部分'}</button>${picked ? `<span class="aip">已选：${esc(desc)}</span><button data-ae="unpick">整屏</button>` : '<span class="aip mute">不点选 = 改整屏</span>'}</div>
      <textarea id="aeAsk" rows="3" placeholder="${picked ? '这一块要怎么改？例如：换成两个按钮「转待办」「稍后」' : '例如：标题改成「会后 3 件事」，再加一个「全部转待办」按钮'}"></textarea>
      ${multi ? `<label class="aefam"><input type="checkbox" id="aeFam" checked> 同一处改动也套到这一屏的其它状态（${others.map(esc).join(' / ')}）</label>` : ''}
      <div class="in-acts" style="margin-top:6px"><button class="ib pri" data-ae="go">✦ 改</button>${it.edited ? '<button class="ib" data-ae="revert">恢复原版</button>' : ''}</div>
      ${(it.changes || []).length ? `<div class="in-note">改过：${it.changes.map(c => esc(c)).join('；')}</div>` : ''}
      <div class="in-note">${it.tpl === 'gen' ? '这是 AI 新画的一屏：在两键原型左栏「画布里的屏」能打开。' : '改的时候会把原型的交互（按钮上的 data-a 动作）一起交给 AI 对照，改完再核对一遍；改好后，两键原型里同一时刻的屏会换成这一版（原型右栏可以切回基线对比）。'}</div>
    </div>`;
}
function pickAt(it, t){
  const os = els.get(it.id)?.querySelector('.glass .os'); if (!os) return;
  let el = t.closest('.glass .os *'); if (!el || el.classList.contains('scr')) return toast('点屏幕里具体的一块');
  if (el.tagName.toLowerCase() === 'path' || el.tagName.toLowerCase() === 'svg') el = el.closest('div,span') || el;
  os.querySelectorAll('[data-target]').forEach(x => x.removeAttribute('data-target'));
  el.setAttribute('data-target', '1'); pickFor = null; document.body.classList.remove('picking'); refreshInspector();
  setTimeout(() => $('#aeAsk') && $('#aeAsk').focus(), 30);
}
async function aiEditAction(it, act){
  const os = els.get(it.id)?.querySelector('.glass .os');
  if (act === 'pick'){ pickFor = pickFor === it.id ? null : it.id; document.body.classList.toggle('picking', !!pickFor); refreshInspector(); if (pickFor) toast('在这一屏上点你想改的那一块'); return; }
  if (act === 'unpick'){ os && os.querySelectorAll('[data-target]').forEach(x => x.removeAttribute('data-target')); refreshInspector(); return; }
  if (act === 'spec'){   // 先在本地纠正能自动改的（字号、写死的颜色、列表行结构），剩下的交给 AI 按问题清单改
    const fit = fitSpec(typeof it.html === 'string' ? it.html : '');
    if (fit.fixed){ checkpoint(); if (it.edits) setEdit(it, keyAt(it), fit.html); else it.html = fit.html; it.changes = (it.changes || []).concat(`按规范纠正 ${fit.fixed} 处`); sigs.delete(it.id); render(); sync(false); save(); }
    const left = specCheck(els.get(it.id)?.querySelector('.glass .os'));
    refreshInspector();
    if (!left.length) return toast(fit.fixed ? `按规范纠正了 ${fit.fixed} 处，检查通过` : '规范检查通过');
    const ta = $('#aeAsk'); if (ta) ta.value = '按背夹屏规范修正这一屏，文字内容和其它部分不动：' + left.join('；');
    return aiEditAction(it, 'go');
  }
  if (act === 'revert'){ checkpoint(); delete it.html; delete it.edits; delete it.editBase; delete it.lost; delete it.edited; delete it.changes; sigs.delete(it.id); render(); sync(false); refreshInspector(); save(); toast('已恢复原版（全部状态）', {label:'撤销', fn:undo}); return; }
  if (act === 'fam'){   // 不改设计：把已改状态的改动套到其它状态，并对照基线补回交互
    const T = tplOf(it), K = keyAt(it), from = it.edits && it.edits[K] != null ? K : Object.keys(it.edits || {})[0] || K;
    const nameOf = k => (T.st.find(s => s[2] === k) || [''])[0];
    return runEdit(it, `不改设计。状态「${nameOf(from)}」已经在基线上做了这些改动：${(it.changes || []).join('；') || '见它的当前版本'}。把同样的改动套到其它状态；所有状态都对照基线，把丢失的交互绑定（data-a / data-v）补回到对应的元素上。`, true, from);
  }
  if (act !== 'go') return;
  const ask = ($('#aeAsk')?.value || '').trim(); if (!ask) return toast('先写一句怎么改');
  return runEdit(it, ask, !!($('#aeFam') && $('#aeFam').checked));
}
async function runEdit(it, ask, family, targetKey){
  const os = els.get(it.id)?.querySelector('.glass .os');
  const T = tplOf(it), K = targetKey || keyAt(it), shownK = keyAt(it);
  const scr = os && os.querySelector(':scope > .scr');
  const domHTML = typeof it.html === 'string' ? (scr ? scr.innerHTML : it.html) : (os ? os.innerHTML : '');
  const curOf = k => k === shownK && (typeof it.html === 'string' || domHTML.includes('data-target')) ? domHTML : ((it.edits || {})[k] || '');
  const fam = !!(family && T && T.st.length > 1);
  const body = {title:it.title || T?.name || '', html:K === shownK ? domHTML : (curOf(K) || baseOf(K)), instruction:ask, base:T ? baseOf(K) : '', acts:actsOf(T)};
  if (fam) Object.assign(body, {target:K, states:T.st.map(s => ({key:s[2], name:s[0], base:baseOf(s[2]), cur:curOf(s[2])}))});
  const btn = $('#inBody [data-ae="go"]'); if (btn){ btn.disabled = true; btn.textContent = fam ? 'AI 正在改这一屏的全部状态…' : 'AI 正在改…'; }
  $$('#inBody [data-ae="fam"]').forEach(b => { b.disabled = true; b.textContent = 'AI 正在对照基线改…'; });
  try {
    const r = await fetch(aiBase() + '/v1/edit-screen', {method:'POST', headers:{'content-type':'application/json', ...PH()}, body:JSON.stringify(body)});
    const d = await r.json().catch(() => ({error:'代理返回的不是 JSON'}));
    if (!r.ok || d.error) throw new Error(d.error || ('HTTP ' + r.status));
    const outs = fam ? (d.screens || []) : [{key:K, html:d.html}];
    if (!outs.length || !outs.some(o => String(o.html || '').trim())) throw new Error('改完是空的，换个说法再试');
    checkpoint();
    let n = 0, fixed = 0, unknown = 0;
    for (const o of outs){
      if (!String(o.html || '').trim()) continue;
      const f = fixEdited(o.html, T ? o.key : '');
      fixed += f.fixed; unknown += f.unknown;
      if (!T){ it.html = f.html; it.edited = true; n++; continue; }
      if (it.edits?.[o.key] == null && o.key !== K && sameHTML(f.html, baseOf(o.key))) continue;   // 这个状态没有对应的地方，保持基线
      setEdit(it, o.key, f.html); (it.lost = it.lost || {})[o.key] = f.lost; n++;
    }
    it.changes = (it.changes || []).concat(String(d.change || ask).slice(0, 60) + (fam && n > 1 ? `（${n} 个状态）` : ''));
    sigs.delete(it.id); render(); sync(false); refreshInspector(); save();
    toast(`已改好${fam ? ` ${n} 个状态` : '这一屏'}` + (unknown ? `；去掉了 ${unknown} 个原型里没有的动作` : '') + (fixed ? `；按规范纠正 ${fixed} 处` : ''), {label:'撤销', fn:undo});
  } catch (e){
    toast('没改成：' + e.message + (/fetch|Failed|NetworkError|Load failed/i.test(e.message) ? '（先运行 ./ai_proxy.sh）' : ''));
    refreshInspector();
  }
}

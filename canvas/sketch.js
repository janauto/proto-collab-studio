/* ============ 原型草图（11-16）：每个产品都能画的低保真线框，能手改，也能让外部 AI 经 MCP 改 ============
   借鉴 EasyDraw：画板（Frame）+ 可编辑的形状和文字，图片位 = 灰底 + 居中小图标，内容超出画板就自动往下长高（只长不缩）。
   数据：{id, type:'sketch', title, for?, dev, w, h, els:[元素], x, y}
   元素：{id, type, x, y, w, h, text?, size?, bold?, align?, variant?, fill?, color?, radius?}
   type = text 文字 / rect 区块 / button 按钮 / image 图片位 / input 输入框 / line 分隔线 / circle 圆形（头像、图标位） */
const SK_DEV = {phone:{n:'手机', w:390, h:844}, tablet:{n:'平板', w:820, h:1180}, desktop:{n:'桌面', w:1440, h:900}, backclip:{n:'背夹屏', w:480, h:600}, watch:{n:'手表', w:396, h:484}};
const SK_TYPES = {text:'文字', rect:'区块', button:'按钮', image:'图片位', input:'输入框', line:'分隔线', circle:'圆形'};
const SK_FONT = '-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
const SK_INK = ['#1F1F1F', '#8A8A8A', '#2F6FEB', '#D64541', '#FFFFFF'];
const SK_FILL = ['#F2F2F2', '#FFFFFF', '#E3E3E3', '#E8F0FE', '#FDECEC', '#1F1F1F'];
const SK_CARD_W = 240;
const skCtx = document.createElement('canvas').getContext('2d');
const skNum = (v, d=0) => { const n = +v; return isFinite(n) ? n : d; };
function skDefaults(type, W){
  const m = Math.max(80, W - 48);
  return ({text:{w:Math.min(m, 300), h:24, text:'一行文字', size:16}, rect:{w:Math.min(m, 340), h:120, radius:12},
    button:{w:Math.min(m, 220), h:48, text:'主按钮', variant:'primary', radius:10, size:16}, image:{w:Math.min(m, 340), h:180, radius:12},
    input:{w:Math.min(m, 340), h:44, text:'请输入…', radius:8, size:15}, line:{w:Math.min(m, 340), h:0}, circle:{w:56, h:56}})[type] || {w:120, h:40};
}
function skWrap(text, size, bold, maxW){
  skCtx.font = `${bold ? 600 : 400} ${size}px ${SK_FONT}`;
  const out = [];
  for (const para of String(text ?? '').split('\n')){
    let line = '';
    for (const ch of [...para]){ if (line && skCtx.measureText(line + ch).width > maxW){ out.push(line); line = ch === ' ' ? '' : ch; } else line += ch; }
    out.push(line);
  }
  return out;
}
const skLH = size => Math.round(size * 1.45);
function skTextH(e){ const s = skNum(e.size, 16); return skWrap(e.text, s, e.bold, Math.max(10, skNum(e.w, 100))).length * skLH(s); }
function skLines(s, x, y, size, color, anchor, bold, maxW, vcenter, h){
  const lines = skWrap(s, size, bold, maxW), lh = skLH(size), top = vcenter ? y + h/2 - (lines.length - 1) * lh/2 : y + lh/2;
  return lines.map((l, i) => `<text x="${x}" y="${top + i*lh}" font-size="${size}" font-weight="${bold ? 600 : 400}" fill="${esc(color)}" text-anchor="${anchor}" dominant-baseline="central">${esc(l)}</text>`).join('');
}
function skElSVG(e){
  const x = skNum(e.x), y = skNum(e.y), w = Math.max(1, skNum(e.w, 1)), h = Math.max(0, skNum(e.h)), r = Math.min(skNum(e.radius), w/2, h/2), size = skNum(e.size, e.type === 'input' ? 15 : 16);
  switch (e.type){
  case 'rect': return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${esc(e.fill || '#F2F2F2')}" stroke="#D9D9D9"/>` + (e.text ? skLines(e.text, x + 14, y + 10, size, e.color || '#1F1F1F', 'start', e.bold, w - 28, false, h) : '');
  case 'button': { const pri = e.variant !== 'secondary', fill = e.fill || (pri ? '#1F1F1F' : '#FFFFFF');
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${esc(fill)}" ${pri && !e.fill ? '' : 'stroke="#BDBDBD"'}/>` + skLines(e.text || '', x + w/2, y, size, e.color || (pri && !e.fill ? '#FFFFFF' : '#1F1F1F'), 'middle', e.bold !== false, w - 16, true, h); }
  case 'image': { const s = Math.min(32, w/2, h/2), k = s/24;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${esc(e.fill || '#E3E3E3')}"/><g transform="translate(${x + w/2 - s/2} ${y + h/2 - s/2}) scale(${k})" fill="none" stroke="#686868" stroke-width="1.6" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9.5" r="1.7"/><path d="M4.5 18l5-5 4 4 2.5-2.5 3.5 3.5"/></g>`; }
  case 'input': return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${esc(e.fill || '#FFFFFF')}" stroke="#CFCFCF"/>` + skLines(e.text || '', x + 14, y, size, e.color || '#9A9A9A', 'start', false, w - 28, true, h);
  case 'line': return `<line x1="${x}" y1="${y}" x2="${x + skNum(e.w)}" y2="${y + skNum(e.h)}" stroke="${esc(e.color || '#D6D6D6')}" stroke-width="1"/>`;
  case 'circle': return `<ellipse cx="${x + w/2}" cy="${y + h/2}" rx="${w/2}" ry="${Math.max(0.5, h/2)}" fill="${esc(e.fill || '#E3E3E3')}"/>` + (e.text ? skLines(e.text, x + w/2, y, Math.min(size, h/2.2), e.color || '#5F5F5F', 'middle', true, w - 6, true, h) : '');
  default: { const a = e.align === 'center' ? 'middle' : e.align === 'right' ? 'end' : 'start', ax = a === 'middle' ? x + w/2 : a === 'end' ? x + w : x;
    return skLines(e.text || '', ax, y, size, e.color || '#1F1F1F', a, e.bold, w, false, h); }
  }
}
/* 一张草图的 SVG；opt.edit = 编辑器里用（每个元素带 data-e，选中的画框和四角把手） */
function sketchSVG(it, dispW, opt={}){
  const W = Math.max(60, skNum(it.w, 390)), H = Math.max(60, skNum(it.h, 844)), k = dispW ? dispW / W : 1, round = it.dev === 'phone' || it.dev === 'watch' ? 28 : 10;
  let body = '';
  for (const e of it.els || []){
    if (!e || !SK_TYPES[e.type]) continue;
    if (opt.edit){ const pad = e.type === 'line' || e.type === 'text' ? 6 : 0;
      body += `<g class="ske" data-e="${esc(e.id)}">${skElSVG(e)}<rect x="${skNum(e.x) - pad}" y="${skNum(e.y) - pad}" width="${Math.max(1, skNum(e.w)) + pad*2}" height="${Math.max(e.type === 'text' ? skTextH(e) : 1, skNum(e.h)) + pad*2}" fill="transparent"/></g>`; }
    else body += skElSVG(e);
  }
  let selBox = '';
  if (opt.edit && opt.sel){ const e = (it.els || []).find(x => x.id === opt.sel);
    if (e){ const x = skNum(e.x), y = skNum(e.y), w = Math.max(1, skNum(e.w)), h = e.type === 'text' ? Math.max(skNum(e.h), skTextH(e)) : Math.max(skNum(e.h), e.type === 'line' ? 0 : 1), hs = 9 / k;
      selBox = `<rect x="${x}" y="${y}" width="${w}" height="${Math.max(h, 1)}" fill="none" stroke="#2F6FEB" stroke-width="${1.5 / k}" pointer-events="none"/>` +
        [['nw', x, y], ['ne', x + w, y], ['sw', x, y + h], ['se', x + w, y + h]].map(([hd, hx, hy]) => `<rect data-h="${hd}" x="${hx - hs/2}" y="${hy - hs/2}" width="${hs}" height="${hs}" fill="#FFFFFF" stroke="#2F6FEB" stroke-width="${1.5 / k}" style="cursor:${hd === 'nw' || hd === 'se' ? 'nwse' : 'nesw'}-resize"/>`).join(''); } }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${Math.round(W*k)}" height="${Math.round(H*k)}" font-family='${SK_FONT}'>` +
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="${round}" fill="#FFFFFF" stroke="#C9C9C9"${opt.edit ? ' data-frame="1"' : ''}/>${body}${selBox}</svg>`;
}
function sketchCardHTML(it){
  const D = SK_DEV[it.dev], n = byId(it.for);
  return `<div class="f-cap">${n && (n.type === 'node' || n.type === 'free') ? priTag(n.pri || 'TBD') : ''}<b>${esc(it.title || '原型草图')}</b><button class="scn sm" data-sk="1" title="编辑这张草图（双击也行）">✎ 编辑</button></div>
    <div class="sk-sub">草图 · ${esc(D ? D.n : '自定义')} ${skNum(it.w, 390)} × ${skNum(it.h, 844)} · ${(it.els || []).length} 个元素${it.ai ? ' · <span class="aitag">✦ ' + esc(it.ai) + ' 改过</span>' : ''}</div>
    <div class="sk-pv">${sketchSVG(it, SK_CARD_W)}</div>`;
}
/* 新草图的起步内容：标题、图片位、正文、主按钮（低保真，一看就是线框） */
function skStarter(dev, target){
  const D = SK_DEV[dev] || SK_DEV.phone, W = D.w, H = D.h, m = 24, cw = W - m*2, id = () => uid('e');
  return [
    {id:id(), type:'text', x:m, y:Math.round(H*0.07), w:cw, h:34, text:target ? target.title : '页面标题', size:24, bold:true},
    {id:id(), type:'image', x:m, y:Math.round(H*0.07) + 56, w:cw, h:Math.round(Math.min(220, H*0.3)), radius:12},
    {id:id(), type:'text', x:m, y:Math.round(H*0.07) + 56 + Math.round(Math.min(220, H*0.3)) + 20, w:cw, h:44, text:target && target.sub ? target.sub : '一两句说明：用户在这一屏要做什么', size:15, color:'#8A8A8A'},
    {id:id(), type:'button', x:m, y:H - 96, w:cw, h:52, text:'主操作', variant:'primary', radius:12, size:17},
  ];
}
function addSketch(forId){
  const n = forId ? byId(forId) : (sel && sel.kind === 'item' ? byId(sel.id) : null);
  const target = n && (n.type === 'node' || n.type === 'free') ? n : null, dev = GENERIC ? 'phone' : 'backclip', D = SK_DEV[dev];
  if (S.mode !== 'tree') setMode('tree');
  const o = addItem({id:uid('sk'), type:'sketch', title:target ? target.title : '新草图', dev, w:D.w, h:D.h, els:skStarter(dev, target), for:target ? target.id : null, x:0, y:0}, c => skPlace(c));
  skMakeRoom([o]);
  flyTo(o.id);
  setTimeout(() => openSketch(o.id), 80);
}
/* 放位置：关联了功能卡就排在它旁边（和屏幕版型一样），否则放到视野中央 */
function skPlace(o){
  const target = o.for ? byId(o.for) : null, s = sz(o.id);
  if (target){ const side = sideOf(target), ts = sz(target.id), others = screensOf(target.id).filter(x => x.id !== o.id);
    let x = side > 0 ? target.x + ts.w + SG : target.x - SG - s.w;
    for (const q of others) x = side > 0 ? Math.max(x, q.x + sz(q.id).w + SG2) : Math.min(x, q.x - SG2 - s.w);
    o.x = x; o.y = S.layout === 'org' ? target.y : target.y + ts.h/2 - s.h/2; }
  else { const c = viewCenter(); o.x = Math.round(c.x - s.w/2); o.y = Math.round(c.y - s.h/2); }
}
/* 新放的草图压住了别的卡片：按结构重排一次（和点「整理」一样），草图会排在功能卡右边、给它让出位置 */
function skMakeRoom(list){
  if (S.layout !== 'org' || S.mode !== 'tree') return false;
  const box = it => ({x:it.x, y:it.y, w:sz(it.id).w, h:sz(it.id).h}), hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const bad = list.some(o => { const a = box(o); return S.items.some(x => x.id !== o.id && x.type !== 'note' && !(els.get(x.id) || {}).classList?.contains('hid') && hit(a, box(x))); });
  if (!bad) return false;
  render(); layoutTree(); placeLooseNotes(); sync(true); save(); return true;
}
/* 外部 AI 经 MCP 新建的卡片没有位置（needsPlace）：画布打开时按真实尺寸排好再存回去 */
function placePending(){
  const todo = S.items.filter(i => i.needsPlace); if (!todo.length) return false;
  render();
  for (const it of todo){
    delete it.needsPlace;
    const p = it.parent && byId(it.parent);
    if (TREE.has(it.type) && p) placeChild(p, it);
    else if (it.type === 'sketch' || it.type === 'screen') skPlace(it);
    else { const root = byId('root'), r = root ? sz(root.id) : {w:0, h:0}; it.x = (root ? root.x : 0) + r.w + 60; it.y = (root ? root.y : 0); }
  }
  render(); if (!skMakeRoom(todo)) sync(false); return true;
}

/* ---------- 草图编辑器 ---------- */
let SKE = null;
function skSnap(v){ return Math.round(v / 4) * 4; }
function skGrow(w){ const bottom = Math.max(0, ...w.els.map(e => skNum(e.y) + (e.type === 'text' ? Math.max(skNum(e.h), skTextH(e)) : skNum(e.h)))) + 24; if (bottom > w.h) w.h = Math.ceil(bottom / 4) * 4; }
function openSketch(id){
  const it = byId(id); if (!it || it.type !== 'sketch') return;
  checkpoint();   // 整个编辑过程在画布上算一步：关掉编辑器后 ⌘Z 能整体撤回
  SKE = {id, w:JSON.parse(JSON.stringify({title:it.title || '', dev:it.dev || 'phone', w:skNum(it.w, 390), h:skNum(it.h, 844), els:it.els || []})), sel:null, hist:[], fut:[], zoom:1, drag:null};
  window.__skOpen = true;
  let ed = $('#skEd'); if (ed) ed.remove();
  ed = document.createElement('div'); ed.id = 'skEd'; ed.className = 'sk-ed';
  ed.innerHTML = `<div class="sk-bar"><input id="skTitle" maxlength="40" placeholder="草图名称">
      <select id="skDev">${Object.entries(SK_DEV).map(([k, d]) => `<option value="${k}">${d.n} ${d.w}×${d.h}</option>`).join('')}<option value="custom">自定义尺寸</option></select>
      <span class="sk-sz"><input id="skW" type="number" min="120" max="4000" step="4"> × <input id="skH" type="number" min="120" max="8000" step="4"></span>
      <span class="grow"></span>
      <button data-k="zout" title="缩小">−</button><span id="skZ" class="sk-z">100%</span><button data-k="zin" title="放大">＋</button><button data-k="zfit">适应</button>
      <button data-k="undo" title="撤销 ⌘Z">↶</button><button data-k="redo" title="重做 ⇧⌘Z">↷</button>
      <button data-k="png">导出 PNG</button><button data-k="done" class="pri">完成</button></div>
    <div class="sk-body"><div class="sk-pal"><b>加元素</b>${Object.entries(SK_TYPES).map(([k, n]) => `<button data-add="${k}">${n}</button>`).join('')}
      <p class="sk-tip">拖动移动 · 拖四角改大小 · 双击改字<br>Delete 删除 · ⌘D 复制<br>方向键微调（⇧ 10px）<br>Esc 或「完成」回画布</p>
      <p class="sk-tip">内容超出画板会自动往下长高。外部 AI（Claude Code 等）接了 MCP 也能直接改这张草图。</p></div>
      <div class="sk-stage" id="skStage"><div class="sk-paper" id="skPaper"></div></div><div class="sk-insp" id="skInsp"></div></div>`;
  document.body.appendChild(ed);
  $('#skTitle').value = SKE.w.title; $('#skDev').value = SK_DEV[SKE.w.dev] ? SKE.w.dev : 'custom';
  skFit(); skDraw(); skInsp();
  ed.addEventListener('click', skClick); ed.addEventListener('input', skInput); ed.addEventListener('change', skChange);
  const paper = $('#skPaper');
  paper.addEventListener('pointerdown', skDown); addEventListener('pointermove', skMove); addEventListener('pointerup', skUp);
  paper.addEventListener('dblclick', e => { const g = e.target.closest('[data-e]'); if (!g) return; SKE.sel = g.dataset.e; skDraw(); skInsp(); const t = $('#skInsp [data-p="text"]'); if (t){ t.focus(); t.select(); } });
}
function skFit(){ const st = $('#skStage'); if (!st || !SKE) return; SKE.zoom = clamp(Math.min((st.clientWidth - 48) / SKE.w.w, (st.clientHeight - 48) / SKE.w.h, 1), 0.2, 2); }
function skDraw(){
  if (!SKE) return;
  const k = SKE.zoom; $('#skPaper').innerHTML = sketchSVG(SKE.w, SKE.w.w * k, {edit:true, sel:SKE.sel});
  $('#skZ').textContent = Math.round(k * 100) + '%'; $('#skW').value = SKE.w.w; $('#skH').value = SKE.w.h;
}
const skCur = () => SKE && SKE.w.els.find(e => e.id === SKE.sel);
function skInsp(){
  const box = $('#skInsp'); if (!box || !SKE) return;
  const e = skCur();
  if (!e){
    box.innerHTML = `<div class="sk-h">画板</div><p class="sk-tip">${SKE.w.els.length} 个元素，点一个开始改；左边加新的。</p>
      <div class="sk-layers">${SKE.w.els.slice().reverse().map(x => `<button data-pick="${esc(x.id)}"><span>${esc(SK_TYPES[x.type] || x.type)}</span>${esc((x.text || '').split('\n')[0].slice(0, 18))}</button>`).join('')}</div>`;
    return;
  }
  const num = (p, l, v) => `<label class="sk-f"><span>${l}</span><input type="number" data-p="${p}" value="${Math.round(skNum(v))}" step="${p === 'size' ? 1 : 4}"></label>`;
  const sw = (p, list, curv) => `<div class="sk-sw">${list.map(c => `<button data-sw="${p}" data-v="${c}" class="${(curv || '').toUpperCase() === c ? 'on' : ''}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>`;
  const hasText = !['image', 'line'].includes(e.type);
  box.innerHTML = `<div class="sk-h">${esc(SK_TYPES[e.type])}<small>${esc(e.id)}</small></div>
    ${hasText ? `<label class="sk-f wide"><span>${e.type === 'input' ? '提示文字' : '文字'}</span><textarea data-p="text" rows="3">${esc(e.text || '')}</textarea></label>` : ''}
    ${hasText ? `<div class="sk-row">${num('size', '字号', e.size || (e.type === 'input' ? 15 : 16))}<label class="sk-ck"><input type="checkbox" data-p="bold" ${e.bold || (e.type === 'button' && e.bold !== false) ? 'checked' : ''}> 粗体</label></div>` : ''}
    ${e.type === 'text' ? `<div class="sk-seg">${[['left', '左'], ['center', '中'], ['right', '右']].map(([v, n]) => `<button data-al="${v}" class="${(e.align || 'left') === v ? 'on' : ''}">${n}</button>`).join('')}</div>` : ''}
    ${e.type === 'button' ? `<div class="sk-seg">${[['primary', '主按钮'], ['secondary', '次按钮']].map(([v, n]) => `<button data-va="${v}" class="${(e.variant || 'primary') === v ? 'on' : ''}">${n}</button>`).join('')}</div>` : ''}
    ${hasText || e.type === 'line' ? `<div class="sk-lab">${e.type === 'line' ? '线色' : '文字颜色'}</div>${sw('color', SK_INK, e.color)}` : ''}
    ${['rect', 'button', 'image', 'input', 'circle'].includes(e.type) ? `<div class="sk-lab">填充</div>${sw('fill', SK_FILL, e.fill)}` : ''}
    <div class="sk-row">${num('x', 'X', e.x)}${num('y', 'Y', e.y)}</div><div class="sk-row">${num('w', '宽', e.w)}${num('h', '高', e.h)}</div>
    ${['rect', 'button', 'image', 'input'].includes(e.type) ? `<div class="sk-row">${num('radius', '圆角', e.radius)}</div>` : ''}
    <div class="sk-acts"><button data-op="dup">复制</button><button data-op="front">置顶</button><button data-op="back">置底</button><button data-op="del" class="dang">删除</button></div>`;
}
function skPush(){ SKE.hist.push(JSON.stringify(SKE.w)); if (SKE.hist.length > 120) SKE.hist.shift(); SKE.fut = []; }
function skCommit(){
  if (!SKE) return; skGrow(SKE.w);
  const it = byId(SKE.id); if (!it) return;
  Object.assign(it, JSON.parse(JSON.stringify({title:SKE.w.title || '原型草图', dev:SKE.w.dev, w:SKE.w.w, h:SKE.w.h, els:SKE.w.els})));
  delete it.ai;   // 人手改过了，「AI 改过」的标记去掉
  sigs.delete(it.id); render(); sync(false); save();
}
function skUndo(redo){ const from = redo ? SKE.fut : SKE.hist, to = redo ? SKE.hist : SKE.fut; if (!from.length) return toast(redo ? '没有可重做的' : '没有可撤销的'); to.push(JSON.stringify(SKE.w)); SKE.w = JSON.parse(from.pop()); if (!SKE.w.els.some(e => e.id === SKE.sel)) SKE.sel = null; skDraw(); skInsp(); skCommit(); }
function skAdd(type){
  skPush(); const W = SKE.w.w, d = skDefaults(type, W), last = SKE.w.els[SKE.w.els.length - 1];
  const y = last ? skNum(last.y) + (last.type === 'text' ? Math.max(skNum(last.h), skTextH(last)) : skNum(last.h)) + 16 : 40;
  const e = Object.assign({id:uid('e'), type, x:24, y:skSnap(y)}, d);
  if (type === 'circle'){ e.x = 24; }
  SKE.w.els.push(e); SKE.sel = e.id; skGrow(SKE.w); skDraw(); skInsp(); skCommit();
  const st = $('#skStage'); st.scrollTop = Math.max(0, e.y * SKE.zoom - st.clientHeight / 2);
}
function skClose(){
  if (!SKE) return; skCommit(); const id = SKE.id;
  removeEventListener('pointermove', skMove); removeEventListener('pointerup', skUp);
  const ed = $('#skEd'); if (ed) ed.remove(); SKE = null; window.__skOpen = false; select({kind:'item', id}); toast('草图已保存；在画布上 ⌘Z 能整体撤回这次编辑');
}
function skClick(ev){
  const b = ev.target.closest('button'); if (!b || !SKE) return;
  if (b.dataset.add) return skAdd(b.dataset.add);
  if (b.dataset.pick){ SKE.sel = b.dataset.pick; skDraw(); skInsp(); return; }
  const k = b.dataset.k;
  if (k === 'done') return skClose();
  if (k === 'undo') return skUndo(false);
  if (k === 'redo') return skUndo(true);
  if (k === 'png') return exportPNG([SKE.id], 2);
  if (k === 'zin' || k === 'zout'){ SKE.zoom = clamp(SKE.zoom * (k === 'zin' ? 1.25 : 0.8), 0.2, 3); return skDraw(); }
  if (k === 'zfit'){ skFit(); return skDraw(); }
  const e = skCur(); if (!e) return;
  if (b.dataset.sw){ skPush(); e[b.dataset.sw] = b.dataset.v; skDraw(); skInsp(); return skCommit(); }
  if (b.dataset.al){ skPush(); e.align = b.dataset.al; skDraw(); skInsp(); return skCommit(); }
  if (b.dataset.va){ skPush(); e.variant = b.dataset.va; if (e.fill === '#1F1F1F' || e.fill === '#FFFFFF') delete e.fill; skDraw(); skInsp(); return skCommit(); }
  const op = b.dataset.op; if (!op) return;
  skPush(); const i = SKE.w.els.indexOf(e);
  if (op === 'del'){ SKE.w.els.splice(i, 1); SKE.sel = null; }
  if (op === 'dup'){ const c = Object.assign({}, e, {id:uid('e'), x:skNum(e.x) + 16, y:skNum(e.y) + 16}); SKE.w.els.splice(i + 1, 0, c); SKE.sel = c.id; }
  if (op === 'front'){ SKE.w.els.splice(i, 1); SKE.w.els.push(e); }
  if (op === 'back'){ SKE.w.els.splice(i, 1); SKE.w.els.unshift(e); }
  skDraw(); skInsp(); skCommit();
}
let skTyping = false;
function skInput(ev){
  const t = ev.target; if (!SKE) return;
  if (t.id === 'skTitle'){ SKE.w.title = t.value; return; }
  const e = skCur(), p = t.dataset.p; if (!e || !p || t.type === 'checkbox') return;
  if (!skTyping){ skPush(); skTyping = true; }
  if (p === 'text') e.text = t.value; else e[p] = Math.max(p === 'x' || p === 'y' ? -4000 : 0, skNum(t.value));
  if (e.type === 'text' && (p === 'text' || p === 'size' || p === 'w')) e.h = skTextH(e);
  skDraw();
}
function skChange(ev){
  const t = ev.target; if (!SKE) return; skTyping = false;
  if (t.id === 'skDev'){ if (t.value !== 'custom'){ skPush(); const D = SK_DEV[t.value]; SKE.w.dev = t.value; SKE.w.w = D.w; SKE.w.h = Math.max(D.h, SKE.w.h > D.h ? SKE.w.h : D.h); } else SKE.w.dev = 'custom'; skFit(); skDraw(); return skCommit(); }
  if (t.id === 'skW' || t.id === 'skH'){ skPush(); SKE.w[t.id === 'skW' ? 'w' : 'h'] = clamp(skNum(t.value, 390), 120, t.id === 'skW' ? 4000 : 8000); SKE.w.dev = 'custom'; $('#skDev').value = 'custom'; skDraw(); return skCommit(); }
  if (t.id === 'skTitle') return skCommit();
  const e = skCur(), p = t.dataset.p; if (!e || !p) return;
  if (t.type === 'checkbox'){ skPush(); e[p] = t.checked; if (e.type === 'text') e.h = skTextH(e); skDraw(); }
  skCommit(); skInsp();
}
function skPt(ev){ const svgEl = $('#skPaper svg'), m = svgEl.getScreenCTM().inverse(), p = svgEl.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; const q = p.matrixTransform(m); return {x:q.x, y:q.y}; }
function skDown(ev){
  if (!SKE || ev.button !== 0) return;
  const h = ev.target.closest('[data-h]'), g = ev.target.closest('[data-e]');
  if (h && skCur()){ const e = skCur(); SKE.drag = {mode:'resize', h:h.dataset.h, p0:skPt(ev), g0:{x:skNum(e.x), y:skNum(e.y), w:skNum(e.w), h:skNum(e.h)}, snap:JSON.stringify(SKE.w), moved:false}; ev.preventDefault(); return; }
  if (g){ if (SKE.sel !== g.dataset.e){ SKE.sel = g.dataset.e; skInsp(); } const e = skCur(); SKE.drag = {mode:'move', p0:skPt(ev), g0:{x:skNum(e.x), y:skNum(e.y)}, snap:JSON.stringify(SKE.w), moved:false}; skDraw(); ev.preventDefault(); return; }
  if (SKE.sel){ SKE.sel = null; skDraw(); skInsp(); }
}
function skMove(ev){
  const d = SKE && SKE.drag; if (!d) return; const e = skCur(); if (!e) return;
  const p = skPt(ev), dx = p.x - d.p0.x, dy = p.y - d.p0.y; if (!d.moved && Math.abs(dx) + Math.abs(dy) < 2) return; d.moved = true;
  if (d.mode === 'move'){ e.x = skSnap(d.g0.x + dx); e.y = skSnap(d.g0.y + dy); }
  else { const g = d.g0, minH = e.type === 'line' ? 0 : 8; let {x, y, w, h} = g;
    if (d.h.includes('e')) w = g.w + dx; if (d.h.includes('s')) h = g.h + dy;
    if (d.h.includes('w')){ x = g.x + dx; w = g.w - dx; } if (d.h.includes('n')){ y = g.y + dy; h = g.h - dy; }
    e.x = skSnap(x); e.y = skSnap(y); e.w = Math.max(8, skSnap(w)); e.h = Math.max(minH, skSnap(h));
    if (e.type === 'circle' && ev.shiftKey) e.h = e.w;
    if (e.type === 'text') e.h = skTextH(e); }
  skDraw();
}
function skUp(){ const d = SKE && SKE.drag; if (!d) return; SKE.drag = null; if (d.moved){ SKE.hist.push(d.snap); SKE.fut = []; skInsp(); skCommit(); } }
addEventListener('keydown', ev => {
  if (!SKE) return;
  const t = ev.target, typingNow = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT'), mod = ev.metaKey || ev.ctrlKey;
  ev.stopPropagation();   // 画布自己的快捷键（Tab、Delete、N…）在编辑草图时不生效
  if (ev.key === 'Escape'){ ev.preventDefault(); if (typingNow) t.blur(); else skClose(); return; }
  if (typingNow) return;
  if (mod && (ev.key === 'z' || ev.key === 'Z')){ ev.preventDefault(); return skUndo(ev.shiftKey); }
  const e = skCur(); if (!e) return;
  if (ev.key === 'Delete' || ev.key === 'Backspace'){ ev.preventDefault(); skPush(); SKE.w.els = SKE.w.els.filter(x => x !== e); SKE.sel = null; skDraw(); skInsp(); return skCommit(); }
  if (mod && (ev.key === 'd' || ev.key === 'D')){ ev.preventDefault(); skPush(); const c = Object.assign({}, e, {id:uid('e'), x:skNum(e.x) + 16, y:skNum(e.y) + 16}); SKE.w.els.splice(SKE.w.els.indexOf(e) + 1, 0, c); SKE.sel = c.id; skDraw(); skInsp(); return skCommit(); }
  const mv = {ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, -1], ArrowDown:[0, 1]}[ev.key];
  if (mv){ ev.preventDefault(); skPush(); const s = ev.shiftKey ? 10 : 1; e.x = skNum(e.x) + mv[0]*s; e.y = skNum(e.y) + mv[1]*s; skDraw(); skInsp(); skCommit(); }
}, true);
addEventListener('resize', () => { if (SKE){ skFit(); skDraw(); } });

/* ---------- 批量导出 PNG（借鉴 EasyDraw 的「批量导出 Frame」）：草图直接画成图，屏幕和卡片按画布上的样子截下来，多张打成 zip ---------- */
let CSS_ALL = null;
const allCSS = () => CSS_ALL || (CSS_ALL = [...document.querySelectorAll('style')].map(s => s.textContent).join('\n').replace(/@import[^;]+;/g, ''));
function cssVars(){ const cs = getComputedStyle(document.documentElement), names = new Set(allCSS().match(/--[\w-]+(?=\s*:)/g) || []); return [...names].map(n => `${n}:${cs.getPropertyValue(n).trim()}`).filter(s => !s.endsWith(':')).join(';'); }
function svgToPNG(svgText, w, h){
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height);
      try { c.toBlob(b => b ? res(b) : rej(new Error('浏览器没给出图片')), 'image/png'); } catch (e){ rej(e); } };
    img.onerror = () => rej(new Error('这张没渲染出来'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
  });
}
async function itemPNG(id, scale){
  const it = byId(id); if (!it) throw new Error('卡片不在了');
  if (it.type === 'sketch'){ const W = skNum(it.w, 390), H = skNum(it.h, 844); return svgToPNG(sketchSVG(it, W * scale), W * scale, H * scale); }
  const el = els.get(id); if (!el || el.classList.contains('hid') || !el.offsetWidth) throw new Error('折叠着，没显示');
  const w = el.offsetWidth, h = el.offsetHeight, c = el.cloneNode(true);
  c.classList.remove('sel', 'dim', 'off'); c.style.transform = 'none'; c.style.rotate = ''; c.style.position = 'relative'; c.style.left = '0'; c.style.top = '0';
  const theme = document.documentElement.dataset.theme || '';
  const html = new XMLSerializer().serializeToString(c);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}"><foreignObject x="0" y="0" width="${w}" height="${h}">` +
    `<div xmlns="http://www.w3.org/1999/xhtml" data-theme="${esc(theme)}" style="${esc(cssVars())};width:${w}px;height:${h}px;font-family:var(--f-ui);color:var(--ink)"><style><![CDATA[${allCSS().replace(/\]\]>/g, '] ]>')}]]></style>` +
    `<div id="world" class="mode-${S.mode}" style="position:relative;transform:none"><div id="items" style="position:relative">${html}</div></div></div></foreignObject></svg>`;
  return svgToPNG(svg, w * scale, h * scale);
}
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++){ let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8){ let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
async function zipFiles(files){   // 只存不压（PNG 本身已压缩），文件名按 UTF-8
  const enc = new TextEncoder(), parts = [], cent = [], d = new Date(); let off = 0;
  const dt = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dd = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  for (const f of files){
    const data = new Uint8Array(await f.blob.arrayBuffer()), name = enc.encode(f.name), crc = crc32(data);
    const l = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, dt, 2], [12, dd, 2], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, name.length, 2], [28, 0, 2]].forEach(([o, v, n]) => n === 4 ? l.setUint32(o, v, true) : l.setUint16(o, v, true));
    const ch = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, dt, 2], [14, dd, 2], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, name.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, off, 4]].forEach(([o, v, n]) => n === 4 ? ch.setUint32(o, v, true) : ch.setUint16(o, v, true));
    parts.push(l.buffer, name, data); cent.push(ch.buffer, name); off += 30 + name.length + data.length;
  }
  const size = cent.reduce((a, b) => a + b.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  [[0, 0x06054b50, 4], [8, files.length, 2], [10, files.length, 2], [12, size, 4], [16, off, 4]].forEach(([o, v, n]) => n === 4 ? e.setUint32(o, v, true) : e.setUint16(o, v, true));
  return new Blob([...parts, ...cent, e.buffer], {type:'application/zip'});
}
const fname = s => String(s || '未命名').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40);
function itemName(it){ return it.title || (it.text || '').split('\n')[0] || (SCR[it.tpl] || {}).name || it.id; }
async function exportPNG(ids, scale){
  if (SKE) skCommit();
  ids = ids.filter(id => byId(id)); if (!ids.length) return toast('没有可导出的卡片');
  toast(`正在导出 ${ids.length} 张…`);
  const files = [], fail = [];
  for (const [i, id] of ids.entries()){
    const it = byId(id);
    try { files.push({name:`${String(i + 1).padStart(2, '0')}_${fname(itemName(it))}.png`, blob:await itemPNG(id, scale)}); }
    catch (e){ fail.push(`${itemName(it)}（${e.message}）`); }
  }
  if (!files.length) return toast('没导出来：' + fail.slice(0, 2).join('；'));
  const blob = files.length === 1 ? files[0].blob : await zipFiles(files), nm = files.length === 1 ? files[0].name.replace(/^\d+_/, '') : `${fname(PNAME)}_图片_${stamp()}.zip`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nm; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  toast(`已导出 ${files.length} 张${files.length > 1 ? '（zip）' : ''}${fail.length ? `；${fail.length} 张没导出：${fail[0]}` : ''}`);
}
function pngDialog(){
  const selIt = sel && sel.kind === 'item' ? byId(sel.id) : null;
  const vis = it => it.type === 'sketch' || !(els.get(it.id) || {}).classList?.contains('hid');
  const shots = S.items.filter(i => (i.type === 'sketch' || i.type === 'screen') && vis(i)), cards = S.items.filter(i => i.type !== 'note' && vis(i));
  let d = $('#pngDlg'); if (d) d.remove();
  d = document.createElement('div'); d.id = 'pngDlg'; d.className = 'sk-dlg';
  d.innerHTML = `<div class="sk-dlg-b"><b>批量导出图片（PNG）</b><p class="sk-tip">一张就直接下载；多张打成一个 zip，文件名 = 序号_卡片名。</p>
    ${selIt ? `<label class="sk-rd"><input type="radio" name="pg" value="sel" checked> 选中的这张：${esc(itemName(selIt))}</label>` : ''}
    <label class="sk-rd"><input type="radio" name="pg" value="shots" ${selIt ? '' : 'checked'}> 全部草图和屏幕（${shots.length} 张）</label>
    <label class="sk-rd"><input type="radio" name="pg" value="cards"> 画布上所有卡片（${cards.length} 张，折叠着的不算）</label>
    <div class="sk-seg" style="margin-top:10px"><button data-sc="1">1 倍</button><button data-sc="2" class="on">2 倍（清晰）</button></div>
    <div class="sk-acts"><button data-x="1">取消</button><button data-go="1" class="pri">导出</button></div></div>`;
  document.body.appendChild(d);
  let scale = 2;
  d.addEventListener('click', e => {
    if (e.target === d || e.target.closest('[data-x]')) return d.remove();
    const s = e.target.closest('[data-sc]'); if (s){ scale = +s.dataset.sc; d.querySelectorAll('[data-sc]').forEach(b => b.classList.toggle('on', b === s)); return; }
    if (e.target.closest('[data-go]')){ const v = d.querySelector('[name="pg"]:checked').value; d.remove(); exportPNG(v === 'sel' ? [selIt.id] : (v === 'shots' ? shots : cards).map(i => i.id), scale); }
  });
}
$('#bSketch').addEventListener('click', () => addSketch());

/* ============ 操作：选中、增删、连线、拖拽、键盘 ============ */
function select(s){
  sel = s; for (const [id, el] of els) el.classList.toggle('sel', !!sel && sel.kind === 'item' && sel.id === id);
  drawEdges(); refreshInspector();
  if ($('#ai').classList.contains('open')) aiFocusUI();
}
function setMode(m){
  if (S.mode === m) return; S.mode = m;
  $$('#views button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  render(); sync(true); setTimeout(() => fit(true), 40); renderLegend(); save();
  if (m === 'lane') toast('把卡片拖到另一列即可改优先级');
  if (m === 'matrix') toast('位置由评分算出：在右侧面板调「合理性 / 可行性」');
}
function addItem(obj, place){
  checkpoint(); S.items.push(obj); render();
  if (place) place(obj);
  sync(false); save(); select({kind:'item', id:obj.id});
  return obj;
}
function childTypeFor(p){
  if (p.type === 'decision' || p.id === 'dec') return 'decision';
  if (p.type === 'principle' || p.id === 'pos' || p.id === 'ms') return 'principle';
  if (p.type === 'root') return 'region';
  return 'node';
}
function placeChild(p, c){
  if (S.layout === 'org' && p.type !== 'root'){
    const sib = kids(p.id).filter(k => k.id !== c.id);
    const bottomOf = n => Math.max(n.y + sz(n.id).h, ...screensOf(n.id).map(q => q.y + sz(q.id).h), ...descendants(n.id).map(byId).filter(Boolean).map(d => d.y + sz(d.id).h));
    if (sib.length){ const last = sib.reduce((a, b) => bottomOf(b) > bottomOf(a) ? b : a); c.x = last.x; c.y = bottomOf(last) + VGO; }
    else { c.x = p.x + IND; c.y = bottomOf(p) + VGO; }
    return;
  }
  const side = p.type === 'root' ? (c.side === 'L' ? -1 : 1) : sideOf(p), ps = sz(p.id), cs = sz(c.id);
  const sib = kids(p.id).filter(k => k.id !== c.id);
  c.x = side > 0 ? p.x + ps.w + HG : p.x - HG - cs.w;
  if (sib.length){ const last = sib.reduce((a, b) => (b.y + sz(b.id).h > a.y + sz(a.id).h ? b : a)); c.x = last.x + (side > 0 ? 0 : sz(last.id).w - cs.w); c.y = last.y + sz(last.id).h + VG; }
  else c.y = p.y + ps.h/2 - cs.h/2;
}
function addChild(pid){
  const p = byId(pid); if (!p || !TREE.has(p.type)) return toast('先选中一张脑图卡片');
  if (S.mode !== 'tree') setMode('tree');
  const t = childTypeFor(p), o = {id:uid(t), type:t, parent:p.id, x:0, y:0, title:t === 'decision' ? '新的待拍板问题？' : '新节点', sub:''};
  if (t === 'node'){ o.pri = p.pri || ancestors(p).find(a => a.pri)?.pri || 'TBD'; o.verdict = '待验证'; o.evid = '未验证'; o.sc = {v:3, f:3, k:3, c:3}; }
  if (t === 'region'){ const r = kids(p.id); o.side = r.filter(x => x.side === 'L').length < r.filter(x => x.side !== 'L').length ? 'L' : 'R'; o.latin = 'New'; o.title = '新分区'; }
  if (t === 'principle') o.kind = '原则';
  if (t === 'decision') o.sub = '方案 A\n方案 B';
  addItem(o, c => placeChild(p, c)); setTimeout(() => startEdit(o.id), 30);
}
function addSibling(id){ const it = byId(id); if (!it || !it.parent) return addChild(id); addChild(it.parent); }
function addNoteAt(x, y, text=''){
  const o = addItem({id:uid('note'), type:'note', color:'y', text, x, y});
  setTimeout(() => startEdit(o.id), 30);
}
function viewCenter(){ return toWorld(innerWidth/2, innerHeight/2); }
function addScreen(tpl, forId){
  const T = SCR[tpl]; if (!T) return;
  const n = forId ? byId(forId) : (sel && sel.kind === 'item' ? byId(sel.id) : null);
  const target = n && n.type === 'node' ? n : null;
  if (S.mode !== 'tree') setMode('tree');
  addItem({id:uid('scr'), type:'screen', tpl, for:target ? target.id : null, st:0, x:0, y:0}, o => {
    const s = sz(o.id);
    if (target){ const side = sideOf(target), ts = sz(target.id), others = screensOf(target.id).filter(x => x.id !== o.id);
      let x = side > 0 ? target.x + ts.w + SG : target.x - SG - s.w;
      for (const q of others) x = side > 0 ? Math.max(x, q.x + sz(q.id).w + SG2) : Math.min(x, q.x - SG2 - s.w);
      o.x = x; o.y = S.layout === 'org' ? target.y : target.y + ts.h/2 - s.h/2; }
    else { const c = viewCenter(); o.x = c.x - s.w/2; o.y = c.y - s.h/2; }
  });
  flyTo(S.items[S.items.length - 1].id);
  toast(target ? `已加到「${target.title}」旁` : '已加到画布中央；在右侧面板可关联到功能卡');
}
function delItem(id){
  const it = byId(id); if (!it) return;
  if (it.type === 'root') return toast('根节点不能删');
  checkpoint();
  const ids = new Set([id, ...descendants(id)]);
  for (const s of S.items) if ((s.type === 'screen' || s.type === 'sketch') && ids.has(s.for)) ids.add(s.id);
  S.items = S.items.filter(i => !ids.has(i.id));
  S.links = S.links.filter(l => !ids.has(l.from) && !ids.has(l.to));
  for (const d of S.items) if (d.about && ids.has(d.about)) d.about = null;
  sel = null; render(); sync(false); refreshInspector(); save();
  toast(`已删除${ids.size > 1 ? ` ${ids.size} 张卡片` : ''}`, {label:'撤销', fn:undo});
}
function delLink(id){ checkpoint(); S.links = S.links.filter(l => l.id !== id); sel = null; drawEdges(); refreshInspector(); save(); toast('已删除连线', {label:'撤销', fn:undo}); }
function startLink(id){
  if (!id || !byId(id)) return toast('先选中一张卡片，再按 L 拉线');
  if (S.mode !== 'tree') setMode('tree');
  linkFrom = id; vp.classList.add('linking'); $('#bLink').classList.add('on'); toast('点另一张卡片完成连线 · Esc 取消');
}
function endLink(){ linkFrom = null; vp.classList.remove('linking'); $('#bLink').classList.remove('on'); }
function makeLink(a, b){
  endLink(); if (a === b) return;
  if (S.links.some(l => l.from === a && l.to === b)) return toast('这两张卡已经连过了');
  checkpoint(); const l = {id:uid('k'), from:a, to:b, label:''}; S.links.push(l); save(); select({kind:'link', id:l.id});
  setTimeout(() => { const f = $('#inBody input'); if (f) f.focus(); }, 60);
}
function toggleCollapse(id){ const it = byId(id); if (!it) return; checkpoint(); it.collapsed = !it.collapsed; render(); sync(false); save(); }
function setScreenState(id, st){ const it = byId(id); if (!it) return; it.st = st;
  if (it.edits){ const k = keyAt(it); if (it.edits[k] != null) it.html = it.edits[k]; else delete it.html; }   // 每个状态各有各的改版
  render(); save(); if (sel && sel.id === id) refreshInspector(); }
function tidy(){ if (S.mode !== 'tree') setMode('tree'); checkpoint(); render(); layoutTree(); placeLooseNotes(); sync(false); arrangeFree(true); sync(true); setTimeout(() => fit(true), 60); save(); toast('已按脑图重新排版；自由节点排到下方自由区', {label:'撤销', fn:undo}); }
function placeLooseNotes(){
  const root = byId('root'); if (!root) return; const rs = sz(root.id);
  const n1 = byId('note-1'), n2 = byId('note-2');
  if (S.layout === 'org'){
    if (n1 && !n1.placed){ n1.x = root.x + rs.w + 70; n1.y = root.y + 10; }
    if (n2 && !n2.placed){ n2.x = root.x + rs.w + 70 + sz('note-1').w + 40; n2.y = root.y - 6; }
    return;
  }
  if (n1 && !n1.placed){ n1.x = root.x + 20; n1.y = root.y - sz(n1.id).h - 90; }
  if (n2 && !n2.placed){ n2.x = root.x + rs.w - sz(n2.id).w + 10; n2.y = root.y + rs.h + 90; }
}

/* ---------- 行内编辑 ---------- */
function startEdit(id){
  const it = byId(id), el = els.get(id); if (!it || !el || it.type === 'screen') return;
  if (it.type === 'sketch') return openSketch(id);
  const f = it.type === 'note' ? el.querySelector('.nb') : el.querySelector('.t'); if (!f) return;
  editing = id; const before = f.textContent;
  try { f.contentEditable = 'plaintext-only'; } catch (e){ f.contentEditable = 'true'; }
  if (f.contentEditable !== 'plaintext-only') f.contentEditable = 'true';
  f.focus(); const r = document.createRange(); r.selectNodeContents(f); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  const done = keep => {
    f.removeEventListener('keydown', onKey); f.removeEventListener('blur', onBlur);
    f.contentEditable = 'false'; editing = null;
    const val = f.innerText.replace(/ /g, ' ').replace(/\n+$/, '');
    const key = it.type === 'note' ? 'text' : 'title';
    if (keep && val.trim() && val !== before){ checkpoint(); it[key] = it.type === 'note' ? val : val.replace(/\n/g, ' ').trim(); }
    sigs.delete(id); render(); sync(false); refreshInspector(); save();
  };
  const onKey = e => {
    e.stopPropagation();
    if (e.key === 'Escape'){ e.preventDefault(); f.textContent = before; done(false); }
    else if (e.key === 'Enter' && (it.type !== 'note' || e.metaKey || e.ctrlKey)){ e.preventDefault(); done(true); }
  };
  const onBlur = () => done(true);
  f.addEventListener('keydown', onKey); f.addEventListener('blur', onBlur);
}

/* ---------- 指针：平移、拖拽、点击 ---------- */
let press = null, spaceDown = false, warnedMatrix = false;
const pointers = new Map(); let pinch = null;
vp.addEventListener('pointerdown', e => {
  pointers.set(e.pointerId, {x:e.clientX, y:e.clientY});
  if (pointers.size === 2){ const [a, b] = [...pointers.values()]; pinch = {d:Math.hypot(a.x - b.x, a.y - b.y), k:S.view.k, cx:(a.x + b.x)/2, cy:(a.y + b.y)/2}; press = null; return; }
  if (editing && e.target.closest('[contenteditable="true"],[contenteditable="plaintext-only"]')) return;
  const hit = e.target.closest('.hit,.lk');
  if (hit && !spaceDown){ select({kind:'link', id:hit.dataset.link}); return; }
  const el = e.target.closest('.it');
  if (e.button === 1 || spaceDown || !el || el.classList.contains('off')){
    press = {kind:'pan', sx:e.clientX, sy:e.clientY, vx:S.view.x, vy:S.view.y, moved:false}; vp.classList.add('panning'); return;
  }
  if (e.button !== 0) return;
  const id = el.dataset.id, it = byId(id);
  if (linkFrom){ makeLink(linkFrom, id); return; }
  if (!sel || sel.id !== id) select({kind:'item', id});
  let ids = [id];
  if (S.mode === 'tree' && !e.altKey && (TREE.has(it.type) || it.type === 'free')){
    const ds = [id, ...descendants(id)].filter(x => visibleEl(x));
    ids = [...ds, ...S.items.filter(s => (s.type === 'screen' || s.type === 'sketch') && ds.includes(s.for)).map(s => s.id)];
  }
  press = {kind:'item', id, ids, sx:e.clientX, sy:e.clientY, start:new Map(ids.map(x => [x, {...(disp.get(x) || {x:0, y:0})}])), moved:false, target:e.target};
});
addEventListener('pointermove', e => {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, {x:e.clientX, y:e.clientY});
  if (pinch && pointers.size === 2){ const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y); zoomAt(pinch.cx, pinch.cy, (pinch.k*d/pinch.d)/S.view.k); return; }
  if (!press) return;
  const dx = e.clientX - press.sx, dy = e.clientY - press.sy;
  if (!press.moved && Math.hypot(dx, dy) < 4) return;
  if (press.kind === 'pan'){ press.moved = true; S.view.x = press.vx + dx; S.view.y = press.vy + dy; applyView(); return; }
  if (S.mode === 'matrix'){ if (!warnedMatrix){ warnedMatrix = true; toast('四象限的位置由评分决定，请在右侧面板调分'); } return; }
  if (!press.moved){ press.moved = true; if (S.mode === 'tree') checkpoint(); els.get(press.id)?.classList.add('dragging'); }
  const k = S.view.k;
  for (const id of press.ids){ const s = press.start.get(id), p = {x:s.x + dx/k, y:s.y + dy/k}; disp.set(id, p);
    if (S.mode === 'tree'){ const it = byId(id); if (it){ it.x = p.x; it.y = p.y; if (it.type === 'note') it.placed = true; } } }
  applyAll(press.ids);
  if (S.mode === 'lane'){ const w = toWorld(e.clientX, e.clientY), li = clamp(Math.floor(w.x/LW), 0, PRIS.length - 1);
    $$('.lane').forEach((l, i) => l.classList.toggle('hot', i === li)); press.lane = PRIS[li]; }
});
addEventListener('pointerup', e => {
  pointers.delete(e.pointerId); if (pointers.size < 2) pinch = null;
  vp.classList.remove('panning');
  const p = press; press = null; if (!p) return;
  if (p.kind === 'pan'){ if (p.moved) save(); else { if (linkFrom) endLink(); if (sel) select(null); } return; }
  els.get(p.id)?.classList.remove('dragging');
  const it = byId(p.id); if (!it) return;
  if (p.moved){
    if (S.mode === 'lane'){ $$('.lane').forEach(l => l.classList.remove('hot'));
      if (p.lane && p.lane !== (it.pri || 'TBD')){ checkpoint(); const was = it.pri || 'TBD'; it.pri = p.lane; render(); toast(`「${it.title}」${PRI_LABEL[was]} → ${PRI_LABEL[p.lane]}`, {label:'撤销', fn:undo}); refreshInspector(); }
      sync(true); save(); return; }
    save(); return;
  }
  const t = p.target;
  if (t.closest('.tog')) return toggleCollapse(it.id);
  const sp = t.closest('.sp'); if (sp) return setScreenState(it.id, +sp.dataset.st);
  const scn = t.closest('[data-scene]'); if (scn) return goScene(scn.dataset.scene);
  if (t.closest('[data-sk]')) return openSketch(it.id);
  const go = t.closest('[data-go]'); if (go){ const g = byId(go.dataset.go); if (g){ select({kind:'item', id:g.id}); flyTo(g.id); } return; }
  if (it.type === 'screen' && t.closest('.glass')){ if (pickFor === it.id) return pickAt(it, t); if (typeof it.html === 'string') return; const T = SCR[it.tpl]; if (T) setScreenState(it.id, ((it.st || 0) + 1) % T.states.length); }
});
vp.addEventListener('dblclick', e => {
  const el = e.target.closest('.it');
  if (el){ const it = byId(el.dataset.id); if (it && it.type === 'sketch') openSketch(it.id); else if (it && it.type !== 'screen') startEdit(it.id); return; }
  if (e.target.closest('.hit,.lk')) return;
  if (S.mode !== 'tree') return;
  const w = toWorld(e.clientX, e.clientY); addNoteAt(w.x - 105, w.y - 30);
});
vp.addEventListener('wheel', e => {
  e.preventDefault();
  const mouseWheel = !e.ctrlKey && !e.metaKey && e.deltaX === 0 && Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 40;
  if (e.ctrlKey || e.metaKey || mouseWheel){ const d = e.deltaMode === 1 ? e.deltaY*16 : e.deltaY; zoomAt(e.clientX, e.clientY, Math.exp(-d*(mouseWheel ? 0.0016 : 0.01))); }
  else { S.view.x -= e.deltaX; S.view.y -= e.deltaY; applyView(); save(); }
}, {passive:false});

const typing = t => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
addEventListener('keydown', e => {
  if (window.__skOpen) return;   // 正在编辑草图：快捷键归草图编辑器
  if (typing(e.target)) { if (e.key === 'Escape') e.target.blur(); return; }
  const mod = e.metaKey || e.ctrlKey, k = e.key;
  if (mod && (k === 'z' || k === 'Z')){ e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && k === 'y'){ e.preventDefault(); redo(); return; }
  if (mod) return;
  const sid = sel && sel.kind === 'item' ? sel.id : null;
  if (k === ' '){ if (!spaceDown){ spaceDown = true; vp.classList.add('grab'); } e.preventDefault(); return; }
  if (k === 'Escape'){ if (linkFrom) endLink(); else if ($('#help').classList.contains('open')) $('#help').classList.remove('open'); else select(null); closeMenu(); return; }
  if (k === 'Tab'){ e.preventDefault(); if (sid) addChild(sid); else toast('先选中一张卡片'); return; }
  if (k === 'Enter'){ if (sid){ e.preventDefault(); addSibling(sid); } return; }
  if (k === 'Delete' || k === 'Backspace'){ if (sid){ e.preventDefault(); delItem(sid); } else if (sel && sel.kind === 'link'){ e.preventDefault(); delLink(sel.id); } return; }
  if (k === 'F2' && sid){ e.preventDefault(); startEdit(sid); return; }
  if (k === '1') return setMode('tree');
  if (k === '2') return setMode('lane');
  if (k === '3') return setMode('matrix');
  if (k === '0' || k === 'f') return fit(true);
  if (k === '=' || k === '+') return zoomAt(innerWidth/2, innerHeight/2, 1.2);
  if (k === '-' || k === '_') return zoomAt(innerWidth/2, innerHeight/2, 1/1.2);
  if (k === 'n' || k === 'N'){ const c = viewCenter(); return addNoteAt(c.x - 105, c.y - 65); }
  if (k === 'k' || k === 'K') return addSketch(sid);
  if (k === 'a' || k === 'A') return toggleAI();
  if (k === 'g' || k === 'G') return arrangeFree(false);
  if (k === 'u' || k === 'U') return newFree();
  if (k === 'l' || k === 'L') return startLink(sid);
  if (k === '?') return $('#help').classList.add('open');
});
addEventListener('keyup', e => { if (e.key === ' '){ spaceDown = false; vp.classList.remove('grab'); } });
addEventListener('resize', () => applyView());

/* ============ 面板：检查器、版型库、图例、菜单、导入导出、启动 ============ */
const TYPE_NAME = {root:'根节点', region:'分区', node:'功能卡', principle:'原则 / 事实卡', decision:'待拍板', note:'便签', screen:'屏幕版型', free:'自由节点', sketch:'原型草图'};
const sceneSel = cur => `<label class="fl"><span>原型场景<em>卡片上会出现「▶ 原型」</em></span><select data-f="scene">${SCENES_UI.map(s => `<option value="${s[0]}" ${s[0] === (cur || '') ? 'selected' : ''}>${esc(s[1])}</option>`).join('')}</select></label>`;
const segc = (key, list, cur, labels, cls='') => `<div class="segc ${cls}" data-seg="${key}">${list.map((v, i) => `<button class="${v === cur ? 'on' : ''} ${cls ? v : ''}" data-v="${esc(v)}">${esc(labels ? labels[i] : v)}</button>`).join('')}</div>`;
const fld = (label, key, val, rows, hint='') => rows ? `<label class="fl"><span>${label}${hint ? `<em>${hint}</em>` : ''}</span><textarea data-f="${key}" rows="${rows}">${esc(val || '')}</textarea></label>` : `<label class="fl"><span>${label}${hint ? `<em>${hint}</em>` : ''}</span><input type="text" data-f="${key}" value="${esc(val || '')}"></label>`;
const rg = (label, key, val, hint) => `<label class="rg"><div><span>${label}</span><b data-out="${key}">${val}</b></div><input type="range" min="1" max="5" step="1" value="${val}" data-sc="${key}" title="${hint}"></label>`;
function parentOptions(it){
  const bad = new Set([it.id, ...descendants(it.id)]);
  return S.items.filter(x => TREE.has(x.type) && !bad.has(x.id)).map(x => `<option value="${esc(x.id)}" ${x.id === it.parent ? 'selected' : ''}>${'　'.repeat(Math.min(3, ancestors(x).length))}${esc(x.title)}</option>`).join('');
}
function nodeOptions(cur, placeholder){
  return `<option value="">${placeholder}</option>` + S.items.filter(x => x.type === 'node').map(x => `<option value="${esc(x.id)}" ${x.id === cur ? 'selected' : ''}>${esc(PRI_LABEL[x.pri || 'TBD'])} · ${esc(x.title)}</option>`).join('');
}
function scoreBlock(it){
  const s = it.sc, q = quad(s);
  return `<div class="in-sec">第一性评估 <span class="qd ${q.k}" data-out="quad">${q.n}</span></div>
  <div class="scg"><div class="scb"><h4>合理性<b data-out="reason">${reason(s)}</b></h4>${rg('用户价值', 'v', s.v, '解决的问题有多痛')}${rg('使用频次', 'f', s.f, '一天会用几次')}</div>
  <div class="scb"><h4>可行性<b data-out="feas">${feas(s)}</b></h4>${rg('技术把握', 'k', s.k, '链路是否已验证')}${rg('硬件代价', 'c', s.c, '越高越贵：器件、功耗、芯片要求')}</div></div>
  <div class="in-note">合理性 = 价值 60% + 频次 40%；可行性 = 把握 60% + 代价（反向）40%。两项都 ≥ 60 为「先做」，只有合理性高为「攻坚」。</div>`;
}
function refreshInspector(){
  const box = $('#insp'), body = $('#inBody');
  if (!sel){ box.classList.remove('open'); document.body.classList.remove('insp-open'); return; }
  box.classList.add('open'); document.body.classList.add('insp-open');
  if (sel.kind === 'link'){
    const l = S.links.find(x => x.id === sel.id); if (!l) return select(null);
    $('#inType').textContent = '关联线';
    body.innerHTML = `<div class="pn-tip">${esc(byId(l.from)?.title)} → ${esc(byId(l.to)?.title)}</div>${fld('关系说明', 'label', l.label, 0, '如：纪要生成待办')}
      <div class="in-acts"><button class="ib" data-act="flip">反转方向</button><button class="ib dang" data-act="dellink">删除连线</button></div>`;
    return;
  }
  const it = byId(sel.id); if (!it) return select(null);
  $('#inType').textContent = TYPE_NAME[it.type] || it.type;
  let h = '';
  if (it.type === 'sketch'){
    const D = SK_DEV[it.dev];
    h += fld('草图名称', 'title', it.title, 0);
    h += `<div class="sk-pvi">${sketchSVG(it, 296)}</div>`;
    h += `<div class="in-note">${esc(D ? D.n : '自定义')} ${it.w} × ${it.h} · ${(it.els || []).length} 个元素。双击卡片或点「编辑草图」进去拖、改字、加元素；内容超出会自动往下长高。${it.ai ? `<br>✦ ${esc(it.ai)} 最近经 MCP 改过。` : ''}</div>`;
    h += `<label class="fl"><span>关联功能卡</span><select data-f="for">${nodeOptions(it.for, '— 不关联 —')}</select></label>`;
    h += fld('设计批注', 'note', it.note, 3, '给 UI 的话');
    h += `<div class="in-acts"><button class="ib pri" data-act="sketch">✎ 编辑草图</button><button class="ib" data-act="png">导出 PNG</button><button class="ib" data-act="dup">复制一份</button><button class="ib dang" data-act="del">删除</button></div>`;
  } else if (it.type === 'screen'){
    const T = SCR[it.tpl] || {name:'AI 生成的界面', states:[{n:'AI 生成', d:it.desc || ''}]};
    h += fld('版型名称', 'title', it.title || T.name, 0);
    if (SCR[it.tpl] && (typeof it.html !== 'string' || it.edits)) h += `<label class="fl"><span>状态<em>${it.edits ? '✎ = 这个状态改过' : '点屏幕也能切'}</em></span><div class="chips">${T.states.map((s, i) => `<button data-st="${i}" style="${i === (it.st || 0) ? 'background:var(--ink);color:var(--card);border-color:var(--ink)' : ''}">${esc(s.n)}${editedAt(it, i) ? ' ✎' : ''}</button>`).join('')}</div></label>`;
    h += `<div class="in-note">${esc(T.states[it.st || 0]?.d || '')}</div>`;
    const old = staleKeys(it);
    if (old.length) h += `<div class="in-old"><b>这版改动是在旧版原型上做的</b><span>原型的这一屏后来改过（${old.length} 个状态）。原型里现在仍显示这版改动；要跟上新版，可以去掉旧改动看新版，或者在下面用 AI 按新版重新改一次。</span><div class="in-acts" style="margin-top:8px;padding-top:0;border:0"><button class="ib" data-act="dropOld">去掉旧改动，用新版</button><button class="ib" data-act="keepOld">保留这版</button></div></div>`;
    h += aiEditBlock(it);
    h += `<label class="fl"><span>关联功能卡</span><select data-f="for">${nodeOptions(it.for, '— 不关联 —')}</select></label>`;
    h += fld('设计批注', 'note', it.note, 3, '给 UI 的话');
    h += `<div class="in-note">屏幕 3.25 寸 · 60 × 75（4:5），设计画布 480 × 600 竖屏，画布上按 50% 显示。画面就是两键原型里的真实屏幕。</div>`;
    h += `<div class="in-acts">${T.scene ? `<button class="ib pri" data-scene="${T.scene}">▶ 在原型里打开</button>` : ''}<button class="ib" data-act="dup">复制一份</button><button class="ib dang" data-act="del">删除版型</button></div>`;
  } else if (it.type === 'note'){
    h += fld('内容', 'text', it.text, 6);
    h += `<label class="fl"><span>颜色</span><div class="sw">${['y','c','m','s','g'].map(c => `<button data-color="${c}" class="${(it.color || 'y') === c ? 'on' : ''}" style="--b:var(--note-${c})"></button>`).join('')}</div></label>`;
    h += `<div class="in-acts"><button class="ib" data-act="promote">变成自由节点</button><button class="ib dang" data-act="del">删除</button></div>`;
  } else if (it.type === 'free'){
    h += `<div class="pn-tip">自由节点不挂在主线上，不影响原型；可以随便拖、连线，满意了再并入主线。${it.ai ? ' 这张由 AI 生成。' : ''}</div>`;
    h += fld('标题', 'title', it.title, 0) + fld('一句话', 'sub', it.sub, 2);
    h += `<label class="fl"><span>优先级（建议）</span>${segc('pri', PRIS, it.pri || 'TBD', PRIS.map(p => PRI_LABEL[p]), 'prisel')}</label>`;
    h += fld('为什么需要', 'why', it.why, 2) + fld('怎么做', 'how', it.how, 2) + fld('最小版本', 'mvp', it.mvp, 2) + fld('风险与前提', 'risk', it.risk, 2) + fld('标签', 'tag', it.tag, 0);
    h += sceneSel(it.scene);
    h += `<label class="fl"><span>并入主线<em>挂到一个分区或功能卡下</em></span><select data-merge><option value="">选一个父节点…</option>${S.items.filter(x => x.type === 'region' || x.type === 'node').map(x => `<option value="${esc(x.id)}">${x.type === 'region' ? '▌' : '　'}${esc(x.title)}</option>`).join('')}</select></label>`;
    h += `<div class="in-acts">${it.scene ? `<button class="ib pri" data-scene="${esc(it.scene)}">▶ 在原型里看</button>` : ''}<button class="ib" data-act="ai">✦ 围绕它再生成</button><button class="ib" data-act="link">⤳ 连线</button><button class="ib dang" data-act="del">删除</button></div>`;
  } else {
    h += fld('标题', 'title', it.title, 0);
    if (it.type === 'region') h += fld('英文角标', 'latin', it.latin, 0);
    if (it.type === 'principle') h += fld('类别', 'kind', it.kind, 0, '定位 / 约束 / 里程碑…');
    h += fld(it.type === 'decision' ? '选项' : '一句话', 'sub', it.sub, it.type === 'decision' || it.type === 'principle' || it.type === 'root' ? 4 : 2, it.type === 'decision' ? '每行一个' : '');
    if (it.type === 'region') h += `<label class="fl"><span>优先级（分区色）</span>${segc('pri', ['P0','P1','P2',''], it.pri || '', ['P0','P1','P2','无'], 'prisel')}</label><label class="fl"><span>放在哪一侧</span>${segc('side', ['L','R'], it.side || 'R', ['左侧','右侧'])}</label>`;
    if (it.type === 'node'){
      h += `<label class="fl"><span>优先级</span>${segc('pri', PRIS, it.pri || 'TBD', PRIS.map(p => PRI_LABEL[p]), 'prisel')}</label>`;
      h += `<label class="fl"><span>结论</span>${segc('verdict', VERDICTS, it.verdict || '')}</label>`;
      h += `<label class="fl"><span>证据等级</span>${segc('evid', EVIDS, it.evid || '')}</label>`;
      if (!it.sc) it.sc = {v:3, f:3, k:3, c:3};
      h += scoreBlock(it);
      h += `<div class="in-sec">第一性拆解</div>`;
      h += fld('为什么需要', 'why', it.why, 3, '用户真问题');
      h += fld('凭什么能做', 'how', it.how, 3, '链路与证据');
      h += fld(MVP_LABEL, 'mvp', it.mvp, 2);
      h += fld('风险与前提', 'risk', it.risk, 3);
      h += fld('标签', 'tag', it.tag, 0, '如：↑ 自 P2 上调');
      h += `<label class="chk"><input type="checkbox" data-f="flag" ${it.flag ? 'checked' : ''}> 标为头号风险</label>`;
      h += sceneSel(it.scene) + (it.scene ? `<div class="in-acts" style="margin-top:-4px"><button class="ib pri" data-scene="${esc(it.scene)}">▶ 在原型里看</button><button class="ib" data-act="ai">✦ 围绕它生成</button></div>` : `<div class="in-acts" style="margin-top:-4px"><button class="ib" data-act="ai">✦ 围绕它生成</button></div>`);
      const ss = screensOf(it.id);
      h += `<div class="in-sec">关联版型</div><div class="chips">${ss.map(s => `<button data-fly="${esc(s.id)}">▣ ${esc(s.title || SCR[s.tpl]?.name || s.tpl)}</button>`).join('') || '<span class="in-note" style="margin:0">还没有</span>'}</div>
        <label class="fl"><span>加一个版型</span><select data-addscr><option value="">从版型库选…</option>${Object.entries(SCR).map(([k, T]) => `<option value="${k}">${esc(T.name)}</option>`).join('')}</select></label>`;
    }
    if (it.type === 'principle') h += fld('风险提示', 'risk', it.risk, 2);
    if (it.type === 'decision'){
      const opts = (it.sub || '').split('\n').map(s => s.trim()).filter(Boolean);
      h += `<label class="fl"><span>拍板结果</span><div class="chips">${opts.map(o => `<button data-choose="${esc(o)}" style="${o === it.chosen ? 'background:var(--ink);color:var(--card);border-color:var(--ink)' : ''}">${esc(o)}</button>`).join('')}<button data-choose="">未定</button></div></label>`;
      h += `<label class="fl"><span>关联功能卡</span><select data-f="about">${nodeOptions(it.about, '— 不关联 —')}</select></label>`;
    }
    if (it.type !== 'root') h += `<label class="fl"><span>父节点</span><select data-f="parent">${parentOptions(it)}</select></label>`;
    h += `<div class="in-acts"><button class="ib pri" data-act="child">＋ 子节点 <small>Tab</small></button>${it.type !== 'root' ? '<button class="ib" data-act="sib">＋ 同级</button>' : ''}<button class="ib" data-act="link">⤳ 连线</button>${it.type !== 'root' ? '<button class="ib dang" data-act="del">删除</button>' : ''}</div>`;
  }
  // 给 AI 的引用：人在浏览器里选中一张卡，点一下复制「编号 + 标题 + 类型」，贴给旁边的 AI 做针对性修改
  h += `<div class="in-ref"><code>${esc(it.id)}</code><button class="ib" data-act="ref" title="复制这张卡的编号、标题、类型，贴给 AI">复制给 AI</button></div>`;
  body.innerHTML = h;
}
function aiRef(it){
  const t = it.title || (it.text || '').split('\n')[0] || (SCR[it.tpl] || {}).name || '';
  return `【画布卡片】id=${it.id} · ${TYPE_NAME[it.type] || it.type}「${t}」` + (it.type === 'screen' ? ` · 版型 ${it.tpl || 'AI 生成'} · 状态 ${it.st || 0}` : '') + (it.scene ? ` · 原型场景 ${it.scene}` : '') + (it.parent ? ` · 父节点 ${it.parent}` : '');
}
let inBurst = false;
const inBody = $('#inBody');
inBody.addEventListener('focusin', () => { inBurst = false; });
function cur(){ return sel && sel.kind === 'item' ? byId(sel.id) : null; }
function touch(){ if (!inBurst){ checkpoint(); inBurst = true; } }
inBody.addEventListener('input', e => {
  const t = e.target;
  if (sel && sel.kind === 'link' && t.dataset.f === 'label'){ const l = S.links.find(x => x.id === sel.id); touch(); l.label = t.value; drawEdges(); save(); return; }
  const it = cur(); if (!it) return;
  if (t.dataset.sc){ touch(); it.sc[t.dataset.sc] = +t.value; const o = k => inBody.querySelector(`[data-out="${k}"]`);
    o(t.dataset.sc).textContent = t.value; o('reason').textContent = reason(it.sc); o('feas').textContent = feas(it.sc);
    const q = quad(it.sc), qe = o('quad'); qe.textContent = q.n; qe.className = 'qd ' + q.k;
    render(); if (S.mode === 'matrix' || S.mode === 'lane') sync(true); save(); return; }
  const f = t.dataset.f; if (!f || t.tagName === 'SELECT' || t.type === 'checkbox') return;
  touch(); it[f] = t.value; render(); if (S.mode !== 'tree') sync(false); else applyAll(); save();
});
inBody.addEventListener('change', e => {
  const t = e.target, it = cur(); if (!it) return;
  if (t.dataset.addscr !== undefined){ if (t.value) addScreen(t.value, it.id); return; }
  if (t.dataset.merge !== undefined){ if (t.value) mergeFree(it, t.value); return; }
  const f = t.dataset.f; if (!f) return;
  if (t.type === 'checkbox'){ checkpoint(); it[f] = t.checked; render(); save(); return; }
  if (t.tagName === 'SELECT'){ checkpoint(); it[f] = t.value || null; render(); sync(false); save(); refreshInspector();
    if (f === 'parent') toast('已换父节点，点「整理」可重新排版'); }
  inBurst = false;
});
inBody.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (sel && sel.kind === 'link'){ const l = S.links.find(x => x.id === sel.id);
    if (b.dataset.act === 'dellink') delLink(l.id);
    if (b.dataset.act === 'flip'){ checkpoint(); [l.from, l.to] = [l.to, l.from]; drawEdges(); save(); refreshInspector(); }
    return; }
  const it = cur(); if (!it) return;
  const seg = b.closest('[data-seg]');
  if (seg){ checkpoint(); const k = seg.dataset.seg, v = b.dataset.v; it[k] = it[k] === v && k !== 'pri' && k !== 'side' ? '' : v;
    if (k === 'side') { render(); toast('点「整理」让它换到另一侧'); }
    render(); if (S.mode !== 'tree') sync(true); else sync(false); save(); refreshInspector(); return; }
  if (b.dataset.st !== undefined) return setScreenState(it.id, +b.dataset.st);
  if (b.dataset.color){ checkpoint(); it.color = b.dataset.color; render(); save(); refreshInspector(); return; }
  if (b.dataset.choose !== undefined){ checkpoint(); it.chosen = b.dataset.choose; render(); save(); refreshInspector(); return; }
  if (b.dataset.fly){ select({kind:'item', id:b.dataset.fly}); flyTo(b.dataset.fly); return; }
  if (b.dataset.scene){ goScene(b.dataset.scene); return; }
  if (b.dataset.ae){ return aiEditAction(it, b.dataset.ae); }
  const a = b.dataset.act;
  if (a === 'del') delItem(it.id);
  if (a === 'sketch') return openSketch(it.id);
  if (a === 'png') return exportPNG([it.id], 2);
  if (a === 'child') addChild(it.id);
  if (a === 'sib') addSibling(it.id);
  if (a === 'link') startLink(it.id);
  if (a === 'dropOld' || a === 'keepOld'){ checkpoint(); for (const k of staleKeys(it)){ if (a === 'dropOld'){ delete it.edits[k]; if (it.editBase) delete it.editBase[k]; } else { it.editBase = it.editBase || {}; it.editBase[k] = fpOf(k); } }
    if (a === 'dropOld'){ if (!Object.keys(it.edits || {}).length){ delete it.edits; delete it.editBase; delete it.edited; delete it.html; delete it.changes; } else { const k = keyAt(it); if (it.edits[k] != null) it.html = it.edits[k]; else delete it.html; } (it.changes = it.changes || []).push('去掉了基于旧版原型的改动'); }
    sigs.delete(it.id); render(); sync(false); refreshInspector(); save(); toast(a === 'dropOld' ? '已去掉旧改动，原型和画布都回到新版这一屏' : '已保留这版，标成跟当前原型对过', {label:'撤销', fn:undo}); return; }
  if (a === 'ref'){ const t = aiRef(it); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('已复制，贴给 AI：' + t.slice(0, 40) + '…'), () => { prompt('复制下面这行给 AI', t); }); return; }
  if (a === 'dup'){ const o = JSON.parse(JSON.stringify(it)); o.id = uid(it.type === 'sketch' ? 'sk' : 'scr'); if (it.type === 'sketch'){ o.title = (it.title || '草图') + ' 副本'; delete o.ai; } o.x += sz(it.id).w + SG2; addItem(o); }
  if (a === 'ai'){ toggleAI(true); return; }
  if (a === 'promote'){ checkpoint(); const lines = (it.text || '').split('\n'); it.type = 'free'; it.title = lines[0].slice(0, 40) || '新的想法'; it.sub = lines.slice(1).join(' ').trim(); it.pri = 'TBD'; delete it.text; delete it.color;
    render(); sync(false); save(); refreshInspector(); toast('已变成自由节点；满意了在右侧「并入主线」'); }
});

/* ---------- 版型库 ---------- */
function renderLib(){
  const groups = {P0:[], P1:[], P2:[]};
  const priOfTpl = k => { const s = S.items.find(i => i.type === 'screen' && i.tpl === k), n = s && byId(s.for); return n && n.pri && groups[n.pri] ? n.pri : 'P0'; };
  for (const k of Object.keys(SCR)) if (!SCR[k].mat) groups[priOfTpl(k)].push(k);
  let h = `<div class="pn-tip">点一下加到画布：选中功能卡时，版型会挂在那张卡旁边。每个版型都有 2–3 个状态，点屏幕切换。</div>
    <div class="lib-sec">卡片模板</div><div class="lib-cards">
    <button class="lib-c" data-new="node"><b>功能卡</b><small>带优先级与第一性评估</small></button>
    <button class="lib-c" data-new="decision"><b>待拍板</b><small>问题 + 选项，可记结果</small></button>
    <button class="lib-c" data-new="principle"><b>原则 / 事实</b><small>定位、约束、里程碑</small></button>
    <button class="lib-c" data-new="note"><b>便签</b><small>随手记，可转自由节点</small></button>
    <button class="lib-c" data-new="free"><b>自由节点</b><small>不挂主线，随便摆、随便连</small></button></div>`;
  for (const p of ['P0','P1','P2']){ if (!groups[p].length) continue;
    h += `<div class="lib-sec">${priTag(p)} 屏幕版型</div><div class="lib-scr">` + groups[p].map(k => { const T = SCR[k];
      return `<button class="lib-s ${T.o}" data-tpl="${k}"><div class="th" style="--ts:${T.o === 'l' ? .3375 : .2}"><div class="os ${T.o}"><div class="scr">${T.r(0)}</div></div></div><b>${esc(T.name)}</b></button>`; }).join('') + '</div>'; }
  $('#libBody').innerHTML = h;
  requestAnimationFrame(() => $$('#libBody .lib-s').forEach(b => { const th = b.querySelector('.th'); const T = SCR[b.dataset.tpl]; th.style.setProperty('--ts', th.clientWidth/(T.o === 'l' ? 600 : 480)); }));
}
$('#libBody').addEventListener('click', e => {
  const s = e.target.closest('[data-tpl]'); if (s) return addScreen(s.dataset.tpl);
  const n = e.target.closest('[data-new]'); if (!n) return;
  const t = n.dataset.new, c = viewCenter();
  if (t === 'note') return addNoteAt(c.x - 105, c.y - 65);
  if (t === 'free') return newFree(c);
  const target = sel && sel.kind === 'item' ? byId(sel.id) : null;
  if (target && TREE.has(target.type) && childTypeFor(target) === t) return addChild(target.id);
  const parent = t === 'decision' ? 'dec' : null;
  const o = {id:uid(t), type:t, parent:byId(parent) ? parent : null, x:c.x - 150, y:c.y - 70, title:t === 'decision' ? '新的待拍板问题？' : t === 'principle' ? '新原则' : '新功能', sub:t === 'decision' ? '方案 A\n方案 B' : ''};
  if (t === 'node') Object.assign(o, {pri:'TBD', verdict:'待验证', evid:'未验证', sc:{v:3, f:3, k:3, c:3}});
  if (t === 'principle') o.kind = '原则';
  if (S.mode !== 'tree') setMode('tree');
  addItem(o, o.parent ? (x => placeChild(byId(x.parent), x)) : null); setTimeout(() => startEdit(o.id), 30);
});
function toggleLib(force){ const on = force ?? !$('#lib').classList.contains('open'); if (on && $('#ai').classList.contains('open')) toggleAI(false); if (on && typeof toggleMat === 'function' && $('#mat').classList.contains('open')) toggleMat(false); $('#lib').classList.toggle('open', on); document.body.classList.toggle('lib-open', on); $('#bLib').classList.toggle('on', on); if (on) renderLib(); }

/* ---------- 图例 ---------- */
function renderLegend(){
  const feats = S.items.filter(i => i.type === 'node');
  const cnt = p => feats.filter(f => (f.pri || 'TBD') === p).length;
  const pri = ['P0','P1','P2'].map(p => `<span class="lg">${priTag(p)}${cnt(p)}</span>`).join('');
  const q = ['go','hard','easy','drop'].map(k => { const n = {go:'先做', hard:'攻坚', easy:'顺手', drop:'先放'}[k]; return `<span class="lg"><span class="qd ${k}">${n}</span>${feats.filter(f => f.sc && quad(f.sc).k === k).length}</span>`; }).join('');
  $('#legend').innerHTML = `${pri}<span class="lg">${matHTML('实机验证').replace('实机验证', '证据：实机 → 未验证')}</span>${q}`;
}

/* ---------- 菜单与导入导出 ---------- */
function closeMenu(){ $('#menu').classList.remove('open'); }
$('#bMore').addEventListener('click', e => { const m = $('#menu'), r = e.currentTarget.getBoundingClientRect(); m.style.top = r.bottom + 8 + 'px'; m.style.right = innerWidth - r.right + 'px'; m.classList.toggle('open'); e.stopPropagation(); });
addEventListener('pointerdown', e => { if (!e.target.closest('#menu,#bMore')) closeMenu(); });
function stamp(){ const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`; }
function download(name, text, type){ const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
function toMarkdown(){
  const L = [`# ${(S.items.find(i => i.type === 'root') || {}).title || PNAME + ' · 产品框架'}`, ``, `> 导出于 ${new Date().toLocaleString('zh-CN')}。优先级：P0 必须有 / P1 应该有 / P2 可以有；评估：合理性 = 价值 60% + 频次 40%，可行性 = 把握 60% + 代价（反向）40%。`, ``];
  const root = S.items.find(i => i.type === 'root'); if (root){ L.push(root.sub || '', ''); }
  const line = (k, v) => v ? `- **${k}**：${String(v).replace(/\n/g, '；')}` : null;
  const walk = (n, d) => {
    if (n.type === 'region') L.push(`## ${n.title}${n.pri ? `（${n.pri}）` : ''}`, n.sub ? `> ${n.sub}` : '', '');
    else if (n.type === 'node'){ const q = n.sc ? quad(n.sc) : null;
      L.push(`${'#'.repeat(Math.min(6, d + 1))} ${n.title}`, `\`${PRI_LABEL[n.pri || 'TBD']}\` · ${n.verdict || '—'} · 证据：${n.evid || '—'}${q ? ` · 合理 ${reason(n.sc)} / 可行 ${feas(n.sc)}（${q.n}）` : ''}${n.flag ? ' · ⚑ 头号风险' : ''}${n.tag ? ` · ${n.tag}` : ''}`, '');
      [line('一句话', n.sub), line('为什么需要', n.why), line('凭什么能做', n.how), line(MVP_LABEL, n.mvp), line('风险与前提', n.risk)].filter(Boolean).forEach(x => L.push(x));
      const ss = screensOf(n.id); if (ss.length) L.push(`- **版型**：${ss.map(s => `${s.title || SCR[s.tpl]?.name}（${(SCR[s.tpl]?.states || []).map(x => x.n).join(' / ')}）`).join('；')}`);
      L.push(''); }
    else if (n.type === 'principle') L.push(`- **${n.title}**：${(n.sub || '').replace(/\n/g, '；')}${n.risk ? `（⚠ ${n.risk}）` : ''}`);
    else if (n.type === 'decision') L.push(`- **${n.title}** ${n.chosen ? `→ 已定：${n.chosen}` : '→ 未定'}`, ...(n.sub || '').split('\n').filter(Boolean).map(o => `  - ${o}`));
    kids(n.id).forEach(c => walk(c, d + 1));
    if (n.type === 'region') L.push('');
  };
  if (root) kids(root.id).forEach(r => walk(r, 1));
  const loose = S.items.filter(i => TREE.has(i.type) && i.type !== 'root' && !i.parent); if (loose.length){ L.push('## 未归类'); loose.forEach(n => walk(n, 2)); }
  if (S.links.length){ L.push('', '## 功能间关联'); S.links.forEach(l => L.push(`- ${byId(l.from)?.title} → ${byId(l.to)?.title}${l.label ? `：${l.label}` : ''}`)); }
  const notes = S.items.filter(i => i.type === 'note'); if (notes.length){ L.push('', '## 便签'); notes.forEach(n => L.push(`- ${(n.text || '').replace(/\n+/g, ' ')}`)); }
  return L.filter(x => x !== null).join('\n').replace(/\n{3,}/g, '\n\n');
}
$('#menu').addEventListener('click', e => {
  const a = e.target.closest('button')?.dataset.act; if (!a) return; closeMenu();
  if (a === 'exportJSON') download(`${PNAME.replace(/[\\/:*?"<>|\s]+/g, '_')}画布_${stamp()}.json`, JSON.stringify({app:'backclip3-canvas', v:1, items:S.items, links:S.links}, null, 1), 'application/json');
  if (a === 'exportMD') download(`${PNAME.replace(/[\\/:*?"<>|\s]+/g, '_')}产品框架_${stamp()}.md`, toMarkdown(), 'text/markdown');
  if (a === 'importJSON') $('#fileIn').click();
  if (a === 'theme'){ const dark = getComputedStyle(document.documentElement).colorScheme.includes('dark'); S.theme = dark ? 'light' : 'dark'; document.documentElement.dataset.theme = S.theme; save(); }
  if (a === 'help') $('#help').classList.add('open');
  if (a === 'exportPNG') pngDialog();
  if ((a === 'mergeSeed' || a === 'reset') && GENERIC) return toast('原型基线只属于「磁吸背夹 3.0」；这个产品要回到以前的样子，用项目 → 版本恢复');
  if (a === 'mergeSeed') mergeSeed();
  if (a === 'layout'){ S.layout = S.layout === 'org' ? 'mind' : 'org'; for (const n of S.items) if (n.type === 'note') n.placed = n.placed && S.layout === 'mind' ? n.placed : false; tidy(); toast(S.layout === 'org' ? '已切到「结构图」排版：分区自左向右分栏' : '已切到「左右脑图」排版'); }
  if (a === 'reset' && confirm('恢复到 11-11 基线（两个模式 + 链路）？本机的改动会被替换（可以先导出 JSON 备份，恢复后也能 ⌘Z 撤销）。')){ checkpoint(); const d = seedData(); S.items = d.items; S.links = d.links; sel = null; refreshInspector(); render(); layoutTree(); placeLooseNotes(); if (S.mode !== 'tree') setMode('tree'); sync(false); arrangeFree(true); focusStart(); save(); toast('已恢复 11-11 基线', {label:'撤销', fn:undo}); }
});
$('#fileIn').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const d = JSON.parse(await f.text()); if (!Array.isArray(d.items) || !d.items.length) throw new Error('不是画布文件');
    checkpoint(); S.items = d.items; S.links = Array.isArray(d.links) ? d.links : []; sel = null; refreshInspector(); render(); sync(false); fit(true); save(); toast(`已导入 ${d.items.length} 张卡片`, {label:'撤销', fn:undo}); }
  catch (err){ toast('导入失败：' + err.message); }
});

/* ---------- 工具栏 ---------- */
$('#views').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });
$('#flt').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; const p = b.dataset.p;
  if (e.altKey || e.metaKey){ S.filter = new Set([p]); } else if (S.filter.has(p)) S.filter.delete(p); else S.filter.add(p);
  $$('#flt .fc').forEach(x => x.classList.toggle('on', S.filter.has(x.dataset.p))); render(); save(); });
$('#bLib').addEventListener('click', () => toggleLib());
$('#bAdd').addEventListener('click', () => { const sid = sel && sel.kind === 'item' ? sel.id : null; if (sid && TREE.has(byId(sid)?.type)) addChild(sid); else { toggleLib(true); toast('选中一张卡片再点「节点」会加成它的子节点；也可以从版型库拿模板'); } });
$('#bNote').addEventListener('click', () => { const c = viewCenter(); addNoteAt(c.x - 105, c.y - 65); });
$('#bLink').addEventListener('click', () => linkFrom ? endLink() : startLink(sel && sel.kind === 'item' ? sel.id : null));
$('#bTidy').addEventListener('click', tidy);
$('#bUndo').addEventListener('click', undo);
$('#zIn').addEventListener('click', () => zoomAt(innerWidth/2, innerHeight/2, 1.25));
$('#zOut').addEventListener('click', () => zoomAt(innerWidth/2, innerHeight/2, 1/1.25));
$('#zFit').addEventListener('click', () => fit(true));
$$('[data-close]').forEach(b => b.addEventListener('click', () => { const w = b.dataset.close; if (w === 'insp') select(null); if (w === 'lib') toggleLib(false); if (w === 'ai') toggleAI(false); if (w === 'help') $('#help').classList.remove('open'); }));
$('#help').addEventListener('click', e => { if (e.target.id === 'help') $('#help').classList.remove('open'); });

/* ---------- 启动 ---------- */
(function init(){
  const d = load();
  if (d){ S.items = d.items; S.links = d.links || []; S.layout = d.layout === 'mind' ? 'mind' : 'org'; S.mode = ['tree','lane','matrix'].includes(d.mode) ? d.mode : 'tree'; if (d.theme) { S.theme = d.theme; document.documentElement.dataset.theme = d.theme; }
    if (Array.isArray(d.filter)) S.filter = new Set(d.filter); }
  else if (GENERIC && SERVER){ S.items = [{id:'root', type:'root', parent:null, title:PNAME + ' · 产品框架', sub:'', x:0, y:0}]; S.links = []; }   // 服务器上的这份马上就到
  else { const s = seedData(); S.items = s.items; S.links = s.links; }
  S.seedV = d ? (d.seed || 1) : GENERIC ? 0 : SEED_VERSION;
  if (GENERIC){   // 新产品：去掉只属于磁吸背夹的入口（两键原型、背夹屏版型库、素材、基线菜单）
    $('.brand b').innerHTML = esc(PNAME) + ' · 产品画布';
    for (const s of [MVP_PROTO ? '' : '[data-nav="proto"]', '#bLib', '#bMat', '#menu [data-act="mergeSeed"]', '#menu [data-act="reset"]', '#aiMode [data-v="ui"]']) { const e = s && $(s); if (e) e.style.display = 'none'; }
    if (MVP_PROTO){ const a = $('[data-nav="proto"]'); if (a){ a.title = '切到 MVP 双端原型（⌥1）'; const tl = a.querySelector('.tl'); if (tl) tl.textContent = 'MVP 原型'; } }   // 有自己的原型（11-26）
  }
  $$('#views button').forEach(b => b.classList.toggle('on', b.dataset.mode === S.mode));
  $$('#flt .fc').forEach(x => x.classList.toggle('on', S.filter.has(x.dataset.p)));
  render();
  const fresh = !d || !d.layout;          // 旧版存档没有排版字段：按结构图重排一次
  if (fresh){ layoutTree(); placeLooseNotes(); }
  sync(false);
  if (fresh) arrangeFree(true);
  if (d && d.layout && d.view && isFinite(d.view.k)){ S.view = d.view; applyView(); } else focusStart();
  renderLegend(); setSave(true);
  // 原型基线更新了：本机单人用时打开就自动并入；协作时等服务器的画布载入后再并（见 applyRemote），都可以撤销
  if (!SERVER && S.seedV < SEED_VERSION) setTimeout(() => mergeSeed(true), 900);
  if (fresh){ save(); setTimeout(() => toast('拖空白处平移 · ⌘/Ctrl+滚轮缩放 · 点屏幕切状态 · A = AI 生成 · ? 看全部快捷键'), 600); }
  specMigrate();
  postNodes();
  document.fonts && document.fonts.ready.then(() => { const before = JSON.stringify([...sizes]); render(); if (fresh && JSON.stringify([...sizes]) !== before){ layoutTree(); placeLooseNotes(); sync(false); arrangeFree(true); focusStart(); save(); } else sync(false); });
})();

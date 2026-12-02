/* ============ 访客扫码后看到的展示页 ============
   SV.render(root, cfg, env)：cfg = 一个展示码的内容（content.js 的 CODES0 那种），env = { IMG, KEYS, proto() }。
   平台里的手机预览和访客直接打开用的是同一份代码。 */
window.SV = (() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICON = {
  keys: '<rect x="6" y="3" width="12" height="18" rx="3"/><circle cx="9.5" cy="17" r="1.3"/><circle cx="14.5" cy="17" r="1.3"/><path d="M18 9v3"/>',
  rec: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  car: '<path d="M5 16V12l2-5h10l2 5v4"/><path d="M4 16h16v2.5H4z"/><circle cx="8" cy="13.5" r=".8"/><circle cx="16" cy="13.5" r=".8"/>',
  plane: '<path d="M3 13l18-7-5 14-4-6z"/><path d="M12 14l9-8"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.6-1.6 1.8-2.3 3-2.3s2.4.7 3 2.3M14.5 10h3.5M14.5 13h3"/>',
  ai: '<path d="M12 3l1.8 4.6L18.5 9l-4.7 1.6L12 15l-1.8-4.4L5.5 9l4.7-1.4z"/><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2.5"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/><circle cx="12" cy="15" r="1.2"/>',
};
const ico = (k, cls = '') => `<span class="ic ${cls}"><svg viewBox="0 0 24 24">${ICON[k] || ''}</svg></span>`;
const BLURB = { keys: '左 ✓、右 ×、按住说话', rec: '按住左键就录', ding: '会前提醒，一键入会', ride: '确认了才叫车', price: '三家一起查', badge: '碰一碰交换', ai: '说一句就办', pair: '陌生手机连不上' };
const KEYDO = { L: ['L', '按左键 ✓'], LH: ['L', '按住左键'], R: ['R', '按右键 ×'], AH: ['A', '按住 AI 键'], T: ['T', '点屏幕'] };
const HINT = {
  home: '点屏幕底部的按钮，或按机身下面两颗键：<b>左 ✓、右 ×</b>。从屏幕顶边往下拉是控制中心。',
  ding: '等提醒弹出来，按<b>左键 ✓</b> 加入会议；<b>右键 ×</b> 是先放着。',
  ride: '按<b>左键 ✓</b> 叫车，估价卡上再按一次确认；<b>右键 ×</b> 先不叫。',
  price: '按<b>左键 ✓</b> 看 3 个方案，点一行可以选别的。',
  badge: '名片亮出来后，看对方碰一碰、回递名片；<b>右键 ×</b> 收起。',
  rec: '<b>按住左键 1–3 秒</b>松开开始录音；单按标记重点；再按住 1–3 秒结束。',
  ai: '按住下面的<b>「按住说话」</b>，松开发送。',
};

let env = null, timers = [];
const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

function render(root, cfg, e) {
  env = e; timers.forEach(clearTimeout); timers = []; obs.forEach(o => o.disconnect()); obs = [];
  if (cfg.status === 'off' || cfg.status === 'gone') {
    root.innerHTML = `<div class="sv"><div class="stop"><div><div class="mk"></div><h2>${cfg.status === 'off' ? '这个展示码已停用' : '没有这个展示码'}</h2><p>${cfg.status === 'off' ? '可以问一下展台的工作人员。' : '看看链接是不是不完整，或者问一下展台的工作人员。'}</p></div></div></div>`;
    return;
  }
  const L = env.LIB, chs = cfg.blocks.filter(k => L[k]);
  root.innerHTML = `<div class="sv">
  <header class="hero"><div class="brand">PISEN 品胜</div><h1>${esc(cfg.title)}</h1>
    ${cfg.line ? `<p class="line">${esc(cfg.line)}</p>` : ''}${cfg.sub ? `<p class="sub">${esc(cfg.sub)}</p>` : ''}
    <img class="dev" alt="PISEN Next 背夹" src="${env.IMG.dev_home}">
    <button class="go" data-go="grid">${chs.length} 个功能，往下看 <i>↓</i></button></header>
  <nav class="snav">${chs.map(k => `<button data-go="${k}">${esc(L[k].s)}</button>`).join('')}${cfg.live ? '<button data-go="live">上手试试</button>' : ''}</nav>
  <section class="grid" id="sv-grid"><h2>它能做什么</h2><p class="lead">点一个直接看</p>
    <div class="tiles">${chs.map(k => `<button class="tile" data-go="${k}">${ico(L[k].icon, k === 'ai' ? 'ai' : '')}<span><b>${esc(L[k].s)}</b><small>${esc(BLURB[k] || '')}</small></span></button>`).join('')}</div></section>
  ${chs.map((k, i) => chapter(k, i + 1, cfg)).join('')}
  ${cfg.trust ? `<section class="trust"><h2>${esc(env.TRUST.t)}</h2><dl>${env.TRUST.pts.map(p => `<dt>${esc(p[0])}</dt><dd>${esc(p[1])}</dd>`).join('')}</dl></section>` : ''}
  ${cfg.live ? liveHTML() : ''}
  <footer class="foot"><b>PISEN 品胜</b>${esc(cfg.foot || '')}${cfg.ver ? `<br>内容第 ${cfg.ver} 版 · 更新于 ${esc(cfg.at)}` : '<br>还没发布（预览）'}</footer></div>`;
  const sv = root.querySelector('.sv');
  sv.addEventListener('click', ev => {
    const g = ev.target.closest('[data-go]'); if (g) { go(sv, g.dataset.go); return; }
    const t = ev.target.closest('[data-try]'); if (t) { go(sv, 'live'); liveOpen(sv, t.dataset.try); }
  });
  sv.querySelectorAll('.fv').forEach(el => viewer(el, L[el.dataset.c]));
  const kd = sv.querySelector('.kd'); if (kd) keysDiagram(kd);
  navSpy(sv);
  if (cfg.live) liveWire(sv);
}

function go(sv, id) {
  const el = sv.querySelector(id === 'grid' ? '#sv-grid' : id === 'live' ? '.live' : `#sv-${id}`); if (!el) return;
  const nav = sv.querySelector('.snav'), y = el.getBoundingClientRect().top + window.scrollY - (id === 'grid' ? 0 : (nav ? nav.offsetHeight : 0)) + 1;
  window.scrollTo({ top: y, behavior: 'smooth' });
}

function chapter(k, n, cfg) {
  const c = env.LIB[k], no = String(n).padStart(2, '0');
  const body = k === 'keys' ? keysHTML(c) : viewerHTML(k, c);
  return `<section class="ch" id="sv-${k}"><div class="no">${no}</div><h2>${esc(c.t)}</h2><p class="one">${esc(c.one)}</p>${body}
    ${c.pts ? `<ul class="pts">${c.pts.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
    ${cfg.live && c.sc && env.LIVE.scenes.some(s => s[0] === c.sc) ? `<button class="try" data-try="${c.sc}">在原型里自己按一遍 <i>›</i></button>` : ''}</section>`;
}

/* ---------- 画面演示 ---------- */
function viewerHTML(k, c) {
  const fr = c.frames || [];
  return `<div class="fv" data-c="${k}"><div class="fv-stage"><div class="fv-scr">
      ${fr.map((f, i) => f.ph ? `<div class="fv-ph" data-i="${i}"><div><img alt="" src="${env.IMG[f.img]}"></div></div>` : `<img alt="${esc(f.cap)}" data-i="${i}" src="${env.IMG[f.img]}">`).join('')}
    </div><span class="fv-aik"></span></div>
    <div class="fv-keys"><button class="vk" data-k="L" aria-label="左键"><span>✓</span><svg class="ring" viewBox="0 0 56 56"><circle cx="28" cy="28" r="26"/></svg></button>
      <div class="fv-do"></div>
      <button class="vk" data-k="R" aria-label="右键"><span>×</span></button></div>
    <button class="fv-ai">按住说话</button>
    <div class="fv-cap"><span class="n"></span><span class="t"></span><button class="fv-re" hidden>再看一遍</button></div>
    <div class="fv-dots">${fr.map(() => '<i></i>').join('')}</div></div>`;
}

function viewer(el, c) {
  const fr = c.frames, N = fr.length, imgs = [...el.querySelectorAll('[data-i]')], dots = [...el.querySelectorAll('.fv-dots i')];
  const keyEl = { L: el.querySelector('[data-k="L"]'), R: el.querySelector('[data-k="R"]') }, ai = el.querySelector('.fv-ai'), aik = el.querySelector('.fv-aik');
  const scr = el.querySelector('.fv-scr'), doEl = el.querySelector('.fv-do'), capN = el.querySelector('.fv-cap .n'), capT = el.querySelector('.fv-cap .t'), re = el.querySelector('.fv-re');
  let i = 0, manual = false, auto = null, seen = false, pressT = null;
  const want = () => fr[i].key ? KEYDO[fr[i].key] : null;
  function show(n) {
    i = Math.max(0, Math.min(N - 1, n)); const f = fr[i], w = want();
    imgs.forEach(x => x.classList.toggle('on', +x.dataset.i === i)); dots.forEach((d, j) => d.classList.toggle('on', j === i));
    scr.classList.toggle('phon', !!f.ph); aik.style.display = f.ph ? 'none' : '';
    Object.entries(keyEl).forEach(([k, b]) => b.classList.toggle('hot', !!w && w[0] === k));
    ai.classList.toggle('show', !!w && w[0] === 'A'); aik.style.boxShadow = w && w[0] === 'A' ? '0 0 0 2px #fff,0 0 12px rgba(255,255,255,.7)' : '';
    doEl.innerHTML = f.act ? `<b>${esc(f.act)}</b>${w ? `<em>${esc(w[1])}</em>` : ''}` : (i === N - 1 ? '<b>就这么简单</b>' : '<b>稍等一下…</b>');
    capN.textContent = `${i + 1}/${N}`; capT.textContent = f.cap; re.hidden = i !== N - 1;
    if (manual && !w && i < N - 1) later(() => { if (!w && fr[i] === f) show(i + 1); }, f.act ? 2200 : 1700);
  }
  function step() { if (i < N - 1) show(i + 1); }
  function takeOver() { if (!manual) { manual = true; clearInterval(auto); auto = null; } }
  function press(k, hold) {
    takeOver(); const w = want(); const b = keyEl[k];
    if (b) { b.classList.add('down'); later(() => b.classList.remove('down'), 160); }
    if (!w) return;
    if (w[0] !== k) { flash(`这一步：${w[1]}`); return; }
    const needHold = fr[i].key === 'LH' || fr[i].key === 'AH';
    if (needHold && !hold) { flash('要按住一会儿'); return; }
    step();
  }
  let fl = null;
  function flash(t) { doEl.innerHTML = `<b>${esc(t)}</b>`; clearTimeout(fl); fl = setTimeout(() => show(i), 1100); }
  // 按键：单按 / 按住（按住要 0.6 秒，有一圈进度）
  function wireHold(b, k) {
    b.addEventListener('pointerdown', e => { e.preventDefault(); takeOver(); const w = want(); b.classList.add('down');
      if (w && w[0] === k && (fr[i].key === 'LH' || fr[i].key === 'AH')) { b.classList.add('filling'); pressT = setTimeout(() => { pressT = 'done'; b.classList.remove('filling', 'down'); press(k, true); }, 620); } else pressT = null; });
    const up = () => { b.classList.remove('down', 'filling'); if (pressT === 'done') { pressT = null; return; } if (pressT) { clearTimeout(pressT); pressT = null; flash('要按住一会儿'); return; } press(k, false); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', () => { b.classList.remove('down', 'filling'); clearTimeout(pressT); pressT = null; });
  }
  wireHold(keyEl.L, 'L'); wireHold(keyEl.R, 'R'); wireHold(ai, 'A');
  // 屏幕：点 = 「点屏幕」那一步；左右划 = 上一张 / 下一张
  let sx = null;
  scr.addEventListener('pointerdown', e => { sx = e.clientX; });
  scr.addEventListener('pointerup', e => {
    if (sx === null) return; const dx = e.clientX - sx; sx = null; takeOver();
    if (Math.abs(dx) > 36) { show(i + (dx < 0 ? 1 : -1)); return; }
    const w = want(); if (w && w[0] === 'T') step(); else if (!w) step(); else flash(`这一步：${w[1]}`);
  });
  dots.forEach((d, j) => d.addEventListener('click', () => { takeOver(); show(j); }));
  re.addEventListener('click', () => { takeOver(); show(0); });
  // 自动播：滑到这一节时自己按一遍，碰一下就交给你
  function autoTick() {
    if (manual) return; const w = want();
    if (i === N - 1) { show(0); return; }
    if (w && keyEl[w[0]]) { const b = keyEl[w[0]]; b.classList.add('down'); later(() => b.classList.remove('down'), 260); }
    if (w && w[0] === 'A') { ai.classList.add('down'); later(() => ai.classList.remove('down'), 600); }
    later(() => { if (!manual) step(); }, 280);
  }
  const io = new IntersectionObserver(es => es.forEach(x => {
    if (manual) return;
    if (x.isIntersecting && x.intersectionRatio > .55) { if (!auto) { if (!seen) { seen = true; } auto = setInterval(autoTick, 2600); } }
    else if (auto) { clearInterval(auto); auto = null; }
  }), { threshold: [0, .55, 1] });
  io.observe(el); obs.push(io);
  show(0);
}
let obs = [];

/* ---------- 认识三个键 ---------- */
function keysHTML(c) {
  const K = env.KEYS.home, [W, H] = K.size;
  return `<div class="kd"><div class="kd-dev"><img alt="" src="${env.IMG.dev_home}"><div class="kd-hl"></div>
    ${c.keys.map((k, i) => { const r = K[k[0]] || K.kL, x = (r[0] + r[2] / 2) / W * 100, y = (r[1] + r[3] / 2) / H * 100;
      const dx = k[0] === 'kA' ? 7 : k[0] === 'kVU' ? -7 : 0, dy = k[0] === 'kVU' ? 4.5 : k[0] === 'ledY' ? -3.2 : 0;
      return `<button class="kd-m" data-n="${i}" style="left:${x + dx}%;top:${y + dy}%">${i + 1}</button>`; }).join('')}</div>
    <ol class="kd-list">${c.keys.map((k, i) => `<li data-n="${i}"><i>${i + 1}</i><span><b>${esc(k[1])}</b>${esc(k[2])}</span></li>`).join('')}</ol></div>`;
}
function keysDiagram(kd) {
  const c = env.LIB.keys, K = env.KEYS.home, [W, H] = K.size, hl = kd.querySelector('.kd-hl'), ms = [...kd.querySelectorAll('.kd-m')], li = [...kd.querySelectorAll('.kd-list li')];
  let n = -1, manual = false, auto = null;
  function pick(j) {
    n = j; ms.forEach(m => m.classList.toggle('on', +m.dataset.n === j)); li.forEach(m => m.classList.toggle('on', +m.dataset.n === j));
    const id = c.keys[j][0], r = id === 'ledY' ? unionR(K.ledW, K.ledY) : id === 'kVU' ? unionR(K.kVU, K.kVD) : K[id], P = id === 'kL' || id === 'kR' ? 4 : 9;
    Object.assign(hl.style, { left: (r[0] - P) / W * 100 + '%', top: (r[1] - P) / H * 100 + '%', width: (r[2] + 2 * P) / W * 100 + '%', height: (r[3] + 2 * P) / H * 100 + '%', borderRadius: id === 'kL' || id === 'kR' ? '50%' : '8px', opacity: 1 });
  }
  const unionR = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0] + a[2], b[0] + b[2]) - Math.min(a[0], b[0]), Math.max(a[1] + a[3], b[1] + b[3]) - Math.min(a[1], b[1])];
  kd.addEventListener('click', e => { const t = e.target.closest('[data-n]'); if (!t) return; manual = true; clearInterval(auto); pick(+t.dataset.n); });
  const io = new IntersectionObserver(es => es.forEach(x => { if (manual) return;
    if (x.isIntersecting && x.intersectionRatio > .5) { if (!auto) { pick((n + 1) % c.keys.length); auto = setInterval(() => pick((n + 1) % c.keys.length), 2400); } }
    else if (auto) { clearInterval(auto); auto = null; } }), { threshold: [0, .5] });
  io.observe(kd); obs.push(io); pick(0);
}

/* ---------- 目录条跟着滚动亮 ---------- */
function navSpy(sv) {
  const nav = sv.querySelector('.snav'); if (!nav) return;
  const bs = [...nav.querySelectorAll('button')];
  const io = new IntersectionObserver(es => es.forEach(x => { if (!x.isIntersecting) return;
    const id = x.target.id === 'sv-live' ? 'live' : x.target.id.replace('sv-', '');
    bs.forEach(b => { const on = b.dataset.go === id; b.classList.toggle('on', on); if (on && b.scrollIntoView) nav.scrollTo({ left: b.offsetLeft - 40, behavior: 'smooth' }); }); }), { rootMargin: '-45% 0px -50% 0px' });
  sv.querySelectorAll('.ch,.live').forEach(s => io.observe(s)); obs.push(io);
}

/* ---------- 上手试试：原型本身，只留机身 ---------- */
function liveHTML() {
  return `<section class="live" id="sv-live"><div class="no" style="font:600 12px ui-monospace,Menlo,monospace;color:var(--ink3);letter-spacing:.08em">试一试</div>
    <h2 style="margin-top:6px">${esc(env.LIVE.t)}</h2><p class="one">${esc(env.LIVE.one)}</p>
    <div class="live-box"><div class="live-sc">${env.LIVE.scenes.map(s => `<button data-sc="${s[0]}">${esc(s[1])}</button>`).join('')}<button data-sc="ai">AI 助理</button></div>
      <div class="live-dev"><div class="live-load"><img alt="" src="${env.IMG.dev_home}"><button>打开互动原型</button><small>约 ${Math.round((env.protoKB || 600) / 102.4) / 10} MB，第一次打开要几秒</small></div></div>
      <div class="live-hint">选上面一个场景，或者直接点屏幕、按键。</div>
      <button class="live-ai">按住说话（AI 键）</button></div></section>`;
}
const LIVE_CSS = `body>:not(#pt):not(script):not(style),#left,#right,#stage>.klab,#hint,#posture,#stage>.tools,#chan,#chanT,#phCap,#phCol{display:none!important}
:root{--s:1!important;--ps:1!important}#pt{display:block!important;padding:20px!important;margin:0!important}#stage{gap:0!important}
html,body{overflow:hidden!important;background:transparent!important}#pt,#stage,#devRow,#devWrap{background:transparent!important}
*{-webkit-touch-callout:none!important;-webkit-user-select:none!important;user-select:none!important;-webkit-tap-highlight-color:transparent!important}`;
let live = null;
function liveWire(sv) {
  const box = sv.querySelector('.live-dev'), hint = sv.querySelector('.live-hint'), aiB = sv.querySelector('.live-ai');
  live = { sv, box, hint, ready: false, want: null, f: null };
  sv.querySelector('.live-load button').addEventListener('click', () => liveOpen(sv, 'home'));
  sv.querySelector('.live-sc').addEventListener('click', e => { const b = e.target.closest('[data-sc]'); if (b) liveOpen(sv, b.dataset.sc); });
  const ev = s => { try { live.f && live.f.contentWindow.__ev(s); } catch (e) {} };
  aiB.addEventListener('pointerdown', e => { e.preventDefault(); if (!live.ready) { liveOpen(sv, 'home'); return; } aiB.classList.add('down'); try { aiB.setPointerCapture(e.pointerId); } catch (_) {} ev("kDown('A')"); });
  const up = () => { if (!aiB.classList.contains('down')) return; aiB.classList.remove('down'); ev("kUp('A')"); };
  aiB.addEventListener('pointerup', up); aiB.addEventListener('pointercancel', up);
  aiB.addEventListener('contextmenu', e => e.preventDefault());
}
function liveOpen(sv, sc) {
  if (!live || live.sv !== sv) return;
  sv.querySelectorAll('.live-sc button').forEach(b => b.classList.toggle('on', b.dataset.sc === sc));
  live.hint.innerHTML = HINT[sc] || HINT.home;
  if (live.ready) { runScene(sc); return; }
  live.want = sc; if (live.f) return;
  // 上线后按地址加载（env.protoUrl，同源，只在点了以后才下载）；本地单文件原型里是一整段字符串（env.proto()）
  const html = env.protoUrl ? '' : env.proto && env.proto(); if (!env.protoUrl && !html) { live.hint.textContent = '这一版没有带互动原型。'; return; }
  const ld = live.box.querySelector('.live-load'); ld.querySelector('button').textContent = '正在打开…';
  const f = document.createElement('iframe'); f.title = 'PISEN Next 互动原型'; f.style.width = '640px'; f.style.height = '900px'; f.style.visibility = 'hidden';
  if (env.protoUrl) f.src = env.protoUrl;
  else { const i = html.indexOf('</head>'), css = `<style>${LIVE_CSS}</style>`; f.srcdoc = i < 0 ? css + html : html.slice(0, i) + css + html.slice(i); }
  live.f = f; live.box.appendChild(f);
  f.addEventListener('load', () => {
    if (env.protoUrl) { try { const st = f.contentDocument.createElement('style'); st.textContent = LIVE_CSS; f.contentDocument.head.appendChild(st); } catch (e) {} }
    const fit = () => {
      const d = f.contentDocument && f.contentDocument.querySelector('#dev'); if (!d) return;
      const r = d.getBoundingClientRect(), P = 14, bx = r.left - P, by = r.top - P, bw = r.width + 2 * P, bh = r.height + 2 * P, S = live.box.clientWidth / bw;
      f.style.transform = `translate(${-bx * S}px,${-by * S}px) scale(${S})`; live.box.style.height = bh * S + 'px';
    };
    setTimeout(() => { ld.remove(); fit(); f.style.visibility = ''; live.ready = true; runScene(live.want || 'home'); }, 350);
    window.addEventListener('resize', fit);
  });
}
function runScene(sc) {
  const w = live.f.contentWindow; if (!w || !w.__ev) return;
  try {
    if (sc === 'ai') { w.__ev("SC.home()"); return; }
    w.__ev(`SC[${JSON.stringify(sc)}] && SC[${JSON.stringify(sc)}]()`);
  } catch (e) {}
}

return { render };
})();

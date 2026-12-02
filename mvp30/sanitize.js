/* ============ AI 写的屏幕 HTML：白名单清洗 · 按屏幕规范纠正 · 规范检查（画布和原型共用） ============ */
const OK_TAGS = new Set(['div','span','b','i','small','em','strong','br','p','ul','li','svg','path','circle','rect','line','polyline','g']);
const OK_ATTR = new Set(['class','style','viewbox','d','cx','cy','r','x','y','x1','y1','x2','y2','width','height','rx','fill','stroke','stroke-width','points','stroke-linecap','stroke-linejoin']);
const OK_DATA = /^data-[a-z0-9-]+$/;   // data-a / data-v 只是数据：原型按 ACT 白名单找处理函数，找不到就什么都不做
const BAD_VAL = /javascript:|url\s*\(|expression\s*\(|@import/i;
/* 直接在 body 层解析片段：多出来的 </div> 会被忽略；包一层 <div> 再解析的话，它会提前把那层关掉、后面的内容（比如浮层）整段丢掉 */
const fragDoc = h => new DOMParser().parseFromString(`<!doctype html><html><body>${String(h || '')}</body></html>`, 'text/html');
function cleanHTML(h){
  const doc = fragDoc(h), root = doc.body;
  const walk = el => { for (const c of [...el.children]){
    if (!OK_TAGS.has(c.tagName.toLowerCase())){ c.remove(); continue; }
    for (const a of [...c.attributes]){ const n = a.name.toLowerCase(); if (!(OK_ATTR.has(n) || OK_DATA.test(n)) || BAD_VAL.test(a.value)) c.removeAttribute(a.name); }
    walk(c); } };
  walk(root);
  return root.innerHTML;
}
/* 规范纠正：字号只来自类、颜色只用变量、列表行 / 功能格的文字包进中间那层 <div>。返回 {html, fixed: 改了几处} */
const TYPO = /^(font|font-size|font-weight|font-family|font-style|line-height|letter-spacing)$/;
const COLOR_PROP = /^(color|background|background-color|border|border-color|border-top|border-bottom|border-left|border-right|box-shadow|outline)$/;
const HARD_COLOR = /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i;
function fitSpec(h){
  const doc = fragDoc(h), root = doc.body;
  let fixed = 0;
  for (const el of root.querySelectorAll('[style]')){
    const kept = [];
    for (const decl of el.getAttribute('style').split(';')){
      const i = decl.indexOf(':'); if (i < 0) continue;
      const p = decl.slice(0, i).trim().toLowerCase(), v = decl.slice(i + 1).trim();
      if (!p || !v) continue;
      if (TYPO.test(p) || (COLOR_PROP.test(p) && HARD_COLOR.test(v))){ fixed++; continue; }
      kept.push(`${p}:${v}`);
    }
    if (kept.length) el.setAttribute('style', kept.join(';')); else el.removeAttribute('style');
  }
  for (const row of root.querySelectorAll('.li, .tile')){
    const loose = [...row.children].filter(c => c.tagName === 'B' || c.tagName === 'SMALL');
    if (loose.length){ const w = doc.createElement('div'); loose[0].before(w); loose.forEach(c => w.appendChild(c)); fixed++; }
    row.classList.add('tap');
  }
  return {html: root.innerHTML, fixed};
}
/* 规范检查：在已经渲染出来的 .os（480 × 600 逻辑像素，可以被缩放显示）上量。返回中文问题列表，空数组 = 通过 */
const SPEC_FONTS = [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24, 30, 38, 40, 48, 64, 84];   // 现有屏幕里用到的字号
function specCheck(os){
  if (!os) return [];
  const R = os.getBoundingClientRect(); if (!R.width) return [];
  const k = 480 / R.width, view = os.ownerDocument.defaultView;
  const box = el => { const r = el.getBoundingClientRect(); return {x:(r.left - R.left) * k, y:(r.top - R.top) * k, w:r.width * k, h:r.height * k}; };
  const label = el => (el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 10) || el.className.split(' ')[0];
  const out = [];
  const taps = [...os.querySelectorAll('.btn, .chip:not(.sm), .li, .tile, [data-a]')].filter(el => !el.closest('.sk, .handt') && !el.parentElement.closest('.btn, .chip, .li, .tile, [data-a]'));
  const small = taps.filter(el => { const b = box(el); return b.h < 63.5; });
  if (small.length) out.push(`可点区不到 64px：${small.slice(0, 3).map(label).join('、')}`);
  const low = taps.filter(el => { const b = box(el); return b.y + b.h > 600 - 90 + .5 && !el.closest('.list'); });
  if (low.length) out.push(`按钮进了底部 90px 手势区：${low.slice(0, 3).map(label).join('、')}`);
  if (taps.length > 6) out.push(`一屏 ${taps.length} 个可点元素，规范是 4–6 个`);
  const over = [...os.querySelectorAll('.scr *')].filter(el => { if (el.parentElement.closest('.list')) return false; const b = box(el); return b.w > 1 && (b.x < -1 || b.y < -1 || b.x + b.w > 481 || b.y + b.h > 601); });
  if (over.length) out.push(`有 ${over.length} 块超出了屏幕`);
  const odd = new Set();
  for (const el of os.querySelectorAll('.scr *')){
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const f = Math.round(parseFloat(view.getComputedStyle(el).fontSize));
    if (!SPEC_FONTS.includes(f)) odd.add(f);
  }
  if (odd.size) out.push(`用了规范外的字号：${[...odd].sort((a, b) => a - b).join(' / ')}px`);
  if (!os.querySelector('.sk')) out.push('没放软键提示（.sk / .sk.r 对着两个实体键）');
  return out;
}

/* ============ 小光：矢量形象（自研，不借用任何现成 IP 的造型） ============
   设定：一盏会开口的小灯。头顶一根灯绳，绳头一颗发光的珠子——下拉面板里它就挂在这根绳上，拉它 = 换模式。
   规范：所有形象共用同一个轮廓、眼位（y=112）和嘴位（y=132），换形象只换配色和「头上的部件」，
   所以眨眼、看向一边、开心、睡觉、说话这些表情，以及墨镜 / 耳机 / 帽子 / 围巾 / 伞五件配饰，对每个形象都成立。 */
const SKIN = {
  glow:  { n: '小光', s: '暖白', a: '#FFFFFF', b: '#F7F2E9', c: '#E0D6C6', d: '#8F8473', g: '255,240,222', ga: .16, eye: '#1F1A15', ck: '#F0988A', bead: '#FF5B3A', cord: '#7A7164' },
  ember: { n: '炭火', s: '暖橙', a: '#FFEDE2', b: '#FFA47F', c: '#F2603F', d: '#9E2B14', g: '255,110,70',  ga: .22, eye: '#2A0A04', ck: '#FF7A93', bead: '#FFD98A', cord: '#9E2B14' },
  mint:  { n: '薄荷', s: '青绿', a: '#F4FFFA', b: '#B5F2D8', c: '#58CFA0', d: '#17755A', g: '90,220,170',  ga: .18, eye: '#06281B', ck: '#FF9FB0', bead: '#FFE08A', cord: '#17755A' },
  sky:   { n: '晴空', s: '浅蓝', a: '#F6FAFF', b: '#C4DEFF', c: '#7DB4F2', d: '#2F62AE', g: '130,185,255', ga: .18, eye: '#0A1C3A', ck: '#FF9FB0', bead: '#FFE08A', cord: '#2F62AE' },
  cat:   { n: '小橘', s: 'AI 画的 · 猫', a: '#FFF8E6', b: '#FFDCA0', c: '#EFA94A', d: '#8E5A16', g: '255,190,100', ga: .2, eye: '#3A1E04', ck: '#FF8A8A', bead: '#FF5B3A', cord: '#8E5A16', top: 'cat' },
  bun:   { n: '团团', s: 'AI 画的 · 兔', a: '#FFFFFF', b: '#FFEAF0', c: '#F6BDCD', d: '#A9647C', g: '255,190,210', ga: .18, eye: '#3A0F1F', ck: '#FF7E9C', bead: '#FF5B3A', cord: '#A9647C', top: 'bun' },
};
const BODY = 'M100 38c45 0 78 33 78 80 0 44-31 66-78 66s-78-22-78-66c0-47 33-80 78-80z';
const TOPS = {
  cat: k => `<path d="M34 86 44 30q3-8 10-3l34 26z" fill="${k.c}"/><path d="M166 86 156 30q-3-8-10-3l-34 26z" fill="${k.c}"/><path d="M47 70l4-27 20 16z" fill="${k.ck}" opacity=".7"/><path d="M153 70l-4-27-20 16z" fill="${k.ck}" opacity=".7"/>`,
  bun: k => `<ellipse cx="70" cy="30" rx="15" ry="36" transform="rotate(-9 70 30)" fill="${k.c}"/><ellipse cx="130" cy="30" rx="15" ry="36" transform="rotate(9 130 30)" fill="${k.c}"/><ellipse cx="70" cy="32" rx="7" ry="24" transform="rotate(-9 70 32)" fill="${k.ck}" opacity=".6"/><ellipse cx="130" cy="32" rx="7" ry="24" transform="rotate(9 130 32)" fill="${k.ck}" opacity=".6"/>`,
};
const ACC = {
  shades: '<g class="ac"><rect x="56" y="98" width="38" height="28" rx="12" fill="#0E0E0E"/><rect x="106" y="98" width="38" height="28" rx="12" fill="#0E0E0E"/><path d="M94 108h12" stroke="#0E0E0E" stroke-width="5"/><path d="M63 105q8-4 15-1M113 105q8-4 15-1" stroke="#fff" stroke-opacity=".38" stroke-width="3" fill="none" stroke-linecap="round"/></g>',
  phones: '<g class="ac"><path d="M27 120C27 62 57 32 100 32s73 30 73 88" stroke="#3B3934" stroke-width="9" fill="none" stroke-linecap="round"/><rect x="11" y="102" width="27" height="48" rx="13" fill="#2A2926"/><rect x="162" y="102" width="27" height="48" rx="13" fill="#2A2926"/><path d="M18 112v26M182 112v26" stroke="#5B5851" stroke-width="3" stroke-linecap="round"/></g>',
  hat: '<g class="ac"><path d="M38 86C40 48 68 30 100 30s60 18 62 56z" fill="#6FA6EA"/><path d="M70 36c-8 14-10 30-10 48M100 30v54M130 36c8 14 10 30 10 48" stroke="#8EC5FF" stroke-width="7" stroke-linecap="round" fill="none"/><rect x="33" y="76" width="134" height="22" rx="11" fill="#9FCBFF"/><circle cx="100" cy="24" r="14" fill="#F4F1EA"/></g>',
  scarf: '<g class="ac"><path d="M127 166l11 36-21 5-8-37z" fill="#2FAE7C"/><path d="M29 144q71 30 142 0l2 18q-73 32-146 0z" fill="#4FE3A1"/><path d="M52 153l-2 16M78 161l-1 17M104 164v17M130 161l1 17M152 154l2 16" stroke="#E9FBF3" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"/></g>',
  umb: '<g class="ac"><path d="M178 52v78q0 10-9 10" stroke="#C9C4B8" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M132 54a46 46 0 0 1 92 0z" fill="#FFB547"/><path d="M155 54a23 46 0 0 1 46 0z" fill="#FF5B3A"/><circle cx="178" cy="8" r="4" fill="#C9C4B8"/></g>',
};
let MASCOT_N = 0;
/* blob(表情, 缩放, 附加节点, 配饰[])：全机只有这一个入口画小光 */
/* 11-27 用户：MVP 原型里公仔都去掉——blob() 不再画小光，原来的画法留在 blob0 里 */
const blob = () => '';
const blob0 = (cls = '', b = 1, dot = '', acc = [], skin) => {
  const k = SKIN[skin || S.pet] || SKIN.glow, u = 'm' + (++MASCOT_N), hat = acc.includes('hat');
  const eye = (x) => `<ellipse cx="${x}" cy="112" rx="8.5" ry="13" fill="${k.eye}"/><circle cx="${x + 3}" cy="106" r="3.2" fill="#fff" fill-opacity=".92"/>`;
  const grain = b >= .5 ? `<filter id="${u}n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 -.16"/><feComposite in2="SourceGraphic" operator="in"/></filter>` : '';
  return `<div class="blob ${cls}${hat ? ' no-ant' : ''}" style="--b:${b};--mg:${k.g};--ma:${k.ga}"><svg viewBox="0 0 200 200" aria-hidden="true"><defs>${grain}
    <radialGradient id="${u}a" cx="34%" cy="24%" r="84%"><stop offset="0" stop-color="${k.a}"/><stop offset=".3" stop-color="${k.b}"/><stop offset=".7" stop-color="${k.c}"/><stop offset="1" stop-color="${k.d}"/></radialGradient>
    <radialGradient id="${u}h"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs>
    <g class="m-ant"><path d="M100 42C100 26 108 17 119 14" stroke="${k.cord}" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle class="m-bead" cx="122" cy="13" r="8.5" fill="${k.bead}"/><circle cx="119.5" cy="10.5" r="2.8" fill="#fff" fill-opacity=".85"/></g>
    ${k.top ? TOPS[k.top](k) : ''}
    <ellipse cx="73" cy="183" rx="19" ry="9" fill="${k.d}"/><ellipse cx="127" cy="183" rx="19" ry="9" fill="${k.d}"/>
    <g class="m-body"><path d="${BODY}" fill="url(#${u}a)"/><path d="${BODY}" fill="url(#${u}s)"/><ellipse cx="68" cy="76" rx="36" ry="23" transform="rotate(-28 68 76)" fill="url(#${u}h)"/>${grain ? `<path d="${BODY}" fill="#000" filter="url(#${u}n)" opacity=".14"/>` : ''}
      <ellipse cx="55" cy="133" rx="14" ry="8.5" fill="${k.ck}" fill-opacity=".5"/><ellipse cx="145" cy="133" rx="14" ry="8.5" fill="${k.ck}" fill-opacity=".5"/>
      <g class="m-eyes"><g class="ey-o">${eye(76)}${eye(124)}</g>
        <g class="ey-h" fill="none" stroke="${k.eye}" stroke-width="5.5" stroke-linecap="round"><path d="M65 116q11-14 22 0"/><path d="M113 116q11-14 22 0"/></g>
        <g class="ey-s" fill="none" stroke="${k.eye}" stroke-width="5" stroke-linecap="round"><path d="M66 113q10 7 20 0"/><path d="M114 113q10 7 20 0"/></g></g>
      <path class="m-mo" d="M91 132q9 8 18 0" fill="none" stroke="${k.eye}" stroke-width="4.2" stroke-linecap="round"/><path class="m-mo2" d="M90 131q10 16 20 0z" fill="${k.eye}"/>
      ${k.top === 'cat' ? `<path d="M40 126h-16M41 134l-15 5M160 126h16M159 134l15 5" stroke="${k.d}" stroke-width="3" stroke-linecap="round"/>` : ''}
    </g>${acc.map(a => ACC[a] || '').join('')}</svg>${dot}</div>`;
};

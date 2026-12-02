/* ============ 屏幕版型（480 × 600，底座 600 × 480） ============ */
const IC = {
  mic: '<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  board: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9h10M7 13h6"/>',
  doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  focus: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>',
  cam: '<rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.5"/><path d="M9 6l1.5-2h3L15 6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  pet: '<path d="M6 15a6 6 0 1 1 12 0v2a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z"/><circle cx="10" cy="13" r=".8"/><circle cx="14" cy="13" r=".8"/>',
  spark2: '<path d="M5 4h6v6H5zM13 14h6v6h-6z"/><path d="M16 4l1.2 2.8L20 8l-2.8 1.2L16 12l-1.2-2.8L12 8l2.8-1.2z"/>',
  slides: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M10 9l3 1.5-3 1.5z"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  iphone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4"/>',
  wifi: '<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.6 16a5 5 0 0 1 6.8 0"/><circle cx="12" cy="19.3" r="1"/>',
  bt: '<path d="M7 7l10 10-5 4V3l5 4L7 17"/>',
  vol: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
};
const ic = (n, sz = '') => `<svg class="ic" viewBox="0 0 24 24" ${sz ? `style="font-size:${sz}px"` : ''}>${IC[n]}</svg>`;
/* 穿搭：天气给 1–2 件，心情再补 1 件（最多 2 件；帽子和耳机不同时戴） */
function outfit() {
  const w = WEATHER[S.wx] || WEATHER.cloud, left = todoLeft();
  const mood = S.meet ? { t: '开会中', acc: null } : S.focus && S.focus.run ? { t: '专注中', acc: 'phones' } : left === 0 ? { t: '清空了 · 轻松', acc: null } : left >= 3 ? { t: '事多 · 稳住', acc: null } : { t: '专注日', acc: null };
  const acc = w.acc.slice();
  if (mood.acc && acc.length < 2 && !acc.includes('hat')) acc.push(mood.acc);
  return { acc, tags: [w.t, mood.t], wear: acc.map(a => ACC_NAME[a]).join(' + '), say: w.say, happy: left === 0 };
}
const segs = () => { const on = Math.max(0, Math.min(12, Math.round(12 - leftMin() / 25 * 12))); return '<div class="seg">' + Array.from({ length: 12 }, (_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('') + '</div>'; };
const waveBars = n => '<div class="wave">' + Array.from({ length: n }, (_, i) => `<i style="--h:${22 + Math.round(Math.abs(Math.sin(i * 1.7)) * 64)}px;animation-delay:${(i % 7) * -.13}s"></i>`).join('') + '</div>';
const sw = on => `<span class="sw ${on ? 'on' : ''}"></span>`;
const kg = (k, txt, on = true) => k === 'L' ? `<div class="kg ${on ? 'on' : ''}"><span class="cp"></span>${txt}</div>` : `<div class="kg ${on ? 'on' : ''}">${txt}<span class="rd"></span></div>`;
function tlHTML() {
  if (!S.meet) return '';
  const el = now() - S.meet.t0, win = Math.max(60000, el * 1.25);
  const pos = x => (x / win * 100).toFixed(2) + '%';
  return S.meet.marks.map(m => `<i class="mk" style="left:${pos(m)}"></i>`).join('') + S.meet.notes.map(m => `<i class="nt" style="left:${pos(m)}"></i>`).join('') + `<i class="pos" style="left:${pos(el)}"></i>`;
}
const isTodo = t => t.kind !== 'ev';
const onDay = (t, d) => (t.d ?? TODAY) === d;
const todoLeft = () => S.todos.filter(t => isTodo(t) && onDay(t, TODAY) && !t.done).length;
const tmin = t => { const m = /^(\d+):(\d+)/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : 9999; };

const SCR = {
  boot: () => `<div class="board" style="gap:30px"><div class="boot-d"></div><div class="boot-w">Backclip</div><div class="drop">${blob('', .7)}</div></div>`,
  down: () => `<div class="board" style="animation:fadeOut 1.2s .35s forwards">${blob('sleep', .9)}<div class="m" style="margin-top:22px">正在关机</div></div>`,

  /* 首次引导 */
  ob: p => {
    const i = p.i || 0, dots = `<div class="dots">${[0, 1, 2, 3, 4].map(j => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div>`;
    const skip = i < 4 ? '<span class="chip sm g skip" data-a="obSkip">跳过</span>' : '';
    if (i === 0) return `${dots}${skip}<div class="ob"><div style="margin-top:44px">${blob('happy', 1)}</div><div class="h">嗨，我是小光</div><div class="m">贴在手机背面的工作搭子。<br>先认识一下两个键。</div></div><div class="acts"><span class="btn a w" data-a="obNext">开始</span></div>`;
    if (i === 1) return `${dots}${skip}<div class="ob">${p.ok ? `<div class="okc" style="margin-top:96px">${ic('check')}</div><div class="h sm">已连接 Alex 的 iPhone</div><div class="m">权限在手机 App 里一次开好</div>` : `<div style="margin-top:80px;font-size:72px;color:var(--t2)">${ic('iphone')}</div><div class="h sm">打开 App，靠近 iPhone</div><div class="pair n">482 913</div><div class="m sm">配对码</div>`}</div>`;
    if (i === 2) return `${dots}${skip}<div class="ob"><div class="k a" style="margin-top:70px">第 1 个键 · 右边</div><div class="h">圆键</div><div class="m" style="font-size:22px;margin-top:18px;color:var(--t1)">单击 = 返回<br>按住 = 叫 AI，边按边说</div><div class="m" style="margin-top:44px">现在按住圆键，说一句话试试</div></div><div style="position:absolute;right:30px;bottom:30px">${kg('R', '按住我')}</div>`;
    if (i === 3) return `${dots}${skip}<div class="ob"><div class="k a" style="margin-top:70px">第 2 个键 · 左边</div><div class="h">长条键</div><div class="m" style="font-size:22px;margin-top:18px;color:var(--t1)">按住 1 秒 = 录会议<br>两个键一起按 2 秒 = 开关机</div>${p.ok ? `<div class="okc" style="margin-top:30px;width:96px;height:96px;font-size:48px">${ic('check')}</div><div class="m" style="margin-top:14px">开会时就这样开始。短按是熄屏。</div>` : '<div class="m" style="margin-top:44px">按住长条键，等左下角的圆环转满再松开<br>（只演示，不真开录）</div>'}</div><div style="position:absolute;left:30px;bottom:30px">${kg('L', '按住我', !p.ok)}</div>`;
    return `${dots}<div class="ob"><div style="margin-top:56px">${blob('happy', 1)}</div><div class="h">准备好了</div><div class="m">有事我会亮一个小光点。<br>点我，我才说话。</div></div><div class="acts"><span class="btn a w" data-a="obDone">进入首屏</span></div>`;
  },

  /* 首屏：下一件事 + 要紧几条 + 公仔 */
  home: () => {
    const r = S.remind, dot = r && r.stage === 'dot' ? `<i class="rdot ${r.hi ? 'hi' : ''}"></i>` : '';
    return `<div class="h-top"><span class="n" data-clock>${clockTxt()}</span><span class="m sm">周二 11/10</span><span class="chip g" data-a="go" data-v="list">总览</span></div>
    <div class="h-next tap" data-a="go" data-v="meetHome"><div class="k a">下一件事 · 还有 <span data-left>${leftMin()}</span> 分钟</div><div class="h xl" style="margin-top:10px">${NEXT.title}</div><div class="m" style="margin-top:6px">${NEXT.time} · ${NEXT.where}</div>${segs()}</div>
    <div class="h-dig card tap" data-a="go" data-v="board"><span class="pip"></span><div><b>要紧 3 件</b><span class="m sm">47 条消息里筛出</span></div><span class="chev">›</span></div>
    <div class="ptags">${(o => o.tags.map((t, i) => `<span class="ptag">${i ? '' : '<i></i>'}${t}</span>`).join(''))(outfit())}</div>
    <div class="h-pet" data-a="pet">${blob(r && r.stage === 'dot' ? 'look' : '', .82, dot, outfit().acc)}</div>
    <div class="handt">上推 · 总览</div><div class="hand"></div>`;
  },
  life: () => {
    const o = outfit(), line = S.lifeSay || o.say;
    return `<div class="life"><div class="lf-top"><span class="n" data-clock>${clockTxt()}</span><span class="m sm">周二 · 生活模式</span></div>
      <div class="lf-pet tap" data-a="poke">${blob(o.happy ? 'happy' : '', 1.9, '', o.acc)}</div>
      <div class="lf-say">${line}</div>
      <div class="lf-tags">${o.tags.map((t, i) => `<span class="ptag">${i ? '' : '<i></i>'}${t}</span>`).join('')}<span class="ptag">今天穿：${o.wear || '什么都没戴'}</span></div>
      <div class="handt">圆键单击 · 底边上推 · 回到工作首屏</div><div class="hand"></div></div>`;
  },
  faceup: () => `<div class="fu"><div class="k a" style="font-size:22px">下一件事</div><div class="fu-t n" style="margin-top:8px">${NEXT.time}</div><div style="font-size:52px;font-weight:650;margin-top:10px">${NEXT.title}</div><div class="m" style="font-size:26px;margin-top:4px">还有 <span data-left>${leftMin()}</span> 分钟</div>
    <div class="tap" data-a="fuOpen" style="margin-top:auto;display:flex;align-items:flex-end;gap:18px;padding:10px 0"><span class="fu-big n">3</span><div style="padding-bottom:12px"><div style="font-size:32px;font-weight:650">件要紧</div><div class="m" style="font-size:20px">${S.fuOpen > now() ? 'Slack 1 · 邮件 1 · iMessage 1' : '点一下看来源'}</div></div></div></div>`,

  /* 总览（应用总览）：P0 / P1 / P2 三组 + 其他；点按打开，长按管理 */
  list: () => `<div class="pad" style="padding-top:26px"><div class="row" style="justify-content:space-between"><div class="h sm">总览</div><span class="m sm">长按图标 = 管理</span></div></div>
    <div class="list" style="top:84px">${APPS.map(G => `<div class="ag"><span class="agt">${G.g}</span>${G.pri ? `<span class="agp ${G.pri}">${G.pri}</span>` : ''}</div><div class="agrid">${G.items.map(t => `<div class="tile tap" data-a="app" data-v="${t[3]}" data-lp="${t[3]}" data-n="${t[1]}"><span class="ti">${ic(t[0])}</span><div><b>${t[1]}</b><small>${t[3] === 'todo' ? `今天 ${todoLeft()} 件` : t[3] === 'phone' ? `AI 代接 ${S.aiAnswer ? '开' : '关'}` : t[3] === 'meetHome' && S.meet ? '录音中' : t[2]}</small></div></div>`).join('')}</div>`).join('')}<div style="height:20px"></div></div>
    <div class="handt">圆键单击 · 回首屏</div><div class="hand"></div>`,

  /* AI 实验室（P2）：我的创作 / 翻页笔 */
  lab: p => p.k === 'slide'
    ? `<div class="pad"><div class="k">AI 实验室 · P2</div><div class="h sm" style="margin-top:8px">翻页笔</div><div class="m" style="margin-top:10px">连上电脑后：长条键 = 下一页，圆键 = 上一页。<br>以后再排。</div></div><div class="board" style="top:150px"><div class="n" style="font-size:120px;font-weight:200">12<span style="font-size:48px;color:var(--t3)"> / 30</span></div><div class="m">已讲 08:12</div></div>`
    : `<div class="pad"><div class="k">AI 实验室 · P2</div><div class="h sm" style="margin-top:8px">我的创作</div><div class="m sm" style="margin-top:6px">在手机上一句话让 AI 做的小应用</div></div>
      <div class="list" style="top:150px">${MINE.map(m => `<div class="li tap" data-a="labApp" data-v="${m[0]}" data-lp="mine" data-n="${m[0]}"><span class="src s-ai">${m[0][0]}</span><div><b>${m[0]}</b><small>${m[1]}</small></div><span class="chev">›</span></div>`).join('')}<div class="m sm c" style="margin-top:10px">新做一个：打开手机 App 说一句</div></div>`,

  /* 会议纪要 */
  meetHome: () => {
    const r = S.records.find(x => x.type === '纪要');
    return `<div class="pad"><div class="k">会议纪要</div><div class="h" style="margin-top:8px">按住长条键<br>开始录音</div><div class="m" style="margin-top:10px">任何页面、熄屏时都可以。<br>1–3 秒松开开始，再按住一次结束。</div></div>
    <div style="position:absolute;left:24px;right:24px;top:286px"><div class="k" style="margin-bottom:8px">最近</div><div class="li tap" data-a="recd" data-v="${r.id}"><span class="src s-mt">纪</span><div><b>${r.title}</b><small>${r.t}</small></div><span class="chev">›</span></div></div>
    <div class="acts"><span class="btn a w" data-a="meetStart"><i class="recdot" style="background:#1A0703;box-shadow:none;animation:none"></i>${S.meet ? '回到录音' : '开始录音'}</span></div><div class="sk"><i></i>按住 · 开始录音</div>`;
  },
  meet: () => {
    if (!S.meet) return SCR.meetHome();
    const m = S.meet, el = now() - m.t0;
    return `<div class="pad"><div class="row"><span class="recdot"></span><span class="k a">录音中 · ${m.title}</span></div>
      <div class="mt-t n" data-mt>${mmss(el)}</div>${waveBars(36)}<div class="tl" data-tl>${tlHTML()}</div>
      <div class="row" style="justify-content:space-between;margin-top:8px"><span class="m sm"><span data-mkc>${m.marks.length}</span> 处重点 · <span data-ntc>${m.notes.length}</span> 条备注</span><span class="m sm">点屏幕任意处 = 标记</span></div>
      <div class="live" data-live style="margin-top:16px"><b>${LIVE_LINES[Math.floor(el / 4000) % LIVE_LINES.length]}</b></div></div>
      <div class="sk"><i></i>短按 标记 · 按住 结束</div><div class="sk r">按住 备注<i></i></div>`;
  },
  minutes: p => {
    const m = S.lastMeet || { title: NEXT.title, dur: 0, marks: [] }, gen = !!p.gen;
    const undo = p.t && now() - p.t < 5000;
    return `<div class="pad"><div class="k">纪要 · ${mmss(m.dur)}${m.marks.length ? ` · ★ ${m.marks.length}` : ''}</div><div class="h sm" style="margin-top:8px">${m.title} · 三句话</div>
      ${gen ? '<div class="m" style="position:absolute;left:30px;top:150px;animation:fadeOut .2s 1.1s forwards"><span class="spin"></span> 正在整理…</div>' : ''}
      <div style="margin-top:26px" ${gen ? 'data-a="skipGen"' : ''}>${MINUTES.map((l, i) => `<div class="mn" style="animation-delay:${gen ? 1.2 + i * .45 : 0}s"><i>${i + 1}</i><span>${l}</span></div>`).join('')}</div></div>
      ${undo ? `<span class="chip g" data-a="undoStop" style="position:absolute;right:20px;top:14px;overflow:hidden;position:absolute">撤销 · 继续录<span class="uline" style="animation-duration:${(5000 - (now() - p.t)) / 1000}s"></span></span>` : ''}
      <div class="m sm tap" data-a="fullText" style="position:absolute;left:30px;bottom:182px;color:var(--t1)">看全文 · ${TRANSCRIPT.length} 句 ›</div>
      <div class="acts"><span class="btn a w" data-a="toTodo">转成待办 · 3</span><span class="btn g" data-a="home">完成</span></div>`;
  },

  /* 待办：日历 ToDo —— 一周日期条 + 时间轴（日程和待办混排）+ 现在线 + XP */
  todo: p => {
    const day = S.tday ?? TODAY, items = S.todos.filter(t => onDay(t, day)).sort((a, b) => tmin(a.t) - tmin(b.t));
    const left = items.filter(t => isTodo(t) && !t.done).length, evs = items.filter(t => !isTodo(t)).length;
    const nowM = simMin(); let nowDone = day !== TODAY;
    const row = (t, i) => {
      let h = '';
      if (!nowDone && tmin(t.t) > nowM) { nowDone = true; h += `<div class="nowl"><span class="n" data-clock>${clockTxt()}</span><i></i></div>`; }
      const tag = `<span class="stag ${SRC_CLS[t.src] || ''}">${t.src}</span>`;
      if (!isTodo(t)) { const past = day < TODAY || (day === TODAY && tmin(t.t) + 30 < nowM);
        return h + `<div class="tdr ev ${past ? 'past' : ''} ${t.go ? 'tap' : ''}" ${t.go ? `data-a="ev" data-v="${t.id}"` : ''} style="animation-delay:${i * .04}s"><span class="tt n">${t.t}</span><span class="evb"></span><div class="tx"><b>${t.tx}</b><small>${t.meta || ''} ${tag}</small></div>${t.go ? '<span class="chev">›</span>' : ''}</div>`; }
      const hl = p.hl && p.hl.includes(t.id);
      return h + `<div class="tdr tdo tap ${t.done ? 'done' : ''} ${hl ? 'hl' : ''}" data-a="todo" data-v="${t.id}" style="animation-delay:${i * .04}s"><span class="tt n">${t.t || '随时'}</span><span class="ck"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><div class="tx"><b>${t.tx}</b><small>${tag}${hl ? ' · 刚加的' : ''}</small></div></div>`;
    };
    let rows = items.map(row).join('');
    if (!nowDone && day === TODAY) rows += `<div class="nowl"><span class="n" data-clock>${clockTxt()}</span><i></i></div>`;
    const cleared = day === TODAY && !left && items.some(isTodo);
    return `<div class="td-h"><div><div class="h sm">${day === TODAY ? '今天' : '周' + WEEK[day][0]} · 11/${WEEK[day][1]}</div><div class="m sm" style="margin-top:4px">${cleared ? '待办清空了 · ' : left + ' 件待办 · '}${evs} 个日程</div></div><div class="xpm"><span>Lv.${S.lv}</span><span class="bar"><i data-xp style="width:${S.xp}%"></i></span></div></div>
      <div class="wk">${WEEK.map((w, i) => `<div class="wd tap ${i === TODAY ? 'today' : ''} ${i === day ? 'on' : ''}" data-a="tday" data-v="${i}"><small>${w[0]}</small><b class="n">${w[1]}</b><i class="${S.todos.some(t => onDay(t, i)) ? 'dot' : ''}"></i></div>`).join('')}</div>
      <div class="list" style="top:178px">${rows || '<div class="m c" style="margin-top:40px">这天没有安排</div>'}<div style="height:16px"></div></div>`;
  },

  /* 消息看板：AI 总结 —— 总结 + 要处理 / 群聊摘要 / 动态 */
  board: () => {
    const tab = S.btab || 'act', seen = S.boardSeen;
    const tabs = [['act', '要处理', BOARD.length], ['grp', '群聊摘要', GROUPS.length], ['feed', '动态', FEED.length]];
    const done = id => S.handed[id] ? '<span class="bst">已交给手机</span>' : S.bdone && S.bdone[id] ? '<span class="bst ok">已转待办</span>' : '';
    let body = '';
    if (tab === 'act') body = `<div class="card bhero"><div class="roll"><span class="n" data-roll>${seen ? 3 : DIGEST.total}</span><span class="m" data-rolll>${seen ? `件要你处理 · 来自 ${DIGEST.total} 条` : '条消息'}</span></div><div class="k" style="margin-top:6px">AI 总结 · 发生了什么</div><ul class="suml">${DIGEST.lines.map(l => `<li>${l}</li>`).join('')}</ul></div>`
      + BOARD.map((b, i) => `<div class="bcard tap" data-a="bd" data-v="${b.id}" style="animation-delay:${seen ? i * .05 : 1 + i * .12}s"><div class="row"><span class="src s-${b.s}">${b.sl}</span><small>${b.from}</small>${done(b.id)}</div><b>${b.tt}</b><div class="bsum">${b.sum}</div></div>`).join('');
    if (tab === 'grp') body = GROUPS.map((g, i) => `<div class="bcard tap" data-a="bg" data-v="${g.id}" style="animation-delay:${i * .05}s"><div class="row"><span class="src s-${g.s}">${g.sl}</span><b style="margin:0">${g.name}</b><span class="bcnt n">${g.n} 条 → 一段话</span></div><div class="bsum" style="-webkit-line-clamp:3">${g.sum}</div>${g.at ? `<span class="bat">@ 你 ${g.at} 次</span>` : ''}${done(g.id)}</div>`).join('');
    if (tab === 'feed') body = `<div class="bcard bask tap" data-a="feedAsk"><span class="qic on">${ic('sparkle')}</span><div><b style="margin:0">告诉 AI 你想看什么</b><small>按住圆键说：「每天给我看 AI 硬件和供应链」</small></div></div>`
      + FEED.map((f, i) => `<div class="fcard tap" data-a="bf" data-v="${f.id}" style="animation-delay:${i * .05}s"><div class="fimg fi-${f.img}"><i></i><i></i></div><div class="fx"><span class="ftag">${f.tag}</span><b>${f.tt}</b><small>${f.sum}</small></div></div>`).join('');
    return `<div class="bd-h"><div class="k">消息看板 · AI 总结</div><span class="chip sm g">${DIGEST.at} 更新</span></div>
      <div class="tabs3">${tabs.map(t => `<div class="t3 tap ${t[0] === tab ? 'on' : ''}" data-a="btab" data-v="${t[0]}">${t[1]}<span class="n">${t[2]}</span></div>`).join('')}</div>
      <div class="list" style="top:150px">${body}<div style="height:16px"></div></div>`;
  },
  boardD: p => {
    const kind = p.kind || 'act', b = kind === 'grp' ? GROUPS.find(x => x.id === p.id) : kind === 'feed' ? FEED.find(x => x.id === p.id) : BOARD.find(x => x.id === p.id);
    if (!b) return SCR.board();
    if (p.sent) return `<div class="board">${ic('iphone', 96)}<div class="h sm" style="margin-top:22px">已交给 iPhone</div><div class="m">在手机上接着处理</div></div>`;
    if (kind === 'feed') return `<div class="pad" data-fly><div class="fimg fi-${b.img} big"><i></i><i></i></div><span class="ftag" style="margin-top:16px;display:inline-block">${b.tag}</span><div class="h sm" style="margin-top:8px">${b.tt}</div><div class="k" style="margin-top:16px">AI 摘要</div><div class="m" style="margin-top:6px;color:var(--t1)">${b.sum}</div></div><div class="acts"><span class="btn a w" data-a="handoff" data-v="${b.id}">${ic('iphone')}在手机上看原文</span></div>`;
    const head = kind === 'grp' ? `<div class="row"><span class="src s-${b.s}">${b.sl}</span><span class="k">${b.name} · ${b.n} 条</span></div><div class="h sm" style="margin-top:12px">群里在聊什么</div>` : `<div class="row"><span class="src s-${b.s}">${b.sl}</span><span class="k">${b.from}</span></div><div class="h sm" style="margin-top:12px">${b.tt}</div>`;
    const done = S.bdone && S.bdone[b.id];
    return `<div class="pad" data-fly>${head}
      <div class="k" style="margin-top:16px">AI 摘要</div><div class="m" style="margin-top:4px;color:var(--t1)">${b.sum}</div>
      <ul class="suml" style="margin-top:10px">${b.pts.map(x => `<li>${x}</li>`).join('')}</ul>
      ${b.rep ? `<div class="k" style="margin-top:12px">建议回复</div><div class="rep" style="margin-top:6px">${b.rep}</div>` : ''}</div>
      <div class="acts"><span class="btn ${done ? 'g' : 'ok'} w" data-a="bdTodo" data-v="${b.id}" data-k="${kind}">${done ? '已转待办' : '转待办'}</span><span class="btn a w" data-a="handoff" data-v="${b.id}">${ic('iphone')}交给手机</span></div>`;
  },

  /* 记录 */
  rec: () => `<div class="pad"><div class="h sm">记录</div><div class="m sm" style="margin-top:6px">纪要、闪记、通话摘要，按时间倒序</div></div>
    <div class="list" style="top:120px;bottom:86px">${S.records.map(r => `<div class="li tap" data-a="recd" data-v="${r.id}"><span class="src s-${r.type === '纪要' ? 'mt' : r.type === '通话' ? 'ph' : 'ai'}">${r.type[0]}</span><div><b>${r.title}</b><small>${r.type} · ${r.t}</small></div><span class="chev">›</span></div>`).join('')}</div>
    <div class="fade-b"></div>${tabbar('rec')}`,
  recD: p => {
    const r = S.records.find(x => x.id === p.id) || S.records[0];
    return `<div class="pad"><div class="k">${r.type} · ${r.t}</div><div class="h sm" style="margin-top:8px">${r.title}</div><div style="margin-top:24px">${r.lines.map((l, i) => `<div class="mn" style="animation-delay:${i * .08}s"><i>${i + 1}</i><span>${l}</span></div>`).join('')}</div></div>${r.type === '纪要' ? '<div class="acts"><span class="btn g w" data-a="fullText">看全文</span></div>' : ''}<div class="handt">原声在手机 App · 改文字也去手机</div>`;
  },

  /* 电话助理首页 */
  phone: () => `<div class="pad"><div class="k">电话助理</div><div class="h sm" style="margin-top:8px">来电 3 秒后<br>AI 帮你接</div></div>
    <div style="position:absolute;left:24px;right:24px;top:196px"><div class="li tap" data-a="tgAI"><div><b>AI 代接</b><small>开会、专注、没接时自动代接</small></div>${sw(S.aiAnswer)}</div>
    <div class="li tap" data-a="recd" data-v="r3"><span class="src s-ph">通</span><div><b>陈经理 · 报价</b><small>今天 10:40 · 摘要 2 句</small></div><span class="chev">›</span></div></div>
    <div class="acts"><span class="btn w" data-a="simCall">${ic('phone')}模拟一通来电</span></div>`,

  /* 专注 */
  focus: () => {
    const f = S.focus, rem = f ? focusRem() : FOCUS_MS, p = 1 - rem / FOCUS_MS, near = f && rem < FOCUS_MS / 5;
    return `<div class="pad"><div class="k">专注 · 写 PRD</div><div class="m sm" style="margin-top:4px">原型里 1 秒 = 1 分钟</div></div>
    <div style="position:absolute;left:50%;top:104px;margin-left:-150px" class="tap" data-a="focusToggle"><div class="fring ${near ? 'near' : ''}"><div class="ring" data-fring style="--p:${p.toFixed(3)}"></div><div class="in"><span class="n" data-focus>${fmtFocus(rem)}</span><small>${f && f.run ? '到 ' + hhmm(simMin() + Math.ceil(rem / 1000)) : f ? '已暂停' : '25 分钟'}</small></div></div></div>
    <div class="acts"><span class="btn ${f && f.run ? 'g' : 'a'} w" data-a="focusToggle">${f && f.run ? '暂停' : f ? '继续' : '开始'}</span></div>`;
  },

  /* 底座驾驶舱：竖屏（只做竖版——4:5 接近方形，竖放信息更多；底座托在下巴，显示区不被挡） */
  dock: () => {
    const f = S.focus, rem = f ? focusRem() : FOCUS_MS, near = f && rem < FOCUS_MS / 5;
    const mid = S.meet
      ? `<div class="dk-mid"><div class="fring sm"><div class="ring" style="--p:1"></div><div class="in"><span class="recdot" style="width:16px;height:16px"></span></div></div><div><div class="row" style="gap:10px"><span class="k a">录音中 · ${S.meet.title}</span></div><div class="n" style="font-size:54px;margin-top:4px" data-mt>${mmss(now() - S.meet.t0)}</div><div class="m sm">短按长条键 = 标记</div></div></div>`
      : `<div class="dk-mid tap" data-a="focusToggle"><div class="fring sm ${near ? 'near' : ''}"><div class="ring" data-fring style="--p:${(1 - rem / FOCUS_MS).toFixed(3)}"></div><div class="in"><span class="n" data-focus>${fmtFocus(rem)}</span></div></div><div><b style="font-size:24px;display:block">专注 · 写 PRD</b><span class="m sm">${f && f.run ? '进行中 · 点环暂停' : f ? '已暂停 · 点环继续' : '点环开始 · 1 秒 = 1 分钟'}</span></div></div>`;
    const todos = S.todos.filter(t => isTodo(t) && onDay(t, TODAY) && !t.done).sort((a, b) => tmin(a.t) - tmin(b.t)).slice(0, 2);
    return `<div class="dk"><div class="dk-top"><div><div class="dk-clock n" data-clock>${clockTxt()}</div><div class="m sm" style="margin-top:6px">周二 11/10 · 桌面</div></div>${blob(S.focus && S.focus.run ? '' : 'look', .5)}</div>${mid}
      <div class="dk-col"><div class="k">下一场会</div><div class="row" style="align-items:baseline;gap:14px;margin-top:4px"><span class="n" style="font-size:44px">${NEXT.time}</span><span style="font-size:23px;font-weight:650">${NEXT.title}</span></div><div class="m sm">还有 <span data-left>${leftMin()}</span> 分钟 · ${NEXT.where}</div></div>
      <div class="dk-col" style="flex:1;min-height:0"><div class="k">下一件事</div>${todos.length ? todos.map(t => `<div class="dk-row"><span class="n" style="width:52px;color:var(--t2);font-size:16px">${t.t || '随时'}</span><span class="ck" style="width:26px;height:26px;border-radius:9px"></span><span style="overflow:hidden;text-overflow:ellipsis">${t.tx}</span></div>`).join('') : '<div class="m" style="margin-top:12px">今天清空了</div>'}</div></div>`;
  },

  /* 背屏自拍 */
  selfie: () => {
    const fw = [0, 14, 24, 36][S.fill], fa = [0, .7, .85, .95][S.fill];
    return `<div class="vf"><div class="who"></div><div class="sh"></div></div><div class="fill" style="--fw:${fw}px;--fa:${fa}"></div>
      <span class="chip" data-a="fill" style="position:absolute;right:${fw + 14}px;top:${fw + 14}px;background:rgba(0,0,0,.5)">${ic('sun')}补光 ${'●'.repeat(S.fill)}${'○'.repeat(3 - S.fill)}</span>
      <div class="m sm" style="position:absolute;left:${fw + 18}px;top:${fw + 22}px;color:#fff;text-shadow:0 1px 6px #000">取景（示意）</div>
      <div class="sk" style="left:${fw + 20}px;bottom:${fw + 16}px;color:#fff;text-shadow:0 1px 6px #000"><i></i>短按 快门</div>`;
  },

  settings: () => `<div class="pad"><div class="h sm">设置</div></div><div class="list" style="top:92px">
    <div class="li tap" data-a="facePick"><div><b>表盘</b><small>主页收起那一屏的样子 · 现在是「${faceName(faceId())}」</small></div><span class="chev">›</span></div>
    <div class="li tap" data-a="setT" data-v="dnd"><div><b>勿扰</b><small>只留来电；庆祝和主动提醒都先收着</small></div>${sw(S.dnd)}</div>
    <div class="li tap" data-a="setT" data-v="aodOn"><div><b>熄屏常显</b><small>只亮时间和下一件事，1–5% 像素</small></div>${sw(S.aodOn)}</div>
    <div class="li tap" data-a="setT" data-v="reduce"><div><b>减少动态效果</b><small>关掉后功能不受影响</small></div>${sw(S.reduce)}</div>
    <div class="li tap" data-a="setT" data-v="autoDim"><div><b>自动回落</b><small>没操作就自己熄屏；平时用手掌盖一下</small></div>${sw(S.autoDim)}</div>
    <div class="li tap" data-a="go" data-v="poweroff"><div><b>关机</b><small>也可以两个键一起按 2 秒</small></div><span class="chev">›</span></div></div>`,
  poweroff: () => `<div class="board" style="padding-bottom:120px">${blob('sleep', .9)}<div class="h sm" style="margin-top:26px">关机？</div><div class="m">也可以两个键一起按 2 秒</div></div><div class="acts"><span class="btn g w" data-a="back">取消</span><span class="btn a w" data-a="powerOff">关机</span></div>`,

  /* 熄屏常显三档 */
  aod: () => {
    if (!S.aodOn && !S.meet) return '';
    const d = `transform:translate(${S.drift[0]}px,${S.drift[1]}px)`;
    if (S.meet) return `<div class="aod" style="${d}"><div class="row" style="gap:16px"><span class="recdot" style="width:16px;height:16px"></span><span class="n" style="font-size:100px;color:#6a6660;font-weight:200" data-mt>${mmss(now() - S.meet.t0)}</span></div><div class="aod-n">录音中 · 短按长条键标记</div></div>`;
    if (S.focus && S.focus.run) return `<div class="aod" style="${d}"><div class="row" style="gap:16px"><span class="recdot" style="background:var(--amb);box-shadow:0 0 10px var(--amb)"></span><span class="n" style="font-size:100px;color:#6a6660;font-weight:200" data-focus>${fmtFocus(focusRem())}</span></div><div class="aod-n">专注中</div></div>`;
    if (S.night || S.dnd) return `<div class="aod" style="${d}"><div class="aod-t n" data-clock>${clockTxt()}</div><div class="bdot" style="margin-top:46px"></div></div>`;
    return `<div class="aod" style="${d}"><div class="aod-t n" data-clock>${clockTxt()}</div><div class="aod-n">${NEXT.time} ${NEXT.title}</div><div class="aod-p">${blob('sleep', .5)}</div></div>`;
  },
  /* 朝外：只给状态，不给内容 */
  outBoard: () => {
    if (S.meet) return `<div class="board"><div class="rec"><i></i>REC</div><div class="n" style="font-size:78px;color:#fff;margin-top:6px" data-mt>${mmss(now() - S.meet.t0)}</div><div style="font-size:24px;color:var(--t2);margin-top:10px">正在录音 · Recording</div></div>`;
    if (S.focus && S.focus.run) return `<div class="board"><div style="font-size:38px;color:var(--t2)">专注中 · Focus</div><div class="n" style="font-size:150px;line-height:1">${hhmm(simMin() + Math.ceil(focusRem() / 1000))}</div><div style="font-size:26px;color:var(--t2)">之前请勿打扰</div></div>`;
    return '';
  },
};

/* ============ 叠加层 ============ */
const OV = {
  ai: o => {
    const A = AI_SAMPLES[o.k], bg = o.wasLit ? '' : 'style="background:#000"';
    if (S.posture === 'out') return `<div class="aiw"><i></i><i></i><i></i><i></i><b></b></div>`;
    if (o.phase === 'listen') return `<div class="dim" ${bg}></div><div class="aiw"><i></i><i></i><i></i><i></i><b></b></div><div class="ai-say"><div class="k a">${o.k === 'note' ? '会议备注 · 录音不停' : 'AI 在听…'}</div><div style="margin-top:12px" data-ai-say><span class="cur"></span></div></div><div class="sk r" style="color:var(--a);bottom:24px">松开 · 发送<i></i></div>`;
    const said = `<div class="ai-say" style="opacity:.5"><div class="k">${o.short ? '' : '你说'}</div><div style="margin-top:12px">${o.short ? '' : A.say}</div></div>`;
    if (o.phase === 'think') return `<div class="dim" ${bg}></div>${said}<div class="ai-card"><span class="spin"></span> <span class="m">正在理解…</span></div>`;
    if (o.short) return `<div class="dim" ${bg}></div><div class="ai-card"><div class="k">太短了</div><div class="t">没听清，没存</div><div class="bd">按住圆键再说一遍，说完再松开。</div><span class="uline" style="animation-duration:3s;background:#3A3833"></span></div>`;
    const undo = A.undo && !o.undone;
    return `<div class="dim" ${bg}></div>${said}<div class="ai-card"><div class="k a">${o.undone ? '已撤回' : A.kind}</div><div class="t">${o.undone ? '改回去了' : A.head}</div><div class="bd">${o.undone ? '周报提醒还是原来的时间' : A.body}</div>
      <div class="row">${(o.undone ? [['好', 'closeOv']] : A.acts).map((a, i) => `<span class="btn ${i === 0 && a[1] !== 'closeOv' ? 'a' : 'g'}" data-a="${a[1]}">${a[0]}</span>`).join('')}</div>
      <span class="uline" style="animation-duration:${undo ? 10 : 6}s;${undo ? '' : 'background:#3A3833'}"></span></div>`;
  },
  call: o => {
    if (o.phase === 'ring') {
      const cd = Math.max(0, 3 - Math.floor((now() - o.t0) / 1000));
      return `<div class="call"><div class="edge"></div><div class="col" style="align-items:center;padding-top:66px"><div class="av">${CALL.init}${S.aiAnswer ? `<div class="ring" data-callring style="--p:${Math.min(1, (now() - o.t0) / 3000)}"></div>` : ''}</div>
        <div class="h" style="margin-top:28px">${CALL.name}</div><div class="m sm" style="margin-top:6px">${CALL.guess}</div><div class="k a" style="margin-top:14px;color:var(--ok)" data-callcd>${S.aiAnswer ? `${cd} 秒后 AI 代接` : '来电'}</div></div>
        <div class="acts"><span class="btn g w" data-a="callRej">拒接</span><span class="btn ok w" data-a="callMe">我来接</span></div><div class="sk"><i></i>${o.muted ? '已静音' : '短按 静音'}</div></div>`;
    }
    if (o.phase === 'ai') {
      const caps = CALL.lines.slice(0, o.n).slice(-3);
      return `<div class="call" style="animation:none"><div class="pad"><div class="row"><span class="recdot" style="background:var(--ok);box-shadow:0 0 10px var(--ok)"></span><span class="k" style="color:var(--ok)">AI 代接中 · ${CALL.name}</span><span class="k n" style="margin-left:auto" data-callt>${mmss(now() - o.t1)}</span></div>
        <div style="margin-top:22px">${caps.map(c => `<div class="cap ${c[0] === 'AI' ? 'me' : ''}"><em>${c[0] === 'AI' ? 'AI 助理' : '对方'}</em>${c[1]}</div>`).join('')}</div></div><div class="acts"><span class="btn ok w" data-a="callMe">我来接</span></div></div>`;
    }
    return `<div class="call" style="animation:aUp .4s"><div class="pad"><div class="k">通话摘要 · ${CALL.name} · ${mmss(o.dur || 0)}</div><div class="h sm" style="margin-top:10px">AI 替你接了</div><div style="margin-top:24px">${CALL.sum.map((l, i) => `<div class="mn" style="animation-delay:${.2 + i * .4}s"><i>${i + 1}</i><span>${l}</span></div>`).join('')}</div></div>
      <div class="acts"><span class="btn a w" data-a="callTodo">转待办</span><span class="btn g" data-a="closeOv">完成</span></div></div>`;
  },
  tg: o => {
    const head = (t, sub) => `<div class="row" style="justify-content:space-between"><span class="k">${t}</span><span class="k" style="font-size:14px">${sub}</span></div>`;
    const wrap = inner => `<div class="dim" data-a="closeOv" style="background:rgba(0,0,0,.6)"></div><div class="tg">${inner}</div>`;
    if (o.page === 'net') return wrap(head('网络 · Wi-Fi', '圆键单击返回') + `<div class="qsl">${NETS.map(n => `<div class="li tap" data-a="netPick" data-v="${n[0]}"><span class="qic">${ic('wifi')}</span><div><b>${n[0]}</b><small>${n[0] === S.net ? '已连接' : n[1]}</small></div>${n[0] === S.net ? `<span class="ok">${ic('check')}</span>` : ''}</div>`).join('')}</div><div class="m sm" style="margin-top:10px">要输密码的网络，交给 iPhone 输入</div>`);
    if (o.page === 'bt') return wrap(head('蓝牙 · 手机连接', '圆键单击返回') + `<div class="qsl"><div class="li"><span class="qic">${ic('iphone')}</span><div><b>Alex 的 iPhone</b><small>已连接 · 通话免提 + 数据</small></div><span class="ok">${ic('check')}</span></div></div><div class="row" style="margin-top:12px"><span class="btn g w" data-a="btRepair">重新配对</span><span class="btn g w" data-a="btOff">断开</span></div>`);
    const bar = (k, label, icn) => `<div class="qsb tap" data-a="slide" data-v="${k}"><span class="qic">${ic(icn)}</span><span class="qbar"><i style="width:${Math.round(S[k] * 100)}%"></i></span><b>${Math.round(S[k] * 100)}%</b><small>${label}</small></div>`;
    const chip = (k, n, on) => `<span class="chip sm ${on ? '' : 'g'}" data-a="tg" data-v="${k}">${n} · ${on ? '开' : '关'}</span>`;
    return wrap(`<div class="k">快捷设置</div><div class="qst">
      <div class="qtile tap" data-a="qsPage" data-v="net"><span class="qic on">${ic('wifi')}</span><div><b>网络</b><small>${S.net || '未连接'}</small></div><span class="chev">›</span></div>
      <div class="qtile tap" data-a="qsPage" data-v="bt"><span class="qic on">${ic('bt')}</span><div><b>蓝牙</b><small>Alex 的 iPhone</small></div><span class="chev">›</span></div></div>
      ${bar('bri', '亮度', 'sun')}${bar('vol', '音量', 'vol')}
      <div class="row" style="margin-top:12px;gap:8px">${chip('dnd', '勿扰', S.dnd)}${chip('aiAnswer', 'AI 代接', S.aiAnswer)}${S.meet ? chip('quietCele', '静默庆祝', S.quietCele) : ''}</div>
      <div class="qsh"><i></i>再往下拉 · ${S.life ? '回到工作首屏' : '进入生活模式'}</div>`);
  },
  lp: o => `<div class="dim" data-a="closeOv" style="background:rgba(0,0,0,.6)"></div><div class="sheet"><div class="row" style="gap:14px"><span class="ti big">${ic(o.icon || 'gear')}</span><div><div class="h sm" style="font-size:26px">${o.n}</div><div class="m sm">长按 · 管理</div></div></div>
    <div class="shg">${[['打开', 'lpOpen'], ['放到首屏', 'lpPin'], ['详情', 'lpInfo']].concat(o.v === 'mine' ? [['删除', 'lpDel']] : []).map(a => `<span class="btn ${a[1] === 'lpOpen' ? 'a' : a[1] === 'lpDel' ? 'g dang' : 'g'}" data-a="${a[1]}">${a[0]}</span>`).join('')}</div></div>`,
  say: () => {
    const r = S.remind || {};
    return `<div class="dim" data-a="closeOv" style="background:rgba(0,0,0,.55)"></div><div class="say"><div class="say-b" style="position:relative;overflow:hidden"><div class="k a">小光</div><div class="say-t">${r.text}</div><div class="row"><span class="btn a" data-a="sayGo">${r.lb}</span><span class="btn g" data-a="closeOv">稍后</span></div><span class="uline" style="animation-duration:8s;background:#3A3833"></span></div></div>`;
  },
};

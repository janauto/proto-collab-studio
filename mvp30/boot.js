/* ============ 启动（原来在 panel.js 末尾） ============ */
mount(); bindKeys(); bindTouch(); bindPanel(); scenesRender(); demoRender(); fit(); render('a-fade');
if (IN_PACK) parent.postMessage({ bc: 'ready', who: 'proto' }, '*');
setInterval(tick, 200);
phSync();

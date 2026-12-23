const stage = document.querySelector('.moon-stage');
const controls = document.querySelector('.moon-controls');
const status = document.querySelector('#moon-status');
let started = false;
let fallback;

function startFallback() {
  fallback ??= import('./moon-fallback.js?v=steady-orbit').then(({mountMoonFallback}) => {
    mountMoonFallback(stage, controls);
    status.textContent = 'โหมดเบา · ลากหรือใช้ปุ่มลูกศรเพื่อหมุน';
  }).catch(() => {
    status.textContent = 'เปิดฉากดวงจันทร์ไม่ได้ ลองโหลดหน้าใหม่';
  });
  return fallback;
}

async function start() {
  if (started) return;
  started = true;
  status.textContent = 'กำลังเปิดดวงจันทร์แบบหมุนได้…';
  const startup = new AbortController();
  const deadline = setTimeout(() => startup.abort(), 3500);
  try {
    const first = await Promise.race([
      import('./moon-viewer.js?v=steady-orbit').then(({mountMoon}) =>
        !startup.signal.aborted && mountMoon(stage, controls, startup.signal, startFallback)),
      new Promise(resolve => startup.signal.addEventListener('abort', () => resolve(false), {once: true}))
    ]);
    if (first && !fallback) status.textContent = '';
    else await startFallback();
  } catch {
    await startFallback();
  } finally {
    clearTimeout(deadline);
  }
}

stage.addEventListener('pointerdown', start, {once: true});
if ('IntersectionObserver' in window) {
  const entrance = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    entrance.disconnect();
    start();
  }, {rootMargin: '480px'});
  entrance.observe(stage);
} else {
  start();
}

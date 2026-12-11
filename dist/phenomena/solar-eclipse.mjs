import {RAD, eclipseAt, eclipsePresets, moonPosition, surfacePoint} from './eclipse-math.mjs';

const names = {none: 'ไม่เห็นอุปราคาที่จุดนี้', partial: 'สุริยุปราคาบางส่วน', annular: 'สุริยุปราคาวงแหวน', total: 'สุริยุปราคาเต็มดวง'};
const sliders = [
  ['along', 'เลื่อนดวงจันทร์ผ่านแนวร่วมทิศ', -8900, 8900, 'any', 'กม.'],
  ['distance', 'ระยะโลก–ดวงจันทร์', 356500, 406700, 100, 'กม.'],
  ['inclination', 'ความเอียงวงโคจร', 0, 8, '.001', '°'],
  ['node', 'มุมจากจุดตัดวงโคจรในแนวขวาง', -12, 12, '.1', '°'],
  ['observer', 'เลื่อนผู้สังเกตตามผิวโลก', -82, 82, 1, '°'],
];
const presets = [
  ['total', 'เต็มดวง'], ['annular', 'วงแหวน'], ['partial', 'บางส่วน'],
  ['hybridCenter', 'ผสม · กลางแนว'], ['hybridEdge', 'ผสม · ใกล้ขอบ'], ['missedNode', 'จันทร์ดับที่เงาพลาดโลก'],
];
const guide = [
  ['missedNode', 'เริ่มจากจันทร์ดับที่เงาพลาดโลก สังเกตผลของระยะจากจุดตัดวงโคจร'],
  ['total', 'ให้ดวงจันทร์ผ่านแนวสายตา ลองเทียบเงามืดกับมุมมองจากพื้นโลก'],
  ['partial', 'เลื่อนจุดสังเกตออกจากแนวศูนย์กลาง สังเกตว่าดวงอาทิตย์ยังเห็นบางส่วน'],
  ['annular', 'เปลี่ยนระยะดวงจันทร์แล้วเทียบขนาดปรากฏของจานทั้งสอง'],
  ['hybridCenter', 'เทียบจุดกลางแนวกับปุ่ม “ผสม · ใกล้ขอบ” ทั้งคู่ใช้ระยะโลก–ดวงจันทร์เท่ากัน'],
];

function labMarkup() {
  return `<div class="phen-lab">
    <div class="phen-scene-heading"><div><strong data-eclipse-title>เงาดวงจันทร์ที่พาดโลก</strong>
    <p data-eclipse-cue>ลองเลื่อนจุดสังเกตบนโลกตามรอยเงา แล้วสลับไปดูว่าจานดวงอาทิตย์ถูกบังแค่ไหน</p></div></div>
    <p class="reader-meta">ฉากอวกาศย่อระยะและขยายดวงอาทิตย์ ส่วนขนาดจานในภาพจากผู้สังเกตคำนวณตามมุมที่เห็น</p>
    <div class="phen-controls" aria-label="มุมมอง">
      <button type="button" class="reader-action" data-view="space" aria-pressed="true">เงาจากอวกาศ</button>
      <button type="button" class="reader-action" data-view="ground" aria-pressed="false">จานอาทิตย์จากพื้นโลก</button>
      <label><input type="checkbox" data-shadow checked> แสดงเงา</label>
      <label><input type="checkbox" data-labels checked> แสดงป้าย</label>
    </div>
    <div class="phen-viewport">
      <div class="phen-space" data-space tabindex="0" aria-label="ฉากสามมิติ ลากหรือกดลูกศรเพื่อหมุน"></div>
      <div class="phen-ground" data-ground hidden>
        <svg viewBox="0 0 320 210" role="img" aria-label="จานดวงอาทิตย์และดวงจันทร์ที่เห็นจากพื้นโลก">
          <defs>
            <radialGradient id="phen-sun-disc"><stop stop-color="#fff1c5"/><stop offset=".72" stop-color="#f6b66e"/><stop offset="1" stop-color="#d77c37"/></radialGradient>
            <radialGradient id="phen-sun-corona"><stop offset=".45" stop-color="#fff3d6"/><stop offset=".57" stop-color="#eddbc9" stop-opacity=".86"/><stop offset=".82" stop-color="#aeadbe" stop-opacity=".27"/><stop offset="1" stop-color="#a2a6bd" stop-opacity="0"/></radialGradient>
            <linearGradient id="phen-moon-shadow" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#0a0e18"/><stop offset="1" stop-color="#020409"/></linearGradient>
          </defs>
          <ellipse cx="160" cy="105" rx="112" ry="84" fill="url(#phen-sun-corona)" data-corona hidden/>
          <circle cx="160" cy="105" r="64" fill="url(#phen-sun-disc)"/>
          <circle fill="url(#phen-moon-shadow)" stroke="#455165" stroke-width=".38" data-moon-disc/>
        </svg>
      </div>
    </div>
    <p class="phen-legend" data-legend>เส้นฟ้าคือแนวสายตา จุดขาวคือผู้สังเกต รอยมืดบนโลกคือบริเวณที่ดวงอาทิตย์ถูกบัง</p>
    <p class="reader-meta" data-shadow-legend>เงามืดสีฟ้า · เงามัวสีทองจาง · ส่วนต่อเงามืดสีส้ม</p>
    <p class="reader-meta" data-hint>ลากเพื่อหมุนฉาก หรือโฟกัสฉากแล้วใช้ปุ่มลูกศร</p>
    <div class="phen-controls">
      <button type="button" class="reader-action" data-play title="เลื่อนดวงจันทร์ผ่านแนวร่วมทิศ" aria-pressed="false">เล่น</button>
      <button type="button" class="reader-action" data-reset title="คืนค่าตัวอย่างเต็มดวง">เริ่มใหม่</button>
      <button type="button" class="reader-action" data-zoom="in" title="ขยายภาพ">ซูมเข้า</button>
      <button type="button" class="reader-action" data-zoom="out" title="ย่อภาพ">ซูมออก</button>
      <button type="button" class="reader-action" data-full>เต็มจอ</button>
      <label>ความเร็ว <select data-speed><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label>
    </div>
    <div class="phen-controls" aria-label="ตัวอย่างพร้อมทดลอง">
      ${presets.map(([id,label]) => `<button type="button" class="reader-action" data-case="${id}">${label}</button>`).join('')}
    </div>
    <div class="phen-sliders">${sliders.map(([key,label,min,max,step]) => `<label>${label} <output data-value="${key}"></output>
      <input type="range" min="${min}" max="${max}" step="${step}" data-param="${key}" title="${label}">
    </label>`).join('')}</div>
    <dl class="reader-facts phen-metrics">
      <div><dt>ผล ณ จุดสังเกต</dt><dd data-kind></dd></div>
      <div><dt>จานดวงอาทิตย์ที่ถูกบัง</dt><dd data-coverage></dd></div>
      <div><dt>เส้นผ่านศูนย์กลางปรากฏ</dt><dd data-diameters></dd></div>
      <div><dt>ระยะห่างเชิงมุมของศูนย์กลาง</dt><dd data-separation></dd></div>
    </dl>
    <section class="phen-guide" aria-label="โหมดแนะนำ">
      <button type="button" class="reader-action" data-guide>เริ่มโหมดแนะนำ</button>
      <div data-guide-box hidden><p data-guide-text aria-live="polite"></p><button class="reader-action" type="button" data-guide-prev>ขั้นก่อน</button> <button class="reader-action" type="button" data-guide-next>ขั้นถัดไป</button></div>
    </section>
  </div>`;
}

export function mountSolarEclipse(host) {
  host.innerHTML = labMarkup();
  const lab = host.firstElementChild;
  const query = selector => lab.querySelector(selector);
  const space = query('[data-space]');
  const ground = query('[data-ground]');
  const stopEvent = new AbortController();
  const {signal} = stopEvent;
  const number = new Intl.NumberFormat('th-TH', {maximumFractionDigits: 2});
  const params = {...eclipsePresets.total};
  let view;
  let playing = false;
  let animation = 0;
  let last;
  let guideIndex = -1;
  let groundScale = 1;
  let useGround = false;

  function setView(value) {
    useGround = value === 'ground';
    space.hidden = useGround;
    ground.hidden = !useGround;
    query('[data-eclipse-title]').textContent=useGround?'จานอาทิตย์จากตำแหน่งผู้สังเกต':'เงาดวงจันทร์ที่พาดโลก';
    query('[data-eclipse-cue]').textContent=useGround?'เทียบจานทั้งสองและเปอร์เซ็นต์ที่ถูกบัง ลองเลือกเต็มดวง วงแหวน และบางส่วนสลับกัน':'ลองเลื่อนจุดสังเกตบนโลกตามรอยเงา แล้วสลับไปดูว่าจานดวงอาทิตย์ถูกบังแค่ไหน';
    for (const button of lab.querySelectorAll('[data-view]')) button.setAttribute('aria-pressed', String(button.dataset.view === value));
    update();
  }

  function update() {
    const moon = moonPosition(params);
    const result = eclipseAt(surfacePoint(params.observer), moon);
    for (const [key, , , , , unit] of sliders) {
      query(`[data-param="${key}"]`).value = params[key];
      query(`[data-value="${key}"]`).textContent = `${number.format(params[key])} ${unit}`;
    }
    query('[data-kind]').textContent = names[result.kind];
    query('[data-coverage]').textContent = `${(result.covered * 100).toFixed(2)}%`;
    query('[data-diameters]').textContent = `อาทิตย์ ${(2 * result.s / RAD * 60).toFixed(2)}′ · จันทร์ ${(2 * result.m / RAD * 60).toFixed(2)}′`;
    query('[data-separation]').textContent = `${(result.separation / RAD * 60).toFixed(2)}′`;
    const disc = query('[data-moon-disc]');
    disc.setAttribute('r', (64 * result.m / result.s).toFixed(3));
    disc.setAttribute('cx', (160 + 64 * result.skyX / result.s).toFixed(3));
    disc.setAttribute('cy', (105 - 64 * result.skyY / result.s).toFixed(3));
    query('[data-corona]').style.display = result.kind === 'total' ? '' : 'none';
    query('[data-corona]').removeAttribute('hidden');
    query('[data-legend]').hidden = !query('[data-labels]').checked || useGround;
    query('[data-shadow-legend]').hidden = !query('[data-shadow]').checked || !query('[data-labels]').checked || useGround;
    if (!useGround) view?.update(moon,params.observer,query('[data-shadow]').checked,query('[data-labels]').checked);
  }

  function stop() {
    playing = false;
    cancelAnimationFrame(animation);
    last = undefined;
    query('[data-play]').textContent = 'เล่น';
    query('[data-play]').setAttribute('aria-pressed', 'false');
  }
  function tick(now) {
    if (!playing || !host.isConnected || document.hidden) return stop();
    if (last !== undefined) {
      if (now - last < 31) {
        animation = requestAnimationFrame(tick);
        return;
      }
      const delta = Math.min(.075, (now - last) / 1000);
      params.along += delta * 1300 * Number(query('[data-speed]').value);
      if (params.along > 8900) params.along = -8900;
      update();
    }
    last = now;
    animation = requestAnimationFrame(tick);
  }
  function usePreset(id) {
    stop();
    Object.assign(params, eclipsePresets[id]);
    update();
  }
  function showGuide(index) {
    guideIndex = index;
    query('[data-guide-box]').hidden = index < 0;
    query('[data-guide]').textContent = index < 0 ? 'เริ่มโหมดแนะนำ' : 'ออกจากโหมดแนะนำ';
    if (index < 0) return;
    usePreset(guide[index][0]);
    setView(index >= 2 ? 'ground' : 'space');
    query('[data-guide-text]').textContent = `ขั้น ${index + 1} จาก ${guide.length} · ${guide[index][1]}`;
    query('[data-guide-prev]').disabled = index === 0;
    query('[data-guide-next]').disabled = index === guide.length - 1;
  }

  lab.addEventListener('input', event => {
    const key = event.target.dataset.param;
    if (key) {
      stop();
      params[key] = Number(event.target.value);
    }
    update();
  }, {signal});
  lab.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const data = button.dataset;
    if (data.view) setView(data.view);
    if (data.case) usePreset(data.case);
    if ('reset' in data) {
      usePreset('total');
      view?.reset();
      groundScale = 1;
      ground.querySelector('svg').style.transform = '';
    }
    if ('play' in data) {
      if (playing) return stop();
      playing = true;
      query('[data-play]').textContent = 'หยุด';
      query('[data-play]').setAttribute('aria-pressed', 'true');
      animation = requestAnimationFrame(tick);
    }
    if (data.zoom) {
      const factor = data.zoom === 'in' ? .8 : 1.25;
      if (!useGround) view?.zoom(factor);
      else {
        groundScale = Math.max(.65, Math.min(1.65, groundScale / factor));
        ground.querySelector('svg').style.transform = `scale(${groundScale})`;
      }
    }
    if ('full' in data) {
      const action = document.fullscreenElement ? document.exitFullscreen() : lab.requestFullscreen?.();
      action?.catch(() => { query('[data-hint]').textContent = 'เบราว์เซอร์นี้เปิดเต็มจอไม่ได้'; });
    }
    if ('guide' in data) showGuide(guideIndex < 0 ? 0 : -1);
    if ('guidePrev' in data) showGuide(Math.max(0, guideIndex - 1));
    if ('guideNext' in data) showGuide(Math.min(guide.length - 1, guideIndex + 1));
  }, {signal});
  query('[data-full]').disabled = !document.fullscreenEnabled;
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); }, {signal});
  const visibleObserver = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) stop(); });
  visibleObserver.observe(lab);
  host.addEventListener('phenomena-close', () => {
    stop();
    visibleObserver.disconnect();
    stopEvent.abort();
    view?.dispose();
  }, {once: true});
  update();
  function useSkyFallback() {
    if(signal.aborted||!host.isConnected)return;
    view=undefined;
    query('[data-view="space"]').disabled=true;
    query('[data-hint]').textContent='แสดงภาพจากพื้นโลกเมื่อเปิดฉากสามมิติไม่ได้';
    setView('ground');
  }
  import('./eclipse-scene.mjs').then(({createEclipseView}) => {
    if (signal.aborted || !host.isConnected) return;
    view = createEclipseView(space,useSkyFallback);
    update();
  }).catch(useSkyFallback);
}

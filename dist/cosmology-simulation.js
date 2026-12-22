const COSMOLOGY_SCENES = [
  {name: 'เอกภพร้อนและหนาแน่น', time: 'เอกภพยุคต้น', desc: 'ลองมองจุดที่กระจายเต็มภาพ จุดแทนสสารในบริเวณหนึ่งของเอกภพ การขยายตัวทำให้ระยะระหว่างจุดเพิ่มขึ้นทั่วบริเวณ', scale: .56, glow: .74, stars: .12, web: 0},
  {name: 'กำเนิดนิวเคลียสเบา', time: 'ช่วงไม่กี่นาทีแรก', desc: 'เมื่อเอกภพเย็นลง โปรตอนและนิวตรอนบางส่วนรวมตัวเป็นนิวเคลียสของธาตุเบา', scale: .71, glow: .57, stars: .19, web: 0},
  {name: 'แสงไมโครเวฟพื้นหลัง', time: 'ประมาณ 380,000 ปีหลังบิกแบง', desc: 'เมื่ออะตอมเริ่มก่อตัว แสงเดินทางได้ไกลขึ้น ปัจจุบันเราตรวจวัดแสงที่หลงเหลือจากยุคนี้ได้ในย่านไมโครเวฟ', scale: .90, glow: .38, stars: .24, web: 0},
  {name: 'ยุคมืดและการรวมตัวของก๊าซ', time: 'หลังเกิดอะตอมและก่อนดาวรุ่นแรก', desc: 'หลังแสงพื้นหลังเดินทางได้อย่างอิสระ เอกภพยังไม่มีดาว ก๊าซค่อย ๆ ไหลเข้าสู่บริเวณที่มีสสารหนาแน่นกว่า', scale: 1.00, glow: .10, stars: .30, web: .50},
  {name: 'ดาวและกาแล็กซียุคแรก', time: 'หลายร้อยล้านปีแรก', desc: 'ก๊าซบางแห่งยุบตัวจนเกิดดาวรุ่นแรก กาแล็กซีเติบโตในบริเวณที่สสารรวมตัว ภาพแทนบริเวณเหล่านั้นด้วยกลุ่มจุดสว่าง', scale: 1.11, glow: .07, stars: .88, web: .80},
  {name: 'โครงข่ายกาแล็กซีและเอกภพปัจจุบัน', time: 'ประมาณ 13.8 พันล้านปีหลังบิกแบง', desc: 'กาแล็กซีกระจุกอยู่ตามเส้นใยและกลุ่มของโครงข่ายเอกภพ การวัดจากซูเปอร์โนวาระยะไกลบ่งชี้ว่าการขยายตัวในยุคปัจจุบันกำลังเร่งขึ้น', scale: 1.26, glow: .035, stars: .97, web: 1},
];

const COSMOLOGY_FUTURES = {
  expansion: [
    {name: 'อนาคต · ขยายตัวต่อ', time: 'อนาคต หากพลังงานมืดคงที่', desc: 'ระยะระหว่างกระจุกที่อยู่ห่างกันมากเพิ่มขึ้นต่อไป ส่วนระบบที่แรงโน้มถ่วงยึดไว้ยังอยู่รวมกันได้', scale: 1.64, glow: .02, stars: .74, web: 1},
    {name: 'ระยะไกล · เอกภพเย็นลง', time: 'อนาคตไกลภายใต้สมมติฐานเดิม', desc: 'หากการขยายตัวดำเนินต่อ เอกภพจะยิ่งเจือจางและเย็นลง เมื่อการเกิดดาวช้าลงและดาวที่มีอยู่สิ้นอายุ แสงดาวก็ลดลงตามเวลา', scale: 2.15, glow: .005, stars: .25, web: 1},
  ],
  contraction: [
    {name: 'สมมติฐาน · การขยายตัวกลับทิศ', time: 'กรณีสมมติที่การขยายตัวหยุดแล้วกลับทิศ', desc: 'ลองสังเกตว่าระยะระหว่างกระจุกลดลงอย่างไร หากเงื่อนไขทางจักรวาลวิทยาเปลี่ยนพอให้เกิดการหดตัว ภาพกรณีนี้ใช้เปรียบเทียบกับหลักฐานปัจจุบันที่ชี้ว่าการขยายตัวกำลังเร่งขึ้น', scale: 1.02, glow: .13, stars: .78, web: 1},
    {name: 'สมมติฐาน · การหดกลับครั้งใหญ่', time: 'ปลายทางของแบบจำลองสมมติ Big Crunch', desc: 'เมื่อระยะห่างลดลง เอกภพในแบบจำลองนี้ร้อนและหนาแน่นขึ้น หนังสือใช้การหดกลับเป็นภาพเปรียบเทียบกับการม้วนฟ้าใน 21:104', scale: .59, glow: .62, stars: .33, web: .82},
  ],
};

function renderCosmologySimulation({scene, future = "expansion"} = {}) {
  const fixed = scene !== undefined;
  return `
    <section class="reader-lab cosmology-lab" aria-labelledby="cosmoLabTitle" ${fixed ? `data-fixed-scene="${scene}"` : ''}>
      <h3 id="cosmoLabTitle">จากเอกภพยุคแรกถึงอนาคต · แบบจำลองสามมิติ</h3>
      <div class="reader-controls" ${fixed ? 'hidden' : ''}>
        <label for="cosmoStageSelect">ช่วงเวลา</label>
        <select id="cosmoStageSelect"></select>
        <label for="cosmoFuture">ฉากอนาคต</label>
        <select id="cosmoFuture">
          <option value="expansion">ขยายตัวต่อ</option>
          <option value="contraction" ${future === 'contraction' ? 'selected' : ''}>สมมติฐานการหดกลับ</option>
        </select>
      </div>
      <figure class="reader-simulation">
        <div class="sim-canvas-wrap">
          <canvas id="cosmo3dCanvas" tabindex="0" role="img" aria-label="ฉากสามมิติของเอกภพ" aria-describedby="cosmoCanvasHelp"></canvas>
        </div>
        <figcaption id="cosmoCanvasHelp">ขนาด ระยะทาง และเวลาย่อส่วนเพื่ออธิบายปรากฏการณ์ · ลากเพื่อหมุน หรือใช้ปุ่มลูกศรเมื่อเลือกภาพ กด + หรือ − เพื่อซูม เส้น A–B ช่วยเทียบระยะในแต่ละช่วง สี ระยะ และเวลาเป็นสัญลักษณ์ มุมกล้องมองบริเวณตัวอย่างของเอกภพ</figcaption>
      </figure>
      <div class="reader-controls">
        <button id="cosmoBack" ${fixed ? 'hidden' : ''} class="reader-action" type="button">ช่วงก่อนหน้า</button>
        <button id="cosmoNext" ${fixed ? 'hidden' : ''} class="reader-action" type="button">ช่วงถัดไป</button>
        <button id="cosmoPause" ${fixed ? 'hidden' : ''} class="reader-action" type="button" aria-pressed="false">เล่นตามเวลา</button>
        <button data-cosmo-zoom="in" class="reader-action" type="button">ซูมเข้า</button>
        <button data-cosmo-zoom="out" class="reader-action" type="button">ซูมออก</button>
        <button id="cosmoResetView" class="reader-action" type="button">คืนมุมมอง</button>
      </div>
      <div class="reader-prose" aria-live="polite">
        <dl class="reader-facts"><div><dt>ช่วงเวลา</dt><dd id="cosmoTimeVal"></dd></div></dl>
        <p id="cosmoDescText"></p>
        <p id="cosmoVerseText"></p>
        <p class="reader-meta"><a href="https://science.nasa.gov/universe/overview/">NASA · ประวัติและอนาคตของเอกภพ</a> · <a href="https://science.nasa.gov/asset/webb/first-stars-timeline-of-the-universe/">NASA Webb · ลำดับเวลาของเอกภพ</a></p>
      </div>
      ${fixed ? '' : renderCosmologyPhoto('webb-deep-field.webp', 'สนามลึกของกระจุกกาแล็กซี SMACS 0723 · NASA, ESA, CSA, STScI')}
    </section>`;
}

function makeCosmologyParticles(count) {
  let seed = 24871;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const coordinate = () => random() * 2 - 1;
  const clusters = Array.from({length: 18}, () => [coordinate(), coordinate(), coordinate()]);
  return Array.from({length: count}, () => {
    const first = clusters[Math.floor(random() * clusters.length)];
    const second = clusters[Math.floor(random() * clusters.length)];
    const filament = random() < .4 ? random() : 0;
    const halo = filament ? .05 : .18;
    return {
      diffuse: [coordinate(), coordinate(), coordinate()],
      web: first.map((value, axis) => value + (second[axis] - value) * filament + coordinate() * halo),
      brightness: .25 + random() * .75,
      radius: .55 + random() ** 3 * 1.85,
    };
  });
}

function initCosmologySimulation(container) {
  const canvas = container.querySelector('#cosmo3dCanvas');
  const select = container.querySelector('#cosmoStageSelect');
  const future = container.querySelector('#cosmoFuture');
  const back = container.querySelector('#cosmoBack');
  const next = container.querySelector('#cosmoNext');
  const play = container.querySelector('#cosmoPause');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const {signal} = controller;
  const particles = makeCosmologyParticles(canvas.clientWidth < 560 ? 520 : 1020);
  const warmLight = ['#ffe7c3', '#ffd79c', '#fba96c'];
  const anchors = [[-.32, .16, .05], [.35, -.20, -.07]];
  const coldLight = ['#d5e8ff', '#99beef', '#fff2dc'];
  let scenes = [];
  let index = Number(canvas.closest('.cosmology-lab').dataset.fixedScene || 0);
  let shown = COSMOLOGY_SCENES[0];
  let from = shown;
  let changedAt = -Infinity;
  let frame = 0;
  let playback = 0;
  let playing = false;
  let pointer;
  let yaw = .36;
  let pitch = -.22;
  let zoom = 1;
  let width;
  let height;
  let ctx;
  let backdrop;
  const bounded = (value, min, max) => Math.max(min, Math.min(max, value));
  const interpolate = (a, b, t) => a + (b - a) * t;

  function draw(time = performance.now()) {
    if (!ctx) return;
    const target = scenes[index];
    const t = reduced.matches ? 1 : bounded((time - changedAt) / 720, 0, 1);
    const ease = t * t * (3 - 2 * t);
    const scale = interpolate(from.scale, target.scale, ease);
    const glow = interpolate(from.glow, target.glow, ease);
    const stars = interpolate(from.stars, target.stars, ease);
    const web = interpolate(from.web, target.web, ease);
    shown = {scale, glow, stars, web};
    const unit = Math.min(width, height) * .40 * scale * zoom;
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const cosX = Math.cos(pitch), sinX = Math.sin(pitch);
    ctx.globalAlpha = 1;
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, width, height);
    if (glow > .01) {
      const light = ctx.createLinearGradient(0, 0, width, height);
      light.addColorStop(0, '#723b33');
      light.addColorStop(.47, '#a65941');
      light.addColorStop(1, '#261d34');
      ctx.globalAlpha = glow * .52;
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, width, height);
    }
    for (let i = 0; i < particles.length; i++) {
      const particle = particles[i];
      const x = interpolate(particle.diffuse[0], particle.web[0], web);
      const y = interpolate(particle.diffuse[1], particle.web[1], web);
      const z = interpolate(particle.diffuse[2], particle.web[2], web);
      const rotatedX = x * cosY - z * sinY;
      const rotatedZ = x * sinY + z * cosY;
      const rotatedY = y * cosX - rotatedZ * sinX;
      const depth = y * sinX + rotatedZ * cosX;
      const perspective = 3.6 / (3.6 + depth);
      const sx = width / 2 + rotatedX * perspective * unit;
      const sy = height / 2 + rotatedY * perspective * unit;
      const radius = particle.radius * perspective * (.66 + .34 * stars);
      const luminance = bounded(particle.brightness * (stars + glow * .65) * perspective, 0, 1);
      if (sx < -radius || sy < -radius || sx > width + radius || sy > height + radius) continue;
      const palette = glow > .22 && i % 7 < 5 ? warmLight : coldLight;
      ctx.fillStyle = palette[i % palette.length];
      if (particle.radius > 1.6) {
        ctx.globalAlpha = luminance * .20;
        ctx.fillRect(sx - radius, sy - radius, radius * 2, radius * 2);
      }
      ctx.globalAlpha = luminance;
      ctx.fillRect(sx - radius / 2, sy - radius / 2, radius, radius);
    }
    ctx.globalAlpha = 1;
    const markers = anchors.map(([x, y, z]) => {
      const rotatedZ = x * sinY + z * cosY;
      const perspective = 3.6 / (3.6 + y * sinX + rotatedZ * cosX);
      return [
        width / 2 + (x * cosY - z * sinY) * perspective * unit,
        height / 2 + (y * cosX - rotatedZ * sinX) * perspective * unit,
      ];
    });
    ctx.strokeStyle = '#d9cbaaab';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(...markers[0]);
    ctx.lineTo(...markers[1]);
    ctx.stroke();
    ctx.font = '12px system-ui';
    ctx.fillStyle = '#fff0cc';
    markers.forEach(([x, y], i) => {
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillText(i ? 'B' : 'A', x + 6, y - 6);
    });
    if (t < 1 && !document.hidden) requestDraw();
  }

  function requestDraw() {
    if (frame) return;
    frame = requestAnimationFrame(time => {
      frame = 0;
      draw(time);
    });
  }

  function resize() {
    width = Math.round(canvas.clientWidth);
    height = Math.round(canvas.clientHeight);
    if (!width || !height) return;
    ctx = logicalCanvas(canvas, width, height);
    if (!ctx) return;
    backdrop = ctx.createLinearGradient(0, 0, width, height);
    backdrop.addColorStop(0, '#131e30');
    backdrop.addColorStop(1, '#050910');
    requestDraw();
  }

  function stop() {
    clearTimeout(playback);
    playing = false;
    play.setAttribute('aria-pressed', 'false');
    play.textContent = 'เล่นตามเวลา';
  }

  function setScene(nextIndex) {
    index = bounded(nextIndex, 0, scenes.length - 1);
    const scene = scenes[index];
    from = shown;
    changedAt = performance.now();
    select.value = String(index);
    back.disabled = index === 0;
    next.disabled = index === scenes.length - 1;
    container.querySelector('#cosmoTimeVal').textContent = scene.time;
    container.querySelector('#cosmoDescText').textContent = scene.desc;
    container.querySelector('#cosmoVerseText').textContent = index <= 2
      ? 'อ่านคู่กับการสร้างฟ้าและแผ่นดินในอัล-อัมบิยาอ์ 21:30 และฟุศศิลัต 41:11–12 ในบทอ่านการกำเนิดจักรวาล'
      : index < COSMOLOGY_SCENES.length
        ? 'อ่านคู่กับความกว้างใหญ่ของฟ้าในอัซ-ซาริยาต 51:47 ในบทอ่านการกำเนิดจักรวาล'
        : 'อ่านเรื่องการม้วนฟ้าและการสร้างใหม่ในอัล-อัมบิยาอ์ 21:104 แยกจากฉากอนาคตทางฟิสิกส์ในภาพนี้';
    canvas.setAttribute('aria-label', `ฉากสามมิติ · ${scene.name}`);
    requestDraw();
  }

  function updateScenarios(chooseFuture = false) {
    scenes = [...COSMOLOGY_SCENES, ...COSMOLOGY_FUTURES[future.value]];
    select.replaceChildren(...scenes.map((scene, i) => new Option(scene.name, i)));
    setScene(chooseFuture ? Math.max(index, COSMOLOGY_SCENES.length) : index);
  }

  function advance() {
    if (!playing) return;
    if (index === scenes.length - 1) stop();
    else {
      setScene(index + 1);
      playback = setTimeout(advance, 3600);
    }
  }

  function changeScene(value) {
    stop();
    setScene(value);
  }

  select.addEventListener('change', () => changeScene(Number(select.value)), {signal});
  future.addEventListener('change', () => { stop(); updateScenarios(true); }, {signal});
  back.addEventListener('click', () => changeScene(index - 1), {signal});
  next.addEventListener('click', () => changeScene(index + 1), {signal});
  play.addEventListener('click', () => {
    if (playing) {
      stop();
      return;
    }
    if (index === scenes.length - 1) setScene(0);
    playing = true;
    play.setAttribute('aria-pressed', 'true');
    play.textContent = 'หยุดเล่นตามเวลา';
    playback = setTimeout(advance, 3600);
  }, {signal});

  function changeView(dx, dy, ratio = 1) {
    yaw = (yaw + dx) % (2 * Math.PI);
    pitch = bounded(pitch + dy, -1.2, 1.2);
    zoom = bounded(zoom * ratio, .65, 1.9);
    requestDraw();
  }

  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = {id: event.pointerId, x: event.clientX, y: event.clientY};
    canvas.setPointerCapture(pointer.id);
  }, {signal});
  canvas.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId) return;
    changeView((event.clientX - pointer.x) * .012, (event.clientY - pointer.y) * .012);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  }, {signal});
  canvas.addEventListener('lostpointercapture', () => { pointer = undefined; }, {signal});
  canvas.addEventListener('keydown', event => {
    const directions = {ArrowLeft: [-.14, 0], ArrowRight: [.14, 0], ArrowUp: [0, -.14], ArrowDown: [0, .14], '+': [0, 0, 1.15], '=': [0, 0, 1.15], '-': [0, 0, 1 / 1.15]};
    if (!Object.hasOwn(directions, event.key)) return;
    event.preventDefault();
    changeView(...directions[event.key]);
  }, {signal});
  for (const button of container.querySelectorAll('[data-cosmo-zoom]')) {
    button.addEventListener('click', () => changeView(0, 0, button.dataset.cosmoZoom === 'in' ? 1.2 : 1 / 1.2), {signal});
  }
  container.querySelector('#cosmoResetView').addEventListener('click', () => {
    yaw = .36;
    pitch = -.22;
    zoom = 1;
    requestDraw();
  }, {signal});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  }, {signal});
  canvas.addEventListener('cosmology-close', () => {
    stop();
    cancelAnimationFrame(frame);
    observer.disconnect();
    controller.abort();
  }, {once: true, signal});

  const observer = new ResizeObserver(resize);
  updateScenarios();
  observer.observe(canvas);
}

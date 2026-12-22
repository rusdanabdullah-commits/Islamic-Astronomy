const portraitSources = {
  khwarizmi: [['khwarizmi', 'ภาพบนแสตมป์อัล-คาวาริศมี', 'อัลฟาลัก · รูป 1.1 ก.']],
  battani: [['battani', 'ภาพประกอบอัล-บาตานีกับแอสโทรเลบ', 'อัลฟาลัก · รูป 1.2']],
  farghani: [['farghani', 'ภาพประกอบอัล-ฟัรฆอนี', 'อัลฟาลัก · รูป 1.3 ก.']],
  buzjani: [['buzjani', 'ภาพประกอบอบู วาฟา อัล-บุซจานี', 'อัลฟาลัก · รูป 1.3 ข.']],
  biruni: [['biruni', 'ภาพอัล-ไบรูนีบนแสตมป์ซีเรีย', 'อัลฟาลัก · รูป 1.4 ก.']],
  zarqali: [['../learn-astrolabe', 'ตัวอย่างแอสโทรเลบของอุมัร อิบนุ ยูซุฟ สำหรับเทียบชนิดเครื่องมือ', 'The Metropolitan Museum of Art · Open Access', 'https://www.metmuseum.org/art/collection/search/444408']],
  tusi: [['tusi', 'ภาพอัต-ตูซีบนแสตมป์', 'อัลฟาลัก · รูป 1.5 ก.']],
  shatir: [['shatir', 'แผนภาพแบบจำลองดวงจันทร์ของอิบนุ อัช-ชาฏิร', 'Wikimedia Commons · สาธารณสมบัติ', 'https://commons.wikimedia.org/wiki/File:Ibn-al-shatir2.gif']],
  ulughbeg: [['ulughbeg', 'อูลัก เบคและหอดูดาวบนแสตมป์', 'อัลฟาลัก · รูป 1.6']]
};

function scholarVisual(id) {
  if (!portraitSources[id]) return '';
  return `<div class="scholar-visuals">${portraitSources[id].map(([file, caption, credit, url]) => `
    <figure><img src="portraits/${file}.webp" alt="${caption}" loading="lazy" decoding="async">
      <figcaption>${url ? caption : "ภาพประกอบทางประวัติศาสตร์ · " + caption}<br>${url ? `<a href="${url}" target="_blank" rel="noopener">${credit}</a>` : credit}</figcaption>
    </figure>`).join('')}</div>`;
}

function logicalCanvas(canvas, width, height, enlargement = 1) {
  const ratio = Math.min(4, Math.min(3, Math.max(1, window.devicePixelRatio || 1)) * enlargement);
  const pixelsWide = Math.round(width * ratio);
  const pixelsHigh = Math.round(height * ratio);
  if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
  if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
  const ctx = canvas.getContext('2d');
  ctx?.setTransform(pixelsWide / width, 0, 0, pixelsHigh / height, 0, 0);
  return ctx;
}

let atlasRequest;
let skyFieldRequest;
const starNameMeanings = {
  Polaris: 'ดาวขั้วฟ้าเหนือ',
  Aldebaran: 'ผู้ติดตามกระจุกดาวลูกไก่',
  Altair: 'นกที่กำลังบิน',
  Mintaka: 'เข็มขัด',
  Alnitak: 'สายคาดเอว',
  Alnilam: 'สายไข่มุก',
  Rigel: 'เท้าของนายพราน',
  Fomalhaut: 'ปากปลา',
  Sirius: 'ชื่อ Sirius มาจากภาษากรีก ชื่ออาหรับคือ الشِّعْرَى (อัช-ชิอฺรอ) ในอัลกุรอาน 53:49'
};

function loadSkyField() {
  skyFieldRequest ??= fetch('sky-star-field.json').then(response => {
    if (!response.ok) throw new Error('Sky field unavailable');
    return response.json();
  }).catch(() => {
    skyFieldRequest = undefined;
    return [];
  });
  return skyFieldRequest;
}
function constellationChartMarkup(index) {
  return `<details class="star-chart" ontoggle="openConstellationChart(this, ${index})">
    <summary>ดูแผนภาพและเส้นเชื่อมดาว</summary>
    <div class="star-chart-content"><p role="status">กำลังโหลดข้อมูลดาว…</p></div>
  </details>`;
}

async function openConstellationChart(disclosure, index) {
  if (!disclosure.open || disclosure.dataset.loaded) return;
  disclosure.dataset.loaded = 'loading';
  const group = CONSTELLATIONS_88[index];
  const content = disclosure.querySelector('.star-chart-content');
  try {
    atlasRequest ??= fetch('constellation-atlas.json').then(response => {
      if (!response.ok) throw new Error('Atlas unavailable');
      return response.json();
    }).catch(error => {
      atlasRequest = null;
      throw error;
    });
    const data = (await atlasRequest)[group.atlasKey || group.en];
    if (!disclosure.isConnected) return;
    if (!data) throw new Error('Group missing');
    const field = await loadSkyField();
    if (!disclosure.isConnected) return;
    const names = data.stars.map((star, i) => star[2] || 'จุดดาว ' + (i + 1));
    content.innerHTML = `
      <canvas width="640" height="380" role="img" aria-label="เส้นเชื่อมดาวใน${group.th}"></canvas>
      <div class="star-chart-controls">
        <label><input type="checkbox" checked class="show-star-lines"> แสดงเส้นเชื่อม</label>
        <label><input type="checkbox" class="show-star-names"> แสดงชื่อดาว</label>
        <label><input type="checkbox" class="animate-stars"> ดาววิบวับ</label>
        <label>เลือกดาว <select class="chart-star-picker">
          <option value="">ดูทั้งกลุ่ม</option>
          ${names.map((name, i) => `<option value="${i}">${name}</option>`).join('')}
        </select></label>
      </div>
      <p class="star-chart-reading" aria-live="polite"></p>
      <details><summary>รายชื่อคู่ดาวที่เชื่อมกัน</summary><ul class="star-edge-list"></ul></details>
      <p class="reader-meta">ตำแหน่งดาวและอันดับความสว่างปรากฏจากแค็ตตาล็อก · แสงวิบวับเป็นภาพจำลอง ·
        <a href="https://astronomycenter.net/pdf/polasik.pdf">ที่มาชื่อดาวเข็มขัดนายพราน</a> ·
        <a href="https://github.com/astronexus/HYG-Database/tree/c7f7f883fe678cc7680169a50ccd7dcc49b060ce/hyg/CURRENT">HYG</a> · <a href="https://github.com/Stellarium/stellarium/tree/9f90179f171adb5d073ee9cabf863b86b261033d/skycultures/modern">Stellarium</a> ·
        <a href="constellation-data-license.txt">สัญญาอนุญาต</a></p>`;
    const canvas = content.querySelector('canvas');
    const picker = content.querySelector('.chart-star-picker');
    const lines = content.querySelector('.show-star-lines');
    const labels = content.querySelector('.show-star-names');
    const motion = content.querySelector('.animate-stars');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    motion.checked = !reducedMotion.matches;
    const project = constellationProjection(data.stars);
    const points = data.stars.map(star => project(...star));
    const fieldPoints = field.flatMap(([ra, dec, magnitude, color]) => {
      const [x, y] = project(ra, dec);
      return x >= 0 && x <= 640 && y >= 0 && y <= 380 ? [[x, y, magnitude, color]] : [];
    });
    let active = null;
    let neighbors = new Set();
    let frame = 0;
    let previous = 0;
    let inView = true;
    function draw(time = 0) {
      drawConstellationChart(canvas, data, points, edges, names, active, neighbors,
        lines.checked, labels.checked, fieldPoints, time);
    }
    function animate(time) {
      frame = 0;
      if (!motion.checked || !inView || !disclosure.isConnected || !canvas.getBoundingClientRect().width || document.hidden) return;
      if (time - previous >= 65) {
        draw(time / 1000);
        previous = time;
      }
      frame = requestAnimationFrame(animate);
    }
    function sync() {
      active = picker.value === '' ? null : Number(picker.value);
      neighbors = new Set(edges.filter(edge => edge.includes(active)).map(edge => edge.find(i => i !== active)));
      const meaning = starNameMeanings[names[active]];
      content.querySelector('.star-chart-reading').textContent = active === null
        ? 'เลือกดาวเพื่อดูอันดับความสว่าง ชื่อ และเส้นเชื่อม'
        : `${names[active]}${meaning ? ' · ความหมาย: ' + meaning : ''} · โชติมาตรปรากฏ ${data.stars[active][3].toFixed(2)}` +
          (neighbors.size ? ' · เชื่อมกับ ' + [...neighbors].map(i => names[i]).join(', ') : '');
      draw();
      if (motion.checked && inView && !frame && canvas.getBoundingClientRect().width) frame = requestAnimationFrame(animate);
    }
    const section = disclosure.parentElement.closest('details');
    section?.addEventListener('toggle', sync);
    disclosure.addEventListener('toggle', sync);
    if (typeof IntersectionObserver === 'function') {
      const observer = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (!disclosure.isConnected) observer.disconnect();
        else if (inView) sync();
      });
      observer.observe(canvas);
    }
    const edges = [];
    const seen = new Set();
    for (const path of data.paths) {
      for (let i = 1; i < path.length; i += 1) {
        const pair = [path[i - 1], path[i]].sort((a, b) => a - b);
        if (pair[0] === pair[1] || seen.has(pair.join(':'))) continue;
        seen.add(pair.join(':'));
        edges.push(pair);
      }
    }
    content.querySelector('.star-edge-list').replaceChildren(...edges.map(([a, b]) => {
      const row = document.createElement('li');
      row.textContent = names[a] + ' ↔ ' + names[b];
      return row;
    }));
    content.addEventListener('change', sync);
    canvas.addEventListener('click', event => {
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width * 640;
      const y = (event.clientY - rect.top) / rect.height * 380;
      let closest = null;
      let distance = 23;
      points.forEach(([sx, sy], i) => {
        const next = Math.hypot(sx - x, sy - y);
        if (next < distance) {
          closest = i;
          distance = next;
        }
      });
      if (closest === null) return;
      picker.value = String(closest);
      sync();
    });
    sync();
    disclosure.dataset.loaded = 'ready';
  } catch {
    delete disclosure.dataset.loaded;
    content.textContent = 'โหลดแผนภาพไม่สำเร็จ ลองปิดแล้วเปิดอีกครั้ง';
  }
}

function constellationProjection(stars) {
  const radians = Math.PI / 180;
  const vector = (ra, dec) => {
    const a = ra * radians;
    const d = dec * radians;
    return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
  };
  const vectors = stars.map(([ra, dec]) => vector(ra, dec));
  const [x, y, z] = vectors.reduce(([a, b, c], [p, q, r]) => [a + p, b + q, c + r], [0, 0, 0]);
  const a = Math.atan2(y, x);
  const d = Math.atan2(z, Math.hypot(x, y));
  const [sinA, cosA, sinD, cosD] = [Math.sin(a), Math.cos(a), Math.sin(d), Math.cos(d)];
  function tangent([p, q, r]) {
    const forward = p * cosD * cosA + q * cosD * sinA + r * sinD;
    if (forward <= 0) return [NaN, NaN];
    return [(p * sinA - q * cosA) / forward, (p * sinD * cosA + q * sinD * sinA - r * cosD) / forward];
  }
  const points = vectors.map(tangent);
  const xs = points.map(point => point[0]);
  const ys = points.map(point => point[1]);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
  const scale = Math.min(520 / Math.max(right - left, .001), 285 / Math.max(bottom - top, .001));
  return (ra, dec) => {
    const [px, py] = tangent(vector(ra, dec));
    return [320 + (px - (left + right) / 2) * scale, 190 + (py - (top + bottom) / 2) * scale];
  };
}

function drawConstellationChart(canvas, data, points, edges, names, active, neighbors, showLines, showNames, field, time) {
  const ctx = logicalCanvas(canvas, 640, 380);
  if (!ctx) return;
  ctx.fillStyle = '#060a13';
  ctx.fillRect(0, 0, 640, 380);
  for (const [x, y, mag, bv] of field) {
    const flux = Math.pow(10, -.4 * mag);
    const pulse = time ? 1 + .14 * Math.sin(time * 2.4 + x * .71 + y) : 1;
    ctx.globalAlpha = Math.min(.82, (.14 + Math.pow(flux, .26) * .55) * pulse);
    ctx.fillStyle = bv == null ? '#e2e8f6' : bv < .28 ? '#bacfff' : bv > .85 ? '#ffd6ab' : '#ffefd5';
    ctx.beginPath();
    ctx.arc(x, y, Math.min(2.2, .5 + Math.pow(flux, .27) * 1.15), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (showLines) for (const [a, b] of edges) {
    const selected = a === active || b === active;
    ctx.strokeStyle = selected ? '#ffe4a3' : active === null ? '#6887ad' : '#344760';
    ctx.lineWidth = selected ? 2.8 : 1.15;
    ctx.beginPath();
    ctx.moveTo(...points[a]);
    ctx.lineTo(...points[b]);
    ctx.stroke();
  }
  points.forEach(([x, y], i) => {
    const mag = data.stars[i][3];
    const flux = Math.pow(10, -.4 * mag);
    const selected = active === i || neighbors.has(i);
    const pulse = time ? 1 + .18 * Math.sin(time * (2.3 + i % 4 * .36) + i * 2.4) : 1;
    const radius = .8 + 2.8 * Math.pow(flux, .27);
    if (mag < 2.6 || selected) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 4);
      glow.addColorStop(0, selected ? '#ffe2a4a0' : '#c9ddff80');
      glow.addColorStop(1, '#9abaff00');
      ctx.globalAlpha = Math.min(.95, (.3 + .5 * Math.sqrt(flux)) * pulse);
      ctx.fillStyle = glow;
      ctx.fillRect(x - radius * 4, y - radius * 4, radius * 8, radius * 8);
    }
    ctx.globalAlpha = selected ? 1 : Math.min(1, (.48 + Math.pow(flux, .22) * .46) * pulse);
    ctx.fillStyle = selected ? '#ffe4a3' : '#f1f6ff';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  if (!showNames) return;

  const order = points.map((_, i) => i).sort((a, b) =>
    Number(b === active) - Number(a === active) ||
    Number(neighbors.has(b)) - Number(neighbors.has(a)) ||
    data.stars[a][3] - data.stars[b][3]
  );
  const occupied = points.map(([x, y]) => ({left: x - 7, right: x + 7, top: y - 7, bottom: y + 7}));
  const fontSize = Math.max(12, Math.min(20, 640 * 12 / (canvas.getBoundingClientRect().width || 640)));
  const labelHeight = fontSize + 5;
  ctx.font = `500 ${fontSize}px Manrope, system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  for (const i of order) {
    const [x, y] = points[i];
    const width = Math.ceil(ctx.measureText(names[i]).width) + 6;
    const positions = [10, -width - 10, 23, -width - 23, 42, -width - 42]
      .flatMap(dx => [-labelHeight, 3, -labelHeight * 2, labelHeight, -labelHeight * 3, labelHeight * 2]
        .map(dy => [dx, dy]));
    const label = positions.map(([dx, dy]) => ({
      left: x + dx, right: x + dx + width, top: y + dy, bottom: y + dy + labelHeight
    })).find(box => box.left >= 3 && box.right <= 637 && box.top >= 3 && box.bottom <= 377 &&
      !occupied.some(other => box.left < other.right && box.right > other.left &&
        box.top < other.bottom && box.bottom > other.top));
    if (!label) continue;
    occupied.push(label);
    ctx.strokeStyle = '#a8b6ca';
    ctx.lineWidth = .75;
    ctx.beginPath();
    const edge = label.left > x ? label.left : label.right;
    ctx.moveTo(x + Math.sign(edge - x) * 6, y);
    ctx.lineTo(edge, label.top + labelHeight / 2);
    ctx.stroke();
    ctx.strokeStyle = '#07111d';
    ctx.lineWidth = 3;
    ctx.fillStyle = active === i || neighbors.has(i) ? '#ffe4a3' : '#f1f6ff';
    ctx.strokeText(names[i], label.left + 3, label.top + 1);
    ctx.fillText(names[i], label.left + 3, label.top + 1);
  }
}

function startHomepageExperience() {
  const welcome = document.getElementById('welcome-nudge');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let ready = true;
  let timer = 0;

  function setWelcome(open) {
    welcome.inert = !open;
    welcome.classList.toggle('is-open', open);
  }

  function updateWelcome() {
    if (window.scrollY >= Math.max(280, window.innerHeight * .48)) {
      if (ready && !timer) return;
      clearTimeout(timer);
      timer = 0;
      ready = true;
      setWelcome(false);
      return;
    }
    if (!ready || timer || window.scrollY > 150 || (location.hash && location.hash !== '#home')) return;
    timer = window.setTimeout(() => {
      timer = 0;
      if (document.body.classList.contains('dialog-open') || document.querySelector('.mobile-navigation[open], .hub-backdrop.is-open') ||
          (location.hash && location.hash !== '#home') || window.scrollY > 150) return;
      ready = false;
      setWelcome(true);
    }, reduceMotion.matches ? 0 : 850);
  }

  welcome.hidden = false;
  welcome.querySelectorAll('a, button').forEach(control => {
    control.addEventListener('click', () => {
      setWelcome(false);
      if (control.tagName === 'BUTTON') document.querySelector('.lunar-actions a')?.focus({preventScroll: true});
    });
  });
  window.addEventListener('scroll', updateWelcome, {passive: true});
  window.addEventListener('hashchange', updateWelcome);
  updateWelcome();
}

document.addEventListener('DOMContentLoaded', startHomepageExperience);

const brightSkyStars = [[2.0969,29.0904,2.07],[2.2933,59.1498,2.28],[2.3525,-45.7474,3.88],[3.309,15.1836,2.83],[4.857,-8.8239,3.56],[5.0121,-64.8748,4.23],[6.4187,-77.2542,2.82],[6.5507,-43.6798,3.93],[6.5708,-42.306,2.4],[8.25,62.9318,4.17],[9.2428,53.8969,3.69],[9.8319,30.861,3.27],[10.1267,56.5373,2.24],[10.8973,-17.9866,2.04],[11.8347,24.2672,4.08],[12.2739,57.8152,3.46],[14.1771,60.7167,2.15],[14.1883,38.4993,3.86],[16.5211,-46.7184,3.32],[17.0961,-55.2458,3.94],[17.1475,-10.1823,3.46],[17.1842,86.2571,4.24],[17.4329,35.6206,2.07],[18.9406,-68.8759,4.25],[21.0058,-8.1833,3.6],[21.4532,60.2353,2.66],[22.0914,-43.3182,3.41],[22.8128,-49.0727,3.93],[22.8709,15.3458,3.62],[24.1995,41.4055,4.1],[24.4283,-57.2368,0.45],[24.4981,48.6282,3.59],[25.9151,50.6887,4.01],[26.0172,-15.9375,3.49],[27.8651,-10.335,3.74],[28.2704,29.5788,3.42],[28.3825,19.2939,3.88],[28.5988,63.6701,3.35],[28.66,20.808,2.64],[28.9885,-51.6089,3.69],[29.6918,-61.5699,2.86],[30.0013,-21.0778,3.99],[30.5118,2.7638,3.82],[30.859,72.4213,3.95],[30.9748,42.3297,2.1],[31.7933,23.4624,2.01],[32.3859,34.9873,3.0],[34.1273,-51.5122,3.56],[34.3286,33.8472,4.03],[35.4375,-68.6594,4.08],[36.7463,-47.7038,4.24],[37.9462,89.2641,1.97],[39.8707,0.3285,4.08],[39.897,-68.2669,4.12],[40.1667,-39.8554,4.11],[40.8252,3.2358,3.47],[41.0306,-13.8587,4.24],[41.0495,49.2284,4.1],[42.4959,27.2605,3.61],[42.6459,38.3186,4.22],[42.6742,55.8955,3.77],[43.5644,52.7625,3.93],[44.1069,-8.8981,3.89],[44.5653,-40.3047,2.88],[45.5699,4.0897,2.54],[45.5979,-23.6245,4.08],[46.1991,53.5064,2.91],[46.294,38.8403,3.32],[47.0422,40.9556,2.09],[47.2651,49.6133,4.05],[47.3739,44.8575,3.79],[48.0187,-28.9876,3.8],[49.8792,-21.7579,3.7],[51.0807,49.8612,1.79],[51.2033,9.0289,3.61],[51.7923,9.7327,3.73],[52.2672,59.9403,4.21],[52.7182,12.9367,4.14],[53.2327,-9.4583,3.72],[55.7312,47.7876,3.01],[55.8121,-9.7634,3.52],[56.0489,-64.8069,3.84],[56.0797,32.2882,3.84],[56.2189,24.1133,3.72],[56.2985,42.5785,3.77],[56.4567,24.3677,3.87],[56.5816,23.9484,4.14],[56.7121,-23.2497,4.22],[56.8094,-74.239,3.26],[56.8712,24.1051,2.85],[57.2906,24.0534,3.62],[57.3636,-36.2002,4.17],[58.533,31.8836,2.84],[59.4635,40.0102,2.9],[59.5074,-13.5085,2.97],[59.7412,35.791,3.98],[60.1701,12.4903,3.41],[60.7891,5.9893,3.91],[61.646,50.3513,4.25],[62.1654,47.7125,3.96],[62.9664,-6.8376,4.04],[63.5004,-42.2944,3.85],[63.6061,-62.4739,3.33],[63.7244,48.4093,4.12],[64.4736,-33.7983,3.55],[64.9483,15.6276,3.65],[65.7337,17.5425,3.77],[66.0092,-34.0168,3.97],[66.3423,22.2939,4.21],[67.1437,15.9622,3.84],[67.1541,19.1804,3.53],[67.1656,15.8709,3.4],[68.499,-55.045,3.3],[68.8877,-30.5623,3.81],[68.9136,10.1608,4.25],[68.9802,16.5093,0.87],[69.0798,-3.3525,3.93],[69.1726,41.2648,4.25],[69.5451,-14.304,3.86],[71.3756,-3.2547,4.01],[72.46,6.9613,3.19],[72.8015,5.6051,3.68],[73.5629,2.4407,3.71],[74.0928,13.5145,4.06],[74.2484,33.1661,2.69],[75.4922,43.8233,3.03],[75.6195,41.0758,3.69],[75.8545,60.4422,4.03],[76.3653,-22.371,3.19],[76.6287,41.2345,3.18],[76.9624,-5.0864,2.78],[77.2866,-8.7541,4.25],[78.2329,-16.2055,3.29],[78.6345,-8.2016,0.18],[79.1723,45.998,0.08],[79.4016,-6.8444,3.59],[80.9868,-7.8081,4.13],[81.1192,-2.3971,3.35],[81.2828,6.3497,1.64],[81.573,28.6075,1.65],[82.0613,-20.7594,2.81],[82.696,5.9481,4.2],[82.8031,-35.4705,3.86],[83.0017,-0.2991,2.25],[83.1826,-17.8223,2.58],[83.4063,-62.4898,3.76],[83.7845,9.9342,3.39],[83.8583,-5.9099,2.75],[84.0534,-1.2019,1.69],[84.2266,9.2907,4.09],[84.4112,21.1425,2.97],[84.6865,-2.6001,3.77],[84.9123,-34.0741,2.65],[85.1897,-1.9426,1.74],[86.1159,-22.4484,3.59],[86.7389,-14.8219,3.55],[86.8212,-51.0665,3.85],[86.9391,-9.6696,2.07],[87.7399,-35.7683,3.12],[87.8304,-20.8791,3.76],[87.8725,39.1485,3.97],[88.7929,7.4071,0.45],[89.1012,-14.1677,3.71],[89.7867,-42.8151,3.96],[89.8817,54.2847,3.72],[89.8822,44.9474,1.9],[89.9303,37.2126,2.65],[90.5958,9.6473,4.12],[91.0301,23.2633,4.16],[93.7139,-6.2748,3.99],[93.7194,22.5068,3.31],[95.0783,-30.0634,3.02],[95.5285,-33.4364,3.85],[95.6749,-17.9559,1.98],[95.7401,22.5136,2.87],[95.9879,-52.6957,-0.62],[97.2045,-7.0331,3.76],[97.2408,20.2121,4.13],[99.171,-19.2559,3.95],[99.4279,16.3993,1.93],[99.4403,-43.1959,3.17],[100.983,25.1311,3.06],[101.2872,-16.7161,-1.44],[101.3224,12.8956,3.35],[102.0479,-61.9414,3.24],[102.4602,-32.5085,3.5],[102.484,-50.6146,2.94],[103.1972,33.9613,3.6],[103.5331,-24.1842,3.89],[103.5475,-12.0386,4.08],[104.6565,-28.9721,1.5],[105.4298,-27.9348,3.49],[105.7561,-23.8333,3.02],[105.9396,-15.6333,4.11],[106.0272,20.5703,4.01],[107.0979,-26.3932,1.83],[107.1868,-70.4989,3.78],[107.9661,-0.4928,4.15],[108.7027,-26.7727,4.01],[109.2076,-67.9572,3.97],[109.2857,-37.0975,2.71],[109.5232,16.5404,3.58],[110.0307,21.9823,3.5],[111.0238,-29.3031,2.45],[111.4317,27.7981,3.78],[111.7877,8.2893,2.89],[112.2779,31.7845,4.16],[112.3077,-43.3014,3.25],[113.6495,31.8883,1.58],[113.9806,26.8957,4.06],[114.7078,-26.8038,3.8],[114.8255,5.225,0.4],[115.3118,-9.5511,3.94],[115.4551,-72.6061,3.93],[115.828,28.8835,4.23],[115.9519,-28.9548,3.94],[116.1119,24.398,3.57],[116.3137,-37.9686,3.62],[116.3292,28.0262,1.16],[117.3096,-46.3732,4.1],[117.3236,-24.8598,3.34],[118.0543,-40.5758,3.71],[118.3257,-48.1029,4.22],[119.1947,-52.9824,3.46],[119.2148,-22.8801,4.2],[120.8961,-40.0031,2.21],[121.8861,-24.3043,2.83],[122.3831,-47.3366,1.75],[124.1288,9.1855,3.53],[124.6305,-76.9197,4.05],[125.6285,-59.5095,1.86],[125.7088,43.1881,4.25],[126.4151,-3.9064,3.91],[126.4343,-66.1369,3.77],[127.5665,60.7182,3.35],[129.411,-42.9891,4.11],[129.414,5.7038,4.14],[130.0256,-35.3084,3.97],[130.0733,-52.9219,3.6],[130.1565,-46.6487,3.77],[130.8981,-33.1864,3.68],[131.0998,-42.6493,4.05],[131.1712,18.1543,3.94],[131.1759,-54.7088,1.93],[131.5069,-46.0415,3.87],[131.6743,28.7599,4.03],[131.6938,6.4188,3.38],[132.6331,-27.7098,4.02],[133.7619,-60.6446,3.84],[133.8485,5.9456,3.11],[134.8024,48.0418,3.12],[135.1603,41.7829,3.96],[135.6117,-66.3961,4.0],[135.9064,47.1565,3.57],[136.0387,-47.0977,3.75],[136.999,-43.4326,2.23],[137.7421,-58.9669,3.43],[137.8198,-62.317,3.96],[138.3006,-69.7172,1.67],[138.5911,2.3143,3.89],[139.2726,-59.2752,2.21],[139.711,36.8026,3.82],[140.2639,34.3926,3.14],[140.5284,-55.0107,2.47],[141.8969,-8.6586,1.99],[142.6751,-40.4668,3.6],[142.8056,-57.0344,3.16],[142.8818,63.0619,3.65],[143.2157,51.6773,3.17],[143.6111,-59.2298,4.08],[144.964,-1.1428,3.9],[145.2876,9.8923,3.52],[146.3118,-62.5079,3.69],[146.4628,23.7743,2.97],[146.7755,-65.072,2.92],[147.748,59.0387,3.78],[147.8696,-14.8466,4.11],[148.191,26.007,3.88],[149.2156,-54.5678,3.52],[151.8331,16.7627,3.48],[152.093,11.9672,1.36],[152.647,-12.3541,3.61],[153.4344,-70.0379,3.29],[153.6841,-42.1219,3.85],[154.1726,23.4173,3.43],[154.2708,-61.3323,3.39],[154.2743,42.9144,3.45],[154.9931,19.8415,2.01],[155.5823,41.4995,3.06],[156.0989,-74.0316,3.99],[156.5226,-16.8363,3.83],[156.9697,-58.7394,3.81],[156.9709,36.7072,4.2],[158.0061,-61.6853,3.3],[158.2028,9.3066,3.84],[158.8675,-78.6078,4.11],[159.3258,-48.2256,3.84],[160.7392,-64.3945,2.74],[161.6923,-49.4203,2.69],[162.4062,-16.1936,3.11],[163.3279,34.2149,3.79],[163.3734,-58.8532,3.78],[164.9437,-18.2988,4.08],[165.4602,56.3824,2.34],[165.9323,61.751,1.81],[167.1475,-58.975,3.93],[167.4159,44.4985,3.0],[168.5271,20.5237,2.56],[168.56,15.4296,3.33],[169.6197,33.0943,3.49],[169.8352,-14.7785,3.56],[170.2518,-54.491,3.9],[170.2841,6.0293,4.05],[170.981,10.5295,4.0],[171.2205,-17.684,4.06],[172.8511,69.3311,3.82],[173.2506,-31.8576,3.54],[173.9454,-63.0198,3.11],[176.4021,-66.7288,3.63],[176.4648,6.5294,4.04],[176.5127,47.7794,3.69],[176.6285,-61.1784,4.11],[177.2649,14.5721,2.14],[177.6738,1.7647,3.59],[178.4575,53.6948,2.41],[181.3023,8.733,4.12],[181.7203,-64.6137,4.14],[182.0897,-50.7224,2.58],[182.1034,-24.7289,4.02],[182.5312,-22.6198,3.02],[182.913,-52.3685,3.97],[183.7864,-58.7489,2.79],[183.8563,57.0326,3.32],[183.9516,-17.5419,2.58],[184.3938,-67.9607,4.06],[184.5872,-79.3122,4.24],[184.6095,-64.0031,4.06],[184.9765,-0.6668,3.89],[185.3405,-60.4011,3.59],[186.6497,-63.0991,0.77],[187.01,-50.2306,3.91],[187.4661,-16.5154,2.94],[187.7914,-57.1132,1.59],[188.117,-72.133,3.84],[188.3709,69.7882,3.85],[188.4362,41.3575,4.24],[188.5968,-23.3968,2.65],[189.2961,-69.1356,2.69],[189.4259,-48.5413,3.85],[190.3796,-48.9599,2.2],[190.4152,-1.4494,2.74],[191.5702,-68.1081,3.04],[191.9304,-59.6888,1.25],[193.3591,-40.1789,4.25],[193.5071,55.9598,1.76],[193.6485,-57.1779,4.03],[193.9009,3.3975,3.39],[194.0071,38.3184,2.89],[195.5442,10.9591,2.85],[195.5664,-71.5489,3.61],[197.9686,27.8782,4.23],[199.7304,-23.1715,2.99],[200.1494,-36.7123,2.75],[200.9812,54.9254,2.23],[201.2982,-11.1613,0.98],[201.3062,54.988,3.99],[202.7611,-39.4073,3.9],[203.6733,-0.5958,3.38],[204.9719,-53.4664,2.29],[206.4221,-33.0437,4.23],[206.8853,49.3133,1.85],[207.3614,-34.4508,4.19],[207.3693,15.7979,4.05],[207.3762,-41.6877,3.41],[207.4041,-42.4737,3.47],[208.6712,18.3977,2.68],[208.885,-47.2884,2.55],[209.5678,-42.1008,3.83],[209.6698,-44.8036,3.87],[210.4116,1.5445,4.23],[210.9559,-60.373,0.61],[211.0975,64.3758,3.67],[211.5929,-26.6824,3.25],[211.6709,-36.37,2.06],[213.2239,-10.2737,4.18],[213.9154,19.1824,-0.05],[214.0036,-6.0005,4.07],[214.0961,46.0883,4.18],[214.8509,-46.0581,3.55],[215.1393,-37.8853,4.05],[216.2995,51.8507,4.04],[216.8814,75.696,4.25],[217.9575,30.3714,3.57],[218.0195,38.3083,3.04],[218.8768,-42.1578,2.33],[219.4718,-49.4258,4.05],[219.9052,-60.8383,1.35],[219.9115,-60.834,-0.01],[220.2873,13.7283,3.78],[220.4823,-47.3882,2.3],[220.49,-37.7935,4.01],[220.6274,-64.9751,3.18],[220.7651,-5.6582,3.87],[220.9144,-35.1737,4.06],[221.2468,27.0742,2.35],[221.5622,1.8929,3.73],[221.9655,-79.0448,3.83],[222.6766,74.1555,2.07],[222.7197,-16.0418,2.75],[224.6331,-43.134,2.68],[224.7904,-42.1042,3.13],[225.4865,40.3906,3.49],[226.0176,-25.282,3.25],[226.2795,-47.0512,3.91],[227.2109,-45.2799,4.07],[227.9838,-48.7378,3.88],[228.0714,-52.0992,3.41],[228.8756,33.3148,3.46],[229.2517,-9.3829,2.61],[229.3788,-58.8012,4.07],[229.7277,-68.6795,2.87],[230.1822,71.834,3.0],[230.343,-40.6475,3.22],[230.4516,-36.2614,3.57],[230.6703,-44.6896,3.37],[231.2324,58.9661,3.29],[231.9573,29.1057,3.66],[233.2324,31.3591,4.14],[233.6719,26.7147,2.22],[233.7006,10.5389,3.8],[233.7852,-41.1668,2.8],[233.8816,-14.7895,3.91],[234.18,-66.317,4.11],[234.256,-28.1351,3.6],[234.6641,-29.7778,3.66],[235.6857,26.2956,3.81],[236.067,6.4256,2.63],[236.5469,15.4218,3.65],[237.1849,18.1416,4.09],[237.405,-3.4302,3.54],[237.704,4.4777,3.71],[237.7397,-33.6272,3.97],[238.4564,-16.7293,4.13],[238.7862,-63.4307,2.83],[239.1132,15.6616,3.85],[239.2212,-29.2141,3.87],[239.3969,26.8779,4.14],[239.713,-26.1141,2.89],[240.0305,-38.3967,3.42],[240.0834,-22.6217,2.29],[240.473,58.5653,4.01],[241.3593,-19.8055,2.56],[241.6481,-36.8023,4.22],[241.7018,-20.6692,3.93],[242.1924,44.9349,4.23],[242.9989,-19.4607,4.0],[243.5864,-3.6943,2.73],[243.8595,-63.6857,3.86],[244.5804,-4.6925,3.23],[244.9352,46.3134,3.91],[244.9603,-50.1555,4.01],[245.2971,-25.5928,2.9],[245.4801,19.1531,3.74],[245.9979,61.5142,2.73],[246.756,-18.4563,4.22],[247.3519,-26.432,1.06],[247.555,21.4896,2.78],[247.7284,1.9839,3.82],[247.8456,-34.7044,4.24],[248.3641,-78.8971,3.86],[248.5258,42.437,4.2],[248.9706,-28.216,2.82],[249.0936,-35.2553,4.18],[249.2897,-10.5671,2.54],[250.3217,31.6027,2.81],[250.724,38.9223,3.48],[250.7719,-77.5174,4.23],[251.4924,82.0373,4.21],[252.1662,-69.0277,1.91],[252.4464,-59.0414,3.77],[252.5412,-34.2932,2.29],[252.9676,-38.0474,3.0],[253.0839,-38.0175,3.56],[253.646,-42.3613,3.62],[254.4171,9.375,3.19],[254.6551,-55.9901,3.12],[254.896,-53.1604,4.06],[255.0724,30.9264,3.92],[257.1967,65.7147,3.17],[257.5945,-15.7249,2.43],[258.0383,-43.2392,3.32],[258.6619,14.3903,2.78],[258.758,24.8392,3.12],[258.7618,36.8092,3.16],[260.5024,-24.9995,3.27],[260.9206,37.1459,4.15],[261.325,-55.5299,2.84],[261.3486,-56.3777,3.31],[261.5926,-24.1753,4.16],[262.6082,52.3014,2.79],[262.691,-37.2958,2.7],[262.7748,-60.6838,3.6],[262.9604,-49.8761,2.84],[263.4022,-37.1038,1.62],[263.7336,12.56,2.08],[264.3297,-42.9978,1.86],[264.3967,-15.3986,3.54],[264.8662,46.0063,3.82],[265.3536,-12.8753,4.24],[265.622,-39.03,2.39],[265.8681,4.5673,2.76],[266.4333,-64.7239,3.61],[266.6148,27.7207,3.42],[266.8962,-40.127,2.99],[266.9732,2.7073,3.75],[267.4645,-37.0433,3.19],[268.382,56.8726,3.73],[269.0633,37.2505,3.86],[269.1516,51.4889,2.24],[269.4412,29.2479,3.7],[269.7566,-9.7736,3.32],[270.1613,2.9316,3.93],[271.3637,2.5001,4.03],[271.452,-30.4241,2.98],[271.6578,-50.0915,3.65],[271.8374,9.5638,3.71],[271.8856,28.7625,3.84],[273.4409,-21.0588,3.84],[274.4069,-36.7617,3.1],[275.1893,71.3378,4.22],[275.2485,-29.8281,2.72],[275.261,72.7328,3.55],[275.3275,-2.8988,3.23],[275.9245,21.7698,3.85],[276.043,-34.3846,1.79],[276.7434,-45.9685,3.49],[276.9927,-25.4217,2.82],[277.2076,-49.0706,4.1],[278.8018,-8.2441,3.85],[279.2346,38.7837,0.03],[280.7589,-71.4281,4.01],[281.4141,-26.9908,3.17],[281.4155,20.5463,4.19],[281.7936,-4.7479,4.22],[282.52,33.3627,3.52],[283.0543,-62.1876,4.22],[283.6262,36.8986,4.22],[283.8163,-26.2967,2.05],[283.8337,43.9461,4.08],[284.4325,-21.1067,3.52],[284.7359,32.6896,3.25],[284.9057,15.0683,4.02],[285.4201,-5.7391,4.02],[285.653,-29.8801,2.6],[286.1707,-21.7415,3.76],[286.3525,13.8635,2.99],[286.5623,-4.8826,3.43],[286.6046,-37.0634,4.23],[286.7351,-27.6704,3.32],[287.368,-37.9045,4.11],[287.441,-21.0236,2.88],[287.5073,-39.3408,4.1],[288.1384,67.6615,3.07],[289.2756,53.3685,3.8],[290.4182,-17.8472,3.92],[290.6595,-44.459,3.96],[290.9715,-40.6159,3.96],[291.3746,3.1148,3.36],[292.4265,51.7298,3.76],[292.6803,27.9597,3.05],[296.2436,45.1308,2.86],[296.5649,10.6133,2.72],[296.8469,18.5343,3.68],[297.0428,70.2679,3.84],[297.6958,8.8683,0.76],[298.1182,1.0057,3.87],[298.8154,-41.8683,4.12],[298.8283,6.4068,3.71],[299.0766,35.0834,3.89],[299.6893,19.4921,3.51],[300.1477,-72.9105,3.97],[302.1774,-66.1821,3.55],[302.8262,-0.8215,3.24],[303.4079,46.7413,3.8],[303.868,47.7142,3.96],[304.5136,-12.5449,3.58],[305.2528,-14.7814,3.05],[305.5571,40.2567,2.23],[306.4119,-56.7351,1.94],[307.3489,30.3686,4.01],[307.3952,62.9941,4.21],[308.3032,11.3033,4.03],[309.3872,14.5951,3.64],[309.3917,-47.2915,3.11],[309.9095,15.9121,3.77],[310.358,45.2803,1.25],[311.2397,-66.2032,3.42],[311.3222,61.8388,3.41],[311.4156,30.7197,4.22],[311.5239,-25.2709,4.13],[311.5527,33.9703,2.48],[311.919,-9.4958,3.78],[312.9554,-26.9191,4.12],[313.7025,-58.4542,3.67],[314.2934,41.1671,3.94],[316.2328,43.9279,3.72],[316.4868,-17.2329,4.08],[318.2341,30.2269,3.21],[318.6978,38.0453,3.74],[318.956,5.2478,3.92],[319.354,39.3947,4.22],[319.6445,62.5856,2.45],[320.5217,19.8045,4.08],[321.6106,-65.3662,4.21],[321.6668,-22.4113,3.77],[322.1649,70.5607,3.23],[322.8897,-5.5712,2.9],[323.4952,45.5918,3.98],[325.0227,-16.6623,3.69],[325.3688,-77.39,3.73],[325.8769,58.78,4.23],[326.0465,9.875,2.38],[326.1614,25.645,4.14],[326.3622,61.1208,4.25],[326.6984,49.3096,4.23],[326.7602,-16.1273,2.85],[328.4821,-37.3649,3.0],[331.446,-0.3199,2.95],[331.7527,25.3451,3.77],[332.0581,-46.961,1.73],[332.5499,6.1979,3.52],[332.7136,58.2013,3.39],[333.7582,57.0436,4.18],[333.9924,37.7487,4.14],[334.2085,-7.7833,4.17],[334.6256,-60.2596,2.87],[335.4141,-1.3873,3.86],[337.208,-0.02,3.65],[337.2927,58.4152,4.07],[337.3174,-43.4956,3.97],[337.4393,-43.7492,4.12],[337.8227,50.2825,3.76],[338.8391,-0.1175,4.04],[340.1639,-27.0436,4.18],[340.3655,10.8314,3.41],[340.6667,-46.8846,2.07],[340.7506,30.2212,2.93],[341.5154,-81.3816,4.13],[341.6328,23.5657,3.97],[341.6732,12.1729,4.2],[342.1386,-51.3169,3.49],[342.3979,-13.5926,4.05],[342.4203,66.2004,3.5],[342.5008,24.6016,3.51],[343.1536,-7.5796,3.73],[343.6626,-15.8208,3.27],[343.9871,-32.5396,4.2],[344.4126,-29.6222,1.17],[345.2202,-52.7541,4.11],[345.4803,42.326,3.62],[345.9435,28.0828,2.44],[346.1902,15.2053,2.49],[347.3616,-21.1724,3.68],[347.5896,-45.2467,3.88],[348.5807,-6.049,4.22],[348.9729,-9.0877,4.24],[349.2914,3.2823,3.7],[349.3575,-58.2357,3.99],[350.7426,-20.1006,3.96],[354.3908,46.4582,3.81],[354.8373,77.6323,3.21],[354.9877,5.6263,4.13],[355.102,44.3339,4.15],[359.8279,6.8633,4.03]];

function drawSkyBackground(ctx, instant, observer, center, radius, solarAltitude) {
  if (solarAltitude >= -5) return;
  const rotation = astronomy.Rotation_EQJ_EQD(instant);
  const time = astronomy.MakeTime(instant);
  const darkness = Math.min(1, (-solarAltitude - 5) / 13);
  const radians = Math.PI / 180;
  for (const [longitude, latitude, magnitude] of brightSkyStars) {
    const ra = longitude * radians;
    const dec = latitude * radians;
    const vector = new astronomy.Vector(Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec), time);
    const equator = astronomy.EquatorFromVector(astronomy.RotateVector(rotation, vector));
    const horizontal = astronomy.Horizon(instant, observer, equator.ra, equator.dec);
    if (horizontal.altitude <= 0) continue;
    const r = radius * (90 - horizontal.altitude) / 90;
    const angle = horizontal.azimuth * radians;
    ctx.fillStyle = `rgba(235,245,255,${darkness * Math.max(.16, 1 - magnitude * .16)})`;
    ctx.beginPath();
    ctx.arc(center + r * Math.sin(angle), center - r * Math.cos(angle), Math.max(.6, 1.8 - magnitude * .22), 0, Math.PI * 2);
    ctx.fill();
  }
}

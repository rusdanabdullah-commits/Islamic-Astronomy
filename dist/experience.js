const portraitSources = {
  khwarizmi: [['khwarizmi', 'ภาพบนแสตมป์อัล-คาวาริศมี', 'อัลฟาลัก · รูป 1.1 ก.']],
  battani: [['battani', 'ภาพประกอบอัล-บาตานีกับแอสโทรเลบ', 'อัลฟาลัก · รูป 1.2']],
  farghani: [['farghani', 'ภาพประกอบอัล-ฟัรฆอนี', 'อัลฟาลัก · รูป 1.3 ก.']],
  buzjani: [['buzjani', 'ภาพประกอบอบู วาฟา อัล-บุซจานี', 'อัลฟาลัก · รูป 1.3 ข.']],
  biruni: [['biruni', 'ภาพอัล-ไบรูนีบนแสตมป์ซีเรีย', 'อัลฟาลัก · รูป 1.4 ก.']],
  zarqali: [['zarqali', 'สะพานอาซาร์เกียลในเมืองโทเลโด ตั้งชื่อเป็นเกียรติแก่อัล-ซากาลี', 'Jl FilpoC · CC BY 3.0', 'https://commons.wikimedia.org/wiki/File:Puente_de_Azarquiel._Toledo.jpg']],
  tusi: [['tusi', 'ภาพอัต-ตูซีบนแสตมป์', 'อัลฟาลัก · รูป 1.5 ก.']],
  shatir: [['shatir', 'แผนภาพแบบจำลองดวงจันทร์ของอิบนุ อัช-ชาฏิร', 'Wikimedia Commons · สาธารณสมบัติ', 'https://commons.wikimedia.org/wiki/File:Ibn-al-shatir2.gif']],
  ulughbeg: [['ulughbeg', 'อูลัก เบคและหอดูดาวบนแสตมป์', 'อัลฟาลัก · รูป 1.6']]
};

function scholarVisual(id) {
  if (!portraitSources[id]) return '';
  return `<div class="scholar-visuals">${portraitSources[id].map(([file, caption, credit, url]) => `
    <figure><img src="portraits/${file}.webp" alt="${caption}" loading="lazy" decoding="async">
      <figcaption>${caption}<br>${url ? `<a href="${url}" target="_blank" rel="noopener">${credit}</a>` : credit}</figcaption>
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
const skySurveys = {
  Orion: [['m42', 'เนบิวลานายพราน (M42)', 83.822, -5.39, 2.5]],
  Cygnus: [['ngc7000', 'เนบิวลาอเมริกาเหนือ (NGC 7000)', 314.8, 44.35, 4]],
  Sagittarius: [['m8', 'เนบิวลาทะเลสาบ (M8)', 270.90, -24.38, 3],
    ['m20', 'เนบิวลาสามแฉก (M20)', 270.62, -23.02, 1.4]],
  Serpens: [['m16', 'เนบิวลานกอินทรี (M16)', 274.70, -13.81, 1.6]],
  Carina: [['ngc3372', 'เนบิวลากระดูกงูเรือ (NGC 3372)', 161.25, -59.86, 4]],
  Taurus: [['m1', 'เนบิวลาปู (M1)', 83.63, 22.01, .55],
    ['sh2-240', 'เนบิวลาสปาเกตตี (Sh2-240)', 84.65, 27.82, 4]],
  Auriga: [['sh2-240', 'เนบิวลาสปาเกตตี (Sh2-240)', 84.65, 27.82, 4]],
  Monoceros: [['ngc2237', 'เนบิวลาดอกกุหลาบ (NGC 2237)', 98.25, 4.95, 3]],
  Perseus: [['ngc1499', 'เนบิวลาแคลิฟอร์เนีย (NGC 1499)', 60, 36.35, 4]]
};
const starNameMeanings = {
  Polaris: 'ดาวขั้วฟ้าเหนือ',
  Aldebaran: 'ผู้ติดตามกระจุกดาวลูกไก่',
  Altair: 'นกที่กำลังบิน',
  Mintaka: 'เข็มขัด',
  Alnitak: 'สายคาดเอว',
  Alnilam: 'สายไข่มุก',
  Rigel: 'เท้าของนายพราน',
  Fomalhaut: 'ปากปลา',
  Sirius: 'ผู้ส่องประกาย'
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
    const surveys = skySurveys[group.en] ?? [];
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
      ${surveys.length ? `<p class="reader-meta">ภาพสำรวจ ${surveys.map(([, name]) => name).join(' · ')} จาก <a href="https://aladin.cds.unistra.fr/hips/">DSS2 สี / CDS</a> สีจากภาพถ่ายสำรวจ</p>` : ''}
      <p class="reader-meta">ตำแหน่งดาวและอันดับความสว่างปรากฏจากแค็ตตาล็อก · แสงวิบวับเป็นภาพจำลอง ·
        <a href="https://astronomycenter.net/pdf/polasik.pdf">ที่มาชื่อดาวเข็มขัดนายพราน</a> ·
        <a href="https://github.com/ofrohn/d3-celestial" target="_blank" rel="noopener">D3-Celestial</a> ·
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
    const surveyImages = [];
    let active = null;
    let neighbors = new Set();
    let frame = 0;
    let previous = 0;
    let inView = true;
    function draw(time = 0) {
      drawConstellationChart(canvas, data, points, edges, names, active, neighbors,
        lines.checked, labels.checked, fieldPoints, surveyImages, time);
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
    for (const [file, , ra, dec, fov] of surveys) {
      const image = new Image();
      image.onload = () => {
        const [x, y] = project(ra, dec);
        const [ex, ey] = project(ra - fov / (2 * Math.cos(dec * Math.PI / 180)), dec);
        const [sx, sy] = project(ra, dec - fov / 2);
        surveyImages.push({image, x, y, ex: ex - x, ey: ey - y, sx: sx - x, sy: sy - y});
        if (disclosure.isConnected) draw();
      };
      image.src = `sky-survey/${file}.webp`;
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

function drawConstellationChart(canvas, data, points, edges, names, active, neighbors, showLines, showNames, field, surveys, time) {
  const ctx = logicalCanvas(canvas, 640, 380);
  if (!ctx) return;
  ctx.fillStyle = '#060a13';
  ctx.fillRect(0, 0, 640, 380);
  for (const {image, x, y, ex, ey, sx, sy} of surveys) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = .63;
    ctx.transform(ex * 2, ey * 2, sx * 2, sy * 2, x, y);
    ctx.drawImage(image, -.5, -.5, 1, 1);
    ctx.restore();
  }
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

const brightSkyStars = [[2.0969,29.0904,2.07],[2.2945,59.1498,2.28],[2.3527,-45.7474,3.88],[3.309,15.1836,2.83],[4.857,-8.8239,3.56],[5.0178,-64.8748,4.23],[6.4378,-77.2542,2.82],[6.5508,-43.6798,3.93],[6.571,-42.306,2.4],[8.25,62.9318,4.17],[9.2429,53.8969,3.69],[9.832,30.861,3.27],[10.1268,56.5373,2.24],[10.8974,-17.9866,2.04],[11.8347,24.2672,4.08],[12.2762,57.8152,3.46],[14.1772,60.7167,2.15],[14.1884,38.4993,3.86],[16.521,-46.7184,3.32],[17.0962,-55.2458,3.94],[17.1475,-10.1823,3.46],[17.187,86.2571,4.24],[17.433,35.6206,2.07],[18.9423,-68.8759,4.25],[21.0059,-8.1833,3.6],[21.454,60.2353,2.66],[22.0914,-43.3182,3.41],[22.8129,-49.0727,3.93],[22.8709,15.3458,3.62],[24.1993,41.4055,4.1],[24.4285,-57.2368,0.45],[24.4982,48.6282,3.59],[25.9152,50.6887,4.01],[26.017,-15.9375,3.49],[27.8651,-10.335,3.74],[28.2704,29.5788,3.42],[28.3826,19.2939,3.88],[28.5989,63.6701,3.35],[28.66,20.808,2.64],[28.9895,-51.6089,3.69],[29.6925,-61.5699,2.86],[30.0013,-21.0778,3.99],[30.5118,2.7638,3.82],[30.8588,72.4213,3.95],[30.9748,42.3297,2.1],[31.7934,23.4624,2.01],[32.3859,34.9873,3],[34.1274,-51.5122,3.56],[34.3286,33.8472,4.03],[35.4373,-68.6594,4.08],[36.7463,-47.7038,4.24],[37.9545,89.2641,1.97],[39.8707,0.3285,4.08],[39.8973,-68.2669,4.12],[40.1668,-39.8554,4.11],[40.8252,3.2358,3.47],[41.0306,-13.8587,4.24],[41.0499,49.2284,4.1],[42.496,27.2605,3.61],[42.6461,38.3186,4.22],[42.6742,55.8955,3.77],[43.5644,52.7625,3.93],[44.1069,-8.8981,3.89],[44.5653,-40.3047,2.88],[45.5699,4.0897,2.54],[45.5979,-23.6245,4.08],[46.1991,53.5064,2.91],[46.2941,38.8403,3.32],[47.0422,40.9556,2.09],[47.2667,49.6133,4.05],[47.374,44.8575,3.79],[48.0189,-28.9876,3.8],[49.8792,-21.7579,3.7],[51.0807,49.8612,1.79],[51.2033,9.0289,3.61],[51.7923,9.7327,3.73],[52.2672,59.9403,4.21],[52.7182,12.9367,4.14],[53.2327,-9.4583,3.72],[55.7313,47.7876,3.01],[55.8121,-9.7634,3.52],[56.0499,-64.8069,3.84],[56.0797,32.2882,3.84],[56.2189,24.1133,3.72],[56.2985,42.5785,3.77],[56.4567,24.3677,3.87],[56.5816,23.9484,4.14],[56.712,-23.2497,4.22],[56.8098,-74.239,3.26],[56.8712,24.1051,2.85],[57.2906,24.0534,3.62],[57.3635,-36.2003,4.17],[58.533,31.8836,2.84],[59.4635,40.0102,2.9],[59.5074,-13.5085,2.97],[59.7413,35.791,3.98],[60.1701,12.4903,3.41],[60.7891,5.9893,3.91],[61.646,50.3513,4.25],[62.1654,47.7125,3.96],[62.9664,-6.8376,4.04],[63.5005,-42.2944,3.85],[63.6062,-62.4739,3.33],[63.7244,48.4093,4.12],[64.4736,-33.7983,3.55],[64.9483,15.6276,3.65],[65.7337,17.5425,3.77],[66.0092,-34.0168,3.97],[66.3424,22.2939,4.21],[67.1437,15.9622,3.84],[67.1542,19.1804,3.53],[67.1656,15.8709,3.4],[68.4991,-55.045,3.3],[68.8877,-30.5623,3.81],[68.9136,10.1608,4.25],[68.9802,16.5093,0.87],[69.0798,-3.3525,3.93],[69.1726,41.2648,4.25],[69.5451,-14.304,3.86],[71.3756,-3.2547,4.01],[72.46,6.9613,3.19],[72.8015,5.6051,3.68],[73.5629,2.4407,3.71],[74.0928,13.5145,4.06],[74.2484,33.1661,2.69],[75.4922,43.8233,3.03],[75.6195,41.0758,3.69],[75.8545,60.4422,4.03],[76.3653,-22.371,3.19],[76.6287,41.2345,3.18],[76.9624,-5.0864,2.78],[77.2866,-8.7541,4.25],[78.2329,-16.2055,3.29],[78.6345,-8.2016,0.18],[79.1723,45.998,0.08],[79.4016,-6.8444,3.59],[80.9868,-7.8081,4.13],[81.1192,-2.3971,3.35],[81.2828,6.3497,1.64],[81.573,28.6075,1.65],[82.0613,-20.7594,2.81],[82.696,5.9481,4.2],[82.8031,-35.4705,3.86],[83.0017,-0.2991,2.25],[83.1826,-17.8223,2.58],[83.4063,-62.4898,3.76],[83.7845,9.9342,3.39],[83.8583,-5.9099,2.75],[84.0534,-1.2019,1.69],[84.2266,9.2907,4.09],[84.4112,21.1425,2.97],[84.6865,-2.6001,3.77],[84.9122,-34.0741,2.65],[85.1897,-1.9426,1.74],[86.1158,-22.4484,3.59],[86.7389,-14.822,3.55],[86.8212,-51.0665,3.85],[86.9391,-9.6696,2.07],[87.74,-35.7683,3.12],[87.8304,-20.8791,3.76],[87.8725,39.1485,3.97],[88.7929,7.4071,0.45],[89.1012,-14.1677,3.71],[89.7867,-42.8151,3.96],[89.8818,54.2847,3.72],[89.8822,44.9474,1.9],[89.9303,37.2126,2.65],[90.5958,9.6473,4.12],[91.0301,23.2633,4.16],[93.7139,-6.2748,3.99],[93.7194,22.5068,3.31],[95.0783,-30.0634,3.02],[95.5285,-33.4364,3.85],[95.6749,-17.9559,1.98],[95.7401,22.5136,2.87],[95.988,-52.6957,-0.62],[97.2045,-7.0331,3.76],[97.2408,20.2121,4.13],[99.171,-19.2559,3.95],[99.4279,16.3993,1.93],[99.4403,-43.1959,3.17],[100.983,25.1311,3.06],[101.2872,-16.7161,-1.44],[101.3224,12.8956,3.35],[102.0477,-61.9414,3.24],[102.4602,-32.5085,3.5],[102.484,-50.6146,2.94],[103.1972,33.9613,3.6],[103.5331,-24.1842,3.89],[103.5475,-12.0386,4.08],[104.6565,-28.9721,1.5],[105.4298,-27.9348,3.49],[105.7561,-23.8333,3.02],[105.9396,-15.6333,4.11],[106.0272,20.5703,4.01],[107.0979,-26.3932,1.83],[107.1869,-70.4989,3.78],[107.9661,-0.4928,4.15],[108.7027,-26.7727,4.01],[109.2076,-67.9572,3.97],[109.2857,-37.0975,2.71],[109.5232,16.5404,3.58],[110.0307,21.9823,3.5],[111.0238,-29.3031,2.45],[111.4317,27.7981,3.78],[111.7877,8.2893,2.89],[112.278,31.7846,4.16],[112.3076,-43.3014,3.25],[113.6494,31.8883,1.58],[113.9806,26.8957,4.06],[114.7078,-26.8038,3.8],[114.8255,5.225,0.4],[115.3118,-9.5511,3.94],[115.4553,-72.6061,3.93],[115.828,28.8835,4.23],[115.952,-28.9548,3.94],[116.1119,24.398,3.57],[116.3137,-37.9686,3.62],[116.329,28.0262,1.16],[117.3096,-46.3732,4.1],[117.3236,-24.8598,3.34],[118.0543,-40.5758,3.71],[118.3257,-48.1029,4.22],[119.1946,-52.9824,3.46],[119.2147,-22.8801,4.2],[120.896,-40.0031,2.21],[121.886,-24.3043,2.83],[122.3831,-47.3366,1.75],[124.1288,9.1855,3.53],[124.6315,-76.9197,4.05],[125.6285,-59.5095,1.86],[125.7088,43.1881,4.25],[126.4151,-3.9064,3.91],[126.4341,-66.1369,3.77],[127.5661,60.7182,3.35],[129.411,-42.9891,4.11],[129.414,5.7038,4.14],[130.0256,-35.3084,3.97],[130.0733,-52.9219,3.6],[130.1565,-46.6487,3.77],[130.8981,-33.1864,3.68],[131.0998,-42.6493,4.05],[131.1712,18.1543,3.94],[131.1759,-54.7088,1.93],[131.5069,-46.0415,3.87],[131.6743,28.7599,4.03],[131.6938,6.4188,3.38],[132.633,-27.7098,4.02],[133.7618,-60.6446,3.84],[133.8484,5.9456,3.11],[134.8019,48.0418,3.12],[135.1599,41.7829,3.96],[135.6116,-66.3961,4],[135.9064,47.1565,3.57],[136.0387,-47.0977,3.75],[136.999,-43.4326,2.23],[137.742,-58.9669,3.43],[137.8197,-62.317,3.96],[138.2999,-69.7172,1.67],[138.5911,2.3143,3.89],[139.2725,-59.2752,2.21],[139.711,36.8026,3.82],[140.2638,34.3926,3.14],[140.5284,-55.0107,2.47],[141.8968,-8.6586,1.99],[142.675,-40.4668,3.6],[142.8055,-57.0344,3.16],[142.8821,63.0619,3.65],[143.2143,51.6773,3.17],[143.611,-59.2298,4.08],[144.964,-1.1428,3.9],[145.2876,9.8923,3.52],[146.3117,-62.5079,3.69],[146.4628,23.7743,2.97],[146.7755,-65.072,2.92],[147.7473,59.0387,3.78],[147.8696,-14.8466,4.11],[148.1909,26.007,3.88],[149.2156,-54.5678,3.52],[151.8331,16.7627,3.48],[152.093,11.9672,1.36],[152.647,-12.3541,3.61],[153.4342,-70.0379,3.29],[153.684,-42.1219,3.85],[154.1726,23.4173,3.43],[154.2707,-61.3323,3.39],[154.2741,42.9144,3.45],[154.9931,19.8415,2.01],[155.5823,41.4995,3.06],[156.0988,-74.0316,3.99],[156.5226,-16.8363,3.83],[156.9697,-58.7394,3.81],[156.9708,36.7072,4.2],[158.0061,-61.6853,3.3],[158.2028,9.3066,3.84],[158.8671,-78.6078,4.11],[159.3256,-48.2256,3.84],[160.7392,-64.3945,2.74],[161.6924,-49.4203,2.69],[162.4062,-16.1936,3.11],[163.3279,34.2149,3.79],[163.3736,-58.8532,3.78],[164.9436,-18.2988,4.08],[165.4603,56.3824,2.34],[165.932,61.751,1.81],[167.1475,-58.975,3.93],[167.4159,44.4985,3],[168.5271,20.5237,2.56],[168.56,15.4296,3.33],[169.5468,31.5308,3.79],[169.6197,33.0943,3.49],[169.8352,-14.7785,3.56],[170.2517,-54.491,3.9],[170.2841,6.0293,4.05],[170.9811,10.5295,4],[171.2205,-17.684,4.06],[172.8509,69.3311,3.82],[173.2505,-31.8576,3.54],[173.9454,-63.0198,3.11],[176.4017,-66.7288,3.63],[176.4648,6.5294,4.04],[176.5126,47.7794,3.69],[176.6284,-61.1784,4.11],[177.2649,14.5721,2.14],[177.6738,1.7647,3.59],[178.4577,53.6948,2.41],[-178.6978,8.733,4.12],[-178.2796,-64.6137,4.14],[-177.9104,-50.7224,2.58],[-177.8966,-24.7289,4.02],[-177.4688,-22.6198,3.02],[-177.087,-52.3685,3.97],[-176.2137,-58.7489,2.79],[-176.1435,57.0326,3.32],[-176.0485,-17.5419,2.58],[-175.6072,-67.9607,4.06],[-175.4132,-79.3122,4.24],[-175.3906,-64.0031,4.06],[-175.0235,-0.6668,3.89],[-174.66,-60.4011,3.59],[-173.3504,-63.0991,0.77],[-172.9901,-50.2306,3.91],[-172.5339,-16.5154,2.94],[-172.2085,-57.1132,1.59],[-171.8833,-72.133,3.84],[-171.6294,69.7882,3.85],[-171.5644,41.3575,4.24],[-171.4032,-23.3968,2.65],[-170.7041,-69.1356,2.69],[-170.5743,-48.5413,3.85],[-169.6207,-48.9599,2.2],[-169.5848,-1.4494,2.74],[-168.43,-68.1081,3.04],[-168.0697,-59.6888,1.25],[-166.6408,-40.1789,4.25],[-166.4927,55.9598,1.76],[-166.3516,-57.1779,4.03],[-166.0991,3.3975,3.39],[-165.9931,38.3184,2.89],[-164.4558,10.9592,2.85],[-164.4322,-71.5489,3.61],[-162.0317,27.8782,4.23],[-160.2696,-23.1715,2.99],[-159.8508,-36.7123,2.75],[-159.0186,54.9254,2.23],[-158.7018,-11.1613,0.98],[-158.6936,54.988,3.99],[-157.2389,-39.4073,3.9],[-156.3267,-0.5958,3.38],[-155.0281,-53.4664,2.29],[-153.5781,-33.0437,4.23],[-153.1148,49.3133,1.85],[-152.6387,-34.4508,4.19],[-152.6307,15.7979,4.05],[-152.6238,-41.6877,3.41],[-152.5959,-42.4737,3.47],[-151.3288,18.3977,2.68],[-151.1151,-47.2884,2.55],[-150.4322,-42.1008,3.83],[-150.3302,-44.8036,3.87],[-149.5884,1.5445,4.23],[-149.0441,-60.373,0.61],[-148.9027,64.3759,3.67],[-148.4071,-26.6824,3.25],[-148.3294,-36.37,2.06],[-146.7761,-10.2737,4.18],[-146.0847,19.1824,-0.05],[-145.9964,-6.0005,4.07],[-145.9041,46.0883,4.18],[-145.1491,-46.0581,3.55],[-144.8607,-37.8853,4.05],[-143.7008,51.8507,4.04],[-143.1186,75.696,4.25],[-142.0425,30.3714,3.57],[-141.9805,38.3083,3.04],[-141.1232,-42.1578,2.33],[-140.5282,-49.4258,4.05],[-140.1038,-60.8372,1.35],[-140.0979,-60.834,-0.01],[-139.7127,13.7283,3.78],[-139.5177,-47.3882,2.3],[-139.51,-37.7935,4.01],[-139.3733,-64.9751,3.18],[-139.2349,-5.6582,3.87],[-139.0857,-35.1737,4.06],[-138.7533,27.0742,2.35],[-138.4378,1.8929,3.73],[-138.0345,-79.0448,3.83],[-137.3236,74.1555,2.07],[-137.2804,-16.0418,2.75],[-135.367,-43.134,2.68],[-135.2096,-42.1042,3.13],[-134.5135,40.3906,3.49],[-133.9824,-25.282,3.25],[-133.7205,-47.0512,3.91],[-132.7891,-45.2799,4.07],[-132.0164,-48.7378,3.88],[-131.9288,-52.0992,3.41],[-131.1243,33.3148,3.46],[-130.7483,-9.3829,2.61],[-130.6215,-58.8012,4.07],[-130.2726,-68.6795,2.87],[-129.8179,71.834,3],[-129.657,-40.6475,3.22],[-129.5485,-36.2614,3.57],[-129.3297,-44.6896,3.37],[-128.7676,58.9661,3.29],[-128.0428,29.1057,3.66],[-126.7676,31.3591,4.14],[-126.328,26.7147,2.22],[-126.2994,10.5389,3.8],[-126.2148,-41.1668,2.8],[-126.1184,-14.7895,3.91],[-125.8199,-66.317,4.11],[-125.744,-28.1351,3.6],[-125.336,-29.7778,3.66],[-124.3143,26.2956,3.81],[-123.933,6.4256,2.63],[-123.4531,15.4218,3.65],[-122.8151,18.1416,4.09],[-122.595,-3.4302,3.54],[-122.296,4.4777,3.71],[-122.2603,-33.6272,3.97],[-121.5436,-16.7293,4.13],[-121.2143,-63.4307,2.83],[-120.8867,15.6616,3.85],[-120.7788,-29.2141,3.87],[-120.6031,26.8779,4.14],[-120.287,-26.1141,2.89],[-119.9695,-38.3967,3.42],[-119.9166,-22.6217,2.29],[-119.5277,58.5653,4.01],[-118.9099,-11.3736,4.16],[-118.6407,-19.8055,2.56],[-118.3519,-36.8023,4.22],[-118.2982,-20.6692,3.93],[-117.8076,44.9349,4.23],[-117.0011,-19.4607,4],[-116.4136,-3.6943,2.73],[-116.1405,-63.6857,3.86],[-115.4196,-4.6925,3.23],[-115.0648,46.3134,3.91],[-115.0399,-50.1555,4.01],[-114.7028,-25.5928,2.9],[-114.5199,19.1531,3.74],[-114.0021,61.5142,2.73],[-113.244,-18.4563,4.22],[-112.6481,-26.432,1.06],[-112.445,21.4896,2.78],[-112.2716,1.9839,3.82],[-112.1544,-34.7044,4.24],[-111.6372,-78.8971,3.86],[-111.4742,42.437,4.2],[-111.0294,-28.216,2.82],[-110.9064,-35.2553,4.18],[-110.7103,-10.5671,2.54],[-109.6785,31.6027,2.81],[-109.276,38.9223,3.48],[-109.2306,-77.5174,4.23],[-108.5073,82.0373,4.21],[-107.8338,-69.0277,1.91],[-107.5535,-59.0414,3.77],[-107.4591,-34.2932,2.29],[-107.0324,-38.0474,3],[-106.9161,-38.0175,3.56],[-106.3541,-42.3613,3.62],[-105.5829,9.375,3.19],[-105.345,-55.9901,3.12],[-105.104,-53.1604,4.06],[-104.9276,30.9264,3.92],[-102.8034,65.7147,3.17],[-102.4055,-15.7249,2.43],[-101.9617,-43.2392,3.32],[-101.3381,14.3903,2.78],[-101.242,24.8392,3.12],[-101.2382,36.8092,3.16],[-99.4976,-24.9995,3.27],[-99.0794,37.1459,4.15],[-98.675,-55.5299,2.84],[-98.6514,-56.3777,3.31],[-98.4074,-24.1753,4.16],[-97.3918,52.3014,2.79],[-97.309,-37.2958,2.7],[-97.2254,-60.6838,3.6],[-97.0396,-49.8761,2.84],[-96.5978,-37.1038,1.62],[-96.2664,12.56,2.08],[-95.6703,-42.9978,1.86],[-95.6033,-15.3986,3.54],[-95.1338,46.0063,3.82],[-94.6464,-12.8753,4.24],[-94.378,-39.03,2.39],[-94.1319,4.5673,2.76],[-93.5667,-64.7239,3.61],[-93.3853,27.7207,3.42],[-93.1038,-40.127,2.99],[-93.0268,2.7073,3.75],[-92.5355,-37.0433,3.19],[-91.6178,56.8726,3.73],[-90.9367,37.2505,3.86],[-90.8485,51.4889,2.24],[-90.5588,29.2479,3.7],[-90.2434,-9.7736,3.32],[-89.8387,2.9316,3.93],[-88.6363,2.5001,4.03],[-88.548,-30.4241,2.98],[-88.3422,-50.0915,3.65],[-88.1626,9.5638,3.71],[-88.1144,28.7625,3.84],[-86.5591,-21.0588,3.84],[-85.5932,-36.7617,3.1],[-84.8107,71.3378,4.22],[-84.7515,-29.8281,2.72],[-84.7359,72.7328,3.55],[-84.6725,-2.8988,3.23],[-84.0755,21.7698,3.85],[-83.957,-34.3846,1.79],[-83.2566,-45.9685,3.49],[-83.0073,-25.4217,2.82],[-82.7923,-49.0706,4.1],[-81.1982,-8.2441,3.85],[-80.7653,38.7837,0.03],[-79.2411,-71.4281,4.01],[-78.5859,-26.9908,3.17],[-78.5845,20.5463,4.19],[-78.2064,-4.7479,4.22],[-77.48,33.3627,3.52],[-76.9457,-62.1876,4.22],[-76.3738,36.8986,4.22],[-76.1836,-26.2967,2.05],[-76.1662,43.9461,4.08],[-75.5675,-21.1067,3.52],[-75.2641,32.6896,3.25],[-75.0943,15.0683,4.02],[-74.5799,-5.7391,4.02],[-74.347,-29.8801,2.6],[-73.8292,-21.7415,3.76],[-73.6475,13.8635,2.99],[-73.4378,-4.8826,3.43],[-73.3954,-37.0634,4.23],[-73.265,-27.6704,3.32],[-72.6319,-37.9045,4.11],[-72.559,-21.0236,2.88],[-72.4927,-39.3408,4.1],[-71.8612,67.6615,3.07],[-70.7243,53.3685,3.8],[-69.5818,-17.8472,3.92],[-69.3404,-44.459,3.96],[-69.0284,-40.6159,3.96],[-68.6254,3.1148,3.36],[-67.5735,51.7298,3.76],[-67.3197,27.9597,3.05],[-63.7563,45.1308,2.86],[-63.4351,10.6133,2.72],[-63.1531,18.5343,3.68],[-62.9569,70.2679,3.84],[-62.3042,8.8683,0.76],[-61.8818,1.0057,3.87],[-61.1846,-41.8683,4.12],[-61.1717,6.4068,3.71],[-60.9235,35.0834,3.89],[-60.3107,19.4921,3.51],[-59.8519,-72.9105,3.97],[-57.8183,-66.1821,3.55],[-57.1738,-0.8215,3.24],[-56.5921,46.7413,3.8],[-56.132,47.7142,3.96],[-55.4864,-12.5449,3.58],[-54.7472,-14.7814,3.05],[-54.4429,40.2567,2.23],[-53.5881,-56.7351,1.94],[-52.6511,30.3686,4.01],[-52.6046,62.9941,4.21],[-51.6968,11.3033,4.03],[-50.6127,14.5951,3.64],[-50.6082,-47.2915,3.11],[-50.0905,15.9121,3.77],[-49.642,45.2803,1.25],[-48.7604,-66.2032,3.42],[-48.6776,61.8388,3.41],[-48.5844,30.7197,4.22],[-48.4761,-25.2709,4.13],[-48.4472,33.9703,2.48],[-48.081,-9.4958,3.78],[-47.0446,-26.9191,4.12],[-46.2975,-58.4542,3.67],[-45.7066,41.1671,3.94],[-43.7672,43.9279,3.72],[-43.5132,-17.2329,4.08],[-41.7659,30.2269,3.21],[-41.3021,38.0453,3.74],[-41.044,5.2478,3.92],[-40.646,39.3947,4.22],[-40.3551,62.5856,2.45],[-39.4783,19.8045,4.08],[-38.3891,-65.3662,4.21],[-38.3332,-22.4113,3.77],[-37.835,70.5607,3.23],[-37.1103,-5.5712,2.9],[-36.5048,45.5918,3.98],[-34.9773,-16.6623,3.69],[-34.6306,-77.39,3.73],[-34.1231,58.78,4.23],[-33.9535,9.875,2.38],[-33.8386,25.645,4.14],[-33.6378,61.1208,4.25],[-33.3016,49.3096,4.23],[-33.2398,-16.1273,2.85],[-31.5178,-37.3649,3],[-28.554,-0.3199,2.95],[-28.2472,25.3451,3.77],[-27.9417,-46.961,1.73],[-27.4501,6.1979,3.52],[-27.2863,58.2013,3.39],[-26.2409,57.0436,4.18],[-26.0076,37.7487,4.14],[-25.7915,-7.7833,4.17],[-25.3746,-60.2596,2.87],[-24.5859,-1.3873,3.86],[-22.792,-0.02,3.65],[-22.7072,58.4152,4.07],[-22.6826,-43.4956,3.97],[-22.5607,-43.7492,4.12],[-22.1771,50.2825,3.76],[-21.1609,-0.1175,4.04],[-19.8361,-27.0436,4.18],[-19.6345,10.8314,3.41],[-19.3331,-46.8846,2.07],[-19.2494,30.2212,2.93],[-18.4854,-81.3816,4.13],[-18.3672,23.5657,3.97],[-18.3267,12.1729,4.2],[-17.8613,-51.3169,3.49],[-17.6021,-13.5926,4.05],[-17.5799,66.2004,3.5],[-17.4992,24.6016,3.51],[-16.8464,-7.5796,3.73],[-16.3374,-15.8208,3.27],[-16.0129,-32.5396,4.2],[-15.5873,-29.6222,1.17],[-14.78,-52.7541,4.11],[-14.5197,42.326,3.62],[-14.0564,28.0828,2.44],[-13.8098,15.2053,2.49],[-12.6383,-21.1724,3.68],[-12.4103,-45.2467,3.88],[-11.4193,-6.049,4.22],[-11.0271,-9.0877,4.24],[-10.7086,3.2823,3.7],[-10.6426,-58.2357,3.99],[-9.2574,-20.1006,3.96],[-5.609,46.4582,3.81],[-5.1631,77.6323,3.21],[-5.0123,5.6263,4.13],[-4.8979,44.3339,4.15],[-0.1721,6.8633,4.03]];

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

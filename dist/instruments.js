const instrumentLessons = {
  quadrant: {
    name: 'รูบูอฺมูญัยยับ', subtitle: 'Rubʿ al-mujayyab · Sine quadrant',
    purpose: 'แผ่นหนึ่งในสี่ของวงกลมใช้วัดมุมเงย และมีตารางสำหรับอ่านค่าไซน์กับโคไซน์บนสเกล 60 ส่วน นักดาราศาสตร์นำมุมที่วัดได้ไปใช้ในงานหาเวลาและคำนวณทางดาราศาสตร์',
    steps: [
      'เลือกจังหวัด วันที่ และเวลา ให้ดวงอาทิตย์อยู่เหนือขอบฟ้า หรือเลือกโหมดปรับมุมดวงอาทิตย์เอง',
      'ลากแผ่นเครื่องมือ หรือเลื่อนตัวปรับมุม ให้แนวเล็งทาบกับแนวไปยังดวงอาทิตย์จำลอง',
      'อ่านมุมที่สายดิ่งตัดส่วนโค้ง แล้วอ่านระยะในตารางเป็น 60 sin θ และ 60 cos θ',
      'ตัวอย่าง: ตั้งดวงอาทิตย์จำลอง 30° แล้วเอียงแผ่นจนเส้นฟ้าทับเส้นทอง จะอ่าน 30.0° ได้ค่าไซน์บนสเกล 60 เท่ากับ 30.00 และโคไซน์ 51.96'
    ],
    source: 'https://www.islam.museum/en/invention/sine-quadrant/',
    sourceName: 'Islam Museum · Sine quadrant'
  },
  astrolabe: {
    name: 'แอสโทรแลบ', subtitle: 'Planispheric astrolabe',
    purpose: 'แอสโทรแลบฉายทรงกลมฟ้าลงบนแผ่นราบ ด้านหลังใช้แขนเล็งวัดมุมเงย ด้านหน้าใช้แผ่นดาวหมุนเทียบกับแผ่นประจำละติจูดเพื่อหาตำแหน่งท้องฟ้าหรืออ่านเวลาสุริยคติ',
    steps: [
      'เลือกจังหวัดและวัน จากนั้นขยับแขนเล็งด้านหลังให้ตรงกับดวงอาทิตย์จำลองเพื่ออ่านมุมเงย',
      'หมุนแผ่นดาวด้านหน้าจนจุดดวงอาทิตย์บนเส้นทางประจำวันเข้าใกล้ตำแหน่งสังเกต เลือกครึ่งเช้าหรือครึ่งบ่ายให้ตรงกับการสังเกต',
      'อ่านเวลาสุริยคติจากตำแหน่งแผ่นดาว เวลา 12:00 คือดวงอาทิตย์ผ่านเมริเดียนท้องถิ่น',
      'วงฟ้าคือจุดอ้างอิงในการฝึก จุดทองคือดวงอาทิตย์บนแผ่นดาวที่กำลังหมุน เส้นบนแผ่นรองคือแนวขอบฟ้าและแนวมุมเงยคงที่ของละติจูดนั้น 15° ของมุมชั่วโมงเท่ากับ 1 ชั่วโมง'
    ],
    source: 'https://resources.metmuseum.org/resources/metpublications/pdf/Masterpieces_from_the_Department_of_Islamic_Art_in_The_Metropolitan_Museum_of_Art.pdf',
    sourceName: 'The Met · แอสโทรแลบของอุมัร อิบนุ ยูซุฟ'
  },
  sundial: {
    name: 'นาฬิกาแดด', subtitle: 'Horizontal sundial',
    purpose: 'นาฬิกาแดดแนวราบอ่านเวลาจากทิศเงาของเข็มที่เอียงขนานแกนโลก เส้นชั่วโมงบนหน้าปัดขึ้นกับละติจูด จุดเที่ยงหมายถึงเที่ยงสุริยคติของสถานที่นั้น',
    steps: [
      'เลือกจังหวัด วันที่ และเวลา แบบจำลองจะตั้งความเอียงเข็มตามละติจูด',
      'ลากหน้าปัดหรือใช้ตัวปรับเพื่อให้ขีด N ตรงกับทิศเหนือจริงด้านบน',
      'เปลี่ยนเวลาแล้วดูเงาเคลื่อน อ่านชั่วโมงจากเส้นที่เงาตัด และลองหมุนหน้าปัดให้คลาดเพื่อดูผล',
      'เส้นเงาเข้มบนหน้าปัดใช้บอกเวลา ส่วนแถบเงาข้างแท่งตั้งฉากฝั่งซ้ายใช้เทียบความยาวเงาเมื่อฝึกหาอัศริ หากดวงอาทิตย์อยู่ใต้ขอบฟ้า จะไม่มีเวลาอ่านจากเงา'
    ],
    source: 'https://sundialsoc.org.uk/all-about-sundials/how-sundials-work/how-sundials-work-part-2/',
    sourceName: 'British Sundial Society · การทำงานของนาฬิกาแดด'
  }
};

const instrumentRadians = Math.PI / 180;
const instrumentPoint = (x, y, angle, radius) => [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
const signedDegrees = angle => (angle % 360 + 540) % 360 - 180;

function instrumentSolar(date, minutes, province) {
  const instant = new Date(+thaiMidnight(date) + minutes * 60000);
  const observer = new astronomy.Observer(province.lat, province.lon, 0);
  const equator = astronomy.Equator('Sun', instant, observer, true, true);
  const horizon = astronomy.Horizon(instant, observer, equator.ra, equator.dec);
  const hourAngle = signedDegrees(astronomy.HourAngle('Sun', instant, observer) * 15);
  return {alt: horizon.altitude, az: horizon.azimuth, dec: equator.dec, ra: equator.ra * 15, hourAngle, solarHours: 12 + hourAngle / 15};
}

function instrumentLine(ctx, a, b, color, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(...a);
  ctx.lineTo(...b);
  ctx.stroke();
}

function instrumentDot(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}

function instrumentLabel(ctx, text, x, y, color = '#fff1ca', size = 15) {
  ctx.fillStyle = color;
  ctx.font = `600 ${size}px system-ui`;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}

function instrumentBrass(ctx, x, y, size) {
  const metal = ctx.createLinearGradient(x - size, y - size, x + size, y + size);
  for (const [position, color] of [[0, '#654330'], [.24, '#dba974'], [.39, '#ffe3a6'], [.63, '#a46539'], [.82, '#d7a264'], [1, '#73442e']]) {
    metal.addColorStop(position, color);
  }
  return metal;
}

function drawInstrumentSun(ctx, x, y) {
  const glow = ctx.createRadialGradient(x, y, 5, x, y, 44);
  glow.addColorStop(0, '#ffc26d99');
  glow.addColorStop(1, '#ffc26d00');
  instrumentDot(ctx, x, y, 44, glow);
  instrumentDot(ctx, x, y, 13, '#ffe49a');
}

function drawInstrumentSky(ctx, lit) {
  const glow = ctx.createLinearGradient(0, 0, 0, 400);
  glow.addColorStop(0, lit ? '#254961' : '#0b1829');
  glow.addColorStop(1, lit ? '#173746' : '#1c3040');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 700, 400);
}

function drawQuadrant(ctx, angle, sun) {
  const cx = 350, cy = 175, radius = 140;
  instrumentLine(ctx, [55, cy], [645, cy], '#c5e2ef58');
  if (sun.alt > 0) {
    const [x, y] = instrumentPoint(cx, cy, Math.PI + sun.alt * instrumentRadians, 145);
    drawInstrumentSun(ctx, x, y);
    instrumentLine(ctx, [cx, cy], [x, y], '#fbd483', 2);
  }
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle * instrumentRadians);
  ctx.fillStyle = instrumentBrass(ctx, 55, 70, 135);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, radius, 0, Math.PI / 2);
  ctx.closePath();
  ctx.fill();
  ctx.clip();
  for (let i = 1; i < 12; i += 1) {
    const p = i * radius / 12;
    instrumentLine(ctx, [p, 0], [p, radius], i % 2 ? '#66422d' : '#f2c68b');
    instrumentLine(ctx, [0, p], [radius, p], i % 2 ? '#66422d' : '#f2c68b');
  }
  for (let i = 0; i <= 90; i += 1) {
    const rad = (90 - i) * instrumentRadians;
    instrumentLine(ctx, instrumentPoint(0, 0, rad, 138), instrumentPoint(0, 0, rad, i % 5 ? 136 : i % 15 ? 132 : 125), '#34251f', i % 5 ? .65 : 1.4);
    if (i % 15 === 0) {
      const [x, y] = instrumentPoint(0, 0, rad, 112);
      instrumentLabel(ctx, i + '°', x, y + 4, '#2c211c', 11);
    }
  }
  for (const x of [32, 93]) {
    instrumentDot(ctx, x, 5, 6, '#513929');
    instrumentDot(ctx, x, 5, 2.5, '#e6c18d');
  }
  ctx.restore();
  instrumentLine(ctx, [cx, cy], instrumentPoint(cx, cy, Math.PI + angle * instrumentRadians, 190), '#c1eef3', 2);
  instrumentLine(ctx, [cx, cy], [cx, cy + radius + 37], '#f3edda', 2);
  instrumentDot(ctx, cx, cy + radius + 26, 8, '#e5ba79');
  instrumentDot(ctx, cx, cy, 4, '#f4e1a0');
  instrumentLabel(ctx, 'แนวเล็งและสายดิ่ง', 350, 380);
}

function astrolabeProjection(angle, declination) {
  const radius = 84 * Math.tan((90 - declination) * instrumentRadians / 2);
  return instrumentPoint(489, 199, (angle + 90) * instrumentRadians, radius);
}

function drawAstrolabe(ctx, alidade, rete, sun, latitude) {
  const cx = 161, cy = 199;
  instrumentDot(ctx, cx, cy, 120, instrumentBrass(ctx, cx, cy, 120));
  instrumentDot(ctx, cx, cy, 103, '#372c29');
  for (let i = 0; i < 360; i += 5) {
    const a = i * instrumentRadians;
    instrumentLine(ctx, instrumentPoint(cx, cy, a, 117), instrumentPoint(cx, cy, a, i % 30 ? 112 : 107), '#fff0bd');
  }
  for (const degrees of [0, 30, 60, 90]) {
    const [x, y] = instrumentPoint(cx, cy, -degrees * instrumentRadians, 87);
    instrumentLabel(ctx, degrees + '°', x, y + 4, '#fff0bd', 11);
  }
  if (sun.alt > 0) {
    const a = -sun.alt * instrumentRadians;
    const [x, y] = instrumentPoint(cx, cy, a, 136);
    drawInstrumentSun(ctx, x, y);
    instrumentLine(ctx, [cx, cy], [x, y], '#ffdf95', 1.5);
  }
  const a = -alidade * instrumentRadians;
  instrumentLine(ctx, instrumentPoint(cx, cy, a, -108), instrumentPoint(cx, cy, a, 109), '#d9e8eb', 5);
  instrumentDot(ctx, cx, cy, 7, '#fff3bc');

  instrumentDot(ctx, 489, 199, 135, instrumentBrass(ctx, 489, 199, 135));
  instrumentDot(ctx, 489, 199, 126, '#312a27');
  ctx.save();
  ctx.beginPath();
  ctx.arc(489, 199, 125, 0, 2 * Math.PI);
  ctx.clip();
  const phi = latitude * instrumentRadians;
  for (const altitude of [0, 15, 30, 45, 60]) {
    const h = altitude * instrumentRadians;
    let previous;
    for (let az = 0; az <= 360; az += 3) {
      const azimuth = az * instrumentRadians;
      const dec = Math.asin(Math.sin(phi) * Math.sin(h) + Math.cos(phi) * Math.cos(h) * Math.cos(azimuth));
      const hour = Math.atan2(-Math.cos(h) * Math.sin(azimuth), Math.sin(h) * Math.cos(phi) - Math.cos(h) * Math.sin(phi) * Math.cos(azimuth));
      const pt = astrolabeProjection(hour / instrumentRadians, dec / instrumentRadians);
      if (previous) instrumentLine(ctx, previous, pt, altitude ? '#c69c684a' : '#fbdc9e', altitude ? .65 : 1.8);
      previous = pt;
    }
  }
  for (let hour = 6; hour <= 18; hour += 1) {
    const angle = (hour - 12) * 15;
    const [x, y] = instrumentPoint(489, 199, (angle + 90) * instrumentRadians, 113);
    instrumentLabel(ctx, String(hour), x, y + 4, '#f3d4a3', 11);
  }
  ctx.strokeStyle = '#f8c7839c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(489, 199, 84 * Math.tan((90 - sun.dec) * instrumentRadians / 2), 0, 2 * Math.PI);
  ctx.stroke();
  const stars = [[68.98, 16.51], [88.79, 7.41], [101.29, -16.72], [213.92, 19.18], [279.23, 38.78], [310.36, 45.28]];
  for (const [ra, dec] of stars) {
    const pt = astrolabeProjection(sun.ra - ra + rete, dec);
    instrumentLine(ctx, astrolabeProjection(sun.ra - ra + rete, 55), pt, '#dca86d88', 1.7);
    instrumentDot(ctx, ...pt, 3.2, '#ffe5a2');
  }
  if (sun.alt > 0) {
    const actual = astrolabeProjection(sun.hourAngle, sun.dec);
    ctx.strokeStyle = '#a8e2e4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(...actual, 8, 0, 2 * Math.PI);
    ctx.stroke();
  }
  instrumentLine(ctx, [489, 199], instrumentPoint(489, 199, (rete + 90) * instrumentRadians, 120), '#f5d486', 3);
  instrumentDot(ctx, ...astrolabeProjection(rete, sun.dec), 5.5, '#ffd477');
  instrumentDot(ctx, 489, 199, 6, '#fff3bc');
  ctx.restore();
  instrumentLabel(ctx, 'ด้านหลัง · แขนเล็ง', 161, 365);
  instrumentLabel(ctx, 'ด้านหน้า · แผ่นดาวหมุน', 489, 365);
}

function dialShadow(sun, latitude, bearing) {
  if (sun.alt <= 0) return null;
  const phi = latitude * instrumentRadians;
  const az = sun.az * instrumentRadians;
  const cot = 1 / Math.tan(sun.alt * instrumentRadians);
  const rotation = bearing * instrumentRadians;
  const east = Math.cos(phi) * Math.sin(rotation) - Math.sin(phi) * Math.sin(az) * cot;
  const north = Math.cos(phi) * Math.cos(rotation) - Math.sin(phi) * Math.cos(az) * cot;
  const dialEast = east * Math.cos(rotation) - north * Math.sin(rotation);
  const dialNorth = east * Math.sin(rotation) + north * Math.cos(rotation);
  const hour = 12 + Math.atan2(dialEast / Math.sin(phi), dialNorth) / instrumentRadians / 15;
  return {east, north, hour, dialEast, dialNorth};
}

function drawSundial(ctx, bearing, sun, latitude) {
  const cx = 350, cy = 211, radius = 139;
  instrumentLabel(ctx, 'ทิศเหนือจริง', cx, 25);
  instrumentLine(ctx, [cx, 33], [cx, 60], '#bce4e1', 2);
  instrumentDot(ctx, cx, cy, radius, instrumentBrass(ctx, cx, cy, radius));
  instrumentDot(ctx, cx, cy, radius - 11, '#e4bb83');
  for (let degree = 0; degree < 360; degree += 5) {
    const a = (degree + bearing - 90) * instrumentRadians;
    instrumentLine(ctx, instrumentPoint(cx, cy, a, radius - 4), instrumentPoint(cx, cy, a, degree % 30 ? radius - 8 : radius - 11), '#442f25');
  }
  const phi = latitude * instrumentRadians;
  const rotation = bearing * instrumentRadians;
  for (let hour = 5; hour <= 19; hour += 1) {
    const h = (hour - 12) * 15 * instrumentRadians;
    const angle = Math.atan2(Math.sin(phi) * Math.sin(h), Math.cos(h)) - Math.PI / 2 + rotation;
    instrumentLine(ctx, [cx, cy], instrumentPoint(cx, cy, angle, radius - 14), '#52382c', hour === 12 ? 2.2 : 1);
    if (hour >= 6 && hour <= 18) {
      const outer = rotation - Math.PI / 2 + (hour - 12) * 12.5 * instrumentRadians;
      instrumentLine(ctx, instrumentPoint(cx, cy, angle, radius - 30), instrumentPoint(cx, cy, outer, radius - 18), '#805737', .7);
      const [x, y] = instrumentPoint(cx, cy, outer, radius - 10);
      instrumentLabel(ctx, String(hour), x, y + 4, '#32251d', 10);
    }
  }
  const [nx, ny] = instrumentPoint(cx, cy, rotation - Math.PI / 2, 151);
  instrumentLabel(ctx, 'N', nx, ny + 5, '#ffe1a0');
  const shadow = dialShadow(sun, latitude, bearing);
  // Clip the shadow to the plate while keeping the full value for the hour reading.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 8, 0, 2 * Math.PI);
  ctx.clip();
  if (shadow) {
    instrumentLine(ctx, [cx, cy], [cx + 68 * shadow.east, cy - 68 * shadow.north], '#27252bd9', 9);
  }
  instrumentLine(ctx, [cx, cy], instrumentPoint(cx, cy, rotation - Math.PI / 2, 68 * Math.cos(phi)), '#693e26', 6);
  ctx.restore();
  if (shadow) {
    const [sx, sy] = instrumentPoint(cx, cy, (sun.az - 90) * instrumentRadians, 173);
    drawInstrumentSun(ctx, sx, sy);
    instrumentLine(ctx, [sx, sy], instrumentPoint(cx, cy, (sun.az - 90) * instrumentRadians, 126), '#ffdc8c', 2);
  }
  if (shadow) {
    const base = [105, 283];
    instrumentLine(ctx, [30, base[1]], [174, base[1]], '#c3dfde6b');
    instrumentLine(ctx, base, [base[0], base[1] - 24], '#ffe2a6', 4);
    const length = Math.min(67, 24 / Math.tan(sun.alt * instrumentRadians));
    instrumentLine(ctx, base, [base[0] + length, base[1]], '#ffb76e', 3);
    instrumentLabel(ctx, 'แท่งตั้งฉาก', 105, 307, '#e5f1ef', 12);
  }
  instrumentDot(ctx, cx, cy, 4, '#fff2c7');
  instrumentLabel(ctx, 'มองจากด้านบน · เงาเปลี่ยนตามตำแหน่งดวงอาทิตย์', cx, 380);
}

function renderInstrumentsModal(container) {
  container.innerHTML = `<div class="instrument-lab">
    <div class="instrument-choice" role="group" aria-label="เลือกเครื่องมือจำลอง">
      ${Object.entries(instrumentLessons).map(([id, tool]) => `<button type="button" class="reader-action" data-instrument="${id}" aria-pressed="${id === 'quadrant'}">${tool.name}</button>`).join('')}
    </div>
    <div class="instrument-intro"></div>
    <section class="instrument-workspace" aria-label="ควบคุมการจำลอง">
      <div class="instrument-controls">
        <label>จังหวัด<select id="instrumentProvince">${THAI_PROVINCES.map((place, i) => `<option value="${i}" ${i === locationState.province ? 'selected' : ''}>${place.name}</option>`).join('')}</select></label>
        <label>อำเภอหรือเขต<select id="instrumentDistrict">${districtOptions(locationState.province, locationState.district)}</select></label>
        <label>วันที่ (ค.ศ.)<input id="instrumentDate" type="date" value="${thaiDate()}" min="1900-01-01" max="2100-12-31"></label>
        <label>เวลาไทย <output id="instrumentTimeLabel"></output><input id="instrumentTime" type="range" min="0" max="1439" value="540" step="1"></label>
        <label>ตำแหน่งดวงอาทิตย์<select id="instrumentSunMode"><option value="actual">ตามวัน เวลา และพิกัด</option><option value="manual">ปรับมุมเงยเอง</option></select></label>
        <label id="manualSunControl" hidden>มุมเงยจำลอง <output id="manualSunLabel"></output><input id="manualSun" type="range" min="-10" max="90" value="33"></label>
      </div>
      <figure class="instrument-figure">
        <div class="instrument-view-actions">
          <button type="button" class="reader-action" id="instrument3dToggle" aria-pressed="false">เปิดแบบ 3D</button>
          <button type="button" class="reader-action" id="instrumentZoom" aria-pressed="false">ขยายดูสเกล</button>
        </div>
        <div class="instrument-3d-controls" hidden>
          <button type="button" class="reader-action" data-view="orbit">มุมเฉียง</button>
          <button type="button" class="reader-action" data-view="top">อ่านหน้าปัดตรง</button>
          <button type="button" class="reader-action" data-view="zoom-in" aria-label="ซูมเข้า">+</button>
          <button type="button" class="reader-action" data-view="zoom-out" aria-label="ซูมออก">−</button>
          <button type="button" class="reader-action" data-view="flip" hidden>พลิกไปด้านหลัง</button>
        </div>
        <p class="instrument-3d-status" role="status"></p>
        <div id="instrument-3d-host" hidden></div>
        <p class="instrument-3d-legend" hidden></p>
        <div class="instrument-viewport" tabindex="0" aria-label="พื้นที่เลื่อนภาพเมื่อขยาย">
          <canvas id="instrumentCanvas" width="700" height="400" role="img" aria-label="ภาพจำลองเครื่องมือดาราศาสตร์และดวงอาทิตย์"></canvas>
        </div>
        <figcaption id="instrumentDragHelp"></figcaption>
      </figure>
      <div class="instrument-adjust"></div>
      <dl class="instrument-readings" aria-live="off"></dl>
      <div class="instrument-working"></div>
      <p class="instrument-hint" role="status"></p>
    </section>
    ${instrumentPracticeMarkup()}
    <section class="instrument-explanation"></section>
  </div>`;
  const lab = container.querySelector('.instrument-lab');
  const canvas = lab.querySelector('canvas');
  const provinceInput = lab.querySelector('#instrumentProvince');
  const districtInput = lab.querySelector('#instrumentDistrict');
  let districtProvince = provinceInput.value;
  function refreshDistricts() {
    if (provinceInput.value === districtProvince) return;
    districtProvince = provinceInput.value;
    districtInput.innerHTML = districtOptions(Number(districtProvince));
  }
  provinceInput.addEventListener('input', refreshDistricts);
  provinceInput.addEventListener('change', refreshDistricts);
  const dateInput = lab.querySelector('#instrumentDate');
  const time = lab.querySelector('#instrumentTime');
  const sunMode = lab.querySelector('#instrumentSunMode');
  const manualSun = lab.querySelector('#manualSun');
  const controls = lab.querySelector('.instrument-adjust');
  let mode = 'quadrant';
  let cachedSun;
  let drag;
  let snapshot = {mode};
  let scene;
  let view3D = false;
  let astrolabeSide = 'front';
  const sceneHost = lab.querySelector('#instrument-3d-host');
  const viewport2D = lab.querySelector('.instrument-viewport');
  const sceneStatus = lab.querySelector('.instrument-3d-status');
  const sceneToggle = lab.querySelector('#instrument3dToggle');
  const sceneButtons = lab.querySelector('.instrument-3d-controls');
  const sceneLegend = lab.querySelector('.instrument-3d-legend');
  const flip = sceneButtons.querySelector('[data-view=flip]');
  let requestScene = false;

  async function show3D() {
    if (requestScene) return;
    requestScene = true;
    sceneToggle.disabled = true;
    if (!scene) sceneStatus.textContent = 'กำลังเปิดฉาก 3D…';
    try {
      if (!scene) {
        const {createInstrumentScene} = await import('./instruments-3d.js');
        if (!lab.isConnected || !lab.closest('.is-open')) return;
        scene = createInstrumentScene(sceneHost);
      }
      view3D = true;
      sceneHost.hidden = false;
      viewport2D.hidden = true;
      sceneButtons.hidden = false;
      sceneLegend.hidden = false;
      lab.querySelector('#instrumentZoom').hidden = true;
      sceneToggle.textContent = 'กลับไปดูสเกล 2D';
      sceneToggle.setAttribute('aria-pressed', 'true');
      sceneStatus.textContent = '';
      syncScene();
    } catch {
      sceneStatus.textContent = 'เบราว์เซอร์นี้เปิดฉาก WebGL ไม่ได้ คุณยังใช้สเกล 2D และบทฝึกได้';
    } finally {
      requestScene = false;
      sceneToggle.disabled = false;
    }
  }

  function syncScene() {
    if (!view3D || !snapshot.sun) return;
    sceneButtons.querySelector('[data-view="top"]').textContent=mode==='sundial'?'อ่านเงาจากด้านบน':mode==='quadrant'?'อ่านสเกลตรงแนวลูกดิ่ง':'อ่านหน้าปัดตรง';
    flip.hidden = mode !== 'astrolabe';
    flip.textContent = astrolabeSide === 'front' ? 'พลิกไปด้านหลัง' : 'พลิกกลับด้านหน้า';
    sceneLegend.textContent = mode === 'sundial'
      ? 'เส้นสีทองคือตำแหน่งเงาเข็มบนหน้าปัด · ตัวเลขวงนอกเชื่อมกับเส้นชั่วโมงจริงด้านในเพื่อเลี่ยงเลขทับกัน'
      : mode==='quadrant'?'หมุนแผ่นแล้วอ่านองศาตรงที่สายลูกดิ่งตัดขอบโค้ง สายยังชี้ลงแม้แผ่นจะเอียง'
      : astrolabeSide==='back'?'เลื่อนแขนเล็ง แล้วอ่านมุมที่ปลายแขนตัดสเกลวงนอก':'หมุนโครงดาวเทียบเส้นมุมเงยบนแผ่นละติจูด พลิกด้านหลังเพื่อทดลองแขนเล็ง';
    scene.update({...snapshot, side: astrolabeSide});
  }

  sceneToggle.addEventListener('click', () => {
    if (!view3D) {
      show3D();
      return;
    }
    view3D = false;
    sceneHost.hidden = true;
    sceneLegend.hidden = true;
    sceneButtons.hidden = true;
    viewport2D.hidden = false;
    lab.querySelector('#instrumentZoom').hidden = false;
    sceneToggle.textContent = 'เปิดแบบ 3D';
    sceneToggle.setAttribute('aria-pressed', 'false');
    redraw();
  });

  sceneButtons.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => {
    const view = button.dataset.view;
    if (view === 'flip') {
      astrolabeSide = astrolabeSide === 'front' ? 'back' : 'front';
      scene.preset('orbit');
      syncScene();
    } else if (view.startsWith('zoom')) {
      scene.zoom(view === 'zoom-in' ? -.19 : .19);
    } else {
      scene.preset(view);
    }
  }));
  const updatePractice = attachInstrumentPractice(lab, {
    read: () => snapshot,
    setTime(value, useActualSun = false) {
      if (useActualSun) sunMode.value = 'actual';
      time.value = value;
      redraw();
    }
  });
  const zoom = lab.querySelector('#instrumentZoom');
  zoom.addEventListener('click', () => {
    const viewport = lab.querySelector('.instrument-viewport');
    const enlarged = viewport.classList.toggle('instrument-enlarged');
    zoom.setAttribute('aria-pressed', String(enlarged));
    zoom.textContent = enlarged ? 'กลับขนาดปกติ' : 'ขยายดูสเกล';
    redraw();
    if (enlarged) {
      viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
      viewport.scrollTop = (viewport.scrollHeight - viewport.clientHeight) / 2;
    }
  });

  function useControls() {
    const alidade = mode === 'astrolabe';
    const dial = mode === 'sundial';
    controls.innerHTML = `
      <label>${dial ? 'หมุนหน้าปัดจากเหนือจริง' : alidade ? 'ขยับแขนเล็งด้านหลัง' : 'เอียงแผ่นเครื่องมือ'}
        <output id="instrumentAngleLabel"></output>
        <input id="instrumentAngle" type="range" min="${dial ? -180 : 0}" max="${dial ? 180 : 90}" value="${dial ? 30 : 25}" step="0.1">
      </label>
      ${alidade ? `<label>หมุนแผ่นดาวด้านหน้า <output id="instrumentReteLabel"></output><input id="instrumentRete" type="range" min="-180" max="180" value="-15" step="0.1"></label>` : ''}
      <button type="button" class="reader-action" id="instrumentReset">ตั้งเครื่องมือใหม่</button>`;
    controls.querySelector('#instrumentReset').addEventListener('click', () => {
      useControls();
      controls.querySelector('#instrumentAngle').focus();
      redraw();
    });
  }

  function setMode(next) {
    mode = next;
    astrolabeSide = 'front';
    const tool = instrumentLessons[mode];
    lab.querySelectorAll('[data-instrument]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.instrument === next)));
    lab.querySelector('.instrument-intro').innerHTML = `<h3>${tool.name}</h3><p class="reader-meta" lang="en">${tool.subtitle}</p><p>${tool.purpose}</p>`;
    lab.querySelector('.instrument-explanation').innerHTML = `<h3>วิธีทดลอง</h3><ol>${tool.steps.map(step => `<li>${step}</li>`).join('')}</ol>
      <p>ภาพและสเกลย่อส่วนเพื่อการเรียนรู้ · แบบจำลองใช้แสงอาทิตย์ตามตำแหน่งผู้สังเกตจริงเมื่อเลือกโหมดวันและเวลา</p>
      ${mode !== 'sundial' ? '<p>ในการใช้งานจริง ให้ใช้เงาหรือฉายแสงเพื่อจัดแนว หลีกเลี่ยงการมองดวงอาทิตย์ผ่านช่องเล็งโดยตรง</p>' : ''}
      ${mode === 'astrolabe' ? '<figure class="instrument-artifact"><img src="learn-astrolabe.webp" loading="lazy" alt="แอสโทรแลบทองเหลืองของอุมัร อิบนุ ยูซุฟ"><figcaption>แอสโทรแลบ ค.ศ. 1291 · <a href="https://www.metmuseum.org/art/collection/search/444408" target="_blank" rel="noopener">ภาพ The Met, CC0</a></figcaption></figure>' : ''}
      <p><a href="${tool.source}" target="_blank" rel="noopener">${tool.sourceName}</a></p>`;
    lab.querySelector('#instrumentDragHelp').textContent = mode === 'astrolabe'
      ? 'ลากฝั่งซ้ายเพื่อหมุนแขนเล็ง หรือฝั่งขวาเพื่อหมุนแผ่นดาว · ใช้แถบเลื่อนแทนได้'
      : 'ลากบนเครื่องมือ หรือใช้แถบเลื่อนด้านล่าง';
    sunMode.disabled = mode !== 'quadrant';
    if (sunMode.disabled) sunMode.value = 'actual';
    useControls();
    redraw();
  }

  function redraw() {
    const resolution = Math.max(1, canvas.getBoundingClientRect().width / 700);
    const date = dateInput.value;
    if (!date || !dateInput.validity.valid) {
      lab.querySelector('.instrument-hint').textContent = 'กรุณาเลือกวันที่ในช่วง ค.ศ. 1900–2100';
      lab.querySelector('.instrument-readings').replaceChildren();
      lab.querySelector('.instrument-working').replaceChildren();
      snapshot = {mode};
      updatePractice();
      const context = logicalCanvas(canvas, 700, 400, resolution);
      if (context) drawInstrumentSky(context, false);
      return;
    }
    const province = administrativeLocation(Number(provinceInput.value), districtInput.value);
    const placeKey = province.code || provinceInput.value;
    const key = date + ':' + time.value + ':' + placeKey;
    if (cachedSun?.key !== key) cachedSun = {key, value: instrumentSolar(date, Number(time.value), province)};
    const actual = cachedSun.value;
    const manual = sunMode.value === 'manual';
    const sun = manual ? {...actual, alt: Number(manualSun.value)} : actual;
    lab.querySelector('#manualSunControl').hidden = !manual;
    lab.querySelector('#manualSunLabel').textContent = manualSun.value + '°';
    lab.querySelector('#instrumentTimeLabel').textContent = formatTimeHM(Number(time.value) / 60);
    const angle = Number(controls.querySelector('#instrumentAngle').value);
    const rete = Number(controls.querySelector('#instrumentRete')?.value || 0);
    snapshot = {mode, place: province, date, sun, angle, rete, minute: Number(time.value), manual,
      key: mode + ':' + date + ':' + placeKey};
    lab.querySelector('#instrumentAngleLabel').textContent = angle.toFixed(1) + '°';
    if (mode === 'astrolabe') lab.querySelector('#instrumentReteLabel').textContent = rete.toFixed(1) + '°';
    const ctx = logicalCanvas(canvas, 700, 400, resolution);
    if (ctx) {
      drawInstrumentSky(ctx, sun.alt > 0);
      if (mode === 'quadrant') drawQuadrant(ctx, angle, sun);
      else if (mode === 'astrolabe') drawAstrolabe(ctx, angle, rete, sun, province.lat);
      else drawSundial(ctx, angle, sun, province.lat);
    }
    const readings = [['มุมเงยดวงอาทิตย์', sun.alt.toFixed(1) + '°']];
    let working;
    let hint = 'ดวงอาทิตย์อยู่ใต้ขอบฟ้าหรือที่ขอบฟ้า ลองเปลี่ยนเวลา';
    if (mode === 'quadrant') {
      const radians = angle * instrumentRadians;
      working = ['สเกลรูบูอฺ', workingLines(
        `θ = ${angle.toFixed(1)}° ≈ ${radians.toFixed(5)} rad`,
        `60 sin θ = 60 × sin(${angle.toFixed(1)}°) ≈ ${(60 * Math.sin(radians)).toFixed(2)}`,
        `60 cos θ = 60 × cos(${angle.toFixed(1)}°) ≈ ${(60 * Math.cos(radians)).toFixed(2)}`,
      )];
      readings.push(['มุมที่อ่านจากสายดิ่ง', angle.toFixed(1) + '°'], ['60 sin θ', (60 * Math.sin(radians)).toFixed(2)], ['60 cos θ', (60 * Math.cos(radians)).toFixed(2)]);
      if (sun.alt > 0) hint = Math.abs(sun.alt - angle) <= 1 ? 'แนวเล็งตรงแล้ว ลองอ่านมุมที่สายดิ่งตัดสเกล' :
        sun.alt > angle ? 'เงยแนวเล็งขึ้นอีกเล็กน้อย' : 'ลดมุมเงยของแนวเล็งลง';
    } else if (mode === 'astrolabe') {
      working = ['เวลาอ่านจากแผ่นดาว', workingLines(
        `H = ${rete.toFixed(1)}°`,
        `T = 12 + H/15 = 12 + (${rete.toFixed(1)})/15 ≈ ${(12 + rete / 15).toFixed(4)} h → ${formatTimeHM(12 + rete / 15)}`,
      )];
      readings.push(['มุมที่แขนเล็งอ่านได้', angle.toFixed(1) + '°'], ['เวลาที่อ่านจากแผ่นดาว', formatTimeHM(12 + rete / 15)], ['เวลาสุริยคติอ้างอิง', formatTimeHM(actual.solarHours)]);
      if (sun.alt > 0) hint = Math.abs(sun.alt - angle) > 2 ? 'เริ่มจากปรับแขนเล็งฝั่งซ้ายให้ตรงกับดวงอาทิตย์' :
        Math.abs(signedDegrees(rete - sun.hourAngle)) > 3 ? 'หมุนจุดสีทองบนแผ่นดาวให้ทับวงฟ้า' : 'จัดแนวทั้งสองด้านได้แล้ว ลองเทียบเวลาในช่องผลอ่าน';
    } else {
      const shadow = dialShadow(sun, province.lat, angle);
      working = ['อ่านจากเงาของเข็ม', shadow
        ? workingLines(
          `φ = ${province.lat.toFixed(4)}°, h = ${sun.alt.toFixed(2)}°, A = ${sun.az.toFixed(2)}°, θ = ${angle.toFixed(1)}°`,
          'e = cos φ sin θ − sin φ sin A cot h, n = cos φ cos θ − sin φ cos A cot h',
          `e ≈ ${shadow.east.toFixed(6)}, n ≈ ${shadow.north.toFixed(6)}`,
          `E = e cos θ − n sin θ ≈ ${shadow.dialEast.toFixed(6)}, N = e sin θ + n cos θ ≈ ${shadow.dialNorth.toFixed(6)}`,
          `T = 12 + atan2(E / sin φ, N)/15 ≈ ${shadow.hour.toFixed(5)} h → ${formatTimeHM(shadow.hour)}`,
        ) + '<p>A เป็นมุมทิศดวงอาทิตย์ θ เป็นมุมหมุนหน้าปัด ใช้ผล atan2 เป็นองศา</p>'
        : 'เมื่อดวงอาทิตย์อยู่ใต้ขอบฟ้า แบบจำลองไม่มีเงาให้ใช้คำนวณเวลา'];
      readings.push(['หน้าปัดคลาดจากเหนือจริง', angle.toFixed(1) + '°'], ['เวลาที่อ่านจากเงา', shadow ? formatTimeHM(shadow.hour) : '—'], ['เวลาสุริยคติอ้างอิง', formatTimeHM(actual.solarHours)]);
      if (shadow && !manual) {
        const longitudeCorrection = 4 * (105 - province.lon);
        const equationOfTime = ((actual.solarHours * 60 - Number(time.value) + longitudeCorrection + 2160) % 1440) - 720;
        const civilHours = shadow.hour + (longitudeCorrection - equationOfTime) / 60;
        readings.push(['เวลาไทยจากเงาที่อ่านได้', formatTimeHM((civilHours + 24) % 24)]);
        working[1] += `<p>เวลาไทย = เวลาที่อ่านจากเงา + 4(105° − ลองจิจูด) − สมการเวลา โดยค่าชดเชยลองจิจูดคือ ${longitudeCorrection.toFixed(2)} นาที และสมการเวลาคือ ${equationOfTime.toFixed(2)} นาที</p>`;
      }
      if (shadow) hint = Math.abs(angle) <= 2 ? 'หน้าปัดตรงกับเหนือจริงแล้ว · เวลาสุริยคติอาจต่างจากนาฬิกามาตรฐาน' : 'ลองหมุนหน้าปัดให้ N ตรงกับเหนือจริง แล้วเทียบเวลาอ่านจากเงา';
    }
    lab.querySelector('.instrument-readings').innerHTML = readings.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
    lab.querySelector('.instrument-working').innerHTML = calculationSteps('instrumentScaleWorking', [working]);
    const hintBox = lab.querySelector('.instrument-hint');
    if (hintBox.textContent !== hint) hintBox.textContent = hint;
    updatePractice();
    syncScene();
  }

  function slideWithPointer(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * 700 / rect.width;
    const y = (event.clientY - rect.top) * 400 / rect.height;
    if (!drag) {
      drag = mode === 'astrolabe' && x >= 350 ? 'rete' : 'angle';
    }
    const center = mode === 'astrolabe' ? (drag === 'rete' ? [489, 199] : [161, 199]) :
      mode === 'sundial' ? [350, 211] : [350, 175];
    if (Math.hypot(x - center[0], y - center[1]) < 10) return;
    const polar = Math.atan2(y - center[1], x - center[0]) / instrumentRadians;
    let bearing = signedDegrees(polar + 90);
    if (drag === 'rete') bearing = signedDegrees(polar - 90);
    else if (mode === 'quadrant') bearing = Math.min(90, Math.max(0, signedDegrees(polar - 180)));
    else if (mode === 'astrolabe') bearing = Math.min(90, Math.max(0, -polar));
    controls.querySelector(drag === 'rete' ? '#instrumentRete' : '#instrumentAngle').value = Math.round(bearing * 2) / 2;
    redraw();
  }

  lab.querySelectorAll('[data-instrument]').forEach(button => button.addEventListener('click', () => setMode(button.dataset.instrument)));
  lab.addEventListener('input', redraw);
  lab.addEventListener('change', redraw);
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || canvas.closest('.instrument-enlarged')) return;
    canvas.setPointerCapture?.(event.pointerId);
    slideWithPointer(event);
  });
  canvas.addEventListener('pointermove', event => {
    if (drag) slideWithPointer(event);
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(name, () => { drag = null; });
  }
  setMode('quadrant');
  if (typeof WebGLRenderingContext !== 'undefined') requestAnimationFrame(show3D);
}

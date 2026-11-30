const hilalLegend = {
  A: {color: '#23823c', text: 'A · เขียว · เห็นได้ง่ายด้วยตาเปล่า'},
  B: {color: '#bc338a', text: 'B · ม่วงแดง · ใช้อุปกรณ์ช่วย และอาจเห็นด้วยตาเปล่า'},
  C: {color: '#245ab8', text: 'C · น้ำเงิน · ต้องใช้อุปกรณ์ช่วย'},
  D: {color: null, text: 'D · ไม่ลงสี · คาดว่าไม่เห็นแม้ใช้อุปกรณ์'},
};

const sharedHilalLegend = {
  impossible: {color: '#c43e36', text: 'แดง · ดวงจันทร์ตกก่อนดวงอาทิตย์ หรือจันทร์ดับหลังอาทิตย์ตก ณ พิกัดนั้น'},
  unknown: {color: '#29aebd', text: 'ฟ้าอมเขียว · ข้อมูลขึ้นหรือตกของดวงอาทิตย์หรือดวงจันทร์ไม่พอสำหรับประเมิน'},
  outside: {color: '#677581', text: 'เทา · พ้นช่วงประเมินจันทร์เสี้ยวแรก 72 ชั่วโมงของไซต์'}
};

const thaiHilalLegend = {
  A: hilalLegend.A,
  B: {color: '#a8790c', text: 'B · เห็นได้เมื่อสภาพการสังเกตดีมาก'},
  C: {color: '#bc338a', text: 'C · อาจต้องใช้อุปกรณ์ช่วย'},
  D: {color: '#245ab8', text: 'D · ต้องใช้อุปกรณ์ช่วย'},
  E: {color: null, text: 'E · คาดว่าไม่เห็นแม้ใช้กล้องโทรทรรศน์'},
  F: {color: '#543d76', text: 'F · คาดว่าไม่เห็น หรือมุมห่างต่ำกว่า 7°'}
};
const mabimsHilalLegend = {
  pass: {color: '#23823c', text: 'เข้าเกณฑ์มุมเงย 3° และมุมห่าง 6.4°'},
  fail: {color: null, text: 'ต่ำกว่าเกณฑ์อย่างน้อยหนึ่งค่า'}
};

function hilalMapLegend(criterion) {
  const legend = criterion === 'thai' ? thaiHilalLegend : criterion === 'mabims' ? mabimsHilalLegend : hilalLegend;
  return {...legend, ...sharedHilalLegend};
}

let worldGeometry;
let mapWorker;
let mapKey;
let lastMap;
let mapRequest = 0;

function hilalMapMarkup() {
  return `<section class="hilal-map" aria-labelledby="hilal-map-title">
    <h3 id="hilal-map-title">แผนที่โลก · การเห็นจันทร์เสี้ยว</h3>
    <p id="hilal-map-status" role="status"></p>
    <canvas id="hilal-world-map" width="900" height="450" role="img" aria-label="แผนที่โซนการเห็นจันทร์เสี้ยว อ่านผลที่พิกัดที่เลือกและคำอธิบายสีใต้แผนที่"></canvas>
    <p id="hilal-map-point" aria-live="polite"></p>
    <ul id="hilal-map-legend" class="hilal-legend" aria-label="คำอธิบายโซนและสี"></ul>
    <p class="hilal-map-note">คำนวณตามเกณฑ์ที่เลือก ณ เย็นท้องถิ่นของแต่ละพื้นที่ ตัวอย่างกริดทุก 5° ขอบเขตโซนเป็นค่าประมาณ แตะแผนที่เพื่ออ่านผลของช่องนั้น ผลเฉพาะพิกัดด้านบนคำนวณจากจุดที่เลือกโดยตรง</p>
    <p class="hilal-map-note">สีโซนของ Odeh อ้างอิง <a href="https://astronomycenter.net/accut.html?l=en" target="_blank" rel="noopener">Accurate Times</a> · ขอบเขตแผนที่จาก <a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noopener">Natural Earth</a></p>
  </section>`;
}

function updateHilalMap(date, place, criterion = 'odeh', pointZone = 'unknown') {
  const legend = hilalMapLegend(criterion);
  const key = date + ':' + criterion;
  document.getElementById('hilal-map-legend').innerHTML = Object.values(legend).map(({color, text}) =>
    `<li><span class="hilal-swatch" style="background:${color || '#e2e8ee'}" aria-hidden="true"></span>${text}</li>`).join('');
  const canvas = document.getElementById('hilal-world-map');
  const status = document.getElementById('hilal-map-status');
  const point = document.getElementById('hilal-map-point');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const request = ++mapRequest;
  canvas.onclick = null;
  point.textContent = '';
  if (!date) {
    mapWorker?.terminate();
    mapWorker = null;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    status.textContent = 'เลือกวันที่เพื่อแสดงแผนที่';
    return;
  }

  if (place) {
    point.textContent = `${place.name} · ${legend[pointZone].text}`;
  }

  function show(grid, geometry) {
    if (request !== mapRequest || !canvas.isConnected) return;
    drawHilalMap(canvas, ctx, grid, geometry, place, legend);
    status.textContent = `${hilalCriteria[criterion].name} · ${date} (ค.ศ.) · วันท้องถิ่นของแต่ละพื้นที่`;
    canvas.onclick = event => {
      const size = canvas.getBoundingClientRect();
      const row = Math.floor((event.clientY - size.top) / size.height * grid.length);
      const col = Math.floor((event.clientX - size.left) / size.width * grid[0].length);
      const zone = grid[row]?.[col];
      if (!zone) return;
      point.textContent = `กึ่งกลางช่อง ${(87.5 - row * 5).toFixed(1)}°, ${(-177.5 + col * 5).toFixed(1)}° · ${legend[zone].text}`;
    };
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  status.textContent = 'กำลังคำนวณโซนทั่วโลก…';
  worldGeometry ??= fetch('hilal-world.json').then(response => {
    if (!response.ok) throw Error('World geometry unavailable');
    return response.json();
  }).catch(() => {
    worldGeometry = null;
    return null;
  });
  if (lastMap?.key === key) {
    const {grid} = lastMap;
    worldGeometry.then(geometry => show(grid, geometry));
    return;
  }
  if (!mapWorker || mapKey !== key) {
    mapWorker?.terminate();
    mapKey = key;
    try {
      mapWorker = new Worker('hilal-map-worker.js');
      mapWorker.postMessage({date, criterion});
    } catch {
      mapWorker = null;
      status.textContent = 'เบราว์เซอร์นี้ไม่สามารถสร้างแผนที่ได้';
      return;
    }
  }
  const worker = mapWorker;
  worker.onmessage = ({data}) => {
    if (mapWorker !== worker) return;
    lastMap = {key, grid: data.grid};
    worker.terminate();
    mapWorker = null;
    worldGeometry.then(geometry => show(data.grid, geometry));
  };
  worker.onerror = () => {
    if (mapWorker !== worker) return;
    worker.terminate();
    mapWorker = null;
    if (request === mapRequest) status.textContent = 'คำนวณแผนที่ไม่สำเร็จ กรุณาเลือกวันที่อีกครั้ง';
  };
}

function drawHilalMap(canvas, ctx, grid, geometry, place, legend) {
  const {width, height} = canvas;
  const x = lon => (lon + 180) / 360 * width;
  const y = lat => (90 - lat) / 180 * height;
  const rows = grid.length;
  const columns = grid[0].length;
  const cellWidth = width / columns;
  const cellHeight = height / rows;
  ctx.fillStyle = '#e2e8ee';
  ctx.fillRect(0, 0, width, height);
  grid.forEach((row, j) => row.forEach((zone, i) => {
    const color = legend[zone].color;
    if (!color) return;
    ctx.fillStyle = color;
    const left = Math.round(i * cellWidth);
    const top = Math.round(j * cellHeight);
    ctx.fillRect(left, top, Math.round((i + 1) * cellWidth) - left, Math.round((j + 1) * cellHeight) - top);
  }));
  ctx.beginPath();
  for (let lon = -150; lon <= 150; lon += 30) {
    ctx.moveTo(x(lon), 0);
    ctx.lineTo(x(lon), height);
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    ctx.moveTo(0, y(lat));
    ctx.lineTo(width, y(lat));
  }
  ctx.strokeStyle = '#fff5';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  for (const country of geometry || []) {
    for (const polygon of country) {
      for (const ring of polygon) {
        ring.forEach(([lon, lat], i) => {
          if (i) ctx.lineTo(x(lon), y(lat));
          else ctx.moveTo(x(lon), y(lat));
        });
        ctx.closePath();
      }
    }
  }
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#132336b0';
  ctx.stroke();
  if (!place) return;
  ctx.beginPath();
  ctx.arc(x(place.lon), y(place.lat), 6, 0, 2 * Math.PI);
  ctx.fillStyle = '#152438';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
}

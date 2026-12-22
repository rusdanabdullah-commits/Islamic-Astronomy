const DAY = 86400000;
const THAI_OFFSET = 7 * 3600000;
const astronomy = globalThis.Astronomy;
const observingSource = '<a href="https://www.astronomycenter.net/pdf/2006_cri.pdf" target="_blank" rel="noopener">Odeh (2006)</a> · <a href="https://astronomycenter.net/accut.html?l=en" target="_blank" rel="noopener">Accurate Times</a> · <a href="https://github.com/cosinekitty/astronomy" target="_blank" rel="noopener">Astronomy Engine</a>';

function thaiDate(time = Date.now()) {
  return new Date(time + THAI_OFFSET).toISOString().slice(0, 10);
}

function thaiMidnight(date) {
  return new Date(date + 'T00:00:00+07:00');
}

function localHours(event, midnight) {
  return event ? (event.date - midnight) / 3600000 : NaN;
}

function crescentEvening(date, lat, lon, start = thaiMidnight(date)) {
  const observer = new astronomy.Observer(lat, lon, 0);
  const sunset = astronomy.SearchRiseSet('Sun', observer, -1, start, 1);
  if (!sunset) return null;
  const sunsetMoon = astronomy.Equator('Moon', sunset, observer, true, true);
  const sunsetHorizon = astronomy.Horizon(sunset, observer, sunsetMoon.ra, sunsetMoon.dec);
  const midnightEnd = new Date(+start + DAY);
  const setting = crescentMoonset(observer, sunset);
  const lag = setting ? (setting.date - sunset.date) / 60000 : NaN;
  const conjunction = astronomy.SearchMoonPhase(0, sunset, -30);
  const age = conjunction ? (sunset.date - conjunction.date) / 3600000 : NaN;
  const best = lag > 0 ? new Date(+sunset.date + lag * 60000 * 4 / 9) : sunset.date;
  const {elongation, arcv, v, width} = crescentOdehMetrics(observer, best);
  const zone = !(lag > 0 && age < 72 && age >= 0) ? null : odehZone(v);
  return { sunset, setting, lag, age, best, elongation, arcv, v, width, zone, sunsetHorizon, midnightEnd };
}

function crescentMoonset(observer, sunset) {
  const dayBefore = new Date(+sunset.date - DAY);
  const nextMoonrise = astronomy.SearchRiseSet('Moon', observer, 1, sunset, 1.2);
  const nextMoonset = astronomy.SearchRiseSet('Moon', observer, -1, sunset, 1.2);
  const beforeSunset = astronomy.SearchRiseSet('Moon', observer, -1, dayBefore, 1);
  return nextMoonset && (!nextMoonrise || nextMoonset.date < nextMoonrise.date) ? nextMoonset : beforeSunset;
}

function crescentOdehMetrics(observer, best) {
  const sun = astronomy.Equator('Sun', best, observer, true, true);
  const moon = astronomy.Equator('Moon', best, observer, true, true);
  const moonHorizon = astronomy.Horizon(best, observer, moon.ra, moon.dec);
  const sunHorizon = astronomy.Horizon(best, observer, sun.ra, sun.dec);
  const elongation = astronomy.AngleBetween(sun.vec, moon.vec);
  const semidiameter = Math.asin(1737.4 / (moon.dist * 149597870.7)) * 180 / Math.PI * 60;
  const width = semidiameter * (1 - Math.cos(elongation * Math.PI / 180));
  const arcv = moonHorizon.altitude - sunHorizon.altitude;
  const v = arcv - (-0.1018 * width ** 3 + 0.7319 * width ** 2 - 6.3226 * width + 7.1651);
  return {elongation, arcv, v, width};
}

function odehZone(v) {
  return v >= 5.65 ? 'A' : v >= 2 ? 'B' : v >= -0.96 ? 'C' : 'D';
}

const hilalCriteria = {
  odeh: {name: 'Odeh', note: 'ใช้มุมที่จุดสังเกต (topocentric) ณ เวลาดวงอาทิตย์ตก + 4/9 ของช่วงเวลาจนถึงดวงจันทร์ตก', source: 'https://www.astronomycenter.net/pdf/2006_cri.pdf'},
  thai: {name: 'ไทย · สมาคมดาราศาสตร์ไทย (Yallop)', note: 'ใช้รหัส A–F แบบตารางสมาคมดาราศาสตร์ไทย ใช้มุมห่างจากศูนย์กลางโลก (geocentric) ในดัชนี Yallop ณ เวลาที่เหมาะสม และให้รหัส F เมื่อมุมห่างต่ำกว่า 7°', source: 'https://thaiastro.nectec.or.th/skyevnt/crescent/2026/pattani.html'},
  mabims: {name: 'MABIMS 2021', note: 'ณ เวลาดวงอาทิตย์ตก มุมเงยปรากฏของดวงจันทร์จากจุดสังเกต ≥ 3° และมุมห่างจากศูนย์กลางโลก ≥ 6.4°', source: 'https://muftiwp.gov.my/ms/artikel/bayan-al-falak/5359-bayan-al-falak-siri-ke-7-penerimaan-kriteria-baharu-mabims-dalam-penentuan-kalendar-hijri'}
};

function geocentricCrescentVectors(time) {
  return ['Sun', 'Moon'].map(body => astronomy.GeoVector(body, time, true));
}

function mabimsMetrics(observer, sunset) {
  const moon = astronomy.Equator('Moon', sunset, observer, true, true);
  const altitude = astronomy.Horizon(sunset, observer, moon.ra, moon.dec, 'normal').altitude;
  const elongation = astronomy.AngleBetween(...geocentricCrescentVectors(sunset));
  return {altitude, elongation};
}

function mabimsZone(altitude, elongation) {
  return altitude >= 3 && elongation >= 6.4 ? 'pass' : 'fail';
}

function yallopZone(q, elongation) {
  if (elongation < 7) return 'F';
  return q > 0.216 ? 'A' : q > -0.014 ? 'B' : q > -0.160 ? 'C' : q > -0.232 ? 'D' : q > -0.293 ? 'E' : 'F';
}

function yallopMetrics(observer, time) {
  const vectors = geocentricCrescentVectors(time);
  const rotation = astronomy.Rotation_EQJ_EQD(time);
  const [sun, moon] = vectors.map(vector => astronomy.EquatorFromVector(astronomy.RotateVector(rotation, vector)));
  const solarAltitude = astronomy.Horizon(time, observer, sun.ra, sun.dec).altitude;
  const lunarAltitude = astronomy.Horizon(time, observer, moon.ra, moon.dec).altitude;
  const elongation = astronomy.AngleBetween(...vectors);
  const rad = Math.PI / 180;
  const parallax = Math.asin(6378.137 / (moon.dist * 149597870.7));
  const semidiameter = 0.27245 * parallax / rad * 60;
  const width = semidiameter * (1 + Math.sin(lunarAltitude * rad) * Math.sin(parallax)) * (1 - Math.cos(elongation * rad));
  const q = (lunarAltitude - solarAltitude - (11.8371 - 6.3226 * width + 0.7319 * width ** 2 - 0.1018 * width ** 3)) / 10;
  return {q, elongation, width, arcv: lunarAltitude - solarAltitude};
}

function mapConjunctions(date) {
  const earliest = new Date(Date.parse(date + 'T00:00:00Z') - DAY);
  return [
    astronomy.SearchMoonPhase(0, earliest, -30),
    astronomy.SearchMoonPhase(0, earliest, 3)
  ];
}

function mapCrescentZone(date, lat, lon, conjunctions = mapConjunctions(date), criterion = 'odeh', evening) {
  // Longitude selects the evening on this date without imposing Thailand's time zone.
  const start = new Date(Date.parse(date + 'T00:00:00Z') - Math.round(lon / 15) * 3600000);
  const observer = new astronomy.Observer(lat, lon, 0);
  const sunset = evening ? evening.sunset : astronomy.SearchRiseSet('Sun', observer, -1, start, 1);
  if (!sunset) return 'unknown';
  const [before, nearby] = conjunctions;
  const conjunction = nearby && nearby.date <= sunset.date ? nearby : before;
  const age = conjunction ? (sunset.date - conjunction.date) / 3600000 : NaN;
  if (age >= 72 && age < 27 * 24) return 'outside';

  const setting = evening ? evening.setting : crescentMoonset(observer, sunset);
  if (!setting) return 'unknown';
  const lag = setting.date - sunset.date;
  if (lag <= 0) return 'impossible';

  const longitude = body => astronomy.Ecliptic(astronomy.Equator(body, sunset, observer, false, true).vec).elon;
  const phase = (longitude('Moon') - longitude('Sun') + 540) % 360 - 180;
  if (phase < 0) return 'impossible';

  if (criterion === 'mabims') {
    const {altitude, elongation} = mabimsMetrics(observer, sunset);
    return mabimsZone(altitude, elongation);
  }
  const best = new Date(+sunset.date + lag * 4 / 9);
  if (criterion === 'thai') {
    const {q, elongation} = yallopMetrics(observer, best);
    return yallopZone(q, elongation);
  }
  return odehZone(evening?.v ?? crescentOdehMetrics(observer, best).v);
}

const locationState = {province: 0, district: '', custom: null};

function districtRecords(provinceIndex) {
  const name = THAI_PROVINCES[provinceIndex]?.name.split(' (')[0];
  return THAI_DISTRICT_POINTS[name] || [];
}

function districtOptions(provinceIndex, selected) {
  return '<option value="">จุดอ้างอิงจังหวัด</option>' +
    districtRecords(provinceIndex).map(([code, name]) =>
      `<option value="${code}" ${code === selected ? 'selected' : ''}>${code.startsWith('TH10') ? 'เขต' : 'อำเภอ'}${name}</option>`
    ).join('');
}

function administrativeLocation(provinceIndex, districtCode) {
  const province = THAI_PROVINCES[provinceIndex];
  const entry = districtRecords(provinceIndex).find(([code]) => code === districtCode);
  if (!entry) return province;
  const [code, name, lat, lon] = entry;
  const prefix = code.startsWith('TH10') ? 'เขต' : 'อำเภอ';
  return {code, name: `${prefix}${name} · ${province.name.split(' (')[0]}`, lat, lon};
}

function changeSharedProvince(update) {
  const province = Number(document.getElementById('sharedProvince').value);
  document.getElementById('sharedDistrict').innerHTML = districtOptions(province);
  update();
}
function locationControl(update) {
  return `<fieldset class="location-box"><legend>ตำแหน่งคำนวณ · เวลาไทย UTC+7</legend>
    <label for="sharedProvince">จังหวัดและจุดอ้างอิง</label>
    <select id="sharedProvince" class="seaglass-select" onchange="changeSharedProvince(${update})">
      ${THAI_PROVINCES.map((p, i) => `<option value="${i}" ${i === locationState.province ? 'selected' : ''}>${p.name} · ${p.lat.toFixed(3)}, ${p.lon.toFixed(3)}</option>`).join('')}
    </select>
    <label for="sharedDistrict">อำเภอหรือเขต</label>
    <select id="sharedDistrict" class="seaglass-select" onchange="${update}()">
      ${districtOptions(locationState.province, locationState.district)}
    </select>
    <p class="reader-meta">ใช้จุดอ้างอิงของอำเภอหรือเขตจาก OCHA/HDX</p>
    <label class="location-check"><input id="customLocation" type="checkbox" ${locationState.custom ? 'checked' : ''} onchange="${update}()"> ใช้พิกัดที่กรอกเอง</label>
    <div class="location-inputs">
      <label>ละติจูด<input id="observerLat" type="number" min="-90" max="90" step="any" value="${locationState.custom?.lat ?? ''}" onchange="${update}()"></label>
      <label>ลองจิจูด<input id="observerLon" type="number" min="-180" max="180" step="any" value="${locationState.custom?.lon ?? ''}" onchange="${update}()"></label>
      <button class="action-btn" type="button" onclick="useCurrentPosition(${update})">ใช้ตำแหน่งปัจจุบัน</button>
    </div><p id="locationStatus" role="status"></p></fieldset>`;
}

function selectedLocation() {
  const province = document.getElementById('sharedProvince');
  locationState.province = Number(province.value);
  locationState.district = document.getElementById('sharedDistrict').value;
  const status = document.getElementById('locationStatus');
  status.textContent = '';
  if (!document.getElementById('customLocation').checked) {
    locationState.custom = null;
    return administrativeLocation(locationState.province, locationState.district);
  }
  const lat = document.getElementById('observerLat').valueAsNumber;
  const lon = document.getElementById('observerLon').valueAsNumber;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    status.textContent = 'กรุณากรอกละติจูด −90 ถึง 90 และลองจิจูด −180 ถึง 180';
    return null;
  }
  locationState.custom = { lat, lon, name: 'พิกัดของคุณ' };
  return locationState.custom;
}

function useCurrentPosition(update) {
  const status = document.getElementById('locationStatus');
  if (!navigator.geolocation) {
    status.textContent = 'เบราว์เซอร์นี้ไม่รองรับตำแหน่งปัจจุบัน';
    return;
  }
  status.textContent = 'กำลังอ่านตำแหน่ง…';
  navigator.geolocation.getCurrentPosition(({coords}) => {
    if (!status.isConnected) return;
    document.getElementById('customLocation').checked = true;
    document.getElementById('observerLat').value = coords.latitude.toFixed(6);
    document.getElementById('observerLon').value = coords.longitude.toFixed(6);
    update();
  }, () => {
    status.textContent = 'อ่านตำแหน่งไม่ได้ กรุณาเลือกจังหวัดหรือกรอกพิกัด';
  }, {timeout: 8000});
}

let hilalCalendarLink;

function renderHilalModal(container) {
  const request = hilalCalendarLink;
  hilalCalendarLink = null;
  container.innerHTML = `<section class="glass-panel"><p>ผลคาดการณ์ใช้วางแผนสังเกต วันเริ่มเดือนจริงในไทยขึ้นกับการเห็นจันทร์เสี้ยวและประกาศของสำนักจุฬาราชมนตรี</p>
    ${locationControl('calculateHilalByDate')}
    <div class="form-group">
      <label for="hilalCriterion">เกณฑ์คาดการณ์</label>
      <select id="hilalCriterion" class="seaglass-select" onchange="calculateHilalByDate()">
        <option value="odeh" selected>Odeh (ค่าเริ่มต้น)</option>
        <option value="thai">ไทย · สมาคมดาราศาสตร์ไทย (Yallop)</option>
        <option value="mabims">MABIMS 2021</option>
      </select>
    </div>
    <label for="hilalDate">วันที่สังเกต (ค.ศ.)</label>
    <input id="hilalDate" type="date" min="1900-01-01" max="2100-12-31" value="${thaiDate()}" onchange="calculateHilalByDate()">
    <button class="action-btn" type="button" onclick="showNextCrescentEvening()">ดูเย็นหลังจันทร์ดับครั้งถัดไป</button>
    <div id="hilalResult" aria-live="polite"></div>
    ${hilalMapMarkup()}
    <p id="hilalCriterionNote" aria-live="polite"></p>
    <p>การเห็นจริงขึ้นกับสภาพฟ้า ขอบฟ้า และอุปกรณ์ ผลคำนวณใช้ประกอบการสังเกต</p>
    <p>${observingSource} · <a href="https://ssd.jpl.nasa.gov/horizons/manual.html" target="_blank" rel="noopener">JPL Horizons</a></p>
  </section>`;
  if (request) {
    document.getElementById('hilalDate').value = request.date;
    document.getElementById('hilalCriterion').value = request.criterion;
  }
  calculateHilalByDate();
}

function showNextCrescentEvening() {
  const input = document.getElementById('hilalDate');
  const date = input.value && input.validity.valid ? input.value : thaiDate();
  const event = astronomy.SearchMoonPhase(0, thaiMidnight(date), 31);
  if (event) {
    const evening = thaiDate(+event.date + DAY);
    if (evening <= input.max) {
      input.value = evening;
      calculateHilalByDate();
      return;
    }
  }
  document.getElementById('hilal-map-point').textContent = 'ไม่พบวันถัดไปในช่วงปีที่รองรับ';
}

function crescentHorizonChart({azimuth, altitude}) {
  // West-facing azimuth increases to the right. Use the same scale on both axes.
  const visible = azimuth >= 180 && azimuth <= 360 && altitude >= -20;
  const x = 20 + 2 * (azimuth - 180);
  const y = 190 - 2 * altitude;
  const label = `ดวงจันทร์ ณ อาทิตย์ตก มุมทิศ ${azimuth.toFixed(1)}° จากเหนือจริง มุมเงยเชิงเรขาคณิต ${altitude.toFixed(1)}°`;
  return `<figure><svg viewBox="0 0 400 248" width="100%" role="img" aria-label="${label}">
    <rect x="20" y="10" width="360" height="180" fill="#183547"/>
    <rect x="20" y="190" width="360" height="40" fill="#37493f"/>
    <path d="M20 190 H380" stroke="white"/>
    ${visible ? `<circle cx="${x}" cy="${y}" r="4" fill="#ffdb85"/>` : ''}
    <g font-size="12" fill="currentColor"><text x="20" y="246">ใต้ 180°</text><text x="200" y="246" text-anchor="middle">ตะวันตก 270°</text><text x="380" y="246" text-anchor="end">เหนือ 360°</text></g>
    </svg><figcaption>${label} · ${visible ? 'จุดสีทองแสดงตำแหน่ง เส้นขาวคือขอบฟ้า' : 'ดวงจันทร์อยู่นอกขอบเขตภาพ'}</figcaption></figure>`;
}

function calculateHilalByDate() {
  const place = selectedLocation();
  const input = document.getElementById('hilalDate');
  const output = document.getElementById('hilalResult');
  const selected = document.getElementById('hilalCriterion').value;
  const criterion = Object.hasOwn(hilalCriteria, selected) ? selected : 'odeh';
  const method = hilalCriteria[criterion];
  document.getElementById('hilalCriterionNote').innerHTML =
    `${method.note} · <a href="${method.source}" target="_blank" rel="noopener">ที่มาของเกณฑ์ ${method.name}</a>`;
  const date = input.value && input.validity.valid ? input.value : null;
  const result = date && place ? crescentEvening(date, place.lat, place.lon) : null;
  const zone = result ? mapCrescentZone(date, place.lat, place.lon, undefined, criterion, result) : 'unknown';
  updateHilalMap(date, place, criterion, zone);
  if (!place || !input.value || !input.validity.valid) {
    output.textContent = 'กรุณาระบุพิกัดและวันที่ในช่วง ค.ศ. 1900–2100';
    return;
  }
  if (!result) {
    output.textContent = 'ไม่พบเวลาดวงอาทิตย์ตกสำหรับพิกัดและวันที่นี้';
    return;
  }
  const start = thaiMidnight(input.value);
  const observer = new astronomy.Observer(place.lat, place.lon, 0);
  const observations = criterion === 'mabims' ? mabimsMetrics(observer, result.sunset) :
    criterion === 'thai' ? yallopMetrics(observer, result.best) : result;
  const q = criterion === 'thai' && /^[A-F]$/.test(zone) ? observations.q : null;
  output.innerHTML = `<div class="quran-box result-box">
    <h3>${method.name}</h3>
    <p>${hilalMapLegend(criterion)[zone].text}</p>
    <p>${place.name} · ${place.lat.toFixed(4)}°, ${place.lon.toFixed(4)}°</p>
    ${crescentHorizonChart(result.sunsetHorizon)}
    <dl class="reading-grid">
      <div><dt>ดวงอาทิตย์ตก</dt><dd>${formatTimeHM(localHours(result.sunset, start))}</dd></div>
      <div><dt>ดวงจันทร์ตก</dt><dd>${formatTimeHM(localHours(result.setting, start))}${result.setting?.date >= result.midnightEnd ? ' (วันถัดไป)' : ''}</dd></div>
      <div><dt>มุมเงยดวงจันทร์เมื่ออาทิตย์ตก</dt><dd>${(observations.altitude ?? result.sunsetHorizon.altitude).toFixed(2)}°</dd></div>
      <div><dt>${criterion === 'mabims' ? 'มุมห่างจากศูนย์กลางโลก ณ อาทิตย์ตก' : 'มุมห่าง ณ เวลาประเมิน'}</dt><dd>${observations.elongation.toFixed(2)}°</dd></div>
      ${criterion !== 'mabims' && /^[A-F]$/.test(zone) ? `<div><dt>เวลาประเมิน</dt><dd>${formatTimeHM((result.best - start) / 3600000)}</dd></div>` : ''}
      ${criterion === 'odeh' && /^[A-D]$/.test(zone) ? `<div><dt>ดัชนี Odeh</dt><dd>${result.v.toFixed(2)}</dd></div>` : ''}
      ${q !== null ? `<div><dt>ดัชนี Yallop</dt><dd>${q.toFixed(3)}</dd></div>` : ''}
    </dl>${hilalWorking(date, place, criterion, result, observations, zone, start)}</div>`;
}

function skyExplorer() {
  return `<section class="glass-panel">
    <h3>ท้องฟ้าตามวันและตำแหน่ง</h3>
    ${locationControl('updateSkyExplorer')}
    <div class="form-row">
      <label>วันที่ (ค.ศ.)<input id="skyDate" type="date" min="1900-01-01" max="2100-12-31" value="${thaiDate()}" onchange="updateSkyExplorer()"></label>
      <label>เวลาไทย<input id="skyTime" class="seaglass-input" type="time" value="19:00" onchange="updateSkyExplorer()"></label>
      <label>ระบบพิกัด<select id="skySystem" class="seaglass-select" onchange="updateSkyExplorer()">
        <option value="horizontal">พิกัดขอบฟ้า</option><option value="equatorial">พิกัดศูนย์สูตรฟ้า</option>
      </select></label>
    </div>
    <canvas id="skyPlot" width="340" height="340" role="img" aria-label="แผนภาพท้องฟ้า ดูค่าพิกัดในรายการด้านล่าง"></canvas>
    <div id="skyCoordinates" aria-live="polite"></div>
    <p>จุดกึ่งกลางคือจุดเหนือศีรษะ วงนอกคือขอบฟ้า · พื้นหลังแสดงดาวสว่างตามตำแหน่งโดยประมาณและระดับแสงสนธยา · <a href="https://github.com/cosinekitty/astronomy" target="_blank" rel="noopener">Astronomy Engine</a></p>
  </section>`;
}

function updateSkyExplorer() {
  const place = selectedLocation();
  const day = document.getElementById('skyDate');
  const time = document.getElementById('skyTime').value;
  const output = document.getElementById('skyCoordinates');
  const ctx = logicalCanvas(document.getElementById('skyPlot'), 340, 340);
  ctx.clearRect(0, 0, 340, 340);
  if (!place || !day.value || !day.validity.valid || !time) {
    output.textContent = 'กรุณาระบุพิกัด วันที่ และเวลา';
    return;
  }
  const instant = new Date(`${day.value}T${time}:00+07:00`);
  const observer = new astronomy.Observer(place.lat, place.lon, 0);
  const useEquator = document.getElementById('skySystem').value === 'equatorial';
  const bodies = [
    ['Sun', 'ดวงอาทิตย์', '#ffd36f'], ['Moon', 'ดวงจันทร์', '#e1e9fc'],
    ['Venus', 'ดาวศุกร์', '#8debeb'], ['Mars', 'ดาวอังคาร', '#ffad92'],
    ['Jupiter', 'ดาวพฤหัสบดี', '#cdb2ff'], ['Saturn', 'ดาวเสาร์', '#f1cfad']
  ];
  const center = 170;
  const radius = 134;
  const sun = astronomy.Equator('Sun', instant, observer, true, true);
  const solarAltitude = astronomy.Horizon(instant, observer, sun.ra, sun.dec).altitude;
  const sky = ctx.createRadialGradient(center, center, 10, center, center, radius * 1.3);
  sky.addColorStop(0, solarAltitude > 0 ? '#286392' : '#071326');
  sky.addColorStop(1, solarAltitude > -6 ? '#89574f' : '#182a45');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 340, 340);
  drawSkyBackground(ctx, instant, observer, center, radius, solarAltitude);
  ctx.strokeStyle = '#56677f';
  ctx.fillStyle = '#e9effc';
  ctx.font = '15px system-ui';
  ctx.textAlign = 'center';
  for (const fraction of [1, 2 / 3, 1 / 3]) {
    ctx.beginPath();
    ctx.arc(center, center, radius * fraction, 0, 2 * Math.PI);
    ctx.stroke();
  }
  for (const [label, x, y] of [['N', 170, 28], ['E', 321, 175], ['S', 170, 325], ['W', 19, 175]]) ctx.fillText(label, x, y);
  const readings = bodies.map(([body, label, color], index) => {
    const eq = astronomy.Equator(body, instant, observer, true, true);
    const horizon = astronomy.Horizon(instant, observer, eq.ra, eq.dec);
    if (horizon.altitude >= 0) {
      const r = radius * (90 - horizon.altitude) / 90;
      const angle = horizon.azimuth * Math.PI / 180;
      const x = center + r * Math.sin(angle);
      const y = center - r * Math.cos(angle);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillText(String(index + 1), x, y - 8);
    }
    const coordinates = useEquator ? `RA ${eq.ra.toFixed(2)} ชม. · Dec ${eq.dec.toFixed(2)}°` :
      `มุมทิศ ${horizon.azimuth.toFixed(2)}° · มุมเงย ${horizon.altitude.toFixed(2)}°`;
    return `<li><strong>${label}</strong> · ${coordinates}${horizon.altitude < 0 ? ' · ใต้ขอบฟ้า' : ''}</li>`;
  });
  output.innerHTML = `<ol class="sky-readings">${readings.join('')}</ol>`;
}

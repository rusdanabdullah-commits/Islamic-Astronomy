function ritualAngles(latitude, declination, asrFactor, fajrAngle, ishaAngle) {
  const rad = instrumentRadians;
  const phi = latitude * rad;
  const delta = declination * rad;
  const noonShadow = Math.tan(Math.abs(phi - delta));
  const asrAltitude = Math.atan(1 / (noonShadow + asrFactor)) / rad;
  const hourOffset = altitude => {
    const cosine = (Math.sin(altitude * rad) - Math.sin(phi) * Math.sin(delta)) /
      (Math.cos(phi) * Math.cos(delta));
    return Math.abs(cosine) <= 1 ? Math.acos(cosine) / rad / 15 : NaN;
  };
  return {
    noonShadow,
    asrAltitude,
    fajr: -hourOffset(-fajrAngle),
    asr: hourOffset(asrAltitude),
    maghrib: hourOffset(-0.833),
    isha: hourOffset(-ishaAngle)
  };
}

function instrumentPracticeMarkup() {
  return `<details class="ritual-practice" open>
    <summary>ฝึกหาเวลาละหมาดจากเครื่องมือ</summary>
    <p class="ritual-mode-note"></p>
    <ol>
      <li>หาเที่ยงสุริยคติ แล้วจัดแนวเครื่องมือให้ตรง อ่านมุมเงยดวงอาทิตย์ หรืออ่านอัตราส่วนเงาจากแท่งตั้งฉากเมื่อใช้นาฬิกาแดด</li>
      <li>จดเวลาไทยและค่าที่อ่านได้ ระบบคำนวณเดคลิเนชันจากละติจูดและมุมเที่ยง โดยใช้ว่าดวงอาทิตย์อยู่เหนือหรือใต้จุดเหนือศีรษะ</li>
      <li>เลือกเกณฑ์เงาอัศริและมุมสนธยา แล้วลองเลื่อนเวลาไปที่อัศริเพื่อเทียบเงาปัจจุบันกับค่าเป้าหมาย</li>
    </ol>
    <div class="instrument-adjust ritual-actions">
      <button type="button" class="reader-action" data-ritual="noon">ไปที่เที่ยงสุริยคติ</button>
      <button type="button" class="reader-action" data-ritual="record">บันทึกค่าที่อ่านจากเครื่องมือ</button>
      <button type="button" class="reader-action" data-ritual="asr" disabled>ไปที่เวลาอัศริที่คำนวณได้</button>
    </div>
    <div class="instrument-controls ritual-criteria">
      <label>เงาเพิ่มสำหรับอัศริ<select id="ritualAsr"><option value="1">1 เท่าของความสูงแท่ง</option><option value="2">2 เท่าของความสูงแท่ง</option></select></label>
      <label>ซุบฮิ · มุมใต้ขอบฟ้า <input id="ritualFajr" type="number" min="10" max="22" value="18" step="0.5"></label>
      <label>อิชาอ์ · มุมใต้ขอบฟ้า <input id="ritualIsha" type="number" min="10" max="22" value="18" step="0.5"></label>
    </div>
    <p class="ritual-status" role="status"></p>
    <div class="ritual-result"></div>
    <details class="ritual-formulas">
      <summary>วิธีคิดและสูตรทีละขั้น</summary>
      <ol>
        <li>ให้ φ คือพิกัดละติจูด และ h₀ คือมุมเงยที่อ่านเมื่อดวงอาทิตย์ผ่านเมริเดียน ระยะจากจุดเหนือศีรษะคือ z = 90° − h₀ ใช้ δ = φ + z ถ้าดวงอาทิตย์อยู่ทางเหนือ และ δ = φ − z ถ้าอยู่ทางใต้</li>
        <li>ให้ L เป็นเงาของแท่งตั้งฉากและ g เป็นความสูงแท่ง ที่เที่ยงได้ L₀/g = tan z เป้าหมายอัศริคือ L/g = L₀/g + n เมื่อ n เท่ากับ 1 หรือ 2 ดังนั้นมุมเงยเป้าหมายคือ h = arctan(1/(L₀/g + n)) เงานี้อ่านจากแท่งตั้งฉากเสริม ไม่ใช่ความยาวเงาของเข็มเอียงบนหน้าปัดนาฬิกาแดด</li>
        <li>หามุมชั่วโมง H จาก cos H = (sin h − sin φ sin δ)/(cos φ cos δ) แล้วแปลงด้วย 15° ต่อชั่วโมง ช่วงเย็นบวกจากเวลาเที่ยง ช่วงเช้าลบออก</li>
        <li>ซุฮ์ริเริ่มหลังเที่ยงสุริยคติ มัฆริบใช้มุม −0.833° เพื่อประมาณดวงอาทิตย์ตก ซุบฮิและอิชาอ์ใช้มุมสนธยาที่เลือก จึงเป็นค่าคำนวณจากข้อมูลที่วัดและเกณฑ์ ไม่สามารถอ่านจากเงากลางคืนได้โดยตรง</li>
      </ol>
      <p>แบบฝึกใช้เดคลิเนชันคงที่ตลอดวันและแสดงถึงนาที จึงเป็นค่าประมาณก่อนเผื่อเวลาหรือปรับตามเกณฑ์ท้องถิ่น</p>
      <p><a href="#prayer">เปิดเครื่องคำนวณเวลาละหมาด</a> · <a href="https://www.hsm.ox.ac.uk/prayer" target="_blank" rel="noopener">History of Science Museum · เครื่องมือกับเวลาละหมาด</a></p>
    </details>
  </details>`;
}

function attachInstrumentPractice(lab, context) {
  const practice = lab.querySelector('.ritual-practice');
  const status = practice.querySelector('.ritual-status');
  const result = practice.querySelector('.ritual-result');
  const asrButton = practice.querySelector('[data-ritual=asr]');
  let observation;
  let asrMinute;

  const notices = {
    quadrant: 'รูบูอฺ: ใช้มุมที่สายดิ่งตัดสเกลเป็นค่ามุมเงยเที่ยง',
    astrolabe: 'แอสโทรแลบ: ใช้มุมแขนเล็งด้านหลัง และจัดแผ่นดาวด้านหน้าไว้ที่แนวเที่ยงก่อนบันทึก',
    sundial: 'นาฬิกาแดด: ตั้งทิศเหนือจริง แล้วใช้เวลาจากเงาบนหน้าปัดหาเที่ยง ใช้แท่งตั้งฉากจำลองวัดเงาสั้นสุดควบคู่กัน'
  };

  function update() {
    const data = context.read();
    practice.querySelector('.ritual-mode-note').textContent = notices[data.mode];
    if (observation && observation.key !== data.key) {
      observation = null;
      status.textContent = 'เปลี่ยนเครื่องมือ พิกัด หรือวันที่แล้ว กรุณาบันทึกค่าใหม่';
    }
    asrButton.disabled = true;
    if (!observation) {
      result.replaceChildren();
      return;
    }
    const fajr = practice.querySelector('#ritualFajr');
    const isha = practice.querySelector('#ritualIsha');
    if (!fajr.value || !isha.value || !fajr.validity.valid || !isha.validity.valid) {
      result.replaceChildren();
      return;
    }
    const n = Number(practice.querySelector('#ritualAsr').value);
    const {latitude, altitude, north, minute} = observation;
    const declination = latitude + (north ? 1 : -1) * (90 - altitude);
    const values = ritualAngles(latitude, declination, n, Number(fajr.value), Number(isha.value));
    const at = offset => Number.isFinite(offset) ? formatTimeHM(minute / 60 + offset) : '—';
    asrMinute = Math.round(minute + 60 * values.asr);
    asrButton.disabled = !(asrMinute >= 0 && asrMinute <= 1439);
    const current = data.sun?.alt > 0 ? 1 / Math.tan(data.sun.alt * instrumentRadians) : null;
    const events = [['ซุบฮิ', values.fajr], ['ซุฮ์ริ · หลังเที่ยง', 0], ['อัศริ', values.asr], ['มัฆริบ', values.maghrib], ['อิชาอ์', values.isha]];
    result.innerHTML = `<p>ค่าที่บันทึก: h₀ = ${altitude.toFixed(1)}° · ดวงอาทิตย์อยู่ทาง${north ? 'เหนือ' : 'ใต้'} · เที่ยง ${at(0)}</p>
      <p>δ ≈ ${declination.toFixed(2)}° · เงาเที่ยง ${values.noonShadow.toFixed(3)} เท่า · เงาเป้าหมายอัศริ ${(values.noonShadow + n).toFixed(3)} เท่า · มุมเงยอัศริ ${values.asrAltitude.toFixed(2)}°</p>
      <p>เงาแท่งตั้งฉากขณะนี้: ${current === null ? '— ดวงอาทิตย์อยู่ใต้ขอบฟ้า' : current.toFixed(3) + ' เท่าของความสูงแท่ง'}</p>
      <dl class="instrument-readings">${events.map(([title, offset]) => `<div><dt>${title}</dt><dd>${at(offset)}</dd></div>`).join('')}</dl>
      ${calculationSteps('instrumentWorking', [
        ['อ่านเที่ยงสุริยคติ', workingLines(
          `φ = ${calculationNumber(latitude)}°, h₀ = ${calculationNumber(altitude, 3)}°`,
          `z = 90° − ${calculationNumber(altitude, 3)}° ≈ ${calculationNumber(90 - altitude, 3)}°`,
          `δ = φ ${north ? '+' : '−'} z = ${calculationNumber(latitude)}° ${north ? '+' : '−'} ${calculationNumber(90 - altitude, 3)}° ≈ ${calculationNumber(declination, 3)}°`,
          `T₀ = ${minute}/60 ≈ ${calculationNumber(minute / 60, 6)} h → ${at(0)}`,
        ) + `<p>ดวงอาทิตย์อยู่ทาง${north ? 'เหนือ' : 'ใต้'}ของจุดเหนือศีรษะขณะผ่านเมริเดียน</p>`],
        ['คำนวณเงาและอัศริ', workingLines(
          `เงาเที่ยง / ความสูง = tan(${calculationNumber(90 - altitude, 3)}°) ≈ ${calculationNumber(values.noonShadow, 6)}`,
          `เงาเป้าหมาย / ความสูง ≈ ${calculationNumber(values.noonShadow, 6)} + ${n} ≈ ${calculationNumber(values.noonShadow + n, 6)}`,
          `h อัศริ = arctan[1 / ${calculationNumber(values.noonShadow + n, 6)}] ≈ ${calculationNumber(values.asrAltitude, 3)}°`,
        )],
        ...events.map(([title, offset], i) => {
          if (i === 1) return [title, workingLines(`H = 0° → T = T₀ = ${at(0)}`) + '<p>แบบฝึกใช้เที่ยงจริงเป็นจุดอ้างอิงก่อนเผื่อเวลาซุฮ์ริ</p>'];
          const h = [-Number(fajr.value), altitude, values.asrAltitude, -.833, -Number(isha.value)][i];
          const rad = instrumentRadians;
          const cosH = (Math.sin(h * rad) - Math.sin(latitude * rad) * Math.sin(declination * rad)) / (Math.cos(latitude * rad) * Math.cos(declination * rad));
          return [title, workingLines(
            'cos H = (sin h − sin φ × sin δ) / (cos φ × cos δ)',
            `cos H = [sin(${calculationNumber(h, 3)}°) − sin(${calculationNumber(latitude)}°) × sin(${calculationNumber(declination, 3)}°)] / [cos(${calculationNumber(latitude)}°) × cos(${calculationNumber(declination, 3)}°)] ≈ ${calculationNumber(cosH, 8)}`,
            `H = ${i === 0 ? '−' : ''}arccos(${calculationNumber(cosH, 8)}) ≈ ${calculationNumber(offset * 15, 4)}°`,
            `T = T₀ + H/15 ≈ ${calculationNumber(minute / 60, 6)} + (${calculationNumber(offset * 15, 4)})/15 h → <strong>${at(offset)}</strong>`,
          )];
        }),
      ], 'แบบฝึกใช้ค่ามุมที่บันทึกและถือเดคลิเนชันคงที่ ดูสูตรมุมชั่วโมงตามเอกสารดาราศาสตร์อิสลามของ ผศ.ดร.นารีมัส เจะและ หน้า 12–17')}`;
  }

  practice.querySelector('[data-ritual=noon]').addEventListener('click', () => {
    const data = context.read();
    if (!data.date) {
      status.textContent = 'กรุณาเลือกวันที่ให้ถูกต้อง';
      return;
    }
    const start = thaiMidnight(data.date);
    const observer = new astronomy.Observer(data.place.lat, data.place.lon, 0);
    const transit = astronomy.SearchHourAngle('Sun', observer, 0, start);
    status.textContent = 'ปรับเป็นเที่ยงสุริยคติแล้ว ลองจัดแนวเครื่องมือและบันทึก';
    context.setTime(Math.round((transit.time.date - start) / 60000), true);
  });
  practice.querySelector('[data-ritual=record]').addEventListener('click', () => {
    const data = context.read();
    if (!data.sun || data.manual || Math.abs(data.sun.hourAngle) > 1 || data.sun.alt <= 0) {
      status.textContent = 'บันทึกในโหมดตามวันและเวลา เมื่อดวงอาทิตย์อยู่ที่เที่ยงสุริยคติ';
      return;
    }
    const aligned = data.mode === 'sundial' ? Math.abs(data.angle) <= .5 :
      Math.abs(data.angle - data.sun.alt) <= 1 && (data.mode !== 'astrolabe' || Math.abs(data.rete) <= 2);
    if (!aligned) {
      status.textContent = 'จัดแนวเครื่องมือให้ตรงกับคำแนะนำก่อนบันทึก';
      return;
    }
    const altitude = data.mode === 'sundial' ? Math.atan2(1, 1 / Math.tan(data.sun.alt * instrumentRadians)) / instrumentRadians : data.angle;
    observation = {key: data.key, latitude: data.place.lat, altitude, north: data.sun.dec >= data.place.lat, minute: data.minute};
    status.textContent = 'บันทึกค่าจากเครื่องมือแล้ว';
    update();
  });
  asrButton.addEventListener('click', () => context.setTime(asrMinute));
  practice.querySelector('.ritual-criteria').addEventListener('input', update);
  return update;
}

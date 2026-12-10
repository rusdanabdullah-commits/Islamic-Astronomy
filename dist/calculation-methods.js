function calculationSteps(id, steps, note = '') {
  const wasOpen = document.getElementById(id)?.open;
  return `<details id="${id}" class="calculation-working reader-disclosure"${wasOpen ? ' open' : ''}>
    <summary><strong>แสดงวิธีคำนวณจากผลนี้</strong></summary>
    <ol>${steps.map(([name, detail]) => `<li><strong>${name}</strong><p>${detail}</p></li>`).join('')}</ol>
    ${note ? `<p class="calculation-note">${note}</p>` : ''}
  </details>`;
}

function calculationNumber(value, digits = 4) {
  return Number.isFinite(value) ? value.toFixed(digits) : '—';
}

function qiblaWorking(place, result) {
  const n = calculationNumber;
  return calculationSteps('qiblaWorking', [
    ['กำหนดพิกัด', `φ = ${n(place.lat)}°, λ = ${n(place.lon)}° ส่วนกะอ์บะฮ์ φₘ = ${n(result.makkahLat, 8)}°, λₘ = ${n(result.makkahLon, 8)}° แทนมุมเป็นเรเดียนในฟังก์ชันตรีโกณมิติ`],
    ['หามุมที่ศูนย์กลางโลก', `b = 90° − φ = ${n(result.b)}° และ c = 90° − φₘ = ${n(result.c)}° ผลต่างลองจิจูด λ − λₘ = ${n(result.dLon)}° จาก cos a = cos b · cos c + sin b · sin c · cos(λ − λₘ) ได้ cos a = ${n(result.cosA_side, 8)} จึงได้ a = arccos(cos a) = ${n(result.a_deg)}°`],
    ['หาทิศจากเหนือจริง', `ให้ Δλ = λₘ − λ = ${n(-result.dLon)}° ใช้ y = sin Δλ = ${n(result.y, 8)} และ x = cos φ · tan φₘ − sin φ · cos Δλ = ${n(result.x, 8)} หา θ จาก atan2(y, x) แล้วปรับให้อยู่ในช่วง 0–360° ได้ <strong>${n(result.azimuth, 2)}°</strong> ตามเข็มนาฬิกา`],
    ['แปลงมุมเป็นระยะทาง', `s = 6,371.0088 × a × π / 180 = ${n(result.distKm, 2)} กม. ปัดเป็น <strong>${Math.round(result.distKm).toLocaleString()} กม.</strong>`],
  ], 'อ้างอิงตัวอย่าง การคำนวณหาทิศกิบลัต.xlsx และหนังสืออัลฟาลัก บทที่ 7 โปรแกรมใช้แบบจำลองวงกลมใหญ่บนทรงกลม');
}

function prayerWorking(place, date, result) {
  const n = calculationNumber;
  const time = formatTimeHM;
  const raw = h => `${n(h, 6)} ชั่วโมงจากเที่ยงคืน → <strong>${time(h)}</strong>`;
  const z = Math.abs(place.lat - result.decl);
  return calculationSteps('prayerWorking', [
    ['พิกัดและวัน', `${date} เวลาไทย UTC+7 ให้ φ = ${n(place.lat)}° และ λ = ${n(place.lon)}° โปรแกรมใช้ Astronomy Engine คำนวณตำแหน่งจากพิกัดผู้สังเกต ความสูง 0 เมตร ผลต่างจากเส้น 105°E คือ 4(105 − λ) = ${n(result.lonDiffMin, 2)} นาที และสมการเวลาเท่ากับ ${n(result.eqTimeMin, 2)} นาที`],
    ['ซุบฮิ (ฟัจญ์ร)', `ค้นหาช่วงเช้าที่ดวงอาทิตย์เคลื่อนขึ้นผ่าน h = −${result.fajrAngle}° ด้วย SearchAltitude ได้ ${raw(result.fajr)} อิมซากของเว็บลบอีก 10 นาที ได้ ${time(result.imsak)}`],
    ['ซุฮ์ริ (ซุฮร์)', `ค้นหาเวลาที่มุมชั่วโมงดวงอาทิตย์ H = 0° (ผ่านเมริเดียน) ได้ ${time(result.transit)} หรือ ${n(result.transit, 6)} ชั่วโมง บวก 2/60 ชั่วโมง ได้ ${raw(result.dhuhr)}`],
    ['อัศริ (อัศร์)', `δ ณ เที่ยงสุริยคติ = ${n(result.decl)}° ให้ z = |φ − δ| = ${n(z)}° เงาเที่ยงต่อความสูงแท่ง = tan z = ${n(z < 90 ? Math.tan(z * DEG) : NaN)} มุมเป้าหมาย h = arctan(1 / (${result.asrFactor} + tan z)) = ${n(result.asrAlt)}° ค้นหาหลังเที่ยงขณะมุมเงยลดลง ได้ ${raw(result.asr)}`],
    ['มัฆริบ', `SearchRiseSet หาดวงอาทิตย์ตก โดยพิจารณาขอบดวงอาทิตย์และการหักเหใกล้ขอบฟ้า ได้ ${time(result.sunset)} หรือ ${n(result.sunset, 6)} ชั่วโมง บวก 2/60 ชั่วโมง ได้ ${raw(result.maghrib)}`],
    ['อิชาอ์', result.ishaIntervalMin
      ? `บวก ${result.ishaIntervalMin}/60 ชั่วโมงจากเวลามัฆริบที่คำนวณไว้ (${n(result.maghrib, 6)} ชั่วโมง) ได้ ${raw(result.isha)}`
      : `ค้นหาช่วงเย็นที่ดวงอาทิตย์เคลื่อนลงผ่าน h = −${result.ishaAngle}° ด้วย SearchAltitude ได้ ${raw(result.isha)}`],
  ], 'สมการมุมเงยบนทรงกลมฟ้าคือ sin h = sin φ sin δ + cos φ cos δ cos H โปรแกรมค้นเวลาผ่านระดับจริงด้วยตำแหน่งที่เปลี่ยนตามเวลา จึงใช้ผลจากเครื่องคำนวณชุดเดียวกับตาราง ตัวเลขแสดงเป็นนาทีที่ปัดแล้ว อ้างอิงหนังสืออัลฟาลัก บทที่ 6 และไฟล์สมการเวลาและเดคลิเนชันสำหรับหลักการและตัวอย่าง');
}

function hijriWorking(date, place, values, selectedEvening) {
  const n = calculationNumber;
  const labels = ['thai', 'qatar'];
  const localEventTime = (time, offset) => Number.isFinite(time)
    ? new Date(time + offset * 3600000).toISOString().slice(0, 16).replace('T', ' ') : '—';
  const steps = [['วันที่ที่เลือก', `${date}${place ? ` · ละติจูด ${n(place.lat)}° ลองจิจูด ${n(place.lon)}°` : ''}`]];
  for (const source of labels) {
    const value = values[source];
    const location = source === 'thai' ? place : doha;
    const label = calendarSources[source];
    if (!value) {
      steps.push([label, 'ไม่มีข้อมูลเริ่มเดือนที่ให้ผลสำหรับวันที่และพิกัดนี้']);
      continue;
    }
    if (value.published) {
      const day = Number(date.slice(8));
      steps.push([label, `ใช้ตารางกาตาร์เดือน Dec 2026 วันเริ่ม Raj คือ 10 Dec สูตรเทียบในตารางคือ ${day < 10 ? `${day} + 20` : `${day} − 9`} = ${value.day} จึงได้ <strong>${formatHijriDay(value)}</strong>`]);
      continue;
    }
    const start = civilDate(value.time);
    let detail = '';
    if (value.method === 'announcement') {
      detail = `ใช้วันเริ่มเดือนตามประกาศ ${start}`;
    } else if (value.method === 'anchored') {
      const eveningDate = civilDate(value.evening);
      detail = `นับจากต้นเดือนก่อน ${civilDate(value.previous)} + 28 วัน ได้เย็นวันที่ 29 (${eveningDate}) ผล Odeh คือ ${value.zone} จึงบวก ${(value.time - value.evening) / DAY} วันจากวันเย็นนั้น ได้วันเริ่มเดือน ${start}`;
    } else {
      const eveningDate = civilDate(value.evening);
      const calc = value.tabular;
      detail = `หาจันทร์ดับจากมุมเฟส 0° ณ ${localEventTime(value.conjunction, location.offset)} ตามเวลาท้องถิ่น ตรวจเย็นตั้งแต่วันจันทร์ดับจนถึง 3 วันถัดไป เย็น ${eveningDate} ได้เขต ${value.zone} จึงใช้วันถัดไปเป็นต้นเดือน${value.minimumAdjusted ? ' และเลื่อนเพิ่มหนึ่งวันเพื่อกันเดือน 28 วัน' : ''} ได้แก่ ${start} ใช้วันจันทร์ดับ + 14 วัน (${value.tabularDate} UTC) ตั้งเลขวันจูเลียนแบบจำนวนเต็ม JD = ${calc.jd} กำหนด L₀ = JD − 1948440 + 10632 = ${calc.offset} รอบ 30 ปี n = ⌊(L₀ − 1)/10631⌋ = ${calc.n} จากนั้น L₁ = L₀ − 10631n + 354 = ${calc.cycleDay} ได้ j = ${calc.j} จากสูตรตารางและตัวนับ L₂ = ${calc.monthDayCounter} จึงได้เดือน ⌊24L₂/709⌋ = ${calc.hm} และปี 30n + j − 30 = ${calc.hy}`;
    }
    steps.push([label, `${detail} นับวัน = (${date} − ${start}) + 1 = ${value.day} จึงได้ <strong>${formatHijriDay(value)}</strong>`]);
  }
  steps.push(['อุมมุลกุรอ', `แปลงวันที่ด้วยปฏิทิน islamic-umalqura ที่เบราว์เซอร์รองรับ เวลา UTC ได้ <strong>${formatHijriDay(values.saudi)}</strong> ใช้ตารางของระบบเบราว์เซอร์`]);
  if (selectedEvening?.evening) {
    const {evening, zone} = selectedEvening;
    steps.push(['เกณฑ์ Odeh สำหรับเย็นที่เลือกในไทย',
      `ดวงอาทิตย์ตก ${localEventTime(+evening.sunset.date, 7)} และดวงจันทร์ตก ${localEventTime(+evening.setting?.date, 7)} ผลต่าง Lag = ${n(evening.lag, 2)} นาที เวลาประเมินเมื่อ Lag เป็นบวกคือเวลาตกของดวงอาทิตย์ + 4/9 × Lag = ${localEventTime(+evening.best, 7)} ใช้ ARCV = ${n(evening.arcv, 3)}° และความกว้างเสี้ยว W = ${n(evening.width, 3)} ลิปดา จาก V = ARCV − (−0.1018W³ + 0.7319W² − 6.3226W + 7.1651) ได้ V = ${n(evening.v, 3)} เขตของเย็นนี้คือ <strong>${zone}</strong> รวมกฎช่วงอายุจันทร์ใหม่และเงื่อนไขการตกด้วย`]);
  }
  return calculationSteps('hijriWorking', steps, 'ภายใต้กติกาของเว็บใช้โซน A (V ≥ 5.65) หรือ B (2 ≤ V < 5.65) เริ่มเดือนคาดการณ์ วันที่เริ่มเดือนตามประกาศและวันที่จากตารางเปรียบเทียบใช้แหล่งของแต่ละประเทศ ดูหลักการนับเดือนและตัวอย่างในหนังสืออัลฟาลัก บทที่ 9');
}

function hilalWorking(date, place, criterion, result, observations, zone, midnight) {
  const n = calculationNumber;
  const time = formatTimeHM;
  const eligible = criterion === 'mabims' ? ['pass', 'fail'].includes(zone) : /^[A-F]$/.test(zone);
  const steps = [
    ['พิกัดและเวลาตก', `${date} · φ = ${n(place.lat)}° และ λ = ${n(place.lon)}° ค้นเวลาตกของดวงอาทิตย์และจันทร์ด้วย SearchRiseSet ได้ ${time(localHours(result.sunset, midnight))} และ ${time(localHours(result.setting, midnight))} ตามลำดับ จันทร์ตกต่างจากอาทิตย์ตก ${n(result.lag, 2)} นาที อายุจันทร์ที่อาทิตย์ตก ${n(result.age, 2)} ชั่วโมง`],
  ];
  if (eligible && criterion === 'mabims') {
    steps.push(['เทียบเกณฑ์ MABIMS ณ เวลาดวงอาทิตย์ตก', `มุมเงยปรากฏจากจุดสังเกต ${n(observations.altitude, 2)}° เทียบกับ 3° และมุมห่างจากศูนย์กลางโลก ${n(observations.elongation, 2)}° เทียบกับ 6.4° ต้องผ่านทั้งสองข้อ`]);
  } else if (eligible) {
    steps.push(['หาเวลาประเมิน', `เวลาตกของดวงอาทิตย์ + (4/9 × ${n(result.lag, 2)}) นาที ได้ ${time((result.best - midnight) / 3600000)}`]);
    steps.push(criterion === 'odeh'
      ? ['ดัชนี Odeh', `ARCV = ${n(result.arcv, 3)}° และ W = ${n(result.width, 3)} ลิปดา ใช้ V = ARCV − (−0.1018W³ + 0.7319W² − 6.3226W + 7.1651) ได้ ${n(result.v, 3)} เปรียบเทียบเส้นแบ่ง 5.65, 2 และ −0.96`]
      : ['ดัชนี Yallop', `ARCV = ${n(observations.arcv, 3)}° และ W = ${n(observations.width, 3)} ลิปดา ใช้ q = [ARCV − (11.8371 − 6.3226W + 0.7319W² − 0.1018W³)] / 10 ได้ ${n(observations.q, 3)} เมื่อมุมห่างต่ำกว่า 7° เว็บให้เขต F`]);
  } else {
    steps.push(['ตรวจข้อจำกัดก่อนจัดเขต', 'ระบบตรวจช่วงอายุจันทร์ใหม่ การตกของดวงจันทร์ และความพร้อมของข้อมูลก่อนใช้เกณฑ์ที่เลือก']);
  }
  steps.push(['ผลตามเกณฑ์ที่เลือก', hilalMapLegend(criterion)[zone].text]);
  return calculationSteps('hilalWorking', steps);
}

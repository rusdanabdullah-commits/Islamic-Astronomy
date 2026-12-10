const worksheetTitles = {
  qiblaWorking: 'ทิศกิบลัต',
  prayerWorking: 'เวลาละหมาดทั้ง 5 เวลา',
  hijriWorking: 'ปฏิทินฮิจเราะห์',
  hilalWorking: 'การเห็นจันทร์เสี้ยว',
  instrumentWorking: 'หาเวลาละหมาดด้วยเครื่องมือ',
  instrumentScaleWorking: 'อ่านสเกลเครื่องมือ',
};

function workingLines(...lines) {
  return `<div class="worksheet-equations">${lines.map(line => `<div dir="ltr">${line}</div>`).join('')}</div>`;
}

function calculationSteps(id, steps, note = '') {
  return `<div id="${id}" class="calculation-working">
    <button type="button" class="action-btn" aria-haspopup="dialog" data-show-worksheet>แสดงวิธีทำ</button>
    <template>
      <ol class="worksheet-steps">${steps.map(([name, detail]) =>
        `<li><h3>${name}</h3><div class="worksheet-step">${detail}</div></li>`).join('')}</ol>
      ${note ? `<p class="worksheet-note">${note}</p>` : ''}
    </template>
  </div>`;
}

function showCalculationWorksheet(button) {
  const working = button.closest('.calculation-working');
  let sheet = document.getElementById('calculationWorksheet');
  if (!sheet) {
    sheet = document.createElement('dialog');
    sheet.id = 'calculationWorksheet';
    sheet.className = 'calculation-worksheet';
    sheet.setAttribute('aria-labelledby', 'calculationWorksheetTitle');
    sheet.innerHTML = `<header class="worksheet-header">
      <h2 id="calculationWorksheetTitle"></h2>
      <button type="button" class="reader-action worksheet-close" autofocus>กลับไปที่ผลคำนวณ</button>
    </header>
    <article class="worksheet-body" tabindex="0"></article>`;
    const close = sheet.querySelector('.worksheet-close');
    const body = sheet.querySelector('.worksheet-body');
    close.addEventListener('click', () => sheet.close());
    sheet.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const edge = event.shiftKey ? close : body;
      if (document.activeElement !== edge) return;
      event.preventDefault();
      (event.shiftKey ? body : close).focus();
    });
    document.body.append(sheet);
  }
  sheet.querySelector('h2').textContent = `วิธีทำ · ${worksheetTitles[working.id]}`;
  sheet.querySelector('.worksheet-body').replaceChildren(working.querySelector('template').content.cloneNode(true));
  sheet.showModal();
  sheet.scrollTop = 0;
}

document.addEventListener('click', event => {
  const button = event.target.closest('[data-show-worksheet]');
  if (button) showCalculationWorksheet(button);
});

function closeCalculationWorksheet() {
  document.querySelector('#calculationWorksheet[open]')?.close();
}

function calculationNumber(value, digits = 4) {
  return Number.isFinite(value) ? value.toFixed(digits) : '—';
}

function qiblaWorking(place, result) {
  const n = calculationNumber;
  const west = Math.atan2(-result.y, result.x) * RAD;
  return calculationSteps('qiblaWorking', [
    ['กำหนดให้', `<p>${place.name} · ใช้โหมดองศาบนเครื่องคิดเลข</p>` + workingLines(
      `φᴸ = ${n(place.lat, 6)}°, λᴸ = ${n(place.lon, 6)}°`,
      `φᴹ = ${n(result.makkahLat, 8)}°, λᴹ = ${n(result.makkahLon, 8)}°`,
    )],
    ['แทนค่าในสูตรทิศกิบลัต', workingLines(
      'A = λᴸ − λᴹ',
      `A = ${n(place.lon, 6)}° − (${n(result.makkahLon, 8)}°) ≈ ${n(result.dLon, 6)}°`,
      'X = cos φᴸ × tan φᴹ − sin φᴸ × cos A',
      `X = cos(${n(place.lat, 6)}°) × tan(${n(result.makkahLat, 8)}°) − sin(${n(place.lat, 6)}°) × cos(${n(result.dLon, 6)}°)`,
      `X ≈ ${n(result.x, 8)}, Y = sin A ≈ ${n(-result.y, 8)}`,
      'tan Q = Y / X',
      `Q = atan2(Y, X) = atan2(${n(-result.y, 8)}, ${n(result.x, 8)}) ≈ ${n(west, 6)}°`,
    ) + '<p>Q ในสมการของเอกสารมีค่าบวกไปทางตะวันตก ใช้ atan2 หรือพิจารณาเครื่องหมายของ X และ Y เพื่อเลือกควอดแรนต์ให้ถูกต้อง</p>'],
    ['ตอบเป็นมุมตามเข็มจากทิศเหนือจริง', workingLines(
      'Az = (360° − Q) mod 360°',
      `Az = (360° − (${n(west, 6)}°)) mod 360° ≈ <strong>${n(result.azimuth, 2)}°</strong>`,
    )],
    ['หาระยะทางวงกลมใหญ่', workingLines(
      `b = 90° − (${n(place.lat, 6)}°) ≈ ${n(result.b, 6)}°`,
      `c = 90° − (${n(result.makkahLat, 8)}°) ≈ ${n(result.c, 6)}°`,
      'cos a = cos b × cos c + sin b × sin c × cos A',
      `cos a = cos(${n(result.b, 6)}°) × cos(${n(result.c, 6)}°) + sin(${n(result.b, 6)}°) × sin(${n(result.c, 6)}°) × cos(${n(result.dLon, 6)}°) ≈ ${n(result.cosA_side, 8)}`,
      `a = arccos(${n(result.cosA_side, 8)}) ≈ ${n(result.a_deg, 6)}°`,
      `s = 6,371.0088 × ${n(result.a_deg, 6)} × π / 180 ≈ ${n(result.distKm, 2)} km → <strong>${Math.round(result.distKm).toLocaleString()} km</strong>`,
    )],
  ], 'อ้างอิง ดาราศาสตร์อิสลาม ผศ.ดร.นารีมัส เจะและ หัวข้อ 4 หน้า 19–20 และไฟล์ การคำนวณหาทิศกิบลัต.xlsx ตัวเลขที่แสดงระหว่างทางปัดเพื่อให้อ่านง่าย');
}

function prayerWorking(place, date, result) {
  const n = calculationNumber;
  const time = formatTimeHM;
  const phi = place.lat;
  const declination = result.decl;
  const correction = -result.eqTimeMin;
  const noon = 12 + correction / 60 + (105 - place.lon) / 15;
  const solarZenith = Math.abs(phi - declination);
  const sineProduct = Math.sin(phi * DEG) * Math.sin(declination * DEG);
  const cosineProduct = Math.cos(phi * DEG) * Math.cos(declination * DEG);
  const sheetResult = (hand, precise) =>
    (Number.isFinite(hand) ? workingLines(`ปัดเป็นนาที = round(${n(hand, 6)} × 60) = ${Math.round(hand * 60)} min จากเที่ยงคืน`) : '') +
    `<p class="worksheet-result">คำนวณมือได้ประมาณ <strong>${time(hand)}</strong> · ผลคำนวณของเว็บ <strong>${time(precise)}</strong></p>`;
  function altitudeExample(alt, direction, precise, addition = 0) {
    const ratio = (Math.sin(alt * DEG) - sineProduct) / cosineProduct;
    const hourAngle = Math.abs(cosineProduct) > 1e-12 && Math.abs(ratio) <= 1 ? Math.acos(ratio) * RAD : NaN;
    const sign = direction === -1 ? '−' : '+';
    const answer = noon + direction * hourAngle / 15 + addition / 60;
    return workingLines(
      `h = ${n(alt, 6)}°`,
      'cos H = (sin h − sin φ × sin δ) / (cos φ × cos δ)',
      `cos H = (sin(${n(alt, 6)}°) − sin(${n(phi, 6)}°) × sin(${n(declination, 6)}°)) / (cos(${n(phi, 6)}°) × cos(${n(declination, 6)}°)) ≈ ${n(ratio, 8)}`,
      `H = arccos(${n(ratio, 8)}) ≈ ${n(hourAngle, 6)}°`,
      `T = z ${sign} H/15${addition ? ` + ${addition}/60` : ''}`,
      `T ≈ ${n(noon, 6)} ${sign} ${n(hourAngle, 6)}/15${addition ? ` + ${addition}/60` : ''} ≈ ${n(answer, 6)} h`,
    ) + sheetResult(answer, precise);
  }

  return calculationSteps('prayerWorking', [
    ['กำหนดให้และหาเที่ยงจริง', `<p>${date} · ${place.name} · เวลาไทย UTC+7 ใช้โหมดองศา ชั่วโมงทศนิยมคิดจากเที่ยงคืน</p>` + workingLines(
      `φ = ${n(phi, 6)}°, λ = ${n(place.lon, 6)}°, δ = ${n(declination, 6)}°`,
      `E = ${n(correction, 6)} min`,
      'z = 12 + E/60 + (105° − λ)/15',
      `z = 12 + (${n(correction, 6)})/60 + (105 − (${n(place.lon, 6)}))/15 ≈ ${n(noon, 6)} h`,
    ) + `<p>เที่ยงจริง ${time(noon)} ค่า E เป็นนาทีแก้เวลาเที่ยง จึงใช้เครื่องหมายกลับจากค่า EoT ที่หน้าเว็บแสดง และใช้ δ ณ เที่ยงเป็นค่าประมาณของทั้งวัน</p>`],
    ['ซุบฮิ', altitudeExample(-result.fajrAngle, -1, result.fajr)],
    ['ซุฮ์ริ', workingLines(
      'T = z + เวลาเผื่อหลังเที่ยง',
      `ตามเอกสาร: T = ${n(noon, 6)} + 64/3600 ≈ ${n(noon + 64 / 3600, 6)} h → ${time(noon + 64 / 3600)}`,
      `ตามเกณฑ์เว็บ: T = ${n(noon, 6)} + 2/60 ≈ ${n(noon + 2 / 60, 6)} h`,
    ) + sheetResult(noon + 2 / 60, result.dhuhr)],
    ['อัศริ', workingLines(
      `|φ − δ| = |${n(phi, 6)} − (${n(declination, 6)})| ≈ ${n(solarZenith, 6)}°`,
      `tan |φ − δ| ≈ ${n(solarZenith < 90 ? Math.tan(solarZenith * DEG) : NaN, 8)}`,
      `h = arctan[1 / (n + tan |φ − δ|)], n = ${result.asrFactor}`,
      `h ≈ arctan[1 / (${result.asrFactor} + ${n(solarZenith < 90 ? Math.tan(solarZenith * DEG) : NaN, 8)})] ≈ ${n(result.asrAlt, 6)}°`,
    ) + altitudeExample(result.asrAlt, 1, result.asr)],
    ['มัฆริบ', '<p>เอกสารใช้ h = −0.833° เพื่อประมาณเวลาตก ส่วนตัวอย่างด้านล่างบวกเวลาเผื่อ 2 นาทีตามเกณฑ์เว็บ</p>' + altitudeExample(-.833, 1, result.maghrib, 2)],
    ['อิชาอ์', result.ishaIntervalMin
      ? workingLines(
        `T = T มัฆริบ + ${result.ishaIntervalMin}/60`,
        `T = ${n(result.maghrib, 6)} + ${result.ishaIntervalMin}/60 ≈ ${n(result.isha, 6)} h → <strong>${time(result.isha)}</strong>`,
      ) + '<p>เกณฑ์ที่เลือกเป็นช่วงคงที่ จึงใช้ผลมัฆริบจากตารางเดียวกัน</p>'
      : altitudeExample(-result.ishaAngle, 1, result.isha)],
  ], 'อ้างอิง ดาราศาสตร์อิสลาม ผศ.ดร.นารีมัส เจะและ หัวข้อ 3 หน้า 12–17 และไฟล์สมการเวลาและเดคลิเนชัน ค่าคำนวณมือใช้เดคลิเนชันคงที่ จึงอาจต่างจากตารางที่ติดตามตำแหน่งดวงอาทิตย์ตามเวลาและใช้แบบจำลองการตก');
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
      steps.push([label, '<p>ใช้ตารางกาตาร์เดือน Dec 2026 วันเริ่ม Raj คือ 10 Dec</p>' + workingLines(
        `วันฮิจเราะห์ = ${day < 10 ? `${day} + 20` : `${day} − 9`} = ${value.day}`,
      ) + `<p class="worksheet-result">ตอบ <strong>${formatHijriDay(value)}</strong></p>`]);
      continue;
    }
    const start = civilDate(value.time);
    let detail;
    if (value.method === 'announcement') {
      detail = `<p>กำหนดให้ วันแรกตามประกาศคือ ${start}</p>`;
    } else if (value.method === 'anchored') {
      const eveningDate = civilDate(value.evening);
      detail = '<p>ตรวจเย็นวันที่ 29 ของเดือนก่อน แล้วเลือกว่าจะต่อให้ครบ 30 วันหรือขึ้นเดือนใหม่</p>' + workingLines(
        `เย็นวันที่ 29 = ${civilDate(value.previous)} + 28 วัน = ${eveningDate}`,
        `โซน Odeh = ${value.zone}`,
        `วันเริ่มเดือน = ${eveningDate} + ${(value.time - value.evening) / DAY} วัน = ${start}`,
      );
    } else {
      const calc = value.tabular;
      detail = `<p>หาจันทร์ดับจากมุมเฟส 0° ณ ${localEventTime(value.conjunction, location.offset)} ตามเวลาท้องถิ่น ผลโซนเย็น ${civilDate(value.evening)} คือ ${value.zone} จึงนับวันถัดเป็นต้นเดือน${value.minimumAdjusted ? ' และเลื่อนอีกวันเพื่อให้เดือนก่อนยาวอย่างน้อย 29 วัน' : ''} ได้ ${start}</p>
        <p>เทียบเลขเดือนและปีด้วยปฏิทินเชิงตาราง ณ วันจันทร์ดับบวก 14 วัน (${value.tabularDate} UTC)</p>` + workingLines(
        `JD = Unix ms / 86,400,000 + 2440588 = ${calc.jd}`,
        `L₀ = ${calc.jd} − 1948440 + 10632 = ${calc.offset}`,
        `n = ⌊(${calc.offset} − 1)/10631⌋ = ${calc.n}`,
        `L₁ = ${calc.offset} − 10631 × ${calc.n} + 354 = ${calc.cycleDay}`,
        `j = ⌊(10985 − L₁)/5316⌋ × ⌊50L₁/17719⌋ + ⌊L₁/5670⌋ × ⌊43L₁/15238⌋`,
        `j = ⌊(10985 − ${calc.cycleDay})/5316⌋ × ⌊50 × ${calc.cycleDay}/17719⌋ + ⌊${calc.cycleDay}/5670⌋ × ⌊43 × ${calc.cycleDay}/15238⌋ = ${calc.j}`,
        `L₂ = ${calc.cycleDay} − ⌊(30 − ${calc.j})/15⌋ × ⌊17719 × ${calc.j}/50⌋ − ⌊${calc.j}/16⌋ × ⌊15238 × ${calc.j}/43⌋ + 29 = ${calc.monthDayCounter}`,
        `เดือน = ⌊24 × ${calc.monthDayCounter}/709⌋ = ${calc.hm}`,
        `ปี = 30 × ${calc.n} + ${calc.j} − 30 = ${calc.hy}`,
      );
    }
    steps.push([label, detail + workingLines(
      'วันฮิจเราะห์ = จำนวนวันจากวันเริ่มเดือน + 1',
      `วันฮิจเราะห์ = (${date} − ${start}) + 1 = ${value.day}`,
    ) + `<p class="worksheet-result">ตอบ <strong>${formatHijriDay(value)}</strong></p>`]);
  }
  steps.push(['อุมมุลกุรอ', `แปลงวันที่ด้วยปฏิทิน islamic-umalqura ที่เบราว์เซอร์รองรับ เวลา UTC ได้ <strong>${formatHijriDay(values.saudi)}</strong> ใช้ตารางของระบบเบราว์เซอร์`]);
  if (selectedEvening?.evening) {
    const {evening, zone} = selectedEvening;
    steps.push(['เกณฑ์ Odeh สำหรับเย็นที่เลือกในไทย', workingLines(
      `อาทิตย์ตก = ${localEventTime(+evening.sunset.date, 7)} · จันทร์ตก = ${localEventTime(+evening.setting?.date, 7)}`,
      `Lag = เวลาจันทร์ตก − เวลาอาทิตย์ตก = ${n(evening.lag, 4)} min`,
      evening.lag > 0 ? `เวลาเหมาะสม = อาทิตย์ตก + (4/9 × ${n(evening.lag, 4)}) min = ${localEventTime(+evening.best, 7)}` : 'เมื่อ Lag ไม่เป็นบวก ใช้เวลาตกของดวงอาทิตย์เป็นจุดอ้างอิง',
      `ARCV = ${n(evening.arcv, 5)}°, W = ${n(evening.width, 5)}′`,
      'V = ARCV − (−0.1018W³ + 0.7319W² − 6.3226W + 7.1651)',
      `V = ${n(evening.arcv, 5)} − [−0.1018(${n(evening.width, 5)})³ + 0.7319(${n(evening.width, 5)})² − 6.3226(${n(evening.width, 5)}) + 7.1651] ≈ ${n(evening.v, 4)}`,
    ) + `<p class="worksheet-result">ผลหลังตรวจอายุจันทร์และเงื่อนไขการตก <strong>${hilalMapLegend('odeh')[zone].text}</strong></p>`]);
  }
  return calculationSteps('hijriWorking', steps, 'ภายใต้กติกาของเว็บใช้โซน A (V ≥ 5.65) หรือ B (2 ≤ V < 5.65) เริ่มเดือนคาดการณ์ วันที่เริ่มเดือนตามประกาศและวันที่จากตารางเปรียบเทียบใช้แหล่งของแต่ละประเทศ อ้างอิง ดาราศาสตร์อิสลาม ผศ.ดร.นารีมัส เจะและ หัวข้อ 5 หน้า 21–22 และภาคผนวกการทำปฏิทิน สำหรับหลักการกับรูปแบบตารางสังเกตท้องฟ้า สูตรเชิงตารางและเกณฑ์ Odeh ใช้ตามระบบของเว็บ');
}

function hilalWorking(date, place, criterion, result, observations, zone, midnight) {
  const n = calculationNumber;
  const time = formatTimeHM;
  const eligible = criterion === 'mabims' ? ['pass', 'fail'].includes(zone) : /^[A-F]$/.test(zone);
  const steps = [
    ['พิกัดและเวลาตก', `${date} · φ = ${n(place.lat)}° และ λ = ${n(place.lon)}° ค้นเวลาตกของดวงอาทิตย์และจันทร์ด้วย SearchRiseSet ได้ ${time(localHours(result.sunset, midnight))} และ ${time(localHours(result.setting, midnight))} ตามลำดับ จันทร์ตกต่างจากอาทิตย์ตก ${n(result.lag, 2)} นาที อายุจันทร์ที่อาทิตย์ตก ${n(result.age, 2)} ชั่วโมง`],
  ];
  if (eligible && criterion === 'mabims') {
    steps.push(['เทียบเกณฑ์ MABIMS ณ เวลาดวงอาทิตย์ตก', workingLines(
      `มุมเงย ${n(observations.altitude, 4)}° ${observations.altitude >= 3 ? '≥' : '<'} 3°`,
      `มุมห่าง ${n(observations.elongation, 4)}° ${observations.elongation >= 6.4 ? '≥' : '<'} 6.4°`,
    ) + '<p>ผ่านเกณฑ์เมื่อถึงค่าขั้นต่ำทั้งสองข้อ</p>']);
  } else if (eligible) {
    const w = n(observations.width, 6);
    const arcv = n(observations.arcv, 6);
    steps.push(['หาเวลาประเมิน', workingLines(
      'เวลาเหมาะสม = อาทิตย์ตก + 4/9 × Lag',
      `เวลาเหมาะสม = ${time(localHours(result.sunset, midnight))} + (4/9 × ${n(result.lag, 4)}) min ≈ ${time((result.best - midnight) / 3600000)}`,
      `ARCV = ${arcv}°, W = ${w}′, มุมห่าง = ${n(observations.elongation, 6)}°`,
    )]);
    steps.push(criterion === 'odeh'
      ? ['ดัชนี Odeh', workingLines(
        'V = ARCV − (−0.1018W³ + 0.7319W² − 6.3226W + 7.1651)',
        `V = ${arcv} − [−0.1018(${w})³ + 0.7319(${w})² − 6.3226(${w}) + 7.1651] ≈ ${n(result.v, 5)}`,
      ) + '<p>เปรียบเทียบเส้นแบ่ง 5.65, 2 และ −0.96</p>']
      : ['ดัชนี Yallop', workingLines(
        'q = [ARCV − (11.8371 − 6.3226W + 0.7319W² − 0.1018W³)] / 10',
        `q = [${arcv} − (11.8371 − 6.3226(${w}) + 0.7319(${w})² − 0.1018(${w})³)] / 10 ≈ ${n(observations.q, 5)}`,
      ) + '<p>เว็บกำหนดเขต F เพิ่มเติมเมื่อมุมห่างต่ำกว่า 7°</p>']);
  } else {
    steps.push(['ตรวจข้อจำกัดก่อนจัดเขต', 'ระบบตรวจช่วงอายุจันทร์ใหม่ การตกของดวงจันทร์ และความพร้อมของข้อมูลก่อนใช้เกณฑ์ที่เลือก']);
  }
  steps.push(['ผลตามเกณฑ์ที่เลือก', hilalMapLegend(criterion)[zone].text]);
  return calculationSteps('hilalWorking', steps);
}

const hijriAbbreviations = ['Muh', 'Saf', 'Rab I', 'Rab II', 'Jam I', 'Jam II', 'Raj', 'Sha', 'Ram', 'Shw', 'Dhu Q', 'Dhu H'];
// Published determinations by the Sheikhul Islam of Thailand, archived by the Bangkok committee.
const thaiMonthNotices = [
  ['2023-03-23', 9, 1444, 8299],
  ['2023-04-22', 10, 1444, 8445],
  ['2024-03-12', 9, 1445, 9075],
  ['2025-03-02', 9, 1446, 9163],
  ['2025-03-31', 10, 1446, 9167],
  ['2026-02-19', 9, 1447, 9527],
  ['2026-03-21', 10, 1447, 9624],
  ['2026-11-11', 6, 1448, 9768],
].map(([date, month, year, id]) => ({
  time: Date.parse(date + 'T00:00:00Z'), month, year,
  source: 'https://www.islamicbangkok.or.th/?p=' + id,
}));
const doha = {name: 'โดฮา', lat: 25.2854, lon: 51.531, offset: 3};
const ummAlQura = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
  timeZone: 'UTC', month: 'numeric', day: 'numeric', year: 'numeric'
});
const gregorianMonth = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC', month: 'short', year: 'numeric'
});
const calendarSources = {
  thai: 'ไทย',
  saudi: 'อุมมุลกุรอ',
  qatar: 'กาตาร์'
};
const hijriState = {date: null, source: 'thai'};
let cachedCalendar;

function civilDate(time) {
  return new Date(time).toISOString().slice(0, 10);
}

function civilMidnight(date) {
  return Date.parse(date + 'T00:00:00Z');
}

function calendarEveningDetails(date, location) {
  const start = new Date(civilMidnight(date) - location.offset * 3600000);
  const evening = crescentEvening(date, location.lat, location.lon, start);
  const zone = evening ? mapCrescentZone(date, location.lat, location.lon, undefined, 'odeh', evening) : 'unknown';
  return {date, zone, evening};
}

function calendarEvening(date, location) {
  return calendarEveningDetails(date, location).zone;
}

function visibilityAllowsStart(zone) {
  return zone === 'A' || zone === 'B';
}

function calendarMonthStart(event, location) {
  const reference = new Date(+event.date + 14 * DAY);
  const civil = gregorianToHijri(reference.getUTCFullYear(), reference.getUTCMonth() + 1, reference.getUTCDate());
  const localDate = civilDate(+event.date + location.offset * 3600000);
  const conjunctionDay = civilMidnight(localDate);
  for (let i = 0; i <= 3; i += 1) {
    const evening = conjunctionDay + i * DAY;
    const zone = calendarEvening(civilDate(evening), location);
    if (visibilityAllowsStart(zone)) return {
      time: evening + DAY, month: civil.hm, year: civil.hy, method: 'visibility', evening, zone, conjunction: +event.date,
      tabularDate: civilDate(+reference), tabular: civil,
    };
  }
  return null;
}

function projectedCalendar(date, location, useThaiAnnouncement) {
  const monthStart = civilMidnight(date.slice(0, 7) + '-01');
  const end = monthStart + 68 * DAY;
  const start = new Date(monthStart - 68 * DAY);
  const starts = [];

  let event = astronomy.SearchMoonPhase(0, start, 31);
  while (event && +event.date < end) {
    const candidate = calendarMonthStart(event, location);
    const notice = useThaiAnnouncement && thaiMonthNotices.find(item => Math.abs(+event.date - item.time) < 3 * DAY);
    if (notice) {
      starts.push({...notice, anchorTime: notice.time, announced: true, method: 'announcement'});
    } else {
      const previous = starts.at(-1);
      const followsAnchor = previous && (previous.announced || previous.anchored) &&
        +event.date - previous.anchorTime < 100 * DAY;
      if (followsAnchor) {
        const evening29 = previous.time + 28 * DAY;
        const zone = calendarEvening(civilDate(evening29), location);
        const month = previous.month % 12 + 1;
        starts.push({
          time: evening29 + (visibilityAllowsStart(zone) ? 1 : 2) * DAY,
          month,
          year: previous.year + (month === 1 ? 1 : 0),
          anchored: true, anchorTime: previous.anchorTime, method: 'anchored', evening: evening29, zone, previous: previous.time
        });
      } else if (candidate) {
        if (previous && candidate.time - previous.time === 28 * DAY) {
          candidate.time += DAY;
          candidate.minimumAdjusted = true;
        }
        starts.push(candidate);
      }
    }
    event = astronomy.SearchMoonPhase(0, new Date(+event.date + DAY), 31);
  }
  return starts;
}

function projectedCalendarDay(date, starts) {
  const time = civilMidnight(date);
  for (let i = starts.length - 1; i >= 0; i -= 1) {
    const start = starts[i];
    if (start.time > time) continue;
    const day = (time - start.time) / DAY + 1;
    if (day > 30) return null;
    return {...start, day, announced: start.announced && day <= 29};
  }
  return null;
}

function saudiCalendarDay(date) {
  if (ummAlQura.resolvedOptions().calendar !== 'islamic-umalqura') return null;
  const parts = Object.fromEntries(ummAlQura.formatToParts(new Date(civilMidnight(date))).map(({type, value}) => [type, value]));
  return {day: Number(parts.day), month: Number(parts.month), year: Number(parts.year)};
}


function formatHijriDay(value, includeYear = true) {
  return value ? `${value.day} ${hijriAbbreviations[value.month - 1]}${includeYear ? ' ' + value.year + ' AH' : ''}` : '—';
}

function renderHijriModal(container) {
  container.innerHTML = `<section class="glass-panel hijri-calendar">
    ${locationControl('calculateBirthHijri')}
    <p>วันเริ่มเดือนจริงในประเทศไทยขึ้นกับการเห็นจันทร์เสี้ยวและประกาศของสำนักจุฬาราชมนตรี ส่วนวันที่ตามแบบจำลองเป็นผลประมาณการ</p><div class="hijri-controls">
      <label for="hijriDate">วันที่ ค.ศ.<input id="hijriDate" type="date" min="1900-01-01" max="2100-12-31" value="${hijriState.date || thaiDate()}" onchange="calculateBirthHijri()"></label>
      <button type="button" class="action-btn" onclick="selectHijriDate(thaiDate())">วันนี้</button>
    </div>
    <details><summary>กรอกวันเกิดเป็น พ.ศ.</summary>
      <form id="buddhist-birth" class="hijri-controls">
        <label>วัน <input name="day" type="number" min="1" max="31" required></label>
        <label>เดือน <input name="month" type="number" min="1" max="12" required></label>
        <label>ปี พ.ศ. <input name="year" type="number" min="2443" max="2643" required></label>
        <button class="action-btn">แปลงวันที่</button><span role="status"></span>
      </form></details>
    <div id="birthHijriOutput" aria-live="polite"></div>
    <div class="hijri-month-nav">
      <button type="button" class="hijri-nav-btn" id="hijriPrevious" aria-label="เดือนก่อนหน้า" onclick="changeHijriMonth(-1)">‹</button>
      <h3 id="hijriMonthLabel" lang="en"></h3>
      <button type="button" class="hijri-nav-btn" id="hijriNext" aria-label="เดือนถัดไป" onclick="changeHijriMonth(1)">›</button>
    </div>
    <p class="hijri-guide">เลขบนคือวันที่ ค.ศ. · บรรทัดล่างคือ ฮ.ศ. ตามปฏิทินที่เลือก</p>
    <div id="monthlyHijriGrid"></div>
    <section class="hijri-reference">
      <p>ไทยใช้ประกาศเริ่มเดือนที่มีข้อมูลในไซต์ และใช้ Odeh สำหรับวันประมาณการ · กาตาร์ใช้แบบจำลอง Odeh ที่พิกัดโดฮา วันที่ตามประกาศท้องถิ่นอาจต่างจากผลประมาณการ</p>
      <p><a href="https://www.skthai.org/" target="_blank" rel="noopener">สำนักจุฬาราชมนตรี</a> ·
        <a href="https://www.ummulqura.org.sa/en" target="_blank" rel="noopener">อุมมุลกุรอ (ซาอุดีอาระเบีย)</a> ·
        <a href="https://www.astronomycenter.net/pdf/2006_cri.pdf" target="_blank" rel="noopener">Odeh</a></p>
    </section>
  </section>`;
  const birth = container.querySelector('#buddhist-birth');
  birth.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(birth);
    const year = Number(fields.get('year')) - 543;
    const month = Number(fields.get('month'));
    const day = Number(fields.get('day'));
    const date = new Date(Date.UTC(year, month - 1, day));
    const valid = date.getUTCMonth() === month - 1;
    birth.querySelector('[role="status"]').textContent = valid ? 'วันที่ ค.ศ. ' + civilDate(date) : 'วันที่นี้ไม่มีในปีที่เลือก';
    if (valid) selectHijriDate(civilDate(date));
  });
  calculateBirthHijri();
}

function selectHijriDate(date, focusDay = false) {
  const input = document.getElementById('hijriDate');
  if (date < input.min || date > input.max) return;
  input.value = date;
  calculateBirthHijri();
  if (focusDay) document.querySelector('#monthlyHijriGrid [aria-pressed=true]')?.focus({preventScroll: true});
}

function changeHijriMonth(offset) {
  const date = document.getElementById('hijriDate').value || thaiDate();
  const [year, month] = date.split('-').map(Number);
  selectHijriDate(civilDate(Date.UTC(year, month - 1 + offset, 1)));
}

function setHijriCalendar(source) {
  if (!Object.hasOwn(calendarSources, source)) return;
  hijriState.source = source;
  calculateBirthHijri();
  document.querySelector('.hijri-comparisons [aria-pressed=true]')?.focus({preventScroll: true});
}

function openCalendarForecast() {
  hilalCalendarLink = {date: hijriState.date, criterion: 'odeh'};
  openModal('hilal');
}

function calculateBirthHijri() {
  const input = document.getElementById('hijriDate');
  const output = document.getElementById('birthHijriOutput');
  const grid = document.getElementById('monthlyHijriGrid');
  const place = selectedLocation();
  if (!input.value || !input.validity.valid) {
    output.textContent = 'กรุณาเลือกวันที่ในช่วง ค.ศ. 1900–2100';
    document.getElementById('hijriMonthLabel').textContent = '';
    grid.replaceChildren();
    return;
  }
  const date = input.value;
  hijriState.date = date;
  const month = date.slice(0, 7);
  const key = `${month}:${place?.lat}:${place?.lon}`;
  const thaiPlace = place && {...place, offset: 7};
  if (cachedCalendar?.key !== key) {
    cachedCalendar = {
      key,
      thai: thaiPlace ? projectedCalendar(date, thaiPlace, true) : [],
      qatar: month === '2026-12' ? [] : projectedCalendar(date, doha, false)
    };
  }
  const dates = day => ({
    thai: projectedCalendarDay(day, cachedCalendar.thai),
    saudi: saudiCalendarDay(day),
    qatar: projectedCalendarDay(day, cachedCalendar.qatar)
  });
  const values = dates(date);
  const thai = values.thai;
  const selectedEvening = thaiPlace ? calendarEveningDetails(date, thaiPlace) : null;
  const zone = selectedEvening?.zone || 'unknown';
  const legend = hilalMapLegend('odeh')[zone].text;
  const notes = {
    thai: thai?.announced ? 'อิงประกาศเริ่มเดือน' : 'คาดการณ์ ณ พิกัดที่เลือก',
    saudi: 'อุมมุลกุรอ · ข้อมูลจากเบราว์เซอร์',
    qatar: 'ประมาณการ Odeh · พิกัดโดฮา'
  };
  let forecast = '';
  if (thai?.day === 29 && !['unknown', 'outside'].includes(zone)) {
    forecast = visibilityAllowsStart(zone) ? 'ตามแบบจำลอง วันถัดไปมีแนวโน้มเริ่มเดือนใหม่' :
      'ตามแบบจำลอง วันถัดไปยังเป็นวันที่ 30 ของเดือนเดิม';
  } else if (thai?.day === 30) {
    forecast = 'ตามแบบจำลอง เดือนเดิมครบ 30 วัน';
  }
  output.innerHTML = `${date < "2002-01-01" ? "<p>การคำนวณย้อนหลังสำหรับวันที่ก่อน ค.ศ. 2002</p>" : ""}<div class="hijri-comparisons" role="group" aria-label="เปรียบเทียบปฏิทินของวันที่เลือก">
    ${Object.entries(calendarSources).map(([source, name]) => `
      <button type="button" aria-pressed="${source === hijriState.source}" onclick="setHijriCalendar('${source}')">
        <span>${name}</span><strong lang="en">${formatHijriDay(values[source])}</strong><small>${notes[source]}</small>
      </button>`).join('')}
    </div>
    ${thai?.announced ? `<p><a href="${thai.source}" target="_blank" rel="noopener">ประกาศจุฬาราชมนตรีกำหนดวันที่ 1 ของเดือนนี้</a> · สำเนาเผยแพร่โดยสำนักงานคณะกรรมการอิสลามประจำกรุงเทพมหานคร</p>` : ''}
    <div class="hijri-evening"><div><strong>ผลคาดการณ์ช่วงเย็นในไทย · Odeh</strong>
      <p>${legend}${forecast ? ' · ' + forecast : ''}</p></div>
      <button type="button" class="hijri-nav-btn" onclick="openCalendarForecast()" ${thaiPlace ? '' : 'disabled'}>ดูพิกัดและแผนที่</button>
    </div>
    ${hijriWorking(date, thaiPlace, values, selectedEvening)}`;
  const first = new Date(civilMidnight(month + '-01'));
  const year = first.getUTCFullYear();
  const monthIndex = first.getUTCMonth();
  const dayCount = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  document.getElementById('hijriMonthLabel').textContent = gregorianMonth.format(first) + ' · ' + calendarSources[hijriState.source];
  document.getElementById('hijriPrevious').disabled = month === '1900-01';
  document.getElementById('hijriNext').disabled = month === '2100-12';
  grid.innerHTML = `<div class="hijri-weekdays">${['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'].map(day => `<span>${day}</span>`).join('')}</div>
    <div class="hijri-grid">${'<span aria-hidden="true"></span>'.repeat(first.getUTCDay())}
    ${Array.from({length: dayCount}, (_, i) => {
      const cellDate = month + '-' + String(i + 1).padStart(2, '0');
      const value = dates(cellDate)[hijriState.source];
      return `<button type="button" aria-label="${cellDate} · ${formatHijriDay(value)}" aria-pressed="${cellDate === date}" onclick="selectHijriDate('${cellDate}', true)">
        <strong>${i + 1}</strong><span lang="en">${formatHijriDay(value, false)}</span>
      </button>`;
    }).join('')}</div>`;
}

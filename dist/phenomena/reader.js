const eclipseSafety = 'https://science.nasa.gov/eclipses/safety/';
const nasaEclipses = 'https://science.nasa.gov/eclipses/types/';
const nasaEclipseCatalog = 'https://eclipse.gsfc.nasa.gov/SEcat5/SE2001-2100.html';
const phenomenaCalendarDay = time => new Intl.DateTimeFormat('th-TH-u-ca-gregory', {dateStyle: 'medium', timeZone: 'UTC'}).format(time.date);
const eclipseKinds = {partial: 'บางส่วน', annular: 'วงแหวน', total: 'เต็มดวง', hybrid: 'ผสม', penumbral: 'เงามัว'};
const phenomenaTime = (time, zone = 'Asia/Bangkok') => new Intl.DateTimeFormat('th-TH-u-ca-gregory', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: zone,
}).format(time.date);
let lastPhenomenaFilter = {query: '', category: ''};

function phenomenaSurfaceSources() {
  return `<li>พื้นผิววัตถุในฉาก · <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · แปลงเป็น WebP</li>
    <li>พื้นผิวดวงจันทร์ · <a href="https://svs.gsfc.nasa.gov/4720/">NASA SVS / Lunar Reconnaissance Orbiter</a></li>`;
}

function phenomenaAsset(id) {
  const [file, caption, credit, source, license = 'การใช้สื่อ NASA', licenseUrl = NASA_PHENOMENA_MEDIA_POLICY] = eclipseMedia[id] || phenomenonMedia[id];
  return {url: `phenomena/assets/${file}`, caption, credit, license, licenseUrl, source: source.startsWith('https://') ? source : `https://images.nasa.gov/details/${source}`};
}

function phenomenaImage(id, expanded = false) {
  const image = phenomenaAsset(id);
  return `<figure class="phen-photo">
    ${expanded ? `<button class="phen-photo-button" type="button" data-phen-photo="${id}" aria-label="ขยายภาพ ${image.caption}">` : ''}
    <img src="${image.url}" alt="${image.caption}" loading="lazy" decoding="async">
    ${expanded ? '</button>' : ''}
    <figcaption>${image.caption} · <a href="${image.source}">${image.credit}</a> · แปลงเป็น WebP · <a href="${image.licenseUrl}">${image.license}</a></figcaption>
  </figure>`;
}

function phenomenaLinkCard(item) {
  const title = `<strong>${item.title}</strong><span lang="en">${item.english}</span>${item.arabic ? `<bdi lang="ar" dir="rtl">${item.arabic}</bdi>` : ''}`;
  const cover = item.id === 'solar-eclipse' ? 'total' : phenomenonLessons[item.id]?.gallery?.[0];
  const image = cover && phenomenaAsset(cover);
  return `<article class="phen-card" data-phen-card="${item.id}">
    <a href="#phenomena/${item.id}">${image ? `<img src="${image.url}" alt="${image.caption}" loading="lazy" decoding="async">` : ''}${title}</a>
    <p>${item.summary}</p>
    <small>บทเรียนและแบบจำลอง · ${PHENOMENON_CATEGORIES[item.categories[0]]}</small>
  </article>`;
}

function phenomenaCalendarMarkup() {
  return `<details class="reader-disclosure phen-calendar">
    <summary><strong>ปฏิทินปรากฏการณ์ดาราศาสตร์</strong></summary>
    <div class="reader-prose" data-phen-calendar></div>
  </details>`;
}

async function phenomenaCalendar(target) {
  if(target.dataset.ready) return;
  target.dataset.ready='true';
  try {
    const {calendarEvents, calendarTypes}=await import('./calendar.mjs');
    if(!target.isConnected) return;
    const today=new Date(Date.now()+7*3600000);
    const months=Array.from({length:12},(_,index)=>`<option value="${index+1}">${new Intl.DateTimeFormat('th-TH',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2026,index,1)))}</option>`).join('');
    const sites=THAI_PROVINCES.map(({name,lat,lon})=>new Option(name,`${lat},${lon}`).outerHTML).join('');
    target.innerHTML=`<form class="reader-controls phen-query">
      <label>ปี ค.ศ.<input name="year" type="number" min="1800" max="2199" required value="${today.getUTCFullYear()}"></label>
      <label>เดือน<select name="month"><option value="0">ทั้งปี</option>${months}</select></label>
      <label>ประเภท<select name="type"><option value="">ทั้งหมด</option>${Object.entries(calendarTypes).map(([id,title])=>`<option value="${id}">${title}</option>`).join('')}</select></label>
      <label>จังหวัดที่ใช้ตรวจขอบฟ้า<select name="site">${sites}</select></label>
      <button class="reader-action" type="submit">แสดงเหตุการณ์</button>
    </form>
    <p class="reader-meta">วันในตัวกรองอิงเวลาไทย (UTC+7) ตารางใช้ Astronomy Engine สำหรับเหตุการณ์ที่มีเวลาคำนวณได้ แผนที่คราสหรือการเห็นในพื้นที่ให้ตรวจจากบทเรียนที่เกี่ยวข้อง</p>
    <div data-phen-events aria-live="polite"></div>`;
    const form=target.querySelector('form'),list=target.querySelector('[data-phen-events]');
    form.elements.month.value=today.getUTCMonth()+1;
    form.elements.site.value='13.7563,100.5018';
    function refresh() {
      try {
        const [lat,lon]=form.elements.site.value.split(',').map(Number);
        const rows=calendarEvents(astronomy,form.elements.year.valueAsNumber,+form.elements.month.value,form.elements.type.value,{lat,lon});
        list.innerHTML=rows.length ? `<ol class="phen-calendar-list">${rows.map(event=>`<li>
          <a href="#phenomena/${event.id}">${event.title}</a> · ${event.dateOnly ? phenomenaCalendarDay(event.time) : `ICT ${phenomenaTime(event.time)} · UTC ${phenomenaTime(event.time,'UTC')}`}
          <small>${event.notes}${event.faith ? ' · '+event.faith:''}${event.source ? ` · <a href="${event.source}">บัญชี IMO</a>`:''}</small></li>`).join('')}</ol>` : '<p>ไม่พบเหตุการณ์ที่ตรงกับช่วงและประเภทนี้</p>';
      } catch { list.textContent='ยังคำนวณปฏิทินไม่ได้สำหรับช่วงเวลานี้'; }
    }
    form.addEventListener('submit',event=>{event.preventDefault();refresh();});
    refresh();
  } catch {
    delete target.dataset.ready;
    target.textContent='ยังโหลดปฏิทินไม่ได้ ลองเปิดปฏิทินอีกครั้ง';
  }
}

function renderPhenomenaDirectory(container) {
  container.innerHTML = `<section class="phenomenon-page phen-directory">
    ${astronomyCover({
      title:'ปรากฏการณ์ทางดาราศาสตร์', english:'Astronomical Phenomena', image:phenomenaAsset('total'),
      summary:'เลือกปรากฏการณ์เพื่อดูกลไก ทดลองแบบจำลอง และอ่านวิธีสังเกตจากประเทศไทย',
      focus:'center 45%',
    })}
    <div class="reader-controls phen-search" role="search" aria-label="ค้นหาปรากฏการณ์">
      <label>ค้นหาปรากฏการณ์<input type="search" data-phen-query placeholder="เช่น สุริยุปราคา, eclipse, كسوف"></label>
      <label class="phen-category-select">หมวดหมู่<select data-phen-category><option value="">ทั้งหมด</option>${Object.entries(PHENOMENON_CATEGORIES).map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}</select></label>
    </div>
    <div class="phen-category-bar" role="group" aria-label="หมวดหมู่ปรากฏการณ์">
      ${Object.entries({'':'ทั้งหมด', ...PHENOMENON_CATEGORIES}).map(([id, name]) => `<button type="button" data-phen-filter="${id}" aria-pressed="false">${name}</button>`).join('')}
    </div>
    <p class="reader-meta" role="status" data-phen-count></p>
    <div class="phen-grid">${PHENOMENA.map(phenomenaLinkCard).join('')}</div>
    ${phenomenaCalendarMarkup()}
  </section>`;
  const query = container.querySelector('[data-phen-query]');
  const category = container.querySelector('[data-phen-category]');
  const categories = [...container.querySelectorAll('[data-phen-filter]')];
  const cards = [...container.querySelectorAll('[data-phen-card]')];
  const normalized = string => normalizeQuranArabic(string.normalize('NFKC').toLowerCase().trim());
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const active = new Map();
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const card = entry.target;
      if (!entry.isIntersecting) {
        if (!card.hidden) card.dataset.exited = 'true';
        active.get(card)?.cancel();
      } else if (!motion.matches && card.dataset.exited === 'true') {
        delete card.dataset.exited;
        const animation = card.animate([{opacity: .75, translate: '0 10px'}, {opacity: 1, translate: '0 0'}], {duration: 210, easing: 'ease-out'});
        active.set(card, animation);
        animation.finished.catch(() => {}).finally(() => { if (active.get(card) === animation) active.delete(card); });
      }
    }
  }, {threshold: .08, rootMargin: '0px 0px 30px 0px'});
  for (const card of cards) reveal.observe(card);

  function filter() {
    lastPhenomenaFilter = {query: query.value, category: category.value};
    for (const button of categories) button.setAttribute('aria-pressed', String(button.dataset.phenFilter === category.value));
    const term = normalized(query.value);
    const previous = new Map(cards.filter(card => !card.hidden).map(card => [card, card.getBoundingClientRect()]));
    let shown = 0;
    for (const [index, card] of cards.entries()) {
      const item = PHENOMENA[index];
      card.hidden = !!(category.value && !item.categories.includes(category.value)) ||
        !normalized(`${item.title} ${item.english} ${item.arabic} ${item.summary}`).includes(term);
      if (!card.hidden) shown++;
    }
    if (!motion.matches) {
      for (const card of cards) {
        const before = previous.get(card);
        if (!before || card.hidden) continue;
        const after = card.getBoundingClientRect();
        if (before.x !== after.x || before.y !== after.y) {
          active.get(card)?.cancel();
          const animation = card.animate([{translate: `${before.x - after.x}px ${before.y - after.y}px`}, {translate: '0 0'}],
            {duration: 220, easing: 'cubic-bezier(.2,.75,.25,1)'});
          active.set(card, animation);
          animation.finished.catch(() => {}).finally(() => { if (active.get(card) === animation) active.delete(card); });
        }
      }
    }
    container.querySelector('[data-phen-count]').textContent = shown ? `แสดง ${shown} จาก ${PHENOMENA.length} หัวข้อ` : 'ไม่พบหัวข้อ ลองใช้คำค้นหรือหมวดหมู่อื่น';
  }

  query.value = lastPhenomenaFilter.query;
  category.value = lastPhenomenaFilter.category;
  query.addEventListener('input', filter);
  category.addEventListener('change', filter);
  for (const button of categories) button.addEventListener('click', () => {
    category.value = button.dataset.phenFilter;
    filter();
  });
  const calendar = container.querySelector('.phen-calendar');
  calendar.addEventListener('toggle', () => { if (calendar.open) phenomenaCalendar(calendar.querySelector('[data-phen-calendar]')); });
  container.firstElementChild.addEventListener('phenomena-close', () => {
    reveal.disconnect();
    for (const animation of active.values()) animation.cancel();
    active.clear();
  }, {once: true});
  filter();
}

function phenomenaEclipseHadith() {
  return ['1043', '1046'].map(id => {
    const source = `https://sunnah.com/bukhari:${id}`;
    const thai = skyHadithThai[source];
    return `<details class="reader-disclosure"><summary><strong>อ่านเศาะฮีห์อัลบุคอรี ${id} · ${id === '1043' ? 'อัลมุฆีเราะฮ์ อิบนุ ชุอ์บะฮ์' : 'อาอิชะฮ์'}</strong></summary>
      <blockquote lang="ar" dir="rtl" class="reader-arabic">${quranText(skyHadithArabic[source])}</blockquote>
      <p>${quranText(thai.text)}</p>
      <p class="reader-meta"><a href="${source}">ต้นฉบับภาษาอาหรับ</a> · <a href="${thai.url}">${thai.credit}</a></p>
    </details>`;
  }).join('');
}

function phenomenaEphemerisMarkup() {
  const provinces = THAI_PROVINCES.map(({name, lat, lon}) => `<option value="${lat},${lon}">${name}</option>`).join('');
  return `<section class="reader-section" aria-labelledby="phenEphemeris">
    <h4 id="phenEphemeris">หาเหตุการณ์จริงตามวันและพิกัด</h4>
    <p>คำนวณแยกจากแบบจำลองด้านบน เลือกวันเริ่มค้นหาเพื่อดูคราสทั่วโลกครั้งถัดไปและครั้งถัดไปที่เห็นได้จากตำแหน่งที่เลือก ผลสองรายการอาจเป็นคนละเหตุการณ์ เวลาแสดงทั้ง ICT และ UTC</p>
    <form class="reader-controls phen-query">
      <label>เริ่มค้นจากวันที่ (ICT)<input name="date" type="date" required min="1900-01-01" max="2099-12-31" value="${thaiDate()}"></label>
      <label>จุดทดสอบ<select name="observer">${provinces}
        <option value="32.78,-96.8">Dallas, Texas</option><option value="41.41,-81.86">Cleveland, Ohio</option>
        <option value="-21.93,114.13">Exmouth, Western Australia</option></select></label>
      <button type="submit" class="reader-action">ค้นเหตุการณ์</button>
    </form>
    <div class="phen-ephemeris" aria-live="polite" data-phen-results></div>
  </section>`;
}

function bindPhenotypeEphemeris(container) {
  const form = container.querySelector('.phen-query');
  const result = container.querySelector('[data-phen-results]');
  const fmt = time => `ICT ${phenomenaTime(time)} · UTC ${phenomenaTime(time,'UTC')}`;
  form.addEventListener('submit', event => {
    event.preventDefault();
    const start = thaiMidnight(form.elements.date.value);
    const [lat, lon] = form.elements.observer.value.split(',').map(Number);
    try {
      const global = astronomy.SearchGlobalSolarEclipse(start);
      const local = astronomy.SearchLocalSolarEclipse(start, new astronomy.Observer(lat, lon, 0));
      const label = form.elements.observer.selectedOptions[0].textContent;
      const contacts = [
        ['เริ่มบางส่วน', local.partial_begin], ['เริ่มช่วงกลาง', local.total_begin],
        ['สูงสุด', local.peak], ['สิ้นช่วงกลาง', local.total_end], ['สิ้นบางส่วน', local.partial_end],
      ];
      const fmtPercent = Number.isFinite(local.obscuration) ? ` · บังจาน ${(local.obscuration * 100).toFixed(2)}%` : '';
      result.innerHTML = `<h5>ทั่วโลก · ${eclipseKinds[global.kind] || ''}</h5>
        <p>${fmt(global.peak)}${Number.isFinite(global.latitude) ? ` · พิกัดคราสสูงสุด ${global.latitude.toFixed(2)}°, ${global.longitude.toFixed(2)}°` : ''}</p>
        <h5>มองเห็นจาก ${label} · ${eclipseKinds[local.kind] || ''}</h5>
        <p>พิกัด ${lat.toFixed(4)}°, ${lon.toFixed(4)}°${fmtPercent}</p>
        <dl class="reader-facts">${contacts.map(([name, value]) => value ? `<div><dt>${name}</dt><dd>${fmt(value.time)} · มุมเงย ${value.altitude.toFixed(1)}°${value.altitude < 0 ? ' (ใต้ขอบฟ้า)' : ''}</dd></div>` : '').join('')}</dl>
        <p class="reader-meta">ขอบฟ้าท้องถิ่น อาคาร และเมฆอาจเปลี่ยนการมองเห็น ระดับผสมอ้างจากตาราง NASA รายเหตุการณ์เมื่อเอนจินรายงานชนิดที่จุดสูงสุด</p>`;
    } catch {
      result.textContent = 'คำนวณไม่ได้สำหรับวันที่และพิกัดนี้';
    }
  });
}

function phenomenaLightbox(container) {
  const dialog = container.querySelector('.phen-lightbox');
  dialog.closest('.phenomenon-page').addEventListener('click', event => {
    const button = event.target.closest('[data-phen-photo]');
    if (!button) return;
    dialog.querySelector('.phen-lightbox-image').innerHTML = phenomenaImage(button.dataset.phenPhoto);
    dialog.showModal();
    const focusables = [...dialog.querySelectorAll('button, a')];
    dialog.onkeydown = event => {
      if (event.key !== 'Tab') return;
      const edge = event.shiftKey ? focusables[0] : focusables.at(-1);
      if (document.activeElement !== edge) return;
      event.preventDefault();
      (event.shiftKey ? focusables.at(-1) : focusables[0]).focus();
    };
  });
}

function renderSolarEclipseArticle(container, item) {
  container.innerHTML = `<article class="phenomenon-page phen-article">
    <a class="reader-action phen-back" href="#phenomena">กลับไปที่ปรากฏการณ์ทั้งหมด</a>
    ${phenomenonCover(item,'total','ดวงจันทร์บังดวงอาทิตย์และทอดเงาบนโลก ตำแหน่งผู้สังเกตกับขนาดปรากฏของจานทั้งสองกำหนดชนิดของคราสที่เห็น')}
    <section class="reader-section" aria-labelledby="phenSimHeading">
      <h4 id="phenSimHeading">ทดลองเงาของดวงจันทร์</h4>
      <div data-phen-simulation-host><p role="status">กำลังเปิดแบบจำลอง…</p></div>
    </section>
    ${phenomenaEphemerisMarkup()}
    <section class="reader-prose reader-section" aria-labelledby="phenScience">
      <h4 id="phenScience">กลไกและชนิดของสุริยุปราคา</h4>
      <p><strong>ทำไมจันทร์ดับส่วนใหญ่ไม่เกิดคราส?</strong> วงโคจรจันทร์เอียงประมาณ 5.1° เทียบกับระนาบวงโคจรโลก จันทร์ดับส่วนใหญ่จึงผ่านเหนือหรือใต้แนวโลก–ดวงอาทิตย์ คราสเกิดได้เมื่อจันทร์ดับใกล้จุดตัดของระนาบทั้งสอง ช่วงที่เงามีโอกาสพาดโลกจึงมาเป็นฤดูคราส ในหนึ่งปีปฏิทินเกิดสุริยุปราคาที่ใดที่หนึ่งบนโลกได้ 2–5 ครั้ง</p>
      <dl class="reader-facts">
        <div><dt>เต็มดวง</dt><dd>ผู้สังเกตอยู่ในเงามืด จานจันทร์ปิดจานสว่างของดวงอาทิตย์ทั้งดวง และอาจเห็นโคโรนาจาง ๆ รอบขอบ</dd></div>
        <div><dt>วงแหวน</dt><dd>ผู้สังเกตอยู่ในส่วนต่อของเงามืด แนวจานซ้อนกัน แต่จานจันทร์เล็กกว่าจานอาทิตย์จึงเหลือวงสว่าง</dd></div>
        <div><dt>บางส่วน</dt><dd>ผู้สังเกตอยู่ในเงามัว จานทั้งสองทับกันเพียงส่วนหนึ่ง อาจเกิดร่วมกับเหตุการณ์เต็มดวงหรือวงแหวนในพื้นที่ข้างแนวกลาง</dd></div>
        <div><dt>ผสม</dt><dd>ตามแนวคราสเดียวกัน ผู้สังเกตบางตำแหน่งเห็นเต็มดวง บางตำแหน่งเห็นวงแหวน เพราะความโค้งของโลกทำให้ระยะจากผิวโลกถึงดวงจันทร์ต่างกัน ลองกดสองตัวอย่าง “ผสม” เพื่อเทียบผลที่แต่ละจุดโดยคงระยะโลก–ดวงจันทร์เท่ากัน</dd></div>
      </dl>
      <p><strong>ทดลองอ่านตัวเลข</strong> ใช้ครึ่งขนาดปรากฏ θ = arcsin(R/d) โดย R คือรัศมีวัตถุและ d คือระยะจากผู้สังเกต เปรียบเทียบมุมห่างระหว่างศูนย์กลางทั้งสองกับผลรวมและผลต่างของ θ แล้วใช้พื้นที่วงกลมซ้อนทับหาเปอร์เซ็นต์ของจานอาทิตย์ที่ถูกบัง</p>
      <p>ลูกปัดเบลีเกิดเมื่อแสงจากจานอาทิตย์ลอดผ่านช่องเขาบนขอบดวงจันทร์ ช่วงที่จุดสว่างโดดเด่นร่วมกับโคโรนาอาจเห็นคล้ายวงแหวนเพชร แบบจำลองใช้ขอบวงกลมเรียบเพื่อศึกษาเรขาคณิต รูปถ่ายด้านล่างแสดงรายละเอียดจากเหตุการณ์จริง</p>
    </section>
    ${renderPhenomenonReadingNotes(item.id)}
    <section class="reader-section" aria-labelledby="phenGallery">
      <h4 id="phenGallery">ภาพถ่ายเหตุการณ์จริง</h4>
      <div class="phen-gallery">${item.gallery.map(id => phenomenaImage(id, true)).join('')}</div>
      <p class="reader-meta">สำหรับคราสผสม ชนิดที่เห็นเปลี่ยนตามตำแหน่งผู้สังเกต ตัวอย่างเหตุการณ์ 20 เม.ย. 2023 อยู่ใน <a href="https://eclipse.gsfc.nasa.gov/SEplot/SEplot2001/SE2023Apr20H.GIF">แผนที่แนวคราสผสมของ NASA</a></p>
    </section>
    <section class="reader-prose reader-section" aria-labelledby="phenObserve">
      <h4 id="phenObserve">คู่มือสังเกตการณ์</h4>
      <aside class="phen-safety"><strong>ปกป้องดวงตาก่อนดูดวงอาทิตย์</strong><p>ใช้แว่นสำหรับดูสุริยุปราคาที่เป็นไปตาม ISO 12312-2 จากผู้ผลิตหรือร้านค้าที่เชื่อถือได้และไม่มีรอยเสียหาย แว่นกันแดดทั่วไปใช้แทนไม่ได้ ห้ามมองผ่านกล้องเล็ง กล้องสองตา หรือกล้องโทรทรรศน์โดยใส่เพียงแว่นดูคราส อุปกรณ์ขยายภาพต้องติดแผ่นกรองดวงอาทิตย์ที่เหมาะสมด้านหน้าช่องรับแสง หรือใช้การฉายรูเข็มและดูเฉพาะภาพที่ฉาย</p><p>ช่วงวงแหวนและบางส่วนต้องใช้อุปกรณ์กรองตลอด สำหรับการสังเกตผ่านแว่นโดยตรง ให้ถอดได้เฉพาะช่วงเต็มดวงที่จานสว่างถูกบังหมดและผู้สังเกตอยู่ในแนวเต็มดวง ใส่กลับทันทีเมื่อจานสว่างเริ่มปรากฏ หากไม่แน่ใจให้ใส่ไว้</p><a href="${eclipseSafety}">คำแนะนำความปลอดภัยของ NASA</a></aside>
      <ol>
        <li>เลือกพิกัดและตรวจวัน เวลา และมุมเงยของแต่ละช่วงจากตารางแนวคราส ประเทศไทยอาจเห็นบางส่วนหรือไม่เห็นแม้มีคราสเต็มดวงในประเทศอื่น</li>
        <li>เลือกพื้นที่โล่งที่มองเห็นทิศของดวงอาทิตย์ในช่วงนั้น ตรวจเมฆ ขอบฟ้า และอาคารล่วงหน้า</li>
        <li>หากถ่ายภาพ ให้ใช้แผ่นกรองหน้าเลนส์ที่เหมาะสมและขาตั้ง ลองตั้งค่าก่อนเหตุการณ์ บันทึกเวลาพร้อมเขตเวลา พิกัด และช่วงของคราสที่ถ่ายได้</li>
      </ol>
    </section>
    <section class="reader-prose reader-section" aria-labelledby="phenIslam">
      <h4 id="phenIslam">ดาราศาสตร์อิสลามและละหมาดสุริยุปราคา <bdi lang="ar" dir="rtl">صلاة الكسوف</bdi></h4>
      <p>ฟุศศิลัต 41:37 กล่าวถึงดวงอาทิตย์และดวงจันทร์ในฐานะสัญญาณของอัลลอฮ์ รายงานเศาะฮีห์อัลบุคอรี 1043 ระบุว่าคราสมิได้เกิดเพราะการเกิดหรือการเสียชีวิตของบุคคลใด และสอนให้ละหมาดและวิงวอนเมื่อเห็น</p>
      ${renderCosmologyVerses([['41:37', 'ฟุศศิลัต']])}
      <h5>ลำดับตามรายงานของอาอิชะฮ์</h5>
      <p>ตัวอย่างนี้ใช้รูปแบบสองร็อกอะฮ์ของรายงาน 1046 โดยแต่ละร็อกอะฮ์มีการอ่านสองครั้ง รุกูอ์สองครั้ง และสุญูดสองครั้ง เป็นการปฏิบัติเมื่อเกิดคราสตามรายงาน รายละเอียดปลีกย่อยในทางฟิกฮ์อาจต่างกันตามสำนักปฏิบัติ</p>
      <ol class="phen-prayer-flow">
        <li><strong>ร็อกอะฮ์ที่ 1</strong><span>ตักบีร → ยืนอ่าน → รุกูอ์ → ยืนอ่านอีกครั้ง → รุกูอ์ครั้งที่สอง → ยืนขึ้น → สุญูดสองครั้ง</span></li>
        <li><strong>ร็อกอะฮ์ที่ 2</strong><span>ทำลำดับเช่นเดียวกัน แล้วจบละหมาด โดยรายงานระบุว่าการอ่านและรุกูอ์ช่วงต่อมาสั้นกว่าช่วงก่อน</span></li>
      </ol>
      <p>หะดีษ 1043 กล่าวถึงดุอาอ์ และรายงานของอาอิชะฮ์อีกสายกล่าวถึงการระลึกถึงอัลลอฮ์ ตักบีร ละหมาด และให้ทานเมื่อพบคราส <a href="https://sunnah.com/bukhari:1044">เศาะฮีห์อัลบุคอรี 1044</a></p>
      ${phenomenaEclipseHadith()}
    </section>
    <section class="reader-prose reader-section" aria-labelledby="phenSources">
      <h4 id="phenSources">แหล่งอ้างอิง</h4>
      <ul>
        <li><a href="${NARIT_PHENOMENA_BOOK}#page=6">NARIT · คู่มือปรากฏการณ์ทางดาราศาสตร์ บทสุริยุปราคา หน้า 4–9</a> · ศูนย์บริการวิชาการและสื่อสารทางดาราศาสตร์ · STKC เผยแพร่ไฟล์ออนไลน์ 19 ก.ค. 2566</li>
        <li><a href="${nasaEclipses}">NASA · ชนิดของสุริยุปราคา</a> · <a href="${nasaEclipseCatalog}">NASA GSFC · ตารางสุริยุปราคา ค.ศ. 2001–2100</a> · <a href="https://github.com/cosinekitty/astronomy">Astronomy Engine</a></li>
        <li><a href="https://www.nasa.gov/nasa-brand-center/images-and-media/">NASA · แนวทางการใช้ภาพ</a></li>
        ${phenomenaSurfaceSources()}
      </ul>
    </section>
    <section class="reader-section"><h4>ปรากฏการณ์ที่เกี่ยวข้อง</h4>
      <div class="phen-grid">${item.related.map(id => phenomenaLinkCard(PHENOMENA.find(entry => entry.id === id))).join('')}</div>
    </section>
    <dialog class="phen-lightbox" aria-label="ดูภาพถ่ายขนาดใหญ่">
      <form method="dialog"><button type="submit" class="reader-action" autofocus>ปิดภาพ</button></form><div class="phen-lightbox-image"></div>
    </dialog>
  </article>`;
  phenomenaLightbox(container);
  bindPhenotypeEphemeris(container);
  const host = container.querySelector('[data-phen-simulation-host]');
  import('./solar-eclipse.mjs').then(module => {
    if (host.isConnected && !host.closest('.modal-overlay')?.inert) module.mountSolarEclipse(host);
  }).catch(() => { if (host.isConnected) host.textContent = 'โหลดแบบจำลองไม่ได้ ลองเปิดบทเรียนอีกครั้ง'; });
}

function closePhenomenaReader(container) {
  container?.querySelector('.phen-lightbox[open]')?.close();
  container?.querySelector('[data-phen-simulation-host]')?.dispatchEvent(new Event('phenomena-close'));
  container?.querySelector('.phenomenon-page')?.dispatchEvent(new Event('phenomena-close'));
}

function renderPhenomenaModal(container, slug) {
  const item = PHENOMENA.find(item => item.slug === slug && item.status === 'ready');
  if (item?.id === 'solar-eclipse') renderSolarEclipseArticle(container, item);
  else if (item) renderExtendedPhenomenon(container,item);
  else renderPhenomenaDirectory(container);
  if (!item) return;
  const article = container.querySelector('.phen-article');
  const index = document.createElement('nav');
  index.className = 'phen-lesson-index';
  index.setAttribute('aria-label', 'หัวข้อในบทเรียน');
  for (const heading of article.querySelectorAll(':scope > section > h4')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = heading.textContent;
    button.addEventListener('click', () => {
      heading.tabIndex = -1;
      heading.focus({preventScroll: true});
      heading.scrollIntoView({block: 'start'});
    });
    index.append(button);
  }
  article.querySelector('.phen-article-cover').after(index);
}

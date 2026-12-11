function lunarContactsMarkup() {
  return `<details class="reader-disclosure">
    <summary><strong>ค้นหาจันทรุปราคาจริงตามพิกัด</strong></summary>
    <form class="reader-controls phen-query" data-lunar-query>
      <label>ค้นหาตั้งแต่วันที่ (เวลาไทย)<input type="date" min="1800-01-01" max="2198-12-31" required name="date"></label>
      <label>ละติจูด (°)<input type="number" name="lat" min="-90" max="90" step="any" value="13.7563" required></label>
      <label>ลองจิจูด (°)<input type="number" name="lon" min="-180" max="180" step="any" value="100.5018" required></label>
      <button class="reader-action" type="submit">คำนวณคราสถัดไป</button>
    </form>
    <p class="reader-meta">เวลาสัมผัสเงาโดยประมาณอ้างอิงศูนย์กลางโลก มุมเงยคำนวณตามพิกัดผู้สังเกต การเห็นจริงขึ้นกับเมฆ ขอบฟ้า และความเข้มเงาด้วย</p>
    <div class="phen-table-wrap" data-lunar-results aria-live="polite"></div>
  </details>`;
}

function bindLunarContacts(container) {
  const form=container.querySelector('[data-lunar-query]');
  if(!form) return;
  const result=container.querySelector('[data-lunar-results]');
  form.elements.date.value=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    try {
      const a=astronomy;
      const eclipse=a.SearchLunarEclipse(new Date(form.elements.date.value+'T00:00:00+07:00'));
      const observer=new a.Observer(form.elements.lat.valueAsNumber,form.elements.lon.valueAsNumber,0);
      const p=eclipse.sd_penum, u=eclipse.sd_partial, t=eclipse.sd_total;
      const contacts=[['P1',-p],['U1',-u],['U2',-t],['คราสสูงสุด',0],['U3',t],['U4',u],['P4',p]].filter(([label,minutes])=>minutes||label==='คราสสูงสุด');
      result.innerHTML=`<p><strong>จันทรุปราคา${eclipseKinds[eclipse.kind]}</strong></p><table class="phen-table">
        <thead><tr><th scope="col">จุดสัมผัส</th><th scope="col">ICT</th><th scope="col">UTC</th><th scope="col">มุมเงย</th></tr></thead>
        <tbody>${contacts.map(([label,minutes])=>{
          const date=new Date(+eclipse.peak.date+minutes*60000);
          const eq=a.Equator('Moon',date,observer,true,true);
          const h=a.Horizon(date,observer,eq.ra,eq.dec,'normal');
          return `<tr><th scope="row">${label}</th><td>${phenomenaTime({date})}</td><td>${phenomenaTime({date},'UTC')}</td><td>${h.altitude.toFixed(2)}° ${h.altitude<0?'· ใต้ขอบฟ้า':''}</td></tr>`;
        }).join('')}</tbody></table>`;
    } catch {
      result.textContent='คำนวณคราสตามพิกัดนี้ไม่ได้ ลองตรวจวันและพิกัด';
    }
  });
}

function phenomenonPrayerPractice(kind) {
  if(kind==='twilight') return `<div class="phen-lesson-links">
    <a class="reader-action" href="#prayer">เปิดเครื่องมือเวลาละหมาดและเปรียบเทียบเกณฑ์</a>
  </div>`;
  if(kind!=='lunar-eclipse') return '';
  return `<details class="reader-disclosure">
    <summary><strong>วิธีละหมาดจันทรุปราคาและความเห็นของสี่มัซฮับ</strong></summary>
    <p>ละหมาดจันทรุปราคา <bdi dir="rtl" lang="ar">صلاة الخسوف</bdi> มีที่มาจากรายงานเรื่องดวงอาทิตย์และดวงจันทร์ ซึ่งสอนให้ละหมาดและวิงวอนเมื่อเห็นคราส ในบทเรียนนี้ลำดับสองร็อกอะฮ์ใช้แนวชาฟิอี โดยอัลนะวะวีย์จัดเป็นสุนนะฮ์มุอักกะดะฮ์ และระบุว่าส่งเสริมให้ละหมาดเป็นญะมาอะฮ์ ทั้งยังทำคนเดียวได้ <a href="https://shamela.ws/book/2186/2357">อัลมัจญ์มูอ์ บทละหมาดคราส</a></p>
    <ol class="phen-prayer-flow">
      <li><strong>ร็อกอะฮ์ที่ 1</strong><span>ตั้งเจตนาและตักบีร → ยืนอ่าน → รุกูอ์ → ยืนอ่านอีกครั้ง → รุกูอ์ครั้งที่สอง → ยืนขึ้น → สุญูดสองครั้ง</span></li>
      <li><strong>ร็อกอะฮ์ที่ 2</strong><span>ทำอีกหนึ่งร็อกอะฮ์ตามลำดับเดียวกัน แล้วจบละหมาด การยืนอ่านและรุกูอ์ครั้งต่อ ๆ ไปในรายงานสั้นกว่าครั้งก่อน</span></li>
    </ol>
    <p>อัลนะวะวีย์อธิบายการอ่านอัลฟาติหะฮ์ในแต่ละช่วงยืนและการอ่านออกเสียงในจันทรุปราคา <a href="https://shamela.ws/book/2186/2359">อัลมัจญ์มูอ์ บทการอ่านเมื่อเกิดคราส</a> · <a href="https://shamela.ws/book/2186/2360">ลำดับหนึ่งร็อกอะฮ์</a> · <a href="https://sunnah.com/bukhari:1046">เศาะฮีห์อัลบุคอรี 1046</a></p>
    <dl class="reader-facts">
      <div><dt>ชาฟิอี</dt><dd>สองร็อกอะฮ์ รุกูอ์สองครั้งต่อร็อกอะฮ์ ส่งเสริมญะมาอะฮ์และละหมาดคนเดียวได้ <a href="https://shamela.ws/book/2186/2358">อัลนะวะวีย์ · อัลมัจญ์มูอ์</a></dd></div>
      <div><dt>หะนะฟี</dt><dd>สำหรับจันทรุปราคา อัลกาสานีย์อธิบายให้ละหมาดรายบุคคลที่บ้าน ส่วนอัลนะวะวีย์บันทึกความเห็นของอบูหะนีฟะฮ์ไว้ว่าเป็นสองร็อกอะฮ์อย่างละหมาดสมัครใจทั่วไป <a href="https://shamela.ws/book/8183/281">อัลกาสานีย์ · บะดาอิอ์ อัศเศาะนาอิอ์</a> · <a href="https://shamela.ws/book/2186/2357">อัลมัจญ์มูอ์</a></dd></div>
      <div><dt>มาลิกี</dt><dd>อัลญะซีรีสรุปทัศนะที่ใช้เป็นหลักว่าเป็นมันดูบหรือการละหมาดที่แนะนำ ทำเป็นสองร็อกอะฮ์แบบละหมาดสมัครใจทั่วไปโดยไม่มีการยืนและรุกูอ์เพิ่ม และไม่ส่งเสริมการทำเป็นญะมาอะฮ์ <a href="https://shamela.ws/book/9849/332">อัลญะซีรี · อัลฟิกฮ์ อะลา อัลมะซาฮิบ อัลอัรบะอะฮ์</a></dd></div>
      <div><dt>หัมบะลี</dt><dd>อิบนุกุดามะฮ์อธิบายว่าละหมาดได้ทั้งแบบญะมาอะฮ์และรายบุคคล ในบทเดียวกันกล่าวถึงรูปแบบที่รายงานต่างกันและระบุแบบที่อิมามอะห์มัดเลือกตามรายงานของอิบนุอับบาสและอาอิชะฮ์ <a href="https://shamela.ws/book/8463/760">อัลมุฆนี บทการละหมาดเมื่อเกิดคราส</a> · <a href="https://shamela.ws/book/8463/764">รายละเอียดรูปแบบและเวลา</a></dd></div>
    </dl>
    <p>หะดีษใช้เหตุการณ์ที่กำลังเกิดเป็นบริบทของการละหมาดและวิงวอน อิบนุกุดามะฮ์อธิบายช่วงเวลาตั้งแต่เริ่มคราสจนจันทร์กลับสว่าง และให้ระลึกถึงอัลลอฮ์และขอดุอาอ์หากละหมาดเสร็จก่อนคราสคลี่คลาย รายละเอียดเรื่องจันทร์ลับขอบฟ้าหรือการปฏิบัติเมื่อเห็นเพียงเงามัวควรตรวจสอบกับผู้รู้ในพื้นที่ เพราะเวลาสัมผัสเงาในตารางมาจากเกณฑ์ดาราศาสตร์ <a href="https://shamela.ws/book/8463/764">อัลมุฆนี</a> · <a href="https://sunnah.com/bukhari:1044">เศาะฮีห์อัลบุคอรี 1044</a></p>
  </details>`;
}

function phenomenonFaith(lesson) {
  if (!lesson.faith) return '';
  const [title,context]=lesson.faith;
  const verses=lesson.verses?.filter(([ref])=>ref!=='2:187') || [];
  return `<section class="reader-prose phen-lesson-section">
    <h4>ดาราศาสตร์อิสลาม · ${title}</h4>
    <p>${context}</p>
    ${verses.length ? renderCosmologyVerses(verses) : ''}
    ${lesson.verses?.some(([ref])=>ref==='2:187') ? `<figure class="reader-verse"><figcaption>ซูเราะฮ์อัล-บะเกาะเราะฮ์ <bdi lang="ar" dir="rtl">البقرة</bdi> · <a href="https://quran.com/2:187">2:187</a> · คำแปลศูนย์กษัตริย์ฟะฮัด</figcaption><blockquote class="reader-arabic" lang="ar" dir="rtl">${quranText(twilightVerse[0])}</blockquote><p>${quranText(twilightVerse[1])}</p></figure>` : ''}
    ${phenomenonPrayerPractice(lesson.practice)}
    ${lesson.hadith ? phenomenaEclipseHadith() : ''}
    <p class="reader-meta">ตัวบทและคำแปลอ้างอิงตามที่ระบุประกอบแต่ละรายการ บทอธิบายเรื่องการปฏิบัติในหน้านี้รอการตรวจเฉพาะทางจากผู้รู้ศาสนา</p>
  </section>`;
}

function renderExtendedPhenomenon(container,item) {
  const lesson=phenomenonLessons[item.id];
  const gallery=lesson.gallery || [];
  const related=PHENOMENA.filter(other=>other!==item&&other.categories.some(category=>item.categories.includes(category)))
    .sort((a,b)=>b.categories.filter(category=>item.categories.includes(category)).length-a.categories.filter(category=>item.categories.includes(category)).length)
    .slice(0,4);
  container.innerHTML=`<article class="phenomenon-page phen-article">
    <a class="reader-action phen-back" href="#phenomena">กลับไปที่ปรากฏการณ์ทั้งหมด</a>
    <header class="reader-prose phen-intro">
      <h3>${item.title}</h3>
      <p><span lang="en">${item.english}</span>${item.arabic ? ` · <bdi lang="ar" dir="rtl">${item.arabic}</bdi>` : ''}</p>
      <p>${item.summary}</p>
      ${gallery.length ? `<div class="phen-cover">${phenomenaImage(gallery[0],true)}</div>` : ''}
    </header>
    <section class="reader-prose phen-lesson-section">
      <h4>ทดลองในแบบจำลอง</h4>
      <p>ขนาดและระยะในฉากปรับเพื่อให้เห็นกลไก ผลที่อ้างวัน เวลา หรือพิกัดจริงระบุไว้ในคำอธิบาย ค่าที่มาจากตัวเลื่อนเหตุการณ์สมมติใช้สำหรับทดลอง</p>
      <div data-phen-simulation-host aria-busy="false">
        <button class="reader-action" type="button" data-load-lesson>เปิดแบบจำลอง ${item.title}</button>
      </div>
      ${item.id==='lunar-eclipse' ? lunarContactsMarkup() : ''}
    </section>
    <section class="reader-prose phen-lesson-section">
      <h4>ปรากฏการณ์นี้เกิดขึ้นได้อย่างไร</h4>
      ${lesson.mechanism.map(([title,body],index)=>`<details class="reader-disclosure"${index===0?' open':''}><summary><strong>${title}</strong></summary><p>${body}</p></details>`).join('')}
    </section>
    ${gallery.length>1 ? `<section class="reader-prose phen-lesson-section"><h4>ภาพถ่ายเปรียบเทียบ</h4><div class="phen-gallery">${gallery.slice(1).map(id=>phenomenaImage(id,true)).join('')}</div></section>` : ''}
    <section class="reader-prose phen-lesson-section"><h4>วิธีสังเกต</h4>
      ${item.id==='planetary-transit' ? `<aside class="phen-safety"><strong>ใช้แผ่นกรองที่หน้าช่องรับแสง</strong><p>กล้องโทรทรรศน์ กล้องสองตา และกล้องถ่ายภาพต้องใช้แผ่นกรองแสงอาทิตย์ที่ออกแบบมาสำหรับอุปกรณ์นั้น ติดด้านหน้าตลอดเหตุการณ์</p><a href="${eclipseSafety}">แนวทางความปลอดภัยในการดูดวงอาทิตย์ของ NASA</a></aside>` : ''}
      <p>${lesson.observe}</p>
      ${item.id==='lunar-phases' ? '<a class="reader-action" href="#hilal">เปิดเครื่องมือคาดการณ์หิลาล</a>' : ''}
    </section>
    ${phenomenonFaith(lesson)}
    <section class="reader-prose phen-lesson-section">
      <h4>แหล่งอ้างอิง</h4>
      <ul>${item.references.map(reference=>`<li><a href="${reference.url}#page=${Number(reference.pages.split('–')[0])+2}">สถาบันวิจัยดาราศาสตร์แห่งชาติ · คู่มือปรากฏการณ์ทางดาราศาสตร์ หน้า ${reference.pages}</a> (เลขหน้าพิมพ์)</li>`).join('')}
      ${lesson.sources.map(([label,url])=>`<li><a href="${url}">${label}</a></li>`).join('')}
      <li><a href="https://github.com/cosinekitty/astronomy">Astronomy Engine · สมการตำแหน่งและเวลาเหตุการณ์</a></li>
      ${phenomenaSurfaceSources()}
      </ul>
    </section>
    <section class="reader-prose phen-lesson-section"><h4>เรียนรู้ต่อ</h4><ul>
      ${related.map(other=>`<li><a href="#phenomena/${other.id}">${other.title}</a></li>`).join('')}
    </ul></section>
    ${gallery.length ? '<dialog class="phen-lightbox" aria-label="ภาพปรากฏการณ์แบบขยาย"><form method="dialog"><button class="reader-action" data-close-phen-photo>ปิดภาพ</button></form><div class="phen-lightbox-image"></div></dialog>' : ''}
  </article>`;
  if(gallery.length) phenomenaLightbox(container);
  bindLunarContacts(container);
  const host=container.querySelector('[data-phen-simulation-host]');
  const start=host.querySelector('[data-load-lesson]');
  let closing=false;
  host.addEventListener('phenomena-close',()=>{closing=true;},{once:true});
  start.addEventListener('click',async ()=>{
    start.disabled=true; host.setAttribute('aria-busy','true');
    try {
      const lab=await import('./phenomena-lab.mjs');
      if(closing||!host.isConnected) return;
      await lab.mountPhenomenaLab(host,item.id,THAI_PROVINCES);
      host.querySelector('[data-model-diagram]:not([hidden]), [data-model-stage]:not([hidden])')?.focus({preventScroll:true});
    } catch {
      if(closing||!host.isConnected) return;
      host.replaceChildren(start);
      start.disabled=false;
      start.textContent='โหลดแบบจำลองอีกครั้ง';
    } finally {
      host.setAttribute('aria-busy','false');
    }
  });
}

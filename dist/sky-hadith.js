const skyHadithSources = {
  bukhari: ['เศาะฮีห์อัลบุคอรี', 'เศาะฮีห์', 'https://sunnah.com/bukhari:'],
  muslim: ['เศาะฮีห์มุสลิม', 'เศาะฮีห์', 'https://sunnah.com/muslim:'],
  abudawud: ['สุนันอบีดาวูด', 'หะซัน ตามการจัดระดับของอัลอัลบานี', 'https://sunnah.com/abudawud:']
};

function skyHadith(collection, number, narrator, title, summary, quranTopic) {
  const [name, grade, prefix] = skyHadithSources[collection];
  return {title, narrator, grade, summary, source: [prefix + number, name + ' ' + number], quranTopic};
}

const skyHadithGroups = [
  {
    id: 'miracles', title: 'เมาะญีซาตและเหตุการณ์ของบรรดานบี',
    entries: [
      skyHadith('bukhari', '4864', 'อับดุลลอฮ์ อิบนุ มัสอูด',
        'การแยกของดวงจันทร์',
        'รายงานเล่าว่าในสมัยท่านนบีมุฮัมมัด ﷺ ดวงจันทร์แยกเป็นสองส่วน โดยเห็นแต่ละส่วนสัมพันธ์กับภูเขา ท่านนบีขอให้ผู้ที่อยู่ด้วยเป็นพยาน',
        'moon-split'),
      skyHadith('bukhari', '4867', 'อะนัส อิบนุ มาลิก',
        'รายงานของอะนัสเรื่องการแยกของดวงจันทร์',
        'ชาวมักกะฮ์ขอให้ท่านนบีมุฮัมมัด ﷺ แสดงสัญญาณ อะนัสรายงานว่าท่านแสดงให้เห็นดวงจันทร์แยกเป็นสองส่วน'),
      skyHadith('muslim', '162a', 'อะนัส อิบนุ มาลิก',
        'อิสรออ์และมิอ์รอจญ์',
        'ท่านนบีมุฮัมมัด ﷺ เล่าว่าท่านเดินทางด้วยอัลบุร็อกไปยังบัยตุลมักดิส ผูกพาหนะและละหมาดที่นั่น รายงานฉบับเดียวกันกล่าวต่อถึงการขึ้นสู่ชั้นฟ้ากับญิบรีล การพบศาสนทูตก่อนหน้า และการกำหนดให้ละหมาดห้าครั้งต่อวัน',
        'night-journey'),
      skyHadith('bukhari', '3124', 'อบูฮุร็อยเราะฮ์',
        'ดวงอาทิตย์ถูกยับยั้งสำหรับนบีท่านหนึ่ง',
        'ท่านนบีมุฮัมมัด ﷺ เล่าถึงนบีท่านหนึ่งที่ขอให้อัลลอฮ์ยับยั้งดวงอาทิตย์ในช่วงใกล้ตก รายงานนี้กล่าวถึงเหตุการณ์โดยไม่ออกชื่อของนบีท่านนั้น'),
      {
        title: 'รายงานที่ระบุชื่อนบียูชะอ์',
        narrator: 'อบูฮุร็อยเราะฮ์',
        grade: 'เศาะฮีห์ ตามที่สารานุกรม HadeethEnc ระบุ',
        summary: 'ในรายงานที่บันทึกโดยอิมามอะห์มัด ท่านนบีมุฮัมมัด ﷺ กล่าวถึงการยับยั้งดวงอาทิตย์จากการตกสำหรับยูชะอ์ขณะเดินทางไปยังบัยตุลมักดิส',
        source: ['https://hadeethenc.com/ar/browse/hadith/10998', 'มุสนัดอะห์มัด · HadeethEnc 10998']
      }
    ]
  },
  {
    id: 'eclipses', title: 'สุริยุปราคาและจันทรุปราคา',
    entries: [
      skyHadith('bukhari', '1043', 'อัลมุฆีเราะฮ์ อิบนุ ชุอ์บะฮ์',
        'สุริยุปราคาในวันที่อิบรอฮีมเสียชีวิต',
        'เมื่อผู้คนเชื่อมการเกิดสุริยุปราคากับการเสียชีวิตของอิบรอฮีม บุตรของท่านนบี ท่านนบีมุฮัมมัด ﷺ กล่าวว่าดวงอาทิตย์และดวงจันทร์ไม่เกิดอุปราคาเพราะการเกิดหรือการตายของบุคคล และให้ละหมาดและวิงวอนเมื่อเห็นอุปราคา'),
      skyHadith('bukhari', '1046', 'อาอิชะฮ์',
        'รายงานการละหมาดเมื่อเกิดสุริยุปราคา',
        'อาอิชะฮ์รายงานว่าท่านนบีมุฮัมมัด ﷺ ไปยังมัสยิดเมื่อเกิดสุริยุปราคา ผู้คนเข้าแถวละหมาดตาม รายงานบรรยายการอ่านอัลกุรอานและการรุกูอ์ระหว่างละหมาด')
    ]
  },
  {
    id: 'crescent', title: 'จันทร์เสี้ยวและการนับเดือน',
    entries: [
      skyHadith('bukhari', '1900', 'อับดุลลอฮ์ อิบนุ อุมัร',
        'การเริ่มและสิ้นสุดการถือศีลอดจากฮิลาล',
        'อิบนุ อุมัรรายงานคำสอนเรื่องเริ่มถือศีลอดเมื่อเห็นจันทร์เสี้ยวและสิ้นสุดเมื่อเห็นจันทร์เสี้ยวของเดือนถัดไป พร้อมคำแนะนำเมื่อท้องฟ้าปิด'),
      skyHadith('bukhari', '1909', 'อบูฮุร็อยเราะฮ์',
        'การนับเดือนชะอ์บานครบสามสิบวัน',
        'รายงานระบุให้เริ่มและสิ้นสุดการถือศีลอดตามการเห็นจันทร์เสี้ยว หากท้องฟ้าปิดจนไม่สามารถเห็นฮิลาลของเดือนเราะมะฎอนได้ ให้นับเดือนชะอ์บานครบสามสิบวัน'),
      skyHadith('muslim', '1087', 'กุร็อยบ์ รายงานการสนทนากับอับดุลลอฮ์ อิบนุ อับบาส',
        'การเห็นฮิลาลที่ชามและมะดีนะฮ์',
        'กุร็อยบ์เล่าว่าเขาเห็นจันทร์เสี้ยวคืนวันศุกร์ในแคว้นชาม อิบนุ อับบาสระบุว่าที่มะดีนะฮ์เห็นในคืนถัดมาและดำเนินตามการสังเกตของตน เรื่องนี้เป็นหลักฐานที่ถูกอภิปรายในประเด็นการเห็นฮิลาลต่างพื้นที่')
    ]
  },
  {
    id: 'time', title: 'รุ่งอรุณ ดวงอาทิตย์ตก และเวลาศาสนกิจ',
    entries: [
      skyHadith('muslim', '612a', 'อับดุลลอฮ์ อิบนุ อัมร์',
        'ปรากฏการณ์บนฟ้ากับช่วงเวลาละหมาด',
        'หะดีษบอกขอบเขตช่วงเวลาละหมาด โดยกล่าวถึงการเริ่มปรากฏของดวงอาทิตย์ สีของดวงอาทิตย์ และการเลือนหายของแสงสนธยา'),
      skyHadith('muslim', '1094c', 'สะมุเราะฮ์ อิบนุ ญุนดุบ',
        'แสงอรุณที่แผ่ตามแนวขอบฟ้า',
        'รายงานแยกแสงที่ยังไม่ใช่อรุณจริงออกจากแสงที่แผ่ในแนวนอน ใช้ประกอบการทำความเข้าใจการเริ่มเวลาถือศีลอด'),
      skyHadith('bukhari', '1918', 'อับดุลลอฮ์ อิบนุ อุมัร และอาอิชะฮ์',
        'การอะซานก่อนรุ่งอรุณและเมื่อรุ่งอรุณ',
        'รายงานกล่าวถึงบิลาลที่อะซานขณะยังเป็นกลางคืน และอิบนุ อุมมิมักตูมที่อะซานเมื่อเข้าสู่รุ่งอรุณ'),
      skyHadith('bukhari', '1954', 'อุมัร อิบนุ อัลค็อฏฏอบ',
        'ดวงอาทิตย์ตกกับเวลาละศีลอด',
        'รายงานระบุว่าเมื่อกลางคืนเข้ามา กลางวันผ่านไป และดวงอาทิตย์ตก ผู้ถือศีลอดจึงละศีลอด')
    ]
  },
  {
    id: 'qibla', title: 'กิบลัตและทิศทาง',
    entries: [
      skyHadith('bukhari', '399', 'อัลบะรออ์ อิบนุ อาซิบ',
        'การเปลี่ยนทิศกิบลัตสู่กะอ์บะฮ์',
        'รายงานกล่าวถึงช่วงที่ท่านนบีละหมาดหันไปทางบัยตุลมักดิสและการเปลี่ยนให้หันไปยังกะอ์บะฮ์หลังมีวะฮีย์',
        'qibla'),
      skyHadith('bukhari', '403', 'อับดุลลอฮ์ อิบนุ อุมัร',
        'การหันไปยังกะอ์บะฮ์ที่กุบาอ์',
        'ผู้ที่กำลังละหมาดศุบฮ์ที่กุบาอ์ได้รับข่าวเรื่องทิศกิบลัตใหม่และหันไปทางกะอ์บะฮ์ระหว่างละหมาด')
    ]
  },
  {
    id: 'stars', title: 'ดวงดาว โหราศาสตร์ และความเชื่อเกี่ยวกับฝน',
    entries: [
      skyHadith('abudawud', '3905', 'อับดุลลอฮ์ อิบนุ อับบาส',
        'คำเตือนเรื่องโหราศาสตร์',
        'รายงานเชื่อมการเรียนโหราศาสตร์กับไสยศาสตร์ ข้อความในที่นี้อยู่ในบริบทของการทำนายด้วยดวงดาว'),
      skyHadith('muslim', '71', 'ซัยด์ อิบนุ คอลิด อัลญุฮะนี',
        'การอ้างว่าดาวทำให้ฝนตก',
        'หลังฝนตกที่หุดัยบียะฮ์ ท่านนบีกล่าวถึงคนที่ขอบคุณอัลลอฮ์สำหรับฝนและคนที่อ้างว่าฝนมาจากดาวดวงหนึ่ง รายงานกล่าวถึงการอ้างอำนาจของดวงดาวในความเชื่อ')
    ]
  }
];


function renderSkyArabicText(kind, text, url, sourceLabel) {
  return `<figure class="sky-arabic-source" data-sky-text="${kind}">
    <blockquote class="reader-arabic" lang="ar" dir="rtl">${escapeHtmlStr(text)}</blockquote>
    <figcaption class="reader-meta"><a href="${url}">${sourceLabel}</a></figcaption>
  </figure>`;
}

const skyQuranTopics = [
  {id: 'moon-split', title: 'การแยกของดวงจันทร์', ayat: ['54:1', '54:2']},
  {id: 'night-journey', title: 'การเดินทางยามกลางคืน', ayat: ['17:1']},
  {id: 'qibla', title: 'การเปลี่ยนทิศกิบลัต', ayat: ['2:144']},
  {id: 'yusuf', title: 'นบียูสุฟกับนิมิตเรื่องดวงดาว', ayat: ['12:4', '12:100']},
  {id: 'ibrahim', title: 'นบีอิบรอฮีมกับการพิจารณาดวงดาว', ayat: ['6:75', '6:76', '6:77', '6:78', '6:79']}
];

const skySurahNames = {
  2: 'อัลบะเกาะเราะฮ์',
  6: 'อัลอันอาม',
  12: 'ยูสุฟ',
  17: 'อัลอิสรออ์',
  54: 'อัลเกาะมัร'
};

function renderSkyQuranVerse(ref) {
  const surahName = skySurahNames[ref.split(':')[0]];
  const url = 'https://quran.com/' + ref.replace(':', '/');
  return `<section class="sky-quran-verse">
    <h4>ซูเราะฮ์${surahName} <bdi>${ref}</bdi></h4>
    ${renderSkyArabicText('quran', skyHadithQuranArabic[ref], url, 'ตัวบทอัลกุรอาน · Quran.com')}
    <h5>คำแปลความหมายภาษาไทย</h5>
    <p lang="th">${escapeHtmlStr(skyQuranThai[ref])}</p>
    <p class="reader-meta"><a href="${url}?translations=51">คำแปลฉบับศูนย์กษัตริย์ฟะฮัด · Quran.com</a></p>
  </section>`;
}

function renderSkyHadithFull(entry) {
  const [url, label] = entry.source;
  const translation = skyHadithThai[url];
  const reference = skyHadithThaiReferences[url];
  return `<details class="reader-disclosure reader-section" data-sky-full>
    <summary><strong>อ่านหะดีษฉบับเต็ม</strong></summary>
    <div class="reader-entry">
      <h4>ตัวบทภาษาอาหรับ</h4>
      ${renderSkyArabicText('hadith', skyHadithArabic[url], url, label)}
      <h4>คำแปลภาษาไทย</h4>
      ${translation ? `
        ${translation.scope ? `<p class="reader-meta">${translation.scope}</p>` : ''}
        <blockquote class="sky-thai-text" lang="th">${escapeHtmlStr(translation.text)}</blockquote>
        <p class="reader-meta"><a href="${translation.url}">${translation.credit}</a></p>`
      : '<p class="reader-meta">ยังไม่มีคำแปลไทยที่ตรวจสอบแหล่งเผยแพร่ได้สำหรับรายงานนี้</p>'}
      ${reference ? `<p class="reader-meta">${reference.scope} · <a href="${reference.url}">${reference.credit}</a></p>` : ''}
    </div>
  </details>`;
}

function renderSkyHadithModal(container) {
  const directoryLabels = {hadith: 'หะดีษ', quran: 'อัลกุรอาน'};
  const hadithEntries = skyHadithGroups.flatMap(group => group.entries);
  const choice = (id, title) => `<button type="button" class="scholar-choice" data-sky-choice="${id}"><strong>${title}</strong></button>`;

  function showDirectory(kind, focusId) {
    container.innerHTML = `
      <div class="reader-controls" role="group" aria-label="ประเภทตัวบท">
        ${Object.entries(directoryLabels).map(([id, label]) => `
          <button type="button" class="reader-action" data-sky-directory="${id}" aria-pressed="${kind === id}">${label}</button>`).join('')}
      </div>
      ${kind === 'hadith' ? skyHadithGroups.map(group => `
        <section class="reader-section">
          <h3>${group.title}</h3>
          <div class="scholar-directory">
            ${group.entries.map(entry => choice(hadithEntries.indexOf(entry), entry.title)).join('')}
          </div>
        </section>`).join('') : `
        <section class="reader-section">
          <h3>เลือกเรื่องจากอัลกุรอาน</h3>
          <div class="scholar-directory">${skyQuranTopics.map(entry => choice(entry.id, entry.title)).join('')}</div>
        </section>`}`;
    for (const button of container.querySelectorAll('[data-sky-directory]')) {
      button.addEventListener('click', () => {
        showDirectory(button.dataset.skyDirectory);
        container.querySelector('[aria-pressed="true"]').focus();
      });
    }
    for (const button of container.querySelectorAll('[data-sky-choice]')) {
      const id = button.dataset.skyChoice;
      button.addEventListener('click', () => {
        if (kind === 'hadith') showHadith(id);
        else showQuran(id);
      });
    }
    if (focusId != null) container.querySelector(`[data-sky-choice="${focusId}"]`)?.focus();
  }

  function showReader(kind, entry, content, goBack) {
    container.innerHTML = `
      <button type="button" class="reader-action" data-sky-back>${goBack.label}</button>
      <article class="reader-prose reader-section" data-sky-reader="${kind}">
        <p class="reader-meta">${directoryLabels[kind]}</p>
        <h3 tabindex="-1">${entry.title}</h3>
        ${content}
      </article>`;
    container.querySelector('[data-sky-back]').addEventListener('click', goBack.action);
    container.scrollTop = 0;
    container.querySelector('article h3').focus({preventScroll: true});
  }

  function showHadith(id) {
    const entry = hadithEntries[id];
    const [url, label] = entry.source;
    showReader('hadith', entry, `
      <dl class="reader-facts">
        <div><dt>ผู้รายงาน</dt><dd>${entry.narrator}</dd></div>
        <div><dt>ระดับหะดีษ</dt><dd>${entry.grade}</dd></div>
      </dl>
      <h4>สรุปใจความภาษาไทย</h4>
      <p>${entry.summary}</p>
      <p class="reader-meta"><a href="${url}">${label}</a></p>
      ${renderSkyHadithFull(entry)}
      ${entry.quranTopic ? '<button type="button" class="reader-action" data-sky-related>อ่านอายัตที่เกี่ยวข้อง</button>' : ''}`, {
      label: 'กลับไปที่รายชื่อหะดีษ',
      action: () => showDirectory('hadith', id)
    });
    container.querySelector('[data-sky-related]')?.addEventListener('click', () => showQuran(entry.quranTopic, id));
  }

  function showQuran(id, fromHadith) {
    const entry = skyQuranTopics.find(topic => topic.id === id);
    showReader('quran', entry, entry.ayat.map(renderSkyQuranVerse).join(''), {
      label: fromHadith == null ? 'กลับไปที่รายชื่ออัลกุรอาน' : 'กลับไปที่หะดีษ',
      action: () => {
        if (fromHadith == null) showDirectory('quran', id);
        else {
          showHadith(fromHadith);
          container.querySelector('[data-sky-related]').focus();
        }
      }
    });
  }

  showDirectory('hadith');
}

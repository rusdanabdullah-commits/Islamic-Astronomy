const skyHadithSources = {
  bukhari: ['เศาะฮีห์อัลบุคอรี', 'เศาะฮีห์', 'https://sunnah.com/bukhari:'],
  muslim: ['เศาะฮีห์มุสลิม', 'เศาะฮีห์', 'https://sunnah.com/muslim:'],
  abudawud: ['สุนันอบีดาวูด', 'หะซัน ตามการจัดระดับของอัลอัลบานี', 'https://sunnah.com/abudawud:']
};

function skyHadith(collection, number, narrator, title, ayat = []) {
  const [name, grade, prefix] = skyHadithSources[collection];
  return {title, narrator, grade, source: [prefix + number, name + ' ' + number], ayat};
}

const skyHadithTopics = [
  {
    id: 'miracles', title: 'เมาะญีซาตและเหตุการณ์ของบรรดานบี',
    entries: [
      skyHadith('bukhari', '4864', 'อับดุลลอฮ์ อิบนุ มัสอูด',
        'การแยกของดวงจันทร์',
        ['54:1', '54:2']),
      skyHadith('bukhari', '4867', 'อะนัส อิบนุ มาลิก',
        'รายงานของอะนัสเรื่องการแยกของดวงจันทร์'),
      skyHadith('muslim', '162a', 'อะนัส อิบนุ มาลิก',
        'อิสรออ์และมิอ์รอจญ์',
        ['17:1']),
      skyHadith('bukhari', '3124', 'อบูฮุร็อยเราะฮ์',
        'ดวงอาทิตย์ถูกยับยั้งสำหรับนบีท่านหนึ่ง'),
      {
        title: 'รายงานที่ระบุชื่อนบียูชะอ์',
        narrator: 'อบูฮุร็อยเราะฮ์',
        grade: 'เศาะฮีห์ ตามที่สารานุกรม HadeethEnc ระบุ',
        source: ['https://hadeethenc.com/ar/browse/hadith/10998', 'มุสนัดอะห์มัด · HadeethEnc 10998']
      }
    ]
  },
  {
    id: 'quran', title: 'ท้องฟ้าในเรื่องเล่าของนบีจากอัลกุรอาน',
    entries: [
      {
        title: 'นบียูสุฟกับนิมิตเรื่องดวงดาว',
        ayat: ['12:4', '12:100']
      },
      {
        title: 'นบีอิบรอฮีมกับการพิจารณาดวงดาว',
        ayat: ['6:75', '6:76', '6:77', '6:78', '6:79']
      }
    ]
  },
  {
    id: 'eclipses', title: 'สุริยุปราคาและจันทรุปราคา',
    entries: [
      skyHadith('bukhari', '1043', 'อัลมุฆีเราะฮ์ อิบนุ ชุอ์บะฮ์',
        'สุริยุปราคาในวันที่อิบรอฮีมเสียชีวิต'),
      skyHadith('bukhari', '1046', 'อาอิชะฮ์',
        'รายงานการละหมาดเมื่อเกิดสุริยุปราคา')
    ],
    chapters: [['https://sunnah.com/bukhari/16', 'อ่านเพิ่มเติมทั้งหมวดอุปราคาในเศาะฮีห์อัลบุคอรี']]
  },
  {
    id: 'crescent', title: 'จันทร์เสี้ยวและการนับเดือน',
    entries: [
      skyHadith('bukhari', '1900', 'อับดุลลอฮ์ อิบนุ อุมัร',
        'การเริ่มและสิ้นสุดการถือศีลอดจากฮิลาล'),
      skyHadith('bukhari', '1909', 'อบูฮุร็อยเราะฮ์',
        'การนับเดือนชะอ์บานครบสามสิบวัน'),
      skyHadith('muslim', '1087', 'กุร็อยบ์ รายงานการสนทนากับอับดุลลอฮ์ อิบนุ อับบาส',
        'การเห็นฮิลาลที่ชามและมะดีนะฮ์')
    ],
    chapters: [['https://sunnah.com/bukhari/30','หมวดการถือศีลอดในเศาะฮีห์อัลบุคอรี'], ['https://sunnah.com/muslim/13','หมวดการถือศีลอดในเศาะฮีห์มุสลิม']]
  },
  {
    id: 'time', title: 'รุ่งอรุณ ดวงอาทิตย์ตก และเวลาศาสนกิจ',
    entries: [
      skyHadith('muslim', '612a', 'อับดุลลอฮ์ อิบนุ อัมร์',
        'ปรากฏการณ์บนฟ้ากับช่วงเวลาละหมาด'),
      skyHadith('muslim', '1094c', 'สะมุเราะฮ์ อิบนุ ญุนดุบ',
        'แสงอรุณที่แผ่ตามแนวขอบฟ้า'),
      skyHadith('bukhari', '1918', 'อับดุลลอฮ์ อิบนุ อุมัร และอาอิชะฮ์',
        'การอะซานก่อนรุ่งอรุณและเมื่อรุ่งอรุณ'),
      skyHadith('bukhari', '1954', 'อุมัร อิบนุ อัลค็อฏฏอบ',
        'ดวงอาทิตย์ตกกับเวลาละศีลอด')
    ],
    chapters: [['https://sunnah.com/muslim/5', 'อ่านเพิ่มเติมทั้งหมวดมัสยิดและสถานที่ละหมาด']]
  },
  {
    id: 'qibla', title: 'กิบลัตและทิศทาง',
    entries: [
      skyHadith('bukhari', '399', 'อัลบะรออ์ อิบนุ อาซิบ',
        'การเปลี่ยนทิศกิบลัตสู่กะอ์บะฮ์',
        ['2:144']),
      skyHadith('bukhari', '403', 'อับดุลลอฮ์ อิบนุ อุมัร',
        'การหันไปยังกะอ์บะฮ์ที่กุบาอ์')
    ]
  },
  {
    id: 'stars', title: 'ดวงดาว โหราศาสตร์ และความเชื่อเกี่ยวกับฝน',
    entries: [
      skyHadith('abudawud', '3905', 'อับดุลลอฮ์ อิบนุ อับบาส',
        'คำเตือนเรื่องโหราศาสตร์'),
      skyHadith('muslim', '71', 'ซัยด์ อิบนุ คอลิด อัลญุฮะนี',
        'การอ้างว่าดาวทำให้ฝนตก')
    ]
  }
];

function renderSkyArabicText(kind, text, url, sourceLabel) {
  return `<figure class="sky-arabic-source" data-sky-text="${kind}">
    <blockquote class="reader-arabic" lang="ar" dir="rtl">${escapeHtmlStr(text)}</blockquote>
    <figcaption class="reader-meta"><a href="${url}">${sourceLabel}</a></figcaption>
  </figure>`;
}

function renderSkyHadithModal(container) {
  container.innerHTML = `
    <section class="reader-prose reader-intro">
      <p>เริ่มจากรายงานที่ตรวจสอบแหล่งอ้างอิงได้และเกี่ยวข้องโดยตรงกับฟากฟ้า ปรากฏการณ์ที่ใช้กำหนดศาสนกิจ หรือเหตุการณ์ของบรรดานบี</p>
      <p class="reader-meta">เลือกหัวข้อเพื่ออ่านตัวบทอาหรับเต็มตามฉบับที่แหล่งอ้างอิงเผยแพร่ ระดับหะดีษระบุตามชุดบันทึกหรือผู้จัดระดับที่แจ้งไว้</p>
    </section>
    <div class="reader-controls">
      <label for="skyHadithTopic">เลือกหมวด</label>
      <select id="skyHadithTopic">
        <option value="all">ทุกหมวด</option>
        ${skyHadithTopics.map(topic => `<option value="${topic.id}">${topic.title}</option>`).join('')}
      </select>
    </div>
    <div id="skyHadithTopics">
      ${skyHadithTopics.map(topic => `
        <section class="reader-prose reader-section" data-sky-hadith-topic="${topic.id}">
          <h3>${topic.title}</h3>
          ${topic.entries.map(entry => `
            <details class="reader-disclosure">
              <summary><strong>${entry.title}</strong></summary>
              <div class="reader-entry">
                ${entry.narrator ? `<dl class="reader-facts">
                  <div><dt>ผู้รายงาน</dt><dd>${entry.narrator}</dd></div>
                  <div><dt>ระดับหะดีษ</dt><dd>${entry.grade}</dd></div>
                </dl>` : ''}
                ${entry.source ? renderSkyArabicText('hadith', skyHadithArabic[entry.source[0]], ...entry.source) : ''}
                ${(entry.ayat ?? []).map(ref => renderSkyArabicText('quran', skyHadithQuranArabic[ref],
                  'https://quran.com/' + ref.replace(':', '/'), 'อัลกุรอาน ' + ref + ' · Quran.com')).join('')}
              </div>
            </details>`).join('')}
          ${(topic.chapters ?? []).map(([url,label]) => `<p><a href="${url}">${label}</a></p>`).join('')}
        </section>`).join('')}
    </div>`;

  const select = container.querySelector('#skyHadithTopic');
  select.addEventListener('change', () => {
    for (const section of container.querySelectorAll('[data-sky-hadith-topic]')) {
      section.hidden = select.value !== 'all' && section.dataset.skyHadithTopic !== select.value;
    }
  });
}

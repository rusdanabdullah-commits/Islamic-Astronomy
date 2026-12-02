const quranPageSize = 24;

function quranVerseLink(ref) {
  return `https://quran.com/${ref.replace(':', '/')}?translations=51`;
}

function thaiTafsirLink(ref) {
  const [surah, ayah] = ref.split(':');
  return `https://quranenc.com/th/browse/thai_mokhtasar/${surah}/${ayah}#ayah_${ayah}`;
}

function quranText(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function renderQuranModal(container) {
  container.innerHTML = `
    <section class="reader-prose reader-intro">
      <p class="reader-arabic" lang="ar" dir="rtl">السماء في القرآن الكريم</p>
      <p>คลังอายัตเกี่ยวกับฟากฟ้า ดวงดาว ดวงอาทิตย์ ดวงจันทร์ และปรากฏการณ์บนฟ้า คัดจากคำหลักภาษาอาหรับในคลังศัพท์และเพิ่มอายัตบริบทที่เกี่ยวข้อง บางอายัตใช้ภาพเปรียบหรือกล่าวถึงนิมิต ควรอ่านพร้อมบริบทของซูเราะฮ์</p>
      <p class="reader-meta">คำแปลไทยจากศูนย์กษัตริย์ฟะฮัดตามที่เผยแพร่บน Quran.com ทุกอายัตมีลิงก์อ่านตัฟซีรอัลมุคตะศอรฉบับไทยที่เผยแพร่บน QuranEnc</p>
    </section>
    <div class="reader-controls">
      <label for="verseTopic">เลือกหัวข้อ</label>
      <select id="verseTopic">
        <option value="all">ทุกหัวข้อ</option>
        ${QURAN_SKY_TOPICS.map((topic, index) => `<option value="${index}">${topic}</option>`).join('')}
      </select>
      <label for="verseSearch">ค้นหาอายัต</label>
      <input type="search" id="verseSearch" placeholder="เช่น 6:97 หรือ ดวงดาว">
    </div>
    <p id="verseCount" class="reader-meta" role="status"></p>
    <div id="verseReader" class="reader-prose"></div>
    <button type="button" id="verseMore" class="reader-action">แสดงอายัตเพิ่มเติม</button>`;

  const topic = container.querySelector('#verseTopic');
  const search = container.querySelector('#verseSearch');
  const list = container.querySelector('#verseReader');
  const more = container.querySelector('#verseMore');
  const count = container.querySelector('#verseCount');
  let matches = [];
  let shown = 0;

  function appendPage() {
    const rows = matches.slice(shown, shown + quranPageSize);
    const anchor = shown ? rows[0]?.[0] : null;
    list.insertAdjacentHTML('beforeend', rows.map(renderQuranVerse).join(''));
    shown += rows.length;
    more.hidden = shown >= matches.length;
    count.textContent = `แสดง ${shown} จาก ${matches.length} อายัตที่ตรงกับตัวกรอง`;
    if (anchor) document.getElementById('ayah-' + anchor).focus();
  }

  function filter() {
    const query = search.value.trim().replace(/[٠-٩๐-๙]/g, digit => {
      const code = digit.charCodeAt(0);
      return String(code >= 0x0e50 ? code - 0x0e50 : code - 0x0660);
    });
    const arabicQuery = normalizeQuranArabic(query);
    matches = QURAN_SKY_VERSES.filter(([ref, tags, arabic, thai]) =>
      (topic.value === 'all' || tags.includes(Number(topic.value))) &&
      (!query || ref.includes(query) || thai.includes(query) ||
        (arabicQuery && normalizeQuranArabic(arabic).includes(arabicQuery))));
    shown = 0;
    list.replaceChildren();
    if (!matches.length) list.textContent = 'ไม่พบอายัต ลองเปลี่ยนคำค้นหรือหัวข้อ';
    appendPage();
  }

  topic.addEventListener('change', filter);
  search.addEventListener('input', filter);
  more.addEventListener('click', appendPage);
  filter();
}

function normalizeQuranArabic(value) {
  return value.replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/g, '')
    .replace(/[ٱأإآ]/g, 'ا');
}

function renderQuranVerse([ref, tags, arabic, thai]) {
  return `<article class="reader-verse quran-ayah" id="ayah-${ref}" tabindex="-1">
    <h3><a href="${quranVerseLink(ref)}">อัลกุรอาน ${ref}</a></h3>
    <p class="reader-meta">${tags.map(index => QURAN_SKY_TOPICS[index]).join(' · ')}</p>
    <blockquote lang="ar" dir="rtl">${quranText(arabic)}</blockquote>
    <p>${quranText(thai)}</p>
    <p class="quran-tafsir-source">
      <a class="reader-action" href="${thaiTafsirLink(ref)}">อ่านตัฟซีรอัลมุคตะศอร ฉบับไทย</a>
      <span class="reader-meta">อรรถาธิบายฉบับย่อจาก Tafsir Center for Quranic Studies เผยแพร่บน QuranEnc</span>
    </p>
  </article>`;
}

const NARIT_PHENOMENA_BOOK = 'https://www.stkc.go.th/sites/default/files/ebook/1689745362.pdf';
const PHENOMENON_CATEGORIES = {
  solar: 'ดวงอาทิตย์และโลก', lunar: 'ดวงจันทร์', shadows: 'อุปราคาและการบัง',
  planetary: 'ดาวเคราะห์และวัตถุท้องฟ้า', atmosphere: 'บรรยากาศโลก', gravity: 'แรงโน้มถ่วง', islamic: 'ดาราศาสตร์อิสลาม',
};

const eclipseMedia = {
  total: ['total.webp', 'เต็มดวงและโคโรนา · Cleveland, Ohio · 8 เม.ย. 2024', 'NASA/Jordan Salkin', 'GRC-2024-C-02639'],
  annular: ['annular.webp', 'วงแหวน · 20 พ.ค. 2012', 'NASA/Bill Dunford', 'https://science.nasa.gov/eclipses/future-eclipses/eclipse-2023/what-to-expect/'],
  partial: ['partial.webp', 'บางส่วน · New Orleans · 8 เม.ย. 2024', 'NASA/Michael DeMocker', 'MAF_20240408_NOLAeclipse02'],
  beads: ['beads.webp', 'ลูกปัดเบลี · Madras, Oregon · 21 ส.ค. 2017', 'NASA/Aubrey Gemignani', 'NHQ201708210101'],
  hybrid: ['hybrid.webp', 'เงาคราสผสมจากดาวเทียม Terra · แอฟริกาตะวันตก · 3 พ.ย. 2013, 11:45 UTC', 'NASA/GSFC/Jeff Schmaltz/MODIS Land Rapid Response Team', 'GSFC_20171208_Archive_e001356'],
  diamond: ['diamond.webp', 'วงแหวนเพชร · Madras, Oregon · 21 ส.ค. 2017', 'NASA/Aubrey Gemignani', 'NHQ201708210102'],
};

const PHENOMENA = [
  ['solar-eclipse', 'สุริยุปราคา', 'Solar Eclipse', 'كسوف الشمس', ['shadows','solar','islamic'], 'เมื่อดวงจันทร์เดินผ่านหน้าดวงอาทิตย์ และเงาพาดผ่านบางส่วนของโลก', '4–9'],
  ['lunar-eclipse', 'จันทรุปราคา', 'Lunar Eclipse', 'خسوف القمر', ['shadows','lunar','islamic'], 'ติดตามดวงจันทร์ขณะเคลื่อนผ่านเงาของโลก', '20–23'],
  ['analemma', 'แอนาเล็มมา', 'Analemma', '', ['solar','islamic'], 'ทำไมถ่ายดวงอาทิตย์เวลาเดิมตลอดปีจึงได้รูปคล้ายเลขแปด', '10–11'],
  ['seasons', 'ฤดูกาล', 'Seasons', 'الفصول', ['solar','islamic'], 'จากแกนโลกเอียงสู่วิษุวัตและอายันทั้งสี่ช่วง', '12–15'],
  ['solar-zenith', 'ดวงอาทิตย์ตั้งฉากเหนือศีรษะ', 'Solar Zenith Passage', '', ['solar'], 'สำรวจวันที่แท่งตั้งตรงเกือบไม่มีเงาที่เที่ยงจริง', '16–19'],
  ['sun-over-kaaba', 'ดวงอาทิตย์ตั้งฉากเหนือกะอ์บะฮ์', 'Sun Over the Kaaba · Rashdul Qiblah', 'تعامد الشمس على الكعبة', ['solar','islamic'], 'ใช้แนวตรงข้ามเงาเพื่อตรวจทิศกิบลัตเมื่อดวงอาทิตย์อยู่เหนือกะอ์บะฮ์', ''],
  ['occultation', 'การบังกันของวัตถุท้องฟ้า', 'Occultation', 'احتجاب', ['shadows','planetary'], 'วัตถุใกล้เคลื่อนมาบังวัตถุที่อยู่ไกลกว่าในแนวสายตา', '62–63'],
  ['planetary-transit', 'ดาวเคราะห์ผ่านหน้าดวงอาทิตย์', 'Planetary Transit', 'عبور', ['shadows','planetary'], 'ดาวพุธหรือดาวศุกร์ปรากฏเป็นจุดมืดบนจานดวงอาทิตย์', '64–65'],
  ['lunar-phases', 'เฟสของดวงจันทร์', 'Lunar Phases', 'أطوار القمر', ['lunar','islamic'], 'ดูส่วนสว่างของดวงจันทร์เปลี่ยนตามตำแหน่งเทียบกับโลกและดวงอาทิตย์', '24–25'],
  ['earthshine', 'แสงโลก', 'Earthshine', '', ['lunar'], 'แสงสะท้อนจากโลกทำให้มองเห็นส่วนมืดของจันทร์เสี้ยวจาง ๆ', '26–29'],
  ['full-moon-distance', 'ดวงจันทร์เต็มดวงใกล้และไกลโลกที่สุดในรอบปี', 'Closest and Farthest Full Moon', '', ['lunar'], 'เทียบระยะทางและขนาดปรากฏจากวงโคจรที่ไม่เป็นวงกลม', '30–33'],
  ['tides', 'น้ำขึ้น–น้ำลง', 'Tides', 'المد والجزر', ['gravity','lunar'], 'เปรียบเทียบแรงไทดัลของดวงจันทร์และดวงอาทิตย์', '34–35'],
  ['aurora', 'ออโรรา', 'Aurora', 'الشفق القطبي', ['atmosphere'], 'อนุภาคมีประจุ สนามแม่เหล็กโลก และแสงเหนือ–แสงใต้', '36–39'],
  ['halo', 'ทรงกลด', 'Halo', 'هالة', ['atmosphere'], 'ผลึกน้ำแข็งหักเหแสงจนเกิดวงรอบดวงอาทิตย์หรือดวงจันทร์', '40–43'],
  ['twilight', 'แสงสนธยา', 'Twilight', 'الشفق', ['atmosphere','solar','islamic'], 'ดูว่าท้องฟ้ายังสว่างได้อย่างไรขณะดวงอาทิตย์อยู่ใต้ขอบฟ้า', '44–47'],
  ['meteor-shower', 'ฝนดาวตก', 'Meteor Shower', 'زخة شهب', ['planetary','atmosphere'], 'เมื่อโลกผ่านแนวเศษอนุภาค จุดกระจายดาวตกช่วยบอกทิศทาง', '54–57'],
  ['conjunction', 'การร่วมทิศ', 'Conjunction', 'اقتران', ['planetary'], 'วัตถุท้องฟ้าปรากฏใกล้กันในแนวสายตา แม้ห่างกันมากในอวกาศ', '58–59'],
  ['opposition', 'ดาวเคราะห์อยู่ในตำแหน่งตรงข้ามกับดวงอาทิตย์', 'Planetary Opposition', 'تقابل', ['planetary'], 'เรียนรู้เรขาคณิตของโลกกับดาวเคราะห์วงนอกในคืนที่อยู่ตรงข้ามดวงอาทิตย์', '60–61'],
  ['venus-brilliancy', 'ดาวศุกร์สว่างที่สุดในรอบปี', 'Greatest Brilliancy of Venus', '', ['planetary'], 'ขนาดปรากฏและส่วนสว่างมีผลต่อความสว่างร่วมกัน', '66–69'],
].map(([id, title, english, arabic, categories, summary, pages]) => ({
  id, slug: id, title, english, arabic, categories, summary,
  status: id === 'solar-eclipse' ? 'ready' : 'planned',
  references: pages ? [{url: NARIT_PHENOMENA_BOOK, pages}] : [],
  ...(id === 'solar-eclipse' && {simulation: 'solar-eclipse.mjs', gallery: Object.keys(eclipseMedia), related: ['lunar-eclipse','planetary-transit','occultation'], updated: '2026-12-10'}),
}));

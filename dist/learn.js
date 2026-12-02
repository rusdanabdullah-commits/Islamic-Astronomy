const learningActivities = {
  history: {
    title: 'ถ้ายังไม่มี GPS เราจะหาทิศจากท้องฟ้าได้อย่างไร?',
    intro: 'ลองเริ่มจากผลงานของคนหนึ่งคน แล้วเปิดประวัติฉบับเต็มเมื่ออยากรู้ต่อ',
    render(section) {
      section.insertAdjacentHTML('beforeend', `<div class="learn-timeline">
        <div class="learn-choices" aria-label="เลือกนักดาราศาสตร์">
          ${ISLAMIC_SCHOLARS_DETAILED.map((person, index) => `<button type="button" data-person="${index}" aria-pressed="false">${person.name.match(/\(([^()]*)\)$/)?.[1] || person.name}</button>`).join('')}
        </div>
        <div class="learn-answer" aria-live="polite"></div>
        <button type="button" class="learn-secondary" data-open-person>อ่านประวัติและผลงาน</button>
      </div>`);
      section.insertAdjacentHTML('beforeend', `<figure class="learn-artifact">
        <img src="learn-astrolabe.webp" alt="แอสโทรเลบทองเหลือง มีวงแหวนและเส้นสลักสำหรับอ่านตำแหน่งวัตถุท้องฟ้า">
        <figcaption><a href="https://www.islam.museum/en/object/astrolabe-umar-ibn-yusuf/">แอสโทรเลบของอุมัร อิบนุ ยูซุฟ · ภาพ The Met, CC0</a></figcaption>
      </figure>`);
      let selected = 0;
      const choose = index => {
        selected = index;
        const person = ISLAMIC_SCHOLARS_DETAILED[index];
        section.querySelectorAll('[data-person]').forEach(button => {
          button.setAttribute('aria-pressed', String(Number(button.dataset.person) === index));
        });
        section.querySelector('.learn-answer').innerHTML =
          `<p class="learn-caption">${person.era}</p><h4>${person.name}</h4><p>${person.importance[0]}</p>${scholarVisual(person.id)}`;
      };
      section.querySelectorAll('[data-person]').forEach(button => {
        button.addEventListener('click', () => choose(Number(button.dataset.person)));
      });
      section.querySelector('[data-open-person]').addEventListener('click', () => {
        const entry = section.parentElement.querySelectorAll('.scholar-index details')[selected];
        revealLearningTarget(entry);
      });
      choose(0);
    }
  },
  quran: {
    title: 'คืนนี้อยากเริ่มจากจันทร์เสี้ยวหรือวงโคจร?',
    intro: 'เลือกภาพที่นึกถึง แล้วเปิดอ่านอายัตภาษาอาหรับพร้อมคำแปลไทยและตัฟซีร',
    render(section) {
      const topics = [
        ['จันทร์เสี้ยว', '2:189', 1],
        ['ดวงอาทิตย์และวงโคจร', '21:33', 2],
        ['กลางวันกับกลางคืน', '39:5', 3]
      ];
      section.insertAdjacentHTML('beforeend', `<div class="learn-choices" aria-label="เลือกหัวข้ออ่าน">
        ${topics.map(([label], i) => `<button type="button" data-verse-pick="${i}" aria-pressed="false">${label}</button>`).join('')}
      </div><div class="learn-answer learn-ayah" aria-live="polite"></div>`);
      const choose = index => {
        const [, key, topic] = topics[index];
        const [ref, , arabic, thai] = QURAN_SKY_VERSES.find(verse => verse[0] === key);
        section.querySelectorAll('[data-verse-pick]').forEach(button => {
          button.setAttribute('aria-pressed', String(Number(button.dataset.versePick) === index));
        });
        section.querySelector('.learn-ayah').innerHTML = `<p class="learn-caption"><a href="${quranVerseLink(ref)}">อัลกุรอาน ${ref}</a></p><blockquote lang="ar" dir="rtl">${quranText(arabic)}</blockquote><p>${quranText(thai)}</p><p><a class="reader-action" href="${thaiTafsirLink(ref)}">อ่านตัฟซีรอัลมุคตะศอร ฉบับไทย</a></p>`;
        const select = document.getElementById('verseTopic');
        select.value = String(topic);
        select.dispatchEvent(new Event('change'));
      };
      section.querySelectorAll('[data-verse-pick]').forEach(button => {
        button.addEventListener('click', () => choose(Number(button.dataset.versePick)));
      });
    }
  },
  stars88: {
    title: 'ดาวสามดวงเรียงกันเป็นเข็มขัด อยู่ในกลุ่มดาวอะไร?',
    intro: 'ลองทาย แล้วใช้ชื่อไทย อังกฤษ หรืออาหรับค้นกลุ่มดาวอื่นต่อ',
    question: {
      options: ['กลุ่มดาววัว', 'กลุ่มดาวนายพราน', 'กลุ่มดาวแมงป่อง'],
      answer: 1,
      explanation: 'มินตากา อัลนิลัม และอัลนิตัก คือดาวสามดวงที่เรียงกันเป็นเข็มขัดนายพราน (Orion’s Belt)',
      next: 'ค้นหากลุ่มดาวนายพราน',
      action() {
        document.getElementById('starFilterSelect').value = 'all';
        document.getElementById('starSearchInput').value = 'Orion';
        filterConstellations();
        revealLearningTarget(document.getElementById('starSearchInput'));
      }
    }
  },
  cosmology: {
    title: 'ย้อนดูจักรวาลทีละช่วงเวลา',
    intro: 'เลือกช่วงเวลา ดูภาพจำลอง แล้วสังเกตว่าแสงและสภาพของสสารเปลี่ยนไปอย่างไร',
    render(section) {
      section.insertAdjacentHTML('beforeend', `<button type="button" class="learn-secondary" data-run-cosmo>เริ่มสำรวจแบบจำลอง</button>`);
      section.querySelector('[data-run-cosmo]').addEventListener('click', () => revealLearningTarget(document.getElementById('cosmoStageSelect')));
      const select = document.getElementById('cosmoStageSelect');
      select.insertAdjacentHTML('afterend', '<button type="button" class="reader-action" data-next-era>ช่วงถัดไป</button>');
      select.parentElement.querySelector('[data-next-era]').addEventListener('click', () => {
        select.selectedIndex = (select.selectedIndex + 1) % select.options.length;
        setCosmoStage(Number(select.value));
      });
    }
  },
  sphere: {
    title: 'ท้องฟ้าเวลา 1 ทุ่มกับ 4 ทุ่มต่างกันแค่ไหน?',
    intro: 'กดสลับเวลาด้านล่าง แล้วดูว่าวัตถุใดขยับไปทางทิศตะวันตกหรือหายใต้ขอบฟ้าในพิกัดที่เลือก',
    render(section) {
      section.insertAdjacentHTML('beforeend', `<div class="learn-choices" aria-label="เลือกเวลาทดลอง">
        <button type="button" data-sky-time="19:00" aria-pressed="true">19:00 น.</button>
        <button type="button" data-sky-time="22:00" aria-pressed="false">22:00 น.</button>
      </div><p class="learn-feedback" role="status"></p>
      <button type="button" class="learn-secondary" data-sky-plot>ไปที่แผนภาพท้องฟ้า</button>`);
      section.querySelector('[data-sky-plot]').addEventListener('click', () => revealLearningTarget(document.getElementById('skySystem')));
      section.querySelectorAll('[data-sky-time]').forEach(button => {
        button.addEventListener('click', () => {
          document.getElementById('skyTime').value = button.dataset.skyTime;
          updateSkyExplorer();
          section.querySelectorAll('[data-sky-time]').forEach(choice => choice.setAttribute('aria-pressed', String(choice === button)));
          section.querySelector('.learn-feedback').textContent = 'แผนภาพด้านล่างอัปเดตเป็นเวลา ' + button.dataset.skyTime + ' น.';
        });
      });
      document.getElementById('skyTime').addEventListener('change', event => {
        section.querySelectorAll('[data-sky-time]').forEach(choice => {
          choice.setAttribute('aria-pressed', String(choice.dataset.skyTime === event.target.value));
        });
        section.querySelector('.learn-feedback').textContent = '';
      });
    }
  },
  apologetics: {
    title: 'แสงจากกาแล็กซีเลื่อนไปทางแดง เราบอกอะไรได้บ้าง?',
    intro: 'ลองแยกสิ่งที่วัดได้จากข้อสรุปที่ต้องอาศัยเหตุผลเพิ่มเติม แล้วค่อยเปิดอ่านบทวิเคราะห์',
    question: {
      options: ['ช่วยศึกษาว่ากาแล็กซีเคลื่อนที่อย่างไร', 'ระบุอายุของดาวทุกดวงได้ทันที', 'ตอบคำถามปรัชญาเรื่องผู้สร้างได้โดยตรง'],
      answer: 0,
      explanation: 'นักดาราศาสตร์ใช้การเลื่อนของเส้นสเปกตรัมเพื่อศึกษาการเคลื่อนที่และการขยายตัวของเอกภพ ส่วนคำถามเรื่องผู้สร้างต้องพิจารณาเหตุผลและกรอบความคิดเพิ่มเติม',
      next: 'อ่านเรื่องเรดชิฟต์และกฎของฮับเบิล',
      action() {
        revealLearningTarget(document.querySelectorAll('.essay-index details')[2]);
      }
    }
  }
};

function revealLearningTarget(target) {
  if (!target) return;
  const disclosure = target.closest('details');
  if (disclosure) disclosure.open = true;
  const focus = target.matches('details') ? target.querySelector('summary') : target;
  if (!focus) return;
  focus.focus({preventScroll: true});
  focus.scrollIntoView?.({block: 'nearest'});
}

function renderLearningActivity(container, route) {
  if (!Object.hasOwn(learningActivities, route)) return;
  const activity = learningActivities[route];
  container.insertAdjacentHTML('afterbegin', `<section class="learn-activity" aria-labelledby="learn-title">
    <h3 id="learn-title">${activity.title}</h3><p class="learn-intro">${activity.intro}</p>
  </section>`);
  const section = container.firstElementChild;
  if (activity.render) {
    activity.render(section);
    return;
  }
  const quiz = activity.question;
  section.insertAdjacentHTML('beforeend', `<div class="learn-choices learn-quiz" aria-label="เลือกคำตอบ">
    ${quiz.options.map((label, index) => `<button type="button" data-option="${index}" aria-pressed="false">${label}</button>`).join('')}
  </div><p role="status" class="learn-feedback"></p>
  <button type="button" class="learn-secondary learn-continue" hidden>${quiz.next}</button>`);
  const choices = section.querySelectorAll('[data-option]');
  const next = section.querySelector('.learn-continue');
  const feedback = section.querySelector('.learn-feedback');
  choices.forEach(choice => choice.addEventListener('click', () => {
    choices.forEach(button => button.setAttribute('aria-pressed', String(button === choice)));
    const correct = Number(choice.dataset.option) === quiz.answer;
    feedback.textContent = correct ? 'ถูกแล้ว — ' + quiz.explanation : 'ลองอีกครั้ง หรืออ่านคำอธิบายต่อด้านล่าง';
    next.hidden = false;
  }));
  next.addEventListener('click', quiz.action);
}

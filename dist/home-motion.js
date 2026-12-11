// Motion reference: Particle Title by @yingwuyi6l6 (MIT), supplied with the brief.
// https://news.21st.dev/@yingwuyi6l6/components/particle-title
export const motion = Object.freeze({
  fast: 150,
  standard: 280,
  entrance: 580,
  stagger: 85,
  feature: 1500,
});

const clamp = value => Math.max(0, Math.min(1, value));
const interpolate = (from, to, progress) => from + (to - from) * progress;

function headingLines(node) {
  const range = document.createRange();
  const lines = [];
  for (const {index, segment} of new Intl.Segmenter('th').segment(node.data)) {
    const end = index + segment.length;
    range.setStart(node, index);
    range.setEnd(node, end);
    const rect = range.getBoundingClientRect();
    const previous = lines.at(-1);
    if (previous && Math.abs(previous.top - rect.top) < 1) {
      previous.end = end;
    } else {
      lines.push({start: index, end, top: rect.top});
    }
  }

  return lines.map(({start, end}) => {
    range.setStart(node, start);
    range.setEnd(node, end);
    return {text: node.data.slice(start, end), rect: range.getBoundingClientRect()};
  });
}

function sampleTitle(heading, font, compact) {
  const box = heading.getBoundingClientRect();
  const lines = headingLines(heading.firstChild);
  const left = Math.min(...lines.map(({rect}) => rect.left));
  const right = Math.max(...lines.map(({rect}) => rect.right));
  const pad = Math.min(18, left, document.documentElement.clientWidth - right);
  const top = Math.min(box.top, ...lines.map(({rect}) => rect.top)) - 21;
  const bottom = Math.max(box.bottom, ...lines.map(({rect}) => rect.bottom)) + 21;
  const width = Math.ceil(right - left + pad * 2);
  const height = Math.ceil(bottom - top);
  if (width < 1 || height < 1) return null;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const mask = canvas.getContext('2d', {willReadFrequently: true});
  if (!mask) return null;
  mask.font = font;
  mask.textBaseline = 'alphabetic';
  if ('letterSpacing' in mask) mask.letterSpacing = getComputedStyle(heading).letterSpacing;
  if ('lang' in mask) mask.lang = 'th';
  for (const {text, rect} of lines) {
    const {fontBoundingBoxAscent, fontBoundingBoxDescent} = mask.measureText(text);
    const baseline = rect.top + (rect.height + fontBoundingBoxAscent - fontBoundingBoxDescent) / 2;
    mask.fillText(text, rect.left - left + pad, baseline - top);
  }
  const {data} = mask.getImageData(0, 0, width, height);
  const points = [];
  const pitch = compact ? 2 : 1;
  for (let y = 0; y < height; y += pitch) {
    for (let x = 0; x < width; x += pitch) {
      if (data[(y * width + x) * 4 + 3] > 100) points.push([x, y]);
    }
  }
  if (!points.length) return null;

  // Shuffle before capping so smaller budgets still represent every glyph.
  let seed = 1217;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = points.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [points[i], points[j]] = [points[j], points[i]];
  }

  const centerX = width / 2;
  const centerY = height / 2;
  const particles = points.slice(0, compact ? 420 : 1050).map(([x, y]) => {
    const angle = random() * 2 * Math.PI;
    const radius = .3 + Math.sqrt(random()) * .68;
    const startX = centerX + Math.cos(angle) * centerX * radius;
    const startY = centerY + Math.sin(angle) * centerY * radius;
    const dx = x - startX;
    const dy = y - startY;
    const bend = (9 + 16 * random()) / Math.max(1, Math.hypot(dx, dy));
    return {
      x, y, startX, startY, bendX: -dy * bend, bendY: dx * bend,
      delay: Math.min(.21, Math.abs(x - centerX) / width * .24 + random() * .09),
      size: .7 + random() * 1.05, opacity: .38 + random() * .56,
    };
  });

  const stage = document.createElement('canvas');
  const ratio = Math.min(window.devicePixelRatio || 1, compact ? 1.25 : 1.75);
  stage.width = Math.ceil(width * ratio);
  stage.height = Math.ceil(height * ratio);
  stage.className = 'library-title-dust';
  stage.setAttribute('aria-hidden', 'true');
  Object.assign(stage.style, {
    width: `${width}px`,
    height: `${height}px`,
    left: `${left - pad - box.left}px`,
    top: `${top - box.top}px`,
  });
  const ctx = stage.getContext('2d');
  if (!ctx) return null;
  ctx.scale(ratio, ratio);
  const style = getComputedStyle(heading);
  const ink = style.color;
  const gold = style.getPropertyValue('--sand').trim();
  function paint(progress, direction) {
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < particles.length; i++) {
      const particle = particles[i];
      const time = clamp((progress - particle.delay) / (.93 - particle.delay));
      const arrival = time * time * (3 - 2 * time);
      const curve = Math.sin(arrival * Math.PI);
      const size = particle.size * (.63 + .37 * arrival);
      const x = interpolate(particle.startX, particle.x, arrival) + particle.bendX * curve;
      const verticalBias = direction * 8 * (1 - arrival);
      const y = interpolate(particle.startY, particle.y, arrival) + particle.bendY * curve + verticalBias;
      ctx.globalAlpha = particle.opacity * clamp(time * 10 + .08);
      ctx.fillStyle = i % 8 === 0 && arrival < .85 ? gold : ink;
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
    if (progress > .9) stage.style.opacity = String(clamp((1 - progress) / .1));
  }
  return {stage, paint, ink};
}

function springEntrance(node, direction, delay) {
  return node.animate([
    {opacity: .65, translate: `0 ${direction * 24}px`, scale: .984, easing: 'cubic-bezier(.16,1,.3,1)'},
    {opacity: 1, translate: `0 ${direction * -2}px`, scale: 1.006, offset: .74, easing: 'ease-out'},
    {opacity: 1, translate: '0 0', scale: 1},
  ], {duration: motion.entrance, delay, fill: 'backwards'});
}

const READY = 'ready';
const ENTERING = 'entering';
const ACTIVE = 'active';
const EXITING = 'exiting';
const RESET = 'reset';

export function startHomeMotion() {
  const heading = document.getElementById('library-title');
  const launch = document.querySelector('#library .learn-launch');
  if (!heading || !launch || !window.IntersectionObserver || !Element.prototype.animate) return;

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const compactDevice = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;
  const subtitle = launch.querySelector('h3');
  const libraryCards = [...document.querySelectorAll('#library .category-panel')];
  const priority = new Set([subtitle, ...libraryCards]);
  const content = [
    heading, subtitle, ...libraryCards,
    ...document.querySelectorAll('#featured-phenomena-title, .sky-exhibit, #tools h2, #tools .tool-card, #observation h2, #observation article, #about h2'),
  ];
  const items = new Map(content.map(node => [node, {phase: READY, visible: false}]));
  const waiting = new Set();
  let titleRun;
  let cachedTitle;
  let scrollY = window.scrollY;
  let direction = 1;
  let lastJump = -Infinity;

  function settle(node, phase = ACTIVE) {
    const item = items.get(node);
    item.phase = phase;
    item.animation?.cancel();
    item.animation = undefined;
    waiting.delete(node);
    delete node.dataset.entranceQueued;
  }

  function reveal(nodes, lead = 0) {
    const ordered = direction > 0 ? nodes : [...nodes].reverse();
    ordered.forEach((node, index) => {
      const item = items.get(node);
      if (!item.visible || node.matches(':focus-within') || document.hidden) {
        settle(node);
        return;
      }
      settle(node, ENTERING);
      const animation = springEntrance(node, direction, lead + Math.min(index, 3) * motion.stagger);
      item.animation = animation;
      animation.onfinish = () => {
        if (item.animation === animation) {
          item.animation = undefined;
          item.phase = ACTIVE;
        }
      };
    });
  }

  function clearTitle(playEntrance = false) {
    if (!titleRun) return;
    cancelAnimationFrame(titleRun.frame);
    clearTimeout(titleRun.timer);
    titleRun = undefined;
    cachedTitle?.stage.remove();
    delete heading.dataset.particleActive;
    heading.style.removeProperty('--particle-text');
    const pending = [...waiting];
    if (playEntrance) {
      reveal(pending.filter(node => node === subtitle));
      reveal(pending.filter(node => node !== subtitle), pending.includes(subtitle) ? motion.standard : 0);
    } else {
      pending.forEach(node => settle(node));
    }
  }

  async function animateTitle() {
    const item = items.get(heading);
    item.phase = ENTERING;
    if (!window.Intl?.Segmenter || !document.fonts || heading.firstChild?.nodeType !== Node.TEXT_NODE) {
      item.phase = ACTIVE;
      return;
    }
    const run = {direction};
    titleRun = run;
    const finish = (playEntrance = true) => {
      if (titleRun !== run) return;
      item.phase = ACTIVE;
      clearTitle(playEntrance);
    };

    if (!cachedTitle) {
      const style = getComputedStyle(heading);
      const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      run.timer = setTimeout(finish, 450);
      try {
        await document.fonts.load(font, heading.textContent);
        if (titleRun !== run) return;
        cachedTitle = sampleTitle(heading, font, compactDevice || window.innerWidth < 600);
      } catch {
        finish();
        return;
      }
      clearTimeout(run.timer);
    }
    if (!cachedTitle || !item.visible || document.hidden) {
      finish();
      return;
    }

    const {stage, paint, ink} = cachedTitle;
    stage.style.opacity = '';
    paint(0, run.direction);
    heading.append(stage);
    heading.dataset.particleActive = '';
    waiting.forEach(node => { node.dataset.entranceQueued = ''; });
    const started = performance.now();
    let previous = started;
    let slowFrames = 0;
    function tick(now) {
      const elapsed = now - started;
      slowFrames = now - previous > 48 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      previous = now;
      if (elapsed >= motion.feature || slowFrames >= 5) {
        finish();
        return;
      }
      const progress = elapsed / motion.feature;
      paint(progress, run.direction);
      if (progress > .9) {
        const opacity = clamp((progress - .9) * 10) * 100;
        heading.style.setProperty('--particle-text', `color-mix(in srgb, ${ink} ${opacity}%, transparent)`);
      }
      run.frame = requestAnimationFrame(tick);
    }
    run.timer = setTimeout(finish, motion.feature + 240);
    run.frame = requestAnimationFrame(tick);
  }

  function rearm(node) {
    const item = items.get(node);
    item.visible = false;
    if (node === heading) clearTitle(false);
    settle(node, RESET);
    item.phase = READY;
  }

  const enterObserver = new IntersectionObserver(entries => {
    const candidates = new Set();
    for (const {target, isIntersecting, intersectionRatio} of entries) {
      const item = items.get(target);
      item.visible = isIntersecting;
      // At a page boundary the user may have no scroll room to reach the wider exit margin.
      if (target === heading && !isIntersecting &&
          (window.scrollY <= 1 || window.scrollY + innerHeight >= document.documentElement.scrollHeight - 1)) {
        rearm(target);
        continue;
      }
      if (!isIntersecting && item.phase === ENTERING) {
        if (target === heading) {
          item.phase = EXITING;
          clearTitle(true);
        } else if (waiting.has(target)) {
          settle(target, EXITING);
        }
      }
      if (item.phase === READY && intersectionRatio >= .24) candidates.add(target);
    }
    const skipped = performance.now() - lastJump < 180 || document.hidden;
    if (candidates.delete(heading)) {
      if (skipped) settle(heading);
      else animateTitle();
    }
    const batch = [];
    for (const node of content) {
      if (!candidates.has(node)) continue;
      if (skipped || node.matches(':focus-within')) settle(node);
      else if (titleRun && priority.has(node)) {
        items.get(node).phase = ENTERING;
        waiting.add(node);
        if (cachedTitle?.stage.isConnected) node.dataset.entranceQueued = '';
      } else {
        batch.push(node);
      }
    }
    reveal(batch);
  }, {threshold: [0, .24]});

  // The wider exit boundary includes the spring's 24px travel and filters edge jitter.
  const exitObserver = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) rearm(target);
    }
  }, {rootMargin: '26px 0px'});

  function syncObservers(event) {
    if (reduceMotion.matches || document.hidden) {
      enterObserver.disconnect();
      exitObserver.disconnect();
      clearTitle(false);
      for (const [node, item] of items) {
        if (item.phase !== READY) settle(node);
      }
      delete launch.dataset.motionDepth;
      return;
    }
    if (!compactDevice) launch.dataset.motionDepth = '';
    for (const node of content) {
      // Do not animate content already in view when resuming after a pause.
      const rect = node.getBoundingClientRect();
      if (rect.bottom <= -26 || rect.top >= innerHeight + 26) rearm(node);
      else if (event && rect.bottom > 0 && rect.top < innerHeight) settle(node);
      enterObserver.observe(node);
      exitObserver.observe(node);
    }
  }

  window.addEventListener('scroll', () => {
    const delta = window.scrollY - scrollY;
    if (delta) direction = Math.sign(delta);
    if (Math.abs(delta) > window.innerHeight * .7) lastJump = performance.now();
    scrollY = window.scrollY;
    if (scrollY <= 1 && items.get(heading).phase !== READY &&
        heading.getBoundingClientRect().top >= innerHeight) {
      rearm(heading);
    }
  }, {passive: true});
  window.addEventListener('resize', () => {
    if (titleRun) {
      clearTitle(false);
      settle(heading);
    }
    cachedTitle = undefined;
  }, {passive: true});
  document.addEventListener('focusin', ({target}) => {
    const node = content.find(candidate => candidate.contains(target));
    if (node && (waiting.has(node) || items.get(node).animation)) settle(node);
  });
  document.addEventListener('visibilitychange', syncObservers);
  reduceMotion.addEventListener('change', syncObservers);
  syncObservers();
}

startHomeMotion();

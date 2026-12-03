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
  function paint(progress) {
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < particles.length; i++) {
      const particle = particles[i];
      const time = clamp((progress - particle.delay) / (.93 - particle.delay));
      const arrival = time * time * (3 - 2 * time);
      const curve = Math.sin(arrival * Math.PI);
      const size = particle.size * (.63 + .37 * arrival);
      const x = interpolate(particle.startX, particle.x, arrival) + particle.bendX * curve;
      const y = interpolate(particle.startY, particle.y, arrival) + particle.bendY * curve;
      ctx.globalAlpha = particle.opacity * clamp(time * 10 + .08);
      ctx.fillStyle = i % 8 === 0 && arrival < .85 ? gold : ink;
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
    if (progress > .9) stage.style.opacity = String(clamp((1 - progress) / .1));
  }
  return {stage, paint, ink};
}

function springEntrance(node, delay) {
  return node.animate([
    {opacity: .52, translate: '0 24px', scale: .98, easing: 'cubic-bezier(.16,1,.3,1)'},
    {opacity: 1, translate: '0 -2px', scale: 1.006, offset: .74, easing: 'ease-out'},
    {opacity: 1, translate: '0 0', scale: 1},
  ], {duration: motion.entrance, delay, fill: 'backwards'});
}

export function startHomeMotion() {
  const heading = document.getElementById('library-title');
  if (!heading || !window.IntersectionObserver || !Element.prototype.animate) return;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const compactDevice = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;
  const launch = document.querySelector('#library .learn-launch');
  const subtitle = launch.querySelector('h3');
  const cards = [...document.querySelectorAll('#library .category-panel')];
  const content = [subtitle, ...cards,
    ...document.querySelectorAll('#tools h2, #tools .tool-card, #observation h2, #observation article, #about h2')];
  const priority = new Set([subtitle, ...cards]);
  const waiting = new Set();
  const revealed = new WeakSet();
  const animations = new Map();
  let phase = 'idle';
  let dust;
  let frame = 0;
  let cleanupTimer = 0;
  let headingObserver;
  let revealObserver;
  let lastScrollY = window.scrollY;
  let lastScrollTime = performance.now();
  let fastUntil = 0;
  const isVisible = node => {
    const rect = node.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight;
  };

  function reveal(nodes, lead = 0) {
    nodes.filter(node => !revealed.has(node) && isVisible(node)).forEach((node, index) => {
      revealObserver.unobserve(node);
      revealed.add(node);
      if (node.matches(':focus-within')) return;
      const delay = lead + Math.min(index, 3) * motion.stagger;
      const animation = springEntrance(node, delay);
      animations.set(node, animation);
      animation.onfinish = animation.oncancel = () => animations.delete(node);
    });
  }

  function finish(playEntrance = true) {
    phase = 'settled';
    cancelAnimationFrame(frame);
    clearTimeout(cleanupTimer);
    headingObserver?.disconnect();
    const painted = dust?.stage.isConnected;
    dust?.stage.remove();
    dust = undefined;
    delete heading.dataset.particleActive;
    heading.style.removeProperty('color');
    if (playEntrance && painted && isVisible(heading)) {
      heading.animate([{opacity: .86}, {opacity: 1}], {duration: motion.fast});
    }
    for (const node of waiting) delete node.dataset.entranceQueued;
    if (playEntrance) {
      const visible = [...priority].filter(node => waiting.has(node) || isVisible(node));
      reveal(visible.filter(node => node === subtitle));
      reveal(visible.filter(node => node !== subtitle), visible.includes(subtitle) ? motion.standard : 0);
    } else {
      for (const node of priority) {
        if (waiting.has(node) || isVisible(node)) {
          revealed.add(node);
          revealObserver?.unobserve(node);
        }
      }
    }
    waiting.clear();
  }

  async function start() {
    if (phase !== 'idle') return;
    phase = 'loading';
    if (preference.matches || document.hidden || performance.now() < fastUntil ||
        !window.Intl?.Segmenter || !document.fonts || heading.firstChild?.nodeType !== Node.TEXT_NODE) {
      finish(false);
      return;
    }
    const computed = getComputedStyle(heading);
    const font = `${computed.fontStyle} ${computed.fontWeight} ${computed.fontSize} ${computed.fontFamily}`;
    cleanupTimer = setTimeout(() => finish(false), 400);
    try {
      await document.fonts.load(font, heading.textContent);
      if (phase !== 'loading') return;
      if (!isVisible(heading)) {
        finish(false);
        return;
      }
      dust = sampleTitle(heading, font, compactDevice || window.innerWidth < 600);
    } catch {
      finish(false);
      return;
    }
    if (!dust) {
      finish(false);
      return;
    }

    clearTimeout(cleanupTimer);
    phase = 'running';
    heading.append(dust.stage);
    dust.paint(0);
    heading.dataset.particleActive = '';
    for (const node of priority) {
      if (revealed.has(node) || !isVisible(node) || node.matches(':focus-within')) continue;
      waiting.add(node);
      node.dataset.entranceQueued = '';
    }
    const started = performance.now();
    let previous = started;
    let slowFrames = 0;
    function tick(now) {
      const elapsed = now - started;
      slowFrames = now - previous > 48 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      previous = now;
      if (elapsed >= motion.feature || slowFrames >= 5) {
        finish(slowFrames < 5);
        return;
      }
      const progress = elapsed / motion.feature;
      dust.paint(progress);
      if (progress > .9) heading.style.color = `color-mix(in srgb, ${dust.ink} ${clamp((progress - .9) * 10) * 100}%, transparent)`;
      frame = requestAnimationFrame(tick);
    }
    cleanupTimer = setTimeout(finish, motion.feature + 240);
    frame = requestAnimationFrame(tick);
  }

  function reset() {
    headingObserver?.disconnect();
    if (phase === 'loading' || phase === 'running') finish(false);
    revealObserver?.disconnect();
    for (const animation of animations.values()) animation.cancel();
    delete launch.dataset.motionDepth;
  }

  function observe() {
    if (preference.matches || document.hidden) return;
    if (!compactDevice) launch.dataset.motionDepth = '';
    revealObserver = new IntersectionObserver(entries => {
      const entered = [];
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting || revealed.has(target)) continue;
        if ((phase === 'loading' || phase === 'running') && priority.has(target)) {
          waiting.add(target);
          if (phase === 'running') target.dataset.entranceQueued = '';
        } else {
          entered.push(target);
        }
      }
      if (performance.now() < fastUntil) {
        for (const node of entered) {
          revealObserver.unobserve(node);
          revealed.add(node);
        }
      }
      else reveal(content.filter(node => entered.includes(node)));
    }, {threshold: .12});
    content.filter(node => !revealed.has(node)).forEach(node => revealObserver.observe(node));
    if (phase === 'settled') return;
    headingObserver = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= .24) start();
      else if ((phase === 'loading' || phase === 'running') && !isVisible(heading)) finish(false);
    }, {threshold: [0, .24]});
    headingObserver.observe(heading);
  }

  window.addEventListener('scroll', () => {
    const now = performance.now();
    const distance = Math.abs(window.scrollY - lastScrollY);
    if (distance > window.innerHeight * .46 || (distance > 45 && distance / Math.max(16, now - lastScrollTime) > 3.7)) {
      fastUntil = now + 220;
      if (phase === 'running' || phase === 'loading') finish(false);
    }
    lastScrollY = window.scrollY;
    lastScrollTime = now;
  }, {passive: true});
  window.addEventListener('resize', () => {
    if (phase === 'running' || phase === 'loading') finish(false);
  }, {passive: true});
  document.addEventListener('focusin', ({target}) => {
    for (const node of content) {
      if (node.contains(target)) {
        animations.get(node)?.cancel();
        delete node.dataset.entranceQueued;
        waiting.delete(node);
        revealed.add(node);
        revealObserver?.unobserve(node);
      }
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) reset();
    else observe();
  });
  preference.addEventListener('change', () => {
    reset();
    observe();
  });
  observe();
}

startHomeMotion();

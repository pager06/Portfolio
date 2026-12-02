// Load real videos/images into slots when the file exists; otherwise keep the styled placeholder.
document.querySelectorAll('.video-slot[data-src], .photo-frame[data-src]').forEach((slot) => {
  const src = slot.dataset.src;
  const isImage = /\.(jpe?g|png|webp|gif)$/i.test(src);
  const el = document.createElement(isImage ? 'img' : 'video');
  if (isImage) {
    el.alt = '';
    el.loading = 'lazy';
  } else {
    Object.assign(el, { muted: true, loop: true, playsInline: true, preload: 'metadata' });
    el.setAttribute('muted', '');
    // Play while on screen, pause when scrolled away. Tap to unmute.
    new IntersectionObserver(([e]) => (e.isIntersecting ? el.play().catch(() => {}) : el.pause()), { threshold: 0.4 }).observe(slot);
    el.addEventListener('click', () => { el.muted = !el.muted; });
  }
  el.addEventListener(isImage ? 'load' : 'loadeddata', () => { slot.classList.add('loaded'); slot.prepend(el); }, { once: true });
  el.src = src;
});

// Work filters
const buttons = document.querySelectorAll('.filters button');
buttons.forEach((b) => b.addEventListener('click', () => {
  buttons.forEach((x) => x.classList.toggle('on', x === b));
  document.querySelectorAll('.work-grid figure').forEach((f) => {
    f.classList.toggle('hidden', b.dataset.filter !== 'all' && f.dataset.cat !== b.dataset.filter);
  });
}));

// Count-up stats
const counters = document.querySelectorAll('[data-count]');
const countIO = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (!e.isIntersecting) return;
  const el = e.target, end = parseFloat(el.dataset.count), dec = Number(el.dataset.decimals || 0);
  const t0 = performance.now();
  const step = (t) => {
    const p = Math.min(1, (t - t0) / 1200);
    el.textContent = (end * (1 - Math.pow(1 - p, 3))).toFixed(dec);
    if (p < 1) requestAnimationFrame(step);
  };
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(step);
  countIO.unobserve(el);
}), { threshold: 0.6 });
counters.forEach((c) => countIO.observe(c));

// Reveal sections on scroll
const revealIO = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); }
}), { threshold: 0.12 });
document.querySelectorAll('.section-head, .case, .work-grid figure, .rate-card, .about > *').forEach((el) => {
  el.classList.add('reveal');
  revealIO.observe(el);
});

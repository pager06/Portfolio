// Live numbers: Social Automation's current totals plus the saved Eromify + Renoise results
// (those accounts are closed, so their numbers are fixed). If the fetch fails, the numbers in the page stay.
const SAVED = { views: 234859 + 187359 + 28266, posts: 120 + 119 + 8 }; // Eromify IG + FB, Renoise IG (Meta Business Suite exports)
const liveStats = fetch('https://postopia.thecontentedit.org/api/public/portfolio')
  .then((r) => (r.ok ? r.json() : null))
  .then((d) => {
    if (!d) return;
    const set = (key, text, count) => document.querySelectorAll(`[data-live="${key}"]`).forEach((el) => {
      el.textContent = text;
      if (count !== undefined && el.dataset.count) el.dataset.count = String(count);
    });
    const k = (n) => (n >= 10000 ? `${Math.floor(n / 1000)}K+` : n >= 1000 ? `${Math.floor(n / 100) / 10}K+` : `${n}`);
    const views = SAVED.views + d.totals.views;
    set('total-views', String(Math.floor(views / 1000)), Math.floor(views / 1000));
    set('total-posts', String(SAVED.posts + d.totals.posts), SAVED.posts + d.totals.posts);
    const juno = d.campaigns && d.campaigns.Juno;
    if (juno) {
      set('juno-views', k(juno.views));
      set('juno-comments', juno.comments >= 20 ? `${Math.floor(juno.comments / 10) * 10}+` : String(juno.comments));
      if (juno.top_tiktok_comments) set('juno-top-tiktok', String(juno.top_tiktok_comments));
    }
  })
  .catch(() => {});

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

// Reveal sections on scroll (content stays visible if this script never runs)
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const revealIO = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll('.folio, .case, .case-mini, .now-item, .work-grid figure, .rate-list, .offer, .about > *, .access > *').forEach((el) => {
    el.classList.add('reveal');
    revealIO.observe(el);
  });
}

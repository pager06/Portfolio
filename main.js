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
    const views = SAVED.views + d.totals.views;
    set('total-views', String(Math.floor(views / 1000)), Math.floor(views / 1000));
    set('total-posts', String(SAVED.posts + d.totals.posts), SAVED.posts + d.totals.posts);
  })
  .catch(() => {});

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Put the real video into each slot as it comes near. Videos play while on screen; in the reel only the centre one plays.
// With reduced motion, videos wait for a tap.
const slots = [...document.querySelectorAll('.video-slot[data-src]')].map((slot) => {
  const el = document.createElement('video');
  const take = slot.closest('.take');
  const figure = slot.closest('figure');
  const name = (figure.querySelector('figcaption b') ?? figure.querySelector('.bar span, figcaption')).textContent;
  let seen = false;
  Object.assign(el, { muted: true, loop: true, playsInline: true, preload: 'metadata' });
  el.setAttribute('muted', '');
  const sync = () => {
    if (take && !take.classList.contains('on')) { el.pause(); el.muted = true; }
    else if (!seen) el.pause();
    else if (!calm || !el.muted) el.play().catch(() => {});
  };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, { threshold: 0.4 }).observe(slot);
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.src = slot.dataset.src; near.disconnect(); sync(); } }, { rootMargin: '600px' });
  near.observe(slot);

  // Tap the video or its button for sound, one video at a time.
  const sound = document.createElement('button');
  sound.type = 'button';
  sound.className = 'sound';
  sound.setAttribute('aria-label', `Sound, ${name} video`);
  sound.setAttribute('aria-pressed', 'false');
  sound.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z"/><path class="on" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/><path class="off" d="m16 9.5 5 5m0-5-5 5"/></svg>';
  const toggle = () => {
    if (take && !take.classList.contains('on')) return; // the press below moves it to the centre
    const turnOn = el.muted;
    document.querySelectorAll('.video-slot video').forEach((v) => { v.muted = true; });
    el.muted = !turnOn;
    if (turnOn) el.play().catch(() => {});
    else if (calm) el.pause();
  };
  el.addEventListener('volumechange', () => sound.setAttribute('aria-pressed', String(!el.muted)));
  el.addEventListener('click', toggle);
  sound.addEventListener('click', toggle);
  el.addEventListener('loadeddata', () => { slot.classList.add('loaded'); slot.prepend(el); slot.append(sound); }, { once: true });
  return { slot, el, sync };
});

// Reel: whichever video sits nearest the centre takes the stage
const stage = document.querySelector('.stage');
const takes = [...stage.querySelectorAll('.take')];
const formats = [...document.querySelectorAll('.formats button')];
const centre = (take) => take.offsetLeft + take.offsetWidth / 2 - stage.clientWidth / 2;
function show(take, behavior = calm ? 'instant' : 'smooth') { stage.scrollTo({ left: centre(take), behavior }); }
let current = -1;
const settle = () => {
  const gaps = takes.map((t) => Math.abs(centre(t) - stage.scrollLeft));
  const next = gaps.indexOf(Math.min(...gaps));
  if (next === current) return;
  current = next;
  takes.forEach((t, i) => { t.classList.toggle('on', i === next); t.dataset.away = Math.min(3, Math.abs(i - next)); t.style.setProperty('--side', Math.sign(i - next)); });
  formats.forEach((b, i) => b.setAttribute('aria-pressed', String(i === next)));
  slots.forEach((s) => s.slot.closest('.take') && s.sync());
  const row = formats[next].parentElement;
  row.scrollTo({ left: formats[next].offsetLeft - row.clientWidth / 2 + formats[next].offsetWidth / 2, behavior: calm ? 'instant' : 'smooth' });
};
stage.classList.add('live');
show(takes[2], 'instant');
settle();
let queued = false;
stage.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; settle(); }); } }, { passive: true });
addEventListener('resize', () => show(takes[current], 'instant'));
formats.forEach((b, i) => b.addEventListener('click', () => show(takes[i])));
takes.forEach((t) => t.addEventListener('click', () => { if (!t.classList.contains('on')) show(t); }));
stage.addEventListener('keydown', (e) => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (step && takes[current + step]) { e.preventDefault(); show(takes[current + step]); }
});

// Showreel: one bar per clip fills as it plays, and jumps there when pressed
const reel = slots.find((s) => s.slot.closest('.showreel')).el;
const chapters = [...document.querySelectorAll('.chapters button')];
const chapterName = document.querySelector('.chapter-name');
const tick = () => {
  chapters.forEach((b) => {
    const at = Number(b.dataset.at), len = Number(b.style.getPropertyValue('--len'));
    const done = Math.max(0, Math.min(1, (reel.currentTime - at) / len));
    b.style.setProperty('--done', done);
    if (done > 0 && done < 1) chapterName.textContent = b.getAttribute('aria-label').split(',')[0];
  });
  if (!reel.paused) requestAnimationFrame(tick);
};
reel.addEventListener('play', tick);
reel.addEventListener('seeked', tick);
chapters.forEach((b) => b.addEventListener('click', () => { reel.currentTime = Number(b.dataset.at) + 0.01; if (!calm) reel.play().catch(() => {}); }));

// Pack builder: a bundle, or videos and photos on their own. Matching a bundle's contents gets the bundle's price.
const pack = document.querySelector('.pack');
const brief = document.querySelector('.brief');
const money = (n) => `$${n.toLocaleString('en-US')}`;
const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
const pick = (name) => pack.querySelector(`[name="${name}"]:checked`);
const bundles = [...pack.querySelectorAll('[name="bundle"]')];
const quote = () => {
  const video = pick('video'), photo = pick('photo');
  const apart = Number(video.dataset.price) + Number(photo.dataset.price);
  const match = bundles.find((b) => b.dataset.videos === video.dataset.videos && b.dataset.photos === photo.dataset.photos && Number(b.dataset.price) < apart && Number(b.dataset.videos) > 1);
  const bundle = pick('bundle') ?? match;
  const lines = bundle ? [bundle] : [video, photo].filter((c) => c.value);
  const from = bundle ? [bundle, bundle] : [video, photo];
  return {
    lines: lines.map((c) => [c.value, Number(c.dataset.price)]),
    total: lines.reduce((sum, c) => sum + Number(c.dataset.price), 0),
    videos: Number(from[0].dataset.videos), photos: Number(from[1].dataset.photos),
    saving: !pick('bundle') && match ? `That’s ${match.value} bundle, so you save ${money(apart - Number(match.dataset.price))}.` : '',
    extras: [...pack.querySelectorAll('[name="extra"]:checked')].map((c) => c.value),
  };
};
const files = pack.querySelector('.files');
const fill = (kind, want) => {
  const have = files.querySelectorAll(`.${kind}`);
  for (let i = have.length; i > want; i--) have[i - 1].remove();
  for (let i = have.length; i < want; i++) {
    const li = document.createElement('li');
    li.className = kind;
    li.style.setProperty('--i', i - have.length);
    kind === 'photo' ? files.append(li) : files.insertBefore(li, files.querySelector('.photo'));
  }
};
const row = (label, value) => {
  const div = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
  dt.textContent = label; dd.textContent = value; div.append(dt, dd);
  return div;
};
let lastPack = '';
const draw = () => {
  const q = quote();
  fill('video', q.videos);
  fill('photo', q.photos);
  const contents = [q.videos && plural(q.videos, 'video'), q.photos && `${q.photos} edited photos`].filter(Boolean).join(' and ');
  pack.querySelector('.files-note').textContent = contents || 'Empty so far. Pick a bundle, videos or photos.';
  pack.querySelector('.lines').replaceChildren(...q.lines.map(([l, p]) => row(l, money(p))), ...q.extras.map((x) => row(x, 'Quoted')));
  pack.querySelector('.total b').textContent = money(q.total) + (q.extras.length ? ' + extras' : '');
  pack.querySelector('.saving').textContent = q.saving;
  const text = [...q.lines.map(([l]) => l), ...q.extras].join(', ');
  return text && `${text} (${money(q.total)}${q.extras.length ? ' + extras' : ''})`;
};
pack.addEventListener('change', ({ target }) => {
  const reset = (name) => { const none = pack.querySelector(`[name="${name}"][value=""]`); none.checked = true; };
  if (target.name === 'bundle') { reset('video'); reset('photo'); }
  if (target.name === 'video' || target.name === 'photo') bundles.forEach((b) => { b.checked = false; });
  draw();
});
pack.addEventListener('submit', (e) => e.preventDefault());
pack.querySelector('.btn').addEventListener('click', () => {
  const field = brief.elements.Pack;
  // never overwrite words they typed themselves
  if (!field.value || field.value === lastPack) field.value = lastPack = draw();
});
draw();

// Brief: opens the visitor's email app with everything filled in, or copies it
const briefText = () => ['Brand', 'Pack', 'Timeline', 'Notes'].map((k) => `${k}: ${brief.elements[k].value}`).join('\n');
const note = brief.querySelector('.brief-note');
brief.addEventListener('submit', (e) => {
  e.preventDefault();
  const to = brief.querySelector('.row a').textContent;
  location.href = `mailto:${to}?subject=${encodeURIComponent(`UGC collab inquiry: ${brief.elements.Brand.value}`)}&body=${encodeURIComponent(briefText())}`;
  note.textContent = 'If nothing opened, copy the brief and email it to the address above.';
});
const copy = brief.querySelector('.copy');
copy.hidden = !navigator.clipboard;
copy.addEventListener('click', () => navigator.clipboard.writeText(briefText())
  .then(() => { note.textContent = 'Copied. Paste it into an email to the address above.'; })
  .catch(() => { note.textContent = 'Your browser blocked copying. Select the text and copy it instead.'; }));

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

// Prints drop onto the page as you reach them (they stay visible if this script never runs)
if (!calm) {
  const dropIO = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); dropIO.unobserve(e.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll('.print, .folder, .about-photo, .access-media, .interns').forEach((el) => {
    el.classList.add('drop');
    dropIO.observe(el);
  });
}

// Phone menu closes after a choice, on Escape, or on a tap outside
const menu = document.querySelector('.menu');
document.addEventListener('click', (e) => { if (e.target.closest('.menu a') || !menu.contains(e.target)) menu.open = false; });
menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { menu.open = false; menu.firstElementChild.focus(); } });

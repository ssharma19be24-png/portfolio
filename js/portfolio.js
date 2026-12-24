(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
html.classList.add('js');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---- links and text from config.js: empty values stay hidden ---- */
const cfg = window.PORTFOLIO || {};
const root = html.dataset.root || '';
const get = k => k.split('.').reduce((o, p) => (o || {})[p], cfg) || '';
$$('[data-link]').forEach(a => {
  const v = get(a.dataset.link);
  if (!v) return;
  a.href = /^(https?:|mailto:)/.test(v) ? v : root + v; a.hidden = false;
  if (/^https?:/.test(v)) { a.target = '_blank'; a.rel = 'noopener'; }
  const row = a.closest('[data-row]');
  if (row) row.hidden = false;
  if ('show' in a.dataset) a.textContent = v.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
});
// the résumé ships with the site; config.js can point the buttons somewhere else
if (cfg.resume) $$('[data-resume]').forEach(a => { a.href = /^https?:/.test(cfg.resume) ? cfg.resume : root + cfg.resume; });
if (cfg.availability) $$('[data-avail]').forEach(e => { e.textContent = 'Available ' + cfg.availability + '.'; e.hidden = false; });

/* ---- mobile menu ---- */
const menu = $('#menu'), nav = $('body > nav'), linkBox = $('#links');
const setMenu = o => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); menu.textContent = o ? 'Close' : 'Menu'; };
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
linkBox.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });
// the open menu covers the page, so keyboard focus leaving it closes it
nav.addEventListener('focusout', e => { if (nav.classList.contains('open') && e.relatedTarget && !nav.contains(e.relatedTarget)) setMenu(false); });
matchMedia('(min-width: 1001px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

/* ---- windows opened from the menu. Selected work and the project index are written once in index.html; a case study fetches it from there the first time ---- */
const wireIndex = () => {
  const chips = $$('#chips [data-f]'), items = $$('#index .row'), reset = $('#reset'), keys = chips.map(c => c.dataset.f), pi = $('#pi');
  const filter = (k, save) => {
    if (!keys.includes(k)) k = 'all';
    chips.forEach(c => c.setAttribute('aria-pressed', c.dataset.f === k));
    items.forEach(r => { r.hidden = k !== 'all' && !r.dataset.t.split(' ').includes(k); });
    reset.hidden = k === 'all';
    const n = items.filter(r => !r.hidden).length, name = chips[keys.indexOf(k)].firstChild.textContent;
    $('#count').textContent = k === 'all' ? `Showing all ${n} projects` : `Showing ${n} of ${items.length} projects: ${name}`;
    if (save) try { localStorage.setItem('pf-filter', k); } catch (e) {}
  };
  chips.forEach(c => c.addEventListener('click', () => filter(c.dataset.f, true)));
  reset.addEventListener('click', () => { filter('all', true); chips[0].focus(); });
  let start; try { start = localStorage.getItem('pf-filter'); } catch (e) {}
  filter(start || 'all', false);
  $('#pix').addEventListener('click', () => pi.close());
  pi.addEventListener('click', e => { if (e.target === pi) pi.close(); });
  const pm = $('#pm');
  $('#pmx').addEventListener('click', () => pm.close());
  pm.addEventListener('click', e => { if (e.target === pm) pm.close(); });
};
let indexReady;
const getIndex = () => indexReady ||= $('#pi') ? Promise.resolve(wireIndex()) : fetch(root + 'index.html').then(r => { if (!r.ok) throw r; return r.text(); }).then(t => {
  const d = new DOMParser().parseFromString(t, 'text/html'), at = u => /^(https?:|mailto:|#|\/)/.test(u) ? u : root + u;
  const fix = r => r.querySelectorAll('[src],[href],[data-full]').forEach(e => ['src', 'href', 'data-full'].forEach(k => { if (e.hasAttribute(k)) e.setAttribute(k, at(e.getAttribute(k))); })) || r.querySelectorAll('[srcset]').forEach(e => { e.srcset = e.getAttribute('srcset').split(', ').map(at).join(', '); });
  ['wi', 'pi', 'pm', 'd2', 'd7'].forEach(id => { const e = d.getElementById(id); fix(e.content || e); document.body.append(document.adoptNode(e)); });
  wireIndex();
});
// the contact window is made from the footer, so contact details are written in one place
const getContact = () => {
  if ($('#ci')) return;
  const d = document.createElement('dialog'), f = $('#contact .wrap').cloneNode(true), h = $('h2', f), p = document.createElement('p');
  d.id = 'ci'; d.className = 'win gl'; d.setAttribute('aria-labelledby', 'cih');
  d.innerHTML = '<div class="pi-top"><div><h2 id="cih">Contact</h2></div><button type="button" class="x" data-close>Close</button></div><div class="pi-in"></div>';
  p.className = 'lead'; p.textContent = h.textContent; h.replaceWith(p);
  f.querySelectorAll('.rv, .in, .wait').forEach(e => { e.classList.remove('rv', 'in', 'wait'); e.style.removeProperty('--d'); });
  $('.pi-in', d).append(...f.children); document.body.append(d);
};
const openWin = id => (id === 'ci' ? Promise.resolve(getContact()) : getIndex()).then(() => { setMenu(false); const w = $('#' + id); w.showModal(); $('.pi-in', w).scrollTop = 0; });
document.addEventListener('click', e => { // Close button, or a click outside the window
  const w = e.target.closest('.win');
  if (w && (e.target === w || e.target.closest('[data-close]'))) w.close();
});
document.addEventListener('click', e => {
  const b = e.target.closest('button[data-d]');
  if (b) getIndex().then(() => {
    const t = document.getElementById(b.dataset.d);
    $('#pmc').textContent = t.dataset.cat; $('#pmt').textContent = t.dataset.title; $('#pmm').textContent = t.dataset.meta;
    $('#pmb').replaceChildren(t.content.cloneNode(true));
    $('#pm').showModal(); $('.pm-in').scrollTop = 0;
  });
});
document.addEventListener('click', e => {
  const a = e.target.closest('[data-win]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault(); openWin(a.dataset.win).catch(() => { location.href = a.href; }); // no fetch (page opened from disk): the home page opens it instead
});
if ($('#pi') && location.hash === '#projects') openWin('pi');
else addEventListener('load', () => setTimeout(() => getIndex().catch(() => { indexReady = null; }), 1200)); // ready before it is asked for

/* ---- video: nothing is fetched until it is nearly on screen ---- */
const vio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.preload = 'metadata'; vio.unobserve(e.target); } }), { rootMargin: '200px' });
$$('video[data-lazy]').forEach(v => vio.observe(v));

/* ---- figure viewer: Escape closes it natively, arrows move between figures ---- */
const lb = $('#lb'), lbi = $('#lbi'), lbc = $('#lbc');
let set = [], ix = 0;
function show() {
  const b = set[ix], cap = $('figcaption', b.closest('figure')), part = s => $(s, cap)?.textContent;
  lbi.src = b.dataset.full; lbi.alt = $('img', b).alt;
  const text = cap.querySelector('.lab') ? part('b') : cap.textContent;
  lbc.textContent = `${text} (${ix + 1} of ${set.length})`;
}
const step = d => { ix = (ix + d + set.length) % set.length; show(); };
document.addEventListener('click', e => {
  const b = e.target.closest('.zoom');
  if (!b) return;
  set = $$('.zoom', b.closest('.case, .pg')); ix = set.indexOf(b);
  show(); lb.showModal(); $('#lbx').focus();
  $('#lbp').hidden = $('#lbn').hidden = set.length < 2;
});
$('#lbp').addEventListener('click', () => step(-1));
$('#lbn').addEventListener('click', () => step(1));
$('#lbx').addEventListener('click', () => lb.close());
lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
lb.addEventListener('keydown', e => { if (set.length > 1) { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); } });

/* ---- copy email ---- */
document.addEventListener('click', async e => {
  const cp = e.target.closest('.copy'); if (!cp) return;
  try { await navigator.clipboard.writeText('ssharma19_be24@thapar.edu'); cp.textContent = 'Copied'; }
  catch (e) { cp.textContent = 'Select it'; }
  setTimeout(() => { cp.textContent = 'Copy'; }, 2000);
});

/* ---- active section: home page nav, or "on this page" on a case study ---- */
const links = $$('#links a[href^="#"]');
const indicate = () => {
  const a = links.find(l => l.classList.contains('on'));
  linkBox.style.setProperty('--iw', a ? a.offsetWidth : 0);
  if (a) linkBox.style.setProperty('--ix', a.offsetLeft + 'px');
};
const spy = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  links.forEach(a => {
    const on = a.getAttribute('href') === '#' + e.target.id;
    a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  });
  indicate();
}), { rootMargin: '-40% 0px -55% 0px' });
if (links.length) $$('#top, #results, #about, #work, #more, #capabilities, #experience, #exploring, #contact').forEach(s => spy.observe(s));
document.fonts?.ready.then(indicate); addEventListener('resize', indicate);
const toc = $$('.on a');
const spy2 = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) toc.forEach(a => { const on = a.getAttribute('href') === '#' + e.target.id; a.classList.toggle('cur', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
}), { rootMargin: '-25% 0px -65% 0px' });
if (toc.length) $$('.secs > section').forEach(s => spy2.observe(s));

/* ---- scroll-linked motion: one rAF, reads first, then writes ---- */
const prog = $('#prog'), stage = $('[data-explode]'), climb = $('.climb'), line = $('.tl ol');
const filmBox = $('.film'), stops = line ? $$('li', line) : [];
let tick = false;
function frame() {
  tick = false;
  const vh = innerHeight, y = scrollY, max = html.scrollHeight - vh || 1, still = calm.matches;
  const rs = stage?.getBoundingClientRect(), rc = climb?.getBoundingClientRect(), rl = line?.getBoundingClientRect();
  prog.style.transform = `scaleX(${clamp(y / max)})`;
  nav.classList.toggle('solid', y > 24);
  if (filmBox) nav.dataset.on = filmBox.getBoundingClientRect().bottom <= vh * .36 ? 'page' : y > vh * .3 ? 'low' : 'film'; // clear over the film, then solid
  if (rs) { // assembled as it enters, fully staged once it reaches the middle of the screen
    const t = still ? 1 : clamp((vh * .82 - rs.top - rs.height * .3) / (vh * .5)), k = 1 - t * t * (3 - 2 * t);
    stage.style.setProperty('--k', k.toFixed(4));
  }
  if (rc) climb.style.setProperty('--p', still ? 1 : clamp((vh * .9 - rc.top) / (vh * .55)).toFixed(4));
  if (rl) {
    const p = still ? 1 : clamp((vh * .62 - rl.top) / rl.height);
    line.style.setProperty('--p', p.toFixed(4));
    stops.forEach(s => s.classList.toggle('lit', s.offsetTop <= p * rl.height));
  }
}
const ask = () => { if (!tick) { tick = true; requestAnimationFrame(frame); } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); calm.addEventListener('change', ask); frame();

/* ---- launch film: chosen by screen shape, started straight away, paused when out of sight ---- */
const film = $('#film'), filmB = $('#filmb');
if (film) {
  let held = false, seen = true;
  const label = () => { // the button always shows what a click will do
    filmB.classList.toggle('off', film.paused);
    filmB.setAttribute('aria-label', film.paused ? 'Play background animation' : 'Pause background animation');
  };
  const sync = () => {
    if (held || !seen || calm.matches || document.hidden) return film.pause();
    film.play().catch(e => { if (e.name === 'NotAllowedError') { label(); filmB.hidden = false; } }); // autoplay blocked: offer the button
  };
  const load = () => {
    if (film.src || calm.matches || navigator.connection?.saveData) return;
    film.muted = true; film.preload = 'auto';
    const name = film.dataset[matchMedia('(max-aspect-ratio: 4/5)').matches ? 'tall' : 'wide'];
    film.src = film.canPlayType('video/mp4; codecs="av01.0.08M.10"') ? name.replace('.mp4', '-av1.mp4') : name; // the AV1 copy is half the size
    film.addEventListener('error', () => { if (film.src.includes('-av1')) { film.src = name; sync(); } }, { once: true });
    film.addEventListener('playing', () => { film.classList.add('on'); filmB.hidden = false; }, { once: true });
    film.addEventListener('play', label);
    film.addEventListener('pause', () => { label(); setTimeout(sync, 400); }); // browsers sometimes pause background video themselves: pick it up again
    new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; sync(); }).observe(film);
    document.addEventListener('visibilitychange', sync);
    // where autoplay is blocked, the first tap, click or key press is enough to start it
    const wake = e => { if (!filmB.contains(e.target) && film.paused) sync(); };
    ['pointerup', 'keydown'].forEach(t => addEventListener(t, wake, { once: true }));
    sync();
  };
  load();
  calm.addEventListener('change', () => { load(); sync(); });
  filmB.addEventListener('click', () => { held = !film.paused; sync(); });
}

/* ---- everything below is decoration: skipped for reduced motion ---- */
if (calm.matches) return;

/* pointer depth, mouse only */
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  $$('.screens figure').forEach(f => {
    f.classList.add('tilt');
    f.addEventListener('pointermove', e => { const r = f.getBoundingClientRect(); f.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 3.5 + 'deg'); f.style.setProperty('--rx', ((e.clientY - r.top) / r.height - .5) * -3.5 + 'deg'); });
    f.addEventListener('pointerleave', () => { f.style.removeProperty('--rx'); f.style.removeProperty('--ry'); });
  });
}

/* reveals: class names come off again afterwards, so hover styles and focus rings behave normally */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
  const t = e.target; io.unobserve(t);
  t.classList.add('in'); t.classList.remove('wait', 'wait-b');
  setTimeout(() => { t.classList.remove('rv', 'rv-c', 'rv-l', 'in'); t.style.removeProperty('--d'); }, 1200);
  if (t.dataset.count) count(t);
}), { rootMargin: '0px 0px -9% 0px', threshold: 0 });
const watch = (sel, cls) => $$(sel).forEach(el => {
  if (el.getBoundingClientRect().top < innerHeight * .9) return; // already visible: leave it alone
  el.style.setProperty('--d', Math.min([...el.parentElement.children].indexOf(el), 5));
  el.classList.add(cls); io.observe(el);
});
watch('main h2, main .sec-h > p, .big, .loop li, .toc li, .case .ch > *, .hangar .ch, .rows > div, .flow li, .nums > div, .blk, .su2, .caps > div, .tl li, .cert, .exp li, .end, .dc > p, .pl li, .tw, .foot h2, .foot .req, .foot .cta, .ct > div, .facts li, .more-l li', 'rv');
watch('main figure:not(.stage):not(.hero-fig) > .zoom, .vid video', 'rv-c');
watch('.sh', 'rv-l');
watch('svg .dl:not(.scrub)', 'wait'); watch('.val', 'wait-b');

/* statistics count up once; the original text always goes back at the end */
$$('.facts strong').forEach(s => { if (s.getBoundingClientRect().top > innerHeight) { s.dataset.count = s.textContent; io.observe(s); } });
function count(el) {
  const text = el.dataset.count, m = text.match(/^([\d,.]+)(.*)$/); if (!m) return;
  const end = parseFloat(m[1].replace(/,/g, '')), dp = (m[1].split('.')[1] || '').length, t0 = performance.now(), T = 1300;
  (function run(t) {
    const p = clamp((t - t0) / T), v = end * (1 - (1 - p) ** 4);
    el.textContent = p < 1 ? v.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }) + m[2] : text;
    if (p < 1) requestAnimationFrame(run);
  })(t0);
}
})();

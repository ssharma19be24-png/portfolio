/* A line in each page's <head> puts the saved look on before the page is drawn; this adds the slider. The choice is kept for the next page and the next visit. */
(() => {
  const looks = ['light', 'grey', 'navy'], names = ['White', 'Grey', 'Navy'], root = document.documentElement;
  let now = 2; // navy, the original look
  try { const i = looks.indexOf(localStorage.getItem('site-look')); if (i >= 0) now = i; } catch (e) {}
  const set = i => {
    now = i; root.dataset.look = looks[i];
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', ['#ffffff', '#2f3943', '#060a13'][i]);
  };
  set(now);
  {
    const box = document.createElement('div'), s = document.createElement('input');
    box.className = 'looks'; box.title = 'Page colour: white, grey or navy';
    Object.assign(s, { type: 'range', id: 'look', min: 0, max: 2, step: 1, value: now });
    s.setAttribute('aria-label', 'Page colour'); s.setAttribute('aria-valuetext', names[now]);
    s.addEventListener('input', () => { set(+s.value); s.setAttribute('aria-valuetext', names[now]); try { localStorage.setItem('site-look', looks[now]); } catch (e) {} });
    box.append(s);
    document.querySelector('body > nav .wrap').append(box);
  }

  /* once this page is up: fetch the pages a visitor is likely to open next, then the pictures further down, so neither has to be waited for */
  const here = location.href.split('#')[0], asked = new Set(), slow = navigator.connection?.saveData;
  const ahead = a => {
    const u = a.href?.split('#')[0];
    if (!u || u === here || asked.has(u) || !/\.html$/.test(u) || new URL(u).origin !== location.origin) return;
    asked.add(u); document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: u }));
  };
  for (const t of ['pointerover', 'touchstart', 'focusin']) addEventListener(t, e => { const a = e.target.closest?.('a[href]'); if (a) ahead(a); }, { passive: true });
  addEventListener('load', () => {
    if (slow) return;
    const film = document.getElementById('film'), later = window.requestIdleCallback || (f => setTimeout(f, 200));
    const go = () => later(() => {
      document.querySelectorAll('main a[href*=".html"], #pi a, .pn a').forEach(ahead); // small, so first
      const css = document.querySelector('link[rel=stylesheet]'); document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', as: 'style', href: css.href })); // keeps the shared stylesheet fresh for the next page
      setTimeout(() => { document.querySelectorAll('img[loading=lazy]').forEach(i => { i.loading = 'eager'; }); }, 900);
    });
    if (film && film.readyState < 4) { let once = () => { once = () => {}; go(); }; film.addEventListener('canplaythrough', () => once(), { once: true }); setTimeout(() => once(), 1500); } else go();
  });
})();

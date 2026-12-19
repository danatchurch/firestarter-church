// Firestarter Church: small behaviours for every page. No libraries.
(() => {
  const T = window.T || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // mobile menu
  const menu = $('#menu'), nav = $('#nav');
  if (menu && nav) {
    const set = open => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', String(open)); };
    menu.addEventListener('click', () => set(!nav.classList.contains('open')));
    nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); menu.focus(); } });
  }

  // 淺色: one site-wide light theme (header and footer switches), remembered on this device
  {
    const root = document.documentElement, sws = $$('[data-bands]');
    const sync = () => { const on = root.classList.contains('bands-light'); for (const b of sws) b.setAttribute('aria-pressed', String(on)); };
    sync();
    for (const b of sws) b.addEventListener('click', () => {
      const on = root.classList.toggle('bands-light');
      try { localStorage.setItem('fs-bands', on ? 'light' : 'dark'); } catch (e) {}
      sync();
    });
  }

  // ---------- home: the next activity on the calendar, with a countdown (Bangkok time) ----------
  const nu = $('#next-up');
  if (nu && T.next) {
    const today = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
    const items = $$('li', nu), pick = items.find(li => li.dataset.end >= today);
    for (const li of items) li.hidden = li !== pick;
    if (!pick) nu.closest('section').hidden = true;
    else {
      const cd = $('.cd', pick), s = pick.dataset.start;
      if (s > today) {
        const d = Math.round((Date.parse(s) - Date.parse(today)) / 864e5);
        cd.textContent = T.next.in.replace('{d}', d).replace('{ds}', d === 1 ? '' : 's');
      } else cd.textContent = pick.dataset.end === s ? T.next.today : T.next.on;
    }
  }

  // copy the address
  for (const b of $$('[data-copy]')) {
    const label = b.textContent;
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = T.copied; }
      catch { b.textContent = T.copy_fail; }
      setTimeout(() => { b.textContent = label; }, 2200);
    });
  }

  // links to other sites (Google Maps, Facebook, Instagram, forms) open in a new tab
  for (const a of $$('a[href^="http"]')) if (a.host !== location.host) { a.target = '_blank'; a.rel = 'noopener'; }

  // Google map loads only when asked, so the page stays light
  for (const box of $$('[data-map]')) {
    const btn = $('button', box);
    if (!btn) continue;
    btn.addEventListener('click', () => {
      const f = document.createElement('iframe');
      f.src = box.dataset.map;
      f.title = box.dataset.title || '';
      f.loading = 'lazy';
      f.referrerPolicy = 'no-referrer-when-downgrade';
      f.allowFullscreen = true;
      box.replaceChildren(f);
    });
  }
  // where a page may not show Google frames (the preview does this), say so and offer the Maps link instead
  document.addEventListener('securitypolicyviolation', e => {
    if (!/^(frame|child|default)-src/.test(e.effectiveDirective || e.violatedDirective || '')) return;
    for (const f of $$('[data-map] iframe')) {
      const p = document.createElement('p');
      p.className = 'map-off';
      p.append(T.map_blocked + ' ');
      const a = document.createElement('a');
      a.href = T.maps; a.target = '_blank'; a.rel = 'noopener'; a.textContent = T.open_maps;
      p.append(a);
      f.replaceWith(p);
    }
  });

  // fade things in as they scroll into view
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver(list => {
        for (const e of list) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      }, { rootMargin: '0px 0px -8% 0px' })
    : null;
  for (const el of $$('.rv, .s-beat')) io && !reduce ? io.observe(el) : el.classList.add('in');

  // key phrases in a page's opening statement: a highlighter runs over each one as it comes into view
  const marks = $$('.statement mark.hl');
  if (marks.length) {
    if (reduce || !('IntersectionObserver' in window)) marks.forEach(mk => mk.classList.add('on'));
    else {
      const mio = new IntersectionObserver(list => {
        let k = 0;
        for (const e of list) if (e.isIntersecting) {
          const mk = e.target, len = mk.textContent.length;
          mk.style.setProperty('--dl', (0.4 + k++ * 0.4).toFixed(2) + 's');
          mk.style.setProperty('--hl-t', Math.min(1.4, 0.45 + len * (T.code === 'zh' ? 0.07 : 0.025)).toFixed(2) + 's');
          mk.classList.add('on');
          mio.unobserve(mk);
        }
      }, { rootMargin: '0px 0px -10% 0px' });
      marks.forEach(mk => mio.observe(mk));
    }
  }

  // ---------- home: the opening page ----------
  const op = $('#opener');
  const root = document.documentElement;
  if (op) {
    const body = document.body;
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    // once someone has scrolled past the opening page, it lives on as the glowing button in the top bar
    let remembered = false;
    const remember = () => {
      if (remembered) return;
      remembered = true;
      try { localStorage.setItem('fs-opener-seen', root.dataset.opKey); } catch (e) {}
      for (const b of $$('[data-opb]')) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
    };
    const onScroll = () => {
      if (root.classList.contains('op-collapsed')) return body.classList.add('hdr-on');
      const past = op.getBoundingClientRect().bottom < 90;
      body.classList.toggle('hdr-on', past);
      if (past) remember();
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    onScroll();

    // the glowing button plays the opening page again from the top
    for (const b of $$('[data-opb],[data-replay]')) b.addEventListener('click', e => {
      e.preventDefault();
      root.classList.remove('op-collapsed');
      remembered = true;
      scrollTo({ top: 0, behavior: 'auto' });
      onScroll();
    });

    // "skip" and any link to #site: glide to the point where the site is fully uncovered
    for (const a of $$('a[href$="#site"]')) a.addEventListener('click', e => {
      if (new URL(a.href, location.href).pathname !== location.pathname) return;
      e.preventDefault();
      scrollTo({ top: op.offsetHeight, behavior: reduce ? 'auto' : 'smooth' });
      history.replaceState(null, '', '#site');
    });

    if (op.dataset.mode === 'xmas') {
      // twinkling stars, same pattern every visit
      let seed = 7;
      const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
      for (const box of $$('.x-stars', op)) {
        const out = [];
        for (let i = 0; i < +box.dataset.n; i++) {
          const s = (0.8 + rnd() * 2.2).toFixed(1);
          out.push(`<i style="left:${(rnd() * 100).toFixed(2)}%;top:${(rnd() * 96).toFixed(2)}%;--s:${s}px;--d:${(2.4 + rnd() * 3.6).toFixed(1)}s;--l:-${(rnd() * 6).toFixed(1)}s"></i>`);
        }
        box.innerHTML = out.join('');
      }
      // chimney smoke over the town picture
      const scene = $('#x-scene');
      if (scene) scene.insertAdjacentHTML('beforeend', [[21.13, 16.37], [47.78, 15.81], [74.02, 16.01], [97.8, 15.68]]
        .flatMap(([x, y], k) => [0, 2, 4].map(j => `<span class="x-puff" style="left:${x}%;top:${y}%;--l:-${(j + k * 0.7).toFixed(1)}s"></span>`)).join(''));
      // key phrases on the gift card: a highlighter runs over each one as it scrolls up into view
      const marks = $$('.x-tag mark.hl', op);
      if (reduce || !('IntersectionObserver' in window)) marks.forEach(mk => mk.classList.add('on'));
      else {
        const hio = new IntersectionObserver(list => {
          let k = 0;
          for (const e of list) if (e.isIntersecting) {
            const mk = e.target, len = mk.textContent.length;
            mk.style.setProperty('--dl', (k++ * 0.3).toFixed(2) + 's');
            mk.style.setProperty('--hl-t', Math.min(1.5, 0.45 + len * (T.code === 'zh' ? 0.06 : 0.02)).toFixed(2) + 's');
            mk.classList.add('on');
            hio.unobserve(mk);
          }
        }, { rootMargin: '0px 0px -30% 0px' });
        marks.forEach(mk => hio.observe(mk));
      }

      // stars brighten a touch while the page is moving
      const xo = $('#op-xmas');
      let twk = 0;
      if (xo && !reduce) addEventListener('scroll', () => {
        if (root.classList.contains('op-collapsed')) return;
        xo.classList.add('twk');
        clearTimeout(twk);
        twk = setTimeout(() => xo.classList.remove('twk'), 280);
      }, { passive: true });

      // one long thread of smoke from a town chimney, reaching up into the "when" section
      const trail = $('#x-trail'), s4 = $('.x-s4', op), town = $('#x-scene img', op);
      if (trail && s4 && town && xo && !reduce) {
        const CH = [74.02, 16.01]; // that chimney, in % of the town picture
        let n = 0;
        const place = () => {
          const b = xo.getBoundingClientRect(), sc = town.getBoundingClientRect(), r4 = s4.getBoundingClientRect();
          if (!b.height || !sc.width) return;
          const x = sc.left - b.left + sc.width * CH[0] / 100;
          const bottom = sc.top - b.top + sc.height * CH[1] / 100;
          const top = r4.top - b.top + r4.height * 0.3;
          const h = Math.max(240, bottom - top);
          const ps = Math.max(22, Math.min(34, sc.width * 0.024)); // puffs sized to the drawing, so the small phone town gets small smoke
          trail.style.cssText = `left:${x.toFixed(1)}px;top:${(bottom - h).toFixed(1)}px;height:${h.toFixed(0)}px;--h:${h.toFixed(0)}px;--t:${(h / 52).toFixed(1)}s;--ps:${ps.toFixed(0)}px`;
          // puffs close enough together to overlap into one thread
          const want = Math.max(40, Math.min(130, Math.round(h / (ps * 0.42))));
          if (want !== n) {
            n = want;
            let seed = 3;
            const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
            trail.innerHTML = Array.from({ length: n }, (_, i) =>
              `<i style="--l:calc(var(--t) * -${(i / n).toFixed(4)});--w:${(9 + rnd() * 8).toFixed(0)}px;--j:${((rnd() - .5) * 6).toFixed(1)}px"></i>`).join('');
          }
          trail.classList.add('on');
        };
        place();
        addEventListener('resize', place);
        town.addEventListener('load', place);
        if (document.fonts) document.fonts.ready.then(place);
        if ('ResizeObserver' in window) new ResizeObserver(place).observe(xo);
        if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => trail.classList.toggle('run', e.isIntersecting)).observe(trail);
        else trail.classList.add('run');
      }

      // countdown to Sunday 20 December 2026, 9:50 Bangkok time (UTC+7)
      const count = $('#x-count'), C = T.count || {};
      const start = Date.UTC(2026, 11, 20, 2, 50);
      const tick = () => {
        const ms = start - Date.now();
        if (ms > 0) {
          const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4);
          const pl = n => n === 1 ? '' : 's'; // {ds} {hs} {ms}: English plural endings (other languages leave them out)
          count.innerHTML = (d > 0 ? C.days : C.hours).replace('{d}', d).replace('{h}', h).replace('{m}', m)
            .replace('{ds}', pl(d)).replace('{hs}', pl(h)).replace('{ms}', pl(m));
        } else count.textContent = ms > -4 * 36e5 ? C.now : C.after;
      };
      if (count) { tick(); setInterval(tick, 30000); }
    }

    if (op.dataset.mode === 'story') {
      // the opening question floats up a word (or character) at a time
      const q = $('[data-float]', op);
      if (q && !reduce) {
        const text = q.textContent.trim();
        const seg = window.Intl && Intl.Segmenter
          ? new Intl.Segmenter(document.documentElement.lang, { granularity: T.code === 'zh' ? 'grapheme' : 'word' }) : null;
        const split = s => seg ? [...seg.segment(s)].map(x => x.segment) : (T.code === 'en' ? s.split(/(\s+)/) : [s]);
        q.setAttribute('aria-label', text);
        let i = 0;
        const boxes = $$('.ph', q);
        for (const box of boxes.length ? boxes : [q]) {
          const parts = split(box.textContent);
          box.textContent = '';
          for (const p of parts) {
            if (/^\s+$/.test(p)) { box.append(p); continue; }
            const s = document.createElement('span');
            s.className = 'w'; s.setAttribute('aria-hidden', 'true');
            s.style.setProperty('--i', i++);
            s.textContent = p;
            box.append(s);
          }
        }
        requestAnimationFrame(() => requestAnimationFrame(() => q.classList.add('go')));
      }
    }
  }

  // ---------- year page: grey out past dates, mark the next one, this month's reading (Bangkok time) ----------
  const cal = $('#yr-cal');
  if (cal) {
    const today = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
    // until Christmas Sunday the Christmas card above is the "next" event; after it, the list takes over
    const xm = $('#next-xmas'), xmasOver = today > '2026-12-20';
    if (xm && xmasOver) xm.hidden = true;
    let next = !xmasOver && !!xm;
    for (const li of $$('li', cal)) {
      if (li.dataset.end < today) li.classList.add('past');
      else if (!next) { li.classList.add('next'); next = true; }
    }
    const plan = $$('#yr-plan li');
    if (today.startsWith('2027-')) plan[+today.slice(5, 7) - 1]?.classList.add('now');
  }

  // ---------- year page: how far into 2027 we are (Bangkok time) ----------
  const yt = $('#yr-text');
  if (yt && T.year) {
    const start = Date.UTC(2026, 11, 31, 17), end = Date.UTC(2027, 11, 31, 17), now = Date.now();
    const fill = $('#yr-fill'), qs = $$('#yr-q li');
    let pct = 0;
    if (now < start) yt.textContent = T.year.before.replace('{d}', Math.ceil((start - now) / 864e5));
    else if (now < end) {
      pct = (now - start) / (end - start) * 100;
      const s = Math.floor(new Date(now + 7 * 36e5).getUTCMonth() / 3) + 1;
      yt.textContent = T.year.during.replace('{p}', Math.round(pct)).replace('{s}', s);
      qs[s - 1] && qs[s - 1].classList.add('now');
    } else { yt.textContent = T.year.after; pct = 100; }
    requestAnimationFrame(() => { fill.style.width = Math.max(pct, 1.2).toFixed(1) + '%'; });
  }
})();

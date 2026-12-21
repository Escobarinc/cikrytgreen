'use strict';
document.documentElement.classList.add('js');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(pointer: fine)').matches;

/* ---------- Před / Po: přetahování ---------- */
const stage = document.querySelector('.stage');
const range = document.getElementById('compare');
const hero = document.getElementById('hero');

function setSplit(v) {
  v = Math.max(0, Math.min(100, v));
  stage.style.setProperty('--split', v + '%');
  range.value = Math.round(v);
  range.setAttribute('aria-valuetext', `${Math.round(v)} % před rekultivací`);
}
function splitFromEvent(e) {
  const r = stage.getBoundingClientRect();
  setSplit(((e.clientX - r.left) / r.width) * 100);
}
let dragging = false, introRunning = false;
stage.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  introRunning = false;
  dragging = true;
  stage.classList.add('dragging');
  try { stage.setPointerCapture(e.pointerId); } catch {}
  splitFromEvent(e);
  range.focus({ preventScroll: true });
});
stage.addEventListener('pointermove', e => { if (dragging) splitFromEvent(e); });
const stopDrag = () => { dragging = false; stage.classList.remove('dragging'); };
stage.addEventListener('pointerup', stopDrag);
stage.addEventListener('pointercancel', stopDrag);
range.addEventListener('input', () => setSplit(+range.value));
const HOME = 50; // výchozí pozice dělicí čáry
setSplit(HOME);

/* úvodní "nápověda" – jezdec jednou přejede tam a zpět */
function introSweep() {
  if (reduceMotion) return;
  introRunning = true;
  const keys = [[0, HOME], [700, 25], [1500, 85], [2200, HOME]];
  const start = performance.now() + 900;
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  (function tick(now) {
    if (!introRunning) return;
    const t = now - start;
    if (t < 0) return requestAnimationFrame(tick);
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
        setSplit(v0 + (v1 - v0) * ease((t - t0) / (t1 - t0)));
        return requestAnimationFrame(tick);
      }
    }
    setSplit(HOME); introRunning = false;
  })(performance.now());
}
introSweep();

/* ---------- videa: synchronizace, pauza mimo obrazovku ---------- */
// videa před/po v Realizacích: hrají jen když jsou vidět a drží stejný čas
document.querySelectorAll('.cmp-video').forEach(box => {
  const vids = [...box.querySelectorAll('video')];
  if (reduceMotion) return;
  setInterval(() => { const [a, b] = vids; if (!a.paused && Math.abs(a.currentTime - b.currentTime) > .15) b.currentTime = a.currentTime; }, 1000);
  new IntersectionObserver(([en]) => vids.forEach(v => en.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: .2 }).observe(box);
});

/* ---------- 3D: naklápění dioramy podle myši ---------- */
if (!reduceMotion && finePointer) {
  let raf = 0;
  hero.addEventListener('pointermove', e => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      stage.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg');
      stage.style.setProperty('--rx', (-y * 9).toFixed(2) + 'deg');
    });
  });
  hero.addEventListener('pointerleave', () => {
    stage.style.setProperty('--ry', '0deg');
    stage.style.setProperty('--rx', '0deg');
  });

  /* karty služeb – 3D tilt, obrázek vystoupí dopředu */
  document.querySelectorAll('.card').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      card.style.setProperty('--ry', (x * 16).toFixed(2) + 'deg');
      card.style.setProperty('--rx', (-y * 14).toFixed(2) + 'deg');
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--rx', '0deg');
    });
  });
}

/* ---------- vstupní animace při scrollu ---------- */
document.querySelectorAll('.card').forEach((c, i) => c.style.setProperty('--i', i));
const io = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('in');
    io.unobserve(en.target);
    if (en.target.classList.contains('card')) {
      /* po doběhnutí animace vrátit kartu na transition (kvůli tiltu) */
      en.target.addEventListener('animationend', () => { en.target.style.opacity = 1; en.target.style.animation = 'none'; }, { once: true });
    }
  });
}, { threshold: .15 });
document.querySelectorAll('.card, .reveal').forEach(el => io.observe(el));

/* ---------- porovnání v Realizacích ---------- */
document.querySelectorAll('.cmp').forEach(c => {
  const r = c.querySelector('input');
  if (!r) return;
  const upd = () => c.style.setProperty('--split', r.value + '%');
  r.addEventListener('input', upd); upd();
});

/* ---------- menu ---------- */
const menu = document.querySelector('.mobile-menu'), nav = document.getElementById('navigation');
function closeMenu() { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); }
menu.addEventListener('click', () => { const open = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', String(open)); });
nav.addEventListener('click', closeMenu);

/* ---------- dialogy ---------- */
const modal = document.getElementById('modal'), content = document.getElementById('modal-content');
const services = [
  ['Rekultivace pozemků', 'Z dlouho neudržovaného pozemku uděláme využitelnou plochu — pro zahradu, stavbu i prodej.', ['Vyřezání náletů, ostružiní a přerostlé trávy', 'Kácení stromů včetně rizikového', 'Frézování pařezů a štěpkování větví', 'Likvidace invazivních rostlin', 'Odvoz a ekologická likvidace odpadu'], 'assets/bagr.webp'],
  ['Renovace a obnova zahrad', 'Oživíme starší zahradu tak, aby byla znovu krásná a snadno se o ni pečovalo.', ['Obnova trávníků, záhonů a dřevin', 'Doplnění výsadby a mulčování', 'Nové cesty, terasy a vstupní zóny', 'Úpravy okolí bazénu'], 'assets/renovace.webp'],
  ['Údržba zahrad a ploch', 'Pravidelná nebo jednorázová péče během celého roku.', ['Sečení a mulčování', 'Vertikutace a hnojení trávníku', 'Stříhání živých plotů', 'Prořez ovocných stromů', 'Sezónní a zimní údržba'], 'assets/travnik.webp'],
  ['Terénní úpravy', 'Připravíme pozemek pro trávník, výsadbu nebo stavbu.', ['Srovnání a modelace terénu', 'Odstranění kořenů a zlepšení půdy', 'Navezení ornice', 'Výkopové práce minibagrem', 'Demolice starých chatek'], 'assets/teren.webp']
];
let previousFocus = null;
function openModal(html) { previousFocus = document.activeElement; content.innerHTML = html; if (!modal.open) modal.showModal(); modal.querySelector('.close').focus(); }
function contact(selected = '') {
  openModal(`<h2 id="modal-title">Nezávazná poptávka</h2><p>Popište svůj pozemek a požadovanou službu. Pomůže i pár fotek. Nebo nám rovnou zavolejte na <a href="tel:+420770627372"><b>+420 770 627 372</b></a>.</p><form id="contact-form"><label>Jméno<input name="name" autocomplete="name" required></label><label>E-mail<input name="email" type="email" autocomplete="email" required></label><label>Služba<select name="service" required><option value="">Vyberte službu</option>${services.map(([name]) => `<option${name === selected ? ' selected' : ''}>${name}</option>`).join('')}</select></label><label>Popis<textarea name="message" required minlength="10"></textarea></label><p class="notice">Formulář zatím poptávku neodesílá. Pro jistotu nám zavolejte na číslo výše.</p><button class="pill primary" type="submit">Uložit návrh poptávky</button><div class="form-status" role="status"></div></form>`);
  const form = document.getElementById('contact-form');
  form.addEventListener('submit', e => {
    e.preventDefault(); if (!form.reportValidity()) return;
    try { localStorage.setItem('cikrytgreen-draft', JSON.stringify(Object.fromEntries(new FormData(form)))); form.querySelector('.form-status').textContent = 'Návrh uložen v tomto prohlížeči. Nebyl odeslán.'; }
    catch { form.querySelector('.form-status').textContent = 'Uložení není v tomto prohlížeči povoleno. Návrh nebyl odeslán.'; }
  });
}
const pages = {
  projects: () => openModal('<h2 id="modal-title">Ukázky realizací</h2><img class="modal-preview" src="assets/pozemek-po.webp" alt="Ilustrační vizualizace zahrady"><p>Ilustrační ukázka možné proměny pozemku. Fotky skutečných realizací doplníme.</p><button class="pill primary" data-dialog="contact">Poptat podobnou úpravu</button>'),
  references: () => openModal('<h2 id="modal-title">Reference</h2><p>Reference zákazníků budou brzy doplněny.</p><button class="pill primary" data-dialog="contact">Kontaktovat</button>'),
  about: () => openModal('<h2 id="modal-title">O nás</h2><p>CIKRYTGREEN — rekultivace, renovace a údržba pozemků a zahrad. Komplexní servis od vyčištění pozemku přes terénní úpravy až po dlouhodobou péči, s vlastní technikou a odvozem odpadu. Na větší zakázky jezdíme i mimo náš region.</p><button class="pill primary" data-dialog="contact">Nezávazná poptávka</button>'),
  contact: () => contact()
};
document.addEventListener('click', e => {
  const action = e.target.closest('[data-dialog]');
  if (action && pages[action.dataset.dialog]) { pages[action.dataset.dialog](); return; }
  const card = e.target.closest('[data-service]');
  if (card) {
    const [title, desc, items, img] = services[+card.dataset.service];
    openModal(`<img class="modal-preview" src="${img}" alt=""><h2 id="modal-title">${title}</h2><p>${desc}</p><ul class="modal-list">${items.map(i => `<li>${i}</li>`).join('')}</ul><button class="pill primary" data-select-service="${card.dataset.service}">Poptat službu</button>`);
  }
  const shot = e.target.closest('[data-photo]');
  if (shot) { openModal(`<img class="modal-photo" src="${shot.dataset.photo}" alt="${shot.querySelector('img').alt}">`); modal.classList.add('wide'); return; }
  const select = e.target.closest('[data-select-service]');
  if (select) contact(services[+select.dataset.selectService][0]);
});
modal.querySelector('.close').addEventListener('click', () => modal.close());
modal.addEventListener('click', e => { if (e.target === modal) { const r = modal.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close(); } });
modal.addEventListener('close', () => { modal.classList.remove('wide'); if (previousFocus && document.contains(previousFocus)) previousFocus.focus(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

/* ---------- automatické střídání před / po (každých 15 s, stírání zleva doprava) ---------- */
document.querySelectorAll('.cmp-auto').forEach(box => {
  const before = box.querySelector('.cmp-before');
  const tagL = box.querySelector('.cmp-tag.left'), tagR = box.querySelector('.cmp-tag.right');
  let showingAfter = false;
  const set = () => { tagL.classList.toggle('on', !showingAfter); tagR.classList.toggle('on', showingAfter); };
  set();
  if (reduceMotion) return;
  const wipe = () => {
    showingAfter = !showingAfter;
    // "po": vrstva "před" odjede doprava; "před": vrstva "před" znovu přijede zleva
    const frames = showingAfter
      ? [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }]
      : [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }];
    before.animate(frames, { duration: 1800, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
    box.style.setProperty('--edge', showingAfter ? 'right' : 'left');
    box.classList.remove('sweep'); void box.offsetWidth; box.classList.add('sweep');
    set();
  };
  setInterval(() => { if (!document.hidden) wipe(); }, 15000);
});

/* ---------- střídačka u zápatí: dodávky ↔ kontakt s animací, každých 5 s ---------- */
document.querySelectorAll('.swap').forEach(box => {
  const slides = [...box.querySelectorAll('.swap-slide')];
  let i = 0;
  if (reduceMotion) return;
  setInterval(() => { if (document.hidden) return;
    slides[i].classList.remove('on'); i = (i + 1) % slides.length; slides[i].classList.add('on'); }, 5000);
});

/* ---------- realizace: fotky jedou zprava doleva z rámečku do rámečku ---------- */
document.querySelectorAll('.reel').forEach(reel => {
  const track = reel.querySelector('.reel-track');
  if (reduceMotion) return;
  let busy = false, hover = false;
  reel.addEventListener('pointerenter', () => hover = true);
  reel.addEventListener('pointerleave', () => hover = false);
  setInterval(() => {
    if (busy || hover || document.hidden) return;
    const first = track.firstElementChild;
    const step = first.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0);
    busy = true;
    track.style.transition = 'transform 1.1s cubic-bezier(.65,0,.35,1)';
    track.style.transform = `translateX(${-step}px)`;
    track.addEventListener('transitionend', function done(e) {
      if (e.target !== track) return;
      track.removeEventListener('transitionend', done);
      track.style.transition = 'none'; track.append(first); track.style.transform = 'none';
      track.offsetWidth; busy = false;
    });
  }, 3500);
});

/* ---------- časté dotazy: otevírají se postupně při scrollu ---------- */
(() => {
  const items = [...document.querySelectorAll('.faq details')];
  if (!items.length) return;
  const manual = new WeakSet();
  items.forEach(d => d.querySelector('summary').addEventListener('click', () => manual.add(d)));
  let raf = 0;
  const update = () => {
    raf = 0;
    const line = innerHeight * .72;
    items.forEach(d => {
      if (manual.has(d)) return;
      const want = d.getBoundingClientRect().top < line;
      if (d.open !== want) d.open = want;
    });
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  addEventListener('resize', update);
  update();
})();

/* ---------- časté dotazy: levá část jede dolů až ke spodní hraně seznamu ---------- */
(() => {
  const wrap = document.querySelector('.faq-wrap'), head = wrap && wrap.querySelector('.block-head'), list = wrap && wrap.querySelector('.faq');
  if (!head || !list) return;
  let raf = 0;
  const place = () => {
    raf = 0;
    if (innerWidth <= 1040) { head.style.translate = ''; return; }
    const w = wrap.getBoundingClientRect(), lb = list.getBoundingClientRect().bottom;
    const max = Math.max(0, lb - w.top - head.offsetHeight);
    const y = Math.min(max, Math.max(0, 110 - w.top));
    head.style.translate = `0 ${y}px`;
  };
  const q = () => { if (!raf) raf = requestAnimationFrame(place); };
  addEventListener('scroll', q, { passive: true }); addEventListener('resize', q);
  new ResizeObserver(q).observe(list);
  place();
})();

/* ---------- nadpisy: odlesk při příjezdu ---------- */
if (!reduceMotion) {
  const shineIo = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.remove('shine'); void e.target.offsetWidth; e.target.classList.add('shine');
  }), { threshold: .8 });
  document.querySelectorAll('.block h2').forEach(h => shineIo.observe(h));
}

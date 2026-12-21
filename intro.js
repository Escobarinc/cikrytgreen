(() => {
  const film = document.getElementById('film');
  if (!film) return;
  const intro = document.getElementById('film-intro'), loop = document.getElementById('film-loop');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { film.classList.add('dusk'); film.style.setProperty('--dk', 1); document.documentElement.style.setProperty('--dk', 1); return; }

  const small = innerWidth <= 820;
  if (!intro.getAttribute('src')) intro.src = small ? 'assets/intro/intro-720.mp4' : 'assets/intro/intro.mp4';
  // smyčka se stahuje až když úvod běží, aby mu nebrala rychlost
  const needLoop = () => { if (!loop.getAttribute('src')) { loop.preload = 'auto'; loop.src = small ? 'assets/intro/loop-720.mp4' : 'assets/intro/loop.mp4'; } };
  intro.addEventListener('timeupdate', () => { if (intro.currentTime > 3) needLoop(); });

  // chvíli fotka, pak zahrada ožije
  // iPhone video sám nenačte – přehrávání se spustí rovnou (nečeká se na canplay)
  intro.muted = true; loop.muted = true;
  intro.addEventListener('playing', () => intro.classList.add('on'));
  loop.addEventListener('playing', () => loop.classList.add('on'));
  const tryPlay = () => { if (!film.classList.contains('night') && intro.paused && !intro.ended) intro.play().catch(() => {}); };
  setTimeout(tryPlay, 1200);
  // když telefon automatické přehrávání zablokuje (úsporný režim), rozjede se při prvním dotyku / posunu
  const kick = () => { tryPlay(); if (film.classList.contains('night') && loop.paused) { needLoop(); loop.play().catch(() => {}); } };
  ['touchstart', 'pointerdown', 'scroll', 'keydown'].forEach(n => addEventListener(n, kick, { once: true, passive: true }));

  // nápis se objeví při soumraku
  intro.addEventListener('timeupdate', () => {
    if (intro.duration && intro.currentTime / intro.duration > 0.66) film.classList.add('dusk');
  });

  // text pod nadpisem žloutne plynule s tím, jak video tmavne (stmívání 11,5–17,5 s)
  let dk = -1;
  const tick = () => {
    const d = film.classList.contains('night') ? 1 : Math.min(1, Math.max(0, (intro.currentTime - 11.5) / 6));
    // nadpis „Zahrada, kde se dobře sedí.“ přechází do obrysu o 2 s dřív (9,5–15,5 s)
    const h = film.classList.contains('night') ? 1 : Math.min(1, Math.max(0, (intro.currentTime - 9.5) / 6));
    film.style.setProperty('--dh', h.toFixed(3));
    if (Math.abs(d - dk) > .004) { dk = d; film.style.setProperty('--dk', d.toFixed(3)); document.documentElement.style.setProperty('--dk', d.toFixed(3)); }
    if (d < 1 || h < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  const rnd = (a, b) => a + Math.random() * (b - a);
  const stars = film.querySelector('.film-stars');
  for (let k = 0; k < 26; k++) {
    const el = document.createElement('i');
    el.style.cssText = `left:${rnd(2, 98)}%;top:${rnd(2, 18)}%;--d:${rnd(2.5, 6)}s;--o:-${rnd(0, 6)}s;scale:${rnd(.6, 1.3)}`;
    stars.append(el);
  }

  // film skončí na večerním záběru a plynule převezme nekonečná smyčka
  intro.addEventListener('ended', () => {
    film.classList.add('night');
    // po setmění se párty spustí sama
    if (wantParty) setTimeout(() => { if (!film.classList.contains('party-on')) startParty(); }, 1200);
    needLoop(); loop.play().then(() => loop.classList.add('on')).catch(() => {});
  });

  // bouřka pro párty: padající hvězdy, déšť, blesky (vytvoří se až při prvním spuštění)
  function buildStorm() {
    const stage = film.querySelector('.film-stage');
    const st = document.createElement('div'); st.className = 'storm'; st.setAttribute('aria-hidden', 'true');
    let h = '';
    for (let k = 0; k < 7; k++) h += `<i class="shoot" style="left:${rnd(30, 100)}%;top:${rnd(0, 22)}%;--t:${rnd(2.2, 4.2)}s;--dl:-${rnd(0, 4)}s"></i>`;
    for (let k = 0; k < 140; k++) h += `<i class="drop" style="left:${rnd(-5, 105)}%;--t:${rnd(.45, .8)}s;--dl:-${rnd(0, 1)}s;opacity:${rnd(.35, .9)}"></i>`;
    const bolt = '<svg viewBox="0 0 60 170"><path d="M34 0 L20 52 L33 56 L14 108 L27 111 L8 170 M20 52 L6 70 M14 108 L2 122"/></svg>';
    h += `<div class="bolt b1">${bolt}</div><div class="bolt b2">${bolt}</div>`;
    st.innerHTML = h; stage.append(st);
    const fl = document.createElement('div'); fl.className = 'storm-flash'; stage.append(fl);
  }

  // párty: v noci kliknutím na květináč se rozsvítí diskotéka a neonový nápis
  const pot = film.querySelector('.party-pot');
  const sw = film.querySelector('.party-switch');
  const syncSwitch = () => {
    const on = film.classList.contains('party-on');
    if (pot) { pot.setAttribute('aria-label', on ? 'Ukončit párty' : 'Spustit párty'); pot.querySelector('.pot-tip').textContent = on ? 'Konec párty?' : 'Zmáčkni mě!'; }
    if (sw) { sw.setAttribute('aria-pressed', String(on)); sw.setAttribute('aria-label', on ? 'Vypnout párty' : 'Zapnout párty'); sw.querySelector('b').textContent = on ? 'OFF' : 'ON'; }
  };
  // v pozadí se snáší 50 malých log na padáčcích (vytvoří se při prvním spuštění)
  function buildMinis() {
    const host = film.querySelector('.party-vans');
    const box = document.createElement('div'); box.className = 'minis'; box.setAttribute('aria-hidden', 'true');
    let h = '<svg width="0" height="0" style="position:absolute"><symbol id="mchute" viewBox="0 0 40 34"><path d="M2 14 Q20 -6 38 14 Q33 12 29 14 Q24.5 12 20 14 Q15.5 12 11 14 Q6.5 12 2 14Z" fill="#3e5e1e"/><path d="M11 14 Q11 3 20 2 Q15 5 15.5 13Z M29 14 Q29 3 20 2 Q25 5 24.5 13Z" fill="#f3f1ea"/><path d="M2 14 L16 33 M11 14 L18 33 M29 14 L22 33 M38 14 L24 33" stroke="#e9e4d8" stroke-width=".7" fill="none"/></symbol></svg>';
    for (let k = 0; k < 80; k++) {
      const depth = Math.random();                 // 0 = hodně daleko, 1 = blíž
      const size = 1.1 + depth * 2.2;              // šířka v cqw
      const dur = 16 - depth * 6 + rnd(-1.5, 1.5);
      h += `<div class="mini" style="left:${rnd(3, 95).toFixed(1)}%;--w:${size.toFixed(2)}cqw;--t:${dur.toFixed(1)}s;--dl:${(4.8 + rnd(0, 9)).toFixed(2)}s;--end:${rnd(36, 47).toFixed(1)};opacity:${(.45 + depth * .5).toFixed(2)};filter:blur(${((1 - depth) * .09).toFixed(2)}cqw) brightness(${(.6 + depth * .3).toFixed(2)})"><div class="sway" style="--sd:${rnd(2.2, 3.6).toFixed(2)}s;--sw:-${rnd(0, 3).toFixed(2)}s"><svg viewBox="0 0 40 34"><use href="#mchute"/></svg><i class="tag"><img src="assets/logo-light.png?v=2" alt=""></i></div></div>`;
    }
    box.innerHTML = h; host.prepend(box);
  }
  // světelná show jen po kliknutí na džbán, sama se nespouští
  var wantParty = false;
  function startParty() {
    film.classList.remove('show-over');
    if (!film.querySelector('.storm')) buildStorm();
    if (!film.querySelector('.minis')) buildMinis();
    film.classList.add('party-on');
    syncSwitch();
  }
  const toggleParty = () => {
    if (film.classList.contains('party-on')) { film.classList.remove('party-on'); syncSwitch(); }
    else startParty();
  };
  // klik na džbán: zahraje písnička a v 10,35 s se naráz spustí noc, dodávky, světla i padáky.
  // Písnička je jen v místním náhledu (na webu kvůli autorským právům není) – bez ní se párty spustí hned.
  const DROP = 10.35;
  let song = null, waiting = false;
  const goParty = () => {
    waiting = false;
    if (!film.classList.contains('night')) {
      intro.pause(); film.classList.add('dusk', 'night');
      needLoop(); loop.play().then(() => loop.classList.add('on')).catch(() => {});
    }
    startParty();
  };
  const watchDrop = () => {
    if (!waiting) return;
    if (song.currentTime >= DROP) goParty(); else requestAnimationFrame(watchDrop);
  };
  if (pot) pot.addEventListener('click', () => {
    if (film.classList.contains('party-on')) { toggleParty(); if (song) song.pause(); return; }
    if (waiting) return;
    if (!song) { song = new Audio('assets/hudba/party-song.mp3'); song.preload = 'auto'; }
    waiting = true;
    song.currentTime = 0;
    song.play().then(() => requestAnimationFrame(watchDrop)).catch(goParty);
  });
  // vypínač ukončí představení: párty zhasne, hudba se zastaví a vypínač zmizí
  if (sw) sw.addEventListener('click', () => {
    film.classList.remove('party-on'); film.classList.add('show-over'); syncSwitch();
    if (song) song.pause();
  });

  // mimo obrazovku pauza
  new IntersectionObserver(([e]) => {
    const v = loop.classList.contains('on') ? loop : intro;
    if (e.isIntersecting) { if (v.paused && !v.ended && v.classList.contains('on')) v.play().catch(() => {}); }
    else v.pause();
  }).observe(film);
})();

/* lesk tlačítek: každé tlačítko zná svou polohu ve skupině, aby pruh přejel plynule přes obě */
(() => {
  const box = document.querySelector('.film-actions');
  if (!box) return;
  const set = () => {
    const bs = [...box.querySelectorAll('.film-btn')], x0 = bs[0].getBoundingClientRect().left;
    const W = Math.max(...bs.map(b => b.getBoundingClientRect().right)) - x0;
    bs.forEach(b => { b.style.setProperty('--x', (b.getBoundingClientRect().left - x0) + 'px'); b.style.setProperty('--W', W + 'px'); });
  };
  set(); addEventListener('resize', set); addEventListener('load', set);
})();

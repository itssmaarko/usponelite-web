(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = document.getElementById('nav');
  const onNav = () => nav.classList.toggle('scrolled', scrollY > 20);
  onNav(); addEventListener('scroll', onNav, { passive: true });
  const burger = document.querySelector('.burger'), mnav = document.getElementById('mnav');
  const setMenu = open => { burger.setAttribute('aria-expanded', open); mnav.hidden = !open; nav.classList.toggle('scrolled', open || scrollY > 20); };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  mnav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  const rv = [...document.querySelectorAll('.rv')];
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const sib = [...e.target.parentElement.children].filter(n => n.classList.contains('rv'));
    e.target.style.transitionDelay = Math.min(sib.indexOf(e.target), 3) * 50 + 'ms';
    e.target.classList.add('in'); io.unobserve(e.target);
  }), { rootMargin: '0px 0px 10% 0px' });
  rv.forEach(el => io.observe(el));
  setTimeout(() => rv.forEach(el => el.classList.add('in')), 3000);

  document.querySelectorAll('[data-count]').forEach(el => {
    // Broj ljudi uživo s portala (free trial + Community chat + Davorov VIP, keš 10 min); bez odgovora ostaje upisani broj
    let done = false;
    if (el.dataset.live) fetch(el.dataset.live, { mode: 'cors' }).then(r => r.ok ? r.json() : null).then(j => {
      if (!j || !Number.isInteger(j.count) || j.count <= 0) return;
      el.dataset.count = j.count; if (done || reduce) el.textContent = j.count;
    }).catch(() => {});
    if (reduce) return;
    const t0 = performance.now(), d = 1600;
    const step = now => { const p = Math.min(1, (now - t0) / d); el.textContent = Math.round(+el.dataset.count * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); else done = true; };
    requestAnimationFrame(step);
  });

  // zakrivljeni zid snimki: klizi sam, povlači se mišem ili prstom
  const wall = document.getElementById('wall');
  if (!wall) return;
  const tiles = [...wall.querySelectorAll('.tile')], vids = tiles.map(t => t.querySelector('video'));
  const n = tiles.length;
  // Safari sakrije poster čim krene play(), a prvi kadar još nije stigao: slika ostaje ispod dok video ne krene
  tiles.forEach((t, i) => { const v = vids[i]; if (v.poster) t.style.backgroundImage = `url("${v.poster}")`;
    const on = () => t.classList.add('on'); v.addEventListener('playing', on); v.addEventListener('timeupdate', on, { once: true }); });
  let off = 0, vel = 0, dragging = false, lastX = 0, hover = false, inView = true;
  const speed = reduce ? 0 : 22; // px u sekundi
  wall.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; vel = 0; wall.classList.add('drag'); wall.setPointerCapture(e.pointerId); });
  wall.addEventListener('pointermove', e => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; off -= dx; vel = -dx * 60; });
  const end = () => { dragging = false; wall.classList.remove('drag'); };
  wall.addEventListener('pointerup', end); wall.addEventListener('pointercancel', end);
  wall.addEventListener('pointerenter', () => hover = true); wall.addEventListener('pointerleave', () => hover = false);
  let last = performance.now(), running = false, tw = 0, half = 0;
  const measure = () => { tw = tiles[0].offsetWidth; half = wall.offsetWidth / 2; };
  measure(); addEventListener('resize', measure, { passive: true }); addEventListener('load', measure);
  // Safari zna pokrenuti skriptu prije nego primijeni CSS: širina se mjeri ponovno čim se pločica ili zid promijene
  if (window.ResizeObserver) { const ro = new ResizeObserver(measure); ro.observe(tiles[0]); ro.observe(wall); }
  const start = () => { if (running) return; running = true; last = performance.now(); requestAnimationFrame(frame); };
  new IntersectionObserver(es => { inView = es[0].isIntersecting; if (inView) start(); else vids.forEach(v => v.pause()); }).observe(wall);
  const frame = now => {
    if (!inView) { running = false; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!dragging) { off += (hover ? speed * 0.25 : speed) * dt + vel * dt; vel *= Math.pow(0.04, dt); }
    const gap = tw * 0.14, step = tw + gap, total = step * n;
    tiles.forEach((t, i) => {
      let x = ((i * step - off) % total + total) % total; if (x > total / 2) x -= total;
      const k = Math.max(-1.4, Math.min(1.4, x / half));
      const ak = Math.abs(k);
      const rot = k * 32, z = -ak * ak * tw * 1.15, sc = 1;
      t.style.transform = `translateX(${x}px) translateZ(${z}px) rotateY(${rot}deg) scale(${sc})`;
      t.style.setProperty('--dim', Math.min(0.6, ak * 0.5).toFixed(3));
      t.style.zIndex = 100 - Math.round(ak * 50);
      const v = vids[i];
      if (inView && !reduce && ak < 1.05) { if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause();
    });
    requestAnimationFrame(frame);
  };
  start();
})();

// video "Tko smo mi": bez zvuka se vrti kad je na ekranu, klik ga pušta ispočetka s tonom
(() => {
  const v = document.getElementById('intro'), btn = document.getElementById('play');
  if (!v || !btn) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const label = btn.querySelector('span:last-child');
  const pauseI = '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>', playI = '<path d="M8 5.5v13l11-6.5z"/>';
  new IntersectionObserver(es => { const vis = es[0].isIntersecting; if (vis && v.muted && !reduce) v.play().catch(() => {}); if (!vis && v.muted) v.pause(); }, { threshold: .3 }).observe(v);
  btn.addEventListener('click', () => {
    if (v.muted) { v.muted = false; v.currentTime = 0; v.loop = false; v.play(); }
    else if (v.paused) v.play(); else v.pause();
  });
  const sync = () => {
    const on = !v.muted && !v.paused;
    btn.classList.toggle('on', on);
    btn.querySelector('svg').innerHTML = on ? pauseI : playI;
    label.firstChild.textContent = v.muted ? 'Pogledaj s tonom' : on ? 'Pauziraj' : 'Nastavi';
  };
  ['play', 'pause', 'volumechange'].forEach(ev => v.addEventListener(ev, sync));
  v.addEventListener('ended', () => { v.muted = true; v.loop = true; v.play(); });
})();

// video na stranici Pristup: Vimeo se učitava tek na klik (bez kolačića za praćenje)
document.querySelectorAll('.vm').forEach(el => {
  const b = el.querySelector('button');
  if (!b) return;
  b.addEventListener('click', () => {
    if (el.dataset.local) {
      const v = document.createElement('video');
      v.src = el.dataset.local; v.controls = true; v.autoplay = true; v.playsInline = true;
      v.setAttribute('aria-label', el.dataset.title || 'Video');
      el.replaceChildren(v); el.classList.add('on'); v.play().catch(() => {});
      return;
    }
    const f = document.createElement('iframe');
    f.src = el.dataset.src + (el.dataset.src.includes('?') ? '&' : '?') + 'autoplay=1&dnt=1&title=0&byline=0&portrait=0';
    f.allow = 'autoplay; fullscreen; picture-in-picture';
    f.allowFullscreen = true;
    f.title = el.dataset.title || 'Video';
    el.replaceChildren(f);
    el.classList.add('on');
  });
});

// poruke članova: strelice pomiču red za jednu karticu
(() => {
  const row = document.getElementById('msgs');
  if (!row) return;
  document.querySelectorAll('.msgs-b').forEach(b => b.addEventListener('click', () => {
    const card = row.querySelector('.msg');
    row.scrollBy({ left: (+b.dataset.d) * ((card ? card.offsetWidth : 340) + 18), behavior: 'smooth' });
  }));
})();

// kviz "Odakle kreneš?": dva pitanja, rezultat odmah (Marko 20. 12.)
(() => {
  const f = document.getElementById('qz');
  if (!f) return;
  const pick = () => {
    const a = (f.querySelector('input[name=q1]:checked') || {}).value, b = (f.querySelector('input[name=q2]:checked') || {}).value;
    if (!a || !b) return;
    const k = a === 'racun' ? 'c' : a === 'demo' ? 'd' : b === 'malo' ? 'a' : 'b';
    f.querySelectorAll('.qz-r').forEach(r => { r.hidden = r.dataset.r !== k; });
  };
  f.addEventListener('change', pick);
})();

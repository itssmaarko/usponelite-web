// Vodiči (16. 12.): označi gdje si u sadržaju i kalkulator veličine pozicije
(() => {
  const links = [...document.querySelectorAll('.toc a')];
  const heads = links.map(a => document.getElementById(a.hash.slice(1))).filter(Boolean);
  if (heads.length) {
    const on = id => links.forEach(a => a.classList.toggle('on', a.hash === '#' + id));
    const io = new IntersectionObserver(es => {
      const vis = es.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (vis.length) on(vis[0].target.id);
    }, { rootMargin: '-90px 0px -65% 0px' });
    heads.forEach(h => io.observe(h));
  }
  document.querySelectorAll('.toc-m a').forEach(a => a.addEventListener('click', () => a.closest('details').open = false));

  const c = document.getElementById('calc');
  if (!c) return;
  const f = c.querySelector('form'), $ = n => f.elements[n];
  const out = n => c.querySelector(`[name="${n}"]`);
  const money = v => v.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' $';
  const num = el => parseFloat(String(el.value).replace(',', '.'));
  const run = () => {
    const acc = num($('acc')), risk = num($('risk')), sl = num($('sl'));
    const sym = $('sym').value;
    const ok = acc > 0 && risk > 0 && sl > 0;
    const riskUsd = ok ? acc * risk / 100 : 0;
    // 1 standardni lot = 10 $ po pipu (EURUSD, GBPUSD, zlato s pipom od 0,10 $)
    const lots = ok ? Math.floor(riskUsd / (sl * 10) * 100) / 100 : 0;
    out('o-risk').value = ok ? money(riskUsd) : '-';
    out('o-lot').value = ok ? (lots >= 0.01 ? lots.toLocaleString('de-DE', { minimumFractionDigits: 2 }) + ' lota' : 'zu klein') : '-';
    out('o-pip').value = ok && lots >= 0.01 ? money(lots * 10) : '-';
    const note = c.querySelector('.calc-note');
    if (!ok) note.textContent = 'Gib Kontogröße, Risiko und Stop-Loss ein.';
    else if (lots < 0.01) note.textContent = 'Mit diesem Risiko und so einem weiten Stop-Loss passt selbst das kleinste Lot (0,01) nicht. Zieh den Stop-Loss enger oder steig nicht ein.';
    else if (risk > 5) note.textContent = 'Mehr als 5 % Risiko pro Trade heißt: Ein paar Verluste in Folge treffen dich hart. Wir würden es senken.';
    else note.textContent = sym === 'XAUUSD' ? `Ein Stop-Loss von ${sl} Pips bei Gold ist eine Kursbewegung von ${(sl / 10).toLocaleString('de-DE')} $.` : `Ein Stop-Loss von ${sl} Pips ist eine Bewegung von ${(sl / 10000).toFixed(4).replace('.', ',')}.`;
  };
  f.addEventListener('input', run); f.addEventListener('submit', e => e.preventDefault());
  run();
})();

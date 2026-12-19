// Kalkulator pozicije (16. 12.): lot iz rizika, stop lossa i valute računa. Tečajevi ECB (frankfurter.dev), rezerva u data-rates.
(() => {
  const root = document.getElementById('kc');
  if (!root) return;
  const f = root.querySelector('form');
  const SYMS = JSON.parse(root.dataset.syms);
  let RATES = JSON.parse(root.dataset.rates); // valuta po 1 USD
  const KEY = 'ue-kalkulator';
  const $ = n => f.elements[n];
  const out = n => root.querySelector(`[name="${n}"]`);
  const val = n => { const el = [...f.querySelectorAll(`[name="${n}"]`)]; const r = el.find(e => e.type === 'radio'); return r ? el.find(e => e.checked).value : el[0].value; };
  const num = s => parseFloat(String(s).replace(/\s/g, '').replace(',', '.'));
  const fmt = (v, d = 2) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
  const fmtP = (v, d) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: false });
  const sign = c => c === 'EUR' ? '€' : '$';
  const money = (v, c) => fmt(v) + '\u00a0' + sign(c);
  const lotStr = (l, d = 2) => fmt(l, d) + '\u00a0Lot';

  // spremljene postavke (samo u ovom pregledniku)
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    ['acc', 'risk', 'sl', 'rr', 'sym', 'n', 'opv'].forEach(k => { if (s[k] != null && $(k)) $(k).value = s[k]; });
    ['cur', 'rmode', 'slmode'].forEach(k => { if (s[k]) { const r = f.querySelector(`[name="${k}"][value="${s[k]}"]`); if (r) r.checked = true; } });
  } catch (e) {}

  fetch('https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR,JPY,CHF,CAD,GBP')
    .then(r => r.ok ? r.json() : null).then(j => { if (j && j.rates) { RATES = { ...RATES, ...j.rates }; run(); } }).catch(() => {});

  const bar = root.querySelector('.kc-bar'), res = root.querySelector('.kc-out');
  if ('IntersectionObserver' in window) {
    let formIn = false, resIn = false;
    const upd = () => bar.hidden = !(formIn && !resIn) || innerWidth > 980;
    new IntersectionObserver(e => { e.forEach(x => { if (x.target === res) resIn = x.isIntersecting; else formIn = x.isIntersecting; }); upd(); }).observe(res);
    new IntersectionObserver(e => { formIn = e[0].isIntersecting; upd(); }).observe(f);
  }
  function run() {
    const cur = val('cur'), rmode = val('rmode'), slmode = val('slmode'), sym = $('sym').value;
    const S = SYMS[sym];
    root.querySelector('.kc-cur').textContent = sign(cur);
    root.querySelector('.kc-rl').textContent = rmode === 'pct' ? 'Risiko pro Trade (%)' : `Risiko pro Trade (${sign(cur)})`;
    root.querySelector('.kc-pips').hidden = slmode !== 'pips';
    root.querySelector('.kc-slu').textContent = S.pts ? 'Stop-Loss (Punkte)' : 'Stop-Loss (Pips)';
    root.querySelector('.kc-price').hidden = slmode !== 'price';
    root.querySelector('.kc-other').hidden = sym !== 'OTHER';
    root.querySelectorAll('.chips button').forEach(b => { b.hidden = rmode !== 'pct'; b.classList.toggle('on', rmode === 'pct' && num($('risk').value) === num(b.dataset.risk)); });

    const acc = num($('acc').value), risk = num($('risk').value), rr = num($('rr').value), n = +$('n').value;
    let pips = NaN, entry = NaN, slp = NaN, dir = 0;
    if (slmode === 'pips') pips = num($('sl').value);
    else { entry = num($('entry').value); slp = num($('slp').value); if (entry > 0 && slp > 0 && entry !== slp) { dir = entry > slp ? 1 : -1; pips = Math.abs(entry - slp) / S.pip; } }
    // vrijednost pipa za 1 lot, u valuti računa
    let pvUsd = sym === 'OTHER' ? num($('opv').value) : S.pv / (S.cur === 'USD' ? 1 : RATES[S.cur]);
    const pvAcc = cur === 'USD' ? pvUsd : pvUsd * RATES.EUR;
    const riskAmt = rmode === 'pct' ? acc * risk / 100 : risk;
    const ok = acc > 0 && risk > 0 && pips > 0 && pvAcc > 0;

    try { localStorage.setItem(KEY, JSON.stringify({ acc: $('acc').value, risk: $('risk').value, sl: $('sl').value, rr: $('rr').value, sym, n: $('n').value, opv: $('opv').value, cur, rmode, slmode })); } catch (e) {}

    const set = (k, v) => out(k).value = v;
    const warn = root.querySelector('.kc-warn'), split = root.querySelector('.kc-split'), copy = root.querySelector('.kc-copy');
    const formula = root.querySelector('.kc-formula'), ser = root.querySelector('.kc-ser');
    warn.hidden = true; split.hidden = true; copy.hidden = true;
    if (!ok) {
      ['o-lot', 'o-risk', 'o-real', 'o-pip', 'o-sl', 'o-tp', 'o-win'].forEach(k => set(k, '-'));
      formula.textContent = slmode === 'price' ? 'Gib Einstiegskurs und Stop-Loss ein.' : 'Gib Kontogröße, Risiko und Stop-Loss ein.';
      ser.innerHTML = ''; bar.querySelector('b').textContent = '-'; return;
    }
    const raw = riskAmt / (pips * pvAcc);
    const step = S.step || 0.01, ld = step < 0.01 ? 3 : 2;
    const per = Math.floor(raw / n / step + 1e-9) * step;
    const total = per * n;
    const real = total * pips * pvAcc;
    const pctOf = v => acc > 0 ? ' (' + fmt(v / acc * 100, 2) + '\u00a0%)' : '';
    const ptDist = pips * S.pip;

    set('o-lot', per >= step - 1e-9 ? lotStr(total, ld) : 'zu klein');
    bar.querySelector('b').textContent = per >= step - 1e-9 ? lotStr(n > 1 ? per : total, ld) + (n > 1 ? ' × ' + n : '') : 'zu klein';
    set('o-risk', money(riskAmt, cur) + pctOf(riskAmt));
    set('o-real', per >= step - 1e-9 ? money(real, cur) + pctOf(real) : '-');
    set('o-pip', per >= step - 1e-9 ? money(total * pvAcc, cur) + (S.pts ? ' po bodu' : ' po pipu') : money(pvAcc, cur) + ' za 1 lot');
    root.querySelector('.kc-pl').textContent = S.pts ? 'Punktwert für diese Position' : 'Pipwert für diese Position';
    const unit = S.pts ? 'bodova' : 'pipsa';
    set('o-sl', fmt(pips, pips % 1 ? 1 : 0) + ' ' + unit + (S.pts ? '' : ' = ' + fmtP(ptDist, S.dec > 3 ? 4 : S.dec) + ' Kursbewegung'));
    if (rr > 0) {
      const tpPips = pips * rr;
      set('o-tp', (dir ? 'cijena ' + fmtP(entry + dir * tpPips * S.pip, S.dec) + ', ' : '') + fmt(tpPips, tpPips % 1 ? 1 : 0) + ' ' + unit + ' od ulaza');
      set('o-win', per >= step - 1e-9 ? money(real * rr, cur) + pctOf(real * rr) : '-');
    } else { set('o-tp', '-'); set('o-win', '-'); }
    if (per >= step - 1e-9) {
      copy.hidden = false; copy.dataset.v = fmt(n > 1 ? per : total, ld);
      copy.textContent = n > 1 ? `Kopiraj ${fmt(per, ld)} (po ulazu)` : 'Lotgröße kopieren';
      if (n > 1) { split.hidden = false; split.textContent = `${n} Einstiege mit je ${lotStr(per, ld)}. Jeder Einstieg hat denselben Stop-Loss.`; }
    }
    // upozorenja
    const w = [];
    if (per < step - 1e-9) w.push(`Selbst das kleinste Lot (${fmt(step, ld)}) passt nicht in dieses Risiko: Mit ${fmt(step, ld)} Lot${n > 1 ? ' pro Einstieg' : ''} würdest du ${money(step * n * pips * pvAcc, cur)} verlieren. Zieh den Stop-Loss enger, nimm weniger Einstiege oder lass den Trade aus.`);
    else if (real < riskAmt * 0.8) w.push(`Durch das Abrunden auf ${fmt(step, ld)} riskierst du ${money(real, cur)} statt ${money(riskAmt, cur)}.`);
    const rp = riskAmt / acc * 100;
    if (rp > 5) w.push('Mehr als 5 % Risiko pro Trade heißt: Ein paar Verluste in Folge werfen dich weit zurück. Wir würden es senken.');
    if (rr > 0 && rr < 1) w.push('Dein Ziel liegt näher als dein Stop-Loss: Um im Plus zu bleiben, musst du mehr als die Hälfte deiner Trades gewinnen.');
    if (w.length) { warn.hidden = false; warn.textContent = w.join(' '); }
    // objašnjenje
    const pvTxt = S.pts ? `${money(pvAcc, cur)} pro Punkt bei 1 Lot` + (sym !== 'OTHER' ? ' (OANDA)' : '')
      : `${fmt(S.pv, 0)} ${S.cur} pro Pip bei 1 Lot` + (S.cur !== cur ? ` = ${money(pvAcc, cur)} zum EZB-Kurs` : '');
    formula.textContent = `Rizik ${money(riskAmt, cur)} / (${fmt(pips, pips % 1 ? 1 : 0)} ${unit} × ${money(pvAcc, cur)}) = ${fmt(raw, 3)} lota` +
      (n > 1 ? `, aufgeteilt auf ${n} Einstiege und abgerundet = ${fmt(per, ld)} pro Einstieg.` : `, abgerundet = ${fmt(total, ld)}.`) + ` Vrijednost ${S.pts ? 'boda' : 'pipa'}: ${pvTxt}.`;
    // niz gubitaka
    const r = (per >= step - 1e-9 ? real : riskAmt) / acc;
    ser.innerHTML = [3, 5, 10].map(k => `<div><span>${k} gubitaka</span><b>${money(acc * Math.pow(1 - r, k), cur)}</b></div>`).join('');
  }

  f.addEventListener('input', run); f.addEventListener('change', run); f.addEventListener('submit', e => e.preventDefault());
  root.querySelectorAll('.chips button').forEach(b => b.addEventListener('click', () => { $('risk').value = b.dataset.risk.replace('.', ','); run(); }));
  root.querySelector('.kc-copy').addEventListener('click', e => {
    const b = e.currentTarget, t = b.textContent;
    navigator.clipboard && navigator.clipboard.writeText(b.dataset.v.replace(',', '.')).then(() => { b.textContent = 'Kopiert'; setTimeout(() => b.textContent = t, 1400); });
  });
  run();
})();

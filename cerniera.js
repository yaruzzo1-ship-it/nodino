// Il calendario di jeans si apre e si chiude con una cerniera: il cursore scende lungo il bordo destro e il telo si apre dietro di lui. Chiudendo, risale.
// Come in punti.js: il lembo si disegna una volta e poi scorre, insieme al ritaglio. Niente si ridisegna a ogni fotogramma.
{
  const el = document.getElementById('p-cal'), calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const APRE = 520, CHIUDE = 420;
  const SOPRA = 34, RAME = '#e3a76b', SCURO = '#7a4a22', NASTRO = '#111a2e'; // SOPRA: posto per il cursore sotto il lembo
  const telaio = document.createElement('div'), fila = document.createElement('i'), lembo = document.createElement('canvas'), c = lembo.getContext('2d');
  telaio.id = 'cerniera'; telaio.hidden = true; telaio.setAttribute('aria-hidden', 'true'); telaio.append(fila, lembo); document.body.append(telaio);
  let mosse = [], W = 0, H = 0, X = 0, coda = 0; // coda: quanto è lungo il lembo aperto dietro al cursore
  const bordo = (v) => { const u = Math.min(1, Math.max(0, 1 - v / coda)); return X * (1 - u * u * (3 - 2 * u)); }; // v da 0 (tutto aperto) a coda (al cursore)
  const dente = (x, y, k) => { c.save(); c.translate(x, y); c.rotate(k); c.fillStyle = SCURO; c.fillRect(-7, -1.2, 8, 4); c.fillStyle = RAME; c.fillRect(-7, -2, 8, 3); c.restore(); };
  const tondo = (x, y, w, h, r, colore) => { c.fillStyle = colore; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  function disegna() {
    const r = el.getBoundingClientRect(); telaio.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; if (r.width === W && r.height === H) return;
    W = r.width; H = r.height; X = W - 13; coda = Math.round(H * .62); const dpr = Math.min(2, devicePixelRatio || 1), alto = coda + SOPRA;
    lembo.width = W * dpr; lembo.height = alto * dpr; lembo.style.cssText = `width:${W}px;height:${alto}px`; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.lineWidth = 9; c.strokeStyle = NASTRO; c.beginPath(); for (let v = 0; v <= coda; v += 8) c.lineTo(bordo(v), v); c.lineTo(X, coda); c.stroke();
    for (let v = 3; v < coda; v += 7) dente(bordo(v), v, -Math.atan2(bordo(v + 3) - bordo(v - 3), 6));
    c.translate(X, coda); tondo(-10, -11, 21, 24, 6, '#5e3214'); tondo(-9, -12, 19, 22, 6, '#d58b4d'); tondo(-5, -9, 3, 14, 1, '#f5c795'); tondo(-2, 2, 6, 6, 1, '#5e3214'); tondo(-4, 6, 10, 26, 4, '#c67a3f'); tondo(-1.5, 22, 5, 6, 2, '#5e3214'); // il cursore con la linguetta
  }
  function muovi(apre) {
    if (mosse.some((m) => m.playState === 'running')) return mosse.forEach((m) => m.reverse()); // cambiato idea a metà: torna indietro da dov'è
    if (calmo.matches) return;
    disegna(); telaio.hidden = false;
    const da = -SOPRA, a = H + coda + SOPRA, verso = (f) => (apre ? [da, a] : [a, da]).map(f), tempo = { duration: apre ? APRE : CHIUDE, easing: 'cubic-bezier(.4, .1, .5, 1)' }; // dove va il cursore
    const ritaglio = (y) => { const p = [[W, y - coda - 3 * H], [0, y - coda - 3 * H]]; for (let k = 0; k <= 24; k++) p.push([bordo(k / 24 * coda), y - coda + k / 24 * coda]); p.push([W, y]); return `polygon(${p.map(([x, v]) => `${x.toFixed(1)}px ${v.toFixed(1)}px`).join(',')})`; };
    mosse = [el.animate(verso((y) => ({ visibility: 'visible', clipPath: ritaglio(y) })), tempo), lembo.animate(verso((y) => ({ transform: `translateY(${y - coda}px)` })), tempo), fila.animate(verso((y) => ({ clipPath: `inset(${y}px 0 0 0)` })), tempo)];
    mosse[0].onfinish = () => { telaio.hidden = true; };
  }
  let era = el.classList.contains('aperto');
  new MutationObserver(() => { const ora = el.classList.contains('aperto'); if (ora !== era) { era = ora; muovi(ora); } }).observe(el, { attributeFilter: ['class'] }); // vale per ogni modo di aprirlo e chiuderlo
}

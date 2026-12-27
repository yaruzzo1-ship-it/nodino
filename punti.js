// Quando tocchi qualcosa, quello che compare o si seleziona si lavora a maglia: 0,35 secondi, una riga dopo l'altra.
// Un ritaglio a gradini scopre il pezzo già fatto; sul bordo scorrono le ultime file, in lana accesa, con le asole vive e il filo che le lavora.
// Ritaglio e non maschera: una maschera ridisegna tutti i punti a ogni fotogramma, e le tendine andavano a scatti.
// Al contrario si scuce: quello che si deseleziona e l'elenco che si chiude si disfano dal basso, riga dopo riga.
// Solo dopo un tocco: mai all'avvio, mai quando arrivano dati dalla rete. Tasti e scritte funzionano già dal primo istante.
{
  const DURATA = 350, LARGO = 9, RIGA = 8, SCALINI = 6, ALTO = RIGA * (SCALINI + 5);
  const base = (i, n) => RIGA * (4 + SCALINI - Math.round(i / (n - 1) * SCALINI)); // ogni punto è un po' più indietro di quello prima
  const svg = (dentro, w, h) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${dentro}</svg>`)}")`;
  // un filo: sotto più largo e scuro, sopra il colore della lana
  let lana = '', scura = '';
  const linea = (d, s) => [[scura, s + 1.3], [lana, s - .4]].map(([c, w]) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`).join('');
  // i gradini del bordo di n punti: [da, a, quanto è avanti]
  const gradini = (n) => { const g = []; for (let i = 0; i < n; i++) { const b = base(i, n) - 2, u = g.at(-1); if (u && u[2] === b) u[1] = (i + 1) * LARGO; else g.push([i * LARGO, (i + 1) * LARGO, b]); } return g; };
  const poligono = (punti) => `polygon(${punti.map(([x, y]) => `${x}px ${y}px`).join(',')})`;
  // le ultime tre file di n punti, con le asole vive
  const disegna = (n) => {
    let punti = '', asole = '';
    for (let i = 0; i < n; i++) {
      const x = i * LARGO, y = base(i, n), c = x + LARGO / 2;
      for (const r of [1, 2, 3]) { const b = y + 4 - r * RIGA; punti += `M${x + 1.9} ${b - 5}Q${x + 1.8} ${b} ${c - .7} ${b + 4}M${x + LARGO - 1.9} ${b - 5}Q${x + LARGO - 1.8} ${b} ${c + .7} ${b + 4}`; }
      asole += `M${c - 2.6} ${y - 3}C${c - 4} ${y + 8} ${c + 4} ${y + 8} ${c + 2.6} ${y - 3}`;
    }
    return linea(punti, 3.2) + linea(asole, 1.9);
  };
  const N = 60, W = N * LARGO, scale = gradini(N).reverse(); // più largo di qualunque telefono
  const M = 130, L = M * LARGO, scaleLato = gradini(M); // le tendine a destra: lo stesso bordo in piedi, più alto di qualunque telefono
  // Le strisce si disegnano una volta per maglione, già colorate, e restano in memoria: durante l'animazione si spostano e basta.
  let vivi, apre, disfa, filo, riccio, tinta, pronte;
  const tingi = () => {
    const c = getComputedStyle(document.documentElement).getPropertyValue('--Forte').trim(); if (c === tinta) return;
    tinta = lana = c; scura = '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * .5).toString(16).padStart(2, '0')).join('');
    const lato = disegna(M);
    vivi = svg(disegna(N), W, ALTO); apre = svg(`<g transform="translate(0 ${L}) rotate(-90)">${lato}</g>`, ALTO, L); disfa = svg(`<g transform="translate(${ALTO}) rotate(90)">${lato}</g>`, ALTO, L);
    filo = svg(linea('M56 3C36 8 58 28 38 32S10 26 16 44S48 46 36 66S10 74 6 86', 3.4), 60, 90);
    riccio = svg(linea('M2 14' + 'q5 -16 10 0t10 0'.repeat(9), 3.2), 184, 28); // la lana disfatta resta arricciata
    pronte = [vivi, apre, disfa, filo, riccio].map((u) => { const im = new Image(); im.src = u.slice(5, -2); return im; });
  };
  tingi(); new MutationObserver(tingi).observe(document.documentElement, { attributeFilter: ['data-maglia'] });

  const lanaViva = (u) => `background-image:${u.replace(/"/g, '&quot;')}`;
  const stendi = (stile, dentro) => { const t = document.createElement('div'); t.className = 'telaio'; t.setAttribute('aria-hidden', 'true'); t.style.cssText = stile; t.innerHTML = dentro; document.body.append(t); return t; };
  const muovi = (telaio, da, a, tempo) => { for (const p of telaio.children) { const m = p.animate({ transform: [da, a] }, tempo); m.onfinish = m.oncancel = () => telaio.remove(); } };

  // Le tendine a destra: da sinistra a destra, sia quando si lavorano sia quando si disfano.
  const tendina = (el, su) => {
    const largo = el.offsetWidth, alto = el.offsetHeight, sx = document.documentElement.clientWidth - largo - (parseFloat(getComputedStyle(el).right) || 0), da = -ALTO - 8, a = largo + 8;
    const tempo = { duration: DURATA, easing: 'cubic-bezier(.35, .1, .4, 1)', id: 'maglia' };
    // 8 pixel in più attorno: il cordoncino sta fuori dal riquadro
    const pezzo = (x) => poligono(su ? [[-8, -8], ...[...scaleLato].reverse().flatMap(([a1, b1, q]) => [[x + q, L - b1 || -8], [x + q, L - a1]]), [-8, L]]
      : [[largo + 20, -8], ...scaleLato.flatMap(([a1, b1, q]) => [[x + ALTO - q, a1 || -8], [x + ALTO - q, b1]]), [largo + 20, L]]);
    el.animate([da, a].map((x) => ({ transform: 'none', visibility: 'visible', pointerEvents: su ? 'auto' : 'none', clipPath: pezzo(x) })), tempo);
    const y = Math.round(alto * .42), punta = base(Math.round((su ? L - y : y) / LARGO), M); // il filo parte dal punto che si sta lavorando
    const telaio = stendi(`left:0;top:${el.offsetTop}px;width:100%;height:${alto}px;z-index:9`, `<i style="width:${ALTO}px;height:${L}px;${lanaViva(su ? apre : disfa)}"></i><b style="width:184px;height:28px;top:${y - 14}px;left:${su ? punta : ALTO - punta - 184}px;${lanaViva(riccio)}"></b>`);
    muovi(telaio, `translateX(${sx + da}px)`, `translateX(${sx + a}px)`, tempo);
  };

  const lavora = (els) => {
    const misure = els.map((el) => [el, el.getBoundingClientRect(), getComputedStyle(el).borderRadius]); // prima si misura tutto, poi si scrive
    for (const [el, q, tondo] of misure) {
      const H = q.height, tempo = { duration: DURATA, easing: `steps(${Math.max(6, Math.min(18, Math.round(H / RIGA)))}, end)`, id: 'maglia' };
      const su = -ALTO - 8, giu = H + 6;
      el.animate([su, giu].map((y) => ({ clipPath: poligono([[-8, -8], [W, -8], ...scale.flatMap(([a1, b1, q1]) => [[b1, y + q1], [a1 || -8, y + q1]])]) })), tempo);
      const telaio = stendi(`left:${q.left}px;top:${q.top}px;width:${q.width}px;height:${H}px;border-radius:${tondo};z-index:${el.closest('.pannello, .alta, .basso') ? 9 : 3}`, // mai davanti al tasto Conferma, che sta a 4
        `<i style="width:${W}px;height:${ALTO}px;${lanaViva(vivi)}"></i>` + (H > 90 && q.width > 150 ? `<b style="right:0;left:auto;width:60px;height:90px;top:${base(Math.floor(q.width / LARGO) - 1, N)}px;${lanaViva(filo)}"></b>` : ''));
      if (el.closest('dialog') && telaio.showPopover) { telaio.popover = 'manual'; telaio.showPopover(); } // le finestre stanno sopra a tutto: anche la striscia, ma fuori dalla loro maschera
      muovi(telaio, `translateY(${su}px)`, `translateY(${giu}px)`, tempo);
    }
  };

  const bordoSotto = (y) => poligono([[-8, -8], [W, -8], ...scale.flatMap(([a1, b1, q1]) => [[b1, y + q1], [a1 || -8, y + q1]])]);
  const strisciaSotto = (largo) => `<i style="width:${W}px;height:${ALTO}px;${lanaViva(vivi)}"></i><b style="right:0;left:auto;width:184px;height:28px;top:${base(Math.max(0, Math.floor(largo / LARGO) - 9), N) + 4}px;${lanaViva(riccio)}"></b>`;

  // Com'era un tasto acceso, per poterlo disfare dopo che la pagina l'ha già spento: una copia con lo stile già risolto.
  const STILI = ['display', 'placeContent', 'alignItems', 'justifyContent', 'padding', 'font', 'lineHeight', 'textAlign', 'textShadow', 'color', 'background', 'borderRadius', 'boxShadow', 'clipPath', 'opacity'];
  const copia = (el) => {
    const c = el.cloneNode(true), veri = [el, ...el.querySelectorAll('*')], finti = [c, ...c.querySelectorAll('*')];
    veri.forEach((v, i) => { const s = getComputedStyle(v); for (const k of STILI) finti[i].style[k] = s[k]; });
    c.style.cssText += ';width:100%;height:100%;min-height:0;margin:0;border:0'; c.className = ''; c.removeAttribute('aria-pressed'); return c; // non è più un tasto: guarda() non lo deve contare
  };
  const scuci = ({ c, z }, el) => {
    const q = el.getBoundingClientRect(), dove = `left:${q.left}px;top:${q.top}px;width:${q.width}px;height:${q.height}px;z-index:${z}`, tempo = { duration: DURATA, easing: 'cubic-bezier(.4, 0, .5, 1)', id: 'maglia' };
    const giu = q.height + 6, su = -ALTO - 8, vecchio = stendi(dove, ''); vecchio.append(c);
    vecchio.animate({ clipPath: [bordoSotto(giu), bordoSotto(su)] }, tempo).onfinish = () => vecchio.remove();
    muovi(stendi(dove + `;border-radius:${getComputedStyle(el).borderRadius}`, strisciaSotto(q.width)), `translateY(${giu}px)`, `translateY(${su}px)`, tempo);
  };
  // «Da fare» si chiude: l'elenco si disfa dal basso e quello che c'è sotto sale insieme al bordo. Alla fine si chiude davvero.
  const chiudi = (d) => {
    const s = getComputedStyle(d), q = d.getBoundingClientRect(), resta = d.firstElementChild.offsetHeight + ['borderTopWidth', 'borderBottomWidth', 'paddingTop', 'paddingBottom'].reduce((n, k) => n + parseFloat(s[k]), 0), via = q.height - resta;
    const tempo = { duration: DURATA, easing: 'cubic-bezier(.4, 0, .5, 1)', fill: 'forwards', id: 'maglia' }, giu = q.height + 6, su = resta - RIGA * 4;
    const mosse = [d.animate({ clipPath: [bordoSotto(giu), bordoSotto(su)] }, tempo), ...[...document.querySelectorAll('#modulo-voce, .ultimi, #ultimi')].map((e) => e.animate({ transform: ['none', `translateY(${-via}px)`] }, tempo))];
    muovi(stendi(`left:${q.left}px;top:${q.top + resta}px;width:${q.width}px;height:${via + ALTO}px;z-index:3`, strisciaSotto(q.width)), `translateY(${giu - resta}px)`, `translateY(${su - resta}px)`, tempo);
    mosse[0].onfinish = mosse[0].oncancel = () => { d.open = false; mosse[0].oncancel = null; mosse.forEach((m) => m.cancel()); };
  };

  // Le finestre (Modifica, Nuova routine, Impostazioni…) si disfano dal basso mentre si chiudono. Restano a schermo per quei 0,35 secondi grazie a tema.css.
  const disfaFinestra = (d) => {
    const q = d.getBoundingClientRect(), tempo = { duration: DURATA, easing: 'cubic-bezier(.4, 0, .5, 1)', fill: 'forwards', id: 'maglia' }, giu = q.height + 6, su = -ALTO - 8;
    const m = d.animate({ clipPath: [bordoSotto(giu), bordoSotto(su)] }, tempo); m.onfinish = () => setTimeout(() => m.cancel(), 80);
    const t = stendi(`left:${q.left}px;top:${q.top}px;width:${q.width}px;height:${q.height}px;border-radius:12px;z-index:9`, strisciaSotto(q.width));
    if (t.showPopover) { t.popover = 'manual'; t.showPopover(); }
    muovi(t, `translateY(${giu}px)`, `translateY(${su}px)`, tempo);
  };
  document.addEventListener('close', (e) => { if (e.target.matches('dialog') && !calmo.matches && vede(e.target)) disfaFinestra(e.target); }, true); // «close» non risale: si prende in discesa

  const calmo = matchMedia('(prefers-reduced-motion: reduce)'), COMPARE = 'dialog, .pannello, #dafare, #dacomprare, #date, #opzioni, #fasce, #quantita, #blocco-reparti, #dove, #corso, #notifica, #ripeti, #fatto, .azione, #errore, #m-errore, #r-errore, #p-errore';
  const vede = (el) => !el.closest('#p-cal') && el.checkVisibility({ visibilityProperty: true }); // il calendario è di jeans: si apre con la cerniera (cerniera.js)
  const chi = (b) => (b.matches('.tondo') ? 'v ' + b.closest('ul').id + b.closest('li').textContent.replace('✓', '') : b.parentNode.id + ' ' + b.textContent); // lo stesso tasto, acceso o spento
  // com'è la pagina adesso: cosa si vede, cosa è scelto o spuntato, quali righe ci sono
  const guarda = () => ({
    visti: new Set([...document.querySelectorAll(COMPARE)].filter(vede)),
    scelti: new Map([...document.querySelectorAll('button[aria-pressed="true"], li.fatta .tondo')].filter(vede).map((b) => [chi(b), b])),
    righe: new Map([...document.querySelectorAll('#aperti li, #comprare li, #scelte')].map((r) => [r.textContent, r])),
  });
  let prima = null, tocco = -1e9;
  document.addEventListener('click', (e) => {
    tocco = performance.now(); prima = calmo.matches ? null : guarda(); if (!prima) return;
    prima.copie = new Map([...prima.scelti].filter(([, b]) => !b.closest('dialog')).map(([k, b]) => [k, { c: copia(b), z: b.closest('.pannello, .alta, .basso') ? 9 : 3 }]));
    const d = e.target.closest('summary')?.parentNode;
    if (d?.matches('#dafare[open], #dacomprare[open]')) { e.preventDefault(); if (!d.getAnimations().length) chiudi(d); }
  }, true);
  document.addEventListener('click', () => {
    if (!prima) return;
    const dopo = guarda(), nuovi = [...dopo.visti].filter((e) => !prima.visti.has(e));
    for (const cosa of ['scelti', 'righe']) for (const [k, e] of dopo[cosa]) if (!prima[cosa].has(k)) nuovi.push(e);
    for (const e of prima.visti) if (e.matches('.pannello') && !dopo.visti.has(e)) tendina(e, false);
    const spenti = [...prima.copie].filter(([k]) => !dopo.scelti.has(k)); prima = null;
    if (spenti.length) { const ora = new Map([...document.querySelectorAll('button[aria-pressed="false"]')].filter(vede).map((b) => [chi(b), b])); for (const [k, x] of spenti) if (ora.has(k)) scuci(x, ora.get(k)); }
    for (const e of new Set(nuovi)) if (e.matches('.pannello')) tendina(e, true);
    lavora([...new Set(nuovi)].filter((e) => !e.matches('.pannello') && vede(e) && !nuovi.some((n) => n !== e && n.contains(e))));
  });
  document.addEventListener('toggle', (e) => { if (e.target.matches('details[open]') && performance.now() - tocco < 400 && !calmo.matches) lavora([...e.target.children].filter((f) => f.tagName !== 'SUMMARY' && vede(f))); }, true);
  document.addEventListener('change', (e) => { if (e.target.matches('select') && !calmo.matches) lavora([e.target]); });
}

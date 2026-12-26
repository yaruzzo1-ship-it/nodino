// La scelta del maglione: la fascia tra il nome e le impostazioni. Il maglione scelto è già addosso dalla prima riga della pagina (vedi <head>).
{
  const nomi = { natale: 'Natale', uccellini: 'Uccellini', bosco: 'Bosco', marinaio: 'Marinaio', pecorelle: 'Pecorelle', halloween: 'Halloween', pinguini: 'Pinguini' };
  const pagina = document.documentElement, finestra = document.getElementById('maglioni'), lista = document.getElementById('lista-maglioni');
  const segna = () => {
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(pagina).getPropertyValue('--Base').trim();
    for (const b of lista.children) b.setAttribute('aria-pressed', b.dataset.maglia === pagina.dataset.maglia);
  };
  for (const [id, nome] of Object.entries(nomi)) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.maglia = id; b.innerHTML = `<span>${nome}</span>`;
    b.onclick = () => { pagina.dataset.maglia = id; localStorage.setItem('promemoria.maglia', id); segna(); finestra.close(); };
    lista.append(b);
  }
  segna();
  document.getElementById('maglie').onclick = () => finestra.showModal();
  finestra.onclick = (e) => { if (e.target === finestra) finestra.close(); };
}

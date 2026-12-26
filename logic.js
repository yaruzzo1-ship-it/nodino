// Logica pura dell'app: nel browser sono funzioni globali, in Node un modulo.
// Le liste devono restare identiche alle opzioni di Notion e di gas/Codice.gs (lo controlla un test).
const CATEGORIE = [
  '🧹 Pulizie', '🔧 Manutenzione', '🧾 Bollette e burocrazia', '🚗 Macchina', '🐾 Animali',
  '📦 Commissioni', '👪 Famiglia', '🏥 Salute', '🏠 Varie',
];
const TIPI_EVENTO = [
  '📋 Appuntamento', '🍻 Uscita con amici', '🏠 Serata da me', '🎉 Festa', '🎟️ Concerto o spettacolo',
  '✈️ Viaggio o gita', '👪 Famiglia', '🇮🇹 Festività', '📌 Altro',
];
const FASI = [
  '📖 Teoria', '✍️ Esercizi', '💻 Codice o progetto', '📄 Tesina o relazione', '🎤 Presentazione',
  '🔁 Ripasso', "📋 Prenotazione seduta d'esame", '🎓 Esame',
];
const NOTIFICHE = ['⏰ Al momento', '🔔 10 min prima', '🔔 30 min prima', '🔔 1 ora prima', '📆 Il giorno prima'];
// Senza scelta esplicita la sincronizzazione avvisa il giorno prima: per un promemoria da fare lo stesso giorno non va bene.
const NOTIFICA_DI_DEFAULT = { promemoria: NOTIFICHE[0], evento: NOTIFICHE[4] };
const RIPETI = ['Ogni giorno', 'Giorni feriali', 'Ogni settimana', 'Ogni 2 settimane', 'Ogni mese', 'Ogni anno'];
const UNITA_ROUTINE = ['giorni', 'settimane', 'mesi', 'anni'];
const LISTE = ['🛒 Supermercato', '✨ Extra', '📦 Amazon e online'];
const REPARTI = [
  '🥦 Frutta e verdura', '🥩 Carne e pesce', '🧀 Latticini e uova', '🍝 Dispensa', '🧊 Surgelati',
  '🥤 Bevande', '🧻 Casa e pulizia', '🧴 Igiene e cura', '🐾 Animali', '📦 Altro',
];
const SCELTE = { promemoria: CATEGORIE, evento: TIPI_EVENTO, task: FASI, spesa: LISTE };

const due = (n) => String(Math.floor(Math.abs(n))).padStart(2, '0');

const giornoLocale = (d) => `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}`;

function piuGiorni(giorno, n) {
  const [a, m, g] = giorno.split('-').map(Number);
  return giornoLocale(new Date(a, m - 1, g + n, 12));
}

// Data e ora dei campi del telefono nel formato di Notion, con il fuso di quel giorno (ora legale compresa).
function quandoDa(data, ora) {
  if (!data) return '';
  if (!ora) return data;
  const [a, m, g] = data.split('-').map(Number);
  const [h, min] = ora.split(':').map(Number);
  const fuso = -new Date(a, m - 1, g, h, min).getTimezoneOffset();
  return `${data}T${ora.slice(0, 5)}:00${fuso < 0 ? '-' : '+'}${due(fuso / 60)}:${due(fuso % 60)}`;
}

const unaRiga = (t) => String(t || '').replace(/[\r\n]+/g, ' ').trim();

// `campi` sono i valori del modulo; lancia un Error con il messaggio da mostrare.
function creaVoce(campi, oggi, id) {
  const { tipo } = campi;
  const titolo = unaRiga(campi.titolo).slice(0, 200);
  if (!titolo) throw new Error('Scrivi cosa devi segnare.');
  if (tipo === 'spesa') {
    return {
      id, tipo, titolo, scelta: campi.lista || LISTE[0], reparto: campi.reparto || '',
      quantita: unaRiga(campi.quantita).slice(0, 100), nota: unaRiga(campi.nota).slice(0, 500),
      quando: '', corso: '', notifica: '', ripeti: '', dove: '',
    };
  }
  if (tipo === 'routine') { // «quando» è il giorno dell'ultima volta: la prossima la calcola Notion
    const ogni = Number(campi.ogni);
    if (!(Number.isInteger(ogni) && ogni >= 1 && ogni <= 365)) throw new Error('Scrivi ogni quanto si ripete (da 1 a 365).');
    if (!UNITA_ROUTINE.includes(campi.unita)) throw new Error('Scegli giorni, settimane, mesi o anni.');
    const ultima = campi.data || oggi;
    if (ultima > oggi) throw new Error('L’ultima volta non può essere nel futuro.');
    return { id, tipo, titolo, quando: ultima, scelta: '', corso: '', notifica: '', ripeti: '', dove: '', nota: unaRiga(campi.nota).slice(0, 500), ogni, unita: campi.unita };
  }
  const ripeti = tipo === 'task' ? '' : campi.ripeti || '';
  if (!campi.data && campi.ora) throw new Error('Hai messo l’ora: metti anche la data.');
  if (!campi.data && ripeti) throw new Error('Per ripetere serve la data.');
  if (tipo === 'task' && campi.data && campi.data < oggi) {
    throw new Error('Scadenza nel passato: non finirebbe su Calendar.');
  }
  return {
    id, tipo, titolo,
    quando: quandoDa(campi.data, campi.ora),
    scelta: { promemoria: campi.categoria, evento: campi.tipoEvento, task: campi.fase }[tipo] || '',
    corso: tipo === 'task' ? campi.corso || '' : '',
    notifica: tipo === 'task' ? '' : campi.notifica || NOTIFICA_DI_DEFAULT[tipo] || '',
    ripeti,
    dove: tipo === 'evento' ? unaRiga(campi.dove).slice(0, 200) : '',
    nota: unaRiga(campi.nota).slice(0, 500),
  };
}

// Toglie l'ultima voce segnata. Se può essere già partita, va detto anche allo script.
function annullaUltimo({ coda, storico, daAnnullare }, adesso) {
  const [ultima, ...resto] = storico;
  const voce = coda.find((v) => v.id === ultima.id);
  const partita = !voce || (!voce.errore && voce.nonPrima <= adesso);
  return {
    coda: coda.filter((v) => v.id !== ultima.id),
    storico: resto,
    daAnnullare: partita ? [...daAnnullare, ultima.id] : daAnnullare,
  };
}

const daInviare = (coda, adesso) => coda.filter((v) => !v.errore && v.nonPrima <= adesso);

function dopoInvio(coda, salvati, scartati) {
  const errori = new Map(scartati.map((s) => [s.id, s.errore]));
  return coda
    .filter((v) => !salvati.includes(v.id))
    .map((v) => (errori.has(v.id) ? { ...v, errore: errori.get(v.id) } : v));
}

// Le date con l'ora arrivano da Notion anche in UTC: contano giorno e ora del telefono.
const giornoDi = (quando) => (quando.length > 10 ? giornoLocale(new Date(quando)) : quando);

// La lista salvata può essere di ieri: da 3 giorni fa a fra tre giorni (eventi, voli e compleanni solo da oggi), senza le spuntate partite (dopo SPUNTA_MS).
const daMostrare = (lista, oggi, spunte = [], adesso = 0) => {
  const sparite = new Set(spunte.filter((s) => s.nonPrima <= adesso).map((s) => s.id));
  return lista.filter((v) => {
    const g = giornoDi(v.quando);
    return g >= piuGiorni(oggi, ['evento', 'quota', 'compleanno', 'volo'].includes(v.tipo) ? 0 : -3) && g <= piuGiorni(oggi, 3) && !sparite.has(v.id);
  });
};

// La spesa da prendere, divisa per lista, senza le spuntate partite.
function perLista(voci, spunte = [], adesso = 0) {
  const sparite = new Set(spunte.filter((s) => s.nonPrima <= adesso).map((s) => s.id));
  return LISTE
    .map((titolo) => ({ titolo, voci: voci.filter((v) => v.lista === titolo && !sparite.has(v.id)) }))
    .filter((g) => g.voci.length);
}

// I gruppi dell'elenco, con il loro colore; quelli vuoti non ci sono.
function raggruppa(voci, oggi) {
  const gruppi = [
    ['Scaduti', 'rosso', (g) => g < oggi],
    ['Oggi', 'arancio', (g) => g === oggi],
    ['Domani', 'giallo', (g) => g === piuGiorni(oggi, 1)],
    ['Dopodomani', 'giallo', (g) => g === piuGiorni(oggi, 2)],
    ['Tra tre giorni', 'blu', (g) => g > piuGiorni(oggi, 2)],
  ];
  return gruppi
    .map(([titolo, colore, dentro]) => ({ titolo, colore, voci: voci.filter((v) => dentro(giornoDi(v.quando))) }))
    .filter((g) => g.voci.length);
}

function quandoBreve(quando, oggi) {
  const g = giornoDi(quando);
  const nome = g === oggi ? 'oggi' : g === piuGiorni(oggi, -1) ? 'ieri' : g === piuGiorni(oggi, 1) ? 'domani' : `${g.slice(8, 10)}/${g.slice(5, 7)}`;
  if (quando.length <= 10) return nome;
  const d = new Date(quando);
  return `${nome} ${due(d.getHours())}:${due(d.getMinutes())}`;
}

// Le ore dei tasti rapidi sotto i giorni.
const FASCE = [['Mattina', '09:00'], ['Pomeriggio', '15:00'], ['Tramonto', '18:00'], ['Sera', '21:00']];
const SPUNTA_MS = 30000; // quanto una spunta o una modifica si può annullare prima di partire

// Giorno e ora del telefono di una data di Notion, per i campi del modulo di modifica.
function dataOra(quando) {
  if (quando.length <= 10) return { data: quando, ora: '' };
  const d = new Date(quando);
  return { data: giornoLocale(d), ora: `${due(d.getHours())}:${due(d.getMinutes())}` };
}

// Solo quello che è cambiato rispetto alla voce, oppure null; lancia un Error con il messaggio da mostrare.
function campiModifica(v, campi) {
  const titolo = unaRiga(campi.titolo).slice(0, 200);
  if (!titolo) throw new Error('Il titolo non può restare vuoto.');
  const nuovi = titolo === v.titolo ? {} : { titolo };
  if (v.tipo === 'spesa') {
    const quantita = unaRiga(campi.quantita).slice(0, 100);
    if (quantita !== (v.quantita || '')) nuovi.quantita = quantita;
    if (campi.lista !== v.lista) nuovi.lista = campi.lista;
  } else {
    if (!campi.data) throw new Error('La data non si può togliere.');
    const prima = dataOra(v.quando);
    if (campi.data !== prima.data || campi.ora !== prima.ora) nuovi.quando = quandoDa(campi.data, campi.ora);
    if (campi.nota !== undefined) {
      const nota = unaRiga(campi.nota).slice(0, 500);
      if (nota !== (v.nota || '')) nuovi.nota = nota;
    }
    if (campi.notifica !== undefined && campi.notifica !== (v.notifica || '')) nuovi.notifica = campi.notifica; // '' = automatica
    if (v.tipo === 'routine' && campi.ogni !== undefined) {
      const ogni = Number(campi.ogni);
      if (!(Number.isInteger(ogni) && ogni >= 1 && ogni <= 365)) throw new Error('Scrivi ogni quanto si ripete (da 1 a 365).');
      if (ogni !== v.ogni) nuovi.ogni = ogni;
      if (campi.unita !== v.unita) nuovi.unita = campi.unita;
    }
  }
  return Object.keys(nuovi).length ? nuovi : null;
}

// La lista di Notion con sopra le modifiche non ancora arrivate, nell'ordine in cui sono state fatte.
const applica = (lista, modifiche) => lista.map((v) => modifiche
  .filter((m) => m.id === v.id)
  .reduce((voce, { id, tipo, mod, nome, nonPrima, ...campi }) => ({ ...voce, ...campi }), v));

// Cosa toglie il tasto «Annulla» di una sezione: l'ultima spunta, modifica o eliminazione che non è ancora partita.
function ultimaAzione(spunte, modifiche, adesso, spesa, eliminate = []) {
  return [...spunte.map((voce) => ({ che: 'spunta', voce })), ...modifiche.map((voce) => ({ che: 'modifica', voce })),
    ...eliminate.map((voce) => ({ che: 'elimina', voce }))]
    .filter(({ voce }) => voce.nonPrima > adesso && (voce.tipo === 'spesa') === spesa)
    .sort((a, b) => b.voce.nonPrima - a.voce.nonPrima)[0] || null;
}

// «ogni 2 settimane», «ogni giorno»: ogni quanto si ripete una routine.
const ogniTesto = (v) => (v.ogni === 1 ? { giorni: 'ogni giorno', settimane: 'ogni settimana', mesi: 'ogni mese', anni: 'ogni anno' }[v.unita] : `ogni ${v.ogni} ${v.unita}`);

// Giorni da oggi (negativi se passati); null senza data.
function giorniMancanti(quando, oggi) {
  if (!quando) return null;
  const t = (g) => Date.UTC(...g.split('-').map((n, i) => (i === 1 ? n - 1 : Number(n))));
  return Math.round((t(giornoDi(quando)) - t(oggi)) / 86400000);
}

// Colore dell'urgenza: r scaduto, a oggi, g domani, b entro tre giorni, n più avanti o senza data.
function urgenza(quando, oggi) {
  const n = giorniMancanti(quando, oggi);
  return n === null ? 'n' : n < 0 ? 'r' : n === 0 ? 'a' : n === 1 ? 'g' : n <= 3 ? 'b' : 'n';
}

// I gruppi della tendina «Promemoria», già in ordine di data; quelli vuoti non ci sono.
function raggruppaTutti(voci, oggi) {
  const gruppi = [['Scaduti', 'r'], ['Oggi', 'a'], ['Domani', 'g'], ['Entro tre giorni', 'b'], ['Entro una settimana', 'b'], ['Più avanti', 'n'], ['Senza data', 'n']];
  const di = (v) => {
    if (!v.quando) return 'Senza data';
    const n = giorniMancanti(v.quando, oggi);
    return n < 0 ? 'Scaduti' : n === 0 ? 'Oggi' : n === 1 ? 'Domani' : n <= 3 ? 'Entro tre giorni' : n <= 7 ? 'Entro una settimana' : 'Più avanti';
  };
  return gruppi.map(([titolo, classe]) => ({ titolo, classe, voci: voci.filter((v) => di(v) === titolo) })).filter((g) => g.voci.length);
}

// Task e piani di studio sono università (verde), le routine di allenamento sono allenamento (blu/viola).
// Anche esami e scadenze di studio (eventi) sono università, in verde.
const categoria = (v) => (v.tipo === 'task' || v.tipo === 'quota' || (v.tipo === 'evento' && /esame|scadenza di studio/i.test(v.scelta || '')) ? 'uni' : v.tipo === 'routine' && /allenamento/i.test(v.zona || '') ? 'alle' : '');

// L'emoji di una categoria («🧾 Bollette e burocrazia»): la prima parola, se non è una parola vera.
function emojiDi(scelta) {
  const prima = (scelta || '').split(' ')[0];
  return /[\p{L}\p{N}]/u.test(prima) ? '' : prima;
}

if (typeof module !== 'undefined') {
  module.exports = {
    CATEGORIE, TIPI_EVENTO, FASI, NOTIFICHE, NOTIFICA_DI_DEFAULT, RIPETI, SCELTE, LISTE, REPARTI, raggruppa, perLista,
    giorniMancanti, urgenza, raggruppaTutti, categoria, emojiDi, ogniTesto, UNITA_ROUTINE, FASCE, SPUNTA_MS, dataOra, campiModifica, applica, ultimaAzione, giornoLocale, piuGiorni, quandoDa, creaVoce, annullaUltimo, daInviare, dopoInvio, daMostrare, quandoBreve,
  };
}

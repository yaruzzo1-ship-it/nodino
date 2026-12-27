// Cambia il numero a ogni modifica dell'app, altrimenti il telefono tiene la versione vecchia.
// Se cambia il disegno dell'icona cambia anche il nome dei file icon-*: con lo stesso nome Chrome tiene l'icona vecchia sulla schermata Home.
const CACHE = 'promemoria-v31';
const FILE = ['./', 'index.html', 'logic.js', 'manifest.webmanifest', 'icon-192-v30.png', 'icon-512-v30.png',
  'maglioni.css', 'tema.css', 'maglioni.js', 'punti.js', 'cerniera.js', 'filo.woff', 'filo-grasso.woff', 'bosco-fascia.webp', 'bosco-orlo.webp', 'halloween-fascia.webp', 'halloween-orlo.webp', 'maglia-calma.webp', 'maglia.webp', 'marinaio-fascia.webp', 'marinaio-orlo.webp', 'natale-fascia.webp', 'natale-orlo.webp', 'pecorelle-fascia.webp', 'pecorelle-orlo.webp', 'pinguini-fascia.webp', 'pinguini-orlo.webp', 'uccellini-fascia.webp', 'uccellini-orlo.webp',
  'bosco-fregio.webp', 'bosco-ornamenti.webp', 'halloween-fregio.webp', 'halloween-ornamenti.webp', 'marinaio-fregio.webp', 'marinaio-ornamenti.webp', 'natale-fregio.webp', 'natale-ornamenti.webp', 'pecorelle-fregio.webp', 'pecorelle-ornamenti.webp', 'pinguini-fregio.webp', 'pinguini-ornamenti.webp', 'uccellini-fregio.webp', 'uccellini-ornamenti.webp'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FILE.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((nomi) => Promise.all(nomi.filter((n) => n.startsWith('promemoria-') && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE)
    .then((c) => c.match(e.request, { ignoreSearch: true }))
    .then((r) => r || fetch(e.request)));
});

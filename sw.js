// Service worker : garde l'appli en cache pour qu'elle s'ouvre sans connexion.
// Stratégie : réseau d'abord (toujours la dernière version quand il y a du réseau),
// cache en secours (hors ligne ou réseau trop lent). Les données de l'appli ne passent
// jamais par ici : elles restent dans le navigateur de l'appareil.
// À chaque nouvelle version de l'appli, changer le numéro ci-dessous.
const VERSION_CACHE = 'budget-v0.24.1';

const FICHIERS = [
  './', './index.html', './manifest.webmanifest', './lucide.min.js', './css/styles.css',
  './icones/icone-180.png', './icones/icone-192.png', './icones/icone-512.png', './icones/icone-maskable-512.png',
  './js/app.js', './js/budgets.js', './js/calculs.js', './js/categories.js', './js/dates.js', './js/db.js',
  './js/format.js', './js/journal.js', './js/ligne-operation.js', './js/operations.js', './js/poches.js',
  './js/recalage.js', './js/recurrents.js', './js/saisie.js', './js/sauvegarde.js', './js/seed.js',
  './js/ui.js', './js/verrou.js',
  './js/ecrans/accueil.js', './js/ecrans/budgets.js', './js/ecrans/categories.js', './js/ecrans/epargne.js',
  './js/ecrans/fiche-categorie.js', './js/ecrans/historique.js', './js/ecrans/journal.js',
  './js/ecrans/objectif.js', './js/ecrans/recurrents.js', './js/ecrans/reglages.js', './js/ecrans/repartition.js'
];

const DELAI_RESEAU_MS = 4000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION_CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(noms => Promise.all(noms.filter(n => n !== VERSION_CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  e.respondWith((async () => {
    const cache = await caches.open(VERSION_CACHE);
    try {
      const reponse = await Promise.race([
        fetch(req),
        new Promise((_, rejet) => setTimeout(() => rejet(new Error('delai')), DELAI_RESEAU_MS))
      ]);
      if (reponse && reponse.ok) cache.put(req, reponse.clone());
      return reponse;
    } catch {
      const enCache = await cache.match(req, { ignoreSearch: true });
      if (enCache) return enCache;
      if (req.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});

// Игра без интернета. Номер версии и список файлов ставит tests/release.mjs.
const VERSION = 'k9122b36e70';
const FILES = ['./','assets/font-cyr.woff2','assets/font-lat.woff2','assets/icon-180.png','assets/icon-192.png','assets/icon-512.png','index.html','manifest.webmanifest','src/album.js','src/beasts.js','src/cities.js','src/dom.js','src/draw.js','src/gl.js','src/hand.js','src/helper.js','src/hud.js','src/i18n.js','src/main.js','src/melody.js','src/paint.js','src/paper.js','src/paper2.js','src/save.js','src/shaders.js','src/share.js','src/sky.js','src/songs.js','src/sound.js','src/style.css','src/synth.js','src/tour.js','src/towns.js','src/towns2.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});

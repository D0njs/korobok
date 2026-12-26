// Игра без интернета. Номер версии и список файлов ставит tests/release.mjs.
const VERSION = 'k52d89984c9';
const FILES = ['./','assets/font-cyr.woff2','assets/font-lat.woff2','assets/icon-180.png','assets/icon-192.png','assets/icon-512.png','index.html','manifest.webmanifest','src/art-attic.js','src/art-blizzard.js','src/art-boss.js','src/art-cast.js','src/art-emblems.js','src/art-foes.js','src/art-forest.js','src/art-fx.js','src/art-gl.js','src/art-kit.js','src/art-kitchen.js','src/art-match.js','src/art-sea.js','src/art-stage.js','src/art-theatre.js','src/art-worlds.js','src/art.js','src/audio.js','src/bosses.js','src/boxes.js','src/dom.js','src/draw.js','src/end.js','src/foes.js','src/goals.js','src/hazards.js','src/hud.js','src/i18n.js','src/icons.js','src/label.js','src/main.js','src/matches.js','src/music.js','src/names.js','src/progress.js','src/render.js','src/save.js','src/shaders.js','src/sim.js','src/style.css','src/table.js','src/ui.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});

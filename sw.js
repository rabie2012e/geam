/* صلواتي — يخلّي الصفحة تشتغل بدون إنترنت */
const CACHE = "salawati-v3";
const FILES = [
  "salawati.html",
  "app.html",
  "manifest.json",
  "salawati-192.png",
  "salawati-512.png",
  "salawati-180.png",
  "salawati-32.png",
  "shot-times.png",
  "shot-streak.png",
  "shot-qibla.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if(e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      // نخزّن نسخة لو كانت من موقعنا
      if(res.ok && e.request.url.startsWith(self.location.origin)){
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match("app.html")))
  );
});

/* صلواتي — يخلّي التطبيق يشتغل بدون إنترنت */
const CACHE = "salawati-v5";

/* الأساسي: بدونه ما فيه تطبيق */
const CORE = ["app.html", "manifest.json"];

/* الباقي: حلو لو وصل، وما يكسر شي لو نقص */
const EXTRA = [
  "salawati.html",
  "quran.json",
  "salawati-512.png", "salawati-192.png", "salawati-180.png", "salawati-32.png",
  "shot-times.png", "shot-streak.png", "shot-qibla.png"
];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // الأساسي لازم ينجح
    try { await c.addAll(CORE); } catch(err){ console.warn("صلواتي: ملف أساسي ناقص", err); }
    // والباقي كل واحد لحاله — ملف ناقص ما يسقّط البقية
    await Promise.allSettled(EXTRA.map(f => c.add(f)));
    self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if(e.request.method !== "GET") return;
  e.respondWith((async () => {
    const hit = await caches.match(e.request);
    if(hit) return hit;
    try {
      const res = await fetch(e.request);
      if(res.ok && e.request.url.startsWith(self.location.origin)){
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    } catch {
      // ما فيه إنترنت وما هو محفوظ؟ نرجّع التطبيق لو كان طلب صفحة
      if(e.request.mode === "navigate") return (await caches.match("app.html")) || Response.error();
      return Response.error();
    }
  })());
});

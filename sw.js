/* صلواتي — يخلّي التطبيق يشتغل بدون إنترنت
   القاعدة: الصفحات من الشبكة أول (عشان التحديث يوصلك فورًا)،
   والملفات الثابتة من المحفوظ أول (عشان السرعة). */
const CACHE = "salawati-v6";

const CORE  = ["app.html", "manifest.json"];
const EXTRA = [
  "salawati.html", "quran.json",
  "salawati-512.png", "salawati-192.png", "salawati-180.png", "salawati-32.png",
  "shot-times.png", "shot-streak.png", "shot-qibla.png"
];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    try { await c.addAll(CORE); } catch(err){ console.warn("صلواتي: ملف أساسي ناقص", err); }
    await Promise.allSettled(EXTRA.map(f => c.add(f)));
    self.skipWaiting();                 // النسخة الجديدة تشتغل على طول
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

/* رسالة من التطبيق: امسح كل شي وحدّث */
self.addEventListener("message", e => {
  if(e.data === "flush")
    e.waitUntil(caches.keys().then(ks => Promise.all(ks.map(k => caches.delete(k)))));
});

const isPage = req =>
  req.mode === "navigate" ||
  (req.headers.get("accept") || "").includes("text/html");

self.addEventListener("fetch", e => {
  const req = e.request;
  if(req.method !== "GET") return;

  // الصفحات: الشبكة أول — فأي تحديث ترفعه يوصل فورًا
  if(isPage(req)){
    e.respondWith((async () => {
      try {
        const res = await fetch(req, { cache:"no-store" });
        if(res.ok){
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      } catch {
        return (await caches.match(req)) || (await caches.match("app.html")) || Response.error();
      }
    })());
    return;
  }

  // الباقي: المحفوظ أول
  e.respondWith((async () => {
    const hit = await caches.match(req);
    if(hit) return hit;
    try {
      const res = await fetch(req);
      if(res.ok && req.url.startsWith(self.location.origin)){
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    } catch { return Response.error(); }
  })());
});

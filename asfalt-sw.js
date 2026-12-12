/* أسود الأسفلت — service worker
   بيحفظ هيكل التطبيق (الصفحة والأصول) عشان يفتح من غير نت.
   التنقل: بيجيب من الشبكة الأول ويرجع للكاش لو مفيش نت.
   الأصول (سكربتات/خطوط/أيقونات): من الكاش الأول.
   طلبات Firebase: بتروح للشبكة زي ما هي، مش بتتحفظ. */
const CACHE = "asfalt-shell-v1";
const SHELL = new URL(self.location.href).searchParams.get("shell") || "./";

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try { await cache.add(new Request(SHELL, { cache: "reload" })); } catch (e) {}
    self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

function isFirebase(url) {
  return /firebasedatabase\.app|firebaseio\.com|firebaseinstallations|googleapis\.com\/identitytoolkit/.test(url);
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.protocol !== "http:" && url.protocol !== "https:") return;
  if (isFirebase(req.url)) return;

  if (req.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(req);
        if (res && res.ok) cache.put(SHELL, res.clone()).catch(() => {});
        return res;
      } catch (e) {
        const hit = await cache.match(SHELL, { ignoreSearch: true });
        return hit || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone()).catch(() => {});
      return res;
    } catch (e) {
      throw e;
    }
  })());
});

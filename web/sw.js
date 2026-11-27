// NILUES service worker – uygulama dosyalarını önbelleğe alır (veriler her zaman canlı).
// Programda değişiklik yapınca SURUM numarasını artırın.
const SURUM = "nilues-v19";
const DOSYALAR = [
  "./", "index.html", "config.js", "manifest.json", "css/nilues.css", "lib/supabase.min.js",
  "js/temel.js", "js/veri.js", "js/arayuz.js", "js/bugun.js", "js/para.js", "js/personel.js",
  "js/rapor.js", "js/disa-aktar.js", "js/ayarlar.js", "js/yedek.js", "js/uygulama.js",
  "logo.png", "amblem.png", "icon-180.png", "icon-192.png", "icon-512.png"
];
self.addEventListener("install", e => { e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== SURUM).map(x => caches.delete(x))))); self.clients.claim(); });
// Önce internetten dener, yoksa önbellekten açar. Supabase istekleri önbelleğe alınmaz.
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.hostname.endsWith("supabase.co")) return;
  e.respondWith(fetch(e.request).then(r => { const k = r.clone(); caches.open(SURUM).then(c => c.put(e.request, k)); return r; }).catch(() => caches.match(e.request)));
});

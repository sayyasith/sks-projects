/* SKS ໂຄງການ — service worker
   - ໄຟລ໌ແອັບ (HTML, ໂລໂກ້, Chart.js, ຟອນ) ເກັບໄວ້ໃຫ້ເປີດໄວ ແລະ ເປີດໄດ້ຕອນເນັດອ່ອນ
   - ຂໍ້ມູນ Google Sheets ບໍ່ເກັບ: ດຶງສົດທຸກຄັ້ງ */
const CACHE = 'sks-projects-v1';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'logo-mark.png', 'logo-full.png',
               'favicon.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'docs.google.com') return;               // ຂໍ້ມູນສົດ: ບໍ່ແຕະ
  const sameOrigin = url.origin === location.origin;
  const cdn = /(^|\.)cdnjs\.cloudflare\.com$|(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !cdn) return;
  if (sameOrigin) {
    // ເນັດກ່ອນ (ໄດ້ເວີຊັນໃໝ່ສະເໝີ), ຖ້າບໍ່ມີເນັດ ໃຊ້ສຳເນົາ
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
  } else {
    // CDN: ສຳເນົາກ່ອນ (ເວີຊັນຄົງທີ່)
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
  }
});

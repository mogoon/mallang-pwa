// 말랑이 꾹꾹 서비스 워커: 한 번 열면 오프라인에서도 실행됩니다.
// 게임을 고쳐서 다시 올릴 때는 VERSION 숫자를 1 올리고, NOTES에 바뀐 점을 적어 주세요.
// 설치된 앱은 새 버전을 받으면 "새 버전이 나왔어요" 알림을 띄웁니다.
const VERSION = 34;
const NOTES = '이제 모든 말랑이가 떨어지지 않고 바닥에서 시작해요';

const CACHE = 'mallang-v' + VERSION;
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/qr.svg', 'icons/ice1.jpg', 'icons/ice2.jpg', 'icons/ice3.jpg', 'icons/ice4.jpg', 'icons/ice5.jpg', 'icons/ice6.jpg', 'icons/mandu_base.png', 'icons/mandu_bun.png', 'icons/mandu_front.png', 'sounds/mandu.wav', 'sounds/rockcrunch.wav', 'sounds/waxcrunch.wav', 'sounds/squish.wav', 'sounds/icecrunch.wav'];
// 업데이트 알림이 없던 예전 버전(v1, v2)에서 올라올 때는 바로 교체합니다.
const LEGACY = ['mallang-v1', 'mallang-v2'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      // 브라우저 캐시를 건너뛰고 서버에서 새 파일을 받아 둡니다.
      .then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => caches.keys())
      .then(ks => { if (ks.some(k => LEGACY.includes(k))) return self.skipWaiting(); })
  );
});

// 같은 주소의 다른 앱 저장소는 건드리지 않고, 말랑이의 예전 저장소만 지웁니다.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mallang-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'version' && e.ports[0]) e.ports[0].postMessage({ version: VERSION, notes: NOTES });
  if (d.type === 'update') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
      // 글꼴처럼 처음 받아온 파일도 저장해 둡니다.
      if (res && (res.ok || res.type === 'opaque')) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match('index.html')))
  );
});

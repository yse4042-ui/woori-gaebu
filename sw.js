// 우리 가계부 Service Worker
const CACHE_NAME = 'woori-gaebu-v1';
const ASSETS = [
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;700;900&display=swap'
];

// 설치: 핵심 파일 캐시
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ASSETS.map(url => {
        // 폰트는 CORS 모드로
        if(url.startsWith('https://fonts.googleapis.com')) {
          return new Request(url, { mode: 'no-cors' });
        }
        return url;
      })).catch(() => {
        // 폰트 캐시 실패 무시
        return cache.addAll(['./index.html', './manifest.json']);
      });
    })
  );
  self.skipWaiting();
});

// 활성화: 이전 캐시 삭제
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// 패치: 캐시 우선, 네트워크 폴백
self.addEventListener('fetch', event => {
  // Chrome 확장 요청 무시
  if (!event.request.url.startsWith('http')) return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        // 정상 응답만 캐시
        if (response && response.status === 200 && response.type !== 'opaque') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        // 오프라인 폴백
        if (event.request.destination === 'document') {
          return caches.match('./index.html');
        }
      });
    })
  );
});

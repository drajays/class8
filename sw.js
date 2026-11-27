const CACHE = 'studyhub-v119';
/* Survives version bumps so downloaded diagrams are not re-fetched on update. */
const MEDIA_CACHE = 'studyhub-media-v2';
const ASSETS = [
  './',
  './version.json',
  './index.html',
  './styles.css',
  './exam-panel.css',
  './snowy.css',
  './snowy.js',
  './princess.css',
  './princess.js',
  './app.js',
  './whiteboard.js',
  './pdf-export.js',
  './math.js',
  './supplement-final.js',
  './vendor/katex/katex.min.js',
  './vendor/katex/katex.min.css',
  './vendor/katex/fonts/KaTeX_AMS-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Caligraphic-Bold.woff2',
  './vendor/katex/fonts/KaTeX_Caligraphic-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Fraktur-Bold.woff2',
  './vendor/katex/fonts/KaTeX_Fraktur-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Main-Bold.woff2',
  './vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2',
  './vendor/katex/fonts/KaTeX_Main-Italic.woff2',
  './vendor/katex/fonts/KaTeX_Main-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2',
  './vendor/katex/fonts/KaTeX_Math-Italic.woff2',
  './vendor/katex/fonts/KaTeX_SansSerif-Bold.woff2',
  './vendor/katex/fonts/KaTeX_SansSerif-Italic.woff2',
  './vendor/katex/fonts/KaTeX_SansSerif-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Script-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Size1-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Size2-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Size3-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Size4-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Typewriter-Regular.woff2',
  './exam-panel.js',
  './github-sync.js',
  './data-core.js',
  './chapters3to8.js',
  './physics-qbank.js',
  './physics-practice.js',
  './physics-neet.js',
  './physics-mindmaps.js',
  './physics-cheatsheets.js',
  './physics-formula-sheet.js',
  './physics-revision-notes.js',
  './biology.js',
  './biology-olympiad.js',
  './biology-revision-notes.js',
  './biology-practice.js',
  './biology-mindmaps.js',
  './biology-cheatsheets.js',
  './chemistry.js',
  './chemistry-neet.js',
  './chemistry-practice.js',
  './chemistry-mindmaps.js',
  './chemistry-cheatsheets.js',
  './chemistry-elements.js',
  './chemistry-index.js',
  './geography.js',
  './geography-diagrams.js',
  './geography-practice.js',
  './geography-mindmaps.js',
  './geography-cheatsheets.js',
  './history.js',
  './history-diagrams.js',
  './history-mindmaps.js',
  './history-cheatsheets.js',
  './history-timeline.js',
  './page-refs.js',
  './diagram-labels.js',
  './civics.js',
  './civics-mindmaps.js',
  './civics-cheatsheets.js',
  './history-civics-practice.js',
  './history-figure-practice.js',
  './manifest.webmanifest',
  './icons/icon.svg'
];

function isCriticalAsset(url) {
  return /\.(html?|js|css|json)(\?|$)/i.test(url.pathname);
}

function isMediaAsset(url) {
  return /\.(jpe?g|png|gif|svg|webp|avif)(\?|$)/i.test(url.pathname);
}

function cacheAddSafe(cache, url) {
  return cache.add(url).catch(function () { /* skip missing/offline assets */ });
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.allSettled(ASSETS.map(function (url) {
        return cacheAddSafe(cache, url);
      }));
    }).then(function () {
      return self.skipWaiting(); /* Take over immediately — don't wait for tabs to close */
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE && k !== MEDIA_CACHE; }).map(function (k) {
          return caches.delete(k);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

/** Always prefer network for code & markup so bad cached JS cannot brick the app. */
function networkFirstFresh(request) {
  return fetch(request).then(function (response) {
    if (response && response.status === 200 && response.type === 'basic') {
      const copy = response.clone();
      caches.open(CACHE).then(function (cache) {
        cache.put(request, copy);
      });
    }
    return response;
  }).catch(function () {
    return caches.match(request).then(function (cached) {
      return cached || caches.match('./index.html');
    });
  });
}

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (isCriticalAsset(url)) {
    event.respondWith(networkFirstFresh(event.request));
    return;
  }

  event.respondWith(
    caches.match(event.request).then(function (cached) {
      if (cached) return cached;
      return fetch(event.request).then(function (response) {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const copy = response.clone();
        const bucket = isMediaAsset(url) ? MEDIA_CACHE : CACHE;
        caches.open(bucket).then(function (cache) {
          cache.put(event.request, copy);
        });
        return response;
      }).catch(function () {
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
      });
    })
  );
});

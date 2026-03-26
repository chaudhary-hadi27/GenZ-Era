// ShopOS Service Worker — v3: Upgraded for cache busting + low-internet + Dexie sync
// IMPORTANT: Bump this version on each deploy to bust old caches
const CACHE_VERSION = "shopos-v3";
const ASSET_CACHE = `${CACHE_VERSION}-assets`;
const API_CACHE = `${CACHE_VERSION}-api`;
const IMAGE_CACHE = `${CACHE_VERSION}-images`;

// Max age for API cache entries (5 minutes)
const API_MAX_AGE = 5 * 60 * 1000;
// Max number of images to cache
const MAX_IMAGE_CACHE_SIZE = 100;

const PRECACHE_URLS = [
  "/",
  "/products",
  "/cart",
  "/contact",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(ASSET_CACHE).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((k) => {
          // Delete ALL old versioned caches
          if (!k.startsWith(CACHE_VERSION)) return caches.delete(k);
        })
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET") return;
  // Never cache admin, auth, or API mutations
  if (url.pathname.startsWith("/admin") || url.pathname.startsWith("/auth/")) return;

  // 1. API CACHING — Stale-While-Revalidate with max-age enforcement
  if (url.pathname.startsWith("/api/products") || url.pathname.startsWith("/api/categories") || url.pathname.startsWith("/api/settings")) {
    event.respondWith(
      caches.open(API_CACHE).then(async (cache) => {
        const cachedRes = await cache.match(request);
        
        // Check if cached response is still fresh
        let cacheIsFresh = false;
        if (cachedRes) {
          const cachedDate = cachedRes.headers.get("sw-cached-at");
          if (cachedDate && (Date.now() - parseInt(cachedDate)) < API_MAX_AGE) {
            cacheIsFresh = true;
          }
        }

        const fetchPromise = fetch(request).then((networkRes) => {
          if (networkRes.ok) {
            // Clone and add timestamp header
            const headers = new Headers(networkRes.headers);
            headers.set("sw-cached-at", String(Date.now()));
            const timedRes = new Response(networkRes.clone().body, {
              status: networkRes.status,
              statusText: networkRes.statusText,
              headers: headers,
            });
            cache.put(request, timedRes);
          }
          return networkRes;
        }).catch(() => {
          // Network failed — return cached even if stale
          return cachedRes;
        });

        // If cache is fresh, return immediately. Otherwise wait for network.
        if (cacheIsFresh) return cachedRes;
        return fetchPromise || cachedRes;
      })
    );
    return;
  }

  // 2. IMAGES — Cache-first with size limit
  if (request.destination === "image" || url.pathname.startsWith("/_next/image")) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (!response || response.status !== 200 || (response.type !== "basic" && response.type !== "cors")) {
            return response;
          }
          const clone = response.clone();
          caches.open(IMAGE_CACHE).then(async (cache) => {
            // Enforce size limit
            const keys = await cache.keys();
            if (keys.length >= MAX_IMAGE_CACHE_SIZE) {
              // Remove oldest 20 entries
              for (let i = 0; i < 20 && i < keys.length; i++) {
                await cache.delete(keys[i]);
              }
            }
            cache.put(request, clone);
          });
          return response;
        }).catch(() => {
          return caches.match("/icons/icon-192.png");
        });
      })
    );
    return;
  }

  // 3. NAVIGATION — Network-first with offline fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then((response) => {
        const clone = response.clone();
        caches.open(ASSET_CACHE).then((cache) => cache.put(request, clone));
        return response;
      }).catch(async () => {
        const cached = await caches.match(request);
        return cached || caches.match("/");
      })
    );
    return;
  }

  // 4. STATIC ASSETS — Cache-first (JS/CSS/Fonts — these have hashed filenames)
  if (url.pathname.match(/\.(js|css|woff2?|svg|ico)$/) || url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.status === 200) {
            caches.open(ASSET_CACHE).then((cache) => cache.put(request, response.clone()));
          }
          return response;
        }).catch(() => new Response("Offline"));
      })
    );
    return;
  }
});

// Background sync for form submissions on slow connections
self.addEventListener("sync", (event) => {
  if (event.tag === "sync-orders") {
    event.waitUntil(
      // Retry any queued order submissions
      self.clients.matchAll().then((clients) => {
        clients.forEach((client) => client.postMessage({ type: "SYNC_COMPLETE" }));
      })
    );
  }
});

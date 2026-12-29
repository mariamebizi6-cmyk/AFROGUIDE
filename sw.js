const CACHE_NAME = "afroguide-shell-v10";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./native-plugins.js",
  "./manifest.webmanifest",
  "./404.html",
  "./privacy.html",
  "./support.html",
  "./robots.txt",
  "./sitemap.xml",
  "./supabase-config.js",
  "./admin/index.html",
  "./admin/admin.css",
  "./admin/admin.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
    )),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request).then(async (cached) => {
      if (cached) return cached;
      try {
        const response = await fetch(event.request);
        if (response.ok) {
          const copy = response.clone();
          await caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      } catch (error) {
        if (event.request.mode === "navigate") {
          const fallback = await caches.match(new URL("./index.html", self.registration.scope));
          if (fallback) return fallback;
        }
        throw error;
      }
    }),
  );
});

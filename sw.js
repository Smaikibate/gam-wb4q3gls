/* GAM Hangar service worker – offline cache. */
var CACHE = "gam-hangar-v4";
var CORE = ["./", "index.html", "styles.css", "app.js", "newac.js", "data.js", "data/registrations.json", "data/applicability.json", "manifest.webmanifest", "icons/logo.svg", "icons/icon-192.png", "fonts/Inter-latin.woff2", "fonts/Inter-cyrillic.woff2", "fonts/Inter-latin-ext.woff2"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) { var cp = r.clone(); if (r.ok) caches.open(CACHE).then(function (c) { c.put(e.request, cp); }); return r; }).catch(function () { return caches.match(e.request); }));
});

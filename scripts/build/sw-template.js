/* ClassroomOS service worker, written into dist/sw.js by scripts/build/build-dist.mjs.
 *
 * GitHub Pages lets the browser reuse a file for only 10 minutes; after that every script,
 * stylesheet, font and image on a lesson is re-checked with the server (~40 round trips on a
 * school network). This worker answers those from its cache instead, keyed by each file's content
 * hash from the deploy that wrote it, so an unchanged file costs nothing and a changed one is
 * fetched fresh. A deploy can never mix an old script with a new page.
 *
 * Same-origin HTML navigations use network-first with an offline cache fallback (up to MAX_PAGES
 * visited pages plus the pre-cached homepage), and drop old page caches on each new deploy.
 * Audio/video range requests, non-GET requests, and cross-origin requests bypass this worker.
 * To switch it off for everyone, deploy a sw.js that only calls self.registration.unregister().
 */
'use strict';

// { folder: { file: hash } }, e.g. { "assets/js/": { "nav-mobile.js": "1a2b3c4d" } }.
var MANIFEST = __MANIFEST__;
var DEPLOY_HASH = '__DEPLOY_HASH__';
var CACHE = 'classroomos-assets-v1';
var PAGE_CACHE = 'classroomos-pages-' + DEPLOY_HASH;
var MAX_PAGES = 80;
var BASE = new URL('..', self.location.href).pathname;

function keyFor(path, hash) {
  return BASE + path + '?sw=' + hash;
}

function hashOf(path) {
  var cut = path.lastIndexOf('/') + 1;
  var folder = MANIFEST[path.slice(0, cut)];
  return folder ? folder[path.slice(cut)] : undefined;
}

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(PAGE_CACHE).then(function (cache) {
      return cache.add(new Request(BASE, { cache: 'reload' }));
    }).catch(function () { /* offline or not built */ })
  );
});

// Drop entries whose file changed or left the site in this deploy, and clear older page caches.
self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.filter(function (name) {
      return (name.indexOf('classroomos-assets-') === 0 && name !== CACHE)
        || (name.indexOf('classroomos-pages-') === 0 && name !== PAGE_CACHE);
    }).map(function (name) { return caches.delete(name); }));
  }).then(function () {
    return caches.open(CACHE);
  }).then(function (cache) {
    return cache.keys().then(function (requests) {
      return Promise.all(requests.map(function (request) {
        var url = new URL(request.url);
        var path = decodeURIComponent(url.pathname.slice(BASE.length));
        if (hashOf(path) !== url.searchParams.get('sw')) return cache.delete(request);
        return null;
      }));
    });
  }).then(function () {
    return self.clients.claim();
  }));
});

function offlinePageResponse() {
  return new Response(
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline · ClassroomOS</title><body style="font-family:system-ui,sans-serif;max-width:34rem;margin:3rem auto;padding:0 1.25rem;line-height:1.6"><h1>You are offline</h1><p>This page has not been saved on this device yet. Reconnect to load it, or return to the <a href="' + BASE + '">ClassroomOS homepage</a>.</p></body></html>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  var url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.indexOf(BASE) !== 0) return;
  var path = decodeURIComponent(url.pathname.slice(BASE.length));
  var hash = !url.search ? hashOf(path) : undefined;
  if (hash) {
    event.respondWith(caches.open(CACHE).then(function (cache) {
      var key = keyFor(path, hash);
      return cache.match(key).then(function (hit) {
        if (hit) return hit;
        return fetch(request).then(function (response) {
          if (response.ok && response.type === 'basic') cache.put(key, response.clone()).catch(function () { /* quota */ });
          return response;
        });
      });
    }).catch(function () {
      return fetch(request);
    }));
    return;
  }

  var accept = request.headers.get('accept') || '';
  var isNav = request.mode === 'navigate' || accept.indexOf('text/html') !== -1;
  if (!isNav) return;
  var lastSeg = path.split('/').pop() || '';
  if (lastSeg && lastSeg.indexOf('.') !== -1 && !/\.html?$/i.test(lastSeg)) return;

  var normKey = url.origin + url.pathname;
  var homeKey = self.location.origin + BASE;
  event.respondWith(
    fetch(request).then(function (response) {
      if (response.ok && response.type === 'basic') {
        var copy = response.clone();
        caches.open(PAGE_CACHE).then(function (cache) {
          return cache.put(normKey, copy).then(function () {
            return cache.keys().then(function (keys) {
              if (keys.length <= MAX_PAGES) return null;
              var victims = keys.filter(function (k) { return k.url !== homeKey && k.url !== normKey; });
              return Promise.all(victims.slice(0, keys.length - MAX_PAGES).map(function (k) { return cache.delete(k); }));
            });
          });
        }).catch(function () { /* quota */ });
      }
      return response;
    }).catch(function () {
      return caches.open(PAGE_CACHE).then(function (cache) {
        return cache.match(normKey).then(function (hit) {
          if (hit) return hit;
          return cache.match(homeKey).then(function (home) {
            return home || offlinePageResponse();
          });
        });
      });
    })
  );
});

// Explicit student opt-in. Only static workspace shells and their public code are eligible.
var workPages = ['my-work.html', 'creative-portfolio.html', 'lessons/web-design/web-studio.html'];
var workAssets = [
  'css/main.css','css/classroom-home.css','css/pages/my-work.css','css/creation-app.css','css/creative-portfolio.css',
  'css/classroom-fonts.css','css/components/header-row.css','css/components/layout-guard.css',
  'css/components/lesson-shell.css','css/components/glass.css','css/components/signature-themes.css',
  'css/lessons/web-studio.css','css/lessons/web-design-pathway.css','css/lessons/web-blocks.css',
  'js/theme-registry.js','js/theme-lighting.js','js/nav-mobile.js','js/visitor-memory.js','js/creation-app.js',
  'js/assignments.mjs','js/work-device.mjs','js/creative-portfolio.js','vendor/jszip.min.js',
  'js/reader-files.mjs','js/site-move/move-core.mjs'
].map(function (path) { return 'assets/' + path; });
['assets/js/drive-sync/', 'assets/js/web-studio/'].forEach(function (dir) {
  Object.keys(MANIFEST[dir] || {}).forEach(function (name) {
    if (/^[a-z-]+\.mjs$/.test(name)) workAssets.push(dir + name);
  });
});

async function prepareWork(checkOnly) {
  var pages = await caches.open(PAGE_CACHE);
  var assets = await caches.open(CACHE);
  var paths = workAssets.concat(workPages);
  // Keep simultaneous requests bounded on school Wi-Fi.
  async function next() {
    while (paths.length) {
      var path = paths.shift();
      var page = workPages.includes(path);
      var hash = hashOf(path);
      if (!page && !hash) throw Error('Missing asset');
      var cache = page ? pages : assets;
      var key = page ? self.location.origin + BASE + path : keyFor(path, hash);
      if (await cache.match(key)) continue;
      if (checkOnly) throw Error('Not ready');
      var response = await fetch(new Request(self.location.origin + BASE + path, {cache:'reload',credentials:'omit'}));
      if (!response.ok || response.type !== 'basic' || response.redirected ||
          (!page && /text\/html/i.test(response.headers.get('content-type') || ''))) throw Error('Unavailable');
      await cache.put(key,response);
    }
  }
  await Promise.all([next(),next(),next()]);
}

self.addEventListener('message', function(event) {
  if (!event.ports[0] || !['work-check','work-prepare'].includes(event.data)) return;
  event.waitUntil(prepareWork(event.data === 'work-check').then(function(){
    event.ports[0].postMessage(true);
  },function(){ event.ports[0].postMessage(false); }));
});

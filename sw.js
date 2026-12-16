// ============================================================================
// Poupaí — service worker (PWA)
// Cacheia SOMENTE a casca estática do site (HTML, CSS, JS do app, imagens da
// marca e favicons), para o app abrir rápido e exibir a casca mesmo offline.
// Dados financeiros exigem rede: chamadas ao Supabase (*.supabase.co) e a
// qualquer outra origem NUNCA são interceptadas nem guardadas em cache.
// Estratégia: navegação = network-first (HTML sempre fresco, casca em cache
// como reserva offline); demais arquivos do shell = cache-first com
// atualização em segundo plano (stale-while-revalidate).
// ============================================================================
"use strict";

var CACHE = "poupai-shell-v36";
var SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./poupai-xp.css",
  "./config.js",
  "./manifest.webmanifest",
  "./js/calc.js",
  "./js/store.js",
  "./js/bot.js",
  "./js/app.js",
  "./assets/logo-icon.png",
  "./assets/logo-maskable.png",
  "./assets/poupabot-avatar.png",
  "./assets/favicon-16.png",
  "./assets/favicon-32.png",
  "./assets/favicon-48.png",
  "./assets/favicon-180.png",
  "./assets/favicon-192.png",
  "./favicon.ico"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (chaves) {
        return Promise.all(chaves.map(function (k) {
          return k === CACHE ? null : caches.delete(k);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;

  var url = new URL(req.url);

  // Dados e autenticação: sempre rede, jamais cache.
  if (url.hostname.endsWith("supabase.co")) return;
  // Outras origens (CDN do Supabase JS, fontes do Google): rede normal.
  if (url.origin !== self.location.origin) return;

  // Navegação: tenta a rede primeiro; offline, serve a casca guardada.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).then(function (resp) {
        var copia = resp.clone();
        caches.open(CACHE).then(function (cache) { cache.put("./index.html", copia); });
        return resp;
      }).catch(function () {
        return caches.match("./index.html");
      })
    );
    return;
  }

  // Arquivos do shell: cache primeiro, atualiza em segundo plano.
  event.respondWith(
    caches.match(req).then(function (emCache) {
      var daRede = fetch(req).then(function (resp) {
        if (resp && resp.ok) {
          var copia = resp.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copia); });
        }
        return resp;
      }).catch(function () { return emCache; });
      return emCache || daRede;
    })
  );
});

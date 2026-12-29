/*
  RE:BUILD service worker.
  - Pages: network first, stored copy when offline.
  - Hashed build files: stored copy first, because they never change.
  - Everything on other hosts, such as Supabase, is left alone. Personal data is never cached here.
  The version comes from the registration address, so every deployment installs a fresh worker.
*/
const VERSION = new URL(self.location.href).searchParams.get("v") || "dev";
const PAGES = `pages-${VERSION}`;
const STATIC = `static-${VERSION}`;
const CORE = ["/", "/planner", "/review", "/learn", "/flutter", "/english", "/psychology", "/discover", "/library", "/analytics", "/settings", "/offline"];
const FILES = ["/search-index.json", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];
const ASSET = /\/_next\/static\/[^"'\\\s)]+/g;

/** Runs `job` over `list`, a few at a time. */
async function pooled(list, job, size = 6) {
  const queue = [...list];
  await Promise.all(Array.from({ length: size }, async () => {
    while (queue.length) await job(queue.shift());
  }));
}

async function storeAsset(path) {
  if (await caches.match(path, { ignoreSearch: true })) {
    // Kept from the previous version: carry it over, so that it survives the clean-up.
    const cache = await caches.open(STATIC);
    if (!(await cache.match(path, { ignoreSearch: true }))) await cache.put(path, await caches.match(path, { ignoreSearch: true }));
    return;
  }
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  const copy = res.clone();
  await (await caches.open(STATIC)).put(path, res);
  if (path.split("?")[0].endsWith(".css")) {
    const css = await copy.text();
    const base = new URL(path, self.location.origin);
    const urls = [...css.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map((m) => new URL(m[1], base)).filter((u) => u.origin === base.origin && u.pathname.startsWith("/_next/static/"));
    await pooled(new Set(urls.map((u) => u.pathname)), storeAsset);
  }
}

/** Stores a page with every build file it mentions. */
async function storePage(path) {
  const res = await fetch(path, { cache: "no-cache", headers: { Accept: "text/html" } });
  if (!res.ok || res.redirected) throw new Error(`${path}: ${res.status}`);
  const html = await res.clone().text();
  await pooled(new Set(html.match(ASSET) ?? []), storeAsset);
  await (await caches.open(PAGES)).put(path, res);
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    // Pages the user already has offline are refreshed together with the core ones.
    const old = (await caches.keys()).filter((k) => k.startsWith("pages-") && k !== PAGES);
    const known = new Set();
    for (const name of old) for (const req of await (await caches.open(name)).keys()) known.add(new URL(req.url).pathname);
    await pooled(CORE, storePage);
    await pooled([...known].filter((p) => !CORE.includes(p)), (p) => storePage(p).catch(() => undefined));
    await (await caches.open(STATIC)).addAll(FILES);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    // One older set of build files stays for tabs that are still open on it.
    const statics = keys.filter((k) => k.startsWith("static-") && k !== STATIC).slice(0, -1);
    await Promise.all(keys.filter((k) => (k.startsWith("pages-") && k !== PAGES) || statics.includes(k)).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

async function page(event, path) {
  const cached = await (await caches.open(PAGES)).match(path);
  const request = fetch(event.request).then((res) => {
    if (res.ok && !res.redirected) {
      const copy = res.clone();
      event.waitUntil(caches.open(PAGES).then((c) => c.put(path, copy)));
    }
    return res;
  });
  try {
    // A slow connection shouldn't block a page that is already here.
    return await (cached ? withTimeout(request, 3000) : request);
  } catch {
    return cached ?? (await caches.match("/offline")) ?? Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") return event.respondWith(page(event, url.pathname));
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(caches.match(request, { ignoreSearch: true }).then((hit) => hit ?? fetch(request).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        event.waitUntil(caches.open(STATIC).then((c) => c.put(url.pathname, copy)));
      }
      return res;
    })));
  } else if (FILES.includes(url.pathname)) {
    event.respondWith(fetch(request).catch(async () => (await caches.match(url.pathname)) ?? Response.error()));
  }
});

self.addEventListener("message", (event) => {
  if (event.data?.type !== "cache-pages") return;
  const port = event.ports[0];
  const urls = event.data.urls;
  event.waitUntil((async () => {
    let done = 0;
    let stored = 0;
    await pooled(urls, async (u) => {
      await storePage(u).then(() => stored++, () => undefined);
      port.postMessage({ done: ++done });
    }, 4);
    if (stored) port.postMessage({ done, stored });
    else port.postMessage({ error: "Nothing could be downloaded. Check your connection and try again." });
  })());
});

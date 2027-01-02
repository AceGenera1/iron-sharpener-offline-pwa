/* Iron Sharpener service worker — v75 Offline Preparation Compatibility Fix
   Launch architecture is unchanged from v74:
   - Cache Storage contains only the tiny app launch shell and icons.
   - The large offline study-resource library remains in IndexedDB, not Cache Storage.
   - Bible chapters remain in the dedicated Bible IndexedDB.
   - Navigation opens one tiny cache and one exact key; it never opens either IndexedDB.
   - Legacy iron-sharpener-offline-* caches remain excluded from the launch path.

   Compatibility repair:
   - Locked teaching pages verify the service worker with the v72 handshake token.
   - Locked teaching pages verify the v72 launch-cache name.
   - This worker keeps the newer v74 launch/resource architecture while reporting and
     preserving those exact locked-page compatibility values.
*/

const SW_BUILD = "v149-v212-release-98";
const SW_VERSION = "v72-pc-controls-journal-mechanics";
const SHELL_TOKEN = "v149-v212-release-98";
const LAUNCH_CACHE = "iron-sharpener-launch-v72-pc-controls-journal-mechanics-20260704";
const LAUNCH_CACHE_PREFIX = "iron-sharpener-launch-";
const RESOURCE_DB = "iron-sharpener-offline-resource-indexeddb-v1";
const RESOURCE_DB_VERSION = 1;
const RESOURCE_STORE = "resources";
const BIBLE_DB = "iron-sharpener-bible-indexeddb-v1";
const BIBLE_DB_VERSION = 1;
const BIBLE_STORE = "chapters";
const CORE_ASSETS = [
  "index.html", "personal-study.html", "manifest.json",
  "assets/iron-sharpener-logo.png", "assets/disciple-journal-logo.png",
  "assets/journal-hero-mountains.png", "assets/iron-sharpener-logo-192.png", "assets/iron-sharpener-logo-512.png",
  "restore-lease-v212.js", "web-scripture-v65.js", "word-study-core-v98.js", "word-study-ui-v98.js", "one-story-plan-v98.js", "one-story-ui-v98.js", "one-story-v98.css"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    await seedFreshLaunchCache();
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(LAUNCH_CACHE);
    const maker = await cache.match(canonicalUrl("index.html"), { ignoreSearch: true });
    const journal = await cache.match(canonicalUrl("personal-study.html"), { ignoreSearch: true });
    if (!validResponse("index.html", maker) || !validResponse("personal-study.html", journal)) {
      throw new Error("Fresh app shells were not verified.");
    }

    // Claim the already-loaded page without reloading or navigating it. On a fresh
    // Home Screen install, the first page remains fully interactive while the
    // worker finishes activation in the background.
    await self.clients.claim();

    // Remove obsolete launch/offline caches after claim. This cleanup is isolated
    // from the page and never triggers client.navigate() or location.reload().
    try {
      const names = await caches.keys();
      for (const name of names) {
        if ((name.startsWith(LAUNCH_CACHE_PREFIX) && name !== LAUNCH_CACHE) || /^iron-sharpener-offline-/i.test(name)) {
          try { await caches.delete(name); } catch (_) {}
        }
      }
    } catch (_) {}
  })());
});

self.addEventListener("message", (event) => {
  const data = event && event.data;
  if (data && data.type === "SKIP_WAITING") self.skipWaiting();
  if (data && data.type === "GET_IRON_SW_VERSION" && event.ports && event.ports[0]) {
    try { event.ports[0].postMessage({ version: SW_VERSION, build: SW_BUILD, launchCache: LAUNCH_CACHE, resourceDb: RESOURCE_DB }); } catch (_) {}
  }
  if (data && /^WARM_LAUNCH_CACHE_/.test(String(data.type || ""))) event.waitUntil(ensureLaunchShells().catch(() => {}));
  if (data && /^RESOURCE_DB_UPDATED_/i.test(String(data.type || ""))) {
    const pending = resourceDbPromise;
    resourceDbPromise = null;
    if (pending && typeof pending.then === "function") {
      pending.then((db) => { try { if (db && db.close) db.close(); } catch (_) {} }).catch(() => {});
    }
  }
});

function scopePath(){
  try { return new URL(self.registration.scope).pathname.replace(/^\/+|\/+$/g, ""); } catch (_) { return ""; }
}
function canonicalPath(value){
  let raw = "";
  try { raw = typeof value === "string" ? new URL(value, self.registration.scope).pathname : new URL(value.url).pathname; }
  catch (_) { raw = String(value || ""); }
  try { raw = decodeURIComponent(raw); } catch (_) {}
  raw = raw.replace(/^\/+/, "").replace(/^\.\//, "").replace(/^(?:\.\.\/)+/, "").replace(/\/+/g, "/");
  const scope = scopePath();
  if (scope && raw.startsWith(scope + "/")) raw = raw.slice(scope.length + 1);
  return raw;
}
function canonicalUrl(value){ return new URL(canonicalPath(value) || "index.html", self.registration.scope).href; }
function sameOriginGet(request){
  if (!request || request.method !== "GET") return false;
  try { return new URL(request.url).origin === self.location.origin; } catch (_) { return false; }
}
function isNavigation(request){
  if (request.mode === "navigate") return true;
  try { const p = new URL(request.url).pathname; return p.endsWith("/") || p.endsWith(".html"); } catch (_) { return false; }
}
function isBible(request){
  try { return /^bible\/web\/.+\/\d{2,3}\.json$/i.test(canonicalPath(request)); } catch (_) { return false; }
}
function isLaunchAsset(request){
  const path = canonicalPath(request);
  return path === "web-scripture-v65.js" || path === "restore-lease-v212.js" || path === "word-study-core-v98.js" || path === "word-study-ui-v98.js" || path === "one-story-plan-v98.js" || path === "one-story-ui-v98.js" || path === "one-story-v98.css" || path === "assets/journal-hero-mountains.png" || path === "manifest.json" || path === "manifest-maker.json" || path === "manifest-journal.json" ||
    /^assets\/(iron-sharpener-logo|disciple-journal-logo)(?:-\d+)?\.(png|jpg|jpeg|webp|svg)$/i.test(path);
}
function validResponse(path, response){
  if (!response || !response.ok || response.type === "opaque") return false;
  const type = response.headers ? (response.headers.get("content-type") || "") : "";
  if (/\.json$/i.test(path) && type && !/json/i.test(type)) return false;
  if (/\.html$/i.test(path) && type && !/html/i.test(type)) return false;
  return true;
}
function navigationTarget(request){ return ["personal-study","personal-study.html"].includes(canonicalPath(request)) ? "personal-study.html" : "index.html"; }
function freshUrl(path){ const networkPath = path;
  const url = new URL(networkPath, self.registration.scope); url.searchParams.set("rdm_shell", SHELL_TOKEN); return url.href; }
async function putLaunch(cache, path, response){
  if (!validResponse(path, response)) return false;
  if (isShell(path)) {
    const clean = cleanNavigationResponse(response.clone());
    clean.headers.set("x-iron-shell-build", SHELL_TOKEN);
    await cache.put(canonicalUrl(path), clean);
  } else await cache.put(canonicalUrl(path), response.clone());
  return true;
}
function cleanNavigationResponse(response){
  // A fetch-followed or previously cached redirect carries a response URL list.
  // Return a fresh response so a manual-redirect navigation can consume the page.
  const headers = new Headers(response.headers);
  for (const name of ["content-encoding", "content-length", "location"]) headers.delete(name);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
function isShell(path){ return path === "index.html" || path === "personal-study.html"; }
async function verifiedShell(path, response, requireCurrent = true){
  if (!validResponse(path, response)) return false;
  const kind = path === "index.html" ? "teaching" : "journal";
  const html = await response.clone().text();
  return html.includes('<meta name="iron-preview-shell" content="' + kind + '">') &&
    (!requireCurrent || html.includes('<meta name="iron-preview-build" content="' + SHELL_TOKEN + '">'));
}
let seeding = null;
function seedFreshLaunchCache(){
  if (!seeding) seeding = seedLaunchFiles().finally(() => { seeding = null; });
  return seeding;
}
async function ensureLaunchShells(){
  const cache = await caches.open(LAUNCH_CACHE);
  const entries = await Promise.all(["index.html", "personal-study.html"].map(path => cache.match(canonicalUrl(path))));
  if (entries.every(response => response?.headers.get("x-iron-shell-build") === SHELL_TOKEN && !response.redirected)) return;
  await seedFreshLaunchCache();
}
async function seedLaunchFiles(){
  const stagingName = LAUNCH_CACHE + "-staging";
  try { await caches.delete(stagingName); } catch (_) {}
  const staging = await caches.open(stagingName);
  for (const path of CORE_ASSETS) {
    try {
      const response = await fetch(new Request(freshUrl(path), { cache: "no-store" }));
      if (!validResponse(path, response)) throw new Error("Invalid launch asset: " + path);
      if (isShell(path) && !(await verifiedShell(path, response))) {
        throw new Error("App response is not ready: " + path);
      }
      await putLaunch(staging, path, response);
    } catch (error) {
      if (path === "index.html" || path === "personal-study.html" || path === "web-scripture-v65.js" || /^one-story-/.test(path) || /^word-study-/.test(path)) { try { await caches.delete(stagingName); } catch (_) {} throw error; }
    }
  }
  const maker = await staging.match(canonicalUrl("index.html"), { ignoreSearch: true });
  const journal = await staging.match(canonicalUrl("personal-study.html"), { ignoreSearch: true });
  if (!validResponse("index.html", maker) || !validResponse("personal-study.html", journal)) throw new Error("Both fresh app shells are required.");
  const active = await caches.open(LAUNCH_CACHE);
  for (const path of CORE_ASSETS) {
    const response = await staging.match(canonicalUrl(path), { ignoreSearch: true });
    if (response) await putLaunch(active, path, response);
  }
  try { await caches.delete(stagingName); } catch (_) {}
}
async function navigationImmediate(request, event){
  const target = navigationTarget(request);
  const cache = await caches.open(LAUNCH_CACHE);
  const cached = await cache.match(canonicalUrl(target), { ignoreSearch: true });
  // An online launch should not be trapped behind an old cached page. Use a
  // bounded request and fall back immediately when the device is offline.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const response = await fetch(new Request(freshUrl(target), { cache: "no-store", signal:controller.signal }));
    if (await verifiedShell(target, response)) {
      try { event.waitUntil(putLaunch(cache, target, response.clone())); } catch (_) {}
      return cleanNavigationResponse(response);
    }
    // A valid newer page can open immediately online while its worker catches
    // up. Never store it under this worker's older offline build token.
    if (validResponse(target,response) && await verifiedShell(target,response,false)) {
      const html=await response.clone().text();
      const offered=Number(html.match(/<meta name="iron-preview-build" content="v\d+-v212-release-(\d+)">/)?.[1]);
      const current=Number(SHELL_TOKEN.match(/release-(\d+)$/)?.[1]);
      if (offered>current) {
        event.waitUntil(self.registration.update().catch(()=>{}));
        return cleanNavigationResponse(response);
      }
    }
    // Do not place a different build or a login page in the offline cache.
    if (!cached && (response.status === 401 || response.status === 403 || response.ok)) return fetch(request);
  } catch (_) {} finally { clearTimeout(timer); }
  try { if (cached && await verifiedShell(target, cached, false)) return cleanNavigationResponse(cached); } catch (_) {}
  return new Response(target === "personal-study.html" ? "Iron Sharpener Journal is unavailable offline until opened once online." : "Iron Sharpener is unavailable offline until opened once online.", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } });
}

let resourceDbPromise = null;
function openResourceDb(){
  if (resourceDbPromise) return resourceDbPromise;
  resourceDbPromise = new Promise((resolve, reject) => {
    try {
      const request = indexedDB.open(RESOURCE_DB, RESOURCE_DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(RESOURCE_STORE)) db.createObjectStore(RESOURCE_STORE, { keyPath: "key" });
        if (!db.objectStoreNames.contains("staging")) db.createObjectStore("staging", { keyPath: "key" });
        if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "key" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Resource database failed."));
    } catch (error) { reject(error); }
  });
  return resourceDbPromise;
}
async function getResourceFromStore(db, storeName, path){
  return await new Promise((resolve) => {
    try {
      if (!db.objectStoreNames.contains(storeName)) { resolve(null); return; }
      const request = db.transaction(storeName, "readonly").objectStore(storeName).get(path);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => resolve(null);
    } catch (_) { resolve(null); }
  });
}
function resourceRecordHasBody(record){
  return !!(record && (record.body instanceof ArrayBuffer || typeof record.bodyText === "string" || typeof record.text === "string" || (typeof Blob !== "undefined" && record.body instanceof Blob)));
}
async function getResource(path){
  try {
    const db = await openResourceDb();
    const canonical = canonicalPath(path);
    const active = await getResourceFromStore(db, RESOURCE_STORE, canonical);
    if (resourceRecordHasBody(active)) return active;
  } catch (_) {}
  return null;
}
function responseFromResource(record){
  const headers = new Headers({ "content-type": record.contentType || "application/octet-stream", "x-iron-sharpener-source": "indexeddb-resource" });
  const body = typeof record.bodyText === "string" ? record.bodyText : (typeof record.text === "string" ? record.text : record.body);
  return new Response(body, { status: Number(record.status || 200), statusText: record.statusText || "OK", headers });
}

let bibleDbPromise = null;
function openBibleDb(){
  if (bibleDbPromise) return bibleDbPromise;
  bibleDbPromise = new Promise((resolve, reject) => {
    try {
      const request = indexedDB.open(BIBLE_DB, BIBLE_DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(BIBLE_STORE)) db.createObjectStore(BIBLE_STORE, { keyPath: "key" });
        if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "key" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Bible database failed."));
    } catch (error) { reject(error); }
  });
  return bibleDbPromise;
}
function bibleInfo(request){
  const match = canonicalPath(request).match(/^bible\/web\/(.+)\/(\d{2,3})\.json$/i);
  if (!match) return null;
  return { book: match[1], chapter: String(parseInt(match[2], 10) || 1), key: match[1] + ":" + String(parseInt(match[2], 10) || 1) };
}
async function getBible(info){
  if (!info) return null;
  try {
    const db = await openBibleDb();
    return await new Promise((resolve) => {
      try {
        const request = db.transaction(BIBLE_STORE, "readonly").objectStore(BIBLE_STORE).get(info.key);
        request.onsuccess = () => resolve(request.result && request.result.data ? request.result.data : null);
        request.onerror = () => resolve(null);
      } catch (_) { resolve(null); }
    });
  } catch (_) { return null; }
}
async function bibleRequest(request){
  const local = await getBible(bibleInfo(request));
  if (local && local.verses) return new Response(JSON.stringify(local), { status: 200, headers: { "content-type": "application/json; charset=utf-8", "x-iron-sharpener-source": "indexeddb-bible" } });
  try { const response = await fetch(request); if (validResponse(canonicalPath(request), response)) return response; } catch (_) {}
  return new Response("Offline Bible chapter not found.", { status: 504, headers: { "content-type": "application/json; charset=utf-8" } });
}
async function launchAssetRequest(request){
  const path = canonicalPath(request);
  const cache = await caches.open(LAUNCH_CACHE);
  const cached = await cache.match(canonicalUrl(path), { ignoreSearch: true });
  if (cached) return cached;
  try { const response = await fetch(request); if (response && response.ok) { putLaunch(cache, path, response).catch(() => {}); return response; } } catch (_) {}
  return new Response("Launch asset unavailable.", { status: 504, headers: { "content-type": "text/plain; charset=utf-8" } });
}
async function resourceRequest(request){
  const path = canonicalPath(request);
  let liveBuild = false;
  try { liveBuild = new URL(request.url).searchParams.has("rdm_offline_build"); } catch (_) {}
  if (liveBuild) {
    try {
      const response = await fetch(new Request(request, { cache: "reload" }));
      if (validResponse(path, response)) return response;
    } catch (_) {}
    return new Response("Live offline-build resource unavailable.", { status: 504, headers: { "content-type": /\.json$/i.test(path) ? "application/json; charset=utf-8" : "text/plain; charset=utf-8" } });
  }
  // These two legacy resource files and the new topic changed in v98.
  // Prefer the current edition while connected; retain the stored copy offline.
  if (["bible/resources/backgrounds/index.json","bible/resources/backgrounds/by-reference/Genesis.json","bible/resources/backgrounds/topics/ancient-world.json"].includes(path)) {
    try { const fresh = await fetch(new Request(request,{cache:"reload"})); if(validResponse(path,fresh))return fresh; }catch(_){}
  }
  const local = await getResource(path);
  if (resourceRecordHasBody(local)) return responseFromResource(local);
  try { const response = await fetch(request); if (validResponse(path, response)) return response; } catch (_) {}
  return new Response("Offline resource not stored.", { status: 504, headers: { "content-type": /\.json$/i.test(path) ? "application/json; charset=utf-8" : "text/plain; charset=utf-8" } });
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (!sameOriginGet(request)) return;
  // RESTORATION ROUTE EXCEPTION V1
  // Exact-path network-only bypass; never substitute a Teaching shell.
  const path = canonicalPath(request);
  if (["restore-test","restore-test.html","restore-backup-v212","restore-backup-v212.html"].includes(path) && isNavigation(request)) {
    event.respondWith((async () => {
      try {
        const cleanPath = path.replace(/\.html$/, "");
        const response = await fetch(new URL(cleanPath, self.registration.scope), { cache: "no-store" });
        if (validResponse(cleanPath + ".html", response)) return cleanNavigationResponse(response);
      } catch (_) {}
      return new Response(
        "Iron Sharpener Restoration Mode requires an online connection.",
        {
          status: 503,
          headers: { "content-type": "text/plain; charset=utf-8" }
        }
      );
    })());
    return;
  }
  // Restore must use the current validator, never a stale bundled resource.
  if (["restore-backup-v212.js","restore-theme-v26.js"].includes(path)) {
    event.respondWith(fetch(new Request(request, { cache: "no-store" })));
    return;
  }
  if (isNavigation(request)) {
    if (["","index.html","personal-study","personal-study.html"].includes(path))
      event.respondWith(navigationImmediate(request, event));
    return; // Leave the host's sign-in/navigation routes out of the offline app.
  }
  if (isBible(request)) { event.respondWith(bibleRequest(request)); return; }
  if (isLaunchAsset(request)) { event.respondWith(launchAssetRequest(request)); return; }
  event.respondWith(resourceRequest(request));
});

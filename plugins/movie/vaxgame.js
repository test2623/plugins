/* VAX GAME - plugin native WebView */
var GAME_LIST_URL = "https://vaxplugins.alokillgtv05.workers.dev/tv/game/list.txt";
var GAME_CACHE = [];

function getManifest() {
    return JSON.stringify({
        id: "vaxgame",
        name: "VAX GAME [GAME]",
        version: "1.9",
        BASEURL: GAME_LIST_URL,
        iconUrl: "https://vaxplugin.alokillgtv02.workers.dev/img/icon2/vaxgame.png",
        isEnabled: true,
        isAdult: false,
        type: "VIDEO",
        layoutType: "Horizontal",
        playerType: "embed"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "Game Tiếng Việt", title: "Game Tiếng Việt", type: "Horizontal" },
        { slug: "Chơi Online", title: "Chơi Online", type: "Horizontal" },
        { slug: "Hành Động", title: "Hành Động", type: "Horizontal" },
        { slug: "Chiến Thuật", title: "Chiến Thuật", type: "Horizontal" },
        { slug: "Giải Đố", title: "Giải Đố", type: "Horizontal"},
        { slug: "Nhập Vai", title: "Nhập Vai", type: "Horizontal" },
        { slug: "Thể Thao", title: "Thể Thao", type: "Horizontal" },
        { slug: "Bắn Súng", title: "Bắn Súng", type: "Horizontal" },
        { slug: "Trí Tuệ", title: "Trí Tuệ", type: "Horizontal" },
        { slug: "Bài Bạc", title: "Bài Bạc", type: "Horizontal" },
        { slug: "Chơi Cờ", title: "Chơi Cờ", type: "Horizontal" },
        { slug: "Giải Trí", title: "Giải Trí", type: "Horizontal" },
        { slug: "Đua Xe", title: "Đua Xe", type: "Horizontal" },
        { slug: "Mô Phỏng", title: "Mô Phỏng", type: "Horizontal" }
    ]);
}


function getLISTmenu() {
    try{
      return `[
        { "link": "Game Tiếng Việt", "name": "Game Tiếng Việt"},
        { "link": "Chơi Online", "name": "Chơi Online"},
        { "link": "Hành Động", "name": "Hành Động"},
        { "link": "Chiến Thuật", "name": "Chiến Thuật"},
        { "link": "Giải Đố", "name": "Giải Đố"},
        { "link": "Nhập Vai", "name": "Nhập Vai"},
        { "link": "Thể Thao", "name": "Thể Thao"},
        { "link": "Bắn Súng", "name": "Bắn Súng"},
        { "link": "Trí Tuệ", "name": "Trí Tuệ"},
        { "link": "Bài Bạc", "name": "Bài Bạc"},
        { "link": "Chơi Cờ", "name": "Chơi Cờ"},
        { "link": "Giải Trí", "name": "Giải Trí"},
        { "link": "Đua Xe", "name": "Đua Xe"},
        { "link": "Mô Phỏng", "name": "Mô Phỏng"}
      ]`;
    } catch(e){
      log("getLISTmenu[err]:\n " + e);
      return `[
        {"link":"/","name":"Đang lỗi getLISTmenu()"},
      ]`;
    }
  }


function getPrimaryCategories() {
    try { return JSON.stringify(buildMenu(getLISTmenu())); }
    catch (e) { return JSON.stringify([]); }
}

function getUrlList(slug, filtersJson) {
    var category = String(slug || "all");
    return GAME_LIST_URL + (category !== "all" ? "?category=" + encodeURIComponent(category) : "");
}

function getUrlSearch(keyword, filtersJson) {
    return GAME_LIST_URL + "?q=" + encodeURIComponent(keyword || "");
}

function getUrlDetail(slug) {
    return String(slug || "");
}

function parseGames(raw) {
    try {
        var data = JSON.parse(String(raw || ""));
        return Array.isArray(data) ? data : (data.games || data.items || data.list || []);
    } catch (e) { return []; }
}

function cleanGame(game) {
    if (!game || !game.name || !game.url) return null;
    return {
        id: String(game.url),
        title: String(game.name),
        originName: String(game.category || game.tag || ""),
        posterUrl: String(game.image || ""),
        backdropUrl: String(game.image || ""),
        description: String(game.desc || ""),
        quality: String(game.category || "GAME"),
        lang: "HTML5",
        category: String(game.category || game.tag || ""),
        url: String(game.url)
    };
}

function filterGames(raw, apiUrl) {
    var games = parseGames(raw);
    var query = String(apiUrl || "");
    var match = query.match(/[?&]category=([^&]+)/i);
    var category = match ? decodeURIComponent(match[1]) : "";
    var out = [];
    GAME_CACHE = [];
    for (var i = 0; i < games.length; i++) {
        if (category && String(games[i].category || games[i].tag || "") !== category) continue;
        var item = cleanGame(games[i]);
        if (item) { out.push(item); GAME_CACHE.push(item); }
    }
    return out;
}

function parseListResponse(raw, apiUrl) {
    var items = filterGames(raw, apiUrl);
    return JSON.stringify({
        items: items,
        pagination: { currentPage: 1, totalPages: 1 }
    });
}

function parseSearchResponse(raw, apiUrl) {
    var all = filterGames(raw, apiUrl);
    var q = ((String(apiUrl || "").match(/[?&]q=([^&]+)/i) || [])[1] || "");
    q = decodeURIComponent(q).toLowerCase();
    if (q) all = all.filter(function (g) {
        return (g.title + " " + g.description + " " + g.category).toLowerCase().indexOf(q) >= 0;
    });
    return JSON.stringify({ items: all, pagination: { currentPage: 1, totalPages: 1 } });
}

function parseMovieDetail(html, apiUrl) {
    var url = String(apiUrl || "");
    var found = null;
    for (var i = 0; i < GAME_CACHE.length; i++) {
        if (GAME_CACHE[i].url === url) { found = GAME_CACHE[i]; break; }
    }
    return JSON.stringify({
        id: url,
        title: found ? found.title : "VAX GAME",
        posterUrl: found ? found.posterUrl : "",
        backdropUrl: found ? found.backdropUrl : "",
        description: found ? found.description : "",
        servers: [{ name: "WebView", episodes: [{ id: url, name: "Chơi ngay", slug: url }] }]
    });
}

function getJS(apiUrl){
  var url = String(apiUrl || "");
  var js = "";
  if(url.indexOf("https://www.crazygames.com") > -1){
    js += crazyGameJS();
  }
  if(url.indexOf("games.crazygames.com") > -1){
    js += crazyLoaderPatchJS();
  }
  js += gameRotateJS();
  return js;
}

var GAME_UA = "Mozilla/5.0 (Linux; Android 12; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";
// URL game THẬT top-level (các dạng crazygames hay dùng):
//  - xxx.game-files.crazygames.com/<slug>/<build>/index.html (game tĩnh)
//  - <publisher>/?...fref=crazygames.com (game ngoài, vd evowars.io)
//  - games.crazygames.com/<locale>/<slug>/index.html (loader iframe → phải bóc tiếp)
var CRAZY_GAMEFILES_RE = /https?:\/\/[a-z0-9-]+\.game-files\.crazygames\.com\/[^"'\s\\]+?\/index\.html/i;
var CRAZY_FREF_RE = /https?:\/\/(?!www\.crazygames\.com|games\.crazygames\.com)[^"'\s\\]+?\?[^"'\s\\]*fref=crazygames\.com[^"'\s\\]*/i;
var CRAZY_LOADER_RE = /https?:\/\/games\.crazygames\.com\/[^"'\s\\]+?\/index\.html/i;
var CRAZY_LOADER_URL_RE = /"loaderOptions"\s*:\s*\{[^}]*?"url"\s*:\s*"([^"]+)"/i;
// Unity WebGL: loaderOptions.unityConfigOptions.baseUrl = thư mục build → <baseUrl>/index.html
// là trang Unity standalone (chạy trực tiếp, không cần gameframe/portal).
var CRAZY_UNITY_BASE_RE = /"unityConfigOptions"\s*:\s*\{[^}]*?"baseUrl"\s*:\s*"([^"]+)"/i;

function crazyFetch(u) {
  try {
    var r = httpRequest(u, {
      method: "GET",
      headers: {
        "User-Agent": GAME_UA,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "vi-VN,vi;q=0.9,en;q=0.8"
      },
      timeout: 20000
    });
    return (r && (r.body || r.responseText)) || "";
  } catch (e) { return ""; }
}

// crazygames nhúng game trong iframe KHÁC origin → phím ảo/chuột native không dispatch vào được.
// Lấy URL game THẬT để mở top-level → input chạy.
function resolveDirectGameUrl(url) {
  var u = String(url || "");
  try {
    if (u.indexOf("crazygames.com") < 0) return u;
    if (u.indexOf("game-files.crazygames.com") > -1) return u;
    var body = crazyFetch(u);
    // 1) Game tĩnh trên game-files.
    var m = body.match(CRAZY_GAMEFILES_RE);
    if (m && m[0]) { log("direct(gamefiles): " + m[0].slice(0, 100)); return m[0]; }
    // 2) Game ngoài có fref=crazygames.com (vd evowars.io) — thường là game thật.
    m = body.match(CRAZY_FREF_RE);
    if (m && m[0]) { log("direct(fref): " + m[0].slice(0, 100)); return m[0]; }
    // 3) Loader games.crazygames.com → fetch loader, bóc URL game thật.
    m = body.match(CRAZY_LOADER_RE);
    if (m && m[0]) {
      var loader = m[0];
      var lb = crazyFetch(loader);
      // 3a) Unity WebGL: gameframe (builds.crazygames.com) chặn top-level nếu
      //     disableEmbedding. Giữ loader + patch Crazygames.load(forceEmbeddedExternally=false)
      //     để game chạy top-level (phím ảo dispatch trực tiếp, không qua iframe).
      var ub = lb.match(CRAZY_UNITY_BASE_RE);
      if (ub && ub[1]) {
        log("direct(unity-loader+patch): " + loader.slice(0, 110));
        return loader;
      }
      // 3b) Game ngoài nhúng bằng iframe (loaderOptions.url) → mở thẳng game ngoài.
      var um = lb.match(CRAZY_LOADER_URL_RE);
      if (um && um[1]) { log("direct(loader): " + um[1].slice(0, 100)); return um[1]; }
      log("direct(loader-fallback): " + loader.slice(0, 100));
      return loader;
    }
  } catch (e) { try { log("resolveDirectGame err: " + e); } catch (_) {} }
  return u;
}

// Patch cho loader Unity của crazygames: gameframe từ chối chạy top-level khi
// options.disableEmbedding=true. Bọc Crazygames.load để ép forceEmbeddedExternally=false
// → game chạy top-level, phím ảo/chuột dispatch trực tiếp.
function crazyLoaderPatchJS() {
  return `
(function(){
  try{
    if(window.__VAX_CG_LOAD_PATCH__) return;
    window.__VAX_CG_LOAD_PATCH__ = true;
    var _cg = window.Crazygames;
    function wrap(v){
      try{
        if(v && typeof v.load === 'function' && !v.__vaxWrapped){
          var orig = v.load;
          v.load = function(opts){
            try{ if(opts && typeof opts === 'object'){ opts.forceEmbeddedExternally = false; } }catch(e){}
            return orig.apply(this, arguments);
          };
          v.__vaxWrapped = true;
        }
      }catch(e){}
      return v;
    }
    try{
      Object.defineProperty(window, 'Crazygames', {
        configurable: true,
        get: function(){ return _cg; },
        set: function(v){ _cg = wrap(v); }
      });
    }catch(e){}
    if(window.Crazygames){ _cg = wrap(window.Crazygames); }
  }catch(e){}
})();
  `;
}

function gameRotateJS() {
  return `
(function () {
  'use strict';
  if (window.top !== window.self) { return; }
  if (window.__VAX_GAME_ROTATE__) { return; }
  window.__VAX_GAME_ROTATE__ = true;

  var KEY = 'vax_game_orient_v1';
  var BTN_ID = 'vax-game-rotate';
  var TOAST_ID = 'vax-game-rotate-toast';

  function bridge() {
    return window.Android || window.VaxNative || window.VaxApp || null;
  }
  function supported() {
    var a = bridge();
    if (!a) { return false; }
    return typeof a.lockLandscape === 'function'
      || typeof a.lockPortrait === 'function'
      || typeof a.setOrientation === 'function';
  }
  function getMode() {
    try {
      var v = localStorage.getItem(KEY);
      return (v === 'landscape' || v === 'portrait') ? v : '';
    } catch (e) { return ''; }
  }
  function saveMode(m) {
    try { localStorage.setItem(KEY, m); } catch (e) {}
  }
  function currentMode() {
    try {
      if (window.matchMedia && window.matchMedia('(orientation: landscape)').matches) { return 'landscape'; }
    } catch (e) {}
    return 'portrait';
  }
  function applyMode(m) {
    var a = bridge();
    if (!a) { return false; }
    try {
      if (m === 'landscape') {
        if (typeof a.lockLandscape === 'function') { a.lockLandscape(); }
        else if (typeof a.setOrientation === 'function') { a.setOrientation('landscape'); }
        else { return false; }
      } else if (m === 'portrait') {
        if (typeof a.lockPortrait === 'function') { a.lockPortrait(); }
        else if (typeof a.setOrientation === 'function') { a.setOrientation('portrait'); }
        else { return false; }
      } else {
        if (typeof a.unlockOrientation === 'function') { a.unlockOrientation(); }
        else if (typeof a.resetOrientation === 'function') { a.resetOrientation(); }
        else if (typeof a.setOrientation === 'function') { a.setOrientation('auto'); }
        else { return false; }
      }
      return true;
    } catch (e) { return false; }
  }

  var ICON_LAND = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="7" width="19" height="10" rx="2"/><line x1="18.5" y1="12" x2="19" y2="12"/></svg>';
  var ICON_PORT = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2.5" width="10" height="19" rx="2"/><line x1="10.5" y1="18.5" x2="13.5" y2="18.5"/></svg>';

  var btn = null;
  var toastEl = null;
  var toastTimer = null;
  var lastMode = '';

  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.id = TOAST_ID;
      toastEl.style.cssText = 'position:fixed;right:64px;bottom:calc(12px + env(safe-area-inset-bottom,0px));'
        + 'background:rgba(0,0,0,.86);color:#fff;border:1px solid rgba(77,171,247,.55);'
        + 'padding:7px 12px;border-radius:18px;font:600 12px/1.2 system-ui,sans-serif;'
        + 'z-index:2147483647;opacity:0;pointer-events:none;transition:opacity .18s;white-space:nowrap;';
      (document.documentElement || document.body).appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.style.opacity = '0'; }, 1200);
  }

  function paint() {
    if (!btn) { return; }
    var cur = currentMode();
    if (cur === lastMode && btn.innerHTML) { return; }
    lastMode = cur;
    btn.innerHTML = cur === 'landscape' ? ICON_LAND : ICON_PORT;
    btn.setAttribute('aria-label', cur === 'landscape' ? 'Đang ngang - chuyển dọc' : 'Đang dọc - chuyển ngang');
    btn.title = btn.getAttribute('aria-label');
  }

  function toggle() {
    var next = currentMode() === 'landscape' ? 'portrait' : 'landscape';
    if (!applyMode(next)) { toast('Thiết bị không hỗ trợ xoay'); return; }
    saveMode(next);
    toast(next === 'landscape' ? 'Xoay ngang' : 'Xoay dọc');
    setTimeout(paint, 300);
  }

  function ensure() {
    if (!document.documentElement) { return; }
    if (btn && btn.parentNode) { return; }
    var old = document.getElementById(BTN_ID);
    if (old) { btn = old; paint(); return; }
    btn = document.createElement('button');
    btn.id = BTN_ID;
    btn.type = 'button';
    btn.style.cssText = 'position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));'
      + 'width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.45);'
      + 'background:rgba(0,0,0,.55);color:#fff;display:flex;align-items:center;justify-content:center;'
      + 'padding:0;z-index:2147483647;cursor:pointer;opacity:.45;'
      + 'transition:opacity .15s;-webkit-tap-highlight-color:transparent;touch-action:manipulation;';
    btn.addEventListener('touchstart', function (e) { e.stopPropagation(); btn.style.opacity = '1'; }, { passive: true });
    btn.addEventListener('touchend', function (e) { e.stopPropagation(); btn.style.opacity = '.45'; }, { passive: true });
    btn.addEventListener('pointerdown', function (e) {
      e.stopPropagation(); btn.style.opacity = '1';
    });
    btn.addEventListener('pointerup', function (e) {
      e.stopPropagation(); btn.style.opacity = '.45';
    });
    btn.addEventListener('pointercancel', function () { btn.style.opacity = '.45'; });
    btn.addEventListener('pointerleave', function () { btn.style.opacity = '.45'; });
    btn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation(); toggle();
    });
    (document.documentElement || document.body).appendChild(btn);
    lastMode = '';
    paint();
  }

  function boot() {
    var saved = getMode();
    if (saved) { applyMode(saved); }
    ensure();
    setTimeout(ensure, 400);
    setTimeout(ensure, 1500);
    setTimeout(ensure, 3000);
    setInterval(function () {
      if (!document.getElementById(BTN_ID)) { btn = null; ensure(); }
      else { paint(); }
    }, 1500);
    try {
      window.addEventListener('load', ensure);
      document.addEventListener('vax:game-dom-reset', function () { setTimeout(ensure, 0); });
      window.addEventListener('orientationchange', function () { lastMode = ''; setTimeout(paint, 250); });
      window.addEventListener('resize', function () { lastMode = ''; setTimeout(paint, 250); });
    } catch (e) {}
  }

  try { window.__VaxRotate = { mount: ensure, toggle: toggle, mode: currentMode }; } catch (e) {}

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
  `;
}

function crazyGameJS() {
  return `
(function () {
  'use strict';
  if (window.__GLS_INIT) { return; }
  window.__GLS_INIT = true;

  var TAG        = '[GLS]';
  var STYLE_ID   = '__gls_loader_style';
  var ROOT_ID    = '__gls_iframe_root';
  var IFRAME_SEL = 'iframe#game-iframe, iframe.GameContainerMobile_gameIframe__kYvt0, iframe.bs-GameContainer--game';
  var AUTO_HIDE_MS = 3000;

  function log()   { try { var a=[].slice.call(arguments); a.unshift(TAG); console.log.apply(console,a); } catch(e){} }
  function warn()  { try { var a=[].slice.call(arguments); a.unshift(TAG); console.warn.apply(console,a); } catch(e){} }
  function error() { try { var a=[].slice.call(arguments); a.unshift(TAG); console.error.apply(console,a); } catch(e){} }

  log('boot v3, readyState=' + document.readyState);

  /* ---------- Loader qua CSS pseudo-element (KHÔNG chèn DOM) ---------- */
  var LOADER_CSS = ''
    + 'html::before{content:"ĐANG TẢI GAME\\n Xin vui lòng chờ chút nhé.";'
    + 'white-space:pre-wrap;position:fixed;top:0;left:0;right:0;bottom:0;'
    + 'text-align:center;padding-top:40vh;box-sizing:border-box;'
    + 'background:#0f0f14;color:#fff;'
    + 'font:700 22px/1.7 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;'
    + 'z-index:2147483647;pointer-events:auto;}'
    + 'html::after{content:"";position:fixed;top:62%;left:50%;'
    + 'width:46px;height:46px;margin:-23px 0 0 -23px;'
    + 'border:4px solid rgba(255,255,255,.15);border-top-color:#9b6dff;border-radius:50%;'
    + 'animation:__gls_spin .85s linear infinite;z-index:2147483647;pointer-events:auto;}'
    + '@keyframes __gls_spin{to{transform:rotate(360deg)}}';

  function injectLoaderStyle() {
    if (document.getElementById(STYLE_ID)) { log('loader: style already present'); return true; }
    var parent = document.head || document.documentElement;
    if (!parent) { warn('loader: no parent yet'); return false; }
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = LOADER_CSS;
    parent.appendChild(s);
    log('loader: style injected into ' + parent.tagName);
    return true;
  }

  if (!injectLoaderStyle()) {
    document.addEventListener('DOMContentLoaded', function () {
      log('loader: retry style inject on DOMContentLoaded');
      injectLoaderStyle();
    }, { once: true });
  }

  var hidden = false;
  function hideLoader(reason) {
    if (hidden) { log('loader: HIDE skipped (already), reason=' + reason); return; }
    hidden = true;
    log('loader: HIDE begin, reason=' + reason);
    try {
      var s = document.getElementById(STYLE_ID);
      if (s && s.parentNode) { s.parentNode.removeChild(s); log('loader: style removed from DOM'); }
      else { warn('loader: style element NOT FOUND'); }
    } catch (e) { error('loader: hide threw', e); }
    log('loader: HIDE end');
  }

  var autoHideTimer = setTimeout(function () { hideLoader('auto-30s'); }, AUTO_HIDE_MS);

  /* ---------- Watch & Swap ---------- */
  var swapped = false;
  var watching = false;
  var mo = null, pollId = 0, heartbeatId = 0;
  var startTime = Date.now();
  function elapsed() { return Date.now() - startTime; }
  function findIframe() { try { return document.querySelector(IFRAME_SEL); } catch (e) { return null; } }

  function stopWatching(reason) {
    log('watch: STOP, reason=' + reason);
    if (mo) { try { mo.disconnect(); } catch (e) {} mo = null; }
    if (pollId) { clearInterval(pollId); pollId = 0; }
    if (heartbeatId) { clearInterval(heartbeatId); heartbeatId = 0; }
    watching = false;
  }

  function doSwap(iframe) {
    if (swapped) { return; }
    if (!iframe) { return; }
    swapped = true;
    log('swap: BEGIN at +' + elapsed() + 'ms, iframe.src=' + String(iframe.src || '').slice(0, 100));
    stopWatching('swap-start');
    clearTimeout(autoHideTimer);

    /* A. Ẩn loading NGAY (bất chấp các bước sau có lỗi hay không) */
    try { hideLoader('swap-pre-hide'); } catch (e) { error('swap A threw', e); }

    /* B. Tạo root container fullscreen */
    var root = null;
    try {
      root = document.getElementById(ROOT_ID);
      if (!root) {
        root = document.createElement('div');
        root.id = ROOT_ID;
        root.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;'
          + 'width:100vw;height:100vh;margin:0;padding:0;border:0;'
          + 'background:#000;z-index:2147483646;overflow:hidden;';
        document.documentElement.appendChild(root);
        log('swap B: root CREATED');
      } else {
        log('swap B: root exists');
      }
    } catch (e) { error('swap B threw', e); }

    /* C. Move iframe sang root */
    if (root) {
      try {
        root.appendChild(iframe);
        iframe.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;'
          + 'border:0;margin:0;padding:0;display:block;';
        log('swap C: iframe MOVED into root, src=' + String(iframe.src || '').slice(0, 100));
      } catch (e) { error('swap C threw', e); }
    } else {
      error('swap C: SKIPPED (no root)');
    }

    /* D/E. KHÔNG xoá DOM/không gỡ <script> nữa (tránh làm hỏng trang game và gây màn đen).
       Root overlay (z-index cao, nền đen) đã phủ lên nội dung portal nên không cần wipe. */
    log('swap D/E: skip wipe (non-destructive)');

    /* F. Reset html/body: không viền, không cuộn (chỉ style, không xoá node) */
    try {
      var d = document.documentElement.style;
      d.margin='0'; d.padding='0'; d.overflow='hidden'; d.width='100%'; d.height='100%'; d.background='#000';
      if (document.body) {
        var b = document.body.style;
        b.margin='0'; b.padding='0'; b.overflow='hidden'; b.width='100%'; b.height='100%'; b.background='#000';
      }
      log('swap F: style reset OK');
    } catch (e) { error('swap F threw', e); }

    /* F2. Mount nút xoay SAU khi DOM đã xoá/ổn định (ngoài iframe) */
    try {
      if (window.__VaxRotate && typeof window.__VaxRotate.mount === 'function') {
        window.__VaxRotate.mount();
      }
      document.dispatchEvent(new Event('vax:game-dom-reset'));
      setTimeout(function () { try { if (window.__VaxRotate) window.__VaxRotate.mount(); } catch (e2) {} }, 300);
    } catch (e) { warn('swap F2 rotate mount threw', e); }

    /* G. Thử fullscreen (bọc kỹ) */
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        var p = document.documentElement.requestFullscreen();
        if (p && typeof p.then === 'function') {
          p.then(function () { log('swap G: fullscreen OK'); })
           .catch(function (err) { warn('swap G: fullscreen REJECTED: ' + (err && err.message)); });
        }
      } else if (document.fullscreenElement) { log('swap G: already fullscreen'); }
      else { warn('swap G: fullscreen API missing'); }
    } catch (e) { warn('swap G threw', e); }

    /* H. Verify sau 1s và 5s */
    setTimeout(function () {
      var okIframe    = !!findIframe();
      var styleGone   = !document.getElementById(STYLE_ID);
      var bodyEmpty   = !!(document.body && document.body.childElementCount === 0);
      var rootOk      = !!document.getElementById(ROOT_ID);
      log('verify+1s: iframe=' + okIframe + ' styleGone=' + styleGone
          + ' bodyEmpty=' + bodyEmpty + ' rootOk=' + rootOk);
      if (!styleGone) {
        warn('verify+1s: style STILL PRESENT — force removing');
        try { var s2 = document.getElementById(STYLE_ID); if (s2 && s2.parentNode) s2.parentNode.removeChild(s2); } catch (e) {}
      }
    }, 1000);

    setTimeout(function () {
      log('verify+5s: iframe=' + !!findIframe()
          + ' styleGone=' + !document.getElementById(STYLE_ID)
          + ' loaderHidden=' + hidden);
    }, 5000);

    log('swap: DONE (sync portion)');
  }

  function startWatching(reason) {
    if (watching || swapped) { log('watch: skip, reason=' + reason); return; }
    watching = true;
    log('watch: START reason=' + reason + ', readyState=' + document.readyState);

    var f = findIframe();
    if (f) { log('watch: iframe already present'); doSwap(f); return; }

    try {
      mo = new MutationObserver(function () {
        var el = findIframe();
        if (el) { log('watch: iframe FOUND via MutationObserver'); doSwap(el); }
      });
      mo.observe(document.documentElement || document, { childList: true, subtree: true });
      log('watch: MutationObserver attached');
    } catch (e) { error('watch: MO setup threw', e); }

    pollId = setInterval(function () {
      var el = findIframe();
      if (el) { log('watch: iframe FOUND via polling'); doSwap(el); }
    }, 300);
    log('watch: poll every 300ms started');

    heartbeatId = setInterval(function () {
      if (swapped) { return; }
      log('watch: heartbeat +' + elapsed() + 'ms, iframe=' + (findIframe() ? 'FOUND' : 'waiting'));
    }, 2000);
    log('watch: heartbeat every 2s started');
  }

  if (document.documentElement) { startWatching('immediate'); }
  else {
    document.addEventListener('DOMContentLoaded', function () {
      startWatching('domcontentloaded');
    }, { once: true });
  }
})();
  `;
}

function parseDetailResponse(html, apiUrl) {
    var rawJS = getJS(apiUrl);
    var ref = String(apiUrl || "").indexOf("crazygames.com") > -1
      ? "https://www.crazygames.com/"
      : "https://vaxplugins.alokillgtv05.workers.dev/";
    return JSON.stringify({
          url: apiUrl,
          mimeType: "text/html",
          isEmbed: true,
          orientation: "auto",
          headers: {
            "Referer": ref,
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Sniffer": false,
            "WebView": "true",
            "Block-AutoClick": "true",
            "Block-Ads": false,
            "Block-Css": "",
            "Custom-Js": rawJS
          },
          subtitles: []
        });
}

// Trả thẳng cấu hình WebView từ "id" (URL game) — tránh native fetch lại trang game
// rồi mới parse. Native nhận JSON có header "WebView":"true" → mở WebView embed.
// Với crazygames (game nằm trong iframe khác origin) → đổi sang URL game trực tiếp.
function getStreamLink(episodeId, datasend) {
    var raw = String(episodeId || "");
    var direct = resolveDirectGameUrl(raw);
    return parseDetailResponse("", direct);
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

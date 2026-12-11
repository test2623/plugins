
var SITE = "https://exporntoons.net";
var UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/604.1.14 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/604.1.14";
var POPUP_HTML = "";

// các tab danh mục (khớp tham số trên exporntoons)
var TABS = [
  { slug: "now", title: "Mới Nhất" },
  { slug: "top", title: "Xem Nhiều" }
];

function logIt(m) { try { log("[exporntoons] " + m); } catch (e) {} }

// ---------- HTTP ----------
function httpGet(url, extra) {
  var h = {
    "User-Agent": UA,
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9"
  };
  if (extra) { for (var k in extra) { h[k] = extra[k]; } }
  try {
    var r = httpRequest(url, { method: "GET", headers: h });
    return (r && r.body) ? String(r.body) : "";
  } catch (e) { logIt("httpGet err " + url + " : " + e); return ""; }
}

function abs(u) {
  if (!u) { return ""; }
  if (String(u).indexOf("http") === 0) { return u; }
  return SITE + (String(u).charAt(0) === "/" ? "" : "/") + u;
}

function pageOf(apiUrl) {
  var m = String(apiUrl || "").match(/[?&]p=(\d+)/);
  return m ? (parseInt(m[1], 10) || 1) : 1;
}

// =============================================================================
// MANIFEST
// =============================================================================
function getManifest() {
  try {
    return JSON.stringify({
      "id": "exporntoons",
      "name": "ExPornToons [XXX]",
      "version": "1.1",
      "author": "alokillgtv",
      "info": "ExPornToons - watch free adult videos",
      "baseUrl": SITE,
      "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/exporntoons.png",
      "isEnabled": true,
      "isAdult": true,
      "adblock": false,
      "type": "VIDEO",
      "layoutType": "VERTICAL",
      "orientation": "auto",
      "subtitleCat": true,
      "debug": true,
      "playerType": "exoplayer",
      "popup_html": POPUP_HTML
    });
  } catch (e) {
    return JSON.stringify({
      "id": "loiapp",
      "name": "Plugin bị lỗi cài đặt",
      "version": "1.0",
      "info": "Plugin đang bị lỗi: \n" + e,
      "baseUrl": SITE,
      "isEnabled": true,
      "type": "MOVIE",
      "playerType": "exoplayer"
    });
  }
}

// =============================================================================
// MENU
// =============================================================================
function getHomeSections() {
  var out = [];
  for (var i = 0; i < TABS.length; i++) {
    out.push({ slug: TABS[i].slug, title: TABS[i].title, type: "Grid" });
  }
  return JSON.stringify(out);
}

function getPrimaryCategories() {
  var out = [];
  for (var i = 0; i < TABS.length; i++) {
    out.push({ name: TABS[i].title, slug: TABS[i].slug });
  }
  return JSON.stringify(out);
}

function getFilterConfig() {
  try {
    return JSON.stringify({ category: JSON.parse(getPrimaryCategories()) });
  } catch (e) {
    return JSON.stringify({ category: [] });
  }
}

// =============================================================================
// URL BUILDERS
// =============================================================================
function getUrlList(slug, filtersJson) {
  var page = 1;
  try { page = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1; } catch (e) {}
  var s = String(slug || "now");

  if (s.indexOf("http") === 0) {
    return s + (s.indexOf("?") > -1 ? "&" : "?") + "p=" + page;
  }
  return SITE + "/" + s.replace(/^\//, "") + "?p=" + page;
}

function getUrlSearch(keyword, filtersJson) {
  var page = 1;
  try { page = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1; } catch (e) {}
  return SITE + "/video/" + encodeURIComponent(keyword || "") + "?p=" + page;
}

function getUrlDetail(slug, datasend) {
  if (slug && String(slug).indexOf("http") === 0) { return String(slug); }
  return abs(String(slug || ""));
}

function getUrlCategories() { return SITE; }

// =============================================================================
// LIST / SEARCH PARSER
// =============================================================================
function pushCard(items, href, title, cover, meta) {
  if (!href || !title) { return; }
  items.push({
    id: abs(href),
    title: title,
    posterUrl: abs(cover),
    backdropUrl: abs(cover),
    quality: "HD",
    episode_current: meta || "",
    datasend: JSON.stringify({ title: title, posterUrl: abs(cover) })
  });
}

function parseCards(html, apiUrl) {
  var items = [];
  try {
    // Cloudflare đang chặn (trang trả về "Just a moment...")
    if (String(html).indexOf("Just a moment") > -1) {
      logIt("Cloudflare challenge - hãy mở bằng WebView 1 lần để lấy cookie");
      return JSON.stringify({ items: [], pagination: { currentPage: pageOf(apiUrl), totalPages: pageOf(apiUrl), totalItems: 0, itemsPerPage: 24 } });
    }
    var $doc = _$(html);
    $doc.find(".item").each(function () {
      var href = this.find(".item_link").attr("href");
      var title = (this.find(".title").text() || "").trim();
      var img = this.find(".i_img img");
      if (!img.length) { img = this.find("img").first(); }
      // src thường là placeholder 1px -> ưu tiên data-src
      var cover = img.attr("data-src") || img.attr("data-original") || img.attr("src") || "";
      if (String(cover).indexOf("data:image") === 0) { cover = ""; }
      var views = (this.find(".m_views").text() || "").trim();
      var time = (this.find(".m_time").text() || "").trim();
      var meta = views + (time ? " • " + time : "");
      pushCard(items, href, title, cover, meta);
    });
  } catch (e) { logIt("parseCards err " + e); }

  var cur = pageOf(apiUrl);
  return JSON.stringify({
    items: items,
    pagination: {
      currentPage: cur,
      totalPages: items.length > 0 ? (cur + 1) : cur,
      totalItems: items.length,
      itemsPerPage: 24
    }
  });
}

function parseListResponse(html, apiUrl) { return parseCards(html, apiUrl); }
function parseSearchResponse(html, apiUrl) { return parseCards(html, apiUrl); }

// =============================================================================
// BÓC window.playlist
// =============================================================================
function extractPlaylist(html) {
  var h = String(html || "");
  // lấy đúng khối JSON sau window.playlist = { ... }  (cân bằng ngoặc)
  var idx = h.search(/window\.playlist\s*=\s*\{/);
  if (idx < 0) { return null; }
  var start = h.indexOf("{", idx);
  var depth = 0, inStr = false, esc = false;
  for (var j = start; j < h.length; j++) {
    var c = h.charAt(j);
    if (inStr) {
      if (esc) { esc = false; }
      else if (c === "\\") { esc = true; }
      else if (c === '"') { inStr = false; }
    } else {
      if (c === '"') { inStr = true; }
      else if (c === "{") { depth++; }
      else if (c === "}") { depth--; if (depth === 0) { return h.slice(start, j + 1); } }
    }
  }
  return null;
}

function getPlaylist(html) {
  var json = extractPlaylist(html);
  if (!json) { return null; }
  try { return JSON.parse(json); } catch (e) { logIt("playlist parse err " + e); return null; }
}

// lấy danh sách nguồn, sắp xếp chất lượng giảm dần
function getSources(html) {
  var pl = getPlaylist(html);
  if (!pl || !pl.sources || !pl.sources.length) { return []; }
  var out = [];
  for (var i = 0; i < pl.sources.length; i++) {
    var s = pl.sources[i];
    if (!s || !s.file || !s.label) { continue; }
    var q = parseInt(s.label, 10) || 0;
    out.push({
      file: String(s.file),
      q: q,
      type: s.type || "mp4",
      def: !!s.default
    });
  }
  out.sort(function (a, b) { return b.q - a.q; });
  return out;
}

// =============================================================================
// DETAIL
// =============================================================================
function parseMovieDetail(html, url, datasend) {
  var meta = {};
  try { if (datasend) { meta = JSON.parse(datasend); } } catch (e) {}

  var title = meta.title || "";
  var poster = meta.posterUrl || "";
  var description = "";
  try {
    var $doc = _$(html);
    var ogt = $doc.find("meta[property='og:title']").attr("content");
    var ogi = $doc.find("meta[property='og:image']").attr("content");
    var ogd = $doc.find("meta[property='og:description']").attr("content");
    if (ogt) { title = ogt; }
    if (ogi) { poster = ogi; }
    if (ogd) { description = ogd; }
  } catch (e) { logIt("parseMovieDetail err " + e); }

  if (!title) { title = "ExPornToons"; }
  var epBase = abs(url);

  // tạo tập: "Auto" (mặc định) + từng chất lượng, theo mẫu |data:q=<n>
  var episodes = [];
  try {
    var srcs = getSources(html); // đã sort chất lượng giảm dần
    if (srcs.length) {
      // "Tự Động" -> nguồn cao nhất (mặc định tốt nhất), các mức còn lại phía sau
      episodes.push({ id: epBase + "|data:q=auto", name: "Tự Động", slug: "auto" });
      for (var j = 1; j < srcs.length; j++) {
        var s = srcs[j];
        episodes.push({ id: epBase + "|data:q=" + s.q, name: s.q ? (s.q + "p") : s.type, slug: "q" + s.q });
      }
    }
  } catch (e) { logIt("build episodes err " + e); }

  if (episodes.length === 0) {
    episodes.push({ id: epBase, name: "Xem Phim", slug: "full" });
  }

  var servers = [{ name: "ExPornToons", episodes: (function (arr) {
    var ids = [];
    for (var i = 0; i < arr.length; i++) { ids.push({ name: arr[i].name, url: arr[i].id }); }
    return ids.length ? [{ id: ids[0].url, name: "Xem ngay", slug: "full", ids: ids }] : [];
  })(episodes) }];

  return JSON.stringify({
    id: epBase,
    title: title,
    originName: title,
    posterUrl: poster,
    backdropUrl: poster,
    description: description,
    quality: "HD",
    year: "",
    status: "",
    category: "",
    servers: servers
  });
}

// =============================================================================
// PLAY
// =============================================================================
function parseDetailResponse(html, url, datasend) {
  try {
    var wantM = String(url || "").match(/[|]data:q=([^&|]+)/);
    var want = wantM ? String(wantM[1]) : "";

    var srcs = getSources(html);
    var pick = null;
    if (want && want !== "auto") {
      var q = parseInt(want, 10) || 0;
      for (var i = 0; i < srcs.length; i++) { if (srcs[i].q === q) { pick = srcs[i]; break; } }
    }
    if (!pick && srcs.length) {
      pick = srcs[0]; // auto / không xác định -> chất lượng cao nhất
    }

    var play = pick ? pick.file.replace(/&amp;/g, "&") : "";
    logIt("play q=" + want + " => " + play);

    var mime = /\.m3u8/i.test(play) ? "application/x-mpegURL" : "video/mp4";
    var ref = String(url || "").replace(/[|].*$/, "") || (SITE + "/");

    return JSON.stringify({
      url: play,
      mimeType: mime,
      isEmbed: false,
      headers: {
        "User-Agent": UA,
        "Referer": ref,
        "Origin": SITE
      },
      subtitles: []
    });
  } catch (e) {
    logIt("parseDetailResponse err " + e);
    return JSON.stringify({ url: "", isEmbed: false, headers: {}, subtitles: [] });
  }
}

// =============================================================================
// CÁC HÀM TÙY CHỌN
// =============================================================================
function parseCategoriesResponse(apiResponseJson) { return getPrimaryCategories(); }
function parseCountriesResponse() { return "[]"; }
function parseYearsResponse() { return "[]"; }
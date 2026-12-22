
var SITE = "https://hanime1.me";
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
var popup_html = "";

// các mục menu bỏ qua (không phải danh mục phim)
var NAV_IGNORE = ["新番預告", "H漫畫", "無碼18禁遊"];

function logIt(m) { try { log("[hanime1] " + m); } catch (e) {} }

// ---------- HTTP ----------
function httpGet(url, extra) {
  var h = {
    "User-Agent": UA,
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "zh-TW,zh;q=0.9,en;q=0.8"
  };
  if (extra) { for (var k in extra) { h[k] = extra[k]; } }
  try {
    var r = httpRequest(url, { method: "GET", headers: h });
    return (r && r.body) ? String(r.body) : "";
  } catch (e) { logIt("httpGet err " + url + " : " + e); return ""; }
}

// biến href tương đối thành tuyệt đối
function abs(u) {
  if (!u) { return ""; }
  if (String(u).indexOf("http") === 0) { return u; }
  return SITE + (String(u).charAt(0) === "/" ? "" : "/") + u;
}

function joinPage(url, page) {
  if (!page || page <= 1) { return url; }
  return url + (url.indexOf("?") > -1 ? "&" : "?") + "page=" + page;
}

function pageOf(apiUrl) {
  var m = String(apiUrl || "").match(/[?&]page=(\d+)/);
  return m ? (parseInt(m[1], 10) || 1) : 1;
}

// =============================================================================
// MANIFEST
// =============================================================================
function getManifest() {
  try {
    return JSON.stringify({
      "id": "hanime",
      "name": "Hanime [XXX]",
      "version": "1.2",
      "author": "alokillgtv",
      "info": "Hentai là vĩnh hằng...",
      "baseUrl": SITE,
      "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/hanime.png",
      "isEnabled": true,
      "isAdult": true,
      "adblock": false,
      "type": "MOVIE",
      "layoutType": "VERTICAL",
      "orientation": "auto",
      "subtitleCat": false,
      "debug": true,
      "playerType": "exoplayer",
      popup_html: popup_html
    });
  } catch (e) {
    return JSON.stringify({
      "id": "loiapp",
      "name": "Plugin bị lỗi cài đặt",
      "version": "1.1",
      "info": "Plugin đang bị lỗi: \n" + e,
      "baseUrl": SITE,
      "isEnabled": true,
      "type": "MOVIE",
      "playerType": "exoplayer"
    });
  }
}

// =============================================================================
// MENU (nav động, có cache)
// =============================================================================
var NAV_CACHE = null;

function getNavItems() {
  if (NAV_CACHE) { return NAV_CACHE; }
  var items = [];
  try {
    var html = httpGet(SITE);
    var $doc = _$(html);
    $doc.find("#main-nav-home > a.nav-item").each(function () {
      var name = (this.text() || "").trim();
      var href = this.attr("href");
      if (!name || !href) { return; }
      for (var i = 0; i < NAV_IGNORE.length; i++) {
        if (name.indexOf(NAV_IGNORE[i]) > -1) { return; }
      }
      items.push({ name: name, href: encodeURI(href) });
    });
  } catch (e) { logIt("getNavItems err " + e); }
  NAV_CACHE = items;
  return items;
}

function getHomeSections() {
  try {
    var nav = getNavItems();
    var out = [];
    for (var i = 0; i < nav.length; i++) {
      out.push({ slug: nav[i].href, title: nav[i].name, type: "Horizontal" });
    }
    if (out.length === 0) {
      out.push({ slug: "/", title: "Hanime1", type: "Grid" });
    }
    return JSON.stringify(out);
  } catch (e) {
    logIt("getHomeSections err " + e);
    return JSON.stringify([{ slug: "/", title: "Hanime1", type: "Grid" }]);
  }
}

function getPrimaryCategories() {
  try {
    var nav = getNavItems();
    var out = [];
    for (var i = 0; i < nav.length; i++) {
      out.push({ name: nav[i].name, slug: nav[i].href });
    }
    return JSON.stringify(out);
  } catch (e) {
    logIt("getPrimaryCategories err " + e);
    return JSON.stringify([]);
  }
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
  var url = abs(slug || "/");
  url = joinPage(url, page);
  logIt("getUrlList " + url);
  return url;
}

function getUrlSearch(keyword, filtersJson) {
  var page = 1;
  try { page = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1; } catch (e) {}
  return SITE + "/search?query=" + encodeURIComponent(keyword || "") + "&page=" + page;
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
  if (!href) { return; }
  items.push({
    id: abs(href),
    title: title || "",
    posterUrl: abs(cover),
    backdropUrl: abs(cover),
    quality: "HD",
    episode_current: "",
    datasend: JSON.stringify(meta || { title: title || "", posterUrl: abs(cover) })
  });
}

// ảnh bìa: ưu tiên data-src, bỏ ảnh icon/quảng cáo
function bestImage(scope) {
  var fallback = "", good = "";
  scope.find("img").each(function () {
    var u = this.attr("data-src") || this.attr("data-original") || this.attr("src") || "";
    if (!u) { return; }
    if (!fallback) { fallback = u; }
    if (!good && String(u).indexOf("/image/icon/") === -1) { good = u; }
  });
  return good || fallback;
}

function cardTitle(scope) {
  return (scope.find(".home-rows-videos-title").text() || "").trim() ||
         (scope.find(".title").text() || "").trim() ||
         (scope.find(".card-mobile-title").text() || "").trim();
}

function parseCards(html, apiUrl) {
  var items = [];
  try {
    var $doc = _$(html);
    $doc.find("a[href*='/watch']").each(function () {
      var href = this.attr("href");
      if (!href || href.indexOf("/watch") === -1) { return; }
      var title = cardTitle(this);
      if (!title) { return; } // bỏ quảng cáo / thẻ không có tiêu đề
      pushCard(items, href, title, bestImage(this));
    });
  } catch (e) { logIt("parseCards err " + e); }

  var cur = pageOf(apiUrl);
  return JSON.stringify({
    items: items,
    pagination: {
      currentPage: cur,
      totalPages: items.length > 0 ? (cur + 1) : cur,
      totalItems: items.length,
      itemsPerPage: 20
    }
  });
}

function parseListResponse(html, apiUrl) { return parseCards(html, apiUrl); }
function parseSearchResponse(html, apiUrl) { return parseCards(html, apiUrl); }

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
    if (ogt) { title = ogt.replace(/\s*-\s*Hanime1\.me\s*$/i, ""); }
    if (ogi) { poster = ogi; }
    if (ogd) { description = ogd; }
  } catch (e) { logIt("parseMovieDetail err " + e); }

  if (!title) { title = "Hanime1"; }
  var epId = abs(url);

  var servers = [{
    name: "Hanime1",
    episodes: [{ id: epId, name: "Xem Phim", slug: "full" }]
  }];

  return JSON.stringify({
    id: epId,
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
// PLAY  —  bóc link mp4 (cao nhất) trong <video><source>, dự phòng .m3u8
// =============================================================================
function pickVideo(h) {
  var best = "", bestRes = -1, m;
  var re = /https?:\/\/[^"'\s<>]+?\.mp4\?[^"'\s<>]+/g;
  while ((m = re.exec(h))) {
    var u = m[0];
    if (u.indexOf("/image/") > -1) { continue; } // bỏ thumbnail/icon
    var rm = u.match(/-(\d+)p\.mp4/);
    var res = rm ? parseInt(rm[1], 10) : 0;
    if (res > bestRes) { bestRes = res; best = u; }
  }
  if (!best) {
    var mm = h.match(/https?:\/\/[^"'\s<>]+?\.m3u8[^"'\s<>]*/);
    if (mm) { best = mm[0]; }
  }
  return best;
}

function parseDetailResponse(html, url, datasend) {
  try {
    var h = String(html || "");
    var play = pickVideo(h).replace(/&amp;/g, "&");
    logIt("play => " + play);

    var mime = /\.m3u8/i.test(play) ? "application/x-mpegURL" : "video/mp4";
    var ref = String(url || "").replace(/\|.*$/, "") || (SITE + "/");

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

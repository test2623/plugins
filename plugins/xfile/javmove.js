
var SITE = "https://javmove.com";
var UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0.1 Mobile/15E148 Safari/604.1";
var WATCH_REF = "https://javquick.com/";

// các tab danh mục (khớp tham số trên javmove)
var TABS = [
  { slug: "release", title: "Mới Nhất" },
  { slug: "upcoming", title: "Sắp Ra Mắt" }
];

function logIt(m) { try { log("[javmove] " + m); } catch (e) {} }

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

function clean(u) { return String(u || "").replace(/\|.*$/, ""); }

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
      "id": "javmove",
      "name": "JAVMove [XXX]",
      "version": "1.2",
      "author": "alokillgtv",
      "info": "JAVMove - watch JAV movies online",
      "baseUrl": SITE,
      "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/javmove.png",
      "isEnabled": true,
      "isAdult": true,
      "adblock": false,
      "type": "MOVIE",
      "layoutType": "VERTICAL",
      "orientation": "auto",
      "subtitleCat": false,
      "debug": true,
      "playerType": "exoplayer"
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
    out.push({ slug: TABS[i].slug, title: TABS[i].title, type: "Horizontal" });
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
  var s = String(slug || "release");
  if (s.indexOf("http") === 0) {
    return s + (s.indexOf("?") > -1 ? "&" : "?") + "page=" + page;
  }
  return SITE + "/" + s.replace(/^\//, "") + "?page=" + page;
}

function getUrlSearch(keyword, filtersJson) {
  var page = 1;
  try { page = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1; } catch (e) {}
  return SITE + "/search?q=" + encodeURIComponent(keyword || "") + "&page=" + page;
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
    var $doc = _$(html);
    $doc.find("#movie-list article").each(function () {
      var a = this.find("a[rel='bookmark']");
      if (!a.length) { a = this.find("a").first(); }
      var href = a.attr("href");
      var h2 = this.find("h2");
      var title = (h2.attr("title") || h2.text() || "").trim();
      var img = this.find(".movie-image");
      if (!img.length) { img = this.find("img").first(); }
      var cover = img.attr("data-srcset") || img.attr("src") || "";
      var pub = "";
      try { pub = String(this.find("time").first().attr("datetime") || "").split("T")[0]; } catch (e) {}
      pushCard(items, href, title, cover, pub);
    });
  } catch (e) { logIt("parseCards err " + e); }

  var cur = pageOf(apiUrl);
  return JSON.stringify({
    items: items,
    pagination: {
      currentPage: cur,
      totalPages: items.length > 0 ? (cur + 1) : cur,
      totalItems: items.length,
      itemsPerPage: 12
    }
  });
}

function parseListResponse(html, apiUrl) { return parseCards(html, apiUrl); }
function parseSearchResponse(html, apiUrl) { return parseCards(html, apiUrl); }

// =============================================================================
// DETAIL  —  mỗi nhóm .video-format thành 1 server, mỗi part là 1 tập
// =============================================================================
function formatPriority(t) {
  if (/^FullHD/i.test(t)) { return 1; }
  if (/^HD/i.test(t)) { return 2; }
  if (/^SD/i.test(t)) { return 3; }
  return 999;
}

function parseMovieDetail(html, url, datasend) {
  var meta = {};
  try { if (datasend) { meta = JSON.parse(datasend); } } catch (e) {}

  var title = meta.title || "";
  var poster = meta.posterUrl || "";
  var description = "";
  var pageUrl = clean(url);

  var groups = [];
  try {
    var $doc = _$(html);

    // tiêu đề / mô tả / ảnh bìa
    if (!title) { title = ($doc.find("h1").first().text() || "").trim(); }
    if (!title) {
      var tt = ($doc.find("title").text() || "").replace(/\s*\|\s*JAVMove\s*$/i, "").trim();
      title = tt;
    }
    description = ($doc.find("meta[name='description']").attr("content") || "").trim();
    if (!poster) {
      $doc.find("img").each(function () {
        var s = this.attr("src") || "";
        if (!poster && s.indexOf("/media/") > -1) { poster = s; }
      });
    }

    // các nhóm chất lượng
    $doc.find(".video-format").each(function () {
      var fmt = (this.find(".video-format-header").text() || "").trim() || "HD";
      var eps = [];
      this.find(".video-source-btn").each(function () {
        var href = (this.attr("href") || "").replace(/&amp;/g, "&");
        var ttl = (this.attr("title") || "").trim();
        var pm = ttl.match(/part\s*(\d+)/i);
        var partNo = pm ? parseInt(pm[1], 10) : eps.length + 1;
        // href="#" -> dùng chính trang này (part 1 của định dạng mặc định)
        var target = (href && href.indexOf("#") === -1) ? abs(href) : pageUrl;
        eps.push({
          id: target + "|data:fmt=" + encodeURIComponent(fmt) + "&p=" + partNo,
          name: "part " + partNo,
          slug: fmt + "-p" + partNo
        });
      });
      if (eps.length) { groups.push({ title: fmt, episodes: eps }); }
    });
  } catch (e) { logIt("parseMovieDetail err " + e); }

  if (!title) { title = "JAVMove"; }

  // sắp xếp nhóm theo ưu tiên chất lượng
  groups.sort(function (a, b) { return formatPriority(a.title) - formatPriority(b.title); });

  if (groups.length === 0) {
    groups.push({ title: "HD", episodes: [{ id: pageUrl, name: "Xem Phim", slug: "full" }] });
  }

  var servers = [];
  for (var i = 0; i < groups.length; i++) {
    servers.push({ name: groups[i].title, episodes: groups[i].episodes });
  }

  return JSON.stringify({
    id: pageUrl,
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
// PLAY — đọc data-id từ trang đã fetch, rồi gọi /watch?token= để lấy url mp4
// =============================================================================
function parseDetailResponse(html, url, datasend) {
  try {
    var pageUrl = clean(url);
    var token = "";
    try { token = (_$(html).find("#video-player").attr("data-id") || "").trim(); } catch (e) {}
    if (!token) {
      logIt("không thấy data-id ở " + pageUrl);
      return JSON.stringify({ url: "", isEmbed: false, headers: {}, subtitles: [] });
    }

    // &mse=0 -> server trả MP4 trực tiếp (thay vì chuỗi DRM "ticket|iv|url" cho MSE/wasm).
    var raw = httpGet(SITE + "/watch?token=" + encodeURIComponent(token) + "&mse=0", { "Referer": WATCH_REF });
    var play = String(raw || "").trim();
    if (play.indexOf("http") !== 0) {
      // Fallback: có thể là chuỗi "ticket|iv|url1|url2" -> chọn phần http đầu tiên.
      var parts = play.split("|").map(function (x) { return x.trim(); }).filter(Boolean);
      var httpPart = "";
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].indexOf("http://") === 0 || parts[i].indexOf("https://") === 0) { httpPart = parts[i]; break; }
      }
      if (httpPart) { play = httpPart; }
      else {
        var m = play.match(/https?:\/\/[^\s"'|<>]+/);
        if (m) { play = m[0]; }
      }
    }
    logIt("play token=" + token + " => " + play);

    var mime = /\.m3u8/i.test(play) ? "application/x-mpegURL" : "video/mp4";
    return JSON.stringify({
      url: play,
      mimeType: mime,
      isEmbed: false,
      headers: {
        "User-Agent": UA,
        "Referer": WATCH_REF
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
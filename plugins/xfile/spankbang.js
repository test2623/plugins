
var SITE = "https://spankbang.com";
var UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/604.1.14 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/604.1.14";
var DEBUG_ON = true;

// thứ tự chất lượng (cao -> thấp)
var QUALITY_ORDER = ["4k", "2160p", "1440p", "1080p", "720p", "480p", "320p", "240p"];

var TABS = [{
    "slug": "/s/exclusive/",
    "title": "Exclusive"
}, {
    "slug": "/s/verified+creators/?o=trending&p=m",
    "title": "Creators"
}, {
    "slug": "/s/japanese/",
    "title": "japanese"
}, {
    "slug": "/s/sex/",
    "title": "sex"
}, {
    "slug": "/s/blowjob/",
    "title": "blowjob"
}, {
    "slug": "/s/japanese+beautiful/",
    "title": "japanese beautiful"
}, {
    "slug": "/s/japanese+girl/",
    "title": "japanese girl"
}, {
    "slug": "/s/missonary/",
    "title": "missonary"
}, {
    "slug": "/s/amateur/",
    "title": "amateur"
}, {
    "slug": "/s/doggy/",
    "title": "doggy"
}, {
    "slug": "/s/asian/",
    "title": "asian"
}, {
    "slug": "/s/sdsdsdsd/",
    "title": "sdsdsdsd"
}, {
    "slug": "/s/julia+boin/",
    "title": "julia boin"
}, {
    "slug": "/s/cowgirl/",
    "title": "cowgirl"
}, {
    "slug": "/s/jav/",
    "title": "jav"
}, {
    "slug": "/s/%e6%97%a5%e6%9c%ac%e4%ba%ba/",
    "title": "日本人"
}, {
    "slug": "/s/babe/",
    "title": "babe"
}, {
    "slug": "/s/big+tits/",
    "title": "big tits"
}, {
    "slug": "/s/hardcore/",
    "title": "hardcore"
}, {
    "slug": "/s/teen/",
    "title": "teen (18+)"
}, {
    "slug": "/s/cumshot/",
    "title": "cumshot"
}, {
    "slug": "/s/creampie/",
    "title": "creampie"
}];

function logIt(m) { if (DEBUG_ON) { try { log("[spankbang] " + m); } catch (e) {} } }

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
  var m = String(apiUrl || "").match(/\/(\d+)\/?(?:\?|$)/);
  return m ? (parseInt(m[1], 10) || 1) : 1;
}

function isChallenge(html) {
  var h = String(html || "");
  return h.indexOf("Just a moment") > -1 ||
         h.indexOf("cf-browser-verification") > -1 ||
         (h.indexOf("challenges.cloudflare.com") > -1 && h.length < 40000);
}

// =============================================================================
// MANIFEST
// =============================================================================
function getManifest() {
  try {
    return JSON.stringify({
      "id": "spankbang",
      "name": "SpankBang [XXX]",
      "version": "1.1",
      "author": "alokillgtv",
      "info": "SpankBang - free adult videos",
      "baseUrl": SITE,
      "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/spankbang.png",
      "isEnabled": true,
      "isAdult": true,
      "adblock": false,
      "type": "VIDEO",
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
  var out = [
    { slug: "/trending_videos/", title: "Xu Hướng",type: "Horizontal" },
    { slug: "new_videos", title: "Mới Nhất",type: "Grid" }
   ];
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
  var s = String(slug || "new_videos");
  if (s.indexOf("http") === 0) {
    return s + (s.indexOf("?") > -1 ? "&" : "?") + "page=" + page;
  }
  return SITE + "/" + s.replace(/^\//, "").replace(/\/$/, "") + "/" + page;
}

function getUrlSearch(keyword, filtersJson) {
  var page = 1;
  try { page = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1; } catch (e) {}
  return SITE + "/s/" + encodeURIComponent(keyword || "") + "/" + page + "/";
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

// bóc 1 nhóm thẻ theo selector, dùng chung cho list & search
function collect($doc, sel, items) {
  $doc.find(sel).each(function () {
    var a = this.find("a.thumb");
    if (!a.length) { a = this.find("a[href*='/video/']"); }
    if (!a.length) { a = this.find("a").first(); }
    var href = a.attr("href");
    if (!href || href.indexOf("/video/") === -1) { return; }

    var img = this.find("img.cover");
    if (!img.length) { img = this.find("img").first(); }
    var title = (img.attr("alt") || img.attr("title") || "").trim();
    var cover = img.attr("data-src") || img.attr("data-original") || img.attr("src") || "";
    if (String(cover).indexOf("data:image") === 0) { cover = ""; }

    var meta = "";
    try {
      var dur = (this.find(".video-time").text() || this.find(".duration").text() || "").trim();
      var views = (this.find(".views").text() || "").trim();
      meta = views + (dur ? (views ? " • " : "") + dur : "");
    } catch (e) {}

    pushCard(items, href, title, cover, meta);
  });
}

function parseCards(html, apiUrl) {
  var items = [];
  try {
    if (isChallenge(html)) {
      logIt("Cloudflare challenge - thử mở WebView 1 lần để lấy cookie");
      return JSON.stringify({ items: [], pagination: { currentPage: pageOf(apiUrl), totalPages: pageOf(apiUrl), totalItems: 0, itemsPerPage: 24 } });
    }
    var $doc = _$(html);
    collect($doc, ".video-item", items);
    if (items.length === 0) { collect($doc, ".js-video-item", items); }   // search dùng class khác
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
// BÓC stream_data
// =============================================================================
function extractStreamBlock(html) {
  var h = String(html || "");
  var idx = h.search(/stream_data\s*=\s*\{/);
  if (idx < 0) { return ""; }
  var start = h.indexOf("{", idx);
  if (start < 0) { return ""; }
  var depth = 0, q = "", esc = false;
  for (var j = start; j < h.length; j++) {
    var c = h.charAt(j);
    if (q) {
      if (esc) { esc = false; }
      else if (c === "\\") { esc = true; }
      else if (c === q) { q = ""; }
    } else {
      if (c === "'" || c === '"') { q = c; }
      else if (c === "{") { depth++; }
      else if (c === "}") { depth--; if (depth === 0) { return h.slice(start, j + 1); } }
    }
  }
  return "";
}

// trả về { key: url } cho main / 240p..4k / m3u8
function parseStreamData(html) {
  var out = {};
  var block = extractStreamBlock(html);
  if (!block) { return out; }

  // regex trực tiếp, không phụ thuộc JSON hợp lệ:
  //   '1080p': ['https://...']   |   "main":"https://..."   |   m3u8:[ "..." ]
  var re = /['"]?([a-z0-9]{3,6}p|m3u8|main)['"]?\s*:\s*(?:\[\s*)?['"](https?:[^'"]+)['"]/gi;
  var m;
  while ((m = re.exec(block))) {
    var k = String(m[1]).toLowerCase();
    if (k !== "main" && k !== "m3u8" && !/\d{3,4}p$/.test(k) && k !== "4k") { continue; }
    if (!out[k]) { out[k] = m[2]; }
  }

  // nếu regex không ra gì -> thử parse như object JS (single quote -> double quote)
  if (Object.keys(out).length === 0) {
    try {
      var obj = JSON.parse(block.replace(/'/g, '"'));
      for (var k2 in obj) {
        var v = obj[k2];
        if (!v) { continue; }
        if (typeof v === "string") { out[String(k2).toLowerCase()] = v; }
        else if (Object.prototype.toString.call(v) === "[object Array]" && v.length && v[0]) { out[String(k2).toLowerCase()] = String(v[0]); }
      }
    } catch (e) { logIt("stream_data parse fallback err " + e); }
  }
  return out;
}

function qualityRank(k) {
  var i = QUALITY_ORDER.indexOf(String(k).toLowerCase());
  return i > -1 ? i : QUALITY_ORDER.length;
}

// danh sách chất lượng theo thứ tự cao -> thấp
function qualityList(stream) {
  var list = [];
  for (var i = 0; i < QUALITY_ORDER.length; i++) {
    var k = QUALITY_ORDER[i];
    if (stream[k]) { list.push({ key: k, url: stream[k] }); }
  }
  if (stream.m3u8) { list.push({ key: "m3u8", url: stream.m3u8 }); }
  return list;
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
  var pageUrl = clean(url);

  try {
    var $doc = _$(html);
    var ogt = $doc.find("meta[property='og:title']").attr("content");
    var ogi = $doc.find("meta[property='og:image']").attr("content");
    var ogd = $doc.find("meta[property='og:description']").attr("content");
    if (ogt) { title = ogt; }
    if (ogi) { poster = ogi; }
    if (ogd) { description = ogd; }
    if (!title) { title = ($doc.find("h1").first().text() || "").trim(); }
    if (!title) { title = ($doc.find("title").text() || "").replace(/\s*\|\s*SpankBang\s*$/i, "").trim(); }
    if (!description) { description = ($doc.find("meta[name='description']").attr("content") || "").trim(); }
  } catch (e) { logIt("parseMovieDetail err " + e); }

  if (!title) { title = "SpankBang"; }

  var stream = parseStreamData(html);
  var list = qualityList(stream);
  logIt("stream_data keys: " + Object.keys(stream).join(","));

  var episodes = [];
  if (list.length) {
    // "Tự Động": ưu tiên stream.main, nếu không thì chất lượng cao nhất
    var autoUrl = stream.main || list[0].url;
    episodes.push({ id: pageUrl + "|data:q=main", name: "Tự Động", slug: "auto" });
    for (var i = 0; i < list.length; i++) {
      if (list[i].url === autoUrl) { continue; }              // tránh trùng với Auto
      var nm = list[i].key === "m3u8" ? "M3U8" : String(list[i].key).toUpperCase();
      episodes.push({ id: pageUrl + "|data:q=" + list[i].key, name: nm, slug: "q" + list[i].key });
    }
  }
  if (episodes.length === 0) {
    episodes.push({ id: pageUrl, name: "Xem Phim", slug: "full" });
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
    servers: [{ name: "SpankBang", episodes: (function (arr) {
      var ids = [];
      for (var i = 0; i < arr.length; i++) { ids.push({ name: arr[i].name, url: arr[i].id }); }
      return ids.length ? [{ id: ids[0].url, name: "Xem ngay", slug: "full", ids: ids }] : [];
    })(episodes) }]
  });
}

// =============================================================================
// PLAY
// =============================================================================
function parseDetailResponse(html, url, datasend) {
  try {
    var pageUrl = clean(url);
    var wm = String(url || "").match(/[|]data:q=([^&|]+)/);
    var want = wm ? String(wm[1]).toLowerCase() : "";

    var stream = parseStreamData(html);
    var play = "";
    if (want && stream[want]) {
      play = stream[want];
    } else if (stream.main) {
      play = stream.main;
    } else {
      var list = qualityList(stream);
      if (list.length) { play = list[0].url; }
    }
    play = String(play || "").replace(/&amp;/g, "&");
    logIt("play q=" + want + " => " + play);

    var mime = /\.m3u8/i.test(play) ? "application/x-mpegURL" : "video/mp4";
    return JSON.stringify({
      url: play,
      mimeType: mime,
      isEmbed: false,
      headers: {
        "User-Agent": UA,
        "Referer": pageUrl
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

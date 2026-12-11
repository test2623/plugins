// =============================================================================
// VAAPP Plugin - Perverzija Tube (converted from Rex module)
// Type: MOVIE / playerType: exoplayer
// 播放链路：detail 页 iframe -> xtremestream 播放器页取 vt -> proto_api castsign 取 ct
//          -> op=castmaster / castmedia 生成标准 HLS (AES-128 key + segment)
// =============================================================================

var SITE = "https://tube.perverzija.com";
var XS = "https://perv.xtremestream.xyz";
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

var CATEGORIES = [
  { name: "Mới Nhất", slug: "/?orderby=date" },
  { name: "Xem Nhiều Nhất", slug: "/?orderby=view" },
  { name: "Thích Nhiều Nhất", slug: "/?orderby=like" },
  { name: "Cảnh Chọn Lọc", slug: "/featured-scenes/" },
  { name: "Phim Đầy Đủ", slug: "/full-movie/" },
  { name: "Thực Tế Ảo (VR)", slug: "/vr/" },
  { name: "Brazzers", slug: "/studio/brazzers/" },
  { name: "RealityKings", slug: "/studio/realitykings/" },
  { name: "BangBros", slug: "/studio/bangbros/" },
  { name: "TeamSkeet", slug: "/studio/teamskeet/" },
  { name: "Naughty America", slug: "/studio/naughtyamerica/" },
  { name: "Anal", slug: "/tag/anal/" },
  { name: "MILF", slug: "/tag/milf/" },
  { name: "Teen", slug: "/tag/teen/" }
];

var NAMED = {
  rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', ndash: "–", mdash: "—",
  middot: "·", apos: "'", amp: "&", quot: '"', nbsp: " ", hellip: "…", lt: "<", gt: ">"
};

function log(msg) {
  try { console.log("[Perverzija] " + msg); } catch (e) {}
}

function makeHeaders(referer, extra) {
  var h = {
    "User-Agent": UA,
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9"
  };
  if (referer) h["Referer"] = referer;
  if (extra) {
    for (var k in extra) {
      if (extra.hasOwnProperty(k)) h[k] = extra[k];
    }
  }
  return h;
}

function httpGet(url, headers) {
  try {
    var h = headers || makeHeaders(SITE + "/");
    var res = httpRequest(url, { method: "GET", headers: h });
    return (res && res.body) || "";
  } catch (e) {
    log("httpGet err: " + (e && e.message ? e.message : e));
    return "";
  }
}

/* Xtremestream castsign/castmedia có thể trả rỗng khi request trực tiếp.
   Native WebView đã có vax.local nên dùng cùng đường proxy và forward đủ
   Referer/Origin/UA cho player API. */
function httpGetVax(url, headers) {
  try {
    var h = headers || {};
    var payload = {
      url: url,
      method: "GET",
      headers: h,
      body: null,
      sessionId: "vaxpl_perverzija",
      via: "direct"
    };
    var json = JSON.stringify(payload);
    var b64 = "";
    if (typeof btoa === "function") {
      b64 = btoa(unescape(encodeURIComponent(json)))
        .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }
    if (!b64) {
      log("httpGetVax: không encode được payload");
      return "";
    }
    var proxy = "https://vax.local/p?d=" + b64;
    var res = httpRequest(proxy, { method: "GET" });
    var body = String((res && res.body) || "");
    try {
      var wrapped = JSON.parse(body);
      if (wrapped && typeof wrapped.data === "string") body = wrapped.data;
    } catch (ignore) {}
    log("httpGetVax status=" + (res && (res.status || res.statusCode) || "?") + " len=" + body.length);
    return body;
  } catch (e) {
    log("httpGetVax err: " + (e && e.message ? e.message : e));
    return "";
  }
}

function decodeEntities(s) {
  return String(s == null ? "" : s)
    .replace(/&([a-zA-Z]+);/g, function (m, name) {
      var v = NAMED[name.toLowerCase()];
      return v === undefined ? m : v;
    })
    .replace(/&#8211;/g, "–")
    .replace(/&#8212;/g, "—")
    .replace(/&#8216;|&#8217;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&hellip;/g, "…")
    .replace(/&#(\d+);/g, function (m, n) {
      return String.fromCharCode(parseInt(n, 10));
    });
}

function clean(s) {
  return decodeEntities(String(s || "").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

// =============================================================================
// MANIFEST
// =============================================================================
function getManifest() {
  try {
    return JSON.stringify({
      "id": "perverzija",
      "name": "Perverzija",
      "version": "1.2.5",
      "author": "alokillgtv",
      "info": "Perverzija Tube - Tuyển tập phim âu mỹ, studio lớn & VR chất lượng cao",
      "description": "Perverzija Tube - Tuyển tập phim âu mỹ, studio lớn & VR chất lượng cao",
      "baseUrl": SITE,
      "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/perverzija.png",
      "isEnabled": true,
      "isAdult": true,
      "adblock": true,
      "subtitleCat": true,
      "layoutType": "Horizontal",
      "type": "VIDEO",
      "playerType": "exoplayer",
      "debug": false
    });
  } catch (e) {
    return JSON.stringify({
      "id": "loiapp",
      "name": "notext",
      "version": "1.0.0",
      "info": "notext: " + e,
      "description": "notext",
      "baseUrl": SITE,
      "iconUrl": "",
      "isEnabled": true,
      "type": "VIDEO",
      "playerType": "exoplayer",
      "debug": false
    });
  }
}

// =============================================================================
// HOME / MENU / FILTER
// =============================================================================
function getHomeSections() {
  return JSON.stringify([
    { slug: "/?orderby=date", title: "Mới Nhất", type: "Grid" },
    { slug: "/?orderby=view", title: "Xem Nhiều", type: "Grid" },
    { slug: "/featured-scenes/", title: "Cảnh Chọn Lọc", type: "Grid" },
    { slug: "/studio/brazzers/", title: "Brazzers", type: "Grid" }
  ]);
}

function getPrimaryCategories() {
  return JSON.stringify(CATEGORIES.map(function (c) {
    return { name: c.name, slug: c.slug };
  }));
}

function getFilterConfig() {
  try {
    return JSON.stringify({
      category: CATEGORIES.map(function (c) {
        return { name: c.name, value: c.slug };
      })
    });
  } catch (e) {
    return JSON.stringify({ category: [] });
  }
}

// =============================================================================
// URL BUILDERS
// =============================================================================
function pageUrl(path, page) {
  var p = parseInt(page || 1, 10);
  if (isNaN(p) || p < 1) p = 1;
  var base = String(path || "/");
  if (base.charAt(0) !== "/") base = "/" + base;
  var query = "";
  var qi = base.indexOf("?");
  if (qi >= 0) {
    query = base.slice(qi);
    base = base.slice(0, qi);
  }
  if (!/\/$/.test(base)) base += "/";
  if (p <= 1) return SITE + base + query;
  return SITE + base + "page/" + p + "/" + query;
}

function getUrlList(slug, filtersJson) {
  try {
    var page = 1;
    var path = slug || "/?orderby=date";

    if (filtersJson) {
      var fixed = filtersJson.replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":').replace(/:,/g, ':');
      try {
        var filters = JSON.parse(fixed);
        page = parseInt(filters.page) || 1;
        if (filters.category) {
          if (Array.isArray(filters.category) && filters.category.length > 0) {
            path = filters.category[0].slug || filters.category[0].value || path;
          } else if (typeof filters.category === "string") {
            path = filters.category;
          }
        }
      } catch (e) {}
    }

    if (path && path.indexOf("http") === 0) {
      if (page > 1 && path.indexOf("/page/") < 0) {
        var uParts = path.split("?");
        var uBase = uParts[0];
        if (!/\/$/.test(uBase)) uBase += "/";
        var uQuery = uParts[1] ? "?" + uParts[1] : "";
        return uBase + "page/" + page + "/" + uQuery;
      }
      return path;
    }
    return pageUrl(path, page);
  } catch (e) {
    return SITE + "/?orderby=date";
  }
}

function getUrlSearch(keyword, page) {
  try {
    var p = parseInt(page || 1, 10);
    if (isNaN(p) || p < 1) p = 1;
    var kw = encodeURIComponent((keyword || "").trim());
    return SITE + "/?s=" + kw + (p > 1 ? "&paged=" + p : "");
  } catch (e) {
    return SITE + "/";
  }
}

function getUrlDetail(movieId) {
  try {
    var id = String(movieId || "").trim();
    if (id.indexOf("http") === 0) return id;
    if (id.charAt(0) !== "/") id = "/" + id;
    if (!/\/$/.test(id)) id += "/";
    return SITE + id;
  } catch (e) {
    return SITE + "/";
  }
}

// =============================================================================
// LIST & SEARCH PARSER
// =============================================================================
function listingHtml(html) {
  var h = String(html || "");
  var start = h.search(/class="(?:video|search)-listing-content/);
  if (start < 0) start = 0;
  var end = h.length;
  var marks = [
    "wp-pagenavi",
    'class="pagination',
    "<nav class=\"navigation",
    'id="footer',
    'class="tm_related',
    'related-section'
  ];
  for (var i = 0; i < marks.length; i++) {
    var j = h.indexOf(marks[i], start);
    if (j > 0 && j < end) end = j;
  }
  return h.slice(start, end);
}

function parseCards(html) {
  var h = listingHtml(html);
  var out = [];
  var seen = {};
  var re = /<div[^>]+class="[^"]*\bvideo-item\b[^"]*"[^>]*>/g;
  var starts = [];
  var m;
  while ((m = re.exec(h))) starts.push(m.index);
  for (var i = 0; i < starts.length; i++) {
    var seg = h.slice(starts[i], i + 1 < starts.length ? starts[i + 1] : Math.min(starts[i] + 6000, h.length));
    var a = seg.match(/<a\s+href="(https:\/\/tube\.perverzija\.com\/[^"\/]+\/)"(?:\s+title="([^"]*)")?/);
    if (!a) continue;
    var url = a[1];
    if (seen[url]) continue;
    var img = seg.match(/<img[^>]+src="([^"]+)"/);
    var h3 = seg.match(/<h3[^>]*>[\s\S]{0,200}?<a[^>]*>([\s\S]{1,300}?)<\/a>/);
    var alt = seg.match(/<img[^>]+alt="([^"]*)"/);
    var title = clean(a[2] || (h3 && h3[1]) || (alt && alt[1]) || "");
    if (!title) {
      title = url.replace(/\/$/, "").split("/").pop().replace(/-/g, " ");
    }
    var p = seg.match(/<p[^>]*>([\s\S]{20,600}?)<\/p>/);
    var meta = seg.match(/class="item-head"[\s\S]{0,600}?<span>([\s\S]{0,400}?)<\/span>/);
    var desc = clean(p ? p[1] : meta ? meta[1] : "");
    if (!desc || desc.length < 20 || /^[\d\s]+$/.test(desc)) {
      desc = clean(meta ? meta[1] : "");
    }
    if (/^[\d\s]+$/.test(desc)) desc = "";

    var durationMatch = seg.match(/class="duration"[^>]*>([\s\S]*?)<\/span>/i);
    var durationText = clean(durationMatch ? durationMatch[1] : "");

    seen[url] = 1;
    out.push({
      id: url,
      title: title,
      posterUrl: img ? img[1] : "",
      backdropUrl: img ? img[1] : "",
      description: desc.slice(0, 240),
      quality: "Full HD",
      episode_current: durationText || "HD",
      release_date: "",
      vote_average: 10
    });
  }
  return out;
}

function parsePagination(html, currentUrl) {
  var p = 1;
  var total = 1;
  try {
    var pm = (currentUrl || "").match(/\/page\/(\d+)\//) || (currentUrl || "").match(/[?&]paged=(\d+)/);
    if (pm) p = parseInt(pm[1], 10);
    var pageLinks = (html || "").match(/class=["']page-numbers["'][^>]*>(\d+)<\/a>/g) || [];
    for (var i = 0; i < pageLinks.length; i++) {
      var numM = pageLinks[i].match(/>(\d+)</);
      if (numM) {
        var num = parseInt(numM[1], 10);
        if (num > total) total = num;
      }
    }
    if (total < p) total = p + 1;
  } catch (e) {}
  return {
    currentPage: p,
    totalPages: total || 1,
    itemsPerPage: 20
  };
}

function parseListResponse(html, currentUrl) {
  try {
    var items = parseCards(html);
    var pagination = parsePagination(html, currentUrl);
    return JSON.stringify({
      items: items,
      pagination: pagination
    });
  } catch (e) {
    log("parseListResponse err: " + e);
    return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1, itemsPerPage: 20 } });
  }
}

function parseSearchResponse(html, currentUrl) {
  return parseListResponse(html, currentUrl);
}

// =============================================================================
// DETAIL & STREAM RESOLVER
// =============================================================================
var STREAM_CACHE = {};
var STREAM_TTL = 10 * 60 * 1000;

/* Gọi HTTP: ưu tiên trực tiếp (native OkHttp, có headers) — nếu rỗng (webview bị CORS)
   thì fallback vax.local proxy. Trước đây chỉ dùng vax.local nên native luôn len=0. */
function httpGetAny(url, headers) {
  try {
    var r = httpRequest(url, { method: "GET", headers: headers || {} });
    var body = r && r.body ? String(r.body) : "";
    if (body) return body;
  } catch (e) {}
  return httpGetVax(url, headers || {});
}

function resolveStream(videoId, embedHost, referer) {
  if (!videoId) return [];
  var cached = STREAM_CACHE[videoId];
  if (cached && Date.now() - cached.t < STREAM_TTL) {
    return cached.lines;
  }

  var bases = [];
  function pushBase(b) {
    if (b && bases.indexOf(b) < 0) bases.push(b);
  }
  pushBase(embedHost);
  pushBase(XS);
  pushBase("https://pervl10.xtremestream.xyz");
  pushBase("https://pervm1.xtremestream.xyz");
  pushBase("https://pervl5.xtremestream.xyz");
  pushBase("https://pervm2.xtremestream.xyz");

  // Xtremestream đổi player: KHÔNG còn boot(vt)/castsign/castmaster.
  // Giờ master HLS nằm ngay ở /player/xs1.php?data=<id>; variant = ...&q=480/720/1080.
  var lines = [];
  var goodBase = "";
  for (var bi = 0; bi < bases.length; bi++) {
    var base = bases[bi];
    var playerUrl = base + "/player/index.php?data=" + videoId;
    var apiHeaders = {
      "User-Agent": UA,
      "X-XS-P": "1",
      "Referer": playerUrl,
      "Origin": base,
      "Accept": "*/*"
    };
    var masterUrl = base + "/player/xs1.php?data=" + videoId;
    var master = httpGetAny(masterUrl, apiHeaders);
    if (!master || master.indexOf("#EXTM3U") < 0) continue;
    goodBase = base;
    var baseLines = [];
    var re = /#EXT-X-STREAM-INF:[^\n]*RESOLUTION=(\d+)x(\d+)[^\n]*\n(\S+)/g;
    var mm;
    while ((mm = re.exec(master)) !== null) {
      var u = String(mm[3]).trim();
      if (u.charAt(0) === "/") u = base + u;
      var qm = u.match(/[?&]q=(\d+)/);
      var q = qm ? qm[1] : String(mm[2]);
      baseLines.push({ name: q + "P", url: u, playerUrl: playerUrl });
    }
    // xs1 trả thẳng media playlist (không có STREAM-INF).
    if (!baseLines.length && master.indexOf("#EXTINF") >= 0) {
      baseLines.push({ name: "Auto", url: masterUrl, playerUrl: playerUrl });
    }
    if (baseLines.length) { lines = baseLines; break; }
  }

  if (!lines.length) {
    var b0 = goodBase || embedHost || XS;
    var pUrl = b0 + "/player/index.php?data=" + videoId;
    var qs = ["1080", "720", "480"];
    for (var qi = 0; qi < qs.length; qi++) {
      lines.push({ name: qs[qi] + "P", url: b0 + "/player/xs1.php?data=" + videoId + "&q=" + qs[qi], playerUrl: pUrl });
    }
  }

  lines.sort(function (a, b) { return parseInt(b.name, 10) - parseInt(a.name, 10); });
  STREAM_CACHE[videoId] = { t: Date.now(), lines: lines };
  return lines;
}

function parseMovieDetail(html, url) {
  log("parseMovieDetail url=" + url);
  if (url && (url.indexOf("getav=stream") >= 0 || url.indexOf("proto_api.php") >= 0 || url.indexOf("castmedia") >= 0 || url.indexOf("castmaster") >= 0)) {
    return parseEpisodeResponse(html, url);
  }

  try {
    var titleM =
      html.match(/<h1[^>]*class="[^"]*entry-title[^"]*"[^>]*>([\s\S]{1,400}?)<\/h1>/) ||
      html.match(/<title>([\s\S]{1,300}?)<\/title>/);
    var title = clean(titleM ? titleM[1] : "").replace(/\s*\|\s*Perverzija\.com\s*$/i, "");
    var coverM =
      html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/) ||
      html.match(/<meta[^>]+content="([^"]+)"[^>]+property="og:image"/);
    var descM =
      html.match(/<meta[^>]+property="og:description"[^>]+content="([^"]*)"/) ||
      html.match(/<meta[^>]+name="description"[^>]+content="([^"]*)"/);

    var iframeM =
      html.match(/<iframe[^>]+src="([^"]*xtremestream[^"]*)"/) ||
      html.match(/<iframe[^>]+src="([^"]*\/player\/index\.php\?data=([0-9a-f]{32}))[^"]*"/);
    var videoId = "";
    var embed = "";
    if (iframeM) {
      var src = String(iframeM[1]);
      var idM = src.match(/[?&]data=([0-9a-fA-F]{32})/);
      if (idM) videoId = idM[1].toLowerCase();
      var hostM = src.match(/^(https?:\/\/[^\/]+)/);
      if (hostM) embed = hostM[1];
    }
    if (!videoId) {
      var anyId = html.match(/(?:embedUrl|iframe)[^\n]{0,200}?[?&]data=([0-9a-fA-F]{32})/);
      if (anyId) videoId = anyId[1].toLowerCase();
    }

    var studioM = html.match(/<strong>\s*(?:Studio|Site)s?\s*:?\s*<\/strong>([\s\S]{1,600}?)<\/div>/i);
    var starsM = html.match(/<strong>\s*Stars?\s*:?\s*<\/strong>([\s\S]{1,1200}?)<\/div>/i);
    var tagsM = html.match(/<strong>\s*Tags?\s*:?\s*<\/strong>([\s\S]{1,8000}?)<\/div>/i);

    var extraInfo = [clean(studioM ? studioM[1] : ""), clean(starsM ? starsM[1] : ""), clean(tagsM ? tagsM[1] : "")].filter(Boolean).join(" · ");
    var description = extraInfo ? extraInfo + "\n\n" + clean(descM ? descM[1] : "") : clean(descM ? descM[1] : "");

    var defaultPlayerUrl = "";
    if (iframeM) {
      defaultPlayerUrl = String(iframeM[1]);
    } else if (embed && videoId) {
      defaultPlayerUrl = embed + "/player/index.php?data=" + videoId;
    } else if (videoId) {
      defaultPlayerUrl = XS + "/player/index.php?data=" + videoId;
    } else {
      defaultPlayerUrl = XS + "/";
    }

    var episodes = [{
      id: defaultPlayerUrl,
      name: "Phát Video",
      title: "Phát Video",
      episode_number: 1,
      slug: "ep-1"
    }];

    var servers = [{
      name: "Perverzija Server",
      episodes: episodes
    }];

    var result = {
      id: url,
      title: title || "Perverzija Video",
      name: title || "Perverzija Video",
      posterUrl: coverM ? coverM[1] : "",
      backdropUrl: coverM ? coverM[1] : "",
      description: description,
      quality: "Full HD",
      genres: [],
      release_date: "",
      vote_average: 10,
      total_episodes: episodes.length,
      servers: servers,
      episodes: episodes
    };

    return JSON.stringify(result);
  } catch (e) {
    log("parseMovieDetail err: " + e);
    return JSON.stringify({
      id: url,
      title: "Perverzija Video",
      posterUrl: "",
      servers: []
    });
  }
}

function parseDetailResponse(html, url, datasend) {
  log("parseDetailResponse url=" + url + " datasend=" + datasend);
  var target = (datasend && String(datasend).trim()) ? String(datasend).trim() : (url || "");
  if (!target || target === "null" || target === "undefined") {
    target = url || "";
  }
  return parseEpisodeResponse(html, target);
}

function parseEpisodeResponse(html, url) {
  log("parseEpisodeResponse url=" + url);
  try {
    var raw = String(url || "");
    var playerUrl = raw.split("#")[0].split("|")[0];

    if (!playerUrl || playerUrl.indexOf("http") !== 0) {
      playerUrl = XS + "/";
    }

    /* Ưu tiên resolver HLS có sẵn thay vì trả trang embed Xtremestream.
       URL player chứa data=<videoId>; resolveStream() sẽ lấy vt, ct và HLS. */
    var idMatch = playerUrl.match(/[?&]data=([0-9a-fA-F]{32})/i);
    var videoId = idMatch ? idMatch[1].toLowerCase() : "";
    /* Core có thể truyền URL bài viết thay vì episode.id. Khi đó lấy data
       từ HTML đã fetch, vì iframe Xtremestream chứa videoId ở đó. */
    if (!videoId && html) {
      var htmlId = String(html).match(/[?&]data=([0-9a-fA-F]{32})/i);
      if (htmlId) videoId = htmlId[1].toLowerCase();
    }
    var hostMatch = playerUrl.match(/^(https?:\/\/[^\/]+)/i);
    var embedHost = hostMatch ? hostMatch[1] : XS;
    if (videoId) {
      var htmlHost = String(html || "").match(/<iframe[^>]+src=["'](https?:\/\/[^\/]+)/i);
      if (htmlHost && htmlHost[1]) embedHost = htmlHost[1];
      var streams = resolveStream(videoId, embedHost, "https://tube.perverzija.com/");
      if (streams && streams.length && streams[0].url) {
        var pick = streams[0];
        log("HLS resolved: " + pick.url);
        var sHeaders = {
          "User-Agent": UA,
          "X-XS-P": "1",
          "Referer": pick.playerUrl || playerUrl,
          "Origin": embedHost,
          "Accept": "*/*"
        };
        // URL xs1.php không có đuôi .m3u8 nên native dễ coi là trang HTML. Tải sẵn
        // playlist (VOD, absolute segment .html=TS) và trả kèm m3u8Content để player dùng.
        var plText = "";
        try { plText = httpGetAny(pick.url, sHeaders); } catch (e2) { plText = ""; }
        var out = {
          url: pick.url,
          isEmbed: false,
          mimeType: "application/x-mpegURL",
          headers: sHeaders,
          subtitles: []
        };
        if (plText && plText.indexOf("#EXTM3U") >= 0) out.m3u8Content = plText;
        return JSON.stringify(out);
      }
      log("HLS resolver không trả stream, fallback embed");
    }

    return JSON.stringify({
      url: playerUrl,
      isEmbed: true,
      mimeType: "text/html",
      headers: {
        "User-Agent": UA,
        "Referer": "https://tube.perverzija.com/",
        "Origin": "https://tube.perverzija.com",
        "Block-Ads": true
      },
      subtitles: []
    });
  } catch (e) {
    log("parseEpisodeResponse ERROR: " + (e && e.message ? e.message : e));
    return JSON.stringify({
      url: "https://vaxplugin.alokillgtv.workers.dev/blankvd.mp4",
      mimeType: "video/mp4",
      isEmbed: false,
      headers: {},
      subtitles: []
    });
  }
}

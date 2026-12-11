// =============================================================================
// VAAPP Plugin - GetAV (converted from Rex module)
// Mirror domains: getav.co / getav.me (bypasses Cloudflare on getav.net)
// Image proxy: wsrv.nl (converts AVIF / webp covers to JPEG)
// Stream: HLS via static.worldstatic.com (.txt disguise)
// =============================================================================

var DOMAINS = ["https://getav.co", "https://getav.me", "https://getav.net"];
var PRIMARY_BASE = "https://getav.co";
var IMG_BASE = "https://static.worldstatic.com";
var PLACEHOLDER = "https://vaxplugin.alokillgtv.workers.dev/";

var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
var CODE_RE = /^[A-Z0-9]+(?:-[A-Z0-9]+)+$/;
var AVIF_RE = /\.avif(\?|#|$)/i;
var IMG_PROXY = "https://wsrv.nl/?url=";

function log(msg) {
  try {
    if (typeof console !== "undefined" && console.log) {
      console.log("[GetAV] " + msg);
    }
  } catch (e) {}
}

var CATEGORIES = [
  { name: "Mới nhất", slug: "latest?sort=uploadDate" },
  { name: "Phổ biến / Hot", slug: "hot" },
  { name: "Mới phát hành", slug: "new-releases" },
  { name: "Phụ đề", slug: "subtitle" },
  { name: "Không che (Uncensored)", slug: "uncensored" },
  { name: "4K Siêu nét", slug: "4k" }
];

var QUALITY_NAME = {
  uc_1080p: "Không che 1080P",
  uc_720p: "Không che 720P",
  uc_480p: "Không che 480P",
  raw_4k: "4K Gốc",
  raw_1080p: "1080P",
  raw_720p: "720P",
  raw_480p: "480P",
  raw_240p: "240P"
};

// =============================================================================
// METADATA & CONFIG
// =============================================================================

function getManifest() {
  return JSON.stringify({
    id: "getav",
    name: "GetAV",
    version: "1.0.4",
    baseUrl: PRIMARY_BASE,
    referrer: PRIMARY_BASE + "/zh",
    iconUrl: "https://vaxplugin.alokillgtv02.workers.dev/img/icon2/getav.png",
    isEnabled: true,
    isAdult: true,
    type: "MOVIE",
    layoutType: "HORIZONTAL",
    subtitleCat: true,
    playerType: "exoplayer"
  });
}

function getHomeSections() {
  return JSON.stringify([
    { slug: "latest?sort=uploadDate", title: "Mới Nhất", type: "Grid", path: "" }
  ]);
}

function getPrimaryCategories() {
  return JSON.stringify(CATEGORIES);
}

function getFilterConfig() {
  return JSON.stringify({
    sort: [
      { name: "Mặc định", value: "" },
      { name: "Ngày tải lên", value: "sort=uploadDate" }
    ],
    category: CATEGORIES.map(function (c) {
      return { name: c.name, value: c.slug };
    })
  });
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

// Tầng cache cục bộ cho danh sách (5 phút)
var LIST_CACHE = {};
var LIST_CACHE_TTL = 5 * 60 * 1000;

function makeHeaders(referer) {
  return {
    "User-Agent": UA,
    "Referer": referer || (PRIMARY_BASE + "/zh"),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
    "Sec-Ch-Ua": '"Chromium";v="130", "Google Chrome";v="130", "Not?A_Brand";v="99"',
    "Sec-Ch-Ua-Mobile": "?0",
    "Sec-Ch-Ua-Platform": '"Windows"',
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "same-origin",
    "Sec-Fetch-User": "?1",
    "Upgrade-Insecure-Requests": "1"
  };
}

function httpFetch(url, referer) {
  if (typeof httpRequest !== "function") return "";
  try {
    var res = httpRequest(url, {
      method: "GET",
      headers: makeHeaders(referer),
      timeout: 4000
    });
    return (res && res.body) || "";
  } catch (e) {
    log("httpFetch error: " + (e && e.message ? e.message : e));
    return "";
  }
}

function fetchWithFallback(path) {
  // Chỉ gọi thẳng getav.co dạng HTML thuần, nếu lỗi mới thử getav.me
  for (var i = 0; i < DOMAINS.length; i++) {
    var base = DOMAINS[i];
    var url = base + (path.charAt(0) === "/" ? "" : "/") + path;
    var body = httpFetch(url, base + "/zh");
    if (body && body.length > 1000 && body.indexOf("Just a moment...") < 0) {
      log("fetch success from " + base + " (" + body.length + " bytes)");
      return { body: body, base: base };
    }
  }
  log("fetchWithFallback ALL FAILED for path: " + path);
  return { body: "", base: PRIMARY_BASE };
}

function normalize(t) {
  return String(t || "")
    .replace(/\\"/g, '"')
    .replace(/\\\//g, "/")
    .replace(/\\u0026/g, "&");
}

function absUrl(u) {
  if (!u) return "";
  u = u.replace(/\\+$/, "").replace(/\\/g, "");
  if (/^https?:\/\//i.test(u)) return u;
  if (u.indexOf("//") === 0) return "https:" + u;
  return IMG_BASE + (u.charAt(0) === "/" ? "" : "/") + u;
}

function jpegCover(url) {
  if (!url) return "";
  if (!AVIF_RE.test(url)) return url;
  return IMG_PROXY + encodeURIComponent(url) + "&output=jpg&w=600";
}

function pick(chunk, re) {
  var m = chunk.match(re);
  return m ? m[1] : "";
}

function decodeStr(s) {
  try {
    return JSON.parse('"' + s + '"');
  } catch (e) {
    return s;
  }
}

// =============================================================================
// PARSING CARDS / SOURCES
// =============================================================================

function parseCards(text) {
  if (!text) return [];
  var seen = {};
  var items = [];

  // Thu thập tất cả link ảnh cover trong HTML
  var coversMap = {};
  var coverRe = /(?:https?:\/\/static\.worldstatic\.com)?(\/images\/cover\/[^"'\s<>]+)/gi;
  var cMatch;
  while ((cMatch = coverRe.exec(text))) {
    var rawCover = cMatch[1];
    var codeM = rawCover.match(/([a-zA-Z0-9]+-[a-zA-Z0-9]+)/);
    if (codeM) {
      coversMap[codeM[1].toUpperCase()] = rawCover;
    }
  }

  // 1. Phân tích trực tiếp từ HTML tags (Next.js SSR format mới)
  // Bóc danh sách thẻ tiêu đề <a href="/zh/videos/[id]"><div ...><h3 ... title="[title]">
  var cardRe = /<a[^>]+href=["'](?:\/zh)?\/videos\/([a-zA-Z0-9-]+)["'][^>]*>[\s\S]*?<h3[^>]+title=["']([^"']+)["']/gi;
  var cardM;
  while ((cardM = cardRe.exec(text))) {
    var rawId = cardM[1];
    var upperId = rawId.toUpperCase();
    if (seen[upperId]) continue;
    seen[upperId] = true;

    var fullTitle = cardM[2] || upperId;
    var coverPath = coversMap[upperId] || ("/images/cover/" + upperId + ".jpg");
    var poster = jpegCover(absUrl(coverPath));

    // Tìm thời lượng nếu có trong vùng xung quanh
    var durText = "";
    var idx = cardM.index;
    var surrounding = text.slice(Math.max(0, idx - 1200), idx + 1200);
    var durM = surrounding.match(/>(\d{1,2}:\d{2}(?::\d{2})?)</);
    if (durM) durText = durM[1];

    items.push({
      id: rawId.toLowerCase(),
      code: upperId,
      title: fullTitle,
      poster: poster,
      cover: poster,
      duration: durText,
      releaseDate: ""
    });
  }

  if (items.length > 0) {
    return items;
  }

  // 2. Fallback bóc tách từ JSON embedded (format cũ)
  var t = normalize(text);
  var re = /\{"id":"([A-Za-z0-9]+(?:-[A-Za-z0-9]+)+)","title":"((?:[^"\\]|\\.)*)"/g;
  var hits = [];
  var m;
  while ((m = re.exec(t))) {
    hits.push({ idx: m.index, id: m[1].toUpperCase(), title: decodeStr(m[2]) });
  }
  for (var i = 0; i < hits.length; i++) {
    var h = hits[i];
    if (!CODE_RE.test(h.id) || seen[h.id]) continue;
    var chunk = t.slice(h.idx, i + 1 < hits.length ? hits[i + 1].idx : h.idx + 4000);
    seen[h.id] = true;
    var cover =
      pick(chunk, /"localImg":"([^"]+)"/) ||
      pick(chunk, /"img":"((?:https?:)?\/\/[^"]+|\/images\/cover\/[^"]+)"/) ||
      pick(chunk, /"(https?:\/\/[^"]*\/images\/cover\/[^"]+)"/) ||
      pick(chunk, /"(\/images\/cover\/[^"]+)"/) ||
      pick(chunk, /"(?:cover|coverUrl|thumbnail|poster|image)":"([^"]+)"/);

    var durText = pick(chunk, /"durationFormatted":"([^".]+)/);
    var release = pick(chunk, /"releaseDate":"\$?D?(\d{4}-\d{2}-\d{2})/);
    var fullTitle = h.title.indexOf(h.id) === 0 ? h.title : h.id + " " + h.title;
    var poster = jpegCover(absUrl(cover));

    items.push({
      id: h.id.toLowerCase(),
      code: h.id,
      title: fullTitle,
      poster: poster,
      cover: poster,
      duration: durText,
      releaseDate: release
    });
  }
  return items;
}

function parseSources(t) {
  var m = t.match(/"videoSources":\[([\s\S]*?)\]/);
  if (!m) return [];
  var list = [];
  var re = /\{"id":"[^"]*","source":"[^"]*","type":"([^"]+)","url":"([^"]+)","priority":(\d+)/g;
  var s;
  while ((s = re.exec(m[1]))) {
    list.push({ type: s[1], url: absUrl(s[2]), priority: parseInt(s[3], 10) });
  }
  if (!list.length) {
    var re2 = /"url":"([^"]*deliveries[^"]+)"/g;
    while ((s = re2.exec(m[1]))) {
      list.push({ type: "raw_auto", url: absUrl(s[1]), priority: 0 });
    }
  }

  function resScore(type) {
    if (/4k/i.test(type)) return 4000;
    var mm = String(type).match(/(\d{3,4})p/i);
    return mm ? parseInt(mm[1], 10) : 0;
  }

  list.sort(function (a, b) {
    return (
      resScore(b.type) - resScore(a.type) ||
      (/^uc_/.test(b.type) ? 1 : 0) - (/^uc_/.test(a.type) ? 1 : 0) ||
      b.priority - a.priority
    );
  });
  return list;
}

// =============================================================================
// VAAPP URL & PARSER IMPLEMENTATION
// =============================================================================

function getUrlList(slug, filtersJson) {
  var filters = {};
  try { filters = JSON.parse(filtersJson || "{}"); } catch (e) {}
  var page = filters.page || 1;
  var cat = (slug || "latest?sort=uploadDate").trim();

  // Trả về URL thật của getav.co để WebView loader fetch trực tiếp hoặc qua vax.local/fetch
  return PRIMARY_BASE + "/zh/" + cat + (cat.indexOf("?") >= 0 ? "&" : "?") + "page=" + page;
}

function parseListResponse(html, url) {
  log("parseListResponse url=" + url);
  try {
    var cat = "latest?sort=uploadDate";
    var page = "1";
    var mCat = (url || "").match(/[?&]cat=([^&]+)/);
    if (mCat) cat = decodeURIComponent(mCat[1]);
    var mPage = (url || "").match(/[?&]page=([^&]+)/);
    if (mPage) page = mPage[1];

    var cacheKey = "list:" + cat + ":" + page;
    var cached = LIST_CACHE[cacheKey];
    if (cached && (Date.now() - cached.ts < LIST_CACHE_TTL)) {
      log("parseListResponse HIT CACHE (" + cached.items.length + " items)");
      return cached.data;
    }

    var items = [];
    // 1. Ưu tiên parse trực tiếp từ html đã được WebView loader fetch
    if (html && html.length > 500 && html.indexOf("Just a moment...") < 0) {
      items = parseCards(html);
      log("parseListResponse parsed from param html, items: " + items.length);
    }

    // 2. Nếu html rỗng hoặc không có item, thử fetch qua fetchWithFallback
    if (!items || items.length === 0) {
      var path = "zh/" + cat + (cat.indexOf("?") >= 0 ? "&" : "?") + "page=" + page;
      var res = fetchWithFallback(path);
      items = parseCards(res.body);
      log("parseListResponse fallback fetch, items: " + items.length);
    }

    var list = items.map(function (it) {
      return {
        id: it.id,
        title: it.title,
        posterUrl: it.poster,
        backdropUrl: it.poster,
        poster_path: it.poster,
        quality: "HD",
        year: 0,
        episode_current: it.duration || "",
        release_date: it.releaseDate || "",
        vote_average: 0,
        overview: it.duration ? ("Thời lượng: " + it.duration) : it.title
      };
    });

    var pNum = parseInt(page, 10) || 1;
    var resultStr = JSON.stringify({
      items: list,
      pagination: {
        currentPage: pNum,
        totalPages: 999,
        itemsPerPage: list.length,
        page: pNum,
        total: list.length * 100,
        limit: list.length
      },
      page: pNum,
      total_pages: 999,
      total_results: list.length * 100,
      results: list
    });

    if (list.length > 0) {
      LIST_CACHE[cacheKey] = { ts: Date.now(), items: list, data: resultStr };
    }

    return resultStr;
  } catch (e) {
    log("parseListResponse ERROR: " + (e && e.message ? e.message : e));
    return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 }, results: [] });
  }
}

function getUrlDetail(movieId) {
  var code = String(movieId || "").replace(/^(?:https?:\/\/[^\/]+\/)?(?:zh\/)?videos\//i, "").toLowerCase();
  return PRIMARY_BASE + "/zh/videos/" + encodeURIComponent(code);
}

function parseMovieDetail(html, url) {
  log("parseMovieDetail url=" + url);
  // Nếu vô tình gọi vào với URL stream thì trả thẳng kết quả stream
  if (url && (url.indexOf("getav=stream") >= 0 || url.indexOf(".txt") >= 0 || url.indexOf(".m3u8") >= 0 || url.indexOf("deliveries") >= 0)) {
    return parseEpisodeResponse(html, url);
  }
  try {
    var code = "";
    var m = (url || "").match(/(?:videos\/|code=)([^?&#/]+)/i);
    if (m) code = decodeURIComponent(m[1]);
    if (!code) code = "detail";

    // Đề phòng code bị decode nhầm thành cả URL stream
    if (code.indexOf("http") === 0 || code.indexOf(".txt") >= 0 || code.indexOf(".m3u8") >= 0) {
      return parseEpisodeResponse(html, code);
    }

    var body = "";
    var currentBase = PRIMARY_BASE;
    if (html && html.length > 500 && html.indexOf("Just a moment...") < 0) {
      body = html;
    } else {
      var path = "zh/videos/" + code;
      var res = fetchWithFallback(path);
      body = res.body;
      currentBase = res.base;
    }

    var t = normalize(body);
    var sources = parseSources(t);

    log("parseMovieDetail sources: " + sources.length);

    var upperCode = code.toUpperCase();
    var titleHit = pick(t, new RegExp('"id":"' + upperCode + '","title":"((?:[^"\\\\]|\\\\.)*)"', "i"));
    var title = (titleHit ? decodeStr(titleHit) : "") || pick(t, /<title[^>]*>([^<]*)<\/title>/i) || upperCode;
    title = title.replace(/\s*\|\s*GetAV\s*$/i, "");
    if (title.indexOf(upperCode) !== 0) title = upperCode + " " + title;

    var coverRe = new RegExp('"(https?://[^"]*/images/cover/' + upperCode + '[^"]*)"', "i");
    var cover =
      pick(t, coverRe) ||
      pick(t, /"localImg":"([^"]+)"/) ||
      pick(t, /"(https?:\/\/[^"]*\/images\/cover\/[^"]+)"/) ||
      pick(t, /"(\/images\/cover\/[^"]+)"/);
    var poster = jpegCover(absUrl(cover));

    var durText = pick(t, /"durationFormatted":"([^".]+)/);
    var release = pick(t, /"releaseDate":"\$?D?(\d{4}-\d{2}-\d{2})/);

    var episodes = [];
    var idsList = [];
    if (sources.length > 0) {
      for (var si = 0; si < sources.length; si++) {
        var s = sources[si];
        var qName = QUALITY_NAME[s.type] || s.type;
        // Đổi đuôi .txt sang .m3u8 để ExoPlayer nhận đúng định dạng HLS
        var realM3u8Url = s.url.replace(/\/index\.txt(\?|$)/i, "/index.m3u8$1");
        var epPlayUrl = realM3u8Url;
        var videoPageRef = currentBase + "/zh/videos/" + upperCode.toLowerCase();
        idsList.push({
          name: qName,
          url: epPlayUrl
        });
        episodes.push({
          id: epPlayUrl,
          name: qName,
          title: qName,
          episode_number: sources.length - si,
          slug: epPlayUrl,
          datasend: JSON.stringify({
            headers: {
              "User-Agent": UA,
              "Referer": videoPageRef,
              "Origin": currentBase
            }
          })
        });
      }
    } else {
      episodes.push({
        id: "none",
        name: "Full HD",
        title: "Full HD",
        episode_number: 1,
        slug: "none"
      });
    }

    var servers = [{
      name: "GetAV Server",
      episodes: [
        {
          id: episodes[0] ? episodes[0].id : "none",
          name: "Full",
          title: "Full",
          episode_number: 1,
          slug: episodes[0] ? episodes[0].slug : "none",
          datasend: episodes[0] ? episodes[0].datasend : "",
          ids: idsList
        }
      ]
    }];

    return JSON.stringify({
      id: code,
      title: title,
      name: title,
      original_name: upperCode,
      posterUrl: poster,
      backdropUrl: poster,
      poster_path: poster,
      backdrop_path: poster,
      overview: (durText ? ("Thời lượng: " + durText + "\n") : "") + title,
      description: (durText ? ("Thời lượng: " + durText + "\n") : "") + title,
      release_date: release || "",
      genres: [{ id: 1, name: "Phim người lớn" }],
      category: "Phim người lớn",
      quality: "HD",
      rating: 0,
      episode_current: durText || "",
      duration: durText || "",
      servers: servers,
      episodes: episodes,
      seasons: [{
        id: 1,
        name: "Bản Phim",
        season_number: 1,
        episode_count: episodes.length,
        episodes: episodes
      }]
    });
  } catch (e) {
    log("parseMovieDetail ERROR: " + (e && e.message ? e.message : e));
    return JSON.stringify({
      id: "error",
      title: "Lỗi tải phim",
      posterUrl: "",
      servers: [],
      episodes: []
    });
  }
}

function parseDetailResponse(html, url, datasend) {
  log("parseDetailResponse url=" + url);
  // Nếu url là link stream hoặc chứa tham số stream / getav=stream
  if (url && (url.indexOf("getav=stream") >= 0 || url.indexOf(".txt") >= 0 || url.indexOf("deliveries") >= 0)) {
    return parseEpisodeResponse(html, url);
  }
  return parseMovieDetail(html, url);
}

function getUrlSearch(keyword, page) {
  var kw = encodeURIComponent(String(keyword || "").trim());
  var p = parseInt(page || 1, 10) || 1;
  return PRIMARY_BASE + "/zh/search?q=" + kw + "&page=" + p;
}

function parseSearchResponse(html, url) {
  log("parseSearchResponse url=" + url);
  try {
    var kw = "";
    var page = "1";
    var mKw = (url || "").match(/[?&]kw=([^&]+)/);
    if (mKw) kw = decodeURIComponent(mKw[1]);
    var mPage = (url || "").match(/[?&]page=([^&]+)/);
    if (mPage) page = mPage[1];

    if (!kw) {
      return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 }, results: [] });
    }

    var path = "zh/search?q=" + encodeURIComponent(kw) + "&page=" + page;
    var res = fetchWithFallback(path);
    var items = parseCards(res.body);

    log("parseSearchResponse items found: " + items.length);

    var list = items.map(function (it) {
      return {
        id: it.id,
        title: it.title,
        posterUrl: it.poster,
        backdropUrl: it.poster,
        poster_path: it.poster,
        quality: "HD",
        year: 0,
        episode_current: it.duration || "",
        release_date: it.releaseDate || "",
        vote_average: 0,
        overview: it.duration ? ("Thời lượng: " + it.duration) : it.title
      };
    });

    var pNum = parseInt(page, 10) || 1;
    return JSON.stringify({
      items: list,
      pagination: {
        currentPage: pNum,
        totalPages: 999,
        itemsPerPage: list.length,
        page: pNum,
        total: list.length * 100,
        limit: list.length
      },
      page: pNum,
      total_pages: 999,
      total_results: list.length * 100,
      results: list
    });
  } catch (e) {
    log("parseSearchResponse ERROR: " + (e && e.message ? e.message : e));
    return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 }, results: [] });
  }
}

// =============================================================================
// STREAM / EMBED URL RESOLUTION
// =============================================================================

function getUrlEpisode(episodeId) {
  return PLACEHOLDER + "?getav=stream&id=" + encodeURIComponent(String(episodeId || ""));
}

function parseEpisodeResponse(html, url) {
  log("parseEpisodeResponse url=" + url);
  try {
    var rawId = "";
    var m = (url || "").match(/[?&]id=([^&]+)/);
    if (m) rawId = decodeURIComponent(m[1]);
    else {
      var mCode = (url || "").match(/[?&]code=([^&]+)/);
      if (mCode) rawId = decodeURIComponent(mCode[1]);
      else rawId = url || "";
    }

    var streamUrl = rawId;
    var referer = PRIMARY_BASE + "/zh";
    if (rawId.indexOf("|ref=") >= 0) {
      var parts = rawId.split("|ref=");
      streamUrl = parts[0];
      referer = decodeURIComponent(parts[1] || referer);
    }

    // Nếu streamUrl còn bọc query placeholder (?getav=stream&id=... hoặc &code=...)
    if (streamUrl.indexOf("id=") >= 0 || streamUrl.indexOf("code=") >= 0) {
      var m2 = streamUrl.match(/[?&](?:id|code)=([^&]+)/);
      if (m2) {
        streamUrl = decodeURIComponent(m2[1]);
        if (streamUrl.indexOf("|ref=") >= 0) {
          var p2 = streamUrl.split("|ref=");
          streamUrl = p2[0];
          referer = decodeURIComponent(p2[1] || referer);
        }
      }
    }

    if (!streamUrl || streamUrl === "none") {
      return JSON.stringify({
        url: "https://vaxplugin.alokillgtv.workers.dev/blankvd.mp4",
        mimeType: "video/mp4",
        isEmbed: false,
        headers: {},
        subtitles: []
      });
    }

    // Đổi index.txt thành index.m3u8 để ExoPlayer chọn HLS Parser thay vì Text/Subtitle Parser
    streamUrl = streamUrl.replace(/\/index\.txt(\?|$)/i, "/index.m3u8$1");

    log("Resolved streamUrl: " + streamUrl.slice(0, 100) + "... with referer: " + referer);

    var playHeaders = {
      "User-Agent": UA,
      "Referer": referer,
      "Accept": "*/*"
    };

    return JSON.stringify({
      url: streamUrl,
      mimeType: "application/vnd.apple.mpegurl",
      isEmbed: false,
      headers: playHeaders,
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

function parseEmbedResponse(html, url) {
  return parseEpisodeResponse(html, url);
}

function parseCategoriesResponse() {
  return JSON.stringify(CATEGORIES.map(function (c) {
    return { name: c.name, slug: c.slug };
  }));
}

function parseCountriesResponse() { return "[]"; }
function parseYearsResponse() { return "[]"; }


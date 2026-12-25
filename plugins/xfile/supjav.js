// =============================================================================
// VAAPP Plugin - SupJav (converted from Rex module)
// Type: MOVIE / playerType: exoplayer
// 播放链路：detail 页 iframe -> upload18.org 播放页 -> window.PLAYER_CONFIG.m3u8
// =============================================================================

var SITE = "https://supjav.blog";
var PLAY_HOST = "https://playrandom.click";
var UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var PLAY_HEADERS = { "User-Agent": UA, "Referer": PLAY_HOST + "/" };

var NAMED = {
  rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', ndash: "–", mdash: "—",
  middot: "·", apos: "'", amp: "&", quot: '"', nbsp: " ", hellip: "…", lt: "<", gt: ">"
};

var CATEGORIES = [
  { name: "Không Che", slug: "/uncensored" },
  { name: "Không Che Vip", slug: "/uncensored-leaked" },
  { name: "Có Che", slug: "/censored" },
  { name: "Trung Quốc", slug: "/chinese" },
  { name: "Nghiệp Dư", slug: "/amateur" }
];

function log(msg) {
  try { console.log("[SUPJAV] " + msg); } catch (e) {}
}

function makeHeaders(referer) {
  var h = {
    "User-Agent": UA,
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9"
  };
  if (referer) h["Referer"] = referer;
  return h;
}

var _streamHdrCache = {};

var SEC_HEADERS = {
  "Sec-Fetch-Site": "cross-site",
  "Sec-Fetch-Mode": "cors",
  "Sec-Fetch-Dest": "empty",
  "Accept-Language": "en-US,en;q=0.9"
};

function withSec(h) {
  var o = {};
  for (var k in h) { if (h[k]) o[k] = h[k]; }
  for (var s in SEC_HEADERS) { o[s] = SEC_HEADERS[s]; }
  return o;
}

function probeStreamHeaders(url, h) {
  if (typeof httpRequest !== "function") return false;
  try {
    var hh = {};
    for (var k in h) { if (h[k]) hh[k] = h[k]; }
    hh["Range"] = "bytes=0-2047";
    var r = httpRequest(url, { method: "GET", headers: hh });
    if (!r) { log("probe null | ref=" + (h.Referer || "-")); return false; }
    var st = Number(r.status || r.code || 0);
    var body = String(r.body || r.data || "");
    var ok = r.isSuccessful === true || (st >= 200 && st < 300);
    log("probe st=" + st + " ok=" + ok + " len=" + body.length + " ref=" + (h.Referer || "-") + " org=" + (h.Origin || "-") + " body=" + body.slice(0, 160).replace(/\s+/g, " "));
    return ok && body.indexOf("#EXT") !== -1;
  } catch (e) {
    log("probe err | " + (e && e.message ? e.message : e));
    return false;
  }
}

function streamHeaders(streamUrl) {
  var key = String(streamUrl || "");
  if (_streamHdrCache[key]) return _streamHdrCache[key];

  var host = "";
  var m = key.match(/^https?:\/\/([^\/?#]+)/i);
  if (m) host = m[1];

  var cands = [
    withSec({ "User-Agent": UA, "Accept": "*/*", "Referer": "https://upload18.org/", "Origin": "https://upload18.org" }),
    withSec({ "User-Agent": UA, "Accept": "*/*", "Referer": "https://" + host + "/", "Origin": "https://" + host }),
    withSec({ "User-Agent": UA, "Accept": "*/*", "Referer": "https://upload18.org/" }),
    withSec({ "User-Agent": UA, "Accept": "*/*" })
  ];

  var chosen = null;
  for (var i = 0; i < cands.length; i++) {
    if (probeStreamHeaders(key, cands[i])) { chosen = cands[i]; break; }
  }
  if (chosen) {
    log("stream headers OK | referer=" + (chosen.Referer || "(none)") + " origin=" + (chosen.Origin || "(none)"));
  } else {
    log("stream headers probe fail → default upload18");
    chosen = cands[0];
  }
  _streamHdrCache[key] = chosen;
  return chosen;
}

function httpGet(url, headers) {
  try {
    var res = httpRequest(url, { method: "GET", headers: headers || makeHeaders(SITE + "/") });
    return (res && res.body) || "";
  } catch (e) {
    log("httpGet err: " + (e && e.message ? e.message : e));
    return "";
  }
}

function decodeEntities(s) {
  return String(s == null ? "" : s)
    .replace(/&([a-zA-Z]+);/g, function (m, name) {
      var v = NAMED[name.toLowerCase()];
      return v === undefined ? m : v;
    })
    .replace(/&#(\d+);/g, function (m, n) {
      return String.fromCharCode(parseInt(n, 10));
    });
}

function clean(s) {
  return decodeEntities(String(s || "").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ").trim();
}

// =============================================================================
// MANIFEST
// =============================================================================
function getManifest() {
  try {
    return JSON.stringify({
      "id": "supjav",
      "name": "supjav",
      "version": "1.1.6",
      "author": "alokillgtv",
      "info": "Nguồn XXX JAV siêu chất lượng",
      "description": "Nguồn XXX JAV siêu chất lượng",
      "baseUrl": SITE,
      "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/supjav.png",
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
      "baseUrl": SITE,
      "isEnabled": true,
      "type": "MOVIE",
      "playerType": "exoplayer"
    });
  }
}

// =============================================================================
// HOME / MENU / FILTER
// =============================================================================
function getHomeSections() {
  return JSON.stringify([
    { slug: "/", title: "Hàng Mới", type: "Grid" }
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
  return SITE + base + (p > 1 ? (base.indexOf("?") >= 0 ? "&" : "?") + "page=" + p : "");
}

function getUrlList(slug, filtersJson) {
  try {
    var page = 1;
    var path = slug || "/";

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

    if (path && path.indexOf("http") === 0) return path;
    if (path && path.indexOf("?") === 0) path = "/" + path;
    if (path && path.charAt(0) !== "/") path = "/" + path;

    return pageUrl(path, page);
  } catch (e) {
    log("getUrlList[err]: " + e);
    return SITE + "/";
  }
}

function getUrlSearch(keyword, filtersJson) {
  try {
    var p = 1;
    if (filtersJson) {
      try {
        var filters = JSON.parse(filtersJson);
        p = parseInt(filters.page) || 1;
      } catch (e) {}
    }
    var kw = String(keyword || "").trim();
    return SITE + "/search?keyword=" + encodeURIComponent(kw) + (p > 1 ? "&page=" + p : "");
  } catch (e) {
    return SITE + "/search?keyword=" + encodeURIComponent(String(keyword || ""));
  }
}

function getUrlDetail(slug) {
  try {
    if (!slug) return "";
    if (slug.indexOf("http") === 0) return slug;
    if (/^[a-z0-9][a-z0-9-]*$/i.test(slug)) return SITE + "/video/" + slug;
    return SITE + (slug.charAt(0) === "/" ? "" : "/") + slug;
  } catch (e) {
    return "";
  }
}

function getUrlCategories() { return SITE; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// LIST PARSER
// =============================================================================
function listingHtml(html) {
  var h = String(html || "");
  var start = h.indexOf("box-item-list");
  if (start < 0) start = 0;
  var end = h.length;
  var marks = ['class="pagination', 'class="pagination ', "<!-- =====", 'id="footer'];
  for (var i = 0; i < marks.length; i++) {
    var j = h.indexOf(marks[i], start);
    if (j > 0 && j < end) end = j;
  }
  return h.slice(start, end);
}

function slugFromHref(href) {
  var v = String(href || "");
  var m = v.match(/[?&]slug=([a-z0-9-]+)/i)
       || v.match(/\/video\/([a-z0-9-]+)/i)
       || v.match(/^video\/([a-z0-9-]+)/i);
  return m ? m[1].toLowerCase() : "";
}

function parseCards(html) {
  var h = listingHtml(html);
  var out = [];
  var seen = {};
  var re = /<div class=['"]box-item['"]>/g;
  var starts = [];
  var m;
  while ((m = re.exec(h))) starts.push(m.index);
  for (var i = 0; i < starts.length; i++) {
    var seg = h.slice(starts[i], i + 1 < starts.length ? starts[i + 1] : Math.min(starts[i] + 4000, h.length));
    var a = seg.match(/<a\s+href=['"]([^'"]+)['"]/);
    if (!a) continue;
    var slug = slugFromHref(a[1]);
    if (!slug || seen[slug]) continue;
    var img = seg.match(/<img[^>]+src=['"]([^'"]+)['"]/);
    var alt = seg.match(/<img[^>]+alt=['"]([^'"]*)['"]/);
    var title = clean(alt ? alt[1] : "");
    if (!title) title = clean(seg.replace(/<img[^>]*>/g, "").replace(/<[^>]+>/g, " "));
    if (!title) title = slug.toUpperCase();
    seen[slug] = 1;
    out.push({
      slug: slug,
      url: SITE + "/video/" + slug,
      title: title.slice(0, 200),
      img: img ? img[1] : ""
    });
  }
  return out;
}

// =============================================================================
// TRANSLATION (sync, with localStorage cache)
// =============================================================================
var ZH_CACHE_KEY = "notext:zh:v1";
var zhCache = null;

function loadZhCache() {
  if (zhCache) return zhCache;
  zhCache = {};
  try {
    var raw = localStorage.getItem(ZH_CACHE_KEY);
    if (raw) {
      var obj = JSON.parse(raw);
      if (obj && typeof obj === "object") zhCache = obj;
    }
  } catch (e) {}
  return zhCache;
}

function saveZhCache() {
  try {
    var keys = Object.keys(zhCache);
    if (keys.length > 2000) {
      var trim = {};
      for (var i = keys.length - 2000; i < keys.length; i++) trim[keys[i]] = zhCache[keys[i]];
      zhCache = trim;
    }
    localStorage.setItem(ZH_CACHE_KEY, JSON.stringify(zhCache));
  } catch (e) {}
}

function hasCJK(s) {
  return /[\u3400-\u9FFF\uF900-\uFAFF]/.test(String(s || ""));
}

function translateChunk(lines) {
  var q = encodeURIComponent(lines.join("\n"));
  var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-CN&dt=t&q=" + q;
  var body = httpGet(url, { "User-Agent": UA, "Accept": "application/json,text/plain,*/*" });
  try {
    var data = JSON.parse(body);
    if (!data || !data[0]) return null;
    var text = "";
    for (var i = 0; i < data[0].length; i++) {
      if (data[0][i] && data[0][i][0]) text += data[0][i][0];
    }
    var out = text.split("\n");
    if (out.length < lines.length) return null;
    return out.slice(0, lines.length);
  } catch (e) {
    return null;
  }
}

function translateTexts(texts) {
  var cache = loadZhCache();
  var result = [];
  var missing = [];
  var missingIdx = [];

  for (var i = 0; i < texts.length; i++) {
    var src = String(texts[i] || "").trim();
    if (!src) { result[i] = ""; continue; }
    if (cache[src]) result[i] = cache[src];
    else { missing.push(src); missingIdx.push(i); }
  }
  if (!missing.length) return result;

  var chunks = [], cur = [], curLen = 0;
  for (var k = 0; k < missing.length; k++) {
    var len = encodeURIComponent(missing[k]).length + 4;
    if (cur.length && curLen + len > 1500) {
      chunks.push(cur); cur = []; curLen = 0;
    }
    cur.push(missing[k]);
    curLen += len;
  }
  if (cur.length) chunks.push(cur);

  for (var c = 0; c < chunks.length; c++) {
    var zhLines = translateChunk(chunks[c]);
    for (var j = 0; j < chunks[c].length; j++) {
      var srcText = chunks[c][j];
      var zh = zhLines && zhLines[j] ? String(zhLines[j]).trim() : "";
      if (zh && hasCJK(zh)) cache[srcText] = zh;
    }
  }

  for (var m = 0; m < missing.length; m++) {
    result[missingIdx[m]] = cache[missing[m]] || "";
  }
  saveZhCache();
  return result;
}

// =============================================================================
// ITEM BUILDER
// =============================================================================
function splitCode(title) {
  var text = clean(title);
  var tag = "";
  var lead = text.match(/^\[[^\]]{1,40}\]\s*/);
  if (lead) {
    tag = lead[0].replace(/[\[\]]/g, "").trim();
    text = text.slice(lead[0].length);
  }
  var m = text.match(/^((?:FC2[\s_-]?PPV[\s_-]?\d{4,})|[A-Za-z]{2,6}[\s_-]?\d{2,6}(?:[\s_-]\d{1,6})?)/);
  if (m) {
    return {
      code: m[1].toUpperCase().replace(/[\s_]+/g, "-"),
      rest: text.slice(m[1].length).replace(/^[\s\-–—:|、]+/, ""),
      tag: tag
    };
  }
  var inner = text.match(/(?:FC2[\s_-]?PPV[\s_-]?\d{4,})|[A-Z]{2,6}[-_]\d{2,6}/);
  if (inner) {
    return { code: inner[0].toUpperCase().replace(/[\s_]+/g, "-"), rest: text, tag: tag };
  }
  return { code: "", rest: text, tag: tag };
}

function toItems(cards) {
  var parsed = cards.map(function (c) { return splitCode(c.title); });
  var bodies = parsed.map(function (p) { return p.rest || p.code; });

  var zhList = [];
  try { zhList = translateTexts(bodies); } catch (e) { zhList = []; }

  return cards.map(function (c, idx) {
    var p = parsed[idx];
    var zh = zhList[idx] || "";
    var title = zh ? (p.code ? p.code + " " + zh : zh) : clean(c.title) || p.code;
    var desc = "";
    if (zh) desc = (p.tag ? "[" + p.tag + "] " : "") + (p.rest || "").slice(0, 200);

    return {
      id: c.url,
      title: title,
      posterUrl: c.img || "",
      backdropUrl: c.img || "",
      description: desc,
      quality: "HD",
      episode_current: "",
      lang: "",
      year: 0
    };
  });
}

function parseListResponse(html, apiUrl) {
  try {
    var cards = parseCards(html);
    var items = toItems(cards);
    return JSON.stringify({
      items: items,
      pagination: { currentPage: 1, totalPages: 999 }
    });
  } catch (e) {
    log("parseListResponse[err]: " + e);
    return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
  }
}

function parseSearchResponse(html, apiUrl) {
  return parseListResponse(html, apiUrl);
}

// =============================================================================
// DETAIL
// =============================================================================
function fieldValue(html, label) {
  var re = new RegExp("<span>" + label + ":</span>\\s*<span>([\\s\\S]{0,200}?)</span>");
  var m = String(html || "").match(re);
  return m ? clean(m[1]) : "";
}

function parseDetailHtml(html) {
  var t = html.match(/<h1>([\s\S]{0,400}?)<\/h1>/);
  var title = t ? clean(t[1]) : "";
  if (!title) {
    var og = html.match(/property=["']og:title["']\s+content=["']([^"']*)["']/);
    title = og ? clean(og[1]) : "";
  }
  var cover = (html.match(/property=["']og:image["']\s+content=["']([^"']+)["']/) || [])[1] || "";

  var genres = [];
  var genreLinks = [];
  var gre = /<a class="tag" href="([^"]*\/category\/([a-z0-9-]+))"[^>]*>([\s\S]{0,40}?)<\/a>/g;
  var gm;
  while ((gm = gre.exec(html))) {
    var name = clean(gm[3]);
    if (!name) continue;
    if (genres.indexOf(name) < 0) {
      genres.push(name);
      genreLinks.push({ name: name, url: SITE + "/category/" + gm[2], slug: gm[2] });
    }
  }

  var descHtml = (html.match(/<div class="description"[^>]*>([\s\S]{0,2000}?)<a href="javascript/) || [])[1] || "";
  var desc = clean(descHtml);

  var embed = (html.match(/<iframe[^>]*\ssrc=["']([^"']+)["']/i) || [])[1] || "";
  // Site mới dựng iframe bằng JS (không có thẻ "<iframe"): bóc URL play host trong HTML.
  if (!embed) {
    var em = html.match(/https?:\/\/(?:playrandom\.click|upload18\.(?:org|cc))\/play\/index\/[A-Za-z0-9_-]+/i);
    if (em) embed = em[0];
  }
  if (embed && !/^https?:\/\//.test(embed)) {
    embed = embed.charAt(0) === "/" ? PLAY_HOST + embed : PLAY_HOST + "/" + embed;
  }

  return {
    title: title,
    cover: cover,
    code: fieldValue(html, "Code"),
    runtime: fieldValue(html, "Runtime"),
    actresses: fieldValue(html, "Actresses"),
    genres: genres,
    genreLinks: genreLinks,
    desc: desc,
    embed: embed
  };
}

function parsePlayerConfig(html) {
  var h = String(html || "");
  var i = h.indexOf("window.PLAYER_CONFIG");
  if (i < 0) return null;
  var s = h.indexOf("{", i);
  if (s < 0) return null;
  var depth = 0, inStr = false, esc = false, end = -1;
  for (var k = s; k < h.length; k++) {
    var ch = h.charAt(k);
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) { end = k + 1; break; }
    }
  }
  if (end < 0) return null;
  var raw = h.slice(s, end).replace(/\\u0026/g, "&");
  try { return JSON.parse(raw); } catch (e) { return null; }
}

function parseMovieDetail(html, url, datasend) {
  try {
    var d = parseDetailHtml(html || "");

    var slug = String(url || "").replace(/\/+$/, "").split("/").pop() || "full";
    // Không prefetch qua OkHttp (Cloudflare hay chặn → chậm). Luôn dựng 1 tập;
    // play lúc nào sẽ lấy m3u8/720p (hoặc WebView sniffer nếu PLAYER_CONFIG bị ẩn).
    var embed = d.embed || (PLAY_HOST + "/play/index/" + slug);
    if (embed && !/^https?:\/\//i.test(embed)) {
      embed = PLAY_HOST + (embed.charAt(0) === "/" ? "" : "/") + embed;
    }
    var lineSep = embed.indexOf("?") >= 0 ? "&" : "?";
    var episodes = [{
      name: "notext",
      slug: "full",
      id: embed + lineSep + "line=m3u8",
      ids: [
        { name: "notextA", url: embed + lineSep + "line=m3u8" },
        { name: "notextB", url: embed + lineSep + "line=720p" }
      ]
    }];

    var servers = [{ name: "notext", episodes: episodes }];

    // 分类（markdown link）
    var genres = d.genres || [];
    var category = genres.map(function (name) {
      var slugG = String(name).toLowerCase().replace(/\s+/g, "-");
      return "[" + name + "](/" + encodeURIComponent(slugG) + ")";
    }).join(", ");

    // 尝试翻译标题（保留番号前缀）
    var title = d.title || slug.toUpperCase();
    try {
      var parts = splitCode(d.title || "");
      var raw = parts.rest || parts.code;
      if (raw) {
        var zhArr = translateTexts([raw]);
        if (zhArr && zhArr[0] && hasCJK(zhArr[0])) {
          title = parts.code ? parts.code + " " + zhArr[0] : zhArr[0];
        }
      }
    } catch (e) {}

    var desc = [d.code, d.actresses, genres.join(" / "), (d.desc || "").slice(0, 200)]
      .filter(Boolean).join(" · ").slice(0, 300);

    return JSON.stringify({
      id: url || embed,
      title: title,
      originName: d.title || "",
      posterUrl: d.cover || "",
      backdropUrl: d.cover || "",
      description: desc,
      year: 2026,
      quality: "HD",
      rating: 0,
      status: "",
      category: category,
      episode_current: d.runtime || "",
      servers: servers,
      duration: d.runtime || "",
      casts: d.actresses || "",
      director: "",
      country: "",
      lang: "",
      extra: ""
    });
  } catch (e) {
    log("parseMovieDetail[err]: " + e);
    return JSON.stringify({
      id: url || "error",
      title: "notext",
      servers: []
    });
  }
}

// =============================================================================
// STREAM
// =============================================================================
function extractPipeData(apiUrl, datasend) {
  if (datasend && String(datasend).trim()) return String(datasend).trim();
  var s = String(apiUrl || "");
  var i = s.indexOf("|");
  if (i < 0) return "";
  var d = s.substring(i + 1).replace(/^\s+/, "");
  if (d.toLowerCase().indexOf("data:") === 0) d = d.substring(5);
  return d;
}

function getRequestedLine(apiUrl, datasend) {
  var src = String(datasend && String(datasend).trim() ? datasend : (apiUrl || ""));
  var m = src.match(/[?&]line=(\w+)/) || src.match(/\bline=(\w+)/);
  return m ? m[1] : "m3u8";
}

function stripLineParam(u) {
  return String(u || "").replace(/[?&]line=\w+/, "").replace(/[?&]$/, "");
}

function fetchPlayConfig(playUrl, fallbackHtml) {
  var target = stripLineParam(playUrl);
  if (/^https?:\/\//i.test(target)) {
    var fetched = httpGet(target, PLAY_HEADERS);
    log("playpage len=" + String(fetched || "").length + " hasCfg=" + (String(fetched || "").indexOf("PLAYER_CONFIG") !== -1));
    var cfg = parsePlayerConfig(fetched);
    if (cfg) return cfg;
  }
  return parsePlayerConfig(fallbackHtml);
}

function parseDetailResponse(html, apiUrl, datasend) {
  try {
    var line = getRequestedLine(apiUrl, datasend);

    // VIDEO flow: apiUrl có thể là TRANG DETAIL (không phải play page). Bóc URL play page
    // (iframe "playrandom.click/play/index/<slug>" trong trang detail) để fetch/ sniff đúng.
    var playUrl = String(apiUrl || "");
    if (playUrl.indexOf("/play/index/") === -1) {
      try { var _de = parseDetailHtml(html || "").embed; if (_de) playUrl = _de; } catch (e0) {}
    }

    // 重新抓取播放页，保证 m3u8 签名与 UA 一致（helvid 边缘节点校验 UA）
    var cfg = fetchPlayConfig(playUrl, html);
    if (!cfg) throw new Error("No PLAYER_CONFIG");

    var streamUrl = "";
    if (line === "720p") streamUrl = cfg.alternate720 || cfg.m3u8;
    else streamUrl = cfg.m3u8;

    if (!streamUrl) throw new Error("No m3u8 URL");

    return JSON.stringify({
      url: String(streamUrl),
      mimeType: "application/x-mpegURL",
      isEmbed: false,
      headers: streamHeaders(streamUrl),
      subtitles: []
    });
  } catch (e) {
    log("parseDetailResponse[err]: " + e);
  }

  try {
    var c2 = parsePlayerConfig(html);
    if (c2 && c2.m3u8) {
      return JSON.stringify({
        url: String(c2.m3u8),
        mimeType: "application/x-mpegURL",
        isEmbed: false,
        headers: streamHeaders(c2.m3u8),
        subtitles: []
      });
    }
  } catch (e2) {}

  // Không có PLAYER_CONFIG (Cloudflare/JS) → trả TRANG PLAY PAGE (không phải trang detail)
  // để WebView sniffer qua CF rồi tới playfree.sbs và bắt m3u8.
  var embedUrl = stripLineParam(playUrl);
  if (!/^https?:\/\//i.test(embedUrl)) {
    try { embedUrl = parseDetailHtml(html || "").embed || ""; } catch (e3) { embedUrl = ""; }
  }
  if (/^https?:\/\//i.test(embedUrl)) {
    // Playrandom bị Cloudflare Turnstile → sniffer ẩn không qua được.
    // Mở thẳng WebView để trang tự giải challenge / dùng player của họ.
    return JSON.stringify({
      url: embedUrl,
      isEmbed: true,
      mimeType: "text/html",
      headers: {
        "Referer": SITE + "/",
        "Origin": SITE,
        "User-Agent": UA,
        "WebView": true
      },
      subtitles: []
    });
  }

  return JSON.stringify({
    url: "https://vaxplugin.alokillgtv.workers.dev/blankvd.mp4",
    mimeType: "video/mp4",
    isEmbed: false,
    headers: {},
    subtitles: []
  });
}

function parseEmbedResponse(html, url) {
  try {
    var cfg = parsePlayerConfig(html);
    if (cfg && cfg.m3u8) {
      return JSON.stringify({
        url: String(cfg.m3u8),
        mimeType: "application/x-mpegURL",
        isEmbed: false,
        headers: streamHeaders(cfg.m3u8),
        subtitles: []
      });
    }
    var m = html.match(/(https?:\/\/[^"'\\\s]+\.m3u8[^"'\\\s]*)/i);
    if (m && m[1]) {
      var mu = m[1].replace(/\\/g, "");
      return JSON.stringify({
        url: mu,
        mimeType: "application/x-mpegURL",
        isEmbed: false,
        headers: streamHeaders(mu),
        subtitles: []
      });
    }
  } catch (e) {}
  return JSON.stringify({
    url: "https://vaxplugin.alokillgtv.workers.dev/blankvd.mp4",
    mimeType: "video/mp4",
    isEmbed: false,
    headers: {},
    subtitles: []
  });
}

// =============================================================================
// CATEGORIES / COUNTRIES / YEARS
// =============================================================================
function parseCategoriesResponse(apiResponseJson) {
  return JSON.stringify(CATEGORIES.map(function (c) {
    return { name: c.name, slug: c.slug };
  }));
}

function parseCountriesResponse() { return "[]"; }
function parseYearsResponse() { return "[]"; }
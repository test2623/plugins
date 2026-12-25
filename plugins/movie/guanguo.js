var BASE = "https://api.drama.9ddm.com";
var PROXY = "https://guanguo-proxy.alokillgtv05.workers.dev";
var SOURCE = "guanguo";
var UA = "okhttp/5.1.0";
var PAGE_SIZE = 20;
var PUBLIC_QUERY = {
  version_code: "1600", version_name: "1.6.0", device_name: "Pixel 8 Pro", device_type: "phone",
  is_first_day: "true", is_first_24h: "true", app_launch_way: "icon",
  default_homepage: "homepage_interaction", device_owning_firm: "Google",
  font_scale: "default", os_type: "1", clientInfo: "00000000000000000000000000000000"
};
var CATEGORIES = [
  { id: "全部", label: "全部" },
  { id: "都市", label: "都市" },
  { id: "重生", label: "重生" },
  { id: "愛情", label: "愛情" }
];

function logIt(m) { try { console.log("[guanguo] " + m); } catch (e) {} }
function text(v) { return v == null ? "" : String(v).trim(); }
function object(v) { return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }
function list(v) { return Array.isArray(v) ? v : []; }
function firstText() {
  for (var i = 0; i < arguments.length; i++) {
    var out = text(arguments[i]);
    if (out) return out;
  }
  return "";
}
function integer(v) {
  var n = Number(v);
  return isFinite(n) && n > 0 ? Math.floor(n) : 0;
}
function validSeries(v) { return /^[0-9]{1,32}$/.test(text(v)) && /[1-9]/.test(text(v)); }
function clean(v) {
  return text(v).replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ")
    .replace(/<[^>]{1,200}>/g, " ").replace(/\s+/g, " ").trim();
}
function absURL(v) {
  var s = text(v);
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  if (s.indexOf("//") === 0) return "https:" + s;
  if (s.charAt(0) === "/") return BASE + s;
  return BASE + "/" + s;
}
function qs(values) {
  return Object.keys(values).sort().map(function (k) {
    return encodeURIComponent(k) + "=" + encodeURIComponent(String(values[k])).replace(/%20/g, "+");
  }).join("&");
}
function query(extra) {
  var v = {}, k;
  for (k in PUBLIC_QUERY) v[k] = PUBLIC_QUERY[k];
  extra = object(extra);
  for (k in extra) if (extra[k] !== undefined && extra[k] !== null) v[k] = extra[k];
  return qs(v);
}
function requestJSON(url, method, body, referer) {
  var urls = [];
  if (url.indexOf(BASE) === 0) urls.push(PROXY + url.substring(BASE.length));
  urls.push(url);
  var last = "";
  for (var i = 0; i < urls.length; i++) {
    var headers = {
      "Accept": "*/*",
      "Accept-Language": "zh-CN,zh;q=0.9",
      "Referer": referer || (BASE + "/"),
      "User-Agent": UA
    };
    if (method === "POST") headers["Content-Type"] = "application/json; charset=utf-8";
    try {
      var r = httpRequest(urls[i], { method: method || "GET", headers: headers, body: body || null, timeout: 45000 });
      if (!r || !r.isSuccessful || !r.body) {
        last = "HTTP " + (r ? r.status : "null") + " " + (r && r.error ? r.error : "");
        continue;
      }
      var data;
      try { data = JSON.parse(String(r.body)); } catch (e) { last = "JSON"; continue; }
      if (Number(data.code) !== 200) { last = "API " + text(data.code) + " " + text(data.msg); continue; }
      return data;
    } catch (e) { last = String(e && e.message || e); }
  }
  throw new Error(last || "request failed");
}

function apiSearch(page, keyword, subject) {
  var url = BASE + "/drama/home/search?" + query();
  var body = JSON.stringify({
    audience: "全部",
    order: "最新",
    page: page,
    pageSize: PAGE_SIZE,
    searchWord: text(keyword),
    subject: text(subject) || "全部"
  });
  return requestJSON(url, "POST", body, BASE + "/");
}
function apiDetail(seriesID) {
  var url = BASE + "/drama/home/shortVideoDetail?" + query({
    oneId: seriesID, page: "1", pageSize: "1000", userId: "0", queryAll: "true"
  });
  return requestJSON(url, "GET", null, BASE + "/");
}
function tagsOf(v) {
  var out = [], seen = {};
  function add(x) {
    var s = clean(typeof x === "string" ? x : (x && (x.name || x.title || x.class_name)) || "");
    if (s && !seen[s] && out.length < 12) { seen[s] = 1; out.push(s); }
  }
  if (Array.isArray(v)) for (var i = 0; i < v.length; i++) add(v[i]);
  else if (typeof v === "string") {
    var parts = v.split(/[,，]/);
    for (var j = 0; j < parts.length; j++) add(parts[j]);
  }
  return out;
}
function coverOf(row) {
  var d = object(row);
  return absURL(firstText(d.horzPoster, d.vertPoster, d.cover, d.poster, d.image));
}
function mapDrama(row) {
  var d = object(row);
  var id = firstText(d.oneId, d.one_id, d.id);
  if (!validSeries(id)) return null;
  var title = clean(firstText(d.title, d.name));
  if (!title) return null;
  var tags = tagsOf(d.shortPlayTag);
  var count = integer(firstText(d.episodeCount, d.totalEpisodeCount));
  return {
    id: SOURCE + ":" + id,
    title: title,
    posterUrl: coverOf(d),
    backdropUrl: coverOf(d),
    description: clean(firstText(d.description, d.desc)),
    quality: "HD",
    episode_current: count ? ("Full " + count + " tập") : "Full",
    category: tags.join(", ") || "短劇",
    year: text(d.publishDate),
    type: "series"
  };
}
function parsePage(data, page) {
  var items = [], seen = {};
  var arr = list(data.data);
  for (var i = 0; i < arr.length; i++) {
    var item = mapDrama(arr[i]);
    if (item && !seen[item.id]) { seen[item.id] = 1; items.push(item); }
  }
  var hasMore = items.length >= PAGE_SIZE;
  return {
    items: items,
    pagination: { currentPage: page || 1, totalPages: hasMore ? (page || 1) + 1 : (page || 1) },
    next: hasMore ? JSON.stringify({ page: (page || 1) + 1 }) : null
  };
}
function episodeURL(row) {
  var d = object(row);
  var direct = firstText(d.playUrl, d.videoUrl, d.play_url);
  if (direct) return direct;
  var best = "", level = -1, arr = list(d.videoClarityList);
  for (var i = 0; i < arr.length; i++) {
    var c = object(arr[i]);
    var u = firstText(c.playUrl, c.videoUrl, c.url);
    if (!u) continue;
    var n = integer(firstText(c.clarity, c.quality, c.definition));
    if (n > level) { best = u; level = n; }
  }
  return best;
}
function parseSeriesID(value) {
  var parts = text(value).split(":");
  if (parts.length > 1) {
    if (parts[0] !== SOURCE) return "";
    return validSeries(parts[1]) ? parts[1] : "";
  }
  return validSeries(parts[0]) ? parts[0] : "";
}
function parseEpisodeID(value) {
  var parts = text(value).split(":");
  if (parts.length === 3 && parts[0] === SOURCE && validSeries(parts[1]) && integer(parts[2])) {
    return { series: parts[1], number: integer(parts[2]) };
  }
  return null;
}
function isMediaURL(url) {
  var u = text(url).split("?")[0].split("#")[0].toLowerCase();
  return /\.(m3u8|mp4|mkv|webm|mpd|ts)$/.test(u);
}
function streamJSON(url) {
  return JSON.stringify({
    url: url,
    mimeType: /\.mp4(?:[?#]|$)/i.test(url) ? "video/mp4" : "application/x-mpegURL",
    isEmbed: false,
    headers: { "User-Agent": UA, "Referer": BASE + "/" },
    subtitles: []
  });
}
function detailJSON(seriesID, data) {
  var root = object(data);
  var episodes = [], arr = list(root.data), seen = {};
  for (var i = 0; i < arr.length; i++) {
    var row = object(arr[i]);
    var url = episodeURL(row);
    if (!url || seen[url]) continue;
    seen[url] = 1;
    var n = integer(firstText(row.playOrder, row.episodeOrder, row.index, row.episode)) || (i + 1);
    var name = clean(firstText(row.title, row.name)) || ("第" + n + "集");
    episodes.push({
      id: url,
      name: name,
      slug: "tap-" + n,
      index: n,
      title: name,
      label: "第" + n + "集",
      ids: [{ name: "主線路", url: url, datasend: "" }]
    });
  }
  episodes.sort(function (a, b) { return a.index - b.index; });
  var item = mapDrama(Object.assign({}, root, { oneId: seriesID })) || {
    id: SOURCE + ":" + seriesID,
    title: "第 " + seriesID + " 部短劇",
    posterUrl: "", backdropUrl: "", description: "", quality: "HD",
    episode_current: "", category: "短劇", year: ""
  };
  var total = integer(firstText(root.totalEpisodeCount));
  if (!total && episodes.length) total = episodes.length;
  if (total) item.episode_current = "Full " + total + " tập";
  item.id = SOURCE + ":" + seriesID;
  item.servers = episodes.length ? [{ name: "Server", episodes: episodes }] : [];
  return JSON.stringify(item);
}

function getManifest() {
  return JSON.stringify({
    "id": "guanguo",
    "name": "觀果 [短劇]",
    "version": "0.6.24",
    "author": "alokillgtv",
    "info": "Port từ HGHub guanguo; API drama.9ddm.com.",
    "baseUrl": BASE,
    "iconUrl": "https://vaxplugins.alokillgtv05.workers.dev/img/icon2/guanguo.png",
    "imageReferer": BASE + "/",
    "imageUserAgent": UA,
    "isEnabled": true,
    "isAdult": false,
    "adblock": false,
    "type": "shortfilm",
    "orientation": "auto",
    "subtitleCat": false,
    "debug": true,
    "playerType": "exoplayer"
  });
}
function getHomeSections() {
  return JSON.stringify(CATEGORIES.slice(0, 3).map(function (c) {
    return { slug: c.id, title: c.label, type: "Horizontal" };
  }));
}
function getPrimaryCategories() {
  return JSON.stringify(CATEGORIES.map(function (c) { return { name: c.label, slug: c.id }; }));
}
function getLISTmenu() { return getPrimaryCategories(); }
function getFilterConfig() {
  return JSON.stringify({ category: CATEGORIES.map(function (c) { return { name: c.label, slug: c.id }; }) });
}
function getUrlList(slug, filtersJson) {
  var page = 1;
  try { page = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1; } catch (e) {}
  try { return JSON.stringify(parsePage(apiSearch(page, "", slug || "全部"), page)); }
  catch (e) { logIt("list " + e); return JSON.stringify({ items: [], pagination: { currentPage: page, totalPages: page } }); }
}
function getUrlSearch(keyword, filtersJson) {
  var page = 1;
  try { page = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1; } catch (e) {}
  try { return JSON.stringify(parsePage(apiSearch(page, keyword, ""), page)); }
  catch (e) { logIt("search " + e); return JSON.stringify({ items: [], pagination: { currentPage: page, totalPages: page } }); }
}
function getUrlDetail(slug) {
  var sid = parseSeriesID(slug);
  if (!sid) return JSON.stringify({ id: text(slug), title: "ID không hợp lệ", servers: [] });
  try { return detailJSON(sid, apiDetail(sid)); }
  catch (e) { logIt("detail " + e); return JSON.stringify({ id: SOURCE + ":" + sid, title: "Không tải được phim", servers: [] }); }
}
function getUrlCategories() { return BASE; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }
function parseCategoriesResponse() { return getPrimaryCategories(); }
function parseCountriesResponse() { return "[]"; }
function parseYearsResponse() { return "[]"; }
function parseListResponse(html, url) {
  if (html && String(html).trim().charAt(0) === "{") return String(html);
  return getUrlList("全部", "{\"page\":1}");
}
function parseSearchResponse(html, url) { return parseListResponse(html, url); }
function parseMovieDetail(html, url) {
  if (html && String(html).trim().charAt(0) === "{") return String(html);
  return getUrlDetail(url);
}
function parseDetailResponse(html, url) {
  if (isMediaURL(url)) return streamJSON(url);
  if (html && String(html).trim().charAt(0) === "{") return String(html);
  return getStreamLink(url, "");
}
function getStreamLink(episodeId, datasend) {
  if (isMediaURL(episodeId)) return streamJSON(episodeId);
  var parsed = parseEpisodeID(episodeId);
  if (!parsed) {
    var sid = parseSeriesID(episodeId);
    if (!sid) return JSON.stringify({ url: "", headers: {} });
    return getUrlDetail(SOURCE + ":" + sid);
  }
  try {
    var detail = JSON.parse(getUrlDetail(SOURCE + ":" + parsed.series));
    var servers = list(detail.servers);
    for (var s = 0; s < servers.length; s++) {
      var eps = list(object(servers[s]).episodes);
      for (var i = 0; i < eps.length; i++) {
        if (integer(eps[i].index) === parsed.number) return streamJSON(eps[i].id);
      }
    }
  } catch (e) { logIt("stream " + e); }
  return JSON.stringify({ url: "", headers: {} });
}
function getPlayerHeaders() {
  return JSON.stringify({ "Referer": BASE + "/", "User-Agent": UA });
}

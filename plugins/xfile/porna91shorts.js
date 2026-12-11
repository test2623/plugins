// ============================================================
// 91Porna Shorts (91porna.com) — VAX/Native plugin
// Port từ vBook + cơ chế "gom nhóm video → playlist tập" như tikporn/short91
// ============================================================
var SITE = "https://91porna.com";
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
var REF = SITE + "/melonshort";

var IMG_WORKER = "https://huangguoai.alokillgtv02.workers.dev/?url=";
var TRANS_WORKER = "https://trans.alokillgtv02.workers.dev";
var CACHE_WORKER = "https://transstore.alokillgtv03.workers.dev";
var TRANS_SEP = "|||";
var TRANS_BATCH = 10;

var COVER_ASPECT = 360 / 640;   // video dọc
var SERVER_PAGES_PER_APP = 3;   // gom 3 trang server (5-10 video/trang) → ~25-30 video/app page
var MAX_PLAYLIST = 200;
var MIN_PLAYLIST = 50;          // enrich tới ngưỡng này khi mở 1 video
var MAX_ENRICH_PAGES = 6;       // fetch tối đa 6 trang server khi enrich

if (typeof log !== "function") {
    var log = function (m) {
        try { if (typeof console !== "undefined" && console.log) console.log(m); else if (typeof print !== "undefined") print(m); } catch (e) {}
    };
}

var CATS = [
    { id: 0,  code: "recommend", name: "Đề xuất" },
    { id: 19, code: "amateur",   name: "Tự quay" },
    { id: 14, code: "zipai",     name: "Tự quay gốc" },
    { id: 18, code: "hunjian",   name: "Cắt ghép" },
    { id: 17, code: "fancha",    name: "Tương phản" },
    { id: 16, code: "wanghong",  name: "Hot girl mạng" },
    { id: 15, code: "mingxing",  name: "Sao" },
    { id: 20, code: "ai",        name: "AI" }
];

// Bộ nhớ gom nhóm theo chuyên mục (giữ giữa các lần gọi)
var GROUP = {};

// ============ HELPERS ============
function decodeHtml(s) {
    return String(s || "")
        .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'")
        .replace(/&#x2F;/g, "/").replace(/&#58;/g, ":");
}
function stripTags(s) { return String(s || "").replace(/<[^>]*>/g, "").trim(); }
function absoluteMedia(u) {
    u = decodeHtml(String(u || "").trim()).replace(/\\\//g, "/");
    if (!u) return "";
    if (u.indexOf("//") === 0) return "https:" + u;
    return u;
}
function proxyImage(u) {
    u = String(u || "").trim();
    if (!u) return "";
    if (!/^https?:\/\//i.test(u)) u = absoluteMedia(u);
    if (!u) return "";
    return IMG_WORKER + encodeURIComponent(u);
}
function videoId(url) { var m = String(url || "").match(/\/melonshort\/video\/(\d+)/); return m ? m[1] : ""; }
function numericId(v) { var s = String(v || ""); return /^\d+$/.test(s) ? s : videoId(s); }
function videoPageUrl(id) { return SITE + "/melonshort/video/" + id; }
function formatDuration(sec) {
    var s = parseInt(sec, 10);
    if (isNaN(s) || s <= 0) return "";
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    if (h > 0) return h + ":" + (m < 10 ? "0" + m : m) + ":" + (r < 10 ? "0" + r : r);
    return (m < 10 ? "0" + m : m) + ":" + (r < 10 ? "0" + r : r);
}
function pageHeaders() { return { "User-Agent": UA, "Referer": REF, "Accept": "application/json, text/plain, */*" }; }
function categoryId(value) {
    var v = String(value || "").replace(/^\s+|\s+$/g, "");
    if (!v) return 0;
    var m = v.match(/^cate:(\d+)$/);
    if (m) return parseInt(m[1], 10);
    for (var i = 0; i < CATS.length; i++) if (CATS[i].code === v) return CATS[i].id;
    if (/^\d+$/.test(v)) return parseInt(v, 10);
    return -1;
}
function categoryName(id) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i].name;
    return "";
}
function httpGet(url) {
    try {
        var r = httpRequest(url, { method: "GET", headers: pageHeaders() });
        return r && r.body ? String(r.body) : "";
    } catch (e) { log("httpGet " + e); return ""; }
}
function isMediaUrl(u) { return /\.(m3u8|mp4|mpd|flv|ts|mkv|webm)([\/?#]|$)/i.test(String(u || "")); }

// base64 (dùng cho datasend playlist)
function b64enc(s) {
    try { if (typeof BASE64 !== "undefined" && BASE64.encode) return BASE64.encode(String(s)); } catch (e) {}
    var raw; try { raw = unescape(encodeURIComponent(String(s))); } catch (e) { raw = String(s); }
    try { return btoa(raw); } catch (e) { return String(s); }
}
function b64dec(s) {
    try { if (typeof BASE64 !== "undefined" && BASE64.decode) return BASE64.decode(String(s)); } catch (e) {}
    try { return decodeURIComponent(escape(atob(String(s)))); } catch (e) { return String(s || ""); }
}

// ============ TRANSLATE + CACHE ============
function translateBatch(texts) {
    if (!texts || !texts.length) return [];
    var results = [];
    for (var start = 0; start < texts.length; start += TRANS_BATCH) {
        var chunk = texts.slice(start, start + TRANS_BATCH);
        var joined = chunk.join(TRANS_SEP);
        var translated = null;
        try {
            var reqUrl = TRANS_WORKER + "/?text=" + encodeURIComponent(joined) + "&sl=auto&tl=vi";
            var res = httpRequest(reqUrl, { method: "GET" });
            var body = (res && res.body) ? String(res.body) : "";
            if (body && !/^[<{]/.test(body.trim())) {
                var parts = body.split(/\s*\|\|\|\s*/);
                if (parts.length === chunk.length) translated = parts;
            }
        } catch (e) { log("[translate] " + e); }
        if (!translated) translated = chunk.slice();
        for (var i = 0; i < translated.length; i++) results.push(translated[i]);
    }
    return results;
}
function fetchTransCache(category) {
    try {
        var r = httpRequest(CACHE_WORKER + "/trans-cache?key=" + encodeURIComponent(category), { method: "GET" });
        var d = JSON.parse((r && r.body) ? String(r.body) : "");
        if (d && d.ok && d.data) return d.data;
    } catch (e) {}
    return {};
}
function saveTransCache(category, items) {
    if (!items || !items.length) return;
    try {
        httpRequest(CACHE_WORKER + "/trans-cache", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ key: category, items: items })
        });
    } catch (e) {}
}
function translateItems(items, category) {
    if (!items || !items.length) return items;
    var cache = fetchTransCache(category);
    var missing = [], texts = [];
    for (var i = 0; i < items.length; i++) {
        var c = cache[items[i].id];
        if (c && c.t) items[i].title = c.t;
        else { missing.push(i); texts.push(items[i].title); }
    }
    if (!missing.length) return items;
    var tr = translateBatch(texts), saved = [];
    for (var j = 0; j < missing.length; j++) {
        if (tr[j]) { items[missing[j]].title = tr[j]; saved.push({ vid: items[missing[j]].id, t: tr[j], r: "" }); }
    }
    saveTransCache(category, saved);
    return items;
}

// ============ GROUP PLAYLIST ============
function buildListApi(cid, page) { return SITE + "/melonshort/list?cate_id=" + cid + "&page=" + page; }
function listPageFromUrl(u) { var m = String(u || "").match(/[?&]page=(\d+)/i); return m ? (parseInt(m[1], 10) || 1) : 1; }

function fetchListData(cid, page) {
    try {
        var body = httpGet(buildListApi(cid, page));
        var j = JSON.parse(body);
        if (j && parseInt(j.code, 10) === 200 && j.data) return j.data;
    } catch (e) {}
    return null;
}

function rawToItem(raw) {
    if (!raw) return null;
    var id = raw.id ? String(raw.id) : "";
    if (!id) return null;
    return {
        id: id,
        title: raw.title ? String(raw.title) : ("Video " + id),
        cover: raw.cover || raw.video_cover || raw.cover_url || "",
        stream: absoluteMedia(raw.video_url || ""),
        dur: formatDuration(raw.video_duration) || "",
        cate: raw.cate_id
    };
}

function groupMerge(cid, data) {
    var g = GROUP[cid];
    if (!g) { g = { items: [], seen: {}, maxPage: 0, done: false }; GROUP[cid] = g; }
    var list = (data && data.list) || [];
    for (var i = 0; i < list.length; i++) {
        var it = rawToItem(list[i]);
        if (it && !g.seen[it.id] && g.items.length < MAX_PLAYLIST) { g.seen[it.id] = 1; g.items.push(it); }
    }
    return g;
}

function encodePlaylist(cid, items) {
    var out = [];
    for (var i = 0; i < items.length && i < MAX_PLAYLIST; i++) {
        var it = items[i];
        out.push({ id: it.id, title: it.title, cover: it.cover, stream: it.stream, dur: it.dur });
    }
    return b64enc(JSON.stringify({ cid: cid, items: out }));
}
function decodePlaylist(ds) {
    try {
        var o = JSON.parse(b64dec(String(ds || "")));
        if (o && Array.isArray(o.items)) return o;
    } catch (e) {}
    return { cid: null, items: [] };
}
function rotateTo(list, id) {
    var at = -1;
    for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) { at = i; break; }
    return at > 0 ? list.slice(at).concat(list.slice(0, at)) : list;
}

// Enrich playlist khi mở 1 video (fetch thêm vài trang của cùng chuyên mục)
function enrichGroup(cid, currentItems) {
    if (cid == null) return currentItems;
    var g = GROUP[cid];
    if (!g) { g = { items: currentItems.slice(), seen: {}, maxPage: 0, done: false }; for (var k = 0; k < g.items.length; k++) g.seen[g.items[k].id] = 1; GROUP[cid] = g; }
    var fetched = 0;
    while (!g.done && g.items.length < MIN_PLAYLIST && fetched < MAX_ENRICH_PAGES) {
        var next = g.maxPage + 1;
        if (next < 1) next = 1;
        var data = fetchListData(cid, next);
        if (!data) { g.done = true; break; }
        g.maxPage = next;
        groupMerge(cid, data);
        if (!data.has_more) g.done = true;
        fetched++;
    }
    return g.items;
}

// ============ BOOTSTRAP (fallback đọc trang) ============
function parseBootstrap(html) {
    var m = String(html || "").match(/<script[^>]*id=["']ms-bootstrap["'][^>]*>([\s\S]*?)<\/script>/i);
    if (!m) return null;
    try { return JSON.parse(decodeHtml(m[1])); } catch (e) { return null; }
}
function streamFromPage(html, id) {
    var bs = parseBootstrap(html);
    if (bs && bs.first_screen && bs.first_screen.list) {
        var list = bs.first_screen.list;
        for (var i = 0; i < list.length; i++) {
            if (list[i] && id && String(list[i].id) === String(id) && list[i].video_url) return absoluteMedia(list[i].video_url);
        }
        if (list[0] && list[0].video_url) return absoluteMedia(list[0].video_url);
    }
    var any = String(html || "").match(/class="[^"]*dx-sv-slide[^"]*"[^>]*data-url="([^"]+)"/);
    return any ? absoluteMedia(any[1]) : "";
}

// ============ MANIFEST / MENU ============
function getManifest() {
    return JSON.stringify({
        "id": "porna91shorts",
        "name": "91Porna Shorts [XXX]",
        "version": "1.2.1",
        "author": "VAX",
        "info": "1.2.1: gom 3 trang server/app (25-30 video), playlist tap, dich VI, proxy anh.",
        "baseUrl": SITE,
        "referrer": SITE + "/",
        "imageReferer": SITE + "/",
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/porna91shorts.png",
        "isEnabled": true,
        "isAdult": true,
        "adblock": true,
        "type": "VIDEO",
        "layoutType": "Vertical",
        "orientation": "portrait",
        "subtitleCat": false,
        "debug": true,
        "playerType": "exoplayer",
        "headers": pageHeaders()
    });
}
function getHomeSections() {
    var out = [];
    for (var i = 0; i < CATS.length; i++) {
        if (CATS[i].id === 0) continue;
        out.push({ "slug": "cate:" + CATS[i].id, "title": CATS[i].name, "type": "Horizontal" });
    }
    out.push({ "slug": "cate:0", "title": "Tất Cả", "type": "Grid" });
    return JSON.stringify(out);
}
function getPrimaryCategories() {
    var out = [];
    for (var i = 0; i < CATS.length; i++) out.push({ "name": CATS[i].name, "slug": "cate:" + CATS[i].id });
    return JSON.stringify(out);
}
function getFilterConfig() {
    var cats = [];
    for (var i = 0; i < CATS.length; i++) cats.push({ "slug": "cate:" + CATS[i].id, "name": CATS[i].name });
    return JSON.stringify({ category: cats });
}
function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }
function parseCategoriesResponse() { return "[]"; }
function parseCountriesResponse() { return "[]"; }
function parseYearsResponse() { return "[]"; }

// ============ LIST ============
function getUrlList(slug, filtersJson) {
    var page = 1, f = null;
    try { f = JSON.parse(filtersJson || "{}"); } catch (e) {}
    if (f) {
        page = parseInt(f.page, 10) || 1;
        if (f.category) {
            if (Array.isArray(f.category) && f.category.length) slug = f.category[0].slug;
            else if (typeof f.category === "string") slug = f.category;
        }
    }
    var cid = categoryId(slug); if (cid < 0) cid = 0;
    log("[91shorts] list cid=" + cid + " page=" + page);
    return "https://example.com?linkfetch=" + encodeURI(buildListApi(cid, page) + "&__cid=" + cid);
}

function parseListResponse(html, apiUrl) {
    try {
        var lf = String(apiUrl || "").match(/linkfetch=([\s\S]+)/i);
        if (!lf) throw new Error("Thiếu linkfetch");
        var api = decodeURIComponent(lf[1]);
        var appPage = listPageFromUrl(api);
        var cidM = api.match(/[?&](?:cate_id|__cid)=(\d+)/i);
        var cid = cidM ? parseInt(cidM[1], 10) : 0;

        // Mỗi trang app gom SERVER_PAGES_PER_APP trang server (server chỉ 5-10 video/trang)
        var startSrv = (appPage - 1) * SERVER_PAGES_PER_APP + 1;
        var shown = [], seen = {}, anyMore = false, got = 0;
        for (var s = 0; s < SERVER_PAGES_PER_APP; s++) {
            var data = fetchListData(cid, startSrv + s);
            if (!data) break;
            got++;
            anyMore = !!data.has_more;
            var list = data.list || [];
            for (var i = 0; i < list.length; i++) {
                var it = rawToItem(list[i]);
                if (it && !seen[it.id]) { seen[it.id] = 1; shown.push(it); }
            }
            if (!data.has_more) break;
        }
        if (!got) throw new Error("Không lấy được danh sách");

        // Dịch 1 lần cho cả trang hiển thị
        try { shown = translateItems(shown, "cate-" + cid); } catch (e) {}

        // Gộp vào nhóm tích lũy (giữ đủ playlist cho tới khi hết)
        var g = GROUP[cid];
        if (!g) { g = { items: [], seen: {}, maxPage: 0, done: false }; GROUP[cid] = g; }
        for (var d = 0; d < shown.length; d++) {
            if (!g.seen[shown[d].id]) { g.seen[shown[d].id] = 1; g.items.push(shown[d]); }
        }
        g.maxPage = Math.max(g.maxPage, startSrv + got - 1);
        if (!anyMore) g.done = true;

        var ds = encodePlaylist(cid, g.items);

        var cards = [];
        for (var c = 0; c < shown.length; c++) {
            var x = shown[c];
            var cover = proxyImage(x.cover);
            cards.push({
                "id": x.id,
                "title": x.title,
                "posterUrl": cover,
                "backdropUrl": cover,
                "coverAspect": COVER_ASPECT,
                "description": "",
                "quality": "HD",
                "episode_current": x.dur || "",
                "lang": "",
                "year": "",
                "datasend": ds
            });
        }

        log("[91shorts] appPage=" + appPage + " cid=" + cid + " srvPages=" + got + " items=" + cards.length + " group=" + g.items.length + " more=" + anyMore);
        return JSON.stringify({
            "items": cards,
            "pagination": { "currentPage": appPage, "totalPages": anyMore && cards.length ? appPage + 1 : appPage }
        });
    } catch (e) {
        log("parseListResponse: " + e);
        return JSON.stringify({ "items": [], "pagination": { "currentPage": 1, "totalPages": 1 } });
    }
}

function getUrlSearch(keyword, filtersJson) {
    var page = 1;
    try { page = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1; } catch (e) {}
    return "https://example.com?linkfetch=" + encodeURI(buildListApi(0, page) + "&__cid=0");
}
function parseSearchResponse(html, apiUrl) { return parseListResponse(html, apiUrl); }

// ============ DETAIL (dựng playlist tập từ nhóm) ============
function getUrlDetail(slug, datasend) {
    if (isMediaUrl(slug)) return String(slug).split("|")[0];
    var id = numericId(slug);
    if (!id) {
        var d = datasend;
        if (d && typeof d === "string") { try { var j = JSON.parse(d); if (j && j.url) id = numericId(j.url); } catch (e) {} }
    }
    return id ? videoPageUrl(id) : "";
}

function parseMovieDetail(html, apiUrl, datasend) {
    try {
        var id = numericId(apiUrl) || videoId(apiUrl);
        var pl = decodePlaylist(datasend);
        var list = pl.items || [];

        // enrich nếu playlist quá ít
        if (list.length < MIN_PLAYLIST && pl.cid != null) {
            try { list = enrichGroup(pl.cid, list); } catch (e) {}
        }
        if (!list.length) {
            // không có playlist → thử đọc trang
            var src = streamFromPage(html, id);
            if (src) list = [{ id: id || "0", title: "Video ngắn", cover: "", stream: src }];
        }
        if (!list.length) throw new Error("Không có dữ liệu nhóm");

        var ordered = rotateTo(list, id);
        var eps = [];
        for (var i = 0; i < ordered.length; i++) {
            var it = ordered[i];
            var pageUrl = videoPageUrl(it.id);
            eps.push({
                id: it.stream || pageUrl,        // id = m3u8 (phát thẳng) hoặc trang
                name: it.title || ("Video " + (i + 1)),
                slug: "v-" + it.id,
                thumb: proxyImage(it.cover),
                datasend: JSON.stringify({ url: pageUrl, id: it.id, stream: it.stream || "" })
            });
        }

        var cur = ordered[0] || {};
        return JSON.stringify({
            "id": videoPageUrl(id || cur.id),
            "title": cur.title || "Video ngắn",
            "originName": cur.title || "",
            "posterUrl": proxyImage(cur.cover),
            "backdropUrl": proxyImage(cur.cover),
            "description": "",
            "quality": "HD",
            "episode_current": eps.length + " video",
            "servers": [{ "name": "91Porna", "episodes": eps }]
        });
    } catch (e) {
        log("parseMovieDetail: " + e);
        return JSON.stringify({ "id": apiUrl, "title": "Lỗi", "description": String(e), "servers": [] });
    }
}

// ============ STREAM ============
function streamResult(stream) {
    if (!stream || !/^https?:\/\//i.test(stream)) throw new Error("Không có nguồn phát");
    return JSON.stringify({
        "url": stream,
        "mimeType": /\.mp4(?:[?#]|$)/i.test(stream) ? "video/mp4" : "application/x-mpegURL",
        "isEmbed": false,
        "headers": { "User-Agent": UA, "Referer": SITE + "/", "Origin": SITE },
        "subtitles": [],
        "skipTimes": []
    });
}
function dsStream(datasend) {
    var d = datasend;
    if (d && typeof d === "string") {
        try { var j = JSON.parse(d); return j && j.stream ? absoluteMedia(j.stream) : ""; } catch (e) { return ""; }
    }
    if (d && typeof d === "object") return d.stream ? absoluteMedia(d.stream) : "";
    return "";
}

function parseDetailResponse(html, apiUrl, datasend) {
    var stream = dsStream(datasend);
    if (!stream && isMediaUrl(apiUrl)) stream = absoluteMedia(apiUrl);
    if (!stream) {
        var id = numericId(apiUrl) || videoId(apiUrl);
        stream = streamFromPage(html, id);
        if (!stream && id) stream = streamFromPage(httpGet(videoPageUrl(id)), id);
    }
    return streamResult(stream);
}

function getStreamLink(episodeId, datasend) {
    var stream = dsStream(datasend);
    if (stream) return streamResult(stream);
    if (isMediaUrl(episodeId)) return streamResult(absoluteMedia(episodeId));
    var id = numericId(episodeId) || videoId(episodeId);
    if (!id) throw new Error("Thiếu video id");
    return streamResult(streamFromPage(httpGet(videoPageUrl(id)), id));
}

function parseMovieDetailResponse(html, apiUrl, datasend) { return parseMovieDetail(html, apiUrl, datasend); }
function parseEmbedResponse() { return "{}"; }

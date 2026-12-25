// ============================================================
// 2048AI (2048ai.vip) — VAX/Native plugin
// Port từ vBook "2048ai" (ustaezav): short drama + video AI
// + dịch VI + proxy ảnh (theo chuẩn các plugin khác)
// ============================================================
var SITE = "https://2048ai.vip";
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
var PRODUCT_ID = "1";
// API tách host riêng (2048ai.vip/api/v1 giờ trả SPA HTML). Lấy từ bundle frontend.
var API_BASE = "https://mdaiapi.2346dv1m.work/api/v1";

// Endpoint decode HLS của site (dùng chính host player của 2048ai, ổn định hơn worker cũ).
var M3U8_DECODE = "https://gwbe.jw5cqzrc.work/api/resource-pool/m3u8/decode/by/path";
var TRANS_WORKER = "https://trans.alokillgtv02.workers.dev";
var CACHE_WORKER = "https://transstore.alokillgtv03.workers.dev";
var TRANS_SEP = "|||";
var TRANS_BATCH = 10;

if (typeof log !== "function") {
    var log = function (m) {
        try { if (typeof console !== "undefined" && console.log) console.log(m); else if (typeof print !== "undefined") print(m); } catch (e) {}
    };
}

// ============ HELPERS ============
function decodeHtml(s) {
    return String(s || "")
        .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'");
}
function stripTags(s) { return String(s || "").replace(/<[^>]*>/g, "").trim(); }
function absoluteUrl(path) {
    var v = String(path || "").trim();
    if (!v) return "";
    if (/^https?:\/\//i.test(v)) return v;
    return SITE + (v.charAt(0) === "/" ? "" : "/") + v;
}
function proxyImage(u) {
    u = String(u || "").trim();
    if (!u) return "";
    var abs = absoluteUrl(u);
    // Cover madou bị XOR 100 byte đầu (coverEncrypted) -> giải mã qua worker vaxplugins.
    // KHÔNG bọc qua proxy ảnh huangguoai: worker đó cache theo PATH (bỏ query lồng nhau)
    // nên mọi ảnh trả về cùng 1 hình đã cache. Gọi thẳng /api/imgxor (URL unique từng ảnh).
    if (/^https?:\/\/[^\/]*madou(?:-test)?\.ymkizv84\.work\//i.test(abs)) {
        return "https://vaxplugins.alokillgtv05.workers.dev/api/imgxor?url=" + encodeURIComponent(abs);
    }
    return abs;
}
function apiUrl(path) { return API_BASE + path; }
function httpGetJson(url) {
    try {
        var r = httpRequest(url, { method: "GET", headers: { "User-Agent": UA, "Referer": SITE + "/", "Accept": "application/json, text/plain, */*" } });
        var body = r && r.body ? String(r.body) : "";
        var j = JSON.parse(body);
        if (!j || parseInt(j.code, 10) !== 200) return null;
        return j.data;
    } catch (e) { log("httpGetJson " + e); return null; }
}
function formatNumber(value) {
    var n = parseInt(value, 10);
    if (isNaN(n) || n <= 0) return "";
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
function formatDuration(sec) {
    var t = parseInt(sec, 10);
    if (isNaN(t) || t <= 0) return "";
    var h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), r = t % 60;
    function p(v) { return v < 10 ? "0" + v : String(v); }
    if (h > 0) return h + ":" + p(m) + ":" + p(r);
    return p(m) + ":" + p(r);
}
function formatDate(v) { var s = String(v || ""); return s.length >= 10 ? s.substring(0, 10) : s; }
function shortDramaId(url) { var m = String(url || "").match(/\/short-dramas\/(\d+)/); return m ? m[1] : ""; }
function episodeNo(url) { var m = String(url || "").match(/\/episodes\/(\d+)/); return m ? m[1] : ""; }
function videoId(url) { var m = String(url || "").match(/\/videos\/(\d+)/); return m ? m[1] : ""; }
function dramaUrl(id, n) { return SITE + "/short-dramas/" + id + "/episodes/" + (n || 1); }
function videoUrl(id) { return SITE + "/videos/" + id; }

// videoUrl (storage path) → URL proxy m3u8 tuyệt đối (native tự tải, không qua worker)
function streamUrl(path) {
    var full = String(path || "").trim();
    if (!full) return "";
    var v = full;
    // Nếu đã là URL decode/proxy của site -> lấy lại tham số path bên trong.
    var dm = v.match(/(?:\/api\/v1\/m3u8\/proxy|\/m3u8\/decode\/by\/path)\?(?:[^#]*&)?path=([^&]+)/i);
    if (dm) { try { v = decodeURIComponent(dm[1]); } catch (e) { v = dm[1]; } }
    // Bỏ scheme + host, chỉ giữ path(+query) để đưa vào endpoint decode.
    if (/^https?:\/\//i.test(v)) {
        var mm = v.match(/^https?:\/\/[^\/]+(\/[^?#]*)?(\?[^#]*)?/i);
        v = ((mm && mm[1]) ? mm[1] : "") + ((mm && mm[2]) ? mm[2] : "");
    }
    v = v.replace(/^\/+/, "");
    if (!v) return full;
    var noQuery = v.split("?")[0].toLowerCase();
    // Không phải HLS (mp4/khác) -> trả URL gốc cho player.
    if (noQuery.indexOf(".m3u8") === -1) {
        return /^https?:\/\//i.test(full) ? full : absoluteUrl(full);
    }
    // HLS: mirror logic player của site — preview qua proxy API, còn lại qua endpoint decode.
    if (/^short-drama-preview\//i.test(v)) {
        return apiUrl("/m3u8/proxy?path=" + encodeURIComponent(v));
    }
    return M3U8_DECODE + "?path=" + encodeURIComponent(v);
}
function withStream(pageUrl, stream) { return stream ? pageUrl + "?stream=" + encodeURIComponent(stream) : pageUrl; }
function streamParam(u) {
    var m = String(u || "").match(/[?&]stream=([^&]+)/);
    if (!m) return "";
    try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
}

// ============ TRANSLATE + CACHE ============
function translateBatch(texts) {
    if (!texts || !texts.length) return [];
    var out = [];
    for (var s = 0; s < texts.length; s += TRANS_BATCH) {
        var chunk = texts.slice(s, s + TRANS_BATCH), parts = [];
        try {
            var r = httpRequest(TRANS_WORKER + "/?text=" + encodeURIComponent(chunk.join(TRANS_SEP)) + "&sl=auto&tl=vi", { method: "GET" });
            var body = r && r.body ? String(r.body) : "";
            if (body && !/^[<{]/.test(body.trim())) parts = body.split(/\s*\|\|\|\s*/);
        } catch (e) {}
        for (var i = 0; i < chunk.length; i++) out.push(parts.length === chunk.length && parts[i] ? parts[i].trim() : chunk[i]);
    }
    return out;
}
function fetchCache(category) {
    try {
        var r = httpRequest(CACHE_WORKER + "/trans-cache?key=" + encodeURIComponent(category), { method: "GET" });
        var d = JSON.parse((r && r.body) ? String(r.body) : "");
        if (d && d.ok && d.data) return d.data;
    } catch (e) {}
    return {};
}
function saveCache(category, items) {
    if (!items || !items.length) return;
    try {
        httpRequest(CACHE_WORKER + "/trans-cache", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: category, items: items }) });
    } catch (e) {}
}
function translateItems(items, category) {
    if (!items || !items.length) return items;
    var cache = fetchCache(category), missing = [], texts = [];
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
    saveCache(category, saved);
    return items;
}

// ============ ITEM MAPPERS ============
function toDramaCard(raw) {
    if (!raw || !raw.id) return null;
    var tag = raw.rating ? String(raw.rating) + " điểm" : "";
    if (raw.episodeCount) tag += (tag ? " · " : "") + raw.episodeCount + " tập";
    var desc = raw.heatCount ? formatNumber(raw.heatCount) + " lượt xem" : "";
    var pageUrl = dramaUrl(raw.id, raw.firstEpisodeNo || 1);
    return {
        id: "d:" + raw.id,                 // token (không phải URL) → app đi qua detail/plugin
        title: raw.title || ("Short drama " + raw.id),
        posterUrl: proxyImage(raw.coverUrl),
        backdropUrl: proxyImage(raw.coverUrl),
        description: desc,
        quality: "HD",
        episode_current: raw.episodeCount ? (raw.episodeCount + " tập") : "",
        lang: "",
        year: "",
        tag: tag,
        datasend: JSON.stringify({ kind: "drama", id: raw.id, url: pageUrl })
    };
}
function toVideoCard(raw) {
    if (!raw || !raw.id) return null;
    var desc = formatDuration(raw.durationSec);
    if (raw.authorName) desc += (desc ? " · " : "") + raw.authorName;
    var pageUrl = videoUrl(raw.id);
    return {
        id: "v:" + raw.id,                 // token (không phải URL)
        title: raw.title || ("Video " + raw.id),
        posterUrl: proxyImage(raw.coverUrl),
        backdropUrl: proxyImage(raw.coverUrl),
        description: desc,
        quality: "HD",
        episode_current: formatDuration(raw.durationSec) || "Video",
        lang: "",
        year: "",
        tag: raw.categoryName || "",
        datasend: JSON.stringify({ kind: "video", id: raw.id, url: pageUrl })
    };
}

// ============ MANIFEST / MENU ============
var HOME = [
    { slug: "drama:heat", title: "Short Drama Hot" },
    { slug: "drama:latest", title: "Short Drama Mới" },
    { slug: "video:views", title: "Video AI Xem Nhiều" }
];

function getManifest() {
    return JSON.stringify({
        "id": "ai2048",
        "name": "2048AI [XXX]",
        "version": "1.0.6",
        "author": "alokillgtv",
        "info": "Short AI của mấy pháp sư trung hoa..",
        "baseUrl": SITE,
        "referrer": SITE + "/",
        "imageReferer": SITE + "/",
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/ai2048.png",
        "isEnabled": true,
        "isAdult": true,
        "adblock": true,
        "type": "VIDEO",
        "subtitleCat": false,
        "debug": true,
        "playerType": "exoplayer"
    });
}
function getHomeSections() {
    var out = [];
    for (var i = 0; i < HOME.length; i++) out.push({ slug: HOME[i].slug, title: HOME[i].title, type: "Horizontal" });
    out.push({ slug: "video:latest", title: "Tất Cả Video AI", type: "Grid" });
    return JSON.stringify(out);
}
function getPrimaryCategories() {
    var out = [];
    for (var i = 0; i < HOME.length; i++) out.push({ name: HOME[i].title, slug: HOME[i].slug });
    var cats = httpGetJson(apiUrl("/categories?type=video")) || [];
    for (var j = 0; j < cats.length && j < 40; j++) {
        if (!cats[j] || cats[j].enabled === false || !cats[j].id) continue;
        out.push({ name: cats[j].name || ("Thể loại " + cats[j].id), slug: "video:" + cats[j].id });
    }
    return JSON.stringify(out);
}
function getFilterConfig() {
    var cats = [];
    var data = httpGetJson(apiUrl("/categories?type=video")) || [];
    for (var j = 0; j < data.length; j++) {
        if (!data[j] || data[j].enabled === false || !data[j].id) continue;
        cats.push({ slug: "video:" + data[j].id, name: data[j].name || ("Thể loại " + data[j].id) });
    }
    return JSON.stringify({ category: cats });
}
function getUrlCategories() {
    return "https://example.com?linkfetch=" + encodeURI(apiUrl("/categories?type=video") + "&__type=video");
}
function parseCategoriesResponse(html, apiUrlFull) {
    try {
        var lf = String(apiUrlFull || "").match(/linkfetch=([\s\S]+)/i);
        var body = String(html || "");
        var api = lf ? decodeURIComponent(lf[1]) : "";
        if (api) {
            var r = httpRequest(api, { method: "GET", headers: { "User-Agent": UA, "Referer": SITE + "/" } });
            body = r && r.body ? String(r.body) : body;
        }
        var j = JSON.parse(body);
        var data = (j && j.data) ? j.data : (Array.isArray(j) ? j : []);
        var out = [];
        for (var i = 0; i < data.length; i++) {
            if (!data[i] || data[i].enabled === false) continue;
            // Chấp nhận cả dạng API ({id}) lẫn dạng primary đã dựng sẵn ({name,slug}).
            if (data[i].slug && !data[i].id) {
                out.push({ name: data[i].name || data[i].title || data[i].slug, slug: data[i].slug });
                continue;
            }
            if (!data[i].id) continue;
            // dịch tên thể loại
            var nm = data[i].name || ("Thể loại " + data[i].id);
            out.push({ name: nm, slug: "video:" + data[i].id });
        }
        // dịch theo lô
        try {
            var names = []; for (var k = 0; k < out.length; k++) names.push(out[k].name);
            var tr = translateBatch(names);
            for (var t = 0; t < out.length; t++) if (tr[t]) out[t].name = tr[t];
        } catch (e) {}
        return JSON.stringify(out);
    } catch (e) { log("parseCategoriesResponse " + e); return "[]"; }
}
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }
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
    slug = String(slug || "drama:heat");
    var api;
    if (slug.indexOf("drama:") === 0) {
        var sort = slug.substring(6); if (sort !== "latest") sort = "heat";
        api = apiUrl("/short-dramas?productId=" + PRODUCT_ID + "&sortBy=" + sort + "&page=" + page + "&size=24");
    } else if (slug.indexOf("video:") === 0) {
        var opt = slug.substring(6);
        var params = ["page=" + page, "size=24"];
        if (/^\d+$/.test(opt)) params.push("categoryId=" + opt);
        else if (opt === "views" || opt === "hot") params.push("sortBy=" + opt);
        api = apiUrl("/videos?" + params.join("&"));
    } else {
        api = apiUrl("/short-dramas?productId=" + PRODUCT_ID + "&sortBy=heat&page=" + page + "&size=24");
    }
    log("[2048ai] list " + slug + " p" + page);
    return "https://example.com?linkfetch=" + encodeURI(api + "&__slug=" + encodeURIComponent(slug));
}

function listPageFromUrl(u) { var m = String(u || "").match(/[?&]page=(\d+)/i); return m ? (parseInt(m[1], 10) || 1) : 1; }

function parseListResponse(html, apiUrlFull) {
    try {
        var lf = String(apiUrlFull || "").match(/linkfetch=([\s\S]+)/i);
        if (!lf) throw new Error("Thiếu linkfetch");
        var api = decodeURIComponent(lf[1]);
        var slugM = api.match(/[?&]__slug=([^&]+)/i);
        var slug = slugM ? decodeURIComponent(slugM[1]) : "drama:heat";
        var page = listPageFromUrl(api);
        var body = "";
        var r = httpRequest(api.replace(/[?&]__slug=[^&]+/i, ""), { method: "GET", headers: { "User-Agent": UA, "Referer": SITE + "/", "Accept": "application/json, text/plain, */*" } });
        body = r && r.body ? String(r.body) : "";
        var j = JSON.parse(body);
        if (!j || parseInt(j.code, 10) !== 200) throw new Error((j && j.message) ? String(j.message) : "Yêu cầu thất bại");
        var data = j.data || {};
        var raw = data.items || data.content || data.list || [];

        var items = [];
        var isDrama = slug.indexOf("drama:") === 0;
        for (var i = 0; i < raw.length; i++) {
            var c = isDrama ? toDramaCard(raw[i]) : toVideoCard(raw[i]);
            if (c) items.push(c);
        }
        try { items = translateItems(items, "2048-" + slug.split(":")[0]); } catch (e) {}

        var totalPages = parseInt(data.totalPages, 10) || 0;
        var hasMore = totalPages > page && items.length > 0;
        log("[2048ai] " + slug + " p" + page + " items=" + items.length + " totalPages=" + totalPages);
        return JSON.stringify({ items: items, pagination: { currentPage: page, totalPages: hasMore ? page + 1 : page } });
    } catch (e) {
        log("parseListResponse: " + e);
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function getUrlSearch(keyword, filtersJson) {
    var page = 1;
    try { page = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1; } catch (e) {}
    var api = apiUrl("/videos/search?q=" + encodeURIComponent(String(keyword || "")) + "&page=" + page + "&size=20");
    return "https://example.com?linkfetch=" + encodeURI(api + "&__slug=" + encodeURIComponent("search"));
}
function parseSearchResponse(html, apiUrlFull) { return parseListResponse(html, apiUrlFull); }

// ============ DETAIL ============
function getUrlDetail(slug, datasend) {
    // token card: d:<id> (drama) / v:<id> (video)
    var s = String(slug || "").split("|")[0].trim();
    if (/^d:\d+$/.test(s)) return dramaUrl(s.slice(2), 1);
    if (/^v:\d+$/.test(s)) return videoUrl(s.slice(2));
    // episode id dạng https://example.com?ep=<trang>
    var em = s.match(/[?&]ep=([^&]+)/i);
    if (em) { try { return decodeURIComponent(em[1]); } catch (e) { return em[1]; } }
    var d = datasend;
    var url = "";
    if (d && typeof d === "string") { try { var j = JSON.parse(d); if (j && j.url) url = j.url; } catch (e) {} }
    if (!url && s) url = s;
    if (!/^https?:\/\//i.test(url)) {
        if (/^\d+$/.test(url)) url = videoUrl(url);
    }
    return url;
}

function parseMovieDetail(html, apiUrlFull, datasend) {
    try {
        var url = getUrlDetail(apiUrlFull, datasend);
        var dId = shortDramaId(url);
        if (dId) {
            var data = httpGetJson(apiUrl("/short-dramas/" + dId + "?productId=" + PRODUCT_ID)) || {};
            var episodes = (data.episodes || []).slice();
            episodes.sort(function (a, b) { return parseInt(a.episodeNo, 10) - parseInt(b.episodeNo, 10); });
            var eps = [];
            for (var i = 0; i < episodes.length; i++) {
                var ep = episodes[i];
                var num = parseInt(ep.episodeNo, 10);
                if (isNaN(num) || num <= 0) continue;
                var pageUrl = dramaUrl(dId, num);
                var stream = streamUrl(ep.videoUrl);
                eps.push({
                    id: stream || pageUrl,             // URL worker path .m3u8 → native nhận HLS, phát thẳng
                    name: "Tập " + num,
                    slug: "ep-" + num,
                    thumb: proxyImage(data.coverUrl),
                    datasend: JSON.stringify({ url: pageUrl, stream: stream })
                });
            }
            try { eps = translateEpNames(eps); } catch (e) {}
            var title = data.title || ("Short drama " + dId);
            var lines = [];
            lines.push("<b>Đánh giá:</b> " + (data.rating ? String(data.rating) + "/10" : ""));
            lines.push("<b>Số tập:</b> " + (data.episodeCount || eps.length));
            lines.push("<b>Lượt xem:</b> " + formatNumber(data.heatCount));
            lines.push("<b>Phát hành:</b> " + formatDate(data.publishedAt));
            return JSON.stringify({
                id: dramaUrl(dId, 1),
                title: title,
                posterUrl: proxyImage(data.coverUrl),
                backdropUrl: proxyImage(data.coverUrl),
                description: data.description || "",
                quality: "HD",
                year: formatDate(data.publishedAt),
                type: "tv",
                episode_current: (data.episodeCount || eps.length) + " tập",
                servers: [{ name: "2048AI", episodes: eps }]
            });
        }
        var vId = videoId(url);
        if (vId) {
            var v = httpGetJson(apiUrl("/videos/" + vId)) || {};
            var vstream = streamUrl(v.videoUrl);
            var epv = {
                id: vstream || videoUrl(vId),
                name: "Xem video",
                slug: "v-1",
                thumb: proxyImage(v.coverUrl),
                datasend: JSON.stringify({ url: videoUrl(vId), stream: vstream })
            };
            var vlines = [];
            vlines.push("<b>Chuyên mục:</b> " + (v.categoryName || ""));
            vlines.push("<b>Thời lượng:</b> " + formatDuration(v.durationSec));
            vlines.push("<b>Lượt xem:</b> " + formatNumber(v.viewCount));
            vlines.push("<b>Đăng:</b> " + formatDate(v.publishedAt));
            return JSON.stringify({
                id: videoUrl(vId),
                title: v.title || ("Video " + vId),
                posterUrl: proxyImage(v.coverUrl),
                backdropUrl: proxyImage(v.coverUrl),
                description: v.description || "",
                quality: "HD",
                year: formatDate(v.publishedAt),
                type: "movie",
                episode_current: "1 video",
                category: v.categoryName || "",
                servers: [{ name: "2048AI", episodes: [epv] }]
            });
        }
        throw new Error("Liên kết không hợp lệ");
    } catch (e) {
        log("parseMovieDetail: " + e);
        return JSON.stringify({ id: apiUrlFull, title: "Lỗi", description: String(e), servers: [] });
    }
}

// dịch tên tập nếu có titleOverride/title tiếng Trung (giữ "Tập N" là chính)
function translateEpNames(eps) { return eps; }

// ============ STREAM ============
// Tải playlist bằng native httpRequest (vax local, có UA/Referer) rồi trả m3u8Content.
function fetchPlaylistText(url) {
    try {
        var r = httpRequest(url, { method: "GET", headers: {
            "User-Agent": UA, "Referer": SITE + "/", "Origin": SITE, "Accept": "*/*"
        }});
        var body = r && r.body ? String(r.body) : "";
        if (body && body.replace(/^\s+/, "").indexOf("#EXTM3U") === 0) return body;
        log("[stream] playlist không hợp lệ len=" + body.length);
    } catch (e) { log("[stream] fetch playlist " + e); }
    return "";
}

function streamResult(stream) {
    if (!stream || !/^https?:\/\//i.test(stream)) throw new Error("Không có nguồn phát");
    var headers = { "User-Agent": UA, "Referer": SITE + "/", "Origin": SITE };
    var mime = /\.mp4(?:[?#]|$)/i.test(stream) ? "video/mp4" : "application/x-mpegURL";
    if (mime === "application/x-mpegURL") {
        var playlist = fetchPlaylistText(stream);
        if (playlist) {
            return JSON.stringify({
                url: stream,
                baseUrl: stream,
                m3u8Content: playlist,
                mimeType: "application/x-mpegURL",
                isEmbed: false,
                headers: headers,
                subtitles: [],
                skipTimes: []
            });
        }
    }
    return JSON.stringify({
        url: stream,
        mimeType: mime,
        isEmbed: false,
        headers: headers,
        subtitles: [],
        skipTimes: []
    });
}
function dsStream(datasend) {
    var d = datasend;
    if (d && typeof d === "string") {
        try { var j = JSON.parse(d); return j && j.stream ? String(j.stream) : ""; } catch (e) { return ""; }
    }
    if (d && typeof d === "object") return d.stream ? String(d.stream) : "";
    return "";
}

function parseDetailResponse(html, apiUrlFull, datasend) {
    var stream = dsStream(datasend);
    log("[stream] parseDetailResponse datasend_stream=" + (stream ? "yes" : "no"));
    if (!stream) {
        var url = getUrlDetail(apiUrlFull, datasend);
        stream = streamParam(apiUrlFull);
        if (!stream) {
            var dId = shortDramaId(url);
            if (dId) {
                var data = httpGetJson(apiUrl("/short-dramas/" + dId + "?productId=" + PRODUCT_ID)) || {};
                var no = episodeNo(url) || "1";
                var eps = data.episodes || [];
                for (var i = 0; i < eps.length; i++) if (String(eps[i].episodeNo) === String(no)) { stream = streamUrl(eps[i].videoUrl); break; }
            } else {
                var vId = videoId(url);
                if (vId) { var v = httpGetJson(apiUrl("/videos/" + vId)) || {}; stream = streamUrl(v.videoUrl); }
            }
        }
    }
    return streamResult(stream);
}

function getStreamLink(episodeId, datasend) {
    var stream = dsStream(datasend);
    log("[stream] getStreamLink ep=" + String(episodeId).slice(0, 80) + " ds=" + (stream ? "yes" : "no"));
    if (stream) return streamResult(stream);
    var sp = streamParam(episodeId);
    if (sp) return streamResult(sp);
    var url = getUrlDetail(episodeId, datasend);
    var dId = shortDramaId(url), vId = videoId(url);
    if (dId) {
        var data = httpGetJson(apiUrl("/short-dramas/" + dId + "?productId=" + PRODUCT_ID)) || {};
        var no = episodeNo(url) || "1", eps = data.episodes || [];
        for (var i = 0; i < eps.length; i++) if (String(eps[i].episodeNo) === String(no)) return streamResult(streamUrl(eps[i].videoUrl));
    } else if (vId) {
        var v = httpGetJson(apiUrl("/videos/" + vId)) || {};
        return streamResult(streamUrl(v.videoUrl));
    }
    throw new Error("Không tìm thấy nguồn phát");
}

function parseMovieDetailResponse(html, apiUrlFull, datasend) { return parseMovieDetail(html, apiUrlFull, datasend); }
function parseEmbedResponse() { return "{}"; }

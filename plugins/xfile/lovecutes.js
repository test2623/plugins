// ============================================================
// LoveCutes (lovecutes.com) — VAX/Native plugin (video + album ảnh)
// Video hậu trường → ExoPlayer (m3u8/mp4)
// Album ảnh → mở webview tv/picreader.html (gallery full-screen)
// ============================================================
var SITE = "https://www.lovecutes.com";
var PREFIX = "/vi";
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
var BASEURL = SITE;

// Host chứa picreader.html (deploy cùng thư mục tv/).
var READER_URL = "https://vaxplugin.alokillgtv02.workers.dev/tv/picreader.html";

if (typeof log !== "function") {
    var log = function (m) {
        try { if (typeof console !== "undefined" && console.log) console.log(m); else if (typeof print !== "undefined") print(m); } catch (e) {}
    };
}

// ============ HELPERS ============
function decodeHtml(s) {
    return String(s || "")
        .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'")
        .replace(/&#x2F;/g, "/").replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(Number(n)); });
}
function stripTags(s) { return String(s || "").replace(/<[^>]*>/g, "").trim(); }
function absUrl(u) {
    u = String(u || "").trim();
    if (!u) return "";
    if (u.indexOf("//") === 0) return "https:" + u;
    if (/^https?:\/\//i.test(u)) return u;
    return SITE + (u.charAt(0) === "/" ? "" : "/") + u;
}
function httpGet(url, referer) {
    try {
        var r = httpRequest(url, { method: "GET", headers: {
            "User-Agent": UA, "Referer": referer || (SITE + "/"),
            "Accept": "text/html,application/xhtml+xml,*/*"
        }});
        return r && r.body ? String(r.body) : "";
    } catch (e) { log("httpGet " + e); return ""; }
}
function metaContent(html, key) {
    var esc = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    var m = html.match(new RegExp("<meta[^>]+(?:property|name)=[\"']" + esc + "[\"'][^>]+content=[\"']([^\"]*)[\"']", "i"));
    if (m) return decodeHtml(m[1]);
    m = html.match(new RegExp("<meta[^>]+content=[\"']([^\"]*)[\"'][^>]+(?:property|name)=[\"']" + esc + "[\"']", "i"));
    return m ? decodeHtml(m[1]) : "";
}
function articleId(url) { var m = String(url || "").match(/\/article\/(\d+)/); return m ? m[1] : ""; }
function articleUrl(url) {
    var id = articleId(url);
    if (id) return SITE + PREFIX + "/article/" + id + "/";
    url = String(url || "");
    if (!/^https?:\/\//i.test(url)) url = SITE + (url.charAt(0) === "/" ? "" : "/") + url;
    return url;
}

// base64 UTF-8 (an toàn Unicode cho tên/URL tiếng Trung)
function b64utf8(str) {
    str = String(str == null ? "" : str);
    try {
        if (typeof BASE64 !== "undefined" && BASE64.encode) return BASE64.encode(str);
    } catch (e) {}
    try {
        var bytes = [];
        for (var i = 0; i < str.length; i++) {
            var c = str.charCodeAt(i);
            if (c < 128) bytes.push(c);
            else if (c < 2048) { bytes.push(192 | (c >> 6), 128 | (c & 63)); }
            else if (c >= 0xD800 && c <= 0xDBFF) {
                var n = str.charCodeAt(++i);
                var cp = 0x10000 + ((c - 0xD800) << 10) + (n - 0xDC00);
                bytes.push(240 | (cp >> 18), 128 | ((cp >> 12) & 63), 128 | ((cp >> 6) & 63), 128 | (cp & 63));
            } else { bytes.push(224 | (c >> 12), 128 | ((c >> 6) & 63), 128 | (c & 63)); }
        }
        var bin = "";
        for (var k = 0; k < bytes.length; k++) bin += String.fromCharCode(bytes[k]);
        try { return btoa(bin); } catch (e2) { return encodeURIComponent(str); }
    } catch (e3) { return encodeURIComponent(str); }
}

// ============ PARSE LIST ============
function parseItems(html) {
    var items = [], seen = {};
    var parts = String(html).split('<article class="excerpt');
    for (var i = 1; i < parts.length; i++) {
        var card = parts[i];
        var linkM = card.match(/class="imgbox[^"]*imgbox-link"[^>]*href="([^"]+)"/) || card.match(/href="([^"]*\/article\/\d+\/)"/);
        if (!linkM) continue;
        var link = absUrl(linkM[1]);
        if (seen[link]) continue;
        var title = "";
        var tM = card.match(/data-content-link[^>]*\btitle="([^"]*)"/) || card.match(/<img[^>]*\balt="([^"]*)"/);
        if (tM) title = decodeHtml(tM[1]);
        title = (title || "").replace(/\s+/g, " ").trim();
        if (!title) continue;
        var cover = "";
        var cm = card.match(/data-original-src="([^"]+)"/) || card.match(/class="imgbox-img"[^>]*\bsrc="([^"]+)"/);
        if (cm) cover = cm[1];
        if (cover && cover.indexOf("/static/zde/timg.gif") !== -1) cover = "";
        var tag = "";
        var tagM = card.match(/class="imgbox-a"[^>]*\btitle="([^"]*)"/);
        if (tagM) tag = decodeHtml(tagM[1]);
        seen[link] = 1;
        items.push({ name: title, cover: absUrl(cover), link: link, tag: tag });
    }
    return items;
}
function hasNextPage(html) { return /<link[^>]+rel=["']next["']/i.test(html); }
function fetchListing(query, page) {
    var raw = String(query || "") || (PREFIX + "/sort/new/");
    var base = /^https?:\/\//i.test(raw) ? raw : SITE + (raw.charAt(0) === "/" ? "" : "/") + raw;
    var url = base;
    if (page > 1) url = base.replace(/\/+$/, "").replace(/\.html?$/i, "") + "/page/" + page + "/";
    log("[lovecutes] list " + url);
    var html = httpGet(url);
    if (!html) return { error: "Không tải được danh sách" };
    return { items: parseItems(html), next: hasNextPage(html) ? String(page + 1) : "" };
}

// ============ VIDEO ============
function extractVideoSources(html) {
    var out = [], seen = {};
    var re = /<div[^>]*class="[^"]*article-video-block[^"]*"[^>]*>([\s\S]*?)<\/div>/gi, m;
    while ((m = re.exec(html)) !== null) {
        var sre = /<source[^>]*\bsrc="([^"]+)"/gi, sm;
        while ((sm = sre.exec(m[1])) !== null) { var s = decodeHtml(sm[1]); if (s && !seen[s]) { seen[s] = 1; out.push(s); } }
    }
    if (!out.length) {
        var vre = /<video[^>]*>([\s\S]*?)<\/video>/gi, vm;
        while ((vm = vre.exec(html)) !== null) {
            var s2 = /<source[^>]*\bsrc="([^"]+)"/gi, sm2;
            while ((sm2 = s2.exec(vm[1])) !== null) { var s3 = decodeHtml(sm2[1]); if (s3 && !seen[s3]) { seen[s3] = 1; out.push(s3); } }
        }
    }
    return out;
}

// ============ ALBUM (ảnh) ============
function extractImages(html) {
    var images = [], seen = {};
    var re = /<img[^>]*class="[^"]*item-image__img[^"]*"[^>]*>/gi, m;
    while ((m = re.exec(html)) !== null) {
        var tag = m[0];
        var srcM = tag.match(/\bsrc="([^"]+)"/i) || tag.match(/\bdata-src="([^"]+)"/i);
        if (!srcM) continue;
        var src = decodeHtml(srcM[1]);
        if (!src || /timg\.gif/i.test(src)) continue;
        src = absUrl(src);
        if (seen[src]) continue;
        seen[src] = 1; images.push(src);
    }
    return images;
}
function pageMax(html) {
    var m = html.match(/class="[^"]*jump-input[^"]*"[^>]*\bmax="?(\d+)/i) || html.match(/\bmax="?(\d+)"?[^>]*class="[^"]*jump-input/i);
    if (m) return parseInt(m[1], 10) || 1;
    var max = 1, re = /data-page="(\d+)"/gi, mm;
    while ((mm = re.exec(html)) !== null) { var n = parseInt(mm[1], 10); if (n > max) max = n; }
    return max;
}
function collectAllImages(url) {
    var base = url.replace(/\/+$/, "");
    var first = httpGet(base + "/");
    var max = pageMax(first) || 1;
    var images = extractImages(first), seen = {};
    for (var i = 0; i < images.length; i++) seen[images[i]] = 1;
    for (var p = 2; p <= max; p++) {
        var html = httpGet(base + "/page/" + p + "/");
        var imgs = extractImages(html);
        for (var k = 0; k < imgs.length; k++) if (!seen[imgs[k]]) { seen[imgs[k]] = 1; images.push(imgs[k]); }
    }
    return images;
}

// ============ HOME / MENU ============
var HOME = [
    { slug: "/vi/sort/new/", title: "Mới cập nhật" },
    { slug: "/vi/sort/hot/", title: "Phổ biến" },
    { slug: "/vi/type/6/", title: "Cosplay" },
    { slug: "/vi/type/1/", title: "Người đẹp sexy" }
];
var GENRES = [
    { slug: "/vi/type/1/", title: "Người đẹp sexy" },
    { slug: "/vi/type/2/", title: "Người đẹp thuần khiết" },
    { slug: "/vi/type/3/", title: "Gái đẹp vớ chân" },
    { slug: "/vi/type/4/", title: "Chân đẹp" },
    { slug: "/vi/type/5/", title: "Ngực đẹp" },
    { slug: "/vi/type/6/", title: "Cosplay" },
    { slug: "/vi/type/7/", title: "Đồng phục quyến rũ" },
    { slug: "/vi/type/8/", title: "Người đẹp internet" },
    { slug: "/vi/type/9/", title: "Phụ nữ đẹp lớn" },
    { slug: "/vi/type/10/", title: "AI đẹp" },
    { slug: "/vi/bits-of-news/", title: "Phụ liệu" }
];

function getManifest() {
    return JSON.stringify({
        "id": "lovecutes",
        "name": "LoveCutes [XXX]",
        "version": "2.1.6",
        "author": "VAX",
        "info": "Video hậu trường, album ảnh coslay chảy nước miếng.",
        "baseUrl": SITE,
        "referrer": SITE + "/",
        "imageReferer": SITE + "/",
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/lovecutes.png",
        "headers":{
            "X-VAX-YB": "deo_co_gi_de_coi"
        },
        "isEnabled": true,
        "isAdult": true,
        "adblock": true,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "subtitleCat": false,
        "debug": true,
        "playerType": "auto"
    });
}
function getHomeSections() {
    var out = [];
    for (var i = 0; i < HOME.length; i++) {
        if (HOME[i].slug === "/vi/sort/new/") continue;
        out.push({ slug: HOME[i].slug, title: HOME[i].title, type: "Horizontal" });
    }
    out.push({ slug: "/vi/sort/new/", title: "Mới cập nhật", type: "Grid" });
    return JSON.stringify(out);
}
function getPrimaryCategories() {
    var out = [];
    for (var i = 0; i < GENRES.length; i++) out.push({ name: GENRES[i].title, slug: GENRES[i].slug });
    return JSON.stringify(out);
}
function getFilterConfig() { return "{}"; }
function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }
function parseCategoriesResponse() { return "[]"; }
function parseCountriesResponse() { return "[]"; }
function parseYearsResponse() { return "[]"; }

// ============ LIST / SEARCH ============
function getUrlList(slug, filtersJson) {
    var page = 1;
    try { page = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1; } catch (e) {}
    return "https://example.com?linkfetch=" + encodeURI(String(slug || "/vi/sort/new/") + "|__page=" + page);
}
function parseListResponse(html, apiUrl) {
    try {
        var m = String(apiUrl || "").match(/linkfetch=([\s\S]+)/i);
        if (!m) throw new Error("Thiếu linkfetch");
        var raw = decodeURIComponent(m[1]);
        var pm = raw.match(/\|__page=(\d+)$/);
        var page = pm ? parseInt(pm[1], 10) : 1;
        var query = pm ? raw.slice(0, raw.length - pm[0].length) : raw;
        var result = fetchListing(query, page);
        if (result.error) throw new Error(result.error);
        var items = [];
        for (var i = 0; i < result.items.length; i++) {
            var it = result.items[i];
            items.push({
                "id": it.link, "title": it.name,
                "posterUrl": it.cover, "backdropUrl": it.cover,
                "description": "", "quality": "HD", "episode_current": it.tag || "",
                "year": "", "lang": "",
                "datasend": JSON.stringify({ url: it.link })
            });
        }
        return JSON.stringify({ items: items, pagination: { currentPage: page, totalPages: result.next ? page + 1 : page } });
    } catch (e) {
        log("parseListResponse: " + e);
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}
function getUrlSearch(keyword, filtersJson) {
    var page = 1;
    try { page = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1; } catch (e) {}
    return "https://example.com?linkfetch=" + encodeURI("__search=" + encodeURIComponent(String(keyword || "")) + "&__page=" + page);
}
function parseSearchResponse(html, apiUrl) {
    try {
        var m = String(apiUrl || "").match(/linkfetch=([\s\S]+)/i);
        if (!m) throw new Error("Thiếu linkfetch");
        var raw = decodeURIComponent(m[1]);
        var km = raw.match(/__search=([^&]*)/);
        var pm = raw.match(/[?&]__page=(\d+)/);
        var keyword = km ? decodeURIComponent(km[1]) : "";
        var page = pm ? parseInt(pm[1], 10) : 1;
        if (!keyword) return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
        var url = SITE + PREFIX + "/search/";
        if (page > 1) url += "page/" + page + "/";
        url += "?s=" + encodeURIComponent(keyword);
        var html2 = httpGet(url);
        var items = parseItems(html2), out = [];
        for (var i = 0; i < items.length; i++) {
            out.push({ id: items[i].link, title: items[i].name, posterUrl: items[i].cover, backdropUrl: items[i].cover, description: "", quality: "HD", episode_current: items[i].tag || "", year: "", lang: "", datasend: JSON.stringify({ url: items[i].link }) });
        }
        return JSON.stringify({ items: out, pagination: { currentPage: page, totalPages: hasNextPage(html2) ? page + 1 : page } });
    } catch (e) {
        log("parseSearchResponse: " + e);
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

// ============ DETAIL ============
function getUrlDetail(slug, datasend) {
    var d = datasend, url = "";
    if (d && typeof d === "string") { try { var j = JSON.parse(d); if (j && j.url) url = j.url; } catch (e) {} }
    if (!url && slug) url = String(slug).split("|")[0].split("?")[0];
    return articleUrl(url);
}

function makeReaderUrl(pageUrl, images) {
    // Truyền ảnh trực tiếp (?data= base64url) để picreader không cần fetch (tránh lỗi tải).
    var b64 = b64utf8(JSON.stringify({ p: "", s: images || [] }));
    // base64url: + -> -, / -> _, bỏ '=' để an toàn trong query string
    b64 = b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
    return READER_URL + "?data=" + b64 + "&t=" + encodeURIComponent("LoveCutes");
}

function parseMovieDetail(html, apiUrlFull, datasend) {
    try {
        var url = getUrlDetail(apiUrlFull, datasend);
        if (!html) html = httpGet(url);
        var title = "";
        var tM = html.match(/<h1[^>]*class="[^"]*focusbox-title[^"]*"[^>]*>([\s\S]*?)<\/h1>/i);
        if (tM) title = stripTags(decodeHtml(tM[1]));
        if (!title) title = metaContent(html, "og:title").replace(/\s*-\s*Yêu em gái\s*$/, "").trim();
        var cover = metaContent(html, "og:image");
        var desc = metaContent(html, "og:description") || metaContent(html, "description");

        var videos = extractVideoSources(html);
        var maxPages = pageMax(html) || 1;
        // Lấy TOÀN BỘ ảnh của album (mọi trang) để gallery đầy đủ
        var images = (maxPages > 1) ? collectAllImages(url) : extractImages(html);

        // Gộp vào 1 danh sách tập: tập video + tập album ảnh (1 server "LoveCutes")
        var eps = [];
        for (var vi = 0; vi < videos.length; vi++) {
            var vs = absUrl(videos[vi]);
            eps.push({
                id: vs, slug: "video-" + (vi + 1),
                name: videos.length > 1 ? ("Xem video " + (vi + 1)) : "Xem video",
                thumb: cover,
                datasend: JSON.stringify({ url: url, stream: vs })
            });
        }

        // Tập album ảnh (mở webview PicReader)
        var readerUrl = (images && images.length) ? makeReaderUrl(url, images) : READER_URL + "?url=" + encodeURIComponent(url);
        eps.push({
            // id = trang article (fetch chắc chắn OK); readerUrl nằm trong datasend để mở webview
            id: url,
            slug: "album",
            name: "Xem album ảnh (" + (images.length || "?") + (maxPages > 1 ? " ảnh, " + maxPages + " trang" : " ảnh") + ")",
            thumb: cover,
            datasend: JSON.stringify({
                url: readerUrl, isReader: true,
                title: title, images: images, index: 0,
                referer: SITE + "/"
            })
        });

        return JSON.stringify({
            "id": url,
            "title": title || "LoveCutes",
            "posterUrl": cover,
            "backdropUrl": cover,
            "description": desc,
            "quality": "HD",
            "year": "",
            "type": "movie",
            "episode_current": (videos.length ? (videos.length + " video · ") : "") + (images.length + " ảnh"),
            "servers": [{ "name": "LoveCutes", "episodes": eps }]
        });
    } catch (e) {
        log("parseMovieDetail: " + e);
        return JSON.stringify({ "id": apiUrlFull, "title": "Lỗi", "description": String(e), "servers": [] });
    }
}

// ============ STREAM (video exoplayer) ============
function streamResult(stream) {
    if (!stream || !/^https?:\/\//i.test(stream)) throw new Error("Không có link phát");
    var headers = { "User-Agent": UA, "Referer": SITE + "/" };
    if (stream.indexOf(".mp4") !== -1) {
        return JSON.stringify({ url: stream, mimeType: "video/mp4", isEmbed: false, headers: headers, subtitles: [] });
    }
    return JSON.stringify({ url: stream, mimeType: "application/x-mpegURL", isEmbed: false, headers: headers, subtitles: [] });
}

// Webview result mở PicReader (Custom-Js để chạy mượt, isEmbed:false).
function readerResult(readerUrl) {
    return JSON.stringify({
        url: readerUrl,
        mimeType: "text/html",
        isEmbed: false,
        sniffer: false,
        headers: {
            "User-Agent": UA,
            "Referer": BASEURL,
            "X-VAX-YB": "vax_yb_token_2030_1990",
            "Origin": BASEURL,
            "Block-Ads": false,
            "Block-Css": "",
            "Custom-Js": "(function(){if(!window.__PIC_FOCUS__){window.__PIC_FOCUS__=1;try{document.body&&(document.body.tabIndex=0);document.body&&document.body.focus&&document.body.focus();}catch(e){}}})();"
        },
        subtitles: []
    });
}

function dsPub(datasend) {
    if (datasend && typeof datasend === "string") { try { return JSON.parse(datasend) || {}; } catch (e) { return {}; } }
    if (datasend && typeof datasend === "object") return datasend;
    return {};
}

function parseDetailResponse(html, apiUrlFull, datasend) {
    var d = dsPub(datasend);
    // Tập album → mở webview PicReader
    if (d.isReader || (String(apiUrlFull || "").indexOf("picreader.html") !== -1)) {
        var rurl = d.url || apiUrlFull;
        return readerResult(rurl);
    }
    // Tập video
    var stream = d.stream || "";
    if (!stream) {
        var pageUrl = articleUrl(apiUrlFull);
        if (!html) html = httpGet(pageUrl);
        var srcs = extractVideoSources(html);
        if (srcs.length) stream = absUrl(srcs[0]);
    }
    return streamResult(stream);
}

function getStreamLink(episodeId, datasend) {
    var d = dsPub(datasend);
    if (d.isReader || String(episodeId || "").indexOf("picreader.html") !== -1) {
        return readerResult(d.url || episodeId);
    }
    var stream = d.stream || "";
    if (!stream && /^https?:\/\//i.test(episodeId) && (episodeId.indexOf(".m3u8") !== -1 || episodeId.indexOf(".mp4") !== -1)) stream = episodeId;
    if (!stream) {
        var html = httpGet(articleUrl(episodeId));
        var srcs = extractVideoSources(html);
        if (srcs.length) stream = absUrl(srcs[0]);
    }
    return streamResult(stream);
}

function parseMovieDetailResponse(html, apiUrlFull, datasend) { return parseMovieDetail(html, apiUrlFull, datasend); }
function parseEmbedResponse() { return "{}"; }

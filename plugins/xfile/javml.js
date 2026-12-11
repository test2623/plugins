// ============================================================
// JavML (javml.com) — VAX/Native plugin
// Port từ vBook "javml" (ustaezav): JAV chất lượng cao, đổi fingerprint
// cookie mỗi lần phát để lấy full stream.
// ============================================================
var SITE = "https://javml.com";
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";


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
function absolute(u) {
    u = String(u || "").trim();
    if (!u) return "";
    if (/^https?:\/\//i.test(u)) return u;
    if (u.indexOf("//") === 0) return "https:" + u;
    return SITE + (u.charAt(0) === "/" ? "" : "/") + u;
}
function proxyImage(u) {
    u = String(u || "").trim();
    if (!u) return "";
    // ảnh javml tải trực tiếp được (không cần referer); không bọc worker để tránh cache-trùng path
    return absolute(u);
}
function httpGet(url, referer) {
    try {
        var r = httpRequest(url, { method: "GET", headers: {
            "User-Agent": UA, "Referer": referer || (SITE + "/"),
            "Accept": "text/html,application/xhtml+xml,application/json,*/*"
        }});
        return r && r.body ? String(r.body) : "";
    } catch (e) { log("httpGet " + e); return ""; }
}

function randomFingerprint() {
    var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", v = "";
    for (var i = 0; i < 24; i++) v += chars.charAt(Math.floor(Math.random() * chars.length));
    return v;
}

// ============ URL BUILDERS ============
function listUrl(base, page) {
    var p = parseInt(page, 10); if (!p || p < 1) p = 1;
    base = String(base || ""); if (!base) base = "/latest-updates";
    base = absolute(base).replace(/\/+$/, "");
    if (/\d+\.html$/.test(base)) return base.replace(/\d+\.html$/, p + ".html");
    if (/\.html$/.test(base)) return p <= 1 ? base : base.replace(/\.html$/, "/" + p + ".html");
    return p <= 1 ? base + ".html" : base + "/" + p + ".html";
}

function hasNextPage(html, page) {
    var p = parseInt(page, 10) || 1, last = 0;
    var lastM = String(html).match(/最後[\s\S]{0,120}?href="[^"]*?(\d+)\.html"/);
    if (lastM) last = parseInt(lastM[1], 10);
    if (last) return p < last;
    return String(html).indexOf("/" + (p + 1) + ".html") !== -1;
}

function isHomeFallback(html) {
    var m = String(html).match(/<link[^>]+rel=["']?canonical["']?[^>]+href=["']([^"']+)["']/i) ||
            String(html).match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["']?canonical["']?/i);
    return !!(m && /^https?:\/\/[^\/]+\/?$/i.test(m[1]));
}

// ============ PARSE LIST ============
function parseItems(html) {
    var items = [], seen = {};
    // tách từng khối .video-img-box
    var parts = String(html).split('class="video-img-box');
    for (var i = 1; i < parts.length; i++) {
        var block = parts[i];
        var linkM = block.match(/<a[^>]+href="([^"]*\/videos\/[^"]*\.html)"/i);
        if (!linkM) continue;
        var link = absolute(linkM[1]);
        if (seen[link]) continue;
        // title
        var title = "";
        var tM = block.match(/class="[^"]*title[^"]*"[^>]*>([\s\S]*?)<\/a>/i);
        if (tM) title = stripTags(tM[1]);
        if (!title) {
            var altM = block.match(/<img[^>]*\balt="([^"]*)"/i);
            if (altM) title = decodeHtml(altM[1]);
        }
        if (!title) {
            var titleM = block.match(/<a[^>]+title="([^"]*)"[^>]*\bhref="[^"]*\/videos\//i);
            if (titleM) title = decodeHtml(titleM[1]);
        }
        title = decodeHtml(title).replace(/\s+/g, " ").trim();
        if (!title) continue;
        // cover
        var cover = "";
        var cmBig = block.match(/<img[^>]*\bdata-src="([^"]+)"/i);
        if (cmBig) cover = cmBig[1];
        if (!cover) { var cmSrc = block.match(/<img[^>]*\bsrc="([^"]+)"/i); if (cmSrc) cover = cmSrc[1]; }
        cover = decodeHtml(cover);
        // duration label
        var dur = "";
        var dM = block.match(/class="label"[^>]*>([^<]+)</i);
        if (dM) dur = stripTags(dM[1]);
        // sub-title
        var sub = "";
        var sM = block.match(/class="[^"]*sub-title[^"]*"[^>]*>([\s\S]*?)<\//i);
        if (sM) sub = stripTags(sM[1]);

        seen[link] = 1;
        items.push({ name: title, cover: cover, link: link, description: sub, tag: dur });
    }
    return items;
}

function fetchListing(query, page) {
    var url = listUrl(query, page);
    log("[javml] list " + url);
    var html = httpGet(url);
    if (!html) return { error: "Không tải được danh sách" };
    if (isHomeFallback(html)) return { items: [], next: "" };
    var items = parseItems(html);
    var p = parseInt(page, 10) || 1;
    return { items: items, next: hasNextPage(html, p) ? String(p + 1) : "" };
}

// ============ MENU ============
var HOME = [
    { slug: "/latest-updates", title: "Mới nhất" },
    { slug: "/hot", title: "Hot nhất" },
    { slug: "/new-release", title: "Mới phát hành" },
    { slug: "https://javml.com/tags/fc2ppv_falls/1.html", title: "FC2PPV" },
    { slug: "https://javml.com/tags/%E5%9B%BD%E4%BA%A7%E6%97%A0%E7%A0%81%E7%80%91%E5%B8%83%E6%B5%81/1.html", title: "Quốc sản vô mã" },
    { slug: "https://javml.com/tags/%E7%B2%BE%E9%80%89%E5%BD%B1%E7%89%87/1.html", title: "Tuyển chọn" },
    { slug: "/categories/uncensored", title: "Không che" },
    { slug: "/categories/chinese-subtitle", title: "Phụ đề Trung" },
    { slug: "/categories/roleplay", title: "Nhập vai" },
    { slug: "/categories/uniform", title: "Đồng phục" },
    { slug: "/categories/pantyhose", title: "Tất da chân" }
];

function getManifest() {
    return JSON.stringify({
        "id": "javml",
        "name": "JavML [XXX]",
        "version": "1.0.0",
        "author": "alokillgtv",
        "info": "JAV chất lượng cao javml.com (đổi fingerprint lấy full stream).",
        "baseUrl": SITE,
        "referrer": SITE + "/",
        "imageReferer": SITE + "/",
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/javml.png",
        "isEnabled": true,
        "isAdult": true,
        "adblock": true,
        "type": "MOVIE",
        "layoutType": "HORIZONTAL",
        "subtitleCat": false,
        "debug": true,
        "playerType": "exoplayer"
    });
}
function getHomeSections() {
    var out = [];
    for (var i = 0; i < HOME.length; i++) {
        if (HOME[i].slug === "/latest-updates") continue;
        out.push({ slug: HOME[i].slug, title: HOME[i].title, type: "Horizontal" });
    }
    // Grid cuối: Mới nhất (nhiều phim nhất)
    out.push({ slug: "/latest-updates", title: "Tất Cả Phim Mới", type: "Grid" });
    return JSON.stringify(out);
}
function getPrimaryCategories() {
    var out = [];
    for (var i = 0; i < HOME.length; i++) out.push({ name: HOME[i].title, slug: HOME[i].slug });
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
    var q = String(slug || "/latest-updates");
    return "https://example.com?linkfetch=" + encodeURI(q + "|__page=" + page);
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
                "id": it.link,
                "title": it.name,
                "posterUrl": proxyImage(it.cover),
                "backdropUrl": proxyImage(it.cover),
                "description": it.description || "",
                "quality": "HD",
                "episode_current": it.tag || "",
                "year": "",
                "lang": "",
                "datasend": JSON.stringify({ url: it.link })
            });
        }
        log("[javml] page=" + page + " items=" + items.length + " more=" + !!result.next);
        return JSON.stringify({ items: items, pagination: { currentPage: page, totalPages: result.next ? page + 1 : page } });
    } catch (e) {
        log("parseListResponse: " + e);
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function normalizeCode(q) {
    var m = String(q).match(/([A-Za-z]{2,10})[\s\-_]*(\d{2,6})/);
    if (!m) return "";
    return (m[1] + "-" + m[2]).toLowerCase();
}
function videoName(html) {
    var m = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"]+)["']/i);
    if (m) return decodeHtml(m[1]).replace(/\s+/g, " ").trim();
    var t = html.match(/class="[^"]*info-header[^"]*"[\s\S]*?<h4[^>]*>([\s\S]*?)<\/h4>/i);
    return t ? stripTags(t[1]) : "";
}
function isVideoPage(html) {
    var m = html.match(/\/videos\/[^\/\"]+\.html/);
    return !!m;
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

        // 1) URL/path → listing
        if (/^https?:\/\//i.test(keyword) || keyword.charAt(0) === "/") {
            return parseListResponse("", "https://example.com?linkfetch=" + encodeURI(keyword + "|__page=" + page));
        }
        // 2) mã JAV → trang video
        var code = normalizeCode(keyword);
        if (code) {
            var vurl = SITE + "/videos/" + code + ".html";
            var vhtml = httpGet(vurl);
            if (vhtml && isVideoPage(vhtml)) {
                var name = videoName(vhtml);
                if (name) {
                    var ogM = vhtml.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"]+)["']/i);
                    var cover = ogM ? decodeHtml(ogM[1]) : "";
                    var item = { id: vurl, title: name, posterUrl: proxyImage(cover), backdropUrl: proxyImage(cover), description: "", quality: "HD", episode_current: "", year: "", lang: "", datasend: JSON.stringify({ url: vurl }) };
                    return JSON.stringify({ items: [item], pagination: { currentPage: 1, totalPages: 1 } });
                }
            }
        }
        // 3) tag/category khớp
        var homeHtml = httpGet(SITE + "/");
        var lq = keyword.toLowerCase();
        var linkRe = /<a[^>]+href="([^"]*\/(?:tags|categories)\/[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, mm, best = "";
        while ((mm = linkRe.exec(homeHtml)) !== null) {
            var href = mm[1], label = stripTags(mm[2]).replace(/\s+/g, " ").trim();
            if (!label) continue;
            if ((label + " " + href).toLowerCase().indexOf(lq) !== -1) { best = absolute(href); break; }
        }
        if (best) return parseListResponse("", "https://example.com?linkfetch=" + encodeURI(best + "|__page=" + page));
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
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
    if (!/^https?:\/\//i.test(url)) url = absolute(url);
    return url;
}
function parseMovieDetail(html, apiUrlFull, datasend) {
    try {
        var url = getUrlDetail(apiUrlFull, datasend);
        if (!html) html = httpGet(url);
        var title = videoName(html);
        var code = (url.match(/\/videos\/([^\/]+)\.html/) || [])[1] || "";
        var ogM = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"]+)["']/i);
        var cover = ogM ? decodeHtml(ogM[1]) : "";

        // genres từ h5.tags
        var genres = [], gRe = /<a[^>]+href="([^"]*\/(?:tags|categories)\/[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, gm;
        while ((gm = gRe.exec(html)) !== null) {
            var gname = stripTags(gm[2]).replace(/\s+/g, " ").trim();
            if (gname) genres.push(gname);
        }
        var info = [];
        if (code) info.push("<b>Mã:</b> " + code.toUpperCase());

        var ep = {
            id: url,
            slug: "full",
            name: title || "Full",
            thumb: proxyImage(cover),
            datasend: JSON.stringify({ url: url })
        };
        return JSON.stringify({
            "id": url,
            "title": title || code.toUpperCase() || "JavML",
            "posterUrl": proxyImage(cover),
            "backdropUrl": proxyImage(cover),
            "description": genres.slice(0, 8).join(", "),
            "quality": "HD",
            "year": "",
            "type": "movie",
            "episode_current": "Full",
            "category": genres.slice(0, 4).join(", "),
            "servers": [{ "name": "JavML", "episodes": [ep] }]
        });
    } catch (e) {
        log("parseMovieDetail: " + e);
        return JSON.stringify({ "id": apiUrlFull, "title": "Lỗi", "description": String(e), "servers": [] });
    }
}

// ============ STREAM ============
function extractTrial(html) {
    var m = String(html || "").match(/__JAVML_TRIAL__\s*=\s*(\{[\s\S]*?\})\s*;/);
    if (!m) return null;
    try { return JSON.parse(m[1]); } catch (e) { return null; }
}

// Lấy nguồn + URL playback (đổi fingerprint mỗi lần, retry 3).
function resolvePlayback(videoId, fileId, source) {
    if (!videoId) return "";
    // chọn fileId từ sources nếu có
    if (!fileId) {
        try {
            var srcJson = httpGet(SITE + "/trial-api/sources/?video_id=" + videoId + "&source=" + encodeURIComponent(source || "jable"), SITE + "/");
            var sj = JSON.parse(srcJson);
            if (sj && sj.sources && sj.sources.length) fileId = sj.sources[0].id || 0;
        } catch (e) {}
    }
    var url = SITE + "/trial-api/playback/?video_id=" + videoId + "&video_file_id=" + (fileId || 0) + "&source=" + encodeURIComponent(source || "jable");
    for (var attempt = 0; attempt < 3; attempt++) {
        var fp = randomFingerprint();
        try {
            var r = httpRequest(url, { method: "GET", headers: {
                "User-Agent": UA, "Referer": SITE + "/",
                "Cookie": "javml_free_play_fp=" + fp,
                "Accept": "application/json, text/plain, */*"
            }});
            var body = r && r.body ? String(r.body) : "";
            var j = JSON.parse(body);
            if (j && j.url) return String(j.url);
        } catch (e) {}
    }
    return "";
}

function streamResult(streamUrl) {
    if (!streamUrl || !/^https?:\/\//i.test(streamUrl)) throw new Error("Không lấy được nguồn phát");
    var headers = { "User-Agent": UA, "Referer": SITE + "/", "Origin": SITE };
    // m3u8 dùng segment tương đối (seg_XXX.m4s, init.mp4) → trả m3u8Content + baseUrl để native resolve
    try {
        var pl = httpRequest(streamUrl, { method: "GET", headers: headers });
        var text = pl && pl.body ? String(pl.body) : "";
        if (text.replace(/^\s+/, "").indexOf("#EXTM3U") === 0) {
            return JSON.stringify({
                url: streamUrl,
                baseUrl: streamUrl,
                m3u8Content: text,
                mimeType: "application/x-mpegURL",
                isEmbed: false,
                headers: headers,
                subtitles: [],
                skipTimes: []
            });
        }
    } catch (e) { log("stream playlist " + e); }
    return JSON.stringify({
        url: streamUrl,
        mimeType: "application/x-mpegURL",
        isEmbed: false,
        headers: headers,
        subtitles: [],
        skipTimes: []
    });
}

function parseDetailResponse(html, apiUrlFull, datasend) {
    var url = getUrlDetail(apiUrlFull, datasend);
    if (!html) html = httpGet(url);
    var trial = extractTrial(html);
    if (!trial || !trial.videoId) throw new Error("Không tìm thấy mã phim");
    var stream = resolvePlayback(trial.videoId, trial.videoFileId || 0, trial.sourceKind || "jable");
    return streamResult(stream);
}

function getStreamLink(episodeId, datasend) {
    var url = getUrlDetail(episodeId, datasend);
    var html = httpGet(url);
    var trial = extractTrial(html);
    if (!trial || !trial.videoId) throw new Error("Không tìm thấy mã phim");
    var stream = resolvePlayback(trial.videoId, trial.videoFileId || 0, trial.sourceKind || "jable");
    return streamResult(stream);
}

function parseMovieDetailResponse(html, apiUrlFull, datasend) { return parseMovieDetail(html, apiUrlFull, datasend); }
function parseEmbedResponse() { return "{}"; }

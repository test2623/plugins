// ============================================================
// NiaCG Video (niacg.com) — VAX/Native plugin
// Port từ vBook "niacg-video" (ustaezav): phim 19/20/21, DPlayer mp4/m3u8
// ============================================================
var SITE = "https://www.niacg.com";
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
        .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'")
        .replace(/&#x2F;/g, "/");
}
function stripTags(s) { return String(s || "").replace(/<[^>]*>/g, "").trim(); }
function absoluteUrl(p) {
    p = String(p || "").trim();
    if (!p) return "";
    if (p.indexOf("//") === 0) return "https:" + p;
    if (/^https?:\/\//i.test(p)) return p;
    return SITE + (p.charAt(0) === "/" ? "" : "/") + p;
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

// ============ PARSE LIST ============
function collectItems(html, seen) {
    var items = [];
    var parts = String(html).split('thumb-overlay-albums');
    for (var i = 1; i < parts.length; i++) {
        var block = parts[i];
        var aM = block.match(/<a[^>]+href="(\/(?:moehome|showinfo)-(?:19|20|21)-[0-9]+(?:-[0-9]+)?\.html)"[^>]*\btitle="([^"]*)"/i);
        if (!aM) {
            aM = block.match(/<a[^>]+href="(\/(?:moehome|showinfo)-(?:19|20|21)-[0-9]+(?:-[0-9]+)?\.html)"/i);
        }
        if (!aM) continue;
        var link = absoluteUrl(aM[1]);
        if (seen[link]) continue;
        var name = aM[2] ? decodeHtml(aM[2]) : "";
        if (!name) {
            var vm = block.match(/class="video-title[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
            if (vm) name = stripTags(vm[1]);
        }
        if (!name) {
            var imT = block.match(/<img[^>]*\btitle="([^"]*)"/i);
            if (imT) name = decodeHtml(imT[1]);
        }
        name = decodeHtml(name).replace(/\s+/g, " ").trim();
        if (!name) continue;
        var cover = "";
        var cm = block.match(/<img[^>]*\bdata-src="([^"]+)"/i) || block.match(/<img[^>]*\bsrc="([^"]+)"/i);
        if (cm) cover = cm[1];
        if (cover && /imgloading|\.gif/i.test(cover)) cover = "";
        var tag = "";
        var tg = block.match(/class="label-sub"[^>]*>([^<]+)</i);
        if (tg) tag = stripTags(tg[1]);
        seen[link] = 1;
        items.push({ name: name, cover: absoluteUrl(cover), link: link, tag: tag });
    }
    return items;
}
function nextHref(html) {
    var m = html.match(/<a[^>]*class="[^"]*next-niacg[^"]*"[^>]*href="([^"]+)"/i) ||
            html.match(/<a[^>]*href="([^"]+)"[^>]*class="[^"]*next-niacg[^"]*"/i);
    return m ? absoluteUrl(m[1]) : "";
}
function fetchListing(url) {
    log("[niacg] list " + url);
    var html = httpGet(url);
    if (!html) return { error: "Không tải được danh sách" };
    return { items: collectItems(html, {}), next: nextHref(html) };
}

// ============ SEARCH (POST nhiều classid) ============
function searchList(keyword) {
    var ids = ["19", "20", "21"], items = [], seen = {};
    for (var i = 0; i < ids.length; i++) {
        var body = "keyboard=" + encodeURIComponent(keyword) + "&show=title,text,keyboard,ftitle&classid=" + ids[i] + "&tempid=1&Submit=" + encodeURIComponent("搜索");
        try {
            var r = httpRequest(SITE + "/e/search/index.php", {
                method: "POST",
                headers: { "User-Agent": UA, "Referer": SITE + "/", "Content-Type": "application/x-www-form-urlencoded" },
                body: body
            });
            var html = r && r.body ? String(r.body) : "";
            var part = collectItems(html, seen);
            for (var k = 0; k < part.length; k++) items.push(part[k]);
        } catch (e) {}
    }
    return items;
}

// ============ HOME / MENU ============
var HOME = [
    { slug: "/listinfo-19-0.html", title: "里番 (R18)" },
    { slug: "/listinfo-20-0.html", title: "3D" },
    { slug: "/listinfo-21-0.html", title: "同人 (Doujin)" }
];

function getManifest() {
    return JSON.stringify({
        "id": "niacg",
        "name": "NiaCG [XXX]",
        "version": "1.0.0",
        "author": "alokillgtv",
        "info": "Hentai từ pháp sư trung hoa.",
        "baseUrl": SITE,
        "referrer": SITE + "/",
        "imageReferer": SITE + "/",
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/niacg.png",
        "isEnabled": true,
        "isAdult": true,
        "adblock": true,
        "type": "MOVIE",
        "layoutType": "VERTICAL",
        "subtitleCat": false,
        "debug": true,
        "playerType": "exoplayer"
    });
}
function getHomeSections() {
    var out = [];
    for (var i = 0; i < HOME.length; i++) {
        out.push({ slug: HOME[i].slug, title: HOME[i].title, type: (i === HOME.length - 1 ? "Grid" : "Horizontal") });
    }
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
    try {
        var f = JSON.parse(filtersJson || "{}");
        page = parseInt(f.page, 10) || 1;
        if (f.category) {
            if (Array.isArray(f.category) && f.category.length) slug = f.category[0].slug;
            else if (typeof f.category === "string") slug = f.category;
        }
    } catch (e) {}
    var path = String(slug || HOME[0].slug);
    if (path.charAt(0) !== "/") path = "/" + path;
    return "https://example.com?linkfetch=" + encodeURI(path + "|__page=" + page);
}
function parseListResponse(html, apiUrl) {
    try {
        var m = String(apiUrl || "").match(/linkfetch=([\s\S]+)/i);
        if (!m) throw new Error("Thiếu linkfetch");
        var raw = decodeURIComponent(m[1]);
        var pm = raw.match(/\|__page=(\d+)$/);
        var page = pm ? parseInt(pm[1], 10) : 1;
        var path = pm ? raw.slice(0, raw.length - pm[0].length) : raw;
        var cur = page > 1 ? absoluteUrl(path.replace(/\/+$/, "").replace(/-(\d+)\.html$/, "-" + page + ".html")) : absoluteUrl(path);
        var result = fetchListing(cur);
        if (result.error) throw new Error(result.error);
        var items = [];
        for (var i = 0; i < result.items.length; i++) {
            var it = result.items[i];
            items.push({
                "id": it.link, "title": it.name,
                "posterUrl": it.cover, "backdropUrl": it.cover,
                "description": "", "quality": "HD", "episode_current": it.tag || "Video",
                "year": "", "lang": "",
                "datasend": JSON.stringify({ url: it.link })
            });
        }
        log("[niacg] page=" + page + " items=" + items.length + " next=" + (result.next || "-"));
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
        var keyword = km ? decodeURIComponent(km[1]) : "";
        if (!keyword) return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
        var found = searchList(keyword), out = [];
        for (var i = 0; i < found.length; i++) {
            out.push({ id: found[i].link, title: found[i].name, posterUrl: found[i].cover, backdropUrl: found[i].cover, description: "", quality: "HD", episode_current: found[i].tag || "Video", year: "", lang: "", datasend: JSON.stringify({ url: found[i].link }) });
        }
        return JSON.stringify({ items: out, pagination: { currentPage: 1, totalPages: 1 } });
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
    return absoluteUrl(url);
}

function playerScript(html) {
    var out = "";
    var re = /<script[^>]*>([\s\S]*?)<\/script>/gi, m;
    while ((m = re.exec(html)) !== null) {
        if (m[1].indexOf("DPlayer") !== -1) out += m[1] + "\n";
    }
    return out;
}
function extractQualities(html) {
    var ps = playerScript(html), out = [], seen = {};
    var re = /\{\s*name:\s*['"]([^'"]*)['"]\s*,\s*url:\s*['"]([^'"]+)['"]/g, m;
    while ((m = re.exec(ps)) !== null) {
        var u = absoluteUrl(m[2]);
        if (!seen[u]) { seen[u] = 1; out.push({ name: m[1] || "Nguồn", url: u }); }
    }
    if (!out.length) {
        var re2 = /url:\s*['"]([^'"]+\.(?:mp4|m3u8)[^'"]*)['"]/gi;
        while ((m = re2.exec(ps)) !== null) {
            var u2 = absoluteUrl(m[1]);
            if (!seen[u2]) { seen[u2] = 1; out.push({ name: "Mặc định", url: u2 }); }
        }
    }
    return out;
}
function extractEpisodes(html) {
    var out = [], seen = {};
    var re = /<a[^>]+href="(\/(?:moehome|showinfo)-(?:19|20|21)-[0-9]+(?:-[0-9]+)?\.html)"[^>]*>([\s\S]*?)<\/a>/gi, m;
    // Chỉ lấy link nằm trong .episode — tìm khối episode
    var epBlock = "";
    var em = html.match(/class="episode"[\s\S]*?<\/ul>/i);
    if (em) epBlock = em[0];
    var scan = epBlock || html;
    var re2 = /<a[^>]+href="(\/(?:moehome|showinfo)-(?:19|20|21)-[0-9]+(?:-[0-9]+)?\.html)"[^>]*>([\s\S]*?)<\/a>/gi, mm;
    while ((mm = re2.exec(scan)) !== null) {
        var link = absoluteUrl(mm[1]);
        if (seen[link]) continue;
        var name = stripTags(mm[2]);
        if (!name) { var im = mm[2].match(/<img[^>]*\balt="([^"]*)"/i); if (im) name = decodeHtml(im[1]); }
        name = decodeHtml(name).replace(/\s+/g, " ").trim();
        if (!name) continue;
        seen[link] = 1;
        out.push({ name: name, url: link });
    }
    return out;
}

function parseMovieDetail(html, apiUrlFull, datasend) {
    try {
        var url = getUrlDetail(apiUrlFull, datasend);
        if (!html) html = httpGet(url);
        var title = "";
        var tM = html.match(/class="big-title-truncate"[^>]*>([\s\S]*?)<\//i);
        if (tM) title = stripTags(tM[1]);
        if (!title) title = stripTags((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || "");
        title = decodeHtml(title).replace(/\s+/g, " ").trim();

        var ps = playerScript(html);
        var cover = "";
        var cm = ps.match(/pic:\s*['"]([^'"]+)['"]/);
        if (cm) cover = absoluteUrl(cm[1]);
        var desc = decodeHtml((html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"]*)["']/i) || [])[1] || "");

        var eps = extractEpisodes(html);
        var list = [];
        if (eps.length) {
            // đảo để tập mới nhất lên đầu (như vbook chapters.reverse)
            for (var i = eps.length - 1; i >= 0; i--) {
                var e = eps[i];
                list.push({ id: e.url, slug: "ep-" + (eps.length - i), name: e.name, thumb: cover, datasend: JSON.stringify({ url: e.url, pageUrl: url }) });
            }
        } else {
            list.push({ id: url, slug: "full", name: "Xem phim", thumb: cover, datasend: JSON.stringify({ url: url, pageUrl: url }) });
        }

        return JSON.stringify({
            "id": url,
            "title": title || "NiaCG",
            "posterUrl": cover,
            "backdropUrl": cover,
            "description": desc,
            "quality": "HD",
            "year": "",
            "type": "tv",
            "episode_current": eps.length ? (eps.length + " tập") : "1 tập",
            "servers": [{ "name": "NiaCG", "episodes": list }]
        });
    } catch (e) {
        log("parseMovieDetail: " + e);
        return JSON.stringify({ "id": apiUrlFull, "title": "Lỗi", "description": String(e), "servers": [] });
    }
}

// ============ STREAM ============
function resolveStream(html, pageUrl) {
    var qs = extractQualities(html);
    if (qs.length) return qs[0].url;
    return "";
}
function streamResult(stream) {
    if (!stream || !/^https?:\/\//i.test(stream)) throw new Error("Không có nguồn phát");
    var mime = stream.indexOf(".m3u8") !== -1 ? "application/x-mpegURL" : (stream.indexOf(".mp4") !== -1 ? "video/mp4" : "application/x-mpegURL");
    return JSON.stringify({
        url: stream,
        mimeType: mime,
        isEmbed: false,
        headers: { "User-Agent": UA, "Referer": SITE + "/" },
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
    var pageUrl = d.url || apiUrlFull;
    if (!html) html = httpGet(absoluteUrl(pageUrl));
    var stream = resolveStream(html, pageUrl);
    return streamResult(stream);
}
function getStreamLink(episodeId, datasend) {
    var d = dsPub(datasend);
    var pageUrl = d.url || episodeId;
    if (/^https?:\/\//i.test(episodeId) && (episodeId.indexOf(".m3u8") !== -1 || episodeId.indexOf(".mp4") !== -1)) return streamResult(episodeId);
    var html = httpGet(absoluteUrl(pageUrl));
    return streamResult(resolveStream(html, pageUrl));
}
function parseMovieDetailResponse(html, apiUrlFull, datasend) { return parseMovieDetail(html, apiUrlFull, datasend); }
function parseEmbedResponse() { return "{}"; }

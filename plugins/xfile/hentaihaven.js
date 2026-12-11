var BASEURL = "https://hentaihaven.xxx";
var BASEAPI = BASEURL + "/api/manga/";
var IMGBASE = "https://img.hentaihaven.xxx/";
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";
var HH_FORCE_WEBVIEW = false;
var HH_CLOUDSTREAM_MODE = true;
var HH_GENRES = {
    "3d-hentai": [2245, "3D Hentai"],
    "ahegao": [11709, "Ahegao"],
    "anal": [222, "Anal"],
    "bbw": [2433, "BBW"],
    "bdsm": [133, "BDSM"],
    "big-boobs": [11713, "Big Boobs"],
    "big-breasts": [11719, "Big Breasts"],
    "big-tits": [11730, "Big Tits"],
    "blow-job": [11711, "Blow Job"],
    "blowjob": [11720, "Blowjob"],
    "censored": [11712, "Censored"],
    "cheating": [11729, "Cheating"],
    "comedy": [11725, "Comedy"],
    "corruption": [11726, "Corruption"],
    "creampie": [11710, "Creampie"],
    "ecchi": [2594, "Ecchi"],
    "elf": [11734, "Elf"],
    "erotic-game": [11738, "Erotic Game"],
    "exhibitionism": [11718, "Exhibitionism"],
    "fantasy": [11716, "Fantasy"],
    "femboy": [2673, "FemBoy"],
    "femdom": [2676, "Femdom"],
    "furry": [165, "Furry"],
    "futanari": [229, "Futanari"],
    "gender-bender-hentai": [2582, "Gender Bender Hentai"],
    "group-sex": [11740, "Group Sex"],
    "gyaru": [11736, "Gyaru"],
    "harem": [105, "Harem"],
    "hd": [11721, "HD"],
    "hentai": [11724, "Hentai"],
    "hentai-school": [815, "Hentai School"],
    "horror": [1606, "Horror"],
    "housewife": [11743, "Housewife"],
    "impregnation": [11735, "Impregnation"],
    "incest": [64, "Incest Hentai"],
    "masturbation": [11715, "Masturbation"],
    "milf": [208, "Milf"],
    "mind-break": [11733, "Mind break"],
    "mind-control": [11746, "Mind control"],
    "monster": [290, "Monster"],
    "monster-girl": [11741, "Monster girl"],
    "netorare": [11744, "Netorare"],
    "ntr": [11728, "Ntr"],
    "nudity": [11717, "Nudity"],
    "office-lady": [11727, "Office lady"],
    "paizuri": [11722, "Paizuri"],
    "public-sex": [12179, "Public sex"],
    "romance": [103, "Romance"],
    "school": [11714, "School"],
    "schoolgirl": [11732, "Schoolgirl"],
    "sex": [12178, "Sex"],
    "sex-toys": [11731, "Sex Toys"],
    "softcore": [2627, "Softcore"],
    "teasing": [11737, "Teasing"],
    "teen-hentai": [66, "Teen Hentai"],
    "tentacle": [244, "Tentacle"],
    "threesome": [11742, "Threesome"],
    "tsundere": [106, "Tsundere"],
    "umemaro-3d": [2605, "Umemaro 3D"],
    "uncensored": [107, "Uncensored Hentai"],
    "virgin": [11745, "Virgin"],
    "yaoi": [104, "Yaoi"],
    "young": [67, "Young Hentai"],
    "yuri": [102, "Yuri"]
};

function hhLog(msg) {
    try { console.log("[HentaiHaven] " + msg); } catch (e) {}
}

// Gắn pipe header để OkHttp/viaProxy gửi kèm User-Agent/Referer/Origin khi tải hộ
// (Cloudflare của hentaihaven trả 403 nếu thiếu UA).
function hhPipe(url) {
    var u = String(url || "");
    if (!u || u.indexOf("http") !== 0) return u;
    return u + "|User-Agent=" + encodeURIComponent(UA) +
        "&Accept=" + encodeURIComponent("application/json, text/html;q=0.9, */*;q=0.8") +
        "&Referer=" + encodeURIComponent(BASEURL + "/") +
        "&Origin=" + encodeURIComponent(BASEURL);
}

function getManifest() {
    return JSON.stringify({
        "id": "hentaihaven",
        "name": "HentaiHaven (XXX)",
        "version": "1.3.3",
        "description": "Danh mục, tìm kiếm và phát HLS từ hentaihaven.xxx",
        "author": "Alokillgtv",
        "baseUrl": BASEURL,
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/hentaihaven.png",
        "referrer": BASEURL + "/",
        "isEnabled": true,
        "isAdult": true,
        "adblock": true,
        "type": "MOVIE",
        "layoutType": "Horizontal",
        "subtitleCat": false,
        "debug": true,
        "playerType": HH_FORCE_WEBVIEW ? "embed" : "auto",
        "headers": {
            "User-Agent": UA,
            "Referer": BASEURL + "/",
            "Origin": BASEURL
        }
    });
}

function getHomeSections() {
    return JSON.stringify([
        { "slug": "updated", "title": "Mới Cập Nhật", "type": "Horizontal" },
        { "slug": "trending", "title": "Phổ Biến Tháng", "type": "Horizontal" },
         { "slug": "newest", "title": "Mới Nhất", "type": "Grid" },
    ]);
}

function getPrimaryCategories() {
    var out = [
        { "name": "Mới Nhất", "slug": "newest" },
        { "name": "Phổ Biến", "slug": "trending" }
    ];
    for (var k in HH_GENRES) {
        if (Object.prototype.hasOwnProperty.call(HH_GENRES, k)) {
            out.push({ "name": HH_GENRES[k][1], "slug": k });
        }
    }
    return JSON.stringify(out);
}

function hhPage(filtersJson) {    try {
        var f = JSON.parse(filtersJson || "{}");
        return parseInt(f.page, 10) || 1;
    } catch (e) {
        return 1;
    }
}

function hhQueryInt(url, key) {
    try {
        var m = String(url || "").match(new RegExp("[?&]" + key + "=(\\d+)", "i"));
        return m ? parseInt(m[1], 10) : 0;
    } catch (e) {
        return 0;
    }
}

function hhRawUrlList(slug, filtersJson) {
    var s = String(slug || "").trim();
    var page = hhPage(filtersJson);
    hhLog("getUrlList slug=" + s + " page=" + page);
    if (/^https?:\/\//i.test(s)) return s;
    if (s.indexOf("search:") === 0) {
        return BASEAPI + "?search=" + encodeURIComponent(s.substring(7).slice(0, 100)) + "&per_page=20&page=" + page;
    }
    if (s === "trending") {
        return BASEAPI + "?trending_period=monthly&per_page=20&page=" + page;
    }
    if (s === "updated") {
        return BASEAPI + "?orderby=modified&order=desc&per_page=20&page=" + page;
    }
    if (s === "newest" || !s) {
        return BASEAPI + "?orderby=date&order=desc&per_page=20&page=" + page;
    }
    var gid = 0;
    if (Object.prototype.hasOwnProperty.call(HH_GENRES, s)) gid = HH_GENRES[s][0];
    var gm = s.match(/^genre[:\-](\d+)$/i);
    if (gm) gid = parseInt(gm[1], 10) || 0;
    if (/^\d+$/.test(s)) gid = parseInt(s, 10) || 0;
    if (gid) {
        return BASEAPI + "?genre=" + gid + "&orderby=date&order=desc&per_page=20&page=" + page;
    }
    return BASEAPI + "?orderby=date&order=desc&per_page=20&page=" + page;
}

function hhRawUrlSearch(keyword, filtersJson) {
    var page = hhPage(filtersJson);
    return BASEAPI + "?search=" + encodeURIComponent(String(keyword || "").slice(0, 100)) + "&per_page=20&page=" + page;
}

function hhRawUrlDetail(slug, datasend) {
    var s = String(slug || "").trim();
    if (/^https?:\/\//i.test(s)) return s;
    var d = String(datasend || "").trim();
    if (!s) {
        if (/^https?:\/\//i.test(d)) return d;
        s = d;
    }
    if (/^[a-z0-9-]{1,240}$/i.test(s)) return BASEURL + "/watch/" + s + "/";
    return s;
}

function getFilterConfig() {
    var list = JSON.parse(getPrimaryCategories());
    return JSON.stringify({ "category": list });
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

function hhDecode(s) {
    return String(s || "")
        .replace(/&#x([0-9a-f]+);/gi, function (_, h) { return hhChar(parseInt(h, 16)); })
        .replace(/&#(\d+);/g, function (_, d) { return hhChar(parseInt(d, 10)); })
        .replace(/&quot;/gi, '"')
        .replace(/&apos;/gi, "'")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&");
}

function hhChar(code) {
    try { return String.fromCharCode(code); } catch (e) { return ""; }
}

function hhClean(s) {
    return hhDecode(String(s || "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

function hhRendered(v) {
    if (v == null) return "";
    if (typeof v === "string") return v;
    if (typeof v === "object" && v.rendered != null) return String(v.rendered);
    return String(v);
}

function hhApiJson(html) {
    try {
        return JSON.parse(String(html || ""));
    } catch (e) {
        return null;
    }
}

/* Tải hộ qua Cloudflare worker /p?d= (dùng khi domain bị ISP chặn hoặc trả trang challenge HTML). */
function hhProxyFetch(targetUrl) {
    try {
        if (typeof httpRequest !== "function" || typeof BASE64 === "undefined") return "";
        var payload = JSON.stringify({
            url: targetUrl,
            method: "GET",
            via: "auto",
            headers: {
                "Accept": "application/json",
                "User-Agent": UA,
                "Referer": BASEURL + "/",
                "Origin": BASEURL
            }
        });
        var d = BASE64.encode(payload).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
        var r = httpRequest("https://tester.alokillgtv03.workers.dev/p?d=" + d, { method: "GET" });
        var body = (r && r.body) ? String(r.body) : "";
        if (body && body.indexOf('"data"') > -1) return body;
        return "";
    } catch (e) { return ""; }
}

function hhApiRows(html) {
    var d = hhApiJson(html);
    if (Array.isArray(d)) return d;
    return (d && Array.isArray(d.data)) ? d.data : [];
}

function hhCover(row) {
    var p = row && row.meta && row.meta.vraven_remote_thumbnail ? String(row.meta.vraven_remote_thumbnail) : "";
    if (!p) return "";
    if (/^https?:\/\//i.test(p)) return p;
    if (p.indexOf("//") === 0) return "https:" + p;
    return IMGBASE + p.replace(/^\/+/, "");
}

function parseListResponse(html, apiUrl) {
    var data = hhApiJson(html);
    if (!data) {
        hhLog("list body không phải JSON (bị chặn/challenge?) → thử worker proxy");
        var via = hhProxyFetch(apiUrl);
        if (via) { html = via; data = hhApiJson(html); }
    }
    if (data && Array.isArray(data.items)) return JSON.stringify(data);

    var rows = hhApiRows(html);
    var page = hhQueryInt(apiUrl, "page") || 1;
    var items = [];
    for (var i = 0; i < rows.length; i++) {
        var row = rows[i] || {};
        var slug = String(row.slug || "").trim();
        if (!/^[a-z0-9-]{1,240}$/i.test(slug)) continue;
        var title = hhClean(hhRendered(row.title));
        if (!title) continue;
        var cover = hhCover(row);
        items.push({
            "id": slug,
            "title": title,
            "posterUrl": cover,
            "backdropUrl": cover,
            "description": hhClean(hhRendered(row.excerpt)),
            "quality": "HD",
            "episode_current": "Full",
            "lang": "",
            "year": ""
        });
    }
    var totalPages = data ? (parseInt(data.totalPages, 10) || 0) : 0;
    if (!totalPages) totalPages = rows.length >= 20 ? page + 1 : page;
    var totalItems = data ? (parseInt(data.total, 10) || 0) : 0;
    hhLog("list page=" + page + " items=" + items.length + " pages=" + totalPages);
    return JSON.stringify({
        "items": items,
        "pagination": {
            "currentPage": page,
            "totalPages": Math.max(page, totalPages),
            "totalItems": totalItems || items.length,
            "itemsPerPage": 20
        }
    });
}

function parseSearchResponse(html, apiUrl) {
    return parseListResponse(html, apiUrl);
}

function hhCleanUrl(v) {
    var s = String(v || "").trim();
    var i = s.indexOf("|");
    if (i >= 0) s = s.substring(0, i);
    return s;
}

function hhSlugFromUrl(u) {
    var s = String(u || "").trim();
    var m = s.match(/\/watch\/([a-z0-9-]{1,240})\/?/i);
    if (m) return m[1];
    if (/^[a-z0-9-]{1,240}$/i.test(s)) return s;
    return "";
}

function hhPageUrl(value, datasend) {
    var u = hhCleanUrl(value);
    if (/^https?:\/\//i.test(u)) return u;
    var d = hhCleanUrl(datasend);
    if (/^https?:\/\//i.test(d)) return d;
    if (/^[a-z0-9-]{1,240}$/i.test(u)) return BASEURL + "/watch/" + u + "/";
    return "";
}

function hhMeta(html, key) {
    var esc = String(key || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    var text = String(html || "");
    var re1 = new RegExp("<meta[^>]+(?:property|name)\\s*=\\s*[\\x22\\x27]" + esc + "[\\x22\\x27][^>]*content\\s*=\\s*[\\x22\\x27]([^\\x22\\x27]*)[\\x22\\x27]", "i");
    var m = text.match(re1);
    if (m) return hhDecode(m[1]);
    var re2 = new RegExp("<meta[^>]+content\\s*=\\s*[\\x22\\x27]([^\\x22\\x27]*)[\\x22\\x27][^>]*(?:property|name)\\s*=\\s*[\\x22\\x27]" + esc + "[\\x22\\x27]", "i");
    m = text.match(re2);
    return m ? hhDecode(m[1]) : "";
}

function hhTitle(html) {
    var m = String(html || "").match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    var t = m ? hhClean(m[1]) : "";
    if (!t) t = hhMeta(html, "og:title");
    return t;
}

function hhChapters(html, id, pageUrl) {
    var list = [];
    if (!id) return list;
    var esc = String(id).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    var re = new RegExp("href\\s*=\\s*[\\x22\\x27]([^\\x22\\x27]*?/watch/" + esc + "/episode-(\\d+)[^\\x22\\x27]*)[\\x22\\x27]", "gi");
    var seen = {};
    var m;
    while ((m = re.exec(String(html || "")))) {
        var num = parseInt(m[2], 10);
        if (!num || seen[num]) continue;
        var href = hhDecode(m[1]).replace(/\\\//g, "/");
        var abs = hhAbs(href, pageUrl);
        if (!abs) continue;
        seen[num] = true;
        list.push({
            "id": abs,
            "name": "Tập " + num,
            "slug": "episode-" + num,
            "num": num
        });
    }
    list.sort(function (a, b) { return a.num - b.num; });
    for (var i = 0; i < list.length; i++) delete list[i].num;
    return list;
}

function parseMovieDetail(html, apiUrl, datasend) {
    var pageUrl = hhPageUrl(apiUrl, datasend);
    var id = hhSlugFromUrl(pageUrl) || hhSlugFromUrl(datasend);
    var title = hhTitle(html) || id || "HentaiHaven";
    var cover = hhMeta(html, "og:image");
    var description = hhMeta(html, "og:description") || hhMeta(html, "description");
    var episodes = hhChapters(html, id, pageUrl);
    if (!episodes.length && pageUrl) {
        episodes.push({
            "id": pageUrl,
            "name": "Full",
            "slug": "full"
        });
    }
    if (cover) {
        for (var i = 0; i < episodes.length; i++) {
            
        }
    }
    hhLog("detail id=" + id + " episodes=" + episodes.length);
    return JSON.stringify({
        "id": id,
        "title": title,
        "originName": title,
        "posterUrl": cover,
        "backdropUrl": cover,
        "description": hhClean(description),
        "quality": "HD",
        "year": "",
        "rating": "",
        "status": episodes.length + " Tập",
        "episode_current": episodes.length + " Tập",
        "duration": "",
        "casts": "",
        "director": "",
        "country": "",
        "lang": "English",
        "servers": [
            { "name": "HentaiHaven", "episodes": episodes }
        ]
    });
}

function hhHeaders(referer) {
    return {
        "User-Agent": UA,
        "Referer": BASEURL + "/",
        "Origin": BASEURL
    };
}

function hhAbs(u, base) {
    var s = String(u || "").trim().replace(/\\\//g, "/").replace(/\\u0026/gi, "&").replace(/\\u0025/gi, "%").replace(/&amp;/g, "&");
    if (!s) return "";
    if (/^https?:\/\//i.test(s)) return s;
    if (s.indexOf("//") === 0) return "https:" + s;
    try { return new URL(s, base).href; } catch (e) {}
    var bm = String(base || "").match(/^(https?:\/\/[^\/]+)/i);
    var origin = bm ? bm[1] : BASEURL;
    if (s.charAt(0) === "/") return origin + s;
    var p = String(base || "").replace(/[?#].*$/, "");
    p = p.substring(0, p.lastIndexOf("/") + 1);
    return p + s;
}

function hhIsHls(u) {
    if (!/^https:\/\//i.test(String(u || ""))) return false;
    try {
        var p = new URL(u);
        return /\.m3u8$/i.test(p.pathname);
    } catch (e) {
        return /\.m3u8(\?|#|$)/i.test(String(u || ""));
    }
}

function hhWalk(node, out, depth) {
    if (!node || depth > 20) return;
    if (Array.isArray(node)) {
        for (var i = 0; i < node.length; i++) hhWalk(node[i], out, depth + 1);
        return;
    }
    if (typeof node !== "object") return;
    var t = node["@type"];
    var isVideo = t === "VideoObject" || (Array.isArray(t) && t.indexOf("VideoObject") >= 0);
    if (typeof node.contentUrl === "string") {
        out.all.push(node.contentUrl);
        if (isVideo) out.video.push(node.contentUrl);
    }
    for (var k in node) {
        if (!Object.prototype.hasOwnProperty.call(node, k)) continue;
        if (k === "contentUrl") continue;
        hhWalk(node[k], out, depth + 1);
    }
}

function hhParseLd(raw, out) {
    var text = hhDecode(String(raw || "").trim());
    var data = null;
    try {
        data = JSON.parse(text);
    } catch (e) {
        var re = /"contentUrl"\s*:\s*"([^"]*)"/gi;
        var m;
        while ((m = re.exec(text))) out.all.push(m[1].replace(/\\\//g, "/"));
        return;
    }
    hhWalk(data, out, 0);
}

function hhFindHls(html, base) {
    var out = { video: [], all: [] };
    var re = /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    var m;
    while ((m = re.exec(String(html || "")))) hhParseLd(m[1], out);

    var groups = [out.video.concat(out.all), out.video, out.all];
    for (var g = 0; g < groups.length; g++) {
        for (var i = 0; i < groups[g].length; i++) {
            var cand = hhAbs(groups[g][i], base);
            if (hhIsHls(cand)) return cand;
        }
    }

    var norm = String(html || "").replace(/\\\//g, "/").replace(/\\u0026/gi, "&").replace(/\\u0025/gi, "%");
    var rr = /https?:\/\/[^"'<>\\\s]+\.m3u8[^"'<>\\\s]*/gi;
    var seen = {};
    while ((m = rr.exec(norm))) {
        var u = hhDecode(m[0]);
        if (hhIsHls(u) && !seen[u]) {
            seen[u] = true;
            return u;
        }
    }
    return "";
}

function hhHttp(url, opts) {
    try {
        if (typeof httpRequest !== "function") return null;
        var res = httpRequest(url, opts || {});
        if (!res) return null;
        var body = res.body != null ? res.body : (typeof res === "string" ? res : "");
        if (typeof body !== "string" || !body) return null;
        return { status: parseInt(res.status, 10) || 0, body: body };
    } catch (e) {
        hhLog("http err " + e);
        return null;
    }
}

var HH_STREAM_PROXY = "https://streamfile.alokillgtv04.workers.dev/proxy";

var HH_SUB_LANGS = [
    ["vi", "Vietsub"],
    ["en", "English"],
    ["cn", "Chinese"]
];

function hhSubtitleBase(m3u8Url) {
    var m = String(m3u8Url || "").match(/^(.*\/)[^\/?#]+\.m3u8(?:[?#].*)?$/i);
    return m ? m[1] : "";
}

function hhSubtitleProxy(url, referer) {
    return HH_STREAM_PROXY
        + "?url=" + encodeURIComponent(url)
        + "&referer=" + encodeURIComponent(referer || BASEURL + "/")
        + "&origin=" + encodeURIComponent(BASEURL)
        + "&ua=" + encodeURIComponent(UA);
}

function hhBuildSubtitles(m3u8Url, referer) {
    var out = [];
    var base = hhSubtitleBase(m3u8Url);
    if (!base) return out;
    for (var i = 0; i < HH_SUB_LANGS.length; i++) {
        var code = HH_SUB_LANGS[i][0];
        var raw = base + "s/" + code + ".vtt";
        var target = raw;
        var res = hhHttp(raw, { method: "GET", headers: hhHeaders(referer) });
        if (!res || res.status >= 400 || !String(res.body || "").trim()) {
            hhLog("sub " + code + " thiếu (" + (res ? res.status : "no-res") + ")");
            continue;
        }
        if (HH_CLOUDSTREAM_MODE) target = hhSubtitleProxy(raw, referer);
        hhLog("sub " + code + " ok → " + target.slice(0, 120));
        out.push({
            "lang": HH_SUB_LANGS[i][1],
            "url": target,
            "mimeType": "text/vtt"
        });
    }
    return out;
}

function hhStream(url, referer) {
    return {
        "url": url,
        "mimeType": "application/x-mpegURL",
        "isEmbed": false,
        "headers": hhHeaders(referer),
        "subtitles": []
    };
}

function hhProxyUrl(url, referer) {
    var ref = referer || (BASEURL + "/");
    return HH_STREAM_PROXY
        + "?url=" + encodeURIComponent(url)
        + "&referer=" + encodeURIComponent(ref)
        + "&origin=" + encodeURIComponent(BASEURL)
        + "&ua=" + encodeURIComponent(UA);
}

function hhRewriteMaster(body, base, referer) {
    var lines = String(body || "").split(/\r?\n/);
    var out = [];
    for (var i = 0; i < lines.length; i++) {
        var line = lines[i];
        if (/^#EXT-X-MEDIA:/i.test(line)) {
            line = line.replace(/URI="([^"]+)"/i, function (m, u) {
                return "URI=\"" + hhProxyUrl(hhAbs(u, base), referer) + "\"";
            });
            out.push(line);
        } else if (line && line.charAt(0) !== "#") {
            out.push(hhProxyUrl(hhAbs(line, base), referer));
        } else {
            out.push(line);
        }
    }
    return out.join("\n");
}

function hhPlay(url, referer) {
    var stream = hhStream(url, referer);
    stream.subtitles = hhBuildSubtitles(url, referer);
    if (HH_CLOUDSTREAM_MODE) {
        hhLog("CloudStream mode: direct m3u8, subs=" + stream.subtitles.length);
        return stream;
    }
    var res = hhHttp(url, { method: "GET", headers: stream.headers });
    if (res && /^\s*#EXTM3U/i.test(res.body)) {
        stream.m3u8Content = hhRewriteMaster(res.body, url, referer);
        stream.baseUrl = url;
        hhLog("inline m3u8 len=" + res.body.length + " proxied=" + (stream.m3u8Content.length !== res.body.length));
    }
    return stream;
}

function getStreamLink(episodeId, datasend) {
    var pageUrl = hhPageUrl(episodeId, datasend);
    if (!pageUrl) return "";
    if (HH_FORCE_WEBVIEW) {
        return JSON.stringify({
            "url": pageUrl,
            "mimeType": "text/html",
            "isEmbed": false,
            "headers": hhHeaders(pageUrl)
        });
    }
    if (hhIsHls(pageUrl)) return JSON.stringify(hhPlay(pageUrl, pageUrl));

    var res = hhHttp(pageUrl, { method: "GET", headers: hhHeaders(pageUrl) });
    if (!res) return "";
    var url = hhFindHls(res.body, pageUrl);
    if (!url) return "";
    hhLog("getStreamLink ok " + url);
    return JSON.stringify(hhPlay(url, pageUrl));
}

function parseDetailResponse(html, fallbackUrl, datasend) {
    var pageUrl = hhPageUrl(fallbackUrl, datasend);
    hhLog("parseDetailResponse " + pageUrl);
    if (HH_FORCE_WEBVIEW) {
        return JSON.stringify({
            "url": pageUrl,
            "mimeType": "text/html",
            "isEmbed": false,
            "headers": hhHeaders(pageUrl),
            "subtitles": []
        });
    }
    var url = hhFindHls(html, pageUrl);
    if (url) {
        hhLog("HLS ok " + url);
        return JSON.stringify(hhPlay(url, pageUrl));
    }
    hhLog("Không tìm thấy m3u8, fallback WebView");
    return JSON.stringify({
        "url": pageUrl,
        "mimeType": "text/html",
        "isEmbed": true,
        "headers": hhHeaders(pageUrl),
        "subtitles": []
    });
}

// Marker: xác nhận plugin đã được engine QuickJS nạp (dùng để chẩn đoán "không có log").
hhLog("plugin loaded v1.3.2 (base=" + BASEURL + ")");

function getUrlList(slug, filtersJson) { return hhPipe(hhRawUrlList(slug, filtersJson)); }
function getUrlSearch(keyword, filtersJson) { return hhPipe(hhRawUrlSearch(keyword, filtersJson)); }
function getUrlDetail(slug, datasend) { return hhPipe(hhRawUrlDetail(slug, datasend)); }

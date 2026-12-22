
var SITE = "https://kanav.info";
var UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2_1 like Mac OS X)AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1";
var PLAY_REF = "https://kanav.ad/";
var DEBUG_ON = true;

// các tab thể loại (id trong đường dẫn macCMS) - tên đã dịch sang tiếng Việt
var TABS = [
    { slug: "1", title: "Phụ Đề Trung" },
    { slug: "2", title: "HQ Mã Nhật Hàn" },
    { slug: "3", title: "Không Mã Nhật Hàn" },
    { slug: "4", title: "AV Trung Quốc" },
    { slug: "30", title: "Quay Lén Tự Phát" },
    { slug: "31", title: "Hẹn Hò Bí Mật" },
    { slug: "32", title: "Livestream Ghi Hình" },
    { slug: "20", title: "Anime Series" }
];

function logIt(m) { if (DEBUG_ON) { try { log("[kanav] " + m); } catch (e) {} } }

// ---------- HTTP ----------
function httpGet(url, extra) {
    var h = {
        "User-Agent": UA,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8"
    };
    if (extra) { for (var k in extra) { h[k] = extra[k]; } }
    try {
        var r = httpRequest(url, { method: "GET", headers: h });
        return (r && r.body) ? String(r.body) : "";
    } catch (e) { logIt("httpGet err " + url + " : " + e); return ""; }
}

function abs(u) {
    if (!u) { return ""; }
    if (String(u).indexOf("http") === 0) { return u; }
    return SITE + (String(u).charAt(0) === "/" ? "" : "/") + u;
}

function clean(u) { return String(u || "").replace(/\|.*$/, ""); }

function pageOf(apiUrl) {
    var m = String(apiUrl || "").match(/\/page\/(\d+)/);
    return m ? (parseInt(m[1], 10) || 1) : 1;
}

function isChallenge(html) {
    var h = String(html || "");
    return h.indexOf("Just a moment") > -1 || h.indexOf("cf-browser-verification") > -1;
}

// dựng url danh sách theo id (macCMS): /index.php/vod/type/id/<id>/page/<n>.html
function listUrlById(id, page) {
    return SITE + "/index.php/vod/type/id/" + id + "/page/" + page + ".html";
}

// =============================================================================
// MANIFEST
// =============================================================================
function getManifest() {
    try {
        return JSON.stringify({
            "id": "kanav",
            "name": "KanAV [XXX]",
            "version": "1.1",
            "author": "alokillgtv",
            "info": "KanAV - Xem AV phụ đề tiếng Việt, HD miễn phí",
            "baseUrl": SITE,
            "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/kanav.png",
            "isEnabled": true,
            "isAdult": true,
            "adblock": false,
            "type": "VIDEO",
            "layoutType": "VERTICAL",
            "debug": true,
            "playerType": "exoplayer"
        });
    } catch (e) {
        return JSON.stringify({
            "id": "loiapp",
            "name": "Plugin bị lỗi cài đặt",
            "version": "1.0",
            "info": "Plugin đang bị lỗi: \n" + e,
            "baseUrl": SITE,
            "isEnabled": true,
            "type": "VIDEO",
            "playerType": "exoplayer"
        });
    }
}

// =============================================================================
// MENU
// =============================================================================
function getHomeSections() {
    var out = [
        { slug: "4", title: "AV Trung Quốc", type: "Grid" }
    ];
    return JSON.stringify(out);
}

function getPrimaryCategories() {
    var out = [];
    for (var i = 0; i < TABS.length; i++) {
        out.push({ name: TABS[i].title, slug: TABS[i].slug });
    }
    return JSON.stringify(out);
}

function getFilterConfig() {
    try {
        return JSON.stringify({ category: JSON.parse(getPrimaryCategories()) });
    } catch (e) {
        return JSON.stringify({ category: [] });
    }
}

// =============================================================================
// URL BUILDERS
// =============================================================================
function getUrlList(slug, filtersJson) {
    var page = 1;
    try { page = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1; } catch (e) {}
    var s = String(slug == null || slug === "" ? "1" : slug);
    if (s.indexOf("http") === 0) {
        return s;
    }
    return listUrlById(s.replace(/[^\d]/g, "") || "1", page);
}

function getUrlSearch(keyword, filtersJson) {
    var page = 1;
    try { page = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1; } catch (e) {}
    return SITE + "/index.php/vod/search/by/time_add/page/" + page + "/wd/" + encodeURIComponent(keyword || "") + ".html";
}

function getUrlDetail(slug, datasend) {
    if (slug && String(slug).indexOf("http") === 0) { return String(slug); }
    return abs(String(slug || ""));
}

function getUrlCategories() { return SITE; }

// =============================================================================
// LIST / SEARCH PARSER
// =============================================================================
function pushCard(items, href, title, cover, remark, duration, pubdate) {
    if (!href || !title) { return; }
    var meta = "";
    if (remark) { meta = remark; }
    if (duration) { meta = meta ? (meta + " • " + duration) : duration; }
    // ưu tiên ngày đăng nếu không có views/thời lượng
    if (!meta && pubdate) { meta = pubdate; }
    items.push({
        id: abs(href),
        title: title,
        posterUrl: abs(cover),
        backdropUrl: abs(cover),
        quality: "HD",
        episode_current: meta,
        datasend: JSON.stringify({ title: title, posterUrl: abs(cover) })
    });
}

// =============================================================================
// DỊCH TIẾNG TRUNG → TIẾNG VIỆT
//   - Worker dịch : https://trans.alokillgtv02.workers.dev
//   - Worker cache : https://transstore.alokillgtv03.workers.dev  (D1)
//   - Gửi tối đa 10 text/request, nối bằng "|||"
//   - Có cache D1 theo "category_page" để lần sau không gọi lại worker dịch
// =============================================================================
var TRANS_WORKER = "https://trans.alokillgtv02.workers.dev";
var CACHE_WORKER = "https://transstore.alokillgtv03.workers.dev";
var TRANS_SEP = "|||";
var TRANS_BATCH = 10;

function hasChinese(s) {
    return /[\u4e00-\u9fff]/.test(String(s || ""));
}

// Dịch 1 mảng text -> trả về mảng text đã dịch (đúng thứ tự)
function translateBatch(texts) {
    if (!texts || !texts.length) { return []; }
    var results = [];
    for (var start = 0; start < texts.length; start += TRANS_BATCH) {
        var chunk = texts.slice(start, start + TRANS_BATCH);
        var joined = chunk.join(TRANS_SEP);
        var translated = null;
        try {
            var reqUrl = TRANS_WORKER + "/?text=" + encodeURIComponent(joined) + "&sl=auto&tl=vi";
            var res = httpRequest(reqUrl, { method: "GET" });
            var body = (res && res.body) ? String(res.body) : "";
            var parts = body.split(/\s*\|\|\|\s*/);
            if (parts.length === chunk.length) {
                translated = parts;
            } else {
                logIt("dịch lệch số phần: " + parts.length + " vs " + chunk.length);
            }
        } catch (e) {
            logIt("dịch lỗi batch: " + e);
        }
        // lỗi -> giữ nguyên text gốc
        if (!translated) { translated = chunk.slice(); }
        for (var i = 0; i < translated.length; i++) { results.push(translated[i]); }
    }
    return results;
}

function transCacheKey(apiUrl) {
    var m = String(apiUrl || "").match(/\/id\/(\d+)\/page\/(\d+)/);
    if (m) { return "type-" + m[1] + "-p" + m[2]; }
    if (String(apiUrl || "").indexOf("/search/") > -1) {
        var k = String(apiUrl).match(/\/wd\/([^\/]+)/);
        if (k) { return "search-" + k[1]; }
    }
    return "other";
}

function fetchTransCache(key) {
    try {
        var res = httpRequest(CACHE_WORKER + "/trans-cache?key=" + encodeURIComponent(key), { method: "GET" });
        var data = JSON.parse((res && res.body) ? String(res.body) : "");
        if (data && data.ok && data.data) { return data.data; }
    } catch (e) { logIt("cache fetch err: " + e); }
    return {};
}

function saveTransCache(key, items) {
    if (!items || !items.length) { return; }
    try {
        httpRequest(CACHE_WORKER + "/trans-cache", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ key: key, items: items })
        });
    } catch (e) { logIt("cache save err: " + e); }
}

// Dịch tiêu đề + ghi chú (views/thời lượng) của items, dùng cache D1
function translateItems(items, apiUrl) {
    if (!items || !items.length) { return items; }
    var key = transCacheKey(apiUrl);
    var cache = fetchTransCache(key);

    var need = [];
    var hit = 0;
    for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var c = cache[it.id];
        if (c && c.t) {
            it.title = c.t;
            if (c.r && it.episode_current) { it.episode_current = c.r; }
            hit++;
        } else if (hasChinese(it.title) || hasChinese(it.episode_current)) {
            need.push(i);
        }
    }
    logIt("dịch: " + hit + " cache hit, " + need.length + " cần dịch");

    if (!need.length) { return items; }

    // gom text cần dịch: title và/hoặc episode_current
    var texts = [];
    var map = [];
    for (var k = 0; k < need.length; k++) {
        var idx = need[k];
        var it2 = items[idx];
        var e = { idx: idx, tIdx: -1, rIdx: -1 };
        if (hasChinese(it2.title)) { e.tIdx = texts.length; texts.push(it2.title); }
        if (hasChinese(it2.episode_current)) { e.rIdx = texts.length; texts.push(it2.episode_current); }
        if (e.tIdx >= 0 || e.rIdx >= 0) { map.push(e); }
    }
    if (!texts.length) { return items; }

    var translated = translateBatch(texts);

    // gán lại + gom item để lưu cache
    var newItems = [];
    for (var j = 0; j < map.length; j++) {
        var m = map[j];
        var item = items[m.idx];
        if (m.tIdx >= 0) { var nt = translated[m.tIdx]; if (nt && nt.trim()) { item.title = nt.trim(); } }
        if (m.rIdx >= 0) { var nr = translated[m.rIdx]; if (nr && nr.trim()) { item.episode_current = nr.trim(); } }
        newItems.push({ vid: item.id, t: item.title, r: item.episode_current || "" });
    }
    saveTransCache(key, newItems);
    return items;
}

function parseCards(html, apiUrl) {
    var items = [];
    try {
        if (isChallenge(html)) {
            logIt("Cloudflare challenge - thử mở WebView 1 lần để lấy cookie");
            return JSON.stringify({ items: [], pagination: { currentPage: pageOf(apiUrl), totalPages: pageOf(apiUrl), totalItems: 0, itemsPerPage: 24 } });
        }
        var $doc = _$(html);
        $doc.find(".post-list .col-md-3").each(function () {
            var videoItem = this.find(".video-item");
            var entryTitle = this.find(".entry-title");
            var vodUrl = entryTitle.find("a").attr("href");
            var vodPic = videoItem.find(".featured-content-image a img").attr("data-original") ||
                videoItem.find(".featured-content-image a img").attr("src");
            var vodName = (entryTitle.find("a").text() || "").trim();
            var remark = (videoItem.find("span.model-view-left").text() || "").trim();
            var duration = (videoItem.find("span.model-view").text() || "").trim();
            // pubdate = phần text của entry-title bỏ đi tên phim
            var fullText = (entryTitle.text() || "").trim();
            var pubdate = fullText.replace(vodName, "").trim();

            pushCard(items, vodUrl, vodName, vodPic, remark, duration, pubdate);
        });
    } catch (e) { logIt("parseCards err " + e); }

    // DỊCH tiêu đề tiếng Trung sang tiếng Việt (dùng cache D1)
    try { translateItems(items, apiUrl); } catch (e) { logIt("translateItems err " + e); }

    var cur = pageOf(apiUrl);
    return JSON.stringify({
        items: items,
        pagination: {
            currentPage: cur,
            totalPages: items.length > 0 ? (cur + 1) : cur,
            totalItems: items.length,
            itemsPerPage: 24
        }
    });
}

function parseListResponse(html, apiUrl) { return parseCards(html, apiUrl); }
function parseSearchResponse(html, apiUrl) { return parseCards(html, apiUrl); }

// =============================================================================
// BÓC player_aaaa -> url base64 -> decode
// =============================================================================
function extractPlayerJson(html) {
    var h = String(html || "");
    var idx = h.search(/player_aaaa\s*=\s*\{/);
    if (idx < 0) { return ""; }
    var start = h.indexOf("{", idx);
    var depth = 0, q = "", esc = false;
    for (var j = start; j < h.length; j++) {
        var c = h.charAt(j);
        if (q) {
            if (esc) { esc = false; }
            else if (c === "\\") { esc = true; }
            else if (c === q) { q = ""; }
        } else {
            if (c === '"' || c === "'") { q = c; }
            else if (c === "{") { depth++; }
            else if (c === "}") { depth--; if (depth === 0) { return h.slice(start, j + 1); } }
        }
    }
    return "";
}

function b64Decode(str) {
    try {
        if (typeof CryptoJS !== "undefined" && CryptoJS && CryptoJS.enc && CryptoJS.enc.Base64) {
            var out = CryptoJS.enc.Base64.parse(str).toString(CryptoJS.enc.Utf8);
            if (out) { return out; }
        }
    } catch (e) { logIt("CryptoJS b64 err " + e); }
    // fallback: base64 thuần (chỉ dùng khi không có CryptoJS)
    try {
        var bin = "";
        var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        var s = String(str).replace(/[^A-Za-z0-9+/]/g, "");
        for (var i = 0; i < s.length; i += 4) {
            var n1 = chars.indexOf(s.charAt(i));
            var n2 = chars.indexOf(s.charAt(i + 1));
            var n3 = chars.indexOf(s.charAt(i + 2));
            var n4 = chars.indexOf(s.charAt(i + 3));
            bin += String.fromCharCode((n1 << 2) | (n2 >> 4));
            if (n3 >= 0) { bin += String.fromCharCode(((n2 & 15) << 4) | (n3 >> 2)); }
            if (n4 >= 0) { bin += String.fromCharCode(((n3 & 3) << 6) | n4); }
        }
        return decodeURIComponent(escape(bin));
    } catch (e) { return ""; }
}

function unescapeEncape(s) {
    // giải mã escape kiểu JS (\uXXXX, \/) nếu có
    var out = String(s || "");
    try {
        out = out.replace(/\\u([0-9a-fA-F]{4})/g, function (m, c) {
            return String.fromCharCode(parseInt(c, 16));
        }).replace(/\\\//g, "/").replace(/\\'/g, "'").replace(/\\"/g, '"');
    } catch (e) {}
    return out;
}

function getPlayUrl(html) {
    var json = extractPlayerJson(html);
    if (!json) { return ""; }
    var obj;
    try { obj = JSON.parse(json); } catch (e) { logIt("player json parse err " + e); return ""; }
    var enc = obj.url;
    if (!enc) { return ""; }
    // encrypt=2 => base64; encrypt=1 => url thuần (escape kiểu JS)
    var url = "";
    if (obj.encrypt === 1) {
        url = unescapeEncape(enc);
    } else {
        url = b64Decode(enc);
        try { url = decodeURIComponent(url); } catch (e) {}
    }
    return url;
}

// =============================================================================
// DETAIL
// =============================================================================
function parseMovieDetail(html, url, datasend) {
    var meta = {};
    try { if (datasend) { meta = JSON.parse(datasend); } } catch (e) {}

    var title = meta.title || "";
    var poster = meta.posterUrl || "";
    var description = "";
    var pageUrl = clean(url);

    try {
        var $doc = _$(html);
        var ogt = $doc.find("meta[property='og:title']").attr("content");
        var ogi = $doc.find("meta[property='og:image']").attr("content");
        var ogd = $doc.find("meta[property='og:description']").attr("content");
        if (ogt) { title = ogt.replace(/\s*-\s*KanAV.*$/i, ""); }
        if (ogi) { poster = ogi; }
        if (ogd) { description = ogd; }
        if (!title) { title = ($doc.find(".video-title").text() || "").trim(); }
        if (!title) { title = ($doc.find("h1").first().text() || "").trim(); }
        if (!description) { description = ($doc.find("h1").first().text() || "").trim(); }
        if (!poster) {
            // ảnh đại diện: img có src/data-original trỏ về img.11yun / cdn (bỏ logo)
            $doc.find("img").each(function () {
                var s = this.attr("src") || this.attr("data-original") || "";
                if (!poster && /11yun|\.jpg|\.jpeg|\.png/i.test(s) && !/logo|icon|qrcode|upload\/site/i.test(s)) {
                    poster = s;
                }
            });
        }
    } catch (e) { logIt("parseMovieDetail err " + e); }

    if (!title) { title = "KanAV"; }

    // DỊCH tiêu đề + mô tả tiếng Trung sang tiếng Việt
    try {
        if (hasChinese(title)) { title = translateBatch([title])[0] || title; }
        if (hasChinese(description)) {
            // mô tả dài -> dịch, nhưng giới hạn để tránh gọi quá nặng
            description = translateBatch([description.slice(0, 300)])[0] || description;
        }
    } catch (e) { logIt("dịch detail err " + e); }

    var servers = [{
        name: "KanAV",
        episodes: [{ id: pageUrl, name: "Phát", slug: "full" }]
    }];

    return JSON.stringify({
        id: pageUrl,
        title: title,
        originName: title,
        posterUrl: poster,
        backdropUrl: poster,
        description: description,
        quality: "HD",
        year: "",
        status: "",
        category: "",
        servers: servers
    });
}

// =============================================================================
// STREAM — Virtual Local Proxy (vax.local)
//
// CDN cdn.11yun.space BẮT BUỘC Referer = https://kanav.ad/ :
//   .ts và cả .m3u8 đều 403 nếu Referer khác (kể cả https://kanav.info/).
// Trang play có <meta name="referrer" content="always"> nên WebView luôn gửi
// Referer = kanav.info -> không bao giờ tự tải được.
//
// => Dùng `https://vax.local/fetch?url=<enc>&referer=<enc>&ua=<enc>`.
//    Virtual Local Proxy của App sẽ:
//      1. tải master.m3u8 với Referer đúng,
//      2. TỰ ĐỘNG REWRITE từng dòng .ts (và sub-playlist, #EXT-X-KEY/MAP)
//         thành https://vax.local/fetch?url=<enc>&referer=<enc>
//      3. mọi request segment đều có đủ Referer/Origin/UA mà CDN đòi.
//    Nhờ đó ExoPlayer phát được toàn bộ 1661 file .ts.
// =============================================================================
// ============================================================================
// Bật fallback qua gateway khi CDN chập chờn / IP bị chặn (403).
//   false -> https://vax.local/fetch?url=...&referer=...
//   true  -> https://vax.local/px?d=<base64url>  (tự chuyển sang gateway khi lỗi)
// CDN cdn.11yun.space đôi lúc timeout -> nên để true cho ổn định.
var VAX_FALLBACK = true;

function vaxUrl(target, referer, ua, useFallback) {
    var base = useFallback ? "https://vax.local/px?d=" : "https://vax.local/fetch?url=";
    if (useFallback) {
        var payload = { url: target, headers: { "Referer": referer, "User-Agent": ua }, fallback: true };
        var b64 = BASE64.encode(JSON.stringify(payload))
            .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
        return base + b64;
    }
    return base + encodeURIComponent(target)
        + "&referer=" + encodeURIComponent(referer)
        + "&origin=" + encodeURIComponent(String(referer).replace(/\/+$/, ""))
        + "&ua=" + encodeURIComponent(ua);
}

// =============================================================================
// PLAY
// =============================================================================
function parseDetailResponse(html, url, datasend) {
    try {
        var master = getPlayUrl(html).replace(/&amp;/g, "&");
        logIt("play => " + master);
        if (!master) { throw new Error("không bóc được player_aaaa"); }

        // đường dẫn qua vax.local: tự tải + tự rewrite toàn bộ .ts
        var stream = vaxUrl(master, PLAY_REF, UA, VAX_FALLBACK);

        return JSON.stringify({
            url: stream,
            mimeType: "application/x-mpegURL",
            isEmbed: false,
            headers: {
                "User-Agent": UA,
                "Referer": PLAY_REF,
                "Origin": PLAY_REF.replace(/\/+$/, "")
            },
            subtitles: []
        });
    } catch (e) {
        logIt("parseDetailResponse err " + e);
        return JSON.stringify({ url: "", isEmbed: false, headers: {}, subtitles: [] });
    }
}

// =============================================================================
// CÁC HÀM TÙY CHỌN
// =============================================================================
function parseCategoriesResponse(apiResponseJson) { return getPrimaryCategories(); }
function parseCountriesResponse() { return "[]"; }
function parseYearsResponse() { return "[]"; }
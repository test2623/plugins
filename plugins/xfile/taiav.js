var SITE = "https://taiav.com";
var CDN = "https://v15cdn.snmovie.com";
var UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1.1 Mobile/15E148 Safari/604.1";
var DEBUG_ON = true;

// Thể loại / tag (tên đã dịch sang tiếng Việt)
//   tip = "category" -> dùng tham số ?category=
//   tip = "tag"      -> dùng tham số ?tag=
var TABS = [
    { tip: "category", cls: "网红主播", title: "Streamer Nổi Tiếng" },
    { tip: "category", cls: "国产AV", title: "AV Trung Quốc" },
    { tip: "category", cls: "有码", title: "Có Mã" },
    { tip: "category", cls: "无码", title: "Không Mã" },
    { tip: "tag", cls: "Onlyfans", title: "OnlyFans" },
    { tip: "tag", cls: "Korean Bj", title: "BJ Hàn Quốc" },
    { tip: "tag", cls: "探花", title: "Hẹn Hò Bí Mật" }
];

function logIt(m) { if (DEBUG_ON) { try { log("[taiav] " + m); } catch (e) {} } }

// ---------- HTTP / JSON ----------
function httpGet(url) {
    try {
        var r = httpRequest(url, {
            method: "GET",
            headers: {
                "User-Agent": UA,
                "Accept": "application/json, text/plain, */*",
                "Accept-Language": "vi,en;q=0.8",
                "Origin": SITE,
                "Referer": SITE + "/"
            }
        });
        var st = r && r.status;
        var ok = r && r.isSuccessful;
        var body = (r && r.body) ? String(r.body) : "";
        logIt("HTTP " + st + " ok=" + ok + " len=" + body.length + " <- " + String(url).substring(0, 120));
        if (!body) {
            logIt("  !! body rỗng - có thể bị chặn / Cloudflare");
            try {
                if (r && r.headers) { logIt("  !! headers: " + JSON.stringify(r.headers).substring(0, 300)); }
            } catch (e) {}
        }
        return body;
    } catch (e) { logIt("httpGet err " + e); return ""; }
}

function getJson(url) {
    var body = httpGet(url);
    if (!body) { return null; }
    try {
        // bỏ chân BOM/HTML vô tình nếu server trả nhầm
        var t = body.replace(/^\uFEFF/, "");
        var p = t.indexOf("{"), b = t.indexOf("[");
        if (p > -1 && (b < 0 || p < b)) { t = t.substring(p); }
        else if (b > -1) { t = t.substring(b); }
        return JSON.parse(t);
    } catch (e) { logIt("JSON parse err: " + String(body).substring(0, 120)); return null; }
}

// nhận chuỗi hoặc object -> trả object/array đã parse
function asJson(x) {
    if (x == null) { return null; }
    if (Object.prototype.toString.call(x) === "[object Array]") { return x; }
    if (typeof x === "object") { return x; }
    var t = String(x).replace(/^\uFEFF/, "");
    var p = t.indexOf("{"), b = t.indexOf("[");
    if (b > -1 && (p < 0 || b < p)) { t = t.substring(b); }
    else if (p > -1) { t = t.substring(p); }
    try { return JSON.parse(t); } catch (e) { logIt("asJson err: " + t.substring(0, 100)); return null; }
}

function abs(u) {
    if (!u) { return ""; }
    if (String(u).indexOf("http") === 0) { return u; }
    return SITE + (String(u).charAt(0) === "/" ? "" : "/") + u;
}

function clean(u) { return String(u || "").replace(/\|.*$/, ""); }

function pageOf(apiUrl) {
    var m = String(apiUrl || "").match(/[?&]page=(\d+)/);
    return m ? (parseInt(m[1], 10) || 1) : 1;
}

// ⚠ KHÔNG được dùng "|" trong slug: app cắt chuỗi trước dấu "|" (ký tự reserved
//   dùng cho pipe/header) -> slug chỉ còn "category", mất thông tin.
//   Thay vào đó chỉ dùng tên class, rồi tra TABS để biết dùng category hay tag.
function makeSlug(tip, cls) { return cls; }

// =============================================================================
// DỊCH TIẾNG TRUNG → TIẾNG VIỆT  (giống huangguoai / kanav)
// =============================================================================
var TRANS_WORKER = "https://trans.alokillgtv02.workers.dev";
var CACHE_WORKER = "https://transstore.alokillgtv03.workers.dev";
var TRANS_SEP = "|||";
var TRANS_BATCH = 10;

function hasChinese(s) { return /[\u4e00-\u9fff]/.test(String(s || "")); }

function translateBatch(texts) {
    if (!texts || !texts.length) { return []; }
    var results = [];
    for (var start = 0; start < texts.length; start += TRANS_BATCH) {
        var chunk = texts.slice(start, start + TRANS_BATCH);
        var translated = null;
        try {
            var reqUrl = TRANS_WORKER + "/?text=" + encodeURIComponent(chunk.join(TRANS_SEP)) + "&sl=auto&tl=vi";
            var res = httpRequest(reqUrl, { method: "GET" });
            var parts = ((res && res.body) ? String(res.body) : "").split(/\s*\|\|\|\s*/);
            if (parts.length === chunk.length) { translated = parts; }
            else { logIt("dịch lệch: " + parts.length + "/" + chunk.length); }
        } catch (e) { logIt("dịch lỗi: " + e); }
        if (!translated) { translated = chunk.slice(); }
        for (var i = 0; i < translated.length; i++) { results.push(translated[i]); }
    }
    return results;
}

function transCacheKey(apiUrl) {
    var u = String(apiUrl || "");
    var k = u.match(/[?&]q=([^&]+)/);
    if (k) { return "srch-" + k[1]; }
    var c = u.match(/[?&]category=([^&]+)/);
    if (c) { return "cat-" + c[1]; }
    var t = u.match(/[?&]tag=([^&]+)/);
    if (t) { return "tag-" + t[1]; }
    return "other";
}

function fetchTransCache(key) {
    try {
        var res = httpRequest(CACHE_WORKER + "/trans-cache?key=" + encodeURIComponent(key), { method: "GET" });
        var data = JSON.parse((res && res.body) ? String(res.body) : "");
        if (data && data.ok && data.data) { return data.data; }
    } catch (e) { logIt("cache err: " + e); }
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

// chuyển tên hay bám theo phim
function betterName(e) {
    return e.enOriginalName || e.tcOriginalName || e.originalname || "";
}

function translateItems(items, apiUrl) {
    if (!items || !items.length) { logIt("dịch: bỏ qua (không có item)"); return items; }
    var key = transCacheKey(apiUrl);
    var cache = fetchTransCache(key);

    var need = [], hit = 0;
    for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var c = cache[it.id];
        if (c && c.t) {
            it.title = c.t;
            if (c.r && it.episode_current) { it.episode_current = c.r; }
            hit++;
        } else if (hasChinese(it.title) || hasChinese(it.episode_current)) { need.push(i); }
    }
    logIt("dịch: " + hit + " cache hit, " + need.length + " cần dịch (" + items.length + " item)");
    if (!need.length) { return items; }

    var texts = [], map = [];
    for (var k = 0; k < need.length; k++) {
        var it2 = items[need[k]];
        var e = { idx: need[k], t: -1, r: -1 };
        if (hasChinese(it2.title)) { e.t = texts.length; texts.push(it2.title); }
        if (hasChinese(it2.episode_current)) { e.r = texts.length; texts.push(it2.episode_current); }
        if (e.t >= 0 || e.r >= 0) { map.push(e); }
    }
    if (!texts.length) { return items; }

    var translated = translateBatch(texts);
    var newItems = [];
    for (var j = 0; j < map.length; j++) {
        var m = map[j], item = items[m.idx];
        if (m.t >= 0 && translated[m.t]) { item.title = String(translated[m.t]).trim(); }
        if (m.r >= 0 && translated[m.r]) { item.episode_current = String(translated[m.r]).trim(); }
        newItems.push({ vid: item.id, t: item.title, r: item.episode_current || "" });
    }
    saveTransCache(key, newItems);
    return items;
}

// =============================================================================
// MANIFEST
// =============================================================================
function getManifest() {
    try {
        return JSON.stringify({
            "id": "taiav",
            "name": "Taiav [XXX]",
            "version": "1.0.2",
            "author": "alokillgtv",
            "info": "Taiav - xem AV, tự động dịch tiếng Việt",
            "baseUrl": SITE,
            "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/taiav.png",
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
            "id": "loiapp", "name": "Plugin bị lỗi cài đặt", "version": "1.0",
            "info": "Plugin đang bị lỗi: \n" + e, "baseUrl": SITE,
            "isEnabled": true, "type": "VIDEO", "playerType": "exoplayer"
        });
    }
}

// =============================================================================
// MENU
// =============================================================================
function tabBySlug(slug) {
    var s = String(slug || "");
    for (var i = 0; i < TABS.length; i++) {
        if (TABS[i].cls === s) { return TABS[i]; }
    }
    return null;
}

// slug = tên class (vd "国产AV") -> tra TABS để biết dùng ?category= hay ?tag=
function parseSlug(slug) {
    var s = String(slug || "");
    var t = tabBySlug(s);
    if (t) { return { tip: t.tip, cls: t.cls }; }
    logIt("!! slug lạ: '" + s + "' (không có trong TABS) -> coi như category");
    return { tip: "category", cls: s || TABS[0].cls };
}

function getHomeSections() {
    var obj = { tip: "category", cls: "国产AV", title: "AV Trung Quốc" };
    var out = [{
            slug: makeSlug(obj.tip, obj.cls),
            title: obj.title,
            type: "Grid"
        }];
    return JSON.stringify(out);
}

function getPrimaryCategories() {
    var out = [];
    for (var i = 0; i < TABS.length; i++) {
        out.push({ name: TABS[i].title, slug: makeSlug(TABS[i].tip, TABS[i].cls) });
    }
    return JSON.stringify(out);
}

function getFilterConfig() {
    try { return JSON.stringify({ category: JSON.parse(getPrimaryCategories()) }); }
    catch (e) { return JSON.stringify({ category: [] }); }
}

// =============================================================================
// URL BUILDERS
// =============================================================================
function getUrlList(slug, filtersJson) {
    var page = 1;
    try { page = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1; } catch (e) {}
    var s = parseSlug(slug);
    var u = SITE + "/api/getcontents?page=" + page + "&size=12" +
        "&" + s.tip + "=" + encodeURIComponent(s.cls) + "&type=movie%2Ctv";
    logIt("getUrlList slug=" + slug + " page=" + page);
    logIt("  -> " + u);
    return u;
}

function getUrlSearch(keyword, filtersJson) {
    var page = 1;
    try { page = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1; } catch (e) {}
    var u = SITE + "/api/getcontents?page=" + page + "&size=48&q=" +
        encodeURIComponent(keyword || "") + "&type=movie%2Ctv";
    logIt("getUrlSearch kw=" + keyword + " page=" + page);
    logIt("  -> " + u);
    return u;
}

function getUrlDetail(slug, datasend) {
    var s = String(slug || "");
    if (s.indexOf("http") === 0) { logIt("getUrlDetail (http) -> " + s); return s; }
    var u = SITE + "/api/getmovie?type=1280&id=" + encodeURIComponent(s);
    logIt("getUrlDetail id=" + s);
    logIt("  -> " + u);
    return u;
}

function getUrlCategories() { return SITE; }

// =============================================================================
// LIST / SEARCH PARSER
// =============================================================================
function itemId(e) { return String(e._id || ""); }

function pushCard(items, e) {
    var id = itemId(e);
    if (!id) { return; }
    var cover = (e.poster2 && e.poster2.url) ? e.poster2.url : (e.poster || "");
    var remarks = "HD";
    if (e.duration) { remarks = "HD • " + e.duration; }
    items.push({
        id: id,
        title: betterName(e),
        posterUrl: abs(cover),
        backdropUrl: abs(cover),
        quality: "HD",
        episode_current: remarks,
        datasend: JSON.stringify({
            title: betterName(e),
            posterUrl: abs(cover),
            desc: e.description || "",
            year: e.year || "",
            rate: e.rate || "",
            tags: e.tags || [],
            category: e.category || "",
            createAt: e.createAt || ""
        })
    });
}

function parseCards(apiResponseJson, apiUrl) {
    var items = [];
    var raw = (typeof apiResponseJson === "string")
        ? apiResponseJson
        : JSON.stringify(apiResponseJson == null ? "" : apiResponseJson);

    logIt("=== parseListResponse ===");
    logIt("  apiUrl : " + String(apiUrl || "(rong)"));
    logIt("  raw len: " + raw.length);
    logIt("  raw    : " + raw.substring(0, 260).replace(/\s+/g, " "));

    var arr = asJson(apiResponseJson);
    if (Object.prototype.toString.call(arr) !== "[object Array]") {
        if (arr && Object.prototype.toString.call(arr.list) === "[object Array]") {
            arr = arr.list;
        } else {
            logIt("  !! KHONG phai mang JSON");
            // tự gọi lại để xem server có trả gì / có bị chặn không
            try {
                var probe = httpGet(clean(apiUrl));
                logIt("  !! probe len=" + probe.length + " type=" + typeof probe);
                logIt("  !! probe: " + probe.substring(0, 260).replace(/\s+/g, " "));
            } catch (e) { logIt("  !! probe lỗi: " + e); }
            return JSON.stringify({
                items: [],
                pagination: { currentPage: pageOf(apiUrl), totalPages: pageOf(apiUrl), totalItems: 0, itemsPerPage: 12 }
            });
        }
    }

    logIt("  so phim: " + arr.length);
    for (var i = 0; i < arr.length; i++) {
        try { pushCard(items, arr[i]); } catch (e) { logIt("  !! item " + i + " lỗi: " + e); }
    }
    logIt("  -> items hợp lệ: " + items.length);
    if (items.length) {
        logIt("  -> mẫu: id=" + items[0].id + " | " + String(items[0].title).substring(0, 50) +
              " | poster=" + String(items[0].posterUrl).substring(0, 60));
    }

    try { translateItems(items, apiUrl); } catch (e) { logIt("  !! dịch lỗi: " + e); }

    var cur = pageOf(apiUrl);
    return JSON.stringify({
        items: items,
        pagination: {
            currentPage: cur,
            totalPages: items.length > 0 ? (cur + 1) : cur,
            totalItems: items.length,
            itemsPerPage: 12
        }
    });
}

function parseListResponse(apiResponseJson, apiUrl) { return parseCards(apiResponseJson, apiUrl); }
function parseSearchResponse(apiResponseJson, apiUrl) { return parseCards(apiResponseJson, apiUrl); }

// =============================================================================
// DETAIL — lấy từ datasend (đã có sẵn khi bấm từ danh sách)
function parseMovieDetail(apiResponseJson, url, datasend) {
    var meta = {};
    try { if (datasend) { meta = JSON.parse(datasend); } } catch (e) {}

    // nếu có json trả về thì dùng luôn
    var o = asJson(apiResponseJson);
    if (o && typeof o === "object" && o._id) {
        meta = {
            title: betterName(o),
            posterUrl: abs((o.poster2 && o.poster2.url) ? o.poster2.url : o.poster),
            desc: o.description || "",
            year: o.year || "",
            rate: o.rate || "",
            tags: o.tags || [],
            category: o.category || "",
            createAt: o.createAt || ""
        };
    }

    var title = meta.title || "Taiav";
    var poster = meta.posterUrl || "";
    var desc = meta.desc || "";
    if (title.indexOf("/api/getcontents") > -1) { title = "Taiav"; }

    // dịch tiêu đề + mô tả + thể loại nếu còn tiếng Trung
    try {
        var batch = [];
        var tIdx = (hasChinese(title) ? batch.push(title) - 1 : -1);
        var dIdx = (hasChinese(desc) ? batch.push(desc.slice(0, 300)) - 1 : -1);
        var gIdx = [];
        var cats = [];
        if (meta.category) { cats.push(meta.category); }
        if (meta.tags) { for (var i = 0; i < meta.tags.length; i++) { cats.push(String(meta.tags[i])); } }
        for (var j = 0; j < cats.length; j++) {
            gIdx[j] = (hasChinese(cats[j]) ? batch.push(cats[j]) - 1 : -1);
        }
        if (batch.length) {
            var tr = translateBatch(batch);
            if (tIdx >= 0 && tr[tIdx]) { title = String(tr[tIdx]).trim(); }
            if (dIdx >= 0 && tr[dIdx]) { desc = String(tr[dIdx]).trim(); }
            for (var k = 0; k < gIdx.length; k++) {
                if (gIdx[k] >= 0 && tr[gIdx[k]]) { cats[k] = String(tr[gIdx[k]]).trim(); }
            }
        }
    } catch (e) { logIt("dịch detail err " + e); }

    var movieId = clean(url);
    var em = movieId;
    var mi = movieId.match(/[?&]id=([^&]+)/);
    if (mi) { em = decodeURIComponent(mi[1]); }
    var playUrl = SITE + "/api/getmovie?type=1280&id=" + encodeURIComponent(em);

    return JSON.stringify({
        id: em,
        title: title,
        originName: title,
        posterUrl: poster,
        backdropUrl: poster,
        description: desc,
        quality: "HD",
        year: String(meta.year || ""),
        status: "",
        category: cats.join(", "),
        servers: [{ name: "Taiav", episodes: [{ id: playUrl, name: "Phát", slug: "full" }] }]
    });
}

// =============================================================================
// PLAY — API getmovie -> m3u8
// =============================================================================
function parseDetailResponse(apiResponseJson, url, datasend) {
    try {
        var id = clean(url);
        var mi = id.match(/id=([^&]+)/);
        if (mi) { id = mi[1]; }

        var m3u8 = "";
        var o = asJson(apiResponseJson);
        if (o && typeof o === "object" && o.m3u8) {
            m3u8 = String(o.m3u8);
        } else if (!o) {
            // tự gọi API nếu app không truyền json
            var j = getJson(SITE + "/api/getmovie?type=1280&id=" + encodeURIComponent(id));
            if (j && j.m3u8) { m3u8 = String(j.m3u8); }
        }

        m3u8 = abs(m3u8);
        if (!m3u8) { throw new Error("không lấy được m3u8"); }
        logIt("play => " + m3u8);

        var mime = /\.m3u8/i.test(m3u8) ? "application/x-mpegURL" : "video/mp4";
        return JSON.stringify({
            url: m3u8,
            mimeType: mime,
            isEmbed: false,
            headers: {
                "User-Agent": UA,
                "Origin": SITE,
                "Referer": SITE + "/"
            },
            subtitles: []
        });
    } catch (e) {
        logIt("parseDetailResponse err " + e);
        return JSON.stringify({ url: "", isEmbed: false, headers: {}, subtitles: [] });
    }
}

// =============================================================================
// TÙY CHỌN
// =============================================================================
function parseCategoriesResponse(apiResponseJson) { return getPrimaryCategories(); }
function parseCountriesResponse() { return "[]"; }
function parseYearsResponse() { return "[]"; }
// ============================================================
// 黄果短剧 huangguoai.com — plugin
// ============================================================
var SITE = "https://huangguoai.com";
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
var WORKER_URL = "https://huangguoai.alokillgtv02.workers.dev";
var HEADERS = {
    "User-Agent": UA,
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "zh-CN,zh;q=0.9",
    "Referer": SITE + "/"
};

// log an toàn (native có thể cung cấp sẵn; nếu không thì dùng console/print)
if (typeof log !== "function") {
    var log = function (m) {
        try { if (typeof console !== "undefined" && console.log) console.log(m); else if (typeof print !== "undefined") print(m); } catch (e) {}
    };
}

// ============ CHUYÊN MỤC / MENU (path thật của site) ============
// Các mục dùng cho Home (Horizontal) — mục "Tất Cả Phim" (Grid) tách riêng ở cuối
var SECTIONS = [
    { slug: "/recommend",  name: "Đề Xuất" },
    { slug: "/original/",  name: "Hàng Gốc" },
    { slug: "/ranks/hot/", name: "Thịnh Hành" },
    { slug: "/ai-duanju/", name: "AI Người Lớn" },
    { slug: "/ai-manju/",  name: "Hoạt Hình AI" }
];

// Mục "Tất Cả Phim" — kho sâu nhất, dùng làm Grid cuối
var ALL_SLUG = "/newest";
var ALL_NAME = "Tất Cả Phim";

var TAGS = [
    { slug: "/tag/xiandai/",  name: "Hiện Đại" },
    { slug: "/tag/dushi/",    name: "Đô Thị" },
    { slug: "/tag/luanlun/",  name: "Loạn Luân" },
    { slug: "/tag/dananzhu/", name: "Đại Nam Chủ" },
    { slug: "/tag/shunv/",    name: "Thục Nữ" },
    { slug: "/tag/hougong/",  name: "Hậu Cung" },
    { slug: "/tag/lvmao/",    name: "Nón Xanh" },
    { slug: "/tag/muzi/",     name: "Mẹ Con" },
    { slug: "/tag/xitong/",   name: "Hệ Thống" },
    { slug: "/tag/xiaoyuan/", name: "Học Đường" },
    { slug: "/tag/gufeng/",   name: "Cổ Phong" },
    { slug: "/tag/zhichang/", name: "Công Sở" },
    { slug: "/tag/nixi/",     name: "Nghịch Tập" },
    { slug: "/tag/qihuan/",   name: "Kỳ Huyễn" },
    { slug: "/tag/tianchong/",name: "Ngọt Sủng" },
    { slug: "/tag/naodong/",  name: "Não Động" },
    { slug: "/tag/danvzhu/",  name: "Đại Nữ Chủ" },
    { slug: "/tag/chuanyue/", name: "Xuyên Không" },
    { slug: "/tag/ntr/",      name: "NTR" },
    { slug: "/tag/nianxia/",  name: "Niên Hạ" }
];

// ---------- Manifest ----------
function getManifest() {
    return JSON.stringify({
        "id": "huangguoai",
        "name": "Huangguo Ai [XXX]",
        "version": "1.4.3",
        "author": "alokillgtv",
        "info": "1.4.2: home theo chuẩn (Horizontal + 1 Grid cuối), menu gồm mục + tag, thể loại động từ /api/tags (dịch VI).",
        "baseUrl": SITE,
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/huangguoai.png",
        "isEnabled": true,
        "isAdult": true,
        "adblock": false,
        "type": "shortfilm",
        "orientation": "auto",
        "subtitleCat": false,
        "debug": true,
        "playerType": "exoplayer"
    });
}

// ---------- Folder list (thể loại) ----------
function catelist() {
    var items = [];
    for (var i = 0; i < SECTIONS.length; i++) {
        items.push({
            "id": SECTIONS[i].slug,
            "title": SECTIONS[i].name,
            "quality": "",
            "episode_current": "Mục",
            "posterUrl": "",
            "backdropUrl": "",
            "isFolder": true,
            "year": "",
            "lang": ""
        });
    }
    return JSON.stringify(items);
}

// ---------- Home sections (đúng quy ước README: Horizontal trên, 1 Grid cuối) ----------
function getHomeSections() {
    var out = [];
    for (var i = 0; i < SECTIONS.length; i++) {
        out.push({ "slug": SECTIONS[i].slug, "title": SECTIONS[i].name, "type": "Horizontal" });
    }
    // CHỈ 1 mục Grid, nhiều phim nhất, đặt CUỐI CÙNG
    out.push({ "slug": ALL_SLUG, "title": ALL_NAME, "type": "Grid" });
    return JSON.stringify(out);
}

// ---------- Menu thể loại (Sidebar/Drawer) ----------
function getPrimaryCategories() {
    var cats = [];
    for (var i = 0; i < SECTIONS.length; i++) {
        cats.push({ "name": SECTIONS[i].name, "slug": SECTIONS[i].slug });
    }
    cats.push({ "name": ALL_NAME, "slug": ALL_SLUG });
    // Thêm tag thể loại (tĩnh, đã kiểm tra thật)
    for (var j = 0; j < TAGS.length; j++) {
        cats.push({ "name": TAGS[j].name, "slug": TAGS[j].slug });
    }
    return JSON.stringify(cats);
}

// ---------- Thể loại động từ /api/tags ----------
function getUrlCategories() {
    return "https://example.com?linkfetch=" + encodeURI(SITE + "/api/tags");
}

function parseCategoriesResponse(html, apiUrl) {
    try {
        // native fetch URL "example.com?linkfetch=<api>" → lấy link thật rồi tự fetch JSON
        var raw = String(apiUrl || html || "");
        var body = "";
        var lf = raw.match(/linkfetch=([\s\S]+)/i);
        if (lf) {
            var realUrl = decodeURIComponent(lf[1]);
            var res = httpRequest(realUrl, { method: "GET", headers: {
                "Accept": "application/json, text/plain, */*",
                "User-Agent": UA,
                "Referer": SITE + "/"
            }});
            body = res && res.body ? String(res.body) : "";
        } else {
            body = String(html || "");
        }
        var json = JSON.parse(body);
        var data = json && json.data ? json.data : json;
        var groups = (data && data.categories) || [];
        // Gom tag, dịch tên sang tiếng Việt
        var list = [];
        var seen = {};
        for (var g = 0; g < groups.length; g++) {
            var tags = groups[g].tags || [];
            for (var t = 0; t < tags.length; t++) {
                var tg = tags[t] || {};
                var slug = String(tg.slug || "").trim();
                var name = String(tg.name || "").trim();
                if (!slug || !name) continue;
                var full = "/tag/" + slug + "/";
                if (seen[full]) continue;
                seen[full] = true;
                list.push({ slug: full, name: name });
            }
        }
        // Dịch theo lô; nếu worker lỗi thì giữ nguyên gốc
        var names = [];
        for (var r = 0; r < list.length; r++) names.push(list[r].name);
        var viNames = names;
        try { viNames = translateBatch(names); } catch (e) {}
        var out = [];
        for (var o = 0; o < list.length; o++) {
            out.push({ name: viNames[o] || list[o].name, slug: list[o].slug });
        }
        log("[categories] " + out.length + " tags");
        return JSON.stringify(out);
    } catch (e) {
        log("parseCategoriesResponse: " + e);
        return "[]";
    }
}

// ---------- Filter config (bộ lọc thể loại ở filter bar) ----------
function getFilterConfig() {
    var cats = [];
    for (var j = 0; j < TAGS.length; j++) {
        cats.push({ "slug": TAGS[j].slug, "name": TAGS[j].name });
    }
    return JSON.stringify({ category: cats });
}

// ============ HELPERS ============
function fix(u) {
    if (!u) return "";
    if (u.indexOf("//") === 0) return "https:" + u;
    if (u.indexOf("/") === 0) return SITE + u;
    return u;
}

function stripTags(s) {
    return String(s || "").replace(/<[^>]*>/g, "").trim();
}

function decodeHtml(s) {
    return String(s || "")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&#x27;/g, "'")
        .replace(/\\u0026/g, "&");
}

function getHtml(url, referer) {
    var headers = {};
    for (var k in HEADERS) headers[k] = HEADERS[k];
    if (referer) headers["Referer"] = referer;
    var res = httpRequest(url, { method: "GET", headers: headers });
    return res && res.body ? res.body : String(res || "");
}

// ============ BUILD URL ============
function normalizeSlug(slug) {
    var path = String(slug || SECTIONS[0].slug).trim();
    if (path.indexOf("http") === 0) {
        // đổi host về SITE hiện tại
        var m = path.match(/^https?:\/\/[^\/]+(\/.*)?$/i);
        path = m && m[1] ? m[1] : "/";
    }
    if (path.charAt(0) !== "/") path = "/" + path;
    return path;
}

function pageUrl(path, page) {
    path = normalizeSlug(path);
    page = parseInt(page, 10) || 1;
    if (page <= 1) return SITE + path;
    // tag list: /tag/<slug>/page/<n>/
    if (/^\/tag\/[^\/]+\/?$/.test(path)) {
        return SITE + path.replace(/\/+$/, "") + "/page/" + page + "/";
    }
    // các list khác: /<path>/<n>/
    return SITE + path.replace(/\/+$/, "") + "/" + page + "/";
}

function getUrlList(slug, filtersJson) {
    var page = 1;
    if (filtersJson) {
        try {
            var f = JSON.parse(
                filtersJson.replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
            );
            page = parseInt(f.page) || 1;
            if (f.category) {
                if (Array.isArray(f.category) && f.category.length > 0)
                    slug = f.category[0].slug;
                else if (typeof f.category === "string")
                    slug = f.category;
            }
        } catch (e) { log("getUrlList: " + e); }
    }

    var url = pageUrl(slug, page);
    log("[huangguoai] list url: " + url);
    return "https://example.com?linkfetch=" + encodeURI(url);
}

// ============ PARSE CARD ============
function extractMainHtml(html) {
    var mainStart = html.indexOf("</header>");
    if (mainStart === -1) mainStart = 0;
    var footerPos = html.lastIndexOf("<footer");
    if (footerPos === -1) footerPos = html.length;
    return html.substring(mainStart, footerPos);
}

// ============ EPISODE LABEL EXTRACT ============
// Input: block HTML của card
// Output: "19 Tập" | "Full"
function extractEpLabel(block) {
    // Ưu tiên data-ep-base (sạch, không kèm "1天前")
    var baseM = block.match(/hg-drama-card__episode[^>]*data-ep-base="([^"]+)"/);
    var text = "";
    if (baseM) {
        text = decodeHtml(baseM[1]);
    } else {
        // Fallback: lấy cả span, strip tags (loại <i>1天前</i>)
        var epM = block.match(/hg-drama-card__episode[^>]*>([\s\S]*?)<\/span>/);
        if (!epM) return "Full";
        text = stripTags(epM[1]);
    }

    text = String(text).trim();
    if (!text) return "Full";

    // Bỏ prefix thời gian: "1天前", "19小时前", "5分钟前", "3秒前"
    text = text.replace(/^\s*\d+\s*(?:天|小时|分钟|秒)前\s*/i, "").trim();

    // 更新至19集 → 19 Tập
    var m = text.match(/更新至\s*(\d+)\s*集/);
    if (m) return m[1] + " Tập";

    // 全21集 → 21 Tập
    m = text.match(/全\s*(\d+)\s*集/);
    if (m) return m[1] + " Tập";

    // 5集 → 5 Tập
    m = text.match(/(\d+)\s*集/);
    if (m) return m[1] + " Tập";

    // 更新至完结 / 已完结 → Full
    if (/完结|已完结/.test(text)) return "Full";

    return "Full";
}

// ============ PARSE GRID CARDS ============
// Bóc thẻ <div class="hg-drama-card">...</div> bằng regex thuần (không phụ thuộc miniJQ)
function episodesLabel(epText) {
    var t = decodeHtml(String(epText || "").trim());
    t = t.replace(/^\s*\d+\s*(?:天|小时|分钟|秒)前\s*/i, "").trim();
    if (!t) return "Full";
    var m = t.match(/更新至\s*(\d+)\s*集/);
    if (m) return m[1] + " Tập";
    m = t.match(/全\s*(\d+)\s*集/);
    if (m) return m[1] + " Tập";
    m = t.match(/(\d+)\s*集/);
    if (m) return m[1] + " Tập";
    if (/完结|已完结/.test(t)) return "Full";
    return t;
}

function parseGridCards(html) {
    if (!html) return [];
    var list = [];
    var seen = {};

    // Tách theo marker card; mỗi đoạn là nội dung 1 card (đến card kế tiếp)
    var parts = String(html).split('hg-drama-card"');
    for (var idx = 1; idx < parts.length; idx++) {
        var card = parts[idx];
        try {
            var hrefM = card.match(/<a class="hg-drama-card__cover-link" href="([^"]+)"/) ||
                        card.match(/hg-drama-card__title"><a href="([^"]+)"/);
            if (!hrefM) continue;
            var vidM = hrefM[1].match(/\/video\/(\d+)/);
            if (!vidM) continue;
            var vid = vidM[1];
            if (seen[vid]) continue;

            var altM = card.match(/<img[^>]*\balt="([^"]*)"/);
            var title = altM ? decodeHtml(altM[1]) : "";
            if (!title) {
                var tM = card.match(/hg-drama-card__title"><a[^>]*>([\s\S]*?)<\/a>/);
                if (tM) title = stripTags(tM[1]).replace(/全集在线观看/g, "").replace(/[《》]/g, "").trim();
            }
            title = decodeHtml(title).trim();
            if (!title) continue;

            var poster = "";
            var ds = card.match(/<img[^>]*\bdata-src="([^"]+)"/);
            if (ds) poster = decodeHtml(ds[1]);
            if (!poster) {
                var src = card.match(/<img[^>]*\bsrc="([^"]+)"/);
                if (src) poster = decodeHtml(src[1]);
            }
            if (poster && poster.indexOf("cover-placeholder") !== -1) poster = "";

            var epBase = "";
            var eb = card.match(/hg-drama-card__episode[^>]*\bdata-ep-base="([^"]*)"/);
            if (eb) epBase = decodeHtml(eb[1]);
            else {
                var esp = card.match(/<span class="hg-drama-card__episode[^"]*">([\s\S]*?)<\/span>/);
                if (esp) epBase = decodeHtml(stripTags(esp[1]));
            }
            var remarks = episodesLabel(epBase);

            seen[vid] = true;
            list.push({ vid: vid, title: title, poster: poster, remarks: remarks });
        } catch (e) {}
    }

    return list;
}
// ============ TRANSLATE HELPER ============
var TRANS_WORKER = "https://trans.alokillgtv02.workers.dev";   // Worker DỊCH
var CACHE_WORKER = "https://transstore.alokillgtv03.workers.dev";  // Worker D1 (bạn tạo riêng)
var TRANS_SEP    = "|||";
var TRANS_BATCH  = 10;   // mỗi request gửi tối đa 10 text

// Dịch 1 mảng text → trả về mảng text đã dịch (đúng thứ tự)
function translateBatch(texts) {
    if (!texts || !texts.length) return [];

    var results = [];

    for (var start = 0; start < texts.length; start += TRANS_BATCH) {
        var chunk = texts.slice(start, start + TRANS_BATCH);
        var joined = chunk.join(TRANS_SEP);
        var translated = null;

        try {
            var reqUrl = TRANS_WORKER + "/?text=" +
                encodeURIComponent(joined) + "&sl=auto&tl=vi";
            var res = httpRequest(reqUrl, { method: "GET" });
            var body = (res && res.body) ? String(res.body) : "";

            // Tách lại theo delimiter, trim khoảng trắng linh động
            var parts = body.split(/\s*\|\|\|\s*/);

            if (parts.length === chunk.length) {
                translated = parts;
            } else {
                log("[translate] Số phần không khớp: " +
                    parts.length + " vs " + chunk.length);
            }
        } catch (e) {
            log("[translate] Lỗi batch: " + e);
        }

        // Fallback: nếu batch fail hoặc tách sai → giữ nguyên text gốc
        if (!translated) {
            translated = chunk.slice();
        }

        for (var i = 0; i < translated.length; i++) {
            results.push(translated[i]);
        }
    }

    return results;
}

// ============ TRANSLATE + D1 CACHE ============

// Trích category key từ linkfetch — bỏ / đầu cuối + số page
function extractCategory(linkfetch) {
    try {
        var u = new URL(linkfetch);
        var p = u.pathname.replace(/^\/+|\/+$/g, "");
        p = p.replace(/\/\d+$/, "");
        return p.replace(/\//g, "-") || "home";
    } catch (e) { return "unknown"; }
}

// Lấy cache D1 theo category
function fetchTransCache(category) {
    try {
        var url = CACHE_WORKER + "/trans-cache?key=" + encodeURIComponent(category);
        var res = httpRequest(url, { method: "GET" });
        var body = (res && res.body) ? String(res.body) : "";
        var data = JSON.parse(body);
        if (data && data.ok && data.data) {
            log("[cache] hit " + data.count + " items cho '" + category + "'");
            return data.data;
        }
    } catch (e) {
        log("[cache] fetch err: " + e);
    }
    return {};
}

// Lưu cache D1
function saveTransCache(category, items) {
    if (!items || !items.length) return;
    try {
        var res = httpRequest(CACHE_WORKER + "/trans-cache", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ key: category, items: items })
        });
        var body = (res && res.body) ? String(res.body) : "";
        log("[cache] save: " + body);
    } catch (e) {
        log("[cache] save err: " + e);
    }
}

// Dịch cards có dùng D1 cache
function translateCards(cards, category) {
    if (!cards || !cards.length) return cards;

    // 1. Fetch cache D1
    var cache = fetchTransCache(category);

    // 2. Phân loại: hit cache / cần dịch
    var missingIdx = [];
    var hitCount = 0;

    for (var i = 0; i < cards.length; i++) {
        var cc = cards[i];
        var hit = cache[cc.vid];
        if (hit && hit.t) {
            cc.title = hit.t;
            if (hit.r) cc.remarks = hit.r;
            hitCount++;
        } else {
            missingIdx.push(i);
        }
    }

    log("[translate] " + hitCount + " cache hit, " +
        missingIdx.length + " cần dịch mới");

    if (!missingIdx.length) return cards;

    // 3. Gom text cần dịch
    var texts = [];
    var map = [];

    for (var k = 0; k < missingIdx.length; k++) {
        var ci = missingIdx[k];
        var c = cards[ci];
        var entry = { cardIdx: ci, titleIdx: -1, remarksIdx: -1 };

        if (c.title)   { entry.titleIdx   = texts.length; texts.push(c.title); }
        if (c.remarks) { entry.remarksIdx = texts.length; texts.push(c.remarks); }

        map.push(entry);
    }

    // 4. Dịch
    var translated = translateBatch(texts);

    // 5. Gán lại + gom item để save
    var newItems = [];

    for (var j = 0; j < map.length; j++) {
        var m = map[j];
        var card = cards[m.cardIdx];

        if (m.titleIdx   >= 0) card.title   = translated[m.titleIdx]   || card.title;
        if (m.remarksIdx >= 0) card.remarks = translated[m.remarksIdx] || card.remarks;

        newItems.push({
            vid: card.vid,
            t: card.title   || "",
            r: card.remarks || ""
        });
    }

    // 6. Lưu D1
    saveTransCache(category, newItems);

    return cards;
}
// ============ PARSE LIST RESPONSE ============
function currentPageFromUrl(u) {
    var m = String(u || "").match(/\/page\/(\d+)\/?/i) || String(u || "").match(/\/(\d+)\/?$/);
    return m ? (parseInt(m[1], 10) || 1) : 1;
}

function parseListResponse(html, url) {
    try {
        var m = url.match(/linkfetch=([\s\S]+)/i);
        if (!m) throw new Error("Thiếu linkfetch");
        var linkfetch = decodeURIComponent(m[1]);
        log("[huangguoai] list: " + linkfetch);

        var page = currentPageFromUrl(linkfetch);
        var rawHtml = getHtml(linkfetch);
        var cards = parseGridCards(rawHtml);

        log("[huangguoai] parsed " + cards.length + " cards (page " + page + ")");

        // ⭐ DỊCH TEXT TIẾNG TRUNG TRƯỚC KHI BUILD ITEMS
        var category = extractCategory(linkfetch);
        cards = translateCards(cards, category);

        var items = [];
        for (var i = 0; i < cards.length; i++) {
            var cc = cards[i];
            var poster = cc.poster ? (WORKER_URL + "/?url=" + encodeURIComponent(cc.poster)) : "";
            var epi = "";
            var lang = "";
            var type = "Video";
            if (cc.remarks && cc.remarks.match(/tập/i)) {
                type = "Playlist";
                if (cc.remarks.match(/điểm/i) || cc.remarks.match(/cập/i)) {
                    var mm = cc.remarks.match(/(\d+)\s*tập/i);
                    if (mm && mm[1]) epi = "Tập " + mm[1];
                    else epi = cc.remarks;
                    lang = cc.remarks;
                } else {
                    epi = cc.remarks;
                }
            } else {
                epi = cc.remarks || "";
            }
            items.push({
                "id": SITE + "/video/" + cc.vid + "/" + "|data:type=drama&vid=" + cc.vid,
                "title": cc.title,
                "quality": epi,
                "episode_current": type,
                "posterUrl": poster,
                "backdropUrl": poster,
                "year": "",
                "lang": lang
            });
        }

        // Trang vượt giới hạn trả 404 với ít card lặp → coi như hết
        var hasNext = items.length > 0 && !(page > 1 && cards.length < 10);
        return JSON.stringify({
            "items": items,
            "pagination": { "currentPage": page, "totalPages": hasNext ? page + 1 : page }
        });
    } catch (e) {
        log("parseListResponse[err]: " + e);
        return JSON.stringify({
            "items": [],
            "pagination": { "currentPage": 1, "totalPages": 1 }
        });
    }
}

// ============ DETAIL URL ============
function getUrlDetail(slug, datasend) {
    try {
        if (slug && slug.indexOf("http") === 0) {
            var i = slug.indexOf("|data:");
            return i !== -1 ? slug.slice(0, i) : slug;
        }
        return "";
    } catch (e) {
        log("getUrlDetail[err]: " + e);
        return "";
    }
}

// ============ EPISODE SOURCES ============
// API chính thức: GET /api/videos/<id> → data.episodes[] (ep_num, duration, title)
function fetchApiEpisodes(vid) {
    var out = [];
    if (!vid) return out;
    try {
        var res = httpRequest(SITE + "/api/videos/" + encodeURIComponent(vid), {
            method: "GET",
            headers: {
                "Accept": "application/json",
                "Referer": SITE + "/video/" + vid + "/",
                "User-Agent": UA
            }
        });
        var body = res && res.body ? String(res.body) : "";
        var j = JSON.parse(body);
        var data = j && j.data ? j.data : j;
        var eps = data && data.episodes ? data.episodes : [];
        for (var i = 0; i < eps.length; i++) {
            var ep = eps[i] || {};
            var num = parseInt(ep.ep_num, 10);
            if (!num || num <= 0) continue;
            var epUrl = (num === 1)
                ? SITE + "/video/" + vid + "/"
                : SITE + "/video/" + vid + "/ep-" + num + "/";
            out.push({ name: "Tập " + num, url: epUrl, ep: String(num) });
        }
        out.sort(function (a, b) { return parseInt(a.ep, 10) - parseInt(b.ep, 10); });
    } catch (e) {
        log("[api episodes] " + e);
    }
    return out;
}

// Fallback: bóc từ HTML (data-history total / ep-grid / regex / videoInitialData)
function episodesFromHtml(html, vid) {
    var episodes = [];
    try {
        var totalEp = 0;
        var bodyM = html.match(/<body\b([^>]*)>/i);
        if (bodyM) {
            var histM = bodyM[1].match(/data-history\s*=\s*"([\s\S]*)"/i);
            if (histM) {
                var raw = histM[1];
                try {
                    var hist = JSON.parse(decodeHtml(raw));
                    totalEp = parseInt(hist.total) || 0;
                } catch (e1) {
                    var tM = raw.match(/"total"\s*:\s*"(\d+)"/) || raw.match(/total["\s:&;#]+(\d+)/);
                    if (tM) totalEp = parseInt(tM[1]) || 0;
                }
            }
        }
        if (totalEp > 0) {
            for (var n = 1; n <= totalEp; n++) {
                episodes.push({
                    name: "Tập " + n,
                    url: SITE + "/video/" + vid + (n === 1 ? "/" : "/ep-" + n + "/"),
                    ep: String(n)
                });
            }
            return episodes;
        }

        // Regex thẻ <a class="hg-web-play__ep" ...>
        var aRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
        var aM;
        while ((aM = aRe.exec(html)) !== null) {
            var attrs = aM[1];
            if (!/hg-web-play__ep\b/.test(attrs)) continue;
            var hrefM = attrs.match(/\bhref\s*=\s*"([^"]*)"/);
            if (!hrefM) continue;
            var epIdM = attrs.match(/\bdata-ep-id\s*=\s*"([^"]*)"/);
            var epNum = epIdM ? epIdM[1] : ((aM[2].replace(/<[^>]*>/g, "").trim().match(/\d+/) || [""])[0]);
            if (!epNum) continue;
            var dup = false;
            for (var j = 0; j < episodes.length; j++) if (episodes[j].ep === epNum) { dup = true; break; }
            if (dup) continue;
            episodes.push({ name: "Tập " + epNum, url: fix(hrefM[1]), ep: epNum });
        }
        if (episodes.length) return episodes;

        // videoInitialData.epPlaySrcs
        var sm = html.match(/<script\s+id=["']videoInitialData["'][^>]*>([\s\S]*?)<\/script>/i);
        if (sm) {
            try {
                var vID = JSON.parse(sm[1]);
                if (vID && vID.epPlaySrcs) {
                    var keys = Object.keys(vID.epPlaySrcs);
                    keys.sort(function (a, b) { return parseInt(a, 10) - parseInt(b, 10); });
                    for (var k = 0; k < keys.length; k++) {
                        var n2 = keys[k];
                        episodes.push({
                            name: "Tập " + n2,
                            url: SITE + "/video/" + vid + (n2 === "1" ? "/" : "/ep-" + n2 + "/"),
                            ep: n2
                        });
                    }
                }
            } catch (e2) {}
        }
    } catch (e) {
        log("episodesFromHtml: " + e);
    }
    return episodes;
}

function parseMovieDetail(html, url) {
    try {
        var idM = url.match(/\/video\/(\d+)/) || url.match(/\/detail\/(\d+)/);
        if (!idM) throw new Error("Không có video id");
        var vid = idM[1];
        log("[detail] vid=" + vid + " | url=" + url);

        // ═══ TITLE ═══
        var title = "";
        var titleM = html.match(/<h1[^>]*class="[^"]*hg-web-play__title[^"]*"[^>]*>([\s\S]*?)<\/h1>/i);
        if (titleM) title = stripTags(titleM[1]);
        if (!title) {
            var ogT = html.match(/property="og:title"\s+content="([^"]+)"/);
            if (ogT) title = decodeHtml(ogT[1]).replace(/\s*-\s*黄果短剧\s*$/, "");
        }
        if (!title) title = "Video " + vid;
        title = decodeHtml(title).trim();

        // ═══ POSTER ═══
        var poster = "";
        var pBlock = html.match(/class="hg-web-play__poster"[^>]*>([\s\S]*?)<\/div>/i);
        if (pBlock) {
            var pds = pBlock[1].match(/<img[^>]*\bdata-src="([^"]+)"/) || pBlock[1].match(/<img[^>]*\bsrc="([^"]+)"/);
            if (pds) poster = decodeHtml(pds[1]);
        }
        if (!poster || poster.indexOf("cover-placeholder") !== -1 || poster.indexOf("data:image") === 0) {
            var ogM = html.match(/property="og:image"\s+content="([^"]+)"/);
            if (ogM) poster = decodeHtml(ogM[1]);
        }

        // ═══ DESCRIPTION ═══
        var description = "";
        var synBlock = html.match(/class="hg-web-play__synopsis-text"[^>]*>([\s\S]*?)<\/div>/i);
        if (synBlock) description = stripTags(synBlock[1]);
        if (!description) {
            var ogDesc = html.match(/property="og:description"\s+content="([^"]+)"/);
            if (ogDesc) description = decodeHtml(ogDesc[1]);
        }
        description = decodeHtml(description).trim();

        // ═══════════════════════════════════════════════════════
        // ⭐ EPISODES — ưu tiên API /api/videos/<id> (đủ tập), fallback HTML
        // ═══════════════════════════════════════════════════════
        var episodes = fetchApiEpisodes(vid);
        log("[detail] API episodes = " + episodes.length);

        if (!episodes.length) {
            episodes = episodesFromHtml(html, vid);
            log("[detail] HTML episodes = " + episodes.length);
        }

        // Fallback cuối
        if (!episodes.length) {
            episodes.push({ name: "Tập 1", url: SITE + "/video/" + vid + "/", ep: "1" });
        }

        log("[detail] TOTAL episodes = " + episodes.length);

        // ═══ BUILD epItems ═══
        var epItems = [];
        for (var k = 0; k < episodes.length; k++) {
            var e = episodes[k];
            var link = "https://example.com?url=" + encodeURIComponent(e.url) +
                       "&ep=" + encodeURIComponent(e.ep) +
                       "&vid=" + vid + "&type=hg";
            epItems.push({
                id: link + "&server=1",
                name: e.name,
                slug: "tap-" + (k + 1),
                ids: [{ name: "Server 1", url: link + "&server=1" }]
            });
        }

        poster = WORKER_URL + "/?url=" + encodeURIComponent(poster);

        return JSON.stringify({
            id: url,
            title: title,
            originName: "",
            posterUrl: poster,
            backdropUrl: poster,
            description: description,
            quality: "",
            year: "",
            rating: "",
            status: episodes.length + " tập",
            category: "",
            episode_current: "",
            servers: [{ name: "Server", episodes: epItems }],
            duration: "",
            casts: "",
            director: "",
            country: "",
            lang: "",
            extra: ""
        });
    } catch (e) {
        log("parseMovieDetail[err]: " + e);
        return JSON.stringify({
            id: url,
            title: "Lỗi",
            description: String(e),
            servers: []
        });
    }
}

// ============ STREAM PARSER ============
function parseDetailResponse(html, url) {
    try {
        var urlM = (url || "").match(/[?&]url=([^&]+)/);
        var epM  = (url || "").match(/[?&]ep=([^&]*)/);
        var vidM = (url || "").match(/[?&]vid=([^&]*)/);
        var ep = epM ? decodeURIComponent(epM[1]) : "1";
        var vid = vidM ? decodeURIComponent(vidM[1]) : "";
        if (!vid && urlM) {
            var playUrl = decodeURIComponent(urlM[1]);
            var idM = playUrl.match(/\/video\/(\d+)/);
            if (idM) vid = idM[1];
        }
        if (!vid) throw new Error("Thiếu video id");

        // Site hiện lấy stream bằng POST playback API; HTML detail chỉ chứa
        // videoInitialData rỗng nên không thể bóc m3u8 từ trang đó.
        var endpoint = SITE + "/api/videos/" + encodeURIComponent(vid) +
                       "/episodes/" + encodeURIComponent(ep) + "/playback";
        var response = httpRequest(endpoint, {
            method: "POST",
            headers: {
                "Accept": "application/json",
                "Content-Type": "application/json",
                "Referer": SITE + "/video/" + vid + "/",
                "Origin": SITE,
                "User-Agent": UA
            },
            body: "{}"
        });
        var body = response && response.body ? String(response.body) : String(response || "");
        log("[playback] vid=" + vid + " ep=" + ep + " status=" +
            (response && response.status) + " bodyLen=" + body.length);
        var payload = JSON.parse(body);
        var data = payload && payload.data ? payload.data : payload;
        var streams = (data && data.streams) || {};
        var stream = streams.main || streams.hevc || "";
        stream = String(stream).replace(/\\u0026/g, "&").replace(/\\\//g, "/");
        if (!stream || !/^https?:\/\//i.test(stream)) throw new Error("Playback API không có stream");
        log("[playback] chọn " + (streams.main ? "main" : "hevc") +
            (streams.hevc && streams.main ? " (có HEVC dự phòng)" : ""));

        var cdn = data.cdn || {};
        var headers = {
            "User-Agent": UA,
            "Referer": SITE + "/",
            "Origin": SITE
        };
        if (cdn.authKey && cdn.authValue) headers[cdn.authKey] = cdn.authValue;
        if (cdn.app) headers["x-cdn-app"] = String(cdn.app);

        return JSON.stringify({
            url: stream,
            mimeType: /\.mp4(?:[?#]|$)/i.test(stream) ? "video/mp4" : "application/x-mpegURL",
            isEmbed: false,
            headers: headers,
            subtitles: []
        });
    } catch (e) {
        log("parseDetailResponse[err]: " + e);
        // Không trả blankvd.mp4: đó là URL giả và làm che mất lỗi resolver.
        return JSON.stringify({ url: "", mimeType: "", isEmbed: false, headers: {}, subtitles: [] });
    }
}

// ============ SEARCH ============
function getUrlSearch(keyword, filtersJson) {
    var page = 1;
    if (filtersJson) {
        try {
            var f = JSON.parse(filtersJson.replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":'));
            page = parseInt(f.page) || 1;
        } catch (e) {}
    }
    var url = SITE + "/search/video/" + encodeURIComponent(keyword) + "/" +
              (page > 1 ? page + "/" : "");
    return "https://example.com?linkfetch=" + encodeURI(url);
}

function parseSearchResponse(html, url) {
    return parseListResponse(html, url);
}

// ============ STUBS (country/year) ============
function getUrlCountries()  { return ""; }
function getUrlYears()      { return ""; }
function parseCountriesResponse()  { return "[]"; }
function parseYearsResponse()      { return "[]"; }
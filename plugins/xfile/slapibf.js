// =============================================================================
// MacCMS V10 → VAX Plugin Adapter
//   + Tự động dịch Trung → Việt qua Worker
//   + Cache D1 theo từng nguồn MacCMS
// Trick: episode.id kết thúc ".html" để native fetch rồi gọi parseDetailResponse
// =============================================================================
{
// ---------- CẤU HÌNH NGUỒN ----------
var API_BASE  = "https://slapibf.com";
var API_PATH  = "/api.php/provide/vod/";
var IMG_PREFIX = "";
var UA = "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36";

// ---------- CẤU HÌNH DỊCH ----------
var TRANS_WORKER = "https://trans.alokillgtv02.workers.dev";        // Worker dịch
var CACHE_WORKER = "https://transstore.alokillgtv03.workers.dev";   // Worker D1 cache
var TRANS_SEP    = "|||";
var TRANS_BATCH  = 10;   // số text / request
var HAN_RE       = /[\u4e00-\u9fff]/;   // ký tự Hán

// ---------- HELPER ----------
function buildApi(params) {
    var qs = Object.keys(params)
        .filter(function (k) { return params[k] !== undefined && params[k] !== null && params[k] !== ""; })
        .map(function (k) { return k + "=" + encodeURIComponent(params[k]); })
        .join("&");
    return API_BASE.replace(/\/+$/, "") + API_PATH + "?" + qs;
}

function posterUrl(path) {
    if (!path) return "";
    if (/^https?:/i.test(path)) return path;
    if (!IMG_PREFIX) return path;
    return IMG_PREFIX.replace(/\/+$/, "") + "/" + path.replace(/^\/+/, "");
}

function maskAsHtml(u) {
    return String(u).replace(/\.(m3u8|mp4|flv|mkv|ts)(\?|#|$)/i, ".html$2");
}

function unmaskHtml(u) {
    return String(u).replace(/\.html?(\?|#|$)/i, ".m3u8$1");
}

function stripTags(s) {
    return String(s || "").replace(/<[^>]*>/g, "").trim();
}

// =============================================================================
// DỊCH + CACHE (bê từ huangguoai)
// =============================================================================

/**
 * Dịch 1 mảng text → mảng text đã dịch (giữ đúng thứ tự).
 * Nếu worker fail → trả nguyên bản.
 */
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

        if (!translated) translated = chunk.slice();

        for (var i = 0; i < translated.length; i++) {
            results.push(translated[i]);
        }
    }

    return results;
}

/**
 * Lấy cache D1 theo category key.
 * Trả về { vid: {t: title, r: remarks/description}, ... }
 */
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

/**
 * Lưu cache D1.
 * items: [{vid, t, r}, ...]
 */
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

/**
 * Tạo category key riêng cho mỗi nguồn MacCMS + ngữ cảnh.
 *  - Nguồn: rút gọn domain (slapibf.com → slapibf)
 *  - Ngữ cảnh: "list-<slug>" hoặc "detail-<vid>"
 */
function makeCacheKey(domain, context) {
    var d = String(domain || "")
        .replace(/^https?:\/\//i, "")
        .replace(/^www\./i, "")
        .replace(/[^a-z0-9]/gi, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
    return d + "_" + context;
}

/**
 * Dịch cards (items của parseListResponse).
 * - cards: [{id, title, quality, ...}]
 * - category: cache key
 */
function translateCards(cards, category) {
    if (!cards || !cards.length) return cards;

    var cache = fetchTransCache(category);

    var missingIdx = [];
    var hitCount = 0;

    for (var i = 0; i < cards.length; i++) {
        var cc = cards[i];
        var hit = cache[cc.id];
        if (hit && hit.t) {
            cc.title = hit.t;
            if (hit.r) cc.quality = hit.r;
            hitCount++;
        } else {
            missingIdx.push(i);
        }
    }

    log("[translate] " + hitCount + " cache hit, " +
        missingIdx.length + " cần dịch mới");

    if (!missingIdx.length) return cards;

    // Gom text cần dịch (chỉ text có Hán tự)
    var texts = [];
    var map = [];

    for (var k = 0; k < missingIdx.length; k++) {
        var ci = missingIdx[k];
        var c = cards[ci];
        var entry = { cardIdx: ci, titleIdx: -1, qualityIdx: -1 };

        if (c.title && HAN_RE.test(c.title)) {
            entry.titleIdx = texts.length;
            texts.push(c.title);
        }
        if (c.quality && HAN_RE.test(c.quality)) {
            entry.qualityIdx = texts.length;
            texts.push(c.quality);
        }

        if (entry.titleIdx >= 0 || entry.qualityIdx >= 0) {
            map.push(entry);
        }
    }

    if (!texts.length) return cards;

    var translated = translateBatch(texts);

    var newItems = [];
    for (var j = 0; j < map.length; j++) {
        var m = map[j];
        var card = cards[m.cardIdx];

        if (m.titleIdx   >= 0) card.title   = translated[m.titleIdx]   || card.title;
        if (m.qualityIdx >= 0) card.quality = translated[m.qualityIdx] || card.quality;

        newItems.push({
            vid: card.id,
            t: card.title   || "",
            r: card.quality || ""
        });
    }

    saveTransCache(category, newItems);
    return cards;
}

/**
 * Dịch 1 phim detail (title + description).
 * Cache theo vid riêng.
 */
function translateDetail(vod_id, title, description, cacheKey) {
    var cache = fetchTransCache(cacheKey);
    var hit = cache[vod_id];
    if (hit && hit.t) {
        return {
            title: hit.t,
            description: hit.r || description,
            hit: true
        };
    }

    var toTrans = [];
    var titleIdx = -1, descIdx = -1;

    if (title && HAN_RE.test(title)) {
        titleIdx = toTrans.length;
        toTrans.push(title);
    }
    if (description && HAN_RE.test(description)) {
        descIdx = toTrans.length;
        toTrans.push(description);
    }

    if (!toTrans.length) {
        return { title: title, description: description, hit: false };
    }

    var tr = translateBatch(toTrans);
    var newTitle = (titleIdx >= 0 && tr[titleIdx]) ? tr[titleIdx] : title;
    var newDesc  = (descIdx  >= 0 && tr[descIdx])  ? tr[descIdx]  : description;

    saveTransCache(cacheKey, [{
        vid: vod_id,
        t: newTitle,
        r: newDesc
    }]);

    return { title: newTitle, description: newDesc, hit: false };
}

// =============================================================================
// MANIFEST
// =============================================================================
}


function getManifest() {
    return JSON.stringify({
        id: "slapibf",
        name: "Slapibf (CHINA) [XXX]",
        version: "1.2",
        baseUrl: API_BASE,
        iconUrl: "https://vaxplugin.alokillgtv.workers.dev/img/icon2/slapibf.png",
        "isAdult": true,
        isEnabled: true,
        author: "",
        "subtitleCat": true,
        type: "MOVIE"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "1", title: "Phim lẻ",           type: "Horizontal", path: "danh-sach" },
        { slug: "2", title: "Phim bộ",           type: "Horizontal", path: "danh-sach" },
        { slug: "3", title: "Hoạt hình",         type: "Horizontal", path: "danh-sach" },
        { slug: "4", title: "TV Shows",          type: "Horizontal", path: "danh-sach" },
        { slug: "",  title: "Phim mới cập nhật", type: "Grid",       path: "danh-sach" },
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
  {"name": "Gợi ý chọn lọc", "slug": "20"},
  {"name": "Phim người lớn Trung Quốc", "slug": "22"},
  {"name": "Livestream streamer", "slug": "23"},
  {"name": "Châu Á Uncensored (Không che)", "slug": "24"},
  {"name": "Châu Á Censored (Có che)", "slug": "25"},
  {"name": "Vietsub / Phụ đề tiếng Trung", "slug": "26"},
  {"name": "Ngực khủng / Vú đẹp", "slug": "27"},
  {"name": "Gái có chồng / Mái già (MILF)", "slug": "28"},
  {"name": "Cưỡng hiếp / Loạn Luân", "slug": "29"},
  {"name": "Âu Mỹ chọn lọc", "slug": "30"},
  {"name": "Loli / Thiếu nữ", "slug": "31"},
  {"name": "Phim 18+ / Phim lăng nhăng", "slug": "32"},
  {"name": "Hentai / Anime người lớn", "slug": "33"},
  {"name": "Tự quay / Quay lén", "slug": "34"},
  {"name": "Đồng phục / Tất chân", "slug": "35"},
  {"name": "Bú cu / Bắn lên mặt (Blowjob/Cumshot)", "slug": "36"},
  {"name": "Nhật Bản chọn lọc", "slug": "37"},
  {"name": "Cosplay", "slug": "38"},
  {"name": "Gái nghiệp dư tự quay", "slug": "39"},
  {"name": "Gái xinh Đài Loan", "slug": "40"},
  {"name": "Chị đẹp Hàn Quốc", "slug": "41"},
  {"name": "Hoa hậu Hồng Kông kiều diễm", "slug": "42"},
  {"name": "AV Đông Nam Á", "slug": "43"},
  {"name": "Bạo dâm / Lăng mạ", "slug": "44"},
  {"name": "Tóm tắt cốt truyện", "slug": "45"},
  {"name": "Chơi tập thể / Nhiều người (Gangbang/Threesome)", "slug": "46"},
  {"name": "91 Tán Hoa (Series 91)", "slug": "47"},
  {"name": "Hotgirl / Hot tiktok-er rò rỉ", "slug": "48"},
  {"name": "Lộ hàng ngoài trời", "slug": "49"},
  {"name": "Hóa trang cổ trang", "slug": "50"},
  {"name": "Series diễn viên (AV Idol)", "slug": "51"},
  {"name": "Nữ sinh đáng yêu", "slug": "52"},
  {"name": "Sườn xám quyến rũ", "slug": "53"},
  {"name": "Series Tai thú (Cosplay kem tai thú)", "slug": "54"},
  {"name": "Quần Yoga", "slug": "55"},
  {"name": "Y tá dâm ngầm", "slug": "56"},
  {"name": "Vớ dài quá gối", "slug": "57"},
  {"name": "Sự cố rò rỉ trên mạng (Scandal)", "slug": "58"},
  {"name": "Hãng phim sản xuất (Media)", "slug": "59"},
  {"name": "Lương duyên / Đồng tính nữ (Lesbian)", "slug": "60"},
  {"name": "Đồng tính nam (Gay)", "slug": "61"},
  {"name": "Cuồng chân / Mê đùi (Fetish chân)", "slug": "63"},
  {"name": "Đô thị cuồng nhiệt", "slug": "64"},
  {"name": "Tình yêu học đường", "slug": "65"},
  {"name": "Gái có chồng phóng túng", "slug": "66"},
  {"name": "Đạo đức phố đèn đỏ (Gái bán hoa)", "slug": "67"},
  {"name": "Tiểu thuyết dị giới / Dâm thư", "slug": "68"},
  {"name": "Võ hiệp cổ điển 18+", "slug": "69"},
  {"name": "Truyện dài kỳ", "slug": "70"},
  {"name": "Ảnh nghệ thuật / Album ảnh hotgirl", "slug": "71"},
  {"name": "Dân mạng tự quay", "slug": "72"},
  {"name": "Kích thích lộ hàng", "slug": "73"},
  {"name": "Chụp lén trên đường phố", "slug": "74"},
  {"name": "Chân đẹp mang tất thắt", "slug": "75"},
  {"name": "Hoạt hình / Truyện tranh", "slug": "76"},
  {"name": "Phong cách Âu Mỹ", "slug": "77"}
]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: "Thời gian cập nhật", value: "time" },
            { name: "Lượt xem",           value: "hits" },
            { name: "Điểm đánh giá",      value: "score" },
            { name: "Năm phát hành",      value: "year" }
        ]
    });
}

// =============================================================================
// URL BUILDERS
// =============================================================================

function getUrlList(slug, filtersJson) {
    var f = {};
    try { f = JSON.parse(filtersJson || "{}"); } catch (e) {}

    var params = { ac: "list", pg: f.page || 1 };
    if (slug !== "" && slug !== undefined && slug !== null) params.t = slug;
    if (f.class)  params.class  = f.class;
    if (f.area)   params.area   = f.area;
    if (f.year)   params.year   = f.year;
    if (f.lang)   params.lang   = f.lang;
    if (f.letter) params.letter = f.letter;
    if (f.sort)   params.by     = f.sort;
    if (f.order)  params.order  = f.order;

    return buildApi(params);
}

function getUrlSearch(keyword, filtersJson) {
    var f = {};
    try { f = JSON.parse(filtersJson || "{}"); } catch (e) {}
    return buildApi({ ac: "detail", wd: keyword, pg: f.page || 1 });
}

function getUrlDetail(slug) {
    if (/^https?:\/\//i.test(slug)) return slug;
    return buildApi({ ac: "detail", ids: slug });
}

function getUrlCategories() {
    return buildApi({ ac: "list", pg: 1, limit: 1 });
}

function getUrlCountries() {
    return buildApi({ ac: "list", pg: 1, limit: 1 });
}

function getUrlYears() { return ""; }

// =============================================================================
// PARSERS
// =============================================================================

/**
 * Parse MacCMS list → Vax list format + DỊCH.
 */
function parseListResponse(apiResponseJson, url) {
    try {
        var r = JSON.parse(apiResponseJson);
        var items = Array.isArray(r.list) ? r.list : [];

        var movies = items.map(function (it) {
            var pic = posterUrl(it.vod_pic || "");
            var slide = posterUrl(it.vod_pic_slide || it.vod_pic || "");
            return {
                id: String(it.vod_id || ""),
                title: it.vod_name || "",
                posterUrl: pic,
                backdropUrl: slide,
                year: parseInt(it.vod_year, 10) || 0,
                quality: it.vod_remarks || "",
                episode_current: it.vod_remarks || "",
                lang: it.vod_lang || ""
            };
        });

        // ⭐ DỊCH CARDS
        // Cache key theo nguồn + context. Dùng chính URL làm context
        // để phân biệt list vs search vs từng category.
        var ctx = "list";
        try {
            var u = String(url || "");
            if (/wd=/i.test(u)) ctx = "search";
            else {
                var tM = u.match(/[?&]t=([^&]+)/i);
                var pgM = u.match(/[?&]pg=(\d+)/i);
                ctx = "list-" + (tM ? decodeURIComponent(tM[1]) : "all") +
                      (pgM ? "-p" + pgM[1] : "");
            }
        } catch (e) {}

        var cacheKey = makeCacheKey(API_BASE, ctx);
        movies = translateCards(movies, cacheKey);

        // Sau khi dịch, đồng bộ episode_current = quality
        movies.forEach(function (mv) {
            mv.episode_current = mv.quality || mv.episode_current;
        });

        var page      = parseInt(r.page, 10) || 1;
        var pagecount = parseInt(r.pagecount, 10) || 1;
        var limit     = parseInt(r.limit, 10) || 20;
        var total     = parseInt(r.total, 10) || movies.length;

        return JSON.stringify({
            items: movies,
            pagination: {
                currentPage: page,
                totalPages: pagecount,
                totalItems: total,
                itemsPerPage: limit
            }
        });
    } catch (e) {
        log("parseListResponse error: " + e);
        return JSON.stringify({
            items: [],
            pagination: { currentPage: 1, totalPages: 1, totalItems: 0, itemsPerPage: 20 }
        });
    }
}

function parseSearchResponse(apiResponseJson, url) {
    return parseListResponse(apiResponseJson, url);
}

/**
 * Parse MacCMS detail → Vax movie detail + DỊCH title/description.
 */
function parseMovieDetail(apiResponseJson, url) {
    try {
        var r = JSON.parse(apiResponseJson);
        var m = (r.list && r.list[0]) || {};

        var froms = String(m.vod_play_from || "").split("$$$");
        var urls  = String(m.vod_play_url  || "").split("$$$");
        var servers = [];

        // url = output của getUrlDetail(movie.slug)
        var sep = url.indexOf("?") === -1 ? "?" : "&";

        froms.forEach(function (fromName, i) {
            if (!fromName || !urls[i]) return;
            var eps = [];

            String(urls[i]).split("#").forEach(function (seg) {
                if (!seg) return;
                var idx = seg.indexOf("$");
                var epName = "Tập 1";
                var epUrl = "";
                if (idx === -1) {
                    epUrl = seg.trim();
                } else {
                    epName = seg.substring(0, idx).trim();
                    epUrl  = seg.substring(idx + 1).trim();
                }
                if (!epUrl) return;

                var masked = maskAsHtml(epUrl);
                var fakeId = url + sep + "stream=" + encodeURIComponent(masked);

                eps.push({
                    id: fakeId,
                    name: epName || epUrl,
                    slug: epName || epUrl
                });
            });
            if (eps.length) servers.push({ name: fromName, episodes: eps });
        });

        var rating = parseFloat(m.vod_score) || 0;

        // ⭐ DỊCH TITLE + DESCRIPTION
        var rawTitle = m.vod_name || "";
        var rawDesc  = stripTags(String(m.vod_content || m.vod_blurb || ""));
        var cacheKey = makeCacheKey(API_BASE, "detail");
        var tr = translateDetail(String(m.vod_id || ""), rawTitle, rawDesc, cacheKey);

        var out = JSON.stringify({
            id: String(m.vod_id || ""),
            title: tr.title,
            originName: m.vod_sub || m.vod_en || "",
            posterUrl: posterUrl(m.vod_pic || ""),
            backdropUrl: posterUrl(m.vod_pic_slide || m.vod_pic || ""),
            description: tr.description,
            year: parseInt(m.vod_year, 10) || 0,
            rating: rating,
            quality: m.vod_remarks || "",
            duration: m.vod_duration || "",
            servers: servers,
            episode_current: m.vod_remarks || "",
            lang: m.vod_lang || "",
            category: m.type_name || m.vod_class || "",
            country: m.vod_area || "",
            director: m.vod_director || "",
            casts: m.vod_actor || "",
            status: m.vod_state || "",
            tmdbId: String(m.vod_douban_id || ""),
            tmdbSeason: 0,
            tmdbType: ""
        });

        console.log("parseMovieDetail:\n" + out);
        return out;
    } catch (e) {
        log("parseMovieDetail error: " + e);
        return "null";
    }
}

/**
 * Native fetch episode.id → gọi hàm này.
 */
function parseDetailResponse(apiResponseJson, url) {
    try {
        var workingUrl = url;

        var idsMatch = url.match(/[?&]ids=([^&]+)/i);
        if (idsMatch) {
            try {
                var decodedIds = decodeURIComponent(idsMatch[1]);
                if (/[?&]stream=/i.test(decodedIds)) workingUrl = decodedIds;
            } catch (e) {}
        }

        var m = workingUrl.match(/[?&]stream=([^&]+)/i);
        if (!m) {
            return JSON.stringify({
                url: "",
                mimeType: "video/mp4",
                isEmbed: false,
                headers: {},
                skipTimes: [],
                subtitles: []
            });
        }

        var stream = decodeURIComponent(m[1]);
        stream = stream.replace(/\.html?(\?|#|$)/i, ".m3u8$1");

        var isM3u8 = /\.m3u8(\?|#|$)/i.test(stream);

        console.log("parseDetailResponse stream:\n" + stream);

        return JSON.stringify({
            url: stream,
            mimeType: isM3u8 ? "application/x-mpegURL" : "video/mp4",
            isEmbed: false,
            headers: {
                "User-Agent": UA,
                "Referer": API_BASE + "/"
            },
            skipTimes: [{ start: 0, end: 26, type: "ad" }],
            subtitles: []
        });
    } catch (e) {
        log("parseDetailResponse error: " + e);
        return JSON.stringify({
            url: "",
            mimeType: "video/mp4",
            isEmbed: false,
            headers: {},
            skipTimes: [{ start: 0, end: 26, type: "ad" }],
            subtitles: []
        });
    }
}

function parseCategoriesResponse(apiResponseJson) {
    try {
        var r = JSON.parse(apiResponseJson);
        var classes = Array.isArray(r.class) ? r.class : [];
        var $return = JSON.stringify(classes.map(function (c) {
            return { name: c.type_name, slug: String(c.type_id) };
        }));
        console.log("ListMenu\n" + $return)
        return `[
  {"name": "Gợi ý chọn lọc", "slug": "20"},
  {"name": "Phim người lớn Trung Quốc", "slug": "22"},
  {"name": "Livestream streamer", "slug": "23"},
  {"name": "Châu Á Uncensored (Không che)", "slug": "24"},
  {"name": "Châu Á Censored (Có che)", "slug": "25"},
  {"name": "Vietsub / Phụ đề tiếng Trung", "slug": "26"},
  {"name": "Ngực khủng / Vú đẹp", "slug": "27"},
  {"name": "Gái có chồng / Mái già (MILF)", "slug": "28"},
  {"name": "Cưỡng hiếp / Loạn Luân", "slug": "29"},
  {"name": "Âu Mỹ chọn lọc", "slug": "30"},
  {"name": "Loli / Thiếu nữ", "slug": "31"},
  {"name": "Phim 18+ / Phim lăng nhăng", "slug": "32"},
  {"name": "Hentai / Anime người lớn", "slug": "33"},
  {"name": "Tự quay / Quay lén", "slug": "34"},
  {"name": "Đồng phục / Tất chân", "slug": "35"},
  {"name": "Bú cu / Bắn lên mặt (Blowjob/Cumshot)", "slug": "36"},
  {"name": "Nhật Bản chọn lọc", "slug": "37"},
  {"name": "Cosplay", "slug": "38"},
  {"name": "Gái nghiệp dư tự quay", "slug": "39"},
  {"name": "Gái xinh Đài Loan", "slug": "40"},
  {"name": "Chị đẹp Hàn Quốc", "slug": "41"},
  {"name": "Hoa hậu Hồng Kông kiều diễm", "slug": "42"},
  {"name": "AV Đông Nam Á", "slug": "43"},
  {"name": "Bạo dâm / Lăng mạ", "slug": "44"},
  {"name": "Tóm tắt cốt truyện", "slug": "45"},
  {"name": "Chơi tập thể / Nhiều người (Gangbang/Threesome)", "slug": "46"},
  {"name": "91 Tán Hoa (Series 91)", "slug": "47"},
  {"name": "Hotgirl / Hot tiktok-er rò rỉ", "slug": "48"},
  {"name": "Lộ hàng ngoài trời", "slug": "49"},
  {"name": "Hóa trang cổ trang", "slug": "50"},
  {"name": "Series diễn viên (AV Idol)", "slug": "51"},
  {"name": "Nữ sinh đáng yêu", "slug": "52"},
  {"name": "Sườn xám quyến rũ", "slug": "53"},
  {"name": "Series Tai thú (Cosplay kem tai thú)", "slug": "54"},
  {"name": "Quần Yoga", "slug": "55"},
  {"name": "Y tá dâm ngầm", "slug": "56"},
  {"name": "Vớ dài quá gối", "slug": "57"},
  {"name": "Sự cố rò rỉ trên mạng (Scandal)", "slug": "58"},
  {"name": "Hãng phim sản xuất (Media)", "slug": "59"},
  {"name": "Lương duyên / Đồng tính nữ (Lesbian)", "slug": "60"},
  {"name": "Đồng tính nam (Gay)", "slug": "61"},
  {"name": "Cuồng chân / Mê đùi (Fetish chân)", "slug": "63"},
  {"name": "Đô thị cuồng nhiệt", "slug": "64"},
  {"name": "Tình yêu học đường", "slug": "65"},
  {"name": "Gái có chồng phóng túng", "slug": "66"},
  {"name": "Đạo đức phố đèn đỏ (Gái bán hoa)", "slug": "67"},
  {"name": "Tiểu thuyết dị giới / Dâm thư", "slug": "68"},
  {"name": "Võ hiệp cổ điển 18+", "slug": "69"},
  {"name": "Truyện dài kỳ", "slug": "70"},
  {"name": "Ảnh nghệ thuật / Album ảnh hotgirl", "slug": "71"},
  {"name": "Dân mạng tự quay", "slug": "72"},
  {"name": "Kích thích lộ hàng", "slug": "73"},
  {"name": "Chụp lén trên đường phố", "slug": "74"},
  {"name": "Chân đẹp mang tất thắt", "slug": "75"},
  {"name": "Hoạt hình / Truyện tranh", "slug": "76"},
  {"name": "Phong cách Âu Mỹ", "slug": "77"}
]`
    } catch (e) {
        return "[]";
    }
}

function parseCountriesResponse(apiResponseJson) { return "[]"; }
function parseYearsResponse(apiResponseJson)     { return "[]"; }
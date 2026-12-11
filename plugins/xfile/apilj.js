// =============================================================================
// MacCMS V10 → VAX Plugin Adapter
//   + Tự động dịch Trung → Việt qua Worker
//   + Cache D1 theo từng nguồn MacCMS
// Trick: episode.id kết thúc ".html" để native fetch rồi gọi parseDetailResponse
// ============================================================================= https://aosikazy.com

// ---------- CẤU HÌNH NGUỒN ----------
var API_BASE  = "https://apilj.com";
var API_PATH  = "/api.php/provide/vod/";
var IDAPP = "apilj"
var GETCATE = false;


var NAMEAPP = IDAPP.charAt(0).toUpperCase() + IDAPP.slice(1)+" (CHINA)" + " [XXX]";
var ICONAPP = "https://vaxplugin.alokillgtv.workers.dev/img/icon2/"+IDAPP+".png"
var IMG_PREFIX = "";

var UA = "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36";
// ---------- CẤU HÌNH LẤY ẢNH TRỰC TIẾP ----------
var FETCH_IMAGE_FROM_DETAIL = true; // Bật (true) / Tắt (false) cơ chế tự fetch API chi tiết lấy ảnh khi list thiếu

// ---------- CẤU HÌNH DỊCH ----------
var TRANS_WORKER = "https://trans.alokillgtv02.workers.dev";        // Worker dịch
var CACHE_WORKER = "https://transstore.alokillgtv03.workers.dev";   // Worker D1 cache
var TRANS_SEP    = "|||";
var TRANS_BATCH  = 10;   // số text / request
var HAN_RE       = /[\u4e00-\u9fff]/;   // ký tự Hán

function getManifest() {
    return JSON.stringify({
        id: "apilj",
        name: NAMEAPP,
        version: "1.3",
        baseUrl: API_BASE,
        iconUrl: ICONAPP,
        isEnabled: true,
        "isAdult": true,
        author: "",
        "subtitleCat": true,
        type: "VIDEO"
    });
}
{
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

/**
 * Fetch trực tiếp API chi tiết bằng httpRequest để lấy vod_pic
 */
function fetchImageFromDetail(vodId) {
    if (!FETCH_IMAGE_FROM_DETAIL || !vodId) return "";
    try {
        var detailApiUrl = buildApi({ ac: "detail", ids: vodId });
        var res = httpRequest(detailApiUrl, {
            method: "GET",
            headers: {
                "User-Agent": UA,
                "Referer": API_BASE + "/"
            }
        });

        if (res && res.isSuccessful && res.body) {
            var data = JSON.parse(res.body);
            var pic = data && data.list && data.list[0] && data.list[0].vod_pic;
            if (pic) {
                return posterUrl(pic);
            }
        }
    } catch (e) {
        log("[fetchImageFromDetail] Lỗi fetch ảnh vod_id " + vodId + ": " + e);
    }
    return "";
}

// =============================================================================
// DỊCH + CACHE
// =============================================================================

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

function makeCacheKey(domain, context) {
    var d = String(domain || "")
        .replace(/^https?:\/\//i, "")
        .replace(/^www\./i, "")
        .replace(/[^a-z0-9]/gi, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
    return d + "_" + context;
}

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


function getHomeSections() {
    return JSON.stringify([
        { slug: "",   title: "Mới cập nhật",    type: "Grid",       path: "danh-sach" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
  {"name": "Tự quay nội địa", "slug": "1"},
  {"name": "Cực phẩm Âu Mỹ", "slug": "2"},
  {"name": "Nhật Hàn không mã", "slug": "3"},
  {"name": "Ngôi sao AV", "slug": "4"},
  {"name": "Thông báo", "slug": "17"},
  {"name": "Tin tiêu điểm", "slug": "18"},
  {"name": "Phụ đề Trung Quốc", "slug": "20"},
  {"name": "Anime tuyển chọn", "slug": "21"},
  {"name": "Loli dâm đãng", "slug": "22"},
  {"name": "Video người chuyển giới", "slug": "23"},
  {"name": "Sở thích nặng đô", "slug": "24"},
  {"name": "Thủ dâm phim cấp 3", "slug": "25"},
  {"name": "Hiếp dâm loạn luân", "slug": "26"},
  {"name": "Đấu vật trên sàn độc quyền", "slug": "27"},
  {"name": "GIGA cay", "slug": "28"},
  {"name": "HEYZO", "slug": "31"},
  {"name": "DMM độc quyền", "slug": "32"},
  {"name": "HEY quyến rũ", "slug": "33"},
  {"name": "Mặt ngây thơ ngực khủng", "slug": "34"},
  {"name": "Phun trào cao trào", "slug": "35"},
  {"name": "Oral nồng nàn", "slug": "36"},
  {"name": "Thiếu nữ tuyệt mỹ", "slug": "37"},
  {"name": "Ra mắt lần đầu", "slug": "38"},
  {"name": "Yuzuki TINA", "slug": "39"},
  {"name": "Hara Saori", "slug": "40"},
  {"name": "Ohashi Miku", "slug": "41"},
  {"name": "Ngôi sao AV 1", "slug": "42"},
  {"name": "Nishina Momoka", "slug": "43"},
  {"name": "Amami Tsubasa", "slug": "44"},
  {"name": "Ogawa Asami", "slug": "45"},
  {"name": "Mikami Yua", "slug": "46"},
  {"name": "Nagasawa Azusa", "slug": "47"}
]
);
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

function parseListResponse(apiResponseJson, url) {
    try {
        var r = JSON.parse(apiResponseJson);
        var items = Array.isArray(r.list) ? r.list : [];

        var movies = items.map(function (it) {
            var vodId = String(it.vod_id || "");
            var pic = posterUrl(it.vod_pic || "");

            // Bật/tắt cơ chế gọi trực tiếp httpRequest để lấy ảnh chi tiết khi thiếu ảnh
            if (!pic && FETCH_IMAGE_FROM_DETAIL) {
                var idmv = API_BASE + API_PATH + "?ac=detail&ids=" + vodId
                pic = "https://imgcn.alokillgtv03.workers.dev/?url=" + encodeURIComponent(idmv);
                
            }
            else if(!pic && !FETCH_IMAGE_FROM_DETAIL){
              pic = "https://vaxplugin.alokillgtv.workers.dev/img/icon/listnoimg.png"
            }
            console.log("poster:\n" + pic)
            var slide = posterUrl(it.vod_pic_slide || it.vod_pic || pic);

            return {
                id: vodId,
                title: it.vod_name || "",
                posterUrl: pic,
                backdropUrl: slide,
                year: parseInt(it.vod_year, 10) || 0,
                quality: it.vod_remarks || "",
                episode_current: it.vod_remarks || "",
                lang: it.vod_lang || ""
            };
        });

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

function parseMovieDetail(apiResponseJson, url) {
    try {
        console.log("MvURL\n" + url)
        var r = JSON.parse(apiResponseJson);
        var m = (r.list && r.list[0]) || {};

        var froms = String(m.vod_play_from || "").split("$$$");
        var urls  = String(m.vod_play_url  || "").split("$$$");
        var servers = [];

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

function resolveStreamFromId(idOrUrl, apiResponseJson) {
    try {
        var body = (apiResponseJson && String(apiResponseJson).indexOf('"vod_play_url"') !== -1) ? String(apiResponseJson) : "";
        if (!body) {
            var id = String(idOrUrl || "").trim();
            var apiUrl = "";
            if (/^https?:\/\//i.test(id) && id.indexOf("/api.php/") !== -1) apiUrl = id;
            else if (id) apiUrl = buildApi({ ac: "detail", ids: id });
            if (!apiUrl) return null;
            var res = httpRequest(apiUrl, { method: "GET", headers: { "User-Agent": UA } });
            body = (typeof res === "string") ? res : (res && res.body != null ? String(res.body) : "");
        }
        if (!body) return null;
        var j = JSON.parse(body);
        var m = (j.list && j.list[0]) || {};
        var groups = String(m.vod_play_url || "").split("$$$");
        for (var gi = 0; gi < groups.length; gi++) {
            var seg = String(groups[gi] || "").split("#")[0];
            if (!seg) continue;
            var u = seg.indexOf("$") >= 0 ? seg.substring(seg.indexOf("$") + 1) : seg;
            u = u.trim();
            if (!/^https?:\/\//i.test(u)) continue;
            var isM3u8 = /\.(m3u8|html?)(\?|#|$)/i.test(u);
            if (/\.html?(\?|#|$)/i.test(u)) u = u.replace(/\.html?(\?|#|$)/i, ".m3u8$1");
            return JSON.stringify({
                url: u,
                mimeType: isM3u8 ? "application/x-mpegURL" : "video/mp4",
                isEmbed: false,
                headers: { "User-Agent": UA, "Referer": API_BASE + "/" },
                skipTimes: [{ start: 0, end: 26, type: "ad" }],
                subtitles: []
            });
        }
    } catch (e) {}
    return null;
}
function parseDetailResponse(apiResponseJson, url) {
    try {
        var workingUrl = url;
        if (!/[?&]stream=/i.test(workingUrl)) {
            var _rs = resolveStreamFromId(workingUrl, apiResponseJson);
            if (_rs) return _rs;
        }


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
        var result = classes.map(function (c) {
            return { name: c.type_name, slug: String(c.type_id) };
        });
        var $return = JSON.stringify(result);
        $return = `[
  {"name": "Tự quay nội địa", "slug": "1"},
  {"name": "Cực phẩm Âu Mỹ", "slug": "2"},
  {"name": "Nhật Hàn không mã", "slug": "3"},
  {"name": "Ngôi sao AV", "slug": "4"},
  {"name": "Thông báo", "slug": "17"},
  {"name": "Tin tiêu điểm", "slug": "18"},
  {"name": "Phụ đề Trung Quốc", "slug": "20"},
  {"name": "Anime tuyển chọn", "slug": "21"},
  {"name": "Loli dâm đãng", "slug": "22"},
  {"name": "Video người chuyển giới", "slug": "23"},
  {"name": "Sở thích nặng đô", "slug": "24"},
  {"name": "Thủ dâm phim cấp 3", "slug": "25"},
  {"name": "Hiếp dâm loạn luân", "slug": "26"},
  {"name": "Đấu vật trên sàn độc quyền", "slug": "27"},
  {"name": "GIGA cay", "slug": "28"},
  {"name": "HEYZO", "slug": "31"},
  {"name": "DMM độc quyền", "slug": "32"},
  {"name": "HEY quyến rũ", "slug": "33"},
  {"name": "Mặt ngây thơ ngực khủng", "slug": "34"},
  {"name": "Phun trào cao trào", "slug": "35"},
  {"name": "Oral nồng nàn", "slug": "36"},
  {"name": "Thiếu nữ tuyệt mỹ", "slug": "37"},
  {"name": "Ra mắt lần đầu", "slug": "38"},
  {"name": "Yuzuki TINA", "slug": "39"},
  {"name": "Hara Saori", "slug": "40"},
  {"name": "Ohashi Miku", "slug": "41"},
  {"name": "Ngôi sao AV 1", "slug": "42"},
  {"name": "Nishina Momoka", "slug": "43"},
  {"name": "Amami Tsubasa", "slug": "44"},
  {"name": "Ogawa Asami", "slug": "45"},
  {"name": "Mikami Yua", "slug": "46"},
  {"name": "Nagasawa Azusa", "slug": "47"}
]`
      if(GETCATE){
        $return = JSON.stringify(result);
      }
        //var $return = JSON.stringify(result);
        console.log("Cate\n" + $return)
        return $return
    } catch (e) {
        return "[]";
    }
}

function parseCountriesResponse(apiResponseJson) { return "[]"; }
function parseYearsResponse(apiResponseJson)     { return "[]"; }
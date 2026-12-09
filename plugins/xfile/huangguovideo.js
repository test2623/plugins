BASEURL = "https://huangguo.video";
var SITE = "https://huangguo.video";
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

// Proxy ảnh — để trống để WebView dùng VaxImageCache / VaxWorkers.imageUrl
var IMG_PROXY = "";

var HEADERS = {
    "User-Agent": UA,
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "zh-CN,zh;q=0.9",
    "Referer": SITE + "/"
};

// ---------- Slug token -> path thật ----------
var SLUG_URL = {
    "/updates": "/updates",
    "/series":  "/videos?category=3",
    "/short":   "/videos?category=2",
    "/mv":      "/videos?category=1",
    "/clip":    "/videos?category=4",
    "/ranking": "/ranking"
};
var CATS = [
    { slug: "/updates", name: "Mới cập nhật" },
    { slug: "/series",  name: "Phim bộ"},
    { slug: "/short",   name: "Phim ngắn" },
    { slug: "/mv",      name: "MV / Nhạc kịch" },
    { slug: "/clip",    name: "Clip" },
    { slug: "/ranking", name: "Bảng xếp hạng" }
];

// ---------- Manifest ----------
function getManifest() {
    return JSON.stringify({
        "id": "huangguovideo",
        "name": "Huangguo Video [XXX]",
        "version": "1.1",
        "author": "alokillgtv",
        "info": "Huangguo Video một website khác nhưng nội dung cũng khác của Huangguo",
        "baseUrl": SITE,
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/huangguovideo.png",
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

function catelist() {
    var items = [];
    for (var i = 0; i < CATS.length; i++) {
        items.push({
            "id": CATS[i].slug,
            "title": CATS[i].name,
            "quality": "",
            "episode_current": "Thể loại",
            "posterUrl": "", "backdropUrl": "",
            "isFolder": true, "year": "", "lang": ""
        });
    }
    return JSON.stringify(items);
}

function getHomeSections() {
    return JSON.stringify([
        { "slug": "/series",  "title": "Phim bộ",      "type": "Horizontal" },
        { "slug": "/short",   "title": "Phim ngắn",    "type": "Horizontal" },
        { "slug": "/updates", "title": "Mới cập nhật",       "type": "Grid" }
    ]);
}

function getLISTmenu() {
    try{
      return `[
        {"link":"/updates","name":"Mới Cập Nhật"},
        {"link":"/series","name":"Phim Bộ"},
        {"link":"/short","name":"Phim Ngắn"},
        {"link":"/mv","name":"Nhạc"},
        {"link":"/clip","name":"Clip"},
        {"link":"/ranking","name":"Bảng Xếp Hạng"}
      ]`;
    } catch(e){
      log("getLISTmenu[err]:\n " + e);
      return `[
        {"link":"/updates","name":"Đang lỗi getLISTmenu()"}
      ]`;
    }
  }




function getPrimaryCategories() {
    try { return JSON.stringify(buildMenu(getLISTmenu())); }
    catch (e) { return JSON.stringify([]); }
}

function getFilterConfig() {
    try {
        return JSON.stringify({ category: buildMenu(getLISTmenu(), "filter") });
    } catch (e) { return JSON.stringify({ category: [] }); }
}


// ============ HELPERS ============
function fix(u) {
    if (!u) return "";
    if (u.indexOf("//") === 0) return "https:" + u;
    if (u.indexOf("/") === 0) return SITE + u;
    return u;
}

function abs(base, u) {
    if (!u) return "";
    if (u.indexOf("http") === 0) return u;
    try { return new URL(u, base).href; } catch (e) { return fix(u); }
}

function stripTags(s) {
    return String(s || "").replace(/<[^>]*>/g, "").trim();
}

function decodeHtml(s) {
    return String(s || "")
        .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'")
        .replace(/\\u0026/g, "&");
}

function img(p) {
    p = decodeHtml(p || "");
    if (!p) return "";
    if (p.indexOf("http") !== 0) p = fix(p);
    return p;
}

function getHtml(url, referer) {
    var headers = {};
    for (var k in HEADERS) headers[k] = HEADERS[k];
    if (referer) headers["Referer"] = referer;
    var res = httpRequest(url, { method: "GET", headers: headers });
    return res && res.body ? res.body : String(res || "");
}

// ============ BUILD URL ============
function getUrlList(slug, filtersJson) {
    var page = 1;
    if (filtersJson) {
        try {
            var f = JSON.parse(filtersJson.replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":'));
            page = parseInt(f.page) || 1;
            if (f.category) {
                if (Array.isArray(f.category) && f.category.length > 0) slug = f.category[0].slug;
                else if (typeof f.category === "string") slug = f.category;
            }
        } catch (e) { log("getUrlList: " + e); }
    }

    var token = slug || "/updates";
    if (token.indexOf("http") === 0) {
        try {
            var u0 = new URL(token);
            token = u0.pathname + (u0.search || "");
        } catch (e) {}
    }
    if (token.indexOf("/") !== 0) token = "/" + token;
    var path = SLUG_URL[token] || token;

    var url = SITE + path;
    if (page > 1 && !/[?&]page=\d+/i.test(url)) {
        url += (url.indexOf("?") >= 0 ? "&" : "?") + "page=" + page;
    }

    log("[huangguo] list url: " + url);
    return url;
}

// ============ TRANSLATE (giống huangguoai) ============
var TRANS_WORKER = "https://trans.alokillgtv02.workers.dev";
var CACHE_WORKER = "https://transstore.alokillgtv03.workers.dev";
var TRANS_SEP = "|||";
var TRANS_BATCH = 10;

function translateBatch(texts) {
    if (!texts || !texts.length) return [];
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
            if (parts.length === chunk.length) translated = parts;
            else log("[translate] lệch số phần: " + parts.length + " vs " + chunk.length);
        } catch (e) { log("[translate] batch err: " + e); }
        if (!translated) translated = chunk.slice();
        for (var i = 0; i < translated.length; i++) results.push(translated[i]);
    }
    return results;
}

function extractCategory(slug) {
    if (!slug) return "unknown";
    return String(slug).replace(/^\/+|\/+$/g, "").replace(/\//g, "-") || "home";
}

function fetchTransCache(category) {
    try {
        var res = httpRequest(CACHE_WORKER + "/trans-cache?key=" + encodeURIComponent(category), { method: "GET" });
        var data = JSON.parse((res && res.body) ? String(res.body) : "{}");
        if (data && data.ok && data.data) {
            log("[cache] hit " + data.count + " items cho '" + category + "'");
            return data.data;
        }
    } catch (e) { log("[cache] fetch err: " + e); }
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
        log("[cache] save: " + ((res && res.body) ? res.body : ""));
    } catch (e) { log("[cache] save err: " + e); }
}

function translateCards(cards, category) {
    if (!cards || !cards.length) return cards;
    var cache = fetchTransCache(category);
    var missingIdx = [], hitCount = 0;
    for (var i = 0; i < cards.length; i++) {
        var hit = cache[cards[i].vid];
        if (hit && hit.t) {
            cards[i].title = hit.t;
            if (hit.r) cards[i].remarks = hit.r;
            hitCount++;
        } else missingIdx.push(i);
    }
    log("[translate] " + hitCount + " cache hit, " + missingIdx.length + " cần dịch mới");
    if (!missingIdx.length) return cards;

    var texts = [], map = [];
    for (var k = 0; k < missingIdx.length; k++) {
        var c = cards[missingIdx[k]];
        var entry = { cardIdx: missingIdx[k], titleIdx: -1, remarksIdx: -1 };
        if (c.title) { entry.titleIdx = texts.length; texts.push(c.title); }
        if (c.remarks) { entry.remarksIdx = texts.length; texts.push(c.remarks); }
        map.push(entry);
    }
    var translated = translateBatch(texts);

    var newItems = [];
    for (var j = 0; j < map.length; j++) {
        var m = map[j], card = cards[m.cardIdx];
        if (m.titleIdx >= 0) card.title = translated[m.titleIdx] || card.title;
        if (m.remarksIdx >= 0) card.remarks = translated[m.remarksIdx] || card.remarks;
        newItems.push({ vid: card.vid, t: card.title || "", r: card.remarks || "" });
    }
    saveTransCache(category, newItems);
    return cards;
}

// ============ PARSE CARDS ============
function parseCards(html) {
    var list = [], seen = {};
    if (!html) return list;
    var re = /<article class="video-card[\s\S]*?<\/article>/g;
    var m;
    while ((m = re.exec(html)) !== null) {
        var block = m[0];
        try {
            var hrefM = block.match(/<a\s+href="([^"]+)"/);
            if (!hrefM) continue;
            var href = hrefM[1];
            if (href.indexOf("/series/") !== 0 && href.indexOf("/video/") !== 0) continue;
            var slugM = href.match(/\/(?:series|video)\/([A-Za-z0-9]+)/);
            if (!slugM) continue;
            var slug = slugM[1];
            if (seen[slug]) continue;
            seen[slug] = true;

            // poster + alt
            var imgM = block.match(/<img[^>]*>/);
            var poster = "", title = "";
            if (imgM) {
                var s = imgM[0].match(/\bsrc="([^"]+)"/); if (s) poster = s[1];
                var a = imgM[0].match(/\balt="([^"]*)"/); if (a) title = a[1];
            }
            if (!title) {
                var tM = block.match(/font-display[^>]*>([^<]*)<\/p>/);
                if (tM) title = tM[1];
            }
            title = decodeHtml(stripTags(title));

            // rating + ep label
            var ratingM = block.match(/viewer-rating-badge[^>]*>([^<]*)</);
            var rating = ratingM ? ratingM[1] : "";
            var epM = block.match(/bg-black\/55[^>]*>([^<]*)</);
            var remarks = epM ? decodeHtml(epM[1]) : "";

            list.push({
                vid: slug,
                href: href,
                title: title,
                poster: poster,
                rating: rating,
                remarks: remarks,
                isSeries: href.indexOf("/series/") === 0
            });
        } catch (e) {}
    }
    return list;
}

// 更新至第8集 -> Tập 8 ; 全8集 -> Tập 8 ; else giữ nguyên
function epConvert(r) {
    if (!r) return "";
    var m = r.match(/更新至\s*第?\s*(\d+)\s*集/);
    if (m) return "Tập " + m[1];
    m = r.match(/全\s*(\d+)\s*集/);
    if (m) return "Tập " + m[1];
    m = r.match(/(\d+)\s*集/);
    if (m) return "Tập " + m[1];
    return r;
}

// ============ PARSE LIST ============
function parseListResponse(html, url) {
    try {
        var rawHtml = html;
        var realUrl = url || "";
        var vm = realUrl.match(/[?&]url=([^&]+)/i);
        if (vm && /vax\.local/i.test(realUrl)) realUrl = decodeURIComponent(vm[1]);
        var lm = realUrl ? realUrl.match(/linkfetch=([\s\S]+)/i) : null;
        if (lm) {
            rawHtml = getHtml(decodeURIComponent(lm[1]));
        } else if (!rawHtml || rawHtml.length < 500) {
            rawHtml = getHtml(realUrl);
        }
        if (!rawHtml) throw new Error("Không có HTML");

        var cards = parseCards(rawHtml);
        log("[huangguo] parsed " + cards.length + " cards");

        var category = extractCategoryFromUrl(url);
        cards = translateCards(cards, category);

        var items = [];
        for (var i = 0; i < cards.length; i++) {
            var c = cards[i];
            var epi = epConvert(c.remarks).replace(/đã cập nhật lên|cập nhật lên|đã cập nhật đến|đã cập nhật|/i,"");
            var type = c.isSeries ? "Playlist" : "Video";
            var poster = img(c.poster);
            items.push({
                "id": SITE + c.href,
                "title": c.title,
                "quality": epi,
                "episode_current": type,
                "posterUrl": poster,
                "backdropUrl": poster,
                "year": "",
                "lang": ""
            });
        }

        return JSON.stringify({
            "items": items,
            "pagination": { "currentPage": 1, "totalPages": 9999 }
        });
    } catch (e) {
        log("parseListResponse[err]: " + e);
        return JSON.stringify({ "items": [], "pagination": { "currentPage": 1, "totalPages": 1 } });
    }
}

function extractCategoryFromUrl(url) {
    try {
        var target = url || "";
        var lm = target.match(/linkfetch=([\s\S]+)/i);
        if (lm) target = decodeURIComponent(lm[1]);
        var vm = target.match(/[?&]url=([^&]+)/i);
        if (vm && /vax\.local/i.test(target)) target = decodeURIComponent(vm[1]);
        var u = new URL(target, SITE);
        var p = u.pathname.replace(/^\/+|\/+$/g, "");
        var cat = u.searchParams.get("category");
        if (cat) p += "-c" + cat;
        var q = u.searchParams.get("q");
        if (q) p += "-q-" + q;
        return p.replace(/\//g, "-") || "home";
    } catch (e) { return "unknown"; }
}

// ============ DETAIL ============
function getUrlDetail(slug, datasend) {
    try {
        if (slug && slug.indexOf("http") === 0) {
            var i = slug.indexOf("|data:");
            return i !== -1 ? slug.slice(0, i) : slug;
        }
        return "";
    } catch (e) { log("getUrlDetail[err]: " + e); return ""; }
}

// Bóc số tập từ tên: "Tập 5", "第5集", "EP 12", "5.5", "OVA 3"
function extractEpNum(name, url) {
    var s = String(name || "");
    var m = s.match(/(?:tập|第|ep|episode)\s*(\d+(?:\.\d+)?)/i);
    if (m) return parseFloat(m[1]);
    m = s.match(/(\d+(?:\.\d+)?)/);
    if (m) return parseFloat(m[1]);
    // Fallback từ URL cuối
    var u = String(url || "");
    var um = u.match(/(\d+)(?:\.html?)?$/);
    if (um) return parseFloat(um[1]);
    return null;
}

function sortEpItems(items) {
    items.sort(function (a, b) {
        var an = extractEpNum(a.name, a.id || a.url);
        var bn = extractEpNum(b.name, b.id || b.url);
        if (an !== null && bn !== null) return an - bn;
        if (an !== null) return -1;
        if (bn !== null) return 1;
        return 0;
    });
    return items;
}


function parseMovieDetail(html, url) {
    try {
        var realUrl = url || "";
        var vm = realUrl.match(/[?&]url=([^&]+)/i);
        if (vm && /vax\.local/i.test(realUrl)) realUrl = decodeURIComponent(vm[1]);
        url = realUrl || url;
        if (!html || html.length < 800) html = getHtml(url);
        var isSeries = /\/series\//.test(url);

        // TITLE
        var title = "";
        var tm = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        if (tm) title = stripTags(tm[1]);
        if (!title) {
            var tt = html.match(/<title>([^<]*)<\/title>/i);
            if (tt) title = tt[1].split("·")[0].trim();
        }
        title = decodeHtml(title) || "Huangguo";

        // POSTER
        var poster = "";
        var pm = html.match(/data-poster="([^"]+)"/i) ||
                 html.match(/property="og:image"\s+content="([^"]+)"/i) ||
                 html.match(/<img[^>]*src="([^"]*cover[^"]*)"/i);
        if (pm) poster = decodeHtml(pm[1]);

        // DESCRIPTION
        var description = "";
        var dm = html.match(/whitespace-pre-wrap">([\s\S]*?)<\/p>/i) ||
                 html.match(/property="og:description"\s+content="([^"]*)"/i);
        if (dm) description = decodeHtml(stripTags(dm[1]));

        // EPISODES
        var episodes = [];
        if (isSeries) {
            var are = /<a\b([^>]*series-ep-chip[^>]*)>/g;
            var am;
            while ((am = are.exec(html)) !== null) {
                var attrs = am[1];
                var hm = attrs.match(/href="([^"]+)"/);
                if (!hm) continue;
                var tim = attrs.match(/title="([^"]*)"/);
                var name = tim ? tim[1].split("·")[0].trim() : "";
                name = name.replace(/第\s*(\d+)\s*集/, "Tập $1");
                if (!name) name = "Tập " + (episodes.length + 1);
                episodes.push({ name: name, url: fix(hm[1]) });
            }
            episodes.reverse();
        }
        if (!episodes.length) episodes.push({ name: "Xem Ngay", url: url });

        // Dịch title + giới thiệu
        var tr = translateBatch([title, description]);
        title = tr[0] || title;
        description = tr[1] || description;

        // Build mảng tạm (chưa có slug) → sort → gán slug theo thứ tự mới
        var tmp = [];
        for (var k = 0; k < episodes.length; k++) {
            var playLink = episodes[k].url;
            tmp.push({
                name: episodes[k].name,
                url: playLink,
                baseId: playLink
            });
        }
        
        sortEpItems(tmp);
        
        var epItems = [];
        for (var k2 = 0; k2 < tmp.length; k2++) {
            epItems.push({
                id: tmp[k2].baseId,
                name: tmp[k2].name,
                slug: "tap-" + (k2 + 1),
                ids: [{ name: "Server 1", url: tmp[k2].baseId }]
            });
        }
        var posterP = img(poster);

        return JSON.stringify({
            id: url,
            title: title,
            originName: "",
            posterUrl: posterP,
            backdropUrl: posterP,
            description: description,
            quality: "",
            year: "",
            rating: "",
            status: episodes.length + " tập",
            category: "",
            episode_current: "",
            servers: [{ name: "Server", episodes: epItems }],
            duration: "", casts: "", director: "", country: "", lang: "", extra: ""
        });
    } catch (e) {
        log("parseMovieDetail[err]: " + e);
        return JSON.stringify({ id: url, title: "Lỗi", description: String(e), servers: [] });
    }
}


function parseDetailResponse(html, url) {
    try {
        var playUrl = url || "";
        var m = playUrl.match(/[?&]url=([^&]+)/);
        if (m) playUrl = decodeURIComponent(m[1]);
        log("[huangguo] play page: " + playUrl);

        var page = (html && html.indexOf("data-hls=") >= 0) ? html : getHtml(playUrl, SITE + "/");
        var hlsM = page.match(/data-hls="([^"]+)"/i);
        var master = hlsM ? fix(decodeHtml(hlsM[1])) : "";
        log("[huangguo] master=" + master);
        if (!master) throw new Error("Không tìm thấy data-hls");

        var fetchHdrs = {
            "User-Agent": UA,
            "Referer": playUrl,
            "Origin": SITE,
            "Accept": "*/*",
            "Accept-Language": "vi-VN,vi;q=0.9,en;q=0.8"
        };
        var cookieStr = "";
        try { cookieStr = getCookie(SITE) || ""; } catch (e) {}
        if (cookieStr) fetchHdrs["Cookie"] = cookieStr;

        var masterText = "";
        try {
            var mRes = httpRequest(master, { method: "GET", headers: fetchHdrs });
            masterText = (mRes && mRes.body) ? String(mRes.body) : "";
        } catch (e) { log("[huangguo] master fetch err: " + e); }

        log("[huangguo] master fetch len=" + masterText.length +
            " head=" + masterText.substring(0, 120).replace(/[\r\n]+/g, " | "));

        if (masterText.indexOf("#EXTM3U") === 0) {
            log("[huangguo] ✅ NATIVE m3u8Content path (return master)");

            // Trả nguyên master, để ExoPlayer/HLS.js tự chọn variant
            var subs = [];
            var subRe = /#EXT-X-MEDIA:[^\r\n]*TYPE=SUBTITLES[^\r\n]*/g;
            var smm;
            while ((smm = subRe.exec(masterText)) !== null) {
                var line = smm[0];
                var uri = (line.match(/URI="([^"]+)"/) || [])[1];
                var nm = (line.match(/NAME="([^"]*)"/) || [])[1] ||
                         (line.match(/LANGUAGE="([^"]*)"/) || [])[1] || ("Sub " + (subs.length + 1));
                if (uri) subs.push({ "lang": nm, "url": abs(master, decodeHtml(uri)) });
            }

            return JSON.stringify({
                "m3u8Content": masterText,
                "baseUrl": master,
                "url": master,
                "mimeType": "application/x-mpegURL",
                "isEmbed": false,
                "headers": {
                    "User-Agent": UA,
                    "Referer": playUrl,
                    "Origin": SITE
                },
                "subtitles": subs
            });
        }

        // Nếu chưa fetch được masterText qua sync httpRequest, trả trực tiếp URL master.m3u8 cho player
        return JSON.stringify({
            "url": master,
            "mimeType": "application/x-mpegURL",
            "isEmbed": false,
            "headers": {
                "User-Agent": UA,
                "Referer": playUrl,
                "Origin": SITE
            },
            "subtitles": []
        });
    } catch (e) {
        log("parseDetailResponse[err]: " + e);
        return JSON.stringify({
            url: "https://vaxplugin.alokillgtv.workers.dev/blankvd.mp4",
            mimeType: "video/mp4",
            isEmbed: false,
            headers: {},
            subtitles: []
        });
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
    var url = SITE + "/search?q=" + encodeURIComponent(keyword);
    if (page > 1) url += "&page=" + page;
    return url;
}

// ============ STUBS & MENU ============
function getUrlCountries()  { return ""; }
function getUrlYears()      { return ""; }
function getUrlCategories() { return ""; }

function parseCategoriesResponse(apiResponseJson) {
    try {
        var listurl = getLISTmenu();
        var menulist = buildMenu(listurl);
        return JSON.stringify(menulist);
    } catch (e) {
        log("parseCategoriesResponse[err]:\n " + e);
        return JSON.stringify([]);
    }
}
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html)     { return "[]"; }

function parseSearchResponse(html, url) {
    try {
        log("parseSearchResponse[url]: \n" + url);
        return parseListResponse(html, url);
    } catch (e) {
        log("parseSearchResponse[err]:\n " + e);
        return JSON.stringify({
            "items": [],
            "pagination": {
                "currentPage": 1,
                "totalPages": 1
            }
        });
    }
}
  // Hàm chuyển đổi text html %20 sang text thuần
  function buildMenu(menuStr, type) { 
      var menuArray = JSON.parse(menuStr); 
      let menulist = []; 
      if (!menuArray || !Array.isArray(menuArray)) return menulist; 
      var typeStr = type !== undefined ? String(type).trim() : undefined; 
      for (var i = 0; i < menuArray.length; i++) { 
          var item = menuArray[i]; 
          if (!item) continue; 
          var link = item.link ? String(item.link).trim() : ""; 
          var name = item.name ? String(item.name).trim() : ""; 
          if (!link || !name) continue; 
          var menuItem = {}; 
          if (typeStr === "false") { 
              menuItem = { "slug": link, "title": name, "type": "Horizontal" }; 
          } else if (typeStr === "true") { 
              menuItem = { "slug": link, "title": name, "type": "Grid" }; 
          } else { 
              menuItem = { "slug": link, "name": name }; 
          } 
          menulist.push(menuItem); 
      } 
      return menulist; 
  }
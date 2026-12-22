/* 黄豆短剧 aihuangdou.com - native plugin. */

var HUANGDOU_SITE = "https://aihuangdou.com";
var HUANGDOU_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36";
var HUANGDOU_COVER_ASPECT = 360 / 640;

function huangdouLog(message) {
    try { log("[HUANGDOU] " + message); } catch (e) {}
}

function huangdouBody(response) {
    if (!response) return "";
    if (response.body != null) return String(response.body);
    if (response.text != null) return String(response.text);
    return String(response);
}

function huangdouHeaders(referer) {
    return {
        "User-Agent": HUANGDOU_UA,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "zh-CN,zh;q=0.9",
        "Referer": referer || (HUANGDOU_SITE + "/")
    };
}

function huangdouRequest(url, options) {
    try {
        return httpRequest(url, options || {method: "GET", headers: huangdouHeaders(HUANGDOU_SITE + "/")});
    } catch (e) {
        huangdouLog("HTTP error " + e);
        return null;
    }
}

function huangdouHtml(url, referer) {
    var response = huangdouRequest(url, {method: "GET", headers: huangdouHeaders(referer)});
    var body = huangdouBody(response);
    huangdouLog("GET " + url + " status=" + (response && (response.status || response.statusCode) || "unknown") + " body=" + body.length);
    return body;
}

function huangdouAbs(value) {
    var text = String(value || "").trim();
    if (!text) return "";
    if (/^https?:\/\//i.test(text)) return text;
    if (text.indexOf("//") === 0) return "https:" + text;
    if (text.charAt(0) === "/") return HUANGDOU_SITE + text;
    return HUANGDOU_SITE + "/" + text;
}

function huangdouText(value) {
    return String(value || "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'").replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(parseInt(n, 10)); }).trim();
}

var HUANGDOU_TRANS_WORKER = "https://trans.alokillgtv02.workers.dev";
var HUANGDOU_CACHE_WORKER = "https://transstore.alokillgtv03.workers.dev";
var HUANGDOU_CACHE_KEY = "huangdou-vi-v1";
var HUANGDOU_IMAGE_WORKER = "https://huangguoai.alokillgtv02.workers.dev/?url=";

function huangdouPoster(url) {
    var value = huangdouAbs(String(url || "").replace(/&amp;|&#38;/g, "&"));
    if (!value || /\/drama-loading\.png(?:[?#]|$)/i.test(value)) return "";
    return value.indexOf(HUANGDOU_SITE + "/static/") === 0 ? value : HUANGDOU_IMAGE_WORKER + encodeURIComponent(value);
}
function huangdouResponseOk(response) {
    var status = Number(response && (response.status || response.statusCode)) || 0;
    return !!response && !response.deferred && response.isSuccessful !== false && (!status || (status >= 200 && status < 300));
}
function huangdouCacheGet(key) {
    try {
        var response = huangdouRequest(HUANGDOU_CACHE_WORKER + "/trans-cache?key=" + encodeURIComponent(key), {method: "GET"});
        if (!huangdouResponseOk(response)) return {};
        var data = JSON.parse(huangdouBody(response));
        return data && data.ok && data.data && typeof data.data === "object" ? data.data : {};
    } catch (e) { huangdouLog("cache get error=" + e); return {}; }
}
function huangdouCacheSave(key, items) {
    if (!items.length) return;
    try {
        var response = huangdouRequest(HUANGDOU_CACHE_WORKER + "/trans-cache", {
            method: "POST", headers: {"Content-Type": "application/json"},
            body: JSON.stringify({key: key, items: items})
        });
        if (!response || !response.deferred) {
            var saved = huangdouResponseOk(response) && JSON.parse(huangdouBody(response));
            huangdouLog("cache save key=" + key + " items=" + items.length + " ok=" + !!(saved && saved.ok));
        }
    } catch (e) { huangdouLog("cache save error=" + e); }
}
function huangdouTranslate(texts) {
    var out = [], sep = "|||";
    for (var start = 0; start < texts.length; start += 10) {
        var chunk = texts.slice(start, start + 10), translated = [];
        try {
            var response = huangdouRequest(HUANGDOU_TRANS_WORKER + "/?text=" + encodeURIComponent(chunk.join(sep)) + "&sl=auto&tl=vi", {method: "GET"});
            var body = huangdouResponseOk(response) ? huangdouBody(response).trim() : "";
            if (body && !/^[<{]/.test(body)) translated = body.split(/\s*\|\|\|\s*/);
        } catch (e) {}
        for (var i = 0; i < chunk.length; i++) {
            var value = translated.length === chunk.length ? translated[i].trim() : "";
            out.push(value && value !== chunk[i] ? value : "");
        }
    }
    return out;
}
function huangdouTranslateCards(cards) {
    if (!cards.length) return cards;
    var cache = huangdouCacheGet(HUANGDOU_CACHE_KEY) || {}, missing = [], texts = [], saved = [];
    for (var i = 0; i < cards.length; i++) {
        var hit = cache[cards[i].id];
        if (hit && hit.t) { cards[i].title = hit.t; continue; }
        missing.push(i); texts.push(cards[i].title);
    }
    if (!missing.length) return cards;
    var translated = huangdouTranslate(texts);
    for (var j = 0; j < missing.length; j++) {
        var card = cards[missing[j]];
        if (!translated[j]) continue;
        card.title = translated[j];
        saved.push({vid: card.id, t: card.title, r: ""});
    }
    huangdouCacheSave(HUANGDOU_CACHE_KEY, saved);
    return cards;
}

function huangdouPage(url) {
    var text = String(url || "");
    var wrapped = text.match(/[?&]linkfetch=([^&]+)/i);
    if (wrapped) {
        try { text = decodeURIComponent(wrapped[1]); } catch (e) { text = wrapped[1]; }
    }
    var match = text.match(/[?&]page=(\d+)/i) || text.match(/\/search\/video\/[^/?#]+\/([1-9]\d*)\//i);
    return match ? Math.max(1, parseInt(match[1], 10) || 1) : 1;
}

function huangdouId(value) {
    var text = String(value || "");
    var match = text.match(/(?:drama|video)\/(\d+)/i);
    return match ? match[1] : (/^[1-9]\d*$/.test(text) ? text : "");
}

function huangdouImage(img) {
    if (!img || !img.elements || !img.elements.length) return "";
    return huangdouAbs(img.attr("data-src") || img.attr("src") || "");
}

function huangdouManifest() {
    return JSON.stringify({
        id: "huangdou",
        name: "Huangdou",
        version: "1.0.3",
        author: "Alokillgtv",
        info: "Phim XXX AI có nội dung, siêu hay, siêu hấp dẫn.",
        BASEURL: HUANGDOU_SITE,
        iconUrl: "https://vaxplugin.alokillgtv.workers.dev/img/icon2/huangdou.png",
        isEnabled: true,
        isAdult: false,
        adblock: true,
        type: "MOVIE",
        playerType: "exoplayer",
        debug: true,
        headers: {Referer: HUANGDOU_SITE + "/", Origin: HUANGDOU_SITE}
    });
}

function getManifest() { return huangdouManifest(); }
function getHomeSections() {
    return JSON.stringify([
        {slug: "ranking-hot", title: "Bảng xếp hạng", type: "Horizontal"},
        {slug: "recommend", title: "Đề xuất", type: "Horizontal"},
        {slug: "category-duanju", title: "Phim ngắn AI", type: "Grid"}
    ]);
}
function getPrimaryCategories() {
    return JSON.stringify([
        {name: "Đề xuất", slug: "recommend"},
        {name: "Bảng phổ biến", slug: "ranking-hot"},
        {name: "Bảng đề xuất", slug: "ranking-week"},
        {name: "Bảng tiềm năng", slug: "ranking-rising"},
        {name: "Phim ngắn AI", slug: "category-duanju"},
        {name: "Hoạt hình AI", slug: "category-manju"},
        {name: "AI cải biên", slug: "category-mogai"}
    ]);
}
function getFilterConfig() {
    return JSON.stringify({category: JSON.parse(getPrimaryCategories()), sort: [
        {name: "Phổ biến", value: "hot"},
        {name: "Mới nhất", value: "new"},
        {name: "Điểm cao", value: "score"},
        {name: "Lượt lưu", value: "collect"}
    ]});
}

function huangdouCardList(html, ranking) {
    var result = [], seen = {}, root = _$(html);
    var selector = ranking ? ".rank-lead, .rank-runner, .rank-row" : ".drama-card";
    var cards = root.find(selector);
    huangdouLog("card selector=" + selector + " found=" + cards.elements.length);
    function addCard(card, hero) {
        var href = "";
        card.find("a").each(function () {
            var candidate = this.attr("href") || "";
            if (!href && /\/drama\/[1-9]\d*/i.test(candidate)) href = candidate;
        });
        if (hero && !href) href = card.attr("data-url") || "";
        var match = href.match(/\/drama\/([1-9]\d*)\/?/);
        var img = card.find("img");
        var title = hero ? huangdouText(card.attr("data-title")) : huangdouText(card.find("h3").text() || card.find("h2").text() || card.find("a").first().text());
        var poster = hero ? huangdouAbs(card.attr("data-cover") || card.attr("data-direct-cover") || huangdouImage(img)) : huangdouImage(img);
        if (!match || !title || !poster || seen[match[1]]) return;
        seen[match[1]] = true;
        var width = Number(img.attr("width")), height = Number(img.attr("height"));
        var score = parseFloat(hero ? card.attr("data-score") : huangdouText(card.find(".card-score").text()));
        result.push({
            id: match[1],
            title: title,
            posterUrl: huangdouPoster(poster),
            backdropUrl: huangdouPoster(poster),
            quality: hero ? "" : huangdouText(card.find(".eps-flag").text()),
            rating: score > 0 ? score : "",
            coverAspect: width > 0 && height > 0 ? width / height : HUANGDOU_COVER_ASPECT
        });
    }
    cards.each(function () { addCard(this, false); });
    if (!ranking) {
        var heroes = root.find(".hero-card");
        huangdouLog("hero cards found=" + heroes.elements.length);
        heroes.each(function () { addCard(this, true); });
    }
    return result;
}

function huangdouList(html, page, ranking) {
    huangdouLog("parse html=" + String(html || "").length);
    var items = huangdouTranslateCards(huangdouCardList(html, ranking));
    var pager = _$(html).find("[data-page-jump]");
    var total = pager.elements.length ? Number(pager.attr("data-pages")) || 1 : 1;
    huangdouLog("list page=" + page + " ranking=" + ranking + " items=" + items.length + " total=" + total);
    //console.log("item\n" + JSON.stringify(items))
    items.forEach(function(item,index){
      items[index].quality = items[index].quality.replace("更新中","Đang Chiếu: ").replace("完结","Hoàn Tất: ").replace("集"," Tập")
    })
    return JSON.stringify({items: items, pagination: {currentPage: page, totalPages: total}});
    
}

function getUrlList(slug, filtersJson) {
    var page = 1, sort = "hot";
    try {
        var filters = JSON.parse(filtersJson || "{}");
        page = Math.max(1, Number(filters.page) || 1);
        sort = String(filters.sort || "hot");
    } catch (e) {}
    slug = String(slug || "recommend");
    var url = HUANGDOU_SITE + "/";
    if (slug === "ranking-hot" || slug === "ranking-week" || slug === "ranking-rising") {
        var rank = slug === "ranking-hot" ? "" : slug.replace("ranking-", "") + "/";
        url += "rankings/" + rank;
    } else if (slug.indexOf("category-") === 0) {
        var category = slug.replace("category-", "");
        var channel = category === "manju" ? "dongman-sm" : (category === "mogai" ? "videos" : "duanju");
        url += "api/list/fragment?scope=ninechannel&key=" + encodeURIComponent(channel) + "&sort=" + encodeURIComponent(sort) + "&page=" + page;
    } else {
        url += "?page=" + page;
    }
    return url;
}
function getUrlSearch(keyword, filtersJson) {
    var page = 1;
    try { page = Math.max(1, Number(JSON.parse(filtersJson || "{}").page) || 1); } catch (e) {}
    return HUANGDOU_SITE + "/search/video/" + encodeURIComponent(String(keyword || "").trim()) + "/" + (page > 1 ? page + "/" : "");
}
function getUrlDetail(value) {
    var id = huangdouId(value);
    return id ? HUANGDOU_SITE + "/drama/" + id + "/" : String(value || "");
}

function huangdouFetchedHtml(html, url) {
    var source = String(url || "").match(/[?&]linkfetch=([^&]+)/i);
    if (!source) return html;
    var target = "";
    try { target = decodeURIComponent(source[1]); } catch (e) { target = source[1]; }
    if (!/^https?:\/\//i.test(target)) return html;
    huangdouLog("unwrap linkfetch=" + target);
    return huangdouHtml(target, target);
}
function parseListResponse(html, url) {
    var page = huangdouPage(url), raw = huangdouFetchedHtml(html, url);
    return huangdouList(raw, page, /\/rankings\//i.test(String(url || "")));
}
function parseSearchResponse(html, url) {
    var raw = huangdouFetchedHtml(html, url);
    return huangdouList(raw, huangdouPage(url), false);
}

function huangdouEpisodes(html, id) {
    var result = [], seen = {}, grid = _$(html).find("#nineEpisodeGrid");
    if (!grid.elements.length) {
        result.push({name: "第1集", ep: "1"});
        return result;
    }
    grid.find("a[href]").each(function () {
        var href = this.attr("href") || "";
        var match = href.match(/\/video\/([1-9]\d*)\/(?:([1-9]\d*)\/)?/);
        if (!match || match[1] !== id) return;
        var ep = match[2] || "1";
        if (seen[ep]) return;
        seen[ep] = true;
        result.push({name: "第" + ep + "集", ep: ep});
    });
    result.sort(function (a, b) { return Number(a.ep) - Number(b.ep); });
    return result.length ? result : [{name: "第1集", ep: "1"}];
}
function parseMovieDetail(html, url, datasend) {
    var id = huangdouId(url), root = _$(html), title = huangdouText(root.find(".detail-top h1").text()) || "黄豆短剧 " + id;
    var description = huangdouText(root.find("#nineDetailIntro").text());
    var detailCache = id ? huangdouCacheGet(HUANGDOU_CACHE_KEY) : {};
    var hit = detailCache[id] || {};
    var translatedTitle = hit.t || (id && /[\u3400-\u9fff]/.test(title) && huangdouTranslate([title])[0]) || "";
    var translatedDescription = description && (hit.r || huangdouTranslate([description])[0]) || "";
    if (id && translatedTitle && (translatedTitle !== hit.t || (translatedDescription && translatedDescription !== hit.r))) {
        huangdouCacheSave(HUANGDOU_CACHE_KEY, [{vid: id, t: translatedTitle, r: translatedDescription || hit.r || ""}]);
    }
    title = translatedTitle || title;
    description = translatedDescription || description;
    var poster = huangdouImage(root.find(".detail-cover img"));
    if (!poster) poster = huangdouImage(root.find("img"));
    var posterProxy = huangdouPoster(poster), episodes = huangdouEpisodes(html, id), epItems = [];
    for (var i = 0; i < episodes.length; i++) {
        epItems.push({name: "Tập " + episodes[i].ep, slug: "video-" + id + "-" + episodes[i].ep, id: HUANGDOU_SITE + "/video/" + id + "/" + episodes[i].ep + "/"});
    }
    return JSON.stringify({id: HUANGDOU_SITE + "/drama/" + id + "/", title: title, posterUrl: posterProxy, backdropUrl: posterProxy, description: description, servers: [{name: "Huangdou", episodes: epItems}]});
}

function huangdouPlayback(id, ep) {
    var endpoint = HUANGDOU_SITE + "/api/videos/" + id + "/episodes/" + ep + "/playback";
    var response = huangdouRequest(endpoint, {
        method: "POST",
        headers: {"Accept": "application/json", "Content-Type": "application/json", "Referer": HUANGDOU_SITE + "/", "Origin": HUANGDOU_SITE, "User-Agent": HUANGDOU_UA},
        body: "{}"
    });
    var body = huangdouBody(response), payload;
    try { payload = JSON.parse(body); } catch (e) { payload = null; }
    var data = payload && payload.data ? payload.data : payload;
    var stream = data && data.streams && data.streams.main ? String(data.streams.main) : "";
    var headers = {"User-Agent": HUANGDOU_UA, Referer: HUANGDOU_SITE + "/", Origin: HUANGDOU_SITE};
    var cdn = data && data.cdn || {};
    if (cdn.authValue) headers[cdn.authKey || "x-cdn-auth"] = String(cdn.authValue);
    if (cdn.app) headers["x-cdn-app"] = String(cdn.app);
    huangdouLog("playback id=" + id + " ep=" + ep + " status=" + (response && response.status || "unknown") + " stream=" + !!stream);
    if (!/^https?:\/\//i.test(stream)) return JSON.stringify({url: "", isEmbed: false, headers: headers});
    return JSON.stringify({url: stream, mimeType: /\.mp4(?:[?#]|$)/i.test(stream) ? "video/mp4" : "application/x-mpegURL", isEmbed: false, headers: headers, subtitles: []});
}
function getStreamLink(episodeId) {
    var text = String(episodeId || ""), match = text.match(/(?:video-)?(\d+)[^\d]+(\d+)/);
    return match ? huangdouPlayback(match[1], match[2]) : JSON.stringify({url: "", isEmbed: false, headers: {}});
}
function parseDetailResponse(html, url) {
    var match = String(url || "").match(/\/video\/(\d+)(?:\/(\d+))?/);
    return match ? huangdouPlayback(match[1], match[2] || "1") : JSON.stringify({url: "", isEmbed: false, headers: {}});
}

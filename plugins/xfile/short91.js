/* 91短剧 / 91crdjai.com - VAX native plugin. */
var N91_SITE = "https://91crdjai.com";
var N91_UA = "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36";
var N91_TRANS = "https://trans.alokillgtv02.workers.dev";
var N91_CACHE = "https://transstore.alokillgtv03.workers.dev";
var N91_CACHE_KEY = "91duanju-vi-v1";
var N91_IMAGE_WORKER = "https://huangguoai.alokillgtv02.workers.dev/?url=";
var N91_ASPECT = 360 / 640;

function n91Log(s) { try { log("[91DUANJU] " + s); } catch (e) {} }
function n91Body(r) { return r ? String(r.body != null ? r.body : (r.text != null ? r.text : "")) : ""; }
function n91Ok(r) { var s = Number(r && (r.status || r.statusCode)) || 0; return !!r && !r.deferred && r.isSuccessful !== false && (!s || (s >= 200 && s < 300)); }
function n91Req(url, opt) { try { return httpRequest(url, opt || {method: "GET"}); } catch (e) { n91Log("HTTP " + e); return null; } }
function n91Abs(v) {
    var s = String(v || "").trim();
    if (!s) return "";
    if (/^https?:\/\//i.test(s)) return s;
    if (s.indexOf("//") === 0) return "https:" + s;
    return N91_SITE + (s.charAt(0) === "/" ? s : "/" + s);
}
function n91Text(v) { return String(v || "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(Number(n)); }).trim(); }
function n91Quality(value) {
    return n91Text(value).replace(/更新中/g, "Đang Chiếu: ").replace(/已更新/g, "Đã Cập Nhật: ").replace(/(?:已)?完结/g, "Hoàn Tất: ").replace(/集|章/g, " Tập").replace(/\s*·\s*/g, " ").replace(/\s+/g, " ").trim();
}
function n91Image(img) {
    if (!img || !img.attr) return "";
    var raw = String(img.attr("data-src") || img.attr("src") || "").trim();
    return /^data:image\//i.test(raw) ? raw : n91Abs(raw);
}
function n91Poster(url) {
    var raw = String(url || "").replace(/&amp;|&#38;/g, "&").trim();
    if (!raw || /^data:image\//i.test(raw) || /drama-loading\.png/i.test(raw)) return "";
    var v = n91Abs(raw);
    if (!v || v.indexOf(N91_IMAGE_WORKER) === 0) return v;
    return N91_IMAGE_WORKER + encodeURIComponent(v);
}
function n91Translate(texts) {
    var out = [], sep = "|||";
    for (var p = 0; p < texts.length; p += 10) {
        var chunk = texts.slice(p, p + 10), parts = [];
        try {
            var r = n91Req(N91_TRANS + "/?text=" + encodeURIComponent(chunk.join(sep)) + "&sl=auto&tl=vi", {method: "GET"});
            var body = n91Ok(r) ? n91Body(r).trim() : "";
            if (body && !/^[<{]/.test(body)) parts = body.split(/\s*\|\|\|\s*/);
        } catch (e) {}
        for (var i = 0; i < chunk.length; i++) out.push(parts.length === chunk.length && parts[i] && parts[i] !== chunk[i] ? parts[i].trim() : "");
    }
    return out;
}
function n91CacheGet() {
    try {
        var r = n91Req(N91_CACHE + "/trans-cache?key=" + encodeURIComponent(N91_CACHE_KEY), {method: "GET"});
        var d = n91Ok(r) ? JSON.parse(n91Body(r)) : null;
        return d && d.ok && d.data ? d.data : {};
    } catch (e) { return {}; }
}
function n91CacheSave(items) {
    if (!items || !items.length) return;
    try { n91Req(N91_CACHE + "/trans-cache", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({key: N91_CACHE_KEY, items: items})}); } catch (e) {}
}
function n91TranslateItems(items) {
    var cache = n91CacheGet(), missing = [], texts = [], saved = [], i;
    for (i = 0; i < items.length; i++) {
        if (cache[items[i].id] && cache[items[i].id].t) items[i].title = cache[items[i].id].t;
        else { missing.push(i); texts.push(items[i].title); }
    }
    var translated = n91Translate(texts);
    for (i = 0; i < missing.length; i++) if (translated[i]) { items[missing[i]].title = translated[i]; saved.push({vid: items[missing[i]].id, t: translated[i], r: ""}); }
    n91CacheSave(saved);
    return items;
}
function n91Id(value) {
    var s = String(value || ""), m = s.match(/(?:91crdjai\.com\/)?((?:duanju|manju|zhenrenju|shipin)\/[1-9]\d*)/i);
    return m ? m[1] : (/^(?:duanju|manju|zhenrenju|shipin)\/[1-9]\d*$/.test(s) ? s : "");
}
function n91Page(url) { var m = String(url || "").match(/(?:[?&]page=|\/)([1-9]\d*)\/?(?:$|[?#])/); return m ? Number(m[1]) || 1 : 1; }
function n91Html(url) { var r = n91Req(url, {method: "GET", headers: {"User-Agent": N91_UA, "Referer": N91_SITE + "/", "Cache-Control": "no-cache"}}); return n91Body(r); }
function n91Cards(root, recommend) {
    var out = [], seen = {};
    if (!root) return out;
    root.find(recommend ? ".sh-slide" : "a.card").each(function () {
        var card = this, a = recommend ? card.find(".sh-more, .sh-btn").first() : card;
        var id = n91Id(a.attr("href")), title = n91Text(card.find(recommend ? ".sh-title" : "h3").text()), img = card.find(recommend ? ".sh-poster" : ".p-img").first();
        if (!id || !title || !img.elements.length || seen[id]) return;
        seen[id] = true;
        var score = parseFloat(n91Text(card.find(recommend ? ".sh-meta strong" : ".score").text()).replace("★", ""));
        var poster = n91Poster(n91Image(img));
        out.push({id: id, title: title, posterUrl: poster, backdropUrl: poster, coverAspect: N91_ASPECT, quality: n91Quality(card.find(".eps-flag").text()), rating: score || ""});
    });
    return out;
}
function n91List(html, page, recommend) {
    var root = _$(html), body = recommend ? root.find(".shelf-hero").first() : root.find("main").first();
    if (!body.elements.length) body = root;
    var items = n91TranslateItems(n91Cards(body, recommend));
    var pager = root.find(".pager[data-pages]").first(), total = pager.elements.length ? Number(pager.attr("data-pages")) || 1 : 1;
    return JSON.stringify({items: items, pagination: {currentPage: page, totalPages: total}});
}
function getManifest() { 
  return JSON.stringify({
    id: "short91", 
    name: "Short 91 [XXX]", 
    version: "1.0.2", 
    author: "alokillgtv", 
    info: "Phim ngắn AI, hoạt hình và video; hỗ trợ tìm kiếm, dịch Trung-Việt và phát theo tập.", 
    BASEURL: N91_SITE, 
    iconUrl: "https://vaxplugin.alokillgtv.workers.dev/img/icon2/short91.png", 
    isEnabled: true, 
    isAdult: true, 
    type: "MOVIE", 
    playerType: "exoplayer", 
    headers: {Referer: N91_SITE + "/", 
    Origin: N91_SITE}}); }

function getHomeSections() { 
  return JSON.stringify([
    {slug: "recommend", title: "Đề xuất", type: "Horizontal"}, 
    {slug: "ranking", title: "Bảng xếp hạng", type: "Horizontal"}, 
    {slug: "category-duanju", title: "Phim ngắn người lớn", type: "Horizontal"},
    {slug: "category-manju", title: "Hoạt hình người lớn", type: "Horizontal"}, 
    {slug: "category-zhenrenju", title: "Phim người đóng", type: "Horizontal"}, 
    {slug: "category-shipin", title: "Video người lớn", type: "Grid"}]); }

function getPrimaryCategories() { return JSON.stringify([{name: "Đề xuất", slug: "recommend"}, {name: "Bảng xếp hạng", slug: "ranking"}, {name: "Phim ngắn người lớn", slug: "category-duanju"}, {name: "Hoạt hình người lớn", slug: "category-manju"}, {name: "Phim người đóng", slug: "category-zhenrenju"}, {name: "Video người lớn", slug: "category-shipin"}]); }
function getFilterConfig() { return JSON.stringify({sort: [{name: "Phổ biến", value: "hot"}, {name: "Mới nhất", value: "new"}]}); }
function getUrlList(slug, filtersJson) {
    var f = {}; try { f = JSON.parse(filtersJson || "{}"); } catch (e) {}
    var page = Math.max(1, Number(f.page) || 1), sort = String(f.sort || "hot"), category = String(slug || "recommend").replace("category-", "");
    if (/^category-/.test(String(slug))) { var channel = {duanju: "duanju", manju: "dongman-sm", zhenrenju: "zhibo-huifang", shipin: "videos"}[category] || "duanju"; return N91_SITE + "/api/list/fragment?scope=category&key=" + encodeURIComponent(channel) + "&sort=" + encodeURIComponent(sort) + "&page=" + page; }
    if (slug === "ranking") return N91_SITE + "/paihang/" + (page > 1 ? "page/" + page + "/" : "");
    return N91_SITE + "/";
}
function getUrlSearch(keyword, filtersJson) { var f = {}; try { f = JSON.parse(filtersJson || "{}"); } catch (e) {} var p = Math.max(1, Number(f.page) || 1); return N91_SITE + "/search/" + encodeURIComponent(String(keyword || "").trim()) + "/" + (p > 1 ? p + "/" : ""); }
function getUrlDetail(value) { var id = n91Id(value); return id ? N91_SITE + "/" + id + "/" : String(value || ""); }
function parseListResponse(html, url) {
    var path = String(url || "").split(/[?#]/)[0];
    return n91List(html, n91Page(url), path === N91_SITE || path === N91_SITE + "/");
}
function parseSearchResponse(html, url) { return n91List(html, n91Page(url), false); }
function n91Episodes(root, id, path) {
    var out = [], seen = {};
    root.find(".ep-grid a").each(function () { var href = n91Abs(this.attr("href")), m = href.match(new RegExp("/" + id.split("/")[0] + "/" + id.split("/")[1] + "(?:-[^/]+)?/(\\d+)/?$")); if (m && !seen[m[1]]) { seen[m[1]] = true; out.push({name: "Tập " + m[1], id: m[1]}); } });
    out.sort(function (a, b) { return Number(a.id) - Number(b.id); });
    return out.length ? out : [{name: "Tập 1", id: "1"}];
}
function parseMovieDetail(html, url) {
    var id = n91Id(url), root = _$(html), title = n91Text(root.find(".detail-title").text()), cache = n91CacheGet(), hit = cache[id] || {};
    var desc = n91Text(root.find("#viBody").text()), tt = hit.t || n91Translate([title])[0] || title, dd = hit.r || n91Translate([desc])[0] || desc;
    if (id && (tt !== hit.t || dd !== hit.r)) n91CacheSave([{vid: id, t: tt, r: dd}]);
    var poster = n91Poster(n91Image(root.find(".d-poster img").first())), eps = n91Episodes(root, id), list = [];
    for (var i = 0; i < eps.length; i++) list.push({name: eps[i].name, slug: "episode-" + eps[i].id, id: N91_SITE + "/" + id + "/" + eps[i].id + "/", thumb: poster});
    return JSON.stringify({id: N91_SITE + "/" + id + "/", title: tt, posterUrl: poster, backdropUrl: poster, description: dd, servers: [{name: "Short 91", episodes: list}]});
}
function n91Playback(id, ep) {
    var parts = String(id).split("/"), r = n91Req(N91_SITE + "/api/videos/" + parts[1] + "/episodes/" + ep + "/playback", {method: "POST", headers: {"Content-Type": "application/json", "Accept": "application/json", "Referer": N91_SITE + "/", "Origin": N91_SITE}, body: "{}"}), d;
    try { d = JSON.parse(n91Body(r)); } catch (e) { d = null; }
    var data = d && d.data, stream = data && data.streams && data.streams.main, headers = {Referer: N91_SITE + "/", Origin: N91_SITE};
    if (data && data.cdn && data.cdn.authValue) headers[data.cdn.authKey || "x-cdn-auth"] = String(data.cdn.authValue);
    if (data && data.cdn && data.cdn.app) headers["x-cdn-app"] = String(data.cdn.app);
    return JSON.stringify({url: /^https?:\/\//i.test(String(stream || "")) ? stream : "", mimeType: "application/x-mpegURL", isEmbed: false, headers: headers, subtitles: []});
}
function getStreamLink(episodeId) { var m = String(episodeId || "").match(/((?:duanju|manju|zhenrenju|shipin)\/\d+)[^\d]+(\d+)/); return m ? n91Playback(m[1], m[2]) : JSON.stringify({url: "", isEmbed: false, headers: {}}); }
function parseDetailResponse(html, url) { var m = String(url || "").match(/((?:duanju|manju|zhenrenju|shipin)\/\d+)[^\d]+(\d+)/); return m ? n91Playback(m[1], m[2]) : JSON.stringify({url: "", isEmbed: false, headers: {}}); }
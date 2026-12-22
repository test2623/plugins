/* Tik.porn - shortfilm native plugin.
 * Feed/search lấy từ __NEXT_DATA__; datasend giữ playlist để native shortfilm
 * có thể chuyển tiếp các video khi vuốt.
 */
var TP_BASE = "https://tik.porn";
var TP_IMG = "https://image-cdn.tik.porn/";
var TP_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";
var TP_MAX_PLAYLIST = 160;
var TP_LIST_PAGE = 1;
var TP_PAGE_ANCHOR = {};
var TP_PAGE_CURSOR = {};
var TP_ACTIVE_FEED = "recommend";
var TP_POOL = {};

function tpLog(s) { try { log("[Tik.porn] " + s); } catch (e) {} }
function tpAbs(v, base) { try { return new URL(String(v || ""), base || TP_BASE).href; } catch (e) { return String(v || ""); } }
function tpHeaders(ref) { return { "User-Agent": TP_UA, "Referer": ref || (TP_BASE + "/"), "Origin": TP_BASE }; }
function tpReq(url, opt) {
    try { return httpRequest(url, opt || { method: "GET", headers: tpHeaders(TP_BASE + "/") }); }
    catch (e) { tpLog("http error " + e); return null; }
}
function tpBody(r) { return r && r.body != null ? String(r.body) : ""; }
function tpJson(s, d) { try { return JSON.parse(String(s || "")); } catch (e) { return d; } }
function tpB64Encode(s) {
    try { if (typeof BASE64 !== "undefined" && BASE64.encode) return BASE64.encode(String(s)); } catch (e) {}
    var raw = unescape(encodeURIComponent(String(s))), out = "";
    try { return btoa(raw); } catch (e2) { return String(s); }
}
function tpB64Decode(s) {
    try { if (typeof BASE64 !== "undefined" && BASE64.decode) return BASE64.decode(String(s)); } catch (e) {}
    try { return decodeURIComponent(escape(atob(String(s)))); } catch (e2) { return String(s || ""); }
}
function tpUrl(id) { return TP_BASE + "/video/" + encodeURIComponent(String(id)); }
function tpId(v) {
    var s = String(v || "").replace(/[?#].*$/, "").replace(/\/$/, ""), m = s.match(/\/video\/(\d+)$/i);
    return m ? m[1] : (/^[1-9]\d{0,11}$/.test(s) ? s : "");
}
function tpNext(html) {
    var m = String(html || "").match(/<script[^>]+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
    if (!m) return null;
    return tpJson(m[1], null);
}
function tpProps(html) {
    var x = tpNext(html);
    return x && x.props && x.props.pageProps ? x.props.pageProps : {};
}
function tpListFromProps(p) {
    var out = [], candidates = [p.videos && p.videos.data, p.initialRelatedVideos && p.initialRelatedVideos.data, p.initialVideoResults && p.initialVideoResults.data];
    for (var i = 0; i < candidates.length; i++) if (Array.isArray(candidates[i])) out = out.concat(candidates[i]);
    return out;
}
function tpCollectMore(raw, page) {
    var all = raw.slice(), seen = {}, loops = Math.min(8, Math.max(2, page * 2));
    for (var i = 0; i < all.length; i++) seen[String(all[i] && all[i].id)] = true;
    for (var n = 0; n < loops && all.length < page * 24; n++) {
        var last = all[all.length - 1], id = last && last.id;
        if (!id) break;
        var r = tpReq(tpUrl(id), { method: "GET", headers: tpHeaders(tpUrl(id)) });
        var more = tpListFromProps(tpProps(tpBody(r))), added = 0;
        for (var j = 0; j < more.length; j++) {
            var mid = String(more[j] && more[j].id);
            if (mid && !seen[mid]) { seen[mid] = true; all.push(more[j]); added++; }
        }
        if (!added) break;
    }
    return all;
}
function tpPageRows(raw, page) {
    var current = raw.slice(), seen = {}, i, j;
    for (i = 0; i < current.length; i++) seen[String(current[i] && current[i].id)] = true;
    for (var step = 1; step < page; step++) {
        var anchor = current[current.length - 1], id = anchor && anchor.id;
        if (!id) break;
        var r = tpReq(tpUrl(id), { method: "GET", headers: tpHeaders(tpUrl(id)) });
        var next = tpListFromProps(tpProps(tpBody(r))), added = [];
        for (j = 0; j < next.length; j++) {
            var nid = String(next[j] && next[j].id);
            if (nid && !seen[nid]) { seen[nid] = true; added.push(next[j]); }
        }
        if (!added.length) break;
        current = added;
    }
    return current;
}
function tpBuildPool(feed, seed) {
    var pool = TP_POOL[feed] || [], seen = {}, i;
    for (i = 0; i < pool.length; i++) seen[String(pool[i].id)] = true;
    for (i = 0; i < seed.length; i++) if (seed[i] && !seen[String(seed[i].id)]) { seen[String(seed[i].id)] = true; pool.push(seed[i]); }
    var scan = pool.slice(0, 30);
    for (i = 0; i < scan.length && pool.length < 120; i++) {
        var u = tpUrl(scan[i].id), r = tpReq(u, { method: "GET", headers: tpHeaders(u) });
        var more = tpListFromProps(tpProps(tpBody(r)));
        for (var j = 0; j < more.length; j++) if (more[j] && !seen[String(more[j].id)]) { seen[String(more[j].id)] = true; pool.push(more[j]); }
    }
    TP_POOL[feed] = pool;
    return pool;
}
function tpTagNames(v) {
    var out = [], a = Array.isArray(v && v.tags) ? v.tags : [];
    for (var i = 0; i < a.length; i++) if (a[i] && a[i].name) out.push(String(a[i].name));
    if (v && v.action && v.action.name) out.push(String(v.action.name));
    return out;
}
function tpFirstVideo(p) { return p.firstVideo || p.video || (p.videos && p.videos.firstVideo) || null; }
function tpSource(v) {
    var a = [];
    if (v) {
        if (v.source) a.push(v.source);
        if (Array.isArray(v.sources)) a = a.concat(v.sources);
        if (v.video) { a.push(v.video.source); if (Array.isArray(v.video.sources)) a = a.concat(v.video.sources); }
    }
    for (var i = 0; i < a.length; i++) {
        var s = typeof a[i] === "string" ? a[i] : a[i] && (a[i].src || a[i].url || a[i].file);
        if (!s) continue;
        var u = tpAbs(s, TP_BASE), path = u.split("?")[0].toLowerCase();
        if (/\.(?:mp4|m3u8)$/i.test(path)) return u;
    }
    return "";
}
function tpCover(v) {
    return tpAbs(v && (v.poster || v.poster_url || v.posterUrl || v.cover || v.thumbnail || v.thumb || v.backdropUrl), TP_IMG);
}
function tpPosterFromId(id) {
    var s = String(id || "");
    if (!/^\d+$/.test(s)) return "";
    var folder = s.length > 3 ? s.slice(0, -3) : s;
    return TP_IMG + "video/" + folder + "/" + s + "/poster.jpg?ver=2";
}
function tpTitle(v) { return String(v && ((v.metadata && v.metadata.title) || v.action_name || (v.texts && v.texts.title) || v.title || v.name) || "").trim(); }
function tpItem(v) {
    var id = String(v && (v.id != null ? v.id : v.video_id) || "");
    var title = tpTitle(v);
    if (!/^[1-9]\d{0,11}$/.test(id) || !title) return null;
    var thumb = tpCover(v) || tpPosterFromId(id);
    return { id: id, title: title, thumb: thumb, posterUrl: thumb, backdropUrl: thumb, quality: "HD", episode_current: "", duration: v.duration ? String(v.duration) : "" };
}
function tpPlaylist(items) {
    var seen = {}, out = [];
    for (var i = 0; i < (items || []).length && out.length < TP_MAX_PLAYLIST; i++) {
        var it = tpItem(items[i]);
        if (it && !seen[it.id]) { seen[it.id] = true; out.push(it); }
    }
    return tpB64Encode(JSON.stringify(out));
}
function tpDecodePlaylist(ds) {
    try {
        var a = JSON.parse(tpB64Decode(ds || ""));
        return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
}
function tpRotate(list, currentId) {
    var a = (list || []).slice(), at = -1;
    for (var i = 0; i < a.length; i++) if (String(a[i].id) === String(currentId)) { at = i; break; }
    return at > 0 ? a.slice(at).concat(a.slice(0, at)) : a;
}
function tpResult(items, page, hasNext) {
    return JSON.stringify({ items: items, pagination: { currentPage: page || 1, totalPages: hasNext ? 9999 : 1 } });
}

function getManifest() {
    return JSON.stringify({
    id: "tikporn", 
      name: "Tik.porn [XXX]", 
      version: "1.0.2", 
      author: "Alokillgtv",
      info: "Video XXX ngắn dọc Tik.porn, hỗ trợ vuốt và phát liên tục.", 
      baseUrl: TP_BASE,
        
      iconUrl: "https://vaxplugin.alokillgtv.workers.dev/img/icon2/tikporn.png", 
      isEnabled: true,
      isAdult: true, 
      adblock: true, 
      type: "VIDEO", 
      layoutType: "Vertical", 
      orientation: "portrait",
      subtitleCat: false, 
      debug: true, 
      playerType: "exoplayer", headers: tpHeaders(TP_BASE + "/")
    });
}
function getHomeSections() { return JSON.stringify([{ slug: "recommend", title: "Đề xuất", type: "Horizontal" }, { slug: "latest", title: "Mới nhất", type: "Grid" }]); }
function getPrimaryCategories() {
    return JSON.stringify([{ name: "Đề xuất", slug: "recommend" }, { name: "Mới nhất", slug: "latest" }, { name: "Hentai", slug: "tag/hentai" }, { name: "Hentai 3D", slug: "tag/hentai-3d" }, { name: "Facesitting", slug: "action/facesitting" }, { name: "Threesome", slug: "tag/threesome" }, { name: "Nurse", slug: "tag/nurse" }, { name: "Redhead", slug: "tag/redhead" }, { name: "Vintage", slug: "tag/vintage" }]);
}
function getFilterConfig() { return JSON.stringify({ category: JSON.parse(getPrimaryCategories()) }); }
function getUrlList(slug, filtersJson) {
    var p = 1; try { p = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1; } catch (e) {}
    var rawSlug = String(slug || "");
    var s = rawSlug.replace(/^https?:\/\/[^/]+\//, "").replace(/[?].*$/, "").replace(/^\//, "") || TP_ACTIVE_FEED || "recommend";
    if (/^video\/\d+$/i.test(s) || /^video$/i.test(s)) s = TP_ACTIVE_FEED || "recommend";
    TP_ACTIVE_FEED = s;
    var key = s + "|" + (p - 1), anchor = p > 1 ? (TP_PAGE_CURSOR[key] || TP_PAGE_ANCHOR[key]) : "";
    if (!anchor && p > 1) {
        for (var k in TP_PAGE_CURSOR) if (k.indexOf("|" + (p - 1)) >= 0) { anchor = TP_PAGE_CURSOR[k]; break; }
    }
    if (anchor) return TP_BASE + "/video/" + anchor + "?tpfeed=" + encodeURIComponent(s) + "&page=" + p + "&tpcursor=" + encodeURIComponent(anchor);
    if (s === "recommend") return TP_BASE + "/?tpfeed=recommend&page=" + p;
    if (s === "latest") return TP_BASE + "/?tpfeed=latest&page=" + p;
    return TP_BASE + "/" + s.replace(/^\//, "") + "?page=" + p;
}
function getUrlSearch(keyword, filtersJson) {
    var p = 1; try { p = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1; } catch (e) {}
    return TP_BASE + "/?s=" + encodeURIComponent(keyword || "") + "&page=" + p;
}
function getUrlDetail(slug, datasend) { return /^https?:\/\//i.test(String(slug || "")) ? String(slug) : tpUrl(tpId(slug) || slug); }

function parseListResponse(html, url) {
    var p = tpProps(html), raw = tpListFromProps(p), page = parseInt((String(url || "").match(/[?&]page=(\d+)/) || [0, 1])[1], 10) || 1;
    var feedKey = (String(url || "").match(/[?&]tpfeed=([^&]+)/i) || [0, TP_ACTIVE_FEED])[1];
    raw = tpBuildPool(decodeURIComponent(feedKey), raw);
    var allItems = raw.map(tpItem).filter(Boolean), start = (page - 1) * 10;
    items = allItems.slice(start, start + 10); ds = tpPlaylist(allItems);
    for (var i = 0; i < items.length; i++) items[i].datasend = ds;
    tpLog("list items=" + items.length);
    var pag = p.videos && p.videos.pagination, has = pag && pag.hasMore === true;
    if (items.length > 10) items = items.slice(0, 10);
    var feedMatch = String(url || "").match(/[?&]tpfeed=([^&]+)/i), feed = feedMatch ? decodeURIComponent(feedMatch[1]) : TP_ACTIVE_FEED;
    var lastId = String(items.length ? items[items.length - 1].id || "" : "");
    if (lastId) {
        TP_PAGE_ANCHOR[feed + "|" + page] = lastId;
        TP_PAGE_CURSOR[feed + "|" + page] = lastId;
        TP_PAGE_ANCHOR[TP_ACTIVE_FEED + "|" + page] = lastId;
        TP_PAGE_CURSOR[TP_ACTIVE_FEED + "|" + page] = lastId;
    }
    tpLog("page=" + page + " feed=" + feed + " cursor=" + lastId);
    return tpResult(items, page, has || items.length > 0);
}
function parseSearchResponse(html, url) { return parseListResponse(html, url); }

function parseMovieDetail(html, url, datasend) {
    var p = tpProps(html), v = tpFirstVideo(p), id = tpId(url), base = tpDecodePlaylist(datasend);
    var current = tpItem(v) || { id: id, title: "Tik.porn", posterUrl: "", backdropUrl: "" };
    if (!base.length) base = [current];
    var normalized = [];
    for (var n = 0; n < base.length; n++) {
        var normalizedItem = tpItem(base[n]);
        if (normalizedItem) normalized.push(normalizedItem);
    }
    var ordered = tpRotate(normalized, id), eps = [];
    for (var i = 0; i < ordered.length; i++) {
        eps.push({ id: tpUrl(ordered[i].id), name: ordered[i].title || ("Video " + (i + 1)), slug: "video-" + ordered[i].id, thumb: ordered[i].thumb || ordered[i].posterUrl || ordered[i].backdropUrl || "", datasend: datasend || tpPlaylist(ordered) });
    }
    return JSON.stringify({ id: tpUrl(id), title: current.title, originName: current.title, posterUrl: current.posterUrl, backdropUrl: current.backdropUrl, description: "", quality: "HD", servers: [{ name: "Tik.porn", episodes: eps }] });
}

function tpPlayFromHtml(html, url) {
    var p = tpProps(html), v = tpFirstVideo(p), src = tpSource(v);
    if (!src) {
        var m = String(html || "").match(/https?:[^"'\\\s]+\.(?:mp4|m3u8)(?:\?[^"'\\\s]*)?/i);
        src = m ? m[0].replace(/\\u0026/g, "&") : "";
    }
    return JSON.stringify({ url: src, mimeType: /\.m3u8(?:\?|$)/i.test(src) ? "application/x-mpegURL" : "video/mp4", isEmbed: false, headers: tpHeaders(url), subtitles: [] });
}
function getStreamLink(episodeId, datasend) {
    var u = getUrlDetail(episodeId, datasend), r = tpReq(u, { method: "GET", headers: tpHeaders(u) });
    return tpPlayFromHtml(tpBody(r), u);
}
function parseDetailResponse(html, url, datasend) { return tpPlayFromHtml(html, url); }
function parseMovieDetailResponse(html, url, datasend) { return parseMovieDetail(html, url, datasend); }

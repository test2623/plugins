/* RedGifs short videos - native token, catalog and MP4 playback. */

var REDGIFS_BASE = "https://www.redgifs.com";
var REDGIFS_API = "https://api.redgifs.com";
var REDGIFS_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";
var REDGIFS_TOKEN = "";
var REDGIFS_TAG_CACHE = null;
var REDGIFS_TAG_CACHE_TIME = 0;

function redgifsLog(message) {
    try { log("[REDGIFS] " + message); } catch (e) {}
}

redgifsLog("plugin loaded");

function redgifsHeaders(referer) {
    var headers = {
        "User-Agent": REDGIFS_UA,
        "Accept": "application/json, text/plain, */*",
        "Origin": REDGIFS_BASE,
        "Referer": referer || (REDGIFS_BASE + "/")
    };
    return headers;
}

function redgifsBody(response) {
    if (!response) return "";
    if (response.body != null) return String(response.body);
    if (response.text != null) return String(response.text);
    return "";
}

function redgifsStatus(response) {
    return response && (response.statusCode || response.status || response.code) || "unknown";
}

function redgifsRequest(url, options) {
    try {
        return httpRequest(url, options || {method: "GET", headers: redgifsHeaders(REDGIFS_BASE + "/")});
    } catch (e) {
        redgifsLog("HTTP error " + e);
        return null;
    }
}

function redgifsJson(response) {
    try { return JSON.parse(redgifsBody(response)); } catch (e) { return null; }
}

function redgifsAuth() {
    var response = redgifsRequest(REDGIFS_API + "/v2/auth/temporary", {
        method: "GET",
        headers: redgifsHeaders(REDGIFS_BASE + "/")
    });
    var data = redgifsJson(response);
    if (redgifsStatus(response) < 200 || redgifsStatus(response) >= 300 || !data || !data.token) {
        redgifsLog("auth failed status=" + redgifsStatus(response));
        REDGIFS_TOKEN = "";
        return false;
    }
    REDGIFS_TOKEN = String(data.token);
    redgifsLog("auth ok");
    return true;
}

function redgifsApi(path, query, retry) {
    if (!REDGIFS_TOKEN && !redgifsAuth()) return null;
    var url = REDGIFS_API + path;
    var parts = [];
    var key;
    query = query || {};
    for (key in query) {
        if (query[key] == null) continue;
        parts.push(encodeURIComponent(key) + "=" + encodeURIComponent(String(query[key])));
    }
    if (parts.length) url += "?" + parts.join("&");

    var headers = redgifsHeaders(REDGIFS_BASE + "/");
    headers.Authorization = "Bearer " + REDGIFS_TOKEN;
    var response = redgifsRequest(url, {method: "GET", headers: headers});
    if (redgifsStatus(response) === 401 && retry !== false) {
        REDGIFS_TOKEN = "";
        return redgifsApi(path, query, false);
    }
    var data = redgifsJson(response);
    redgifsLog("GET " + path + " status=" + redgifsStatus(response) + " body=" + redgifsBody(response).length);
    return data;
}

function redgifsId(value) {
    var text = String(value || "");
    var match = text.match(/\/watch\/([A-Za-z0-9]{4,32})(?:[/?#]|$)/i);
    if (match) return match[1];
    return /^[A-Za-z0-9]{4,32}$/.test(text) ? text : "";
}

function redgifsUrl(id) {
    return REDGIFS_BASE + "/watch/" + encodeURIComponent(id);
}

function redgifsAbsolute(value) {
    var text = String(value || "").trim();
    return /^https:\/\//i.test(text) ? text : "";
}

function redgifsMp4(urls) {
    var candidates = [urls.hd, urls.sd, urls.silent];
    for (var i = 0; i < candidates.length; i++) {
        var url = redgifsAbsolute(candidates[i]);
        if (/\.mp4$/i.test(url.split(/[?#]/)[0])) return url;
    }
    return "";
}

function redgifsItem(gif) {
    var id = String(gif && gif.id || "");
    var title = String(gif && (gif.title || gif.name) || id).replace(/\s+/g, " ").trim();
    var urls = gif && gif.urls || {};
    var cover = redgifsAbsolute(urls.thumbnail || urls.poster || urls.sd || urls.hd);
    if (!/^[A-Za-z0-9]{4,32}$/.test(id) || !title || !cover || !redgifsMp4(urls)) return null;
    var width = Number(gif.width), height = Number(gif.height);
    return {
        id: id,
        title: title,
        thumb: cover,
        posterUrl: cover,
        backdropUrl: cover,
        duration: Number(gif.duration) || "",
        quality: "HD",
        views: Number(gif.views) || "",
        url: redgifsUrl(id)
    };
}

function redgifsEncode(value) {
    var text = JSON.stringify(value || []);
    try {
        if (typeof BASE64 !== "undefined" && BASE64.encode) return BASE64.encode(text);
    } catch (e) {}
    return btoa(unescape(encodeURIComponent(text)));
}

function redgifsDecode(value) {
    try {
        var text = typeof BASE64 !== "undefined" && BASE64.decode ? BASE64.decode(value) : decodeURIComponent(escape(atob(value)));
        var data = JSON.parse(text);
        return Array.isArray(data) ? data : [];
    } catch (e) { return []; }
}

function redgifsManifest() {
    return JSON.stringify({
        id: "redgifs",
        name: "RedGifs [XXX]",
        version: "1.0.2",
        author: "Alokillgtv",
        info: "Trending, search and MP4 short videos from RedGifs.",
        baseUrl: REDGIFS_BASE,
        iconUrl: "https://vaxplugin.alokillgtv.workers.dev/img/icon2/redgifs.png",
        isEnabled: true,
        isAdult: true,
        adblock: true,
        type: "VIDEO",
        layoutType: "Vertical",
        orientation: "portrait",
        subtitleCat: false,
        debug: true,
        playerType: "exoplayer",
        headers: redgifsHeaders(REDGIFS_BASE + "/")
    });
}

function getManifest() { redgifsLog("getManifest"); return redgifsManifest(); }
function getHomeSections() { 
  return JSON.stringify([{
  slug: "trending", title: "Trending", type: "Horizontal"}, 
  {slug: "latest", title: "Latest", type: "Grid"}]
)}
function getPrimaryCategories() { return JSON.stringify([{name: "Trending", slug: "trending"}, {name: "Latest", slug: "latest"}, {name: "Tags", slug: "categories"}]); }
function getFilterConfig() { return JSON.stringify({category: JSON.parse(getPrimaryCategories())}); }

function redgifsPage(url) {
    var match = String(url || "").match(/[?&]page=(\d+)/i);
    return match ? Math.max(1, parseInt(match[1], 10) || 1) : 1;
}

function redgifsSort(url) {
    var match = String(url || "").match(/[?&]sort=(trending|latest)/i);
    return match ? match[1].toLowerCase() : "trending";
}

function redgifsTag(url) {
    var match = String(url || "").match(/[?&]tag=([^&]+)/i);
    try { return match ? decodeURIComponent(match[1]) : ""; } catch (e) { return ""; }
}

function getUrlList(slug, filtersJson) {
    var page = 1, sort = "trending", tag = "";
    try {
        var filters = JSON.parse(filtersJson || "{}");
        page = Math.max(1, parseInt(filters.page, 10) || 1);
        sort = String(filters.sort || "trending");
        tag = String(filters.tag || "");
    } catch (e) {}
    if (slug === "latest") sort = "latest";
    if (sort !== "latest") sort = "trending";
    var url = REDGIFS_BASE + "/?redgifsFeed=" + encodeURIComponent(slug || "trending") + "&sort=" + sort + "&page=" + page;
    if (tag) url += "&tag=" + encodeURIComponent(tag);
    redgifsLog("getUrlList slug=" + slug + " url=" + url);
    return url;
}

function getUrlSearch(keyword, filtersJson) {
    var page = 1, sort = "trending";
    try {
        var filters = JSON.parse(filtersJson || "{}");
        page = Math.max(1, parseInt(filters.page, 10) || 1);
        sort = String(filters.sort || "trending");
    } catch (e) {}
    if (sort !== "latest") sort = "trending";
    return REDGIFS_BASE + "/?redgifsSearch=" + encodeURIComponent(String(keyword || "").slice(0, 100)) + "&sort=" + sort + "&page=" + page;
}

function getUrlDetail(value) {
    var id = redgifsId(value);
    return id ? redgifsUrl(id) : String(value || "");
}

function redgifsListing(url, keyword) {
    var page = redgifsPage(url), sort = redgifsSort(url), tag = redgifsTag(url);
    var data = redgifsApi("/v2/gifs/search", {search_text: keyword !== undefined ? keyword : tag, order: sort, count: 20, page: page});
    var rows = data && Array.isArray(data.gifs) ? data.gifs : [];
    var items = rows.map(redgifsItem).filter(function (item) { return item !== null; });
    var playlist = redgifsEncode(items);
    for (var i = 0; i < items.length; i++) items[i].datasend = playlist;
    redgifsLog("list page=" + page + " sort=" + sort + " tag=" + tag + " rows=" + rows.length + " items=" + items.length);
    return JSON.stringify({items: items, pagination: {currentPage: page, totalPages: data && data.pages ? Number(data.pages) : page}});
}

function parseListResponse(html, url) { return redgifsListing(url); }
function parseSearchResponse(html, url) {
    var match = String(url || "").match(/[?&]redgifsSearch=([^&]+)/i);
    var keyword = "";
    try { keyword = match ? decodeURIComponent(match[1]) : ""; } catch (e) {}
    return redgifsListing(url, keyword);
}

function redgifsDetail(id) { return redgifsApi("/v2/gifs/" + encodeURIComponent(id), {}); }

function parseMovieDetail(html, url, datasend) {
    var id = redgifsId(url), data = redgifsDetail(id), current = redgifsItem(data && (data.gif || data));
    var playlist = redgifsDecode(datasend);
    if (!playlist.length && current) playlist = [current];
    var episodes = [];
    for (var i = 0; i < playlist.length; i++) episodes.push({name: playlist[i].title, slug: "video-" + playlist[i].id, id: redgifsUrl(playlist[i].id), thumb: playlist[i].thumb || playlist[i].posterUrl || "", datasend: datasend || redgifsEncode(playlist)});
    return JSON.stringify({id: redgifsUrl(id), title: current ? current.title : "RedGifs", posterUrl: current ? current.thumb : "", backdropUrl: current ? current.thumb : "", quality: "HD", servers: [{name: "RedGifs", episodes: episodes}]});
}

function redgifsPlayback(id) {
    var data = redgifsDetail(id), gif = data && (data.gif || data), urls = gif && gif.urls || {};
    var stream = redgifsMp4(urls);
    if (!stream) {
        redgifsLog("playback unavailable id=" + id + " hd=" + String(urls.hd || "") + " sd=" + String(urls.sd || ""));
        return JSON.stringify({url: "", isEmbed: false, headers: {}});
    }
    redgifsLog("playback id=" + id + " url=" + stream);
    return JSON.stringify({url: stream, mimeType: "video/mp4", isEmbed: false, headers: redgifsHeaders(redgifsUrl(id)), subtitles: []});
}

function getStreamLink(episodeId, datasend) { return redgifsPlayback(redgifsId(episodeId)); }
function parseDetailResponse(html, url, datasend) { return redgifsPlayback(redgifsId(url)); }

/*
 * PopkonTV short videos.
 *
 * API: POST https://www.popkontv.com/api/proxy/vod/v1
 * Playback: direct MP4 from vod2.popkontv.hscdn.com.
 */

var POPKON_BASE = "https://www.popkontv.com";
var POPKON_API = POPKON_BASE + "/api/proxy/vod/v1";
var POPKON_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";

function popkonLog(message) {
    try { log("[POPKON] " + message); } catch (e) {}
}

popkonLog("plugin loaded");

function popkonHeaders(referer) {
    return {
        "User-Agent": POPKON_UA,
        "Accept": "application/json, text/plain, */*",
        "Content-Type": "application/json",
        "Origin": POPKON_BASE,
        "Referer": referer || (POPKON_BASE + "/")
    };
}

function popkonRequest(path, payload) {
    var response = null;
    popkonLog("POST start path=" + path + " payload=" + JSON.stringify(payload || {}));
    try {
        response = httpRequest(POPKON_API + path, {
            method: "POST",
            headers: popkonHeaders(POPKON_BASE + "/"),
            body: JSON.stringify({
                partnerCode: "P-00001",
                signId: "",
                ...(payload || {})
            })
        });
    } catch (e) {
        popkonLog("HTTP error path=" + path + " error=" + e);
        return null;
    }

    var body = response && response.body != null ? String(response.body) : "";
    var status = response && (response.statusCode || response.status || response.code) || "unknown";
    popkonLog("POST " + path + " status=" + status + " body=" + body.length);

    try {
        var data = JSON.parse(body);
        if (!data || data.statusCd !== "S2000") {
            popkonLog("API rejected path=" + path + " code=" + String(data && data.statusCd || "none"));
            return null;
        }
        return data.data;
    } catch (e) {
        popkonLog("JSON parse failed path=" + path + " prefix=" + body.slice(0, 100));
        return null;
    }
}

function popkonId(value) {
    var text = String(value || "");
    var match = text.match(/\/clip\/([1-9]\d{0,8})(?:[/?#]|$)/i);
    if (match) return match[1];
    return /^[1-9]\d{0,8}$/.test(text) ? text : "";
}

function popkonUrl(id) {
    return POPKON_BASE + "/clip/" + id;
}

function popkonAbsolute(value, base) {
    var text = String(value || "").trim();
    if (!text) return "";
    if (text.indexOf("//") === 0) text = "https:" + text;
    else if (text.charAt(0) === "/") text = (base || POPKON_BASE).replace(/\/$/, "") + text;
    if (!/^https?:\/\//i.test(text)) return "";
    try {
        return encodeURI(decodeURI(text));
    } catch (e) {
        popkonLog("URL encoding failed: " + String(e));
        return "";
    }
}

function popkonImage(value) {
    return popkonAbsolute(value, POPKON_BASE);
}

function popkonCount(value) {
    var count = Number(String(value || "").replace(/,/g, ""));
    return isFinite(count) ? count : "";
}

function popkonItem(row) {
    var id = String(row && row.idx || "");
    var title = String(row && row.vodTitle || "").trim();
    if (!/^[1-9]\d{0,8}$/.test(id) || !title) return null;

    var thumb = popkonImage(row.thumbnailUrl);
    return {
        id: id,
        title: title,
        thumb: thumb,
        posterUrl: thumb,
        backdropUrl: thumb,
        duration: "",
        quality: "HD",
        views: popkonCount(row.viewCntComma),
        uploaded: row.ago || "",
        episode_current: "",
        url: popkonUrl(id)
    };
}

function popkonEncode(value) {
    var text = JSON.stringify(value || []);
    try {
        if (typeof BASE64 !== "undefined" && BASE64.encode) return BASE64.encode(text);
    } catch (e) {}
    return btoa(unescape(encodeURIComponent(text)));
}

function popkonDecode(value) {
    if (!value) return [];
    try {
        var text = typeof BASE64 !== "undefined" && BASE64.decode
            ? BASE64.decode(value)
            : decodeURIComponent(escape(atob(value)));
        var data = JSON.parse(text);
        return Array.isArray(data) ? data : [];
    } catch (e) {
        return [];
    }
}

function popkonManifest() {
    return JSON.stringify({
        id: "popkontv",
        name: "PopkonTV [XXX]",
        version: "1.0.2",
        author: "Alokillgtv",
        info: "Tiktok bọn hàng xẻng, xem live nhảy sexy dance.",
        baseUrl: POPKON_BASE,
        iconUrl: "https://vaxplugin.alokillgtv.workers.dev/img/icon2/popkontv.png",
        isEnabled: true,
        isAdult: false,
        adblock: true,
        type: "VIDEO",
        layoutType: "Vertical",
        orientation: "portrait",
        subtitleCat: false,
        debug: true,
        playerType: "exoplayer",
        headers: popkonHeaders(POPKON_BASE + "/")
    });
}

function getManifest() {
    popkonLog("getManifest");
    return popkonManifest();
}

function getHomeSections() {
    popkonLog("getHomeSections");
    return JSON.stringify([
        {slug: "recommend", title: "Đề xuất", type: "Horizontal"},
        {slug: "latest", title: "Mới nhất", type: "Horizontal"},
        {slug: "views", title: "Lượt xem", type: "Grid"}
    ]);
}

function getPrimaryCategories() {
    popkonLog("getPrimaryCategories");
    return JSON.stringify([
        {name: "Đề xuất", slug: "recommend"},
        {name: "Mới nhất", slug: "latest"},
        {name: "Lượt xem", slug: "views"}
    ]);
}

function getFilterConfig() {
    return JSON.stringify({category: JSON.parse(getPrimaryCategories())});
}

function popkonPage(url) {
    var match = String(url || "").match(/[?&]page=(\d+)/i);
    return match ? Math.max(1, parseInt(match[1], 10) || 1) : 1;
}

function getUrlList(slug, filtersJson) {
    var page = 1;
    try { page = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1; } catch (e) {}
    var sort = slug === "latest" ? 0 : (slug === "views" ? 1 : 2);
    var url = POPKON_BASE + "/vod?typeNum=" + sort + "&page=" + Math.max(1, page);
    popkonLog("getUrlList slug=" + String(slug || "") + " url=" + url);
    return url;
}

function getUrlSearch(keyword, filtersJson) {
    var url = getUrlList("recommend", filtersJson);
    popkonLog("getUrlSearch keyword=" + String(keyword || "") + " url=" + url);
    return url;
}

function getUrlDetail(value) {
    var id = popkonId(value);
    var url = id ? popkonUrl(id) : String(value || "");
    popkonLog("getUrlDetail value=" + String(value || "") + " url=" + url);
    return url;
}

function popkonPlaylist(items) {
    var result = [];
    var seen = {};
    for (var i = 0; i < (items || []).length; i++) {
        var item = items[i];
        if (!item || !item.id || seen[item.id]) continue;
        seen[item.id] = true;
        result.push({
            id: item.id,
            title: item.title,
            thumb: item.thumb || item.posterUrl || "",
            posterUrl: item.posterUrl || item.thumb || ""
        });
    }
    return popkonEncode(result);
}

function parseListResponse(html, url) {
    popkonLog("parseListResponse url=" + String(url || "") + " html=" + String(html || "").length);
    var page = popkonPage(url);
    var sortMatch = String(url || "").match(/[?&]typeNum=([012])(?:&|$)/i);
    var sort = sortMatch ? Number(sortMatch[1]) : 2;
    popkonLog("list request page=" + page + " sort=" + sort);
    var data = popkonRequest("/list", {
        category: 1,
        groupCode: 20,
        pageNum: page,
        pageSize: 20,
        sortType: sort
    });
    if (!data || !Array.isArray(data.vodList)) return JSON.stringify({items: [], pagination: {currentPage: page, totalPages: page}});

    var items = data.vodList.map(popkonItem).filter(function (item) { return item !== null; });
    if (items.length) {
        popkonLog("list sample id=" + items[0].id + " rawThumb=" + String(data.vodList[0].thumbnailUrl || "").slice(0, 160) + " thumb=" + String(items[0].thumb || "").slice(0, 160));
    }
    var playlist = popkonPlaylist(items);
    for (var i = 0; i < items.length; i++) items[i].datasend = playlist;

    var total = Number(data.totalCnt) || 0;
    var totalPages = total ? Math.ceil(total / 20) : page;
    popkonLog("list page=" + page + " rows=" + data.vodList.length + " items=" + items.length + " playlist=" + items.length + " total=" + total);
    return JSON.stringify({
        items: items,
        pagination: {currentPage: page, totalPages: totalPages}
    });
}

function parseSearchResponse(html, url) {
    popkonLog("parseSearchResponse url=" + String(url || ""));
    return parseListResponse(html, url);
}

function popkonDetail(id) {
    return popkonRequest("/detail", {idx: Number(id)});
}

function parseMovieDetail(html, url, datasend) {
    popkonLog("parseMovieDetail url=" + String(url || "") + " html=" + String(html || "").length + " datasend=" + String(datasend || "").length);
    var id = popkonId(url);
    var data = popkonDetail(id);
    var current = data ? popkonItem({
        idx: data.pk_code,
        vodTitle: data.vodTitle,
        thumbnailUrl: data.vodPoster,
        viewCntComma: data.viewCnt,
        ago: data.ago
    }) : null;
    if (!current) current = {id: id, title: "PopkonTV Video", thumb: "", posterUrl: ""};

    var playlist = popkonDecode(datasend);
    if (!playlist.length) playlist = [{id: id, title: current.title, thumb: current.thumb}];
    var episodes = [];
    for (var i = 0; i < playlist.length; i++) {
        episodes.push({
            name: playlist[i].title || ("Video " + (i + 1)),
            slug: "video-" + playlist[i].id,
            id: popkonUrl(playlist[i].id),
            thumb: playlist[i].thumb || playlist[i].posterUrl || "",
            datasend: datasend || popkonPlaylist(playlist)
        });
    }

    return JSON.stringify({
        id: popkonUrl(id),
        title: current.title,
        originName: current.title,
        posterUrl: current.thumb || "",
        backdropUrl: current.thumb || "",
        description: data && data.contentTxt || "",
        quality: "HD",
        servers: [{name: "PopkonTV", episodes: episodes}]
    });
}

function popkonPlayback(id) {
    var data = popkonDetail(id);
    var stream = popkonAbsolute(data && data.vodAddress, POPKON_BASE);
    if (!data || !stream || !/\.mp4(?:$|[?#])/i.test(stream)) {
        popkonLog("playback unavailable id=" + id + " detail=" + !!data +
            " rawAddress=" + String(data && data.vodAddress || "").slice(0, 200) +
            " normalized=" + String(stream || "").slice(0, 200));
        return JSON.stringify({url: "", isEmbed: false, headers: {}});
    }

    popkonLog("playback id=" + id + " url=" + stream);
    return JSON.stringify({
        url: stream,
        mimeType: "video/mp4",
        isEmbed: false,
        headers: popkonHeaders(popkonUrl(id)),
        subtitles: []
    });
}

function getStreamLink(episodeId, datasend) {
    var id = popkonId(episodeId);
    popkonLog("getStreamLink episodeId=" + String(episodeId || "") + " id=" + id);
    return popkonPlayback(id);
}

function parseDetailResponse(html, url, datasend) {
    popkonLog("parseDetailResponse url=" + String(url || "") + " html=" + String(html || "").length);
    return popkonPlayback(popkonId(url));
}

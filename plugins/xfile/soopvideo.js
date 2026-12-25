/*
 * SOOP Catch short-video plugin.
 *
 * - Catalog/search: sch.sooplive.co.kr API.
 * - Metadata/playback: api.m.sooplive.co.kr API.
 * - datasend: playlist các video kèm thumb để shortfilm native vuốt tiếp.
 */

var SOOP_BASE = "https://vod.sooplive.co.kr";
var SOOP_PLAYER = SOOP_BASE + "/player/";
var SOOP_SEARCH_API = "https://sch.sooplive.co.kr/api.php";
var SOOP_META_API = "https://api.m.sooplive.co.kr/station/video/a/view";
var SOOP_FILE_TYPE = "CATCH";
var SOOP_CATEGORY = "00130000";
var SOOP_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";
var SOOP_MAX_PLAYLIST = 160;
var SOOP_PLAYLIST_CACHE = {};

function soopLog(message) {
    try {
        log("[SOOP] " + message);
    } catch (e) {}
}

function soopHeaders(referer) {
    return {
        "User-Agent": SOOP_UA,
        "Referer": referer || (SOOP_BASE + "/"),
        "Origin": SOOP_BASE
    };
}

function soopRequest(url, options) {
    try {
        return httpRequest(url, options || {
            method: "GET",
            headers: soopHeaders(SOOP_BASE + "/")
        });
    } catch (e) {
        soopLog("HTTP error: " + e);
        return null;
    }
}

function soopBody(response) {
    return response && response.body != null ? String(response.body) : "";
}

function soopJson(response) {
    try {
        return JSON.parse(soopBody(response));
    } catch (e) {
        return null;
    }
}

function soopId(value) {
    var text = String(value || "");
    var match = text.match(/(?:player\/|video\/)([1-9]\d{0,11})/i);
    if (match) return match[1];
    return /^[1-9]\d{0,11}$/.test(text) ? text : "";
}

function soopPlayerUrl(id) {
    return SOOP_PLAYER + encodeURIComponent(String(id));
}

function soopHttpsImage(value) {
    var text = String(value || "").trim();
    if (!text) return "";
    if (text.indexOf("//") === 0) return "https:" + text;
    if (/^http:\/\//i.test(text)) return text.replace(/^http:/i, "https:");
    if (/^https:\/\//i.test(text)) return text;
    return "";
}

function soopTags(row) {
    var source = Array.isArray(row && row.hash_tags) ? row.hash_tags : [];
    var result = [];

    for (var i = 0; i < source.length; i++) {
        if (typeof source[i] === "string" && source[i].trim()) {
            result.push(source[i].trim());
        }
    }

    return result;
}

function soopDuration(row) {
    var milliseconds = Number(row && (row.total_file_duration || row.vod_duration));
    if (isFinite(milliseconds) && milliseconds > 0) return milliseconds / 1000;

    var parts = String(row && row.duration || "").split(":");
    if (parts.length < 2) return "";

    var seconds = 0;
    for (var i = 0; i < parts.length; i++) {
        if (!/^\d+$/.test(parts[i])) return "";
        seconds = seconds * 60 + parseInt(parts[i], 10);
    }
    return seconds;
}

function soopMatches(row) {
    if (!row || row.file_type !== SOOP_FILE_TYPE) return false;
    if (String(row.vod_category || "") !== SOOP_CATEGORY) return false;

    var tags = soopTags(row);
    var title = String(row.title || "");
    var text = tags.join(" ") + " " + title;

    return /섹시|비키니|란제리|댄스|여캠|남캠/i.test(text);
}

function soopThumb(row) {
    return soopHttpsImage(
        row && (
            row.v_thumb ||
            row.vertical_thumbnail_path ||
            row.thumbnail_path ||
            row.thumbnail ||
            row.mobile_thumbnail_path
        )
    );
}

function soopItem(row) {
    if (!soopMatches(row)) return null;

    var id = String(row.title_no || "");
    var title = String(row.title || "").trim();
    var thumb = soopThumb(row);

    if (!/^[1-9]\d{0,11}$/.test(id) || !title) return null;
    if (Number(row.grade) >= 19) return null;
    if (row.ppv || row.ppv_yn === "Y") return null;
    if (Number(row.fan_flag) > 0 || Number(row.subs_flag) > 0) return null;
    if (row.auth && row.auth !== "OPEN_ALL") return null;

    return {
        id: id,
        title: title,
        thumb: thumb,
        posterUrl: thumb,
        backdropUrl: thumb,
        quality: "HD",
        episode_current: "",
        duration: soopDuration(row),
        datasend: ""
    };
}

function soopPlaylist(items) {
    var result = [];
    var seen = {};

    for (var i = 0; i < (items || []).length && result.length < SOOP_MAX_PLAYLIST; i++) {
        var item = items[i];
        if (!item || !item.id || seen[item.id]) continue;

        seen[item.id] = true;
        result.push({
            id: item.id,
            title: item.title,
            thumb: item.thumb || item.posterUrl || "",
            posterUrl: item.posterUrl || item.thumb || "",
            backdropUrl: item.backdropUrl || item.thumb || ""
        });
    }

    soopLog("playlist build source=" + (items || []).length + " unique=" + result.length);

    try {
        if (typeof BASE64 !== "undefined" && BASE64.encode) {
            return BASE64.encode(JSON.stringify(result));
        }
    } catch (e) {}

    return btoa(unescape(encodeURIComponent(JSON.stringify(result))));
}

function soopDecodePlaylist(value) {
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

function soopRotatePlaylist(items, currentId) {
    var list = (items || []).slice();
    var index = -1;

    for (var i = 0; i < list.length; i++) {
        if (String(list[i].id) === String(currentId)) {
            index = i;
            break;
        }
    }

    if (index <= 0) return list;
    return list.slice(index).concat(list.slice(0, index));
}

function soopSearchPage(keyword, page) {
    var response = soopRequest(SOOP_SEARCH_API, {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "User-Agent": SOOP_UA,
            "Referer": SOOP_BASE + "/",
            "Origin": SOOP_BASE
        },
        body: [
            "l=DF",
            "m=vodSearch",
            "w=webk",
            "isMobile=0",
            "szType=json",
            "c=UTF-8",
            "v=5.0",
            "tab=vod",
            "isHashSearch=0",
            "szKeyword=" + encodeURIComponent(keyword || ""),
            "szFileType=" + SOOP_FILE_TYPE,
            "szTerm=1year",
            "nPageNo=" + page,
            "nListCnt=30",
            "location=total_search",
            "szOrder=view_cnt"
        ].join("&")
    });

    var data = soopJson(response);
    if (!data || Number(data.RESULT) !== 1 || !Array.isArray(data.DATA)) {
        soopLog("search invalid page=" + page);
        return { items: [], hasNext: false };
    }

    var items = [];
    for (var i = 0; i < data.DATA.length; i++) {
        var item = soopItem(data.DATA[i]);
        if (item) items.push(item);
    }

    return {
        items: items,
        hasNext: data.HAS_MORE_LIST === true
    };
}

function soopSearchAll(keyword, page) {
    var requestedPage = Math.max(1, Number(page) || 1);
    var all = [];
    var hasNext = true;
    var apiPage = 1;
    var maxPages = 20;

    while (hasNext && apiPage <= maxPages) {
        var result = soopSearchPage(keyword, apiPage);
        all = all.concat(result.items || []);
        hasNext = result.hasNext === true;
        apiPage++;

        // Đủ dữ liệu cho page hiện tại và playlist đã có thể tiếp tục tải
        // thêm ở lần gọi sau; vẫn gom tối đa SOOP_MAX_PLAYLIST video.
        if (all.length >= SOOP_MAX_PLAYLIST) break;
    }

    var unique = [];
    var seen = {};

    for (var i = 0; i < all.length; i++) {
        if (!all[i] || seen[all[i].id]) continue;
        seen[all[i].id] = true;
        unique.push(all[i]);
    }

    var pageSize = 30;
    var start = (requestedPage - 1) * pageSize;

    return {
        items: unique.slice(start, start + pageSize),
        playlist: unique.slice(0, SOOP_MAX_PLAYLIST),
        hasNext: hasNext || start + pageSize < unique.length
    };
}

function getManifest() {
    return JSON.stringify({
        id: "soopvideo",
        name: "SOOP Videos [XXX]",
        version: "1.0.2",
        author: "Alokillgtv",
        info: "Video ngắn nhảy sexy dance, bikini của mấy em Hàn ngon chảy nước.",
        baseUrl: SOOP_BASE,
        iconUrl: "https://vaxplugin.alokillgtv.workers.dev/img/icon2/soopvideo.png",
        isEnabled: true,
        isAdult: true,
        adblock: true,
        type: "VIDEO",
        layoutType: "Vertical",
        orientation: "portrait",
        subtitleCat: false,
        debug: true,
        playerType: "exoplayer",
        headers: soopHeaders(SOOP_BASE + "/")
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: "sexyDance", title: "Sexy Dance", type: "Horizontal" },
        { slug: "bikini", title: "Bikini", type: "Horizontal" },
        { slug: "lingerie", title: "Lingerie", type: "Grid" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Sexy Dance", slug: "sexyDance" },
        { name: "Bikini", slug: "bikini" },
        { name: "Lingerie", slug: "lingerie" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({ category: JSON.parse(getPrimaryCategories()) });
}

function getUrlList(slug, filtersJson) {
    var page = 1;
    try {
        page = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1;
    } catch (e) {}

    return SOOP_SEARCH_API + "?soopFeed=" + encodeURIComponent(slug || "sexyDance") + "&page=" + page;
}

function getUrlSearch(keyword, filtersJson) {
    var page = 1;
    try {
        page = parseInt(JSON.parse(filtersJson || "{}").page, 10) || 1;
    } catch (e) {}

    return SOOP_SEARCH_API + "?soopSearch=" + encodeURIComponent(keyword || "") + "&page=" + page;
}

function getUrlDetail(value) {
    var id = soopId(value);
    return id ? soopPlayerUrl(id) : String(value || "");
}

function soopKeywordFromUrl(url) {
    var match = String(url || "").match(/[?&]soop(Search|Feed)=([^&]+)/i);
    if (!match) return "Sexy Dance";

    try {
        var value = decodeURIComponent(match[2]);
        if (/^sexyDance$/i.test(value)) return "섹시댄스";
        if (/^bikini$/i.test(value)) return "비키니";
        if (/^lingerie$/i.test(value)) return "란제리";
        return value;
    } catch (e) {
        return "Sexy Dance";
    }
}

function soopPageFromUrl(url) {
    var match = String(url || "").match(/[?&]page=(\d+)/i);
    return match ? parseInt(match[1], 10) || 1 : 1;
}

function parseListResponse(html, url) {
    var keyword = soopKeywordFromUrl(url);
    var result = soopSearchAll(keyword, soopPageFromUrl(url));
    var playlist = soopPlaylist(result.playlist);
    SOOP_PLAYLIST_CACHE[keyword] = playlist;

    for (var i = 0; i < result.items.length; i++) {
        result.items[i].datasend = playlist;
    }

    soopLog("list page=" + soopPageFromUrl(url) + " items=" + result.items.length);
    soopLog("datasend playlist=" + result.playlist.length + " keyword=" + keyword);
    return JSON.stringify({
        items: result.items,
        pagination: {
            currentPage: soopPageFromUrl(url),
            totalPages: result.hasNext ? 9999 : Math.max(1, Math.ceil(result.playlist.length / 30))
        }
    });
}

function parseSearchResponse(html, url) {
    return parseListResponse(html, url);
}

function soopMetadata(id) {
    var response = soopRequest(SOOP_META_API, {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "User-Agent": SOOP_UA,
            "Referer": soopPlayerUrl(id),
            "Origin": SOOP_BASE
        },
        body: "nTitleNo=" + encodeURIComponent(id) + "&nApiLevel=10"
    });

    var data = soopJson(response);
    return data && data.data ? data.data : null;
}

function parseMovieDetail(html, url, datasend) {
    var id = soopId(url);
    var keyword = "Sexy Dance";
    var sourceUrl = String(url || "");
    if (sourceUrl.indexOf("bikini") >= 0) keyword = "Bikini";
    else if (sourceUrl.indexOf("lingerie") >= 0) keyword = "Lingerie";
    var playlist = soopDecodePlaylist(datasend);
    if (playlist.length < 2 && SOOP_PLAYLIST_CACHE[keyword]) {
        playlist = soopDecodePlaylist(SOOP_PLAYLIST_CACHE[keyword]);
    }
    soopLog("detail playlist=" + playlist.length + " id=" + id);
    var current = null;

    for (var i = 0; i < playlist.length; i++) {
        if (String(playlist[i].id) === String(id)) {
            current = playlist[i];
            break;
        }
    }

    if (!current) current = { id: id, title: "SOOP Video", thumb: "" };
    playlist = soopRotatePlaylist(playlist.length ? playlist : [current], id);

    var episodes = [];
    for (var j = 0; j < playlist.length; j++) {
        episodes.push({
            name: playlist[j].title || ("Video " + (j + 1)),
            slug: "video-" + playlist[j].id,
            id: soopPlayerUrl(playlist[j].id),
            thumb: playlist[j].thumb || playlist[j].posterUrl || "",
            datasend: datasend || soopPlaylist(playlist)
        });
    }

    return JSON.stringify({
        id: soopPlayerUrl(id),
        title: current.title,
        originName: current.title,
        posterUrl: current.thumb || "",
        backdropUrl: current.thumb || "",
        quality: "HD",
        servers: [{ name: "SOOP", episodes: episodes }]
    });
}

function soopPlayback(id) {
    var data = soopMetadata(id);
    if (!data || !Array.isArray(data.files) || !data.files.length) {
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    }

    var file = data.files[0];
    var stream = file.file || file.url || "";
    if (!/^https?:\/\//i.test(stream)) stream = soopHttpsImage(stream);

    return JSON.stringify({
        url: stream,
        mimeType: "application/x-mpegURL",
        isEmbed: false,
        headers: { "User-Agent": SOOP_UA, "Referer": soopPlayerUrl(id), "Origin": SOOP_BASE },
        subtitles: []
    });
}

function getStreamLink(episodeId, datasend) {
    return soopPlayback(soopId(episodeId));
}

function parseDetailResponse(html, url, datasend) {
    return soopPlayback(soopId(url));
}

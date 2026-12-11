var BASEURL = "https://www.1porn.cc";
var popup_html = "";
var lastPlayId = "";
var lastDetailId = "";

function getManifest() {
    return JSON.stringify({
        "id": "1porn",
        "name": "1Porn [XXX]",
        "description": "1Porn HD & 4K Videos",
        "version": "3.2",
        "baseUrl": BASEURL,
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/1porn.png",
        "info": "",
        "isEnabled": true,
        "layoutType": "HORIZONTAL",
        "isAdult": true,
        "type": "VIDEO",
        "playerType": "exoplayer",
        "author": "Alokillgtv",
        popup_html: popup_html
    });
}

function log(msg) {
    if (typeof nativeLog !== 'undefined') {
        nativeLog("[1porn] " + msg);
    } else if (typeof console !== 'undefined' && console.log) {
        console.log("[1porn] " + msg);
    }
}

function getHomeSections() {
    return JSON.stringify([
        { "slug": "category=Asian", "title": "Châu Á", "type": "Horizontal" },
        { "slug": "category=Japanese", "title": "Nhật Bản", "type": "Horizontal" },
        { "slug": "category=Western", "title": "Âu Mỹ", "type": "Horizontal" },
        { "slug": "category=VR", "title": "Thực Tế Ảo (VR)", "type": "Horizontal" },
        { "slug": "all", "title": "Mới Cập Nhật", "type": "Grid" }
    ]);
}

function getPrimaryCategories() {
    var menulist = buildMenu(getLISTmenu());
    return JSON.stringify(menulist);
}

function getFilterConfig() {
    var menulist = buildMenu(getLISTmenu());
    return JSON.stringify({
        category: menulist
    });
}

function formatDuration(duration) {
    if (!duration) return "";
    var s = String(duration).trim();
    if (/^\d+$/.test(s)) {
        var sec = parseInt(s, 10);
        var m = Math.floor(sec / 60);
        var remSec = sec % 60;
        return (m > 0 ? m + "p" : "") + (remSec > 0 ? remSec + "s" : "");
    }
    var ptMatch = s.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/i);
    if (ptMatch) {
        var h = parseInt(ptMatch[1] || "0", 10);
        var min = parseInt(ptMatch[2] || "0", 10);
        var sc = parseInt(ptMatch[3] || "0", 10);
        var res = "";
        if (h > 0) res += h + "h";
        if (min > 0) res += min + "p";
        if (sc > 0 && h === 0) res += sc + "s";
        return res || s;
    }
    return s;
}

function normalizeThumb(thumb) {
    if (!thumb) return "";
    var t = String(thumb).trim();
    if (t.indexOf("http") === 0) return t;
    if (t.indexOf("/") === 0) return BASEURL + t;
    return BASEURL + "/" + t;
}

// =============================================================================
// URL GENERATION
// =============================================================================

function getUrlList(slug, filtersJson) {
    try {
        var page = 1;
        var limit = 24;
        var category = "";
        var tag = "";
        var search = "";

        if (filtersJson) {
            var fixedJson = filtersJson.replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":').replace(/:,/g, ':');
            try {
                var filters = JSON.parse(fixedJson);
                if (filters.page) page = parseInt(filters.page, 10) || 1;
                if (filters.category) {
                    if (Array.isArray(filters.category) && filters.category.length > 0) {
                        category = filters.category[0].slug || filters.category[0];
                    } else if (typeof filters.category === 'string') {
                        category = filters.category;
                    }
                }
            } catch (jsonErr) {}
        }

        var path = slug || "";
        if (path.indexOf("http") === 0) {
            return path;
        }

        // Tương thích các slug cũ của 1porn / gamomephim
        if (path.indexOf("most-popular") > -1) {
            category = "";
        } else if (path.indexOf("top-rated") > -1) {
            category = "";
        } else if (path.indexOf("4k") > -1) {
            category = "";
        } else if (path.indexOf("category=") > -1) {
            var mCat = path.match(/category=([^&]+)/);
            if (mCat) category = mCat[1];
        } else if (path.indexOf("tag=") > -1) {
            var mTag = path.match(/tag=([^&]+)/);
            if (mTag) tag = mTag[1];
        } else if (path.indexOf("search=") > -1) {
            var mSearch = path.match(/search=([^&]+)/);
            if (mSearch) search = mSearch[1];
        } else if (path && path !== "all") {
            category = path.replace(/^\/+|\/+$/g, "");
        }

        var params = ["page=" + page, "limit=" + limit];
        if (category) params.push("category=" + encodeURIComponent(category));
        if (tag) params.push("tag=" + encodeURIComponent(tag));
        if (search) params.push("search=" + encodeURIComponent(search));

        return BASEURL + "/api/videos?" + params.join("&");
    } catch (e) {
        log("getUrlList err: " + e);
        return BASEURL + "/api/videos?page=1&limit=24";
    }
}

function getUrlSearch(keyword, filtersJson) {
    try {
        var page = 1;
        if (filtersJson) {
            var fixedJson = filtersJson.replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":').replace(/:,/g, ':');
            try {
                var filters = JSON.parse(fixedJson);
                if (filters.page) page = parseInt(filters.page, 10) || 1;
            } catch (jsonErr) {}
        }
        var encodedKeyword = encodeURIComponent(keyword || "");
        return BASEURL + "/api/videos?search=" + encodedKeyword + "&page=" + page + "&limit=24";
    } catch (e) {
        return BASEURL + "/api/videos?search=" + encodeURIComponent(keyword || "") + "&page=1&limit=24";
    }
}

function extractVideoId(input) {
    if (!input) return "";
    var s = String(input).trim();
    if (/^\d+$/.test(s)) return s;
    var m = s.match(/\/api\/(?:videos|play)\/(\d+)/i)
        || s.match(/[?&]id=(\d+)/i)
        || s.match(/\/videos?\/(\d+)/i)
        || s.match(/\/(\d+)(?:[/?#]|$)/);
    return m ? m[1] : "";
}

function getUrlDetail(slug) {
    var vid = extractVideoId(slug) || lastPlayId || lastDetailId;
    if (vid) {
        lastDetailId = vid;
        lastPlayId = vid;
        var detailUrl = BASEURL + "/api/videos/" + vid;
        log("getUrlDetail slug=" + slug + " -> " + detailUrl);
        return detailUrl;
    }
    if (!slug) return "";
    var s = String(slug).trim();
    if (s.indexOf("http") === 0) return s;
    var cleanId = s.replace(/^\/+|\/+$/g, "");
    return BASEURL + "/api/videos/" + cleanId;
}

function getUrlCategories() { return BASEURL + "/api/categories"; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// PARSERS
// =============================================================================

function parseListResponse(htmlOrJson, $url) {
    try {
        var data = null;
        if (typeof htmlOrJson === "object" && htmlOrJson !== null) {
            data = htmlOrJson;
        } else {
            var raw = String(htmlOrJson || "").trim();
            if (raw.indexOf("{") === 0 || raw.indexOf("[") === 0) {
                data = JSON.parse(raw);
            }
        }

        var items = [];
        var currentPage = 1;
        var totalPages = 999;

        if (data) {
            var rawList = Array.isArray(data) ? data : (data.items || []);
            if (data.page) currentPage = parseInt(data.page, 10) || 1;
            if (data.total && data.size) {
                totalPages = Math.ceil(data.total / data.size) || 1;
            }

            for (var i = 0; i < rawList.length; i++) {
                var v = rawList[i];
                if (!v || !v.id) continue;
                var thumb = normalizeThumb(v.thumbnail);
                var dur = formatDuration(v.duration);
                var quality = v.vr_mode && v.vr_mode !== "normal" ? "VR" : "HD";

                var itemUrl = BASEURL + "/api/videos/" + v.id;
                items.push({
                    "id": itemUrl,
                    "title": (v.title || "Video #" + v.id).trim(),
                    "posterUrl": thumb,
                    "backdropUrl": thumb,
                    "quality": quality,
                    "lang": v.category || "",
                    "episode_current": dur
                });
            }
        }

        return JSON.stringify({
            "items": items,
            "pagination": {
                "currentPage": currentPage,
                "totalPages": totalPages
            }
        });
    } catch (e) {
        log("parseListResponse err: " + e);
        return JSON.stringify({
            "items": [],
            "pagination": { "currentPage": 1, "totalPages": 1 }
        });
    }
}

function parseSearchResponse(htmlOrJson, url) {
    return parseListResponse(htmlOrJson, url);
}

function parseMovieDetail(htmlOrJson, url) {
    try {
        log("parseMovieDetail url: " + url + " raw length: " + (htmlOrJson ? (typeof htmlOrJson === "string" ? htmlOrJson.length : JSON.stringify(htmlOrJson).length) : 0));
        var v = null;
        if (typeof htmlOrJson === "object" && htmlOrJson !== null) {
            v = htmlOrJson;
        } else {
            var raw = String(htmlOrJson || "").trim();
            if (raw.indexOf("{") === 0) {
                try { v = JSON.parse(raw); } catch (eJson) {}
            }
        }

        var id = "";
        var title = "Video";
        var poster = "";
        var desc = "";
        var cat = "";
        var dur = "";
        var tags = "";

        if (v && v.id) {
            id = String(v.id);
            title = v.title || ("Video #" + id);
            poster = normalizeThumb(v.thumbnail);
            desc = v.description || "";
            cat = v.category || "";
            dur = formatDuration(v.duration);
            if (v.tags) {
                try {
                    var parsedTags = typeof v.tags === "string" ? JSON.parse(v.tags) : v.tags;
                    if (Array.isArray(parsedTags)) tags = parsedTags.join(", ");
                } catch (eTag) {
                    tags = String(v.tags);
                }
            }
        } else {
            id = extractVideoId(url) || lastDetailId || lastPlayId || (url || "");
        }

        var urlId = extractVideoId(url);
        if (urlId) lastDetailId = urlId;
        if (id && /^\d+$/.test(String(id))) lastDetailId = String(id);

        var targetVid = (/^\d+$/.test(String(id)) ? String(id) : "") || urlId || lastDetailId || lastPlayId;
        var playApiUrl = BASEURL + "/api/play/" + targetVid;
        if (targetVid) lastPlayId = targetVid;

        var servers = [{
            name: "1Porn VIP",
            episodes: [{
                name: "Full HD",
                id: playApiUrl,
                url: playApiUrl,
                slug: "full"
            }]
        }];

        return JSON.stringify({
            id: targetVid ? (BASEURL + "/api/videos/" + targetVid) : id,
            title: title,
            posterUrl: poster,
            backdropUrl: poster,
            description: desc,
            quality: "FHD",
            year: 2026,
            rating: 10,
            status: "Hoàn tất",
            category: cat,
            episode_current: dur,
            servers: servers,
            duration: dur,
            casts: tags || "",
            director: v && v.uploader_name ? v.uploader_name : "",
            extra: ""
        });
    } catch (e) {
        log("parseMovieDetail err: " + e);
        return JSON.stringify({
            id: url || "error",
            title: "Lỗi tải thông tin chi tiết",
            servers: []
        });
    }
}

function parseDetailResponse(apiResponse, url, datasend) {
    try {
        log("parseDetailResponse url: " + url + " raw length: " + (apiResponse ? (apiResponse.length || 0) : 0));
        var raw = typeof apiResponse === "string" ? apiResponse.trim() : "";
        var streamUrl = "";
        var isHls = true; // 1Porn phục vụ playlist HLS qua /api/play/:id

        var urlVid = extractVideoId(url) || extractVideoId(datasend);
        if (urlVid) {
            lastPlayId = urlVid;
            lastDetailId = urlVid;
        }

        // 1. Nếu url truyền vào là /api/play/:id thì dùng luôn
        if (url && url.indexOf("/api/play/") > -1) {
            streamUrl = url;
        } else if (urlVid) {
            streamUrl = BASEURL + "/api/play/" + urlVid;
        } else if (raw.indexOf("#EXTM3U") > -1 && url) {
            streamUrl = url;
        } else {
            // 2. Kiểm tra nếu trả về JSON detail (/api/videos/:id)
            var json = null;
            if (typeof apiResponse === "object" && apiResponse !== null) {
                json = apiResponse;
            } else if (raw.indexOf("{") === 0) {
                try { json = JSON.parse(raw); } catch (eJ) {}
            }

            if (json) {
                var vidId = extractVideoId(json.id) || extractVideoId(json.video_url) || lastPlayId || lastDetailId;
                if (vidId) {
                    streamUrl = BASEURL + "/api/play/" + vidId;
                } else if (json.format === "mp4" && json.video_url && json.video_url.indexOf(".mp4") > -1) {
                    streamUrl = json.video_url.indexOf("http") === 0 ? json.video_url : (BASEURL + json.video_url);
                    isHls = false;
                }
            }
        }

        // 3. Fallback theo id đã lưu
        if (!streamUrl || streamUrl.indexOf("embed") > -1) {
            var targetId = urlVid || lastPlayId || lastDetailId || extractVideoId(raw);
            if (targetId) {
                streamUrl = BASEURL + "/api/play/" + targetId;
                isHls = true;
            }
        }

        log("parseDetailResponse resolved stream: " + streamUrl);

        return JSON.stringify({
            "url": streamUrl,
            "isEmbed": false,
            "mimeType": isHls ? "application/x-mpegURL" : "video/mp4",
            "headers": {
                "Referer": BASEURL + "/",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            },
            "subtitles": []
        });
    } catch (e) {
        log("parseDetailResponse err: " + e);
        return JSON.stringify({ "url": url || "", "headers": {} });
    }
}

function parseCategoriesResponse(apiResponseJson) {
    try {
        var raw = typeof apiResponseJson === "string" ? JSON.parse(apiResponseJson) : apiResponseJson;
        if (Array.isArray(raw)) {
            var cats = [];
            for (var i = 0; i < raw.length; i++) {
                var c = raw[i];
                if (!c || !c.slug || c.slug === "other") continue;
                var title = c.name || c.slug;
                if (c.name_i18n && c.name_i18n.en) title = c.name_i18n.en;
                cats.push({
                    "slug": "category=" + c.name,
                    "name": title
                });
            }
            if (cats.length > 0) return JSON.stringify(cats);
        }
    } catch (e) {}

    var menulist = buildMenu(getLISTmenu());
    return JSON.stringify(menulist);
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }

function getLISTmenu() {
    return JSON.stringify([
        { "link": "category=Asian", "name": "Châu Á (Asian)" },
        { "link": "category=Japanese", "name": "Nhật Bản (Japanese)" },
        { "link": "category=Western", "name": "Âu Mỹ (Western)" },
        { "link": "category=VR", "name": "Thực Tế Ảo (VR 360)" },
        { "link": "category=Shorts", "name": "Video Ngắn (Shorts)" },
        { "link": "category=Anime", "name": "Hoạt Hình (Anime / Hentai)" }
    ]);
}

function buildMenu(menuStr, type) {
    var menuArray = typeof menuStr === "string" ? JSON.parse(menuStr) : menuStr;
    var menulist = [];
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

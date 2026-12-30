
// =============================================================================
// CONFIGURATION & METADATA
// =============================================================================
var iddomain = "vlxx";
var BASEURL = "https://vlxx.net";
var NEWDOMAIN = true;
var popup_html = "";

function getManifest() {
    return JSON.stringify({
        "id": "vlxx",
        "name": "VLXX",
        "version": "1.0.9",
        "baseUrl": "https://vlxx.net",
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/vlxx.png",
        "isEnabled": true,
        "isAdult": true,
        "type": "VIDEO",
        "playerType": "exoplayer",
        "layoutType": "HORIZONTAL"
    });
}

if (NEWDOMAIN) {
    if (typeof httpRequest === "function") {
        var res = httpRequest(
            "https://vaxplugin.alokillgtv.workers.dev/jsonStore/domain.json?debug=9780752&time=2323",
            { method: "POST" }
        );
        if (res && res.isSuccessful) {
            try {
                var resobj = JSON.parse(res.body);
                // Đọc key "vlxx" hoặc "vlxxhd" (tùy cách đặt trong domain.json)
                var _d = (resobj && resobj[iddomain]) || (resobj && resobj[iddomain + "hd"]);
                if (_d && _d.new) {
                    BASEURL = _d.new;
                }
            } catch (e) {
                // bỏ qua nếu response không phải JSON hợp lệ
            }
        }
    }
    // WebView không có httpRequest (QuickJS) → thử fetch domain.json qua mạng
    else if (typeof fetch === "function") {
        try {
            fetch("https://vaxplugin.alokillgtv.workers.dev/jsonStore/domain.json?debug=9780752&time=2323",
                  { method: "POST" })
                .then(function(r){ return r.json(); })
                .then(function(resobj){
                    var _d = (resobj && resobj[iddomain]) || (resobj && resobj[iddomain + "hd"]);
                    if (_d && _d.new) { BASEURL = _d.new; BASELINK = _d.new; }
                }).catch(function(){});
        } catch (e) {}
    }
}
var BASELINK = BASEURL;
console.log("BASEURL " + BASEURL);


function getHomeSections() {
    return JSON.stringify([
        { slug: 'jav', title: 'Phim JAV', type: 'Horizontal', path: 'category' },
        { slug: 'phim-sex-hay', title: 'Phim Sex Hay', type: 'Horizontal', path: 'category' },
        { slug: 'vietsub', title: 'Phim Sex Vietsub', type: 'Horizontal', path: 'category' },
        { slug: 'khong-che', title: 'Không Che', type: 'Horizontal', path: 'category' },
        { slug: 'home', title: 'Phim Sex Mới', type: 'Grid', path: '' }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'JAV', slug: 'jav' },
        { name: 'Phim Sex Hay', slug: 'phim-sex-hay' },
        { name: 'Vietsub', slug: 'vietsub' },
        { name: 'Không Che', slug: 'khong-che' },
        { name: 'Sex Học Sinh', slug: 'hoc-sinh' },
        { name: 'Vụng Trộm', slug: 'vung-trom' },
        { name: 'Phim Cấp 3', slug: 'cap-3' },
        { name: 'Mỹ - Châu Âu', slug: 'chau-au' },
        { name: 'XVIDEOS', slug: 'xvideos' },
        { name: 'XNXX', slug: 'xnxx' },
        { name: 'XXX', slug: 'xxx' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({});
}

// =============================================================================
// URL GENERATION
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
    var baseUrl = BASEURL;

    if (slug === '' || slug === 'home') {
        if (page > 1) {
            return baseUrl + "/new/" + page + "/";
        }
        return baseUrl + "/";
    }

    if (page > 1) {
        return baseUrl + "/" + slug + "/" + page + "/";
    }
    return baseUrl + "/" + slug + "/";
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
    var safeKeyword = encodeURIComponent(keyword.replace(/\s+/g, '-'));
    var url = BASEURL + "/search/" + safeKeyword + "/";
    if (page > 1) {
        url = BASEURL + "/search/" + safeKeyword + "/" + page + "/";
    }
    return url;
}

// getUrlDetail: App gọi với episode.id
// episode.id = canonical URL (có thể kèm #s2 cho server 2)
// Trả về URL as-is (starts with http) → App fetch trang detail
function getUrlDetail(slug) {
    if (!slug) return "";
    if (slug.indexOf("http") === 0) return slug;
    if (slug.charAt(0) !== '/') slug = '/' + slug;
    return BASEURL + slug;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// PARSERS
// =============================================================================

function parseListResponse(html) {
    var items = [];
    var blocks = html.split(/class=["'](?:video-item|vcard)["'\s]/i);

    for (var i = 1; i < blocks.length; i++) {
        var block = blocks[i];

        var linkMatch = block.match(/href=["']([^"']+)["']/i);
        var link = linkMatch ? linkMatch[1] : "";

        var titleMatch = block.match(/title=["']([^"']+)["']/i);
        var title = titleMatch ? titleMatch[1] : "";

        var thumbMatch = block.match(/data-original=["']([^"']+)["']/i);
        if (!thumbMatch) {
            thumbMatch = block.match(/<img[^>]*src=["']([^"']+)["']/i);
        }
        var thumb = thumbMatch ? thumbMatch[1] : "";

        if (thumb && thumb.indexOf("data:image") === 0) thumb = "";

        if (link && title) {
            items.push({
                id: link,
                title: title.replace(/<[^>]+>/g, '').trim(),
                posterUrl: thumb,
                backdropUrl: thumb,
                year: 0
            });
        }
    }

    var currentPage = 1;
    var totalPages = 1;

    var cpMatch = html.match(/<a[^>]*class=["'][^"']*active[^"']*["'][^>]*data-page=["'](\d+)["']/i);
    if (cpMatch) {
        currentPage = parseInt(cpMatch[1]);
    }

    var lpRegex = /<a[^>]*data-page=["'](\d+)["'][^>]*>[0-9]+<\/a>/gi;
    var lpMatch;
    while ((lpMatch = lpRegex.exec(html)) !== null) {
        var pageNum = parseInt(lpMatch[1]);
        if (pageNum > totalPages) totalPages = pageNum;
    }
    if (currentPage > totalPages) totalPages = currentPage;

    return JSON.stringify({
        items: items,
        pagination: {
            currentPage: currentPage,
            totalPages: totalPages
        }
    });
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseMovieDetail(html) {
    try {
        var titleMatch = html.match(/<h1[^>]*page-title[^>]*>([\s\S]*?)<\/h1>/i)
            || html.match(/<h2[^>]*page-title[^>]*>([\s\S]*?)<\/h2>/i)
            || html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        var title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : "";

        var descMatch = html.match(/<div[^>]*class=["']video-description["'][^>]*>([\s\S]*?)<\/div>/i);
        var description = descMatch ? descMatch[1].replace(/<[^>]+>/g, '').trim() : "";

        var codeMatch = html.match(/<span[^>]*class=["']video-code["'][^>]*>([\s\S]*?)<\/span>/i);
        var code = codeMatch ? codeMatch[1].replace(/<[^>]+>/g, '').trim() : "";

        if (code && title) {
            title = "(" + code + ") " + title;
        }

        var ogImg = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
        var posterUrl = ogImg ? ogImg[1] : "";

        var castsArr = [];
        var castRegex = /<div[^>]*class=["']actress-tag["'][^>]*><a[^>]*>([\s\S]*?)<\/a>/gi;
        var castMatch;
        while ((castMatch = castRegex.exec(html)) !== null) {
            castsArr.push(castMatch[1].replace(/<[^>]+>/g, '').trim());
        }

        var categoriesArr = [];
        var catSectionMatch = html.match(/<div[^>]*class=["']category-tag["'][^>]*>([\s\S]*?)<\/div>/i);
        if (catSectionMatch) {
            var catSection = catSectionMatch[1];
            var catRegex = /<a[^>]*>([\s\S]*?)<\/a>/gi;
            var cmMatch;
            while ((cmMatch = catRegex.exec(catSection)) !== null) {
                categoriesArr.push(cmMatch[1].replace(/<[^>]+>/g, '').trim());
            }
        }

        // =====================================================================
        // episode.id = canonical URL + #s{serverId}
        // Khi user bấm xem → App gọi getUrlDetail(url#s1) → fetch trang detail
        // → parseDetailResponse trích data-id + server từ fragment → trả AJAX POST
        // =====================================================================

        var servers = [];

        // Lấy canonical URL
        var canonicalMatch = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)
            || html.match(/<meta[^>]*property=["']og:url["'][^>]*content=["']([^"']+)["']/i);
        var pageUrl = canonicalMatch ? canonicalMatch[1] : "";

        // Tìm server buttons: onclick="server(1,3105)" onclick="server(2,3105)"
        var serverRegex = /onclick=["']server\((\d+),\s*(\d+)\)["']/gi;
        var srvMatch;

        while ((srvMatch = serverRegex.exec(html)) !== null) {
            var serverId = srvMatch[1];
            servers.push({
                name: "Server #" + serverId,
                episodes: [{
                    id: pageUrl + "#s" + serverId,
                    name: "Full",
                    slug: "full-s" + serverId
                }]
            });
        }

        // Fallback nếu không tìm thấy server buttons
        if (servers.length === 0 && pageUrl) {
            servers.push({
                name: "Server #1",
                episodes: [{
                    id: pageUrl + "#s1",
                    name: "Full",
                    slug: "full"
                }]
            });
        }

        return JSON.stringify({
            id: "",
            title: title.replace(/<[^>]+>/g, '').trim(),
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description,
            servers: servers,
            quality: "HD",
            lang: "Vietsub",
            year: 0,
            rating: 0,
            casts: castsArr.join(", "),
            director: "",
            country: "",
            category: categoriesArr.join(", "),
            status: code || "Full"
        });

    } catch (e) {
        return "null";
    }
}

// =============================================================================
// STREAM RESOLUTION (3-step: detail page → AJAX POST → embed page)
// =============================================================================

// Fetch chịu được cả 2 kiểu httpRequest: gomhet (object {method,headers,body}) → {body},
// và vaxplayer legacy (4 tham số) → string.
function _vxFetch(url, method, headers, body) {
    method = method || "GET";
    var r;
    try { r = httpRequest(url, { method: method, headers: headers || {}, body: body }); } catch (e) { r = null; }
    if (typeof r === "string") return r;
    if (r && typeof r === "object") {
        if (typeof r.body === "string") return r.body;
        if (r.data != null) return String(r.data);
    }
    try {
        var r2 = httpRequest(url, method, headers || {}, body || "");
        if (typeof r2 === "string") return r2;
        if (r2 && typeof r2.body === "string") return r2.body;
    } catch (e) {}
    return "";
}

// VIDEO flow: nhấn là xem ngay → tự resolve detail → POST ajax.php → iframe play.vlstream.
// Tự POST để KHÔNG phụ thuộc proxyFetchPost/vax.local (vaxplayer không có) → chạy cả 2 máy.
function getStreamLink(episodeId, datasend) {
    try {
        var pageUrl = getUrlDetail(String(episodeId || "").split("#")[0]);
        if (!pageUrl) return "";
        var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
        var html = _vxFetch(pageUrl, "GET", { "User-Agent": UA, "Referer": BASEURL + "/", "Accept": "text/html,application/xhtml+xml,*/*" });
        var dataId = (String(html).match(/data-id=["'](\d+)["']/i) || [])[1] || "";
        if (!dataId) { var um = pageUrl.match(/\/(\d+)\/?$/); if (um) dataId = um[1]; }
        if (!dataId) return "";
        var deviceType = (String(html).match(/deviceType\s*=\s*['"](\w+)['"]/i) || [])[1] || "mobile";
        var vlxxServer = (deviceType === "desktop") ? "1" : "2";
        var serverId = "1";
        var sm = (String(datasend || "") + " " + String(episodeId || "")).match(/#s(\d+)/);
        if (sm) serverId = sm[1];
        var postBody = "vlxx_server=" + vlxxServer + "&id=" + dataId + "&server=" + serverId;
        var ajax = _vxFetch(BASEURL + "/ajax.php", "POST", {
            "User-Agent": UA, "Referer": pageUrl, "Origin": BASEURL,
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "X-Requested-With": "XMLHttpRequest"
        }, postBody);
        var iframe = "";
        try { var j = JSON.parse(ajax); if (j && j.player) { var m = j.player.match(/src=["']([^"']+)["']/i); if (m) iframe = m[1]; } } catch (e) {}
        if (!iframe) { var c = String(ajax).replace(/\\\//g, "/"); var m2 = c.match(/src=(?:\\\\)?["'](https?:\/\/[^"'\\]+)/i); if (m2) iframe = m2[1]; }
        if (iframe) {
            try { console.log("[vlxx] getStreamLink embed=" + iframe); } catch (e) {}
            return JSON.stringify({ url: iframe, isEmbed: true, headers: { "Referer": BASEURL, "Custom-Js": "window.__VAX_VLXX_EMBED__=1;" }, subtitles: [] });
        }
        // POST không chạy được → trả AJAX-POST embed để app tự POST (gomhet).
        return JSON.stringify({
            url: BASEURL + "/ajax.php",
            isEmbed: true,
            postBody: postBody,
            datasend: "vlxx-server-" + serverId,
            headers: { "Referer": pageUrl, "Origin": BASEURL, "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", "X-Requested-With": "XMLHttpRequest" }
        });
    } catch (e) { return ""; }
}

// parseDetailResponse: Nhận HTML tĩnh từ detail page
// Trích data-id + server number → trả AJAX POST config cho App
function parseDetailResponse(html, fetchedUrl) {
    try {
        // Trích data-id từ HTML
        var dataIdMatch = html.match(/data-id=["'](\d+)["']/i);
        var videoId = dataIdMatch ? dataIdMatch[1] : "";

        // Fallback: lấy ID từ URL path (ví dụ: /video/.../3105/)
        if (!videoId && fetchedUrl) {
            var urlIdMatch = fetchedUrl.match(/\/(\d+)\/?(?:#|$)/);
            if (urlIdMatch) videoId = urlIdMatch[1];
        }

        if (!videoId) {
            return JSON.stringify({ url: "", isEmbed: false, headers: {} });
        }

        // Trích server number từ URL fragment (#s1, #s2)
        var serverId = "1";
        if (fetchedUrl) {
            var fragMatch = fetchedUrl.match(/#s(\d+)/);
            if (fragMatch) serverId = fragMatch[1];
        }

        // Trích device type từ HTML
        var deviceMatch = html.match(/deviceType\s*=\s*['"](\w+)['"]/i);
        var deviceType = deviceMatch ? deviceMatch[1] : "mobile";
        var vlxxServer = (deviceType === "desktop") ? "1" : "2";

        // plugin-loader chỉ chạy POST flow khi có cả postBody và datasend.
        // Request được gửi qua proxyFetchPost (ưu tiên vax.local/px), không GET ajax.php.
        return JSON.stringify({
            url: BASEURL + "/ajax.php",
            isEmbed: true,
            postBody: "vlxx_server=" + vlxxServer + "&id=" + videoId + "&server=" + serverId,
            datasend: "vlxx-server-" + serverId,
            headers: {
                "Referer": fetchedUrl ? fetchedUrl.split('#')[0] : BASEURL + "/",
                "Origin": BASEURL,
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                "X-Requested-With": "XMLHttpRequest"
            }
        });
    } catch (error) {
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    }
}

// parseEmbedResponse: Xử lý 2 loại response:
// Depth 1 - AJAX JSON: {"player":"<iframe src=\"...\">"}  → trích iframe URL
// Depth 2 - Embed HTML: JWPlayer sources với .vl URL      → trích stream URL
function parseEmbedResponse(html, url) {
    try {
        // === CASE 1: AJAX JSON response (chứa "player" key) ===
        // Response dạng: {"player":"<iframe src=\"https:\/\/play.vlstream.net\/embed\/hash\/s1\" ...>"}
        // Cần JSON.parse để unescape \/ thành / và \" thành "
        if (html.indexOf('"player"') !== -1) {
            try {
                var jsonObj = JSON.parse(html);
                if (jsonObj && jsonObj.player) {
                    var playerHtml = jsonObj.player;
                    // playerHtml giờ là clean HTML: <iframe src="https://play.vlstream.net/embed/hash/s1" ...>
                    var srcMatch = playerHtml.match(/src=["']([^"']+)["']/i);
                    if (srcMatch) {
                        // ⭐ Mở thẳng trang embed play.vlstream.net bằng WebView (giống web).
                        // Segment .vl là PNG-polyglot (PNG header 71B + TS) → nếu đưa vào
                        // player nội bộ (HLS.js/MSE) sẽ nặng và treo app. WebView + JWPlayer
                        // của họ xử lý mượt như trên web.
                        // Custom-Js marker (khác rỗng) → plugin-loader DỪNG, không fetch
                        // tiếp trang embed để bóc .vl.
                        return JSON.stringify({
                            url: srcMatch[1],
                            isEmbed: true,
                            headers: {
                                "Referer": BASEURL,
                                "Custom-Js": "window.__VAX_VLXX_EMBED__=1;"
                            }
                        });
                    }
                }
            } catch (parseErr) {
                // Fallback: regex trên raw JSON string
                // Unescape \/ trước khi match
                var cleaned = html.replace(/\\\//g, '/');
                // Match src=\"URL\" hoặc src=\\"URL\\"
                var iframeMatch = cleaned.match(/src=(?:\\\\)?["'](https?:\/\/[^"'\\]+)(?:\\\\)?["']/i);
                if (iframeMatch) {
                    return JSON.stringify({
                        url: iframeMatch[1],
                        isEmbed: true,
                        headers: {
                            "Referer": BASEURL,
                            "Custom-Js": "window.__VAX_VLXX_EMBED__=1;"
                        }
                    });
                }
            }
        }

        // === CASE 2: Embed page HTML (JWPlayer with .vl sources) ===
        var fileMatch = html.match(/"file"\s*:\s*"(https?[^"]+\.vl[^"]*)"/i);
        if (fileMatch) {
            return JSON.stringify({
                url: fileMatch[1],
                isEmbed: false,
                mimeType: "application/x-mpegURL",
                headers: {
                    "Referer": "https://play.vlstream.net/"
                }
            });
        }

        // Thử parse sources array
        var sourcesMatch = html.match(/sources\s*:\s*(\[[^\]]+\])/i);
        if (sourcesMatch) {
            try {
                var sources = JSON.parse(sourcesMatch[1]);
                if (sources && sources.length > 0 && sources[0].file) {
                    var sFile = sources[0].file;
                    var isHls = (sources[0].type === 'hls') || sFile.indexOf('.vl') !== -1 || sFile.indexOf('.m3u8') !== -1;
                    return JSON.stringify({
                        url: sFile,
                        isEmbed: false,
                        mimeType: isHls ? 'application/x-mpegURL' : (sFile.indexOf('.mp4') !== -1 ? 'video/mp4' : ''),
                        headers: {
                            "Referer": "https://play.vlstream.net/"
                        }
                    });
                }
            } catch (e) {
                var regexFile = sourcesMatch[1].match(/"file"\s*:\s*"([^"]+)"/i);
                if (regexFile) {
                    return JSON.stringify({
                        url: regexFile[1],
                        isEmbed: false,
                        mimeType: "application/x-mpegURL",
                        headers: {
                            "Referer": "https://play.vlstream.net/"
                        }
                    });
                }
            }
        }

        // Tìm bất kỳ URL .vl nào
        var vlMatch = html.match(/(https?:\/\/[^\s"'\\]+\.vl[^\s"'\\]*)/i);
        if (vlMatch) {
            return JSON.stringify({
                url: vlMatch[1],
                isEmbed: false,
                mimeType: "application/x-mpegURL",
                headers: {
                    "Referer": "https://play.vlstream.net/"
                }
            });
        }

        // Không tìm được gì → trả empty để dừng recursive loop
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    }
}

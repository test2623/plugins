// =============================================================================
// NJAV PLUGIN - https://www.njav.com
// Video URL: /en/xvideos/<slug>   (NO trailing slash)
// List URL:  /en/<category>/?page=N  (trailing slash required on categories)
// =============================================================================

// =============================================================================
// CONFIGURATION & METADATA
// =============================================================================

function getManifest() {
    return JSON.stringify({
        "id": "njav",
        "name": "NJAV",
        "version": "1.2.2",
        "baseUrl": "https://www.njav.com",
        "referrer": "https://www.njav.com/",
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/njav.png",
        "isEnabled": true,
        "isAdult": true,
        "type": "VIDEO",
        "layoutType": "HORIZONTAL",
        "subtitleCat": false
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: 'en/new-release/', title: 'Mới Phát Hành', type: 'Horizontal', path: '' },
        { slug: 'en/recent-update/', title: 'Mới Cập Nhật', type: 'Horizontal', path: '' },
        { slug: 'en/censored/', title: 'Có Che (Censored)', type: 'Horizontal', path: '' },
        { slug: 'en/uncensored/', title: 'Không Che (Uncensored)', type: 'Horizontal', path: '' },
        { slug: 'en/uncensored-leaked/', title: 'Không Che Rò Rỉ', type: 'Horizontal', path: '' }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Mới phát hành', slug: 'en/new-release/' },
        { name: 'Mới cập nhật', slug: 'en/recent-update/' },
        { name: 'Có che (Censored)', slug: 'en/censored/' },
        { name: 'Không che (Uncensored)', slug: 'en/uncensored/' },
        { name: 'Không che rò rỉ', slug: 'en/uncensored-leaked/' },
        { name: 'Nghiệp dư (Amateur)', slug: 'en/amateur/' },
        { name: 'Chinese AV', slug: 'en/chinese-av/' },
        { name: 'Phụ đề tiếng Anh', slug: 'en/english-subtitle/' },
        { name: 'Thể loại', slug: 'en/genre/' },
        { name: 'Diễn viên', slug: 'en/actor/' },
        { name: 'Nhà sản xuất', slug: 'en/make/' },
        { name: 'Loạt phim (Series)', slug: 'en/series/' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: 'Mặc định', value: '' },
            { name: 'Mới nhất', value: 'new' },
            { name: 'Hôm nay', value: 'today' },
            { name: 'Tuần này', value: 'week' },
            { name: 'Tháng này', value: 'month' }
        ],
        category: [
            { name: "Mới phát hành", value: "en/new-release/" },
            { name: "Mới cập nhật", value: "en/recent-update/" },
            { name: "Có che (Censored)", value: "en/censored/" },
            { name: "Không che (Uncensored)", value: "en/uncensored/" },
            { name: "Không che rò rỉ", value: "en/uncensored-leaked/" },
            { name: "Nghiệp dư", value: "en/amateur/" }
        ]
    });
}

// =============================================================================
// URL GENERATION
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
    var baseUrl = "https://www.njav.com";

    var path = (slug || "en/new-release/").trim();

    // Remove leading slash
    if (path.charAt(0) === '/') {
        path = path.substring(1);
    }

    // Ensure en/ prefix
    if (path.indexOf("en/") !== 0) {
        path = "en/" + path;
    }

    // Ensure trailing slash (NJAV requires trailing slash on category pages)
    if (path.charAt(path.length - 1) !== '/') {
        path = path + '/';
    }

    var url = baseUrl + '/' + path;

    // Append page param only if page > 1
    if (page > 1) {
        url += '?page=' + page;
    }

    // Append sort
    if (filters.sort && filters.sort !== '') {
        url += (url.indexOf('?') !== -1 ? '&' : '?') + 'sort=' + filters.sort;
    }

    return url;
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
    var url = "https://www.njav.com/en/search/?keyword=" + encodeURIComponent(keyword);
    if (page > 1) {
        url += "&page=" + page;
    }
    return url;
}

function getUrlDetail(slug) {
    // slug can be:
    //   full URL  : https://www.njav.com/en/xvideos/abc-123
    //   relative  : en/xvideos/abc-123
    //   just id   : abc-123
    if (!slug) return "";
    if (slug.indexOf("http") === 0) return slug;
    if (slug.indexOf("/") === 0) return "https://www.njav.com" + slug;
    if (slug.indexOf("en/xvideos/") === 0) return "https://www.njav.com/" + slug;
    if (slug.indexOf("xvideos/") === 0) return "https://www.njav.com/en/" + slug;
    return "https://www.njav.com/en/xvideos/" + slug;
}

function getUrlCategories() { return "https://www.njav.com/en/genre/"; }
function getUrlCountries()  { return ""; }
function getUrlYears()      { return ""; }

if (typeof globalThis !== 'undefined') {
    globalThis.getManifest         = getManifest;
    globalThis.getHomeSections     = getHomeSections;
    globalThis.getPrimaryCategories= getPrimaryCategories;
    globalThis.getFilterConfig     = getFilterConfig;
    globalThis.getUrlList          = getUrlList;
    globalThis.getUrlSearch        = getUrlSearch;
    globalThis.getUrlDetail        = getUrlDetail;
    globalThis.getUrlCategories    = getUrlCategories;
    globalThis.getUrlCountries     = getUrlCountries;
    globalThis.getUrlYears         = getUrlYears;
}

// =============================================================================
// UTILITY
// =============================================================================

var PluginUtils = {
    cleanText: function (text) {
        if (!text) return "";
        return text
            .replace(/<[^>]*>/g, "")
            .replace(/&amp;/g, "&")
            .replace(/&quot;/g, '"')
            .replace(/&#039;/g, "'")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/&nbsp;/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    },
    getMeta: function (html, property) {
        var r1 = new RegExp('(?:property|name)=["\']' + property + '["\'][^>]*content=(["\'])(.*?)\\1', 'i');
        var r2 = new RegExp('content=(["\'])(.*?)\\1[^>]*(?:property|name)=["\']' + property + '["\']', 'i');
        var m = html.match(r1) || html.match(r2);
        return m ? m[2] : "";
    }
};

// =============================================================================
// PARSERS
// =============================================================================

// SKIP_SEGMENTS: path segments that are not video slugs
var SKIP_SEGMENTS = {
    'tags': true, 'genre': true, 'actor': true, 'make': true, 'series': true,
    'recent-update': true, 'new-release': true, 'censored': true, 'uncensored': true,
    'uncensored-leaked': true, 'amateur': true, 'chinese-av': true, 'chinese-live': true,
    'korean-live': true, 'english-subtitle': true, 'contact': true, 'terms': true,
    'abuse': true, '2257': true, 'site': true, 'user': true, 'search': true,
    'type': true, 'xvideos': true, 'en': true, 'ja': true, 'ko': true, 'zh': true,
    'tw': true, 'vi': true, 'id': true, 'th': true, 'de': true, 'fr': true
};

function parseListResponse(html) {
    var movies = [];

    // Tách các card phim bằng cách chia nhỏ HTML
    var splitPatterns = [
        'class="box-item"',
        'class="col-6 col-sm-4 col-lg-3"',
        'class="card"',
        'class="thumbnail"',
        'class="box"',
        'class="video-card"'
    ];

    var parts = [];
    var patternUsed = "";
    for (var p = 0; p < splitPatterns.length; p++) {
        var tempParts = html.split(splitPatterns[p]);
        if (tempParts.length > parts.length) {
            parts = tempParts;
            patternUsed = splitPatterns[p];
        }
    }

    // Nếu không tách được bằng class, thử tách bằng href có xvideos
    if (parts.length <= 1) {
        parts = html.split(/href=["'](?:https?:\/\/www\.njav\.com)?\/?(?:en)?\/?xvideos\//i);
    }

    var seenSlugs = {};

    for (var i = 1; i < parts.length; i++) {
        var cardHtml = parts[i];

        // Tìm link video trong cardHtml này (chấp nhận cả /en/xvideos/, /xvideos/, xvideos/)
        var linkMatch = cardHtml.match(/href=["'](?:https?:\/\/www\.njav\.com)?\/?(?:en)?\/?xvideos\/([a-zA-Z0-9\-\_]+)["']/i);
        
        var slug = "";
        if (linkMatch) {
            slug = linkMatch[1].toLowerCase();
        } else {
            // Khi split bằng href thì slug nằm ở ngay đầu chuỗi cardHtml trước dấu nháy tiếp theo
            var slugMatch = cardHtml.match(/^([a-zA-Z0-9\-\_]+)["']/);
            if (slugMatch) {
                slug = slugMatch[1].toLowerCase();
            }
        }

        if (!slug || SKIP_SEGMENTS[slug]) continue;

        var videoId = "en/xvideos/" + slug;
        if (seenSlugs[videoId]) continue;
        seenSlugs[videoId] = true;

        // ---- Extract Title ----
        var title = "";

        // 1. Lấy từ div class="detail" chứa thẻ a (chuẩn nhất cho card NJAV)
        var detailMatch = cardHtml.match(/class=["']detail["'][^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i);
        if (detailMatch) {
            title = PluginUtils.cleanText(detailMatch[1]);
        }

        // 2. title="" attribute trong khối cardHtml này
        if (!title) {
            var titleAttrMatch = cardHtml.match(/title=["']([^"']{3,300})["']/i);
            if (titleAttrMatch) title = PluginUtils.cleanText(titleAttrMatch[1]);
        }

        // 3. img alt attribute
        if (!title) {
            var altMatch = cardHtml.match(/<img[^>]+alt=["']([^"']{3,300})["']/i);
            if (altMatch) title = PluginUtils.cleanText(altMatch[1]);
        }

        // 4. Text content của thẻ a chứa slug này
        if (!title) {
            var escapedSlug = slug.replace(/([-_])/g, '\\$1');
            var anchorTextRx = new RegExp('(?:href=["\'][^"\']*' + escapedSlug + '[^>]*>|>)([\\s\\S]{2,300}?)<\/a>', 'i');
            var anchorTextMatch = cardHtml.match(anchorTextRx);
            if (anchorTextMatch) title = PluginUtils.cleanText(anchorTextMatch[1]);
        }

        // 5. Nhãn heading gần nhất
        if (!title || title.length < 2) {
            var hMatch = cardHtml.match(/<h[2-5][^>]*>([\s\S]{2,300}?)<\/h[2-5]>/i);
            if (hMatch) title = PluginUtils.cleanText(hMatch[1]);
        }

        // 6. Fallback từ slug
        if (!title || title.length < 2) {
            title = slug.replace(/-/g, ' ').replace(/\b[a-z]/g, function(c) { return c.toUpperCase(); });
        }

        // ---- Extract Poster ----
        var poster = "";
        // Ưu tiên data-src hơn src vì src thường là base64 placeholder của lazyload
        var dataSrcMatch = cardHtml.match(/data-src=["']([^"']+)["']/i);
        if (dataSrcMatch) {
            poster = dataSrcMatch[1];
        } else {
            var imgMatch = cardHtml.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i);
            if (imgMatch) poster = imgMatch[1];
        }

        if (poster && poster.indexOf("//") === 0) {
            poster = "https:" + poster;
        }

        // ---- Extract Duration ----
        var duration = "";
        var durMatch = cardHtml.match(/class=["']duration["'][^>]*>([^<]+)/i) || cardHtml.match(/(\d{1,2}:\d{2}(?::\d{2})?)/);
        if (durMatch) duration = PluginUtils.cleanText(durMatch[1]);

        // ---- Detect quality ----
        var qualityLabel = "HD";
        if (slug.indexOf("uncensored-leak") !== -1) {
            qualityLabel = "UNCENSORED";
        } else if (slug.indexOf("fc2") !== -1 || slug.indexOf("heyzo") !== -1) {
            qualityLabel = "FC2";
        }

        // ---- Extract JAV code ----
        var code = "";
        var codeMatch = title.match(/([A-Z]{2,8}-\d{3,5})/i) || slug.match(/([a-z]{2,8}-\d{3,5})/i);
        if (codeMatch) code = codeMatch[1].toUpperCase();

        // ---- Extract Preview URL ----
        var previewUrl = "";
        var previewMatch = cardHtml.match(/v-scope=["']Preview\(['"]([^'"]+)['"]\)["']/i);
        if (previewMatch) {
            previewUrl = previewMatch[1];
        }

        movies.push({
            id: "https://www.njav.com/en/xvideos/" + slug,
            title: title,
            posterUrl: poster,
            backdropUrl: poster,
            description: duration ? "Thời lượng: " + duration : "",
            year: 0,
            quality: qualityLabel,
            episode_current: duration || "Full",
            lang: code || "NJAV",
            previewUrl: previewUrl
        });
    }

    // ---- Pagination ----
    var currentPage = 1;
    var totalPages  = 1;

    var activePageM = html.match(/class="[^"]*(?:active|current)[^"]*"[^>]*>\s*(\d+)\s*<\/(?:a|span|li)>/i);
    if (activePageM) currentPage = parseInt(activePageM[1]);

    var pageMatches = html.match(/[?&]page=(\d+)/g);
    if (pageMatches) {
        for (var pi = 0; pi < pageMatches.length; pi++) {
            var pn = parseInt(pageMatches[pi].match(/\d+/)[0]);
            if (pn > totalPages) totalPages = pn;
        }
    }

    return JSON.stringify({
        items: movies,
        pagination: {
            currentPage: currentPage,
            totalPages: Math.max(totalPages, currentPage),
            totalItems: movies.length,
            itemsPerPage: 20
        }
    });
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseMovieDetail(htmlContent, pageUrl) {
    try {
        var title = PluginUtils.getMeta(htmlContent, "og:title") || "";
        var thumb = PluginUtils.getMeta(htmlContent, "og:image") || "";
        var desc  = PluginUtils.getMeta(htmlContent, "og:description") || "";

        // Helper: extract text from <dt>Label</dt><dd>...</dd>
        var getField = function(label) {
            var rx = new RegExp('<dt[^>]*>\\s*' + label + '\\s*<\\/dt>\\s*<dd[^>]*>([\\s\\S]*?)<\\/dd>', 'i');
            var m = htmlContent.match(rx);
            return m ? PluginUtils.cleanText(m[1]) : "";
        };

        // Helper: extract comma-separated names from <a> links in a <dd>
        var getLinksField = function(label) {
            var rx = new RegExp('<dt[^>]*>\\s*' + label + '\\s*<\\/dt>\\s*<dd[^>]*>([\\s\\S]*?)<\\/dd>', 'i');
            var m = htmlContent.match(rx);
            if (!m) return "";
            var linksHtml = m[1];
            var items = [];
            var lr = /<a[^>]+href="[^"]+"[^>]*>([^<]+)<\/a>/gi;
            var lm;
            while ((lm = lr.exec(linksHtml)) !== null) {
                var t = PluginUtils.cleanText(lm[1]);
                if (t) items.push(t);
            }
            return items.length > 0 ? items.join(", ") : PluginUtils.cleanText(linksHtml);
        };

        // Helper: extract actors/genres from page anchor links
        var extractFromLinks = function(pathSeg) {
            var rx = new RegExp('href=["\'](?:https?:\\/\\/www\\.njav\\.com)?\\/en\\/xvideos\\/' + pathSeg + '\\/([^"\']+)["\'][^>]*>([^<]+)<\\/a>', 'gi');
            var items = [];
            var seen = {};
            var m;
            while ((m = rx.exec(htmlContent)) !== null) {
                var t = PluginUtils.cleanText(m[2]);
                if (t && !seen[t]) { seen[t] = true; items.push(t); }
            }
            return items.join(", ");
        };

        var releaseDate = getField("Release date") || getField("Release") || getField("Released");
        var studio      = getField("Maker")  || getField("Studio") || getField("Label");
        var director    = getField("Director");
        var casts       = getLinksField("Actresses") || getLinksField("Actress") || extractFromLinks("actor");
        var genres      = getLinksField("Genres")    || getLinksField("Genre")   || extractFromLinks("genre");
        var series      = getField("Series") || extractFromLinks("series");

        var year = 0;
        if (releaseDate) {
            var yr = parseInt(releaseDate.substring(0, 4));
            if (yr > 1900) year = yr;
        }

        // Extract video numeric ID from petite-vue v-scope attribute
        // NJAV markup: <div id="page-video" v-scope="Video({id: '131129'})">
        var videoId = "";

        var vScopeMatch = htmlContent.match(/id=["']page-video["'][^>]*v-scope=["']([^"']+)["']/i)
                       || htmlContent.match(/id=["']player["'][^>]*v-scope=["']([^"']+)["']/i)
                       || htmlContent.match(/v-scope=["']VideoPage\s*\(\s*\{([^}]+)\}/i)
                       || htmlContent.match(/v-scope=["']Video\s*\(\s*\{([^}]+)\}/i);

        if (vScopeMatch) {
            var vScope  = vScopeMatch[1];
            var idMatch = vScope.match(/\bid\s*:\s*['"]?(\d+)['"]?/) || vScope.match(/"id"\s*:\s*['"]?(\d+)['"]?/);
            if (idMatch) videoId = idMatch[1];
        }

        // Fallback: Video({id: NNN}) anywhere
        if (!videoId) {
            var vpMatch = htmlContent.match(/Video(?:Page)?\s*\(\s*\{\s*\bid\s*:\s*['"]?(\d+)['"]?/i);
            if (vpMatch) videoId = vpMatch[1];
        }

        // Fallback: data-id attribute
        if (!videoId) {
            var dataIdMatch = htmlContent.match(/data-id=["'](\d+)["']/i);
            if (dataIdMatch) videoId = dataIdMatch[1];
        }

        // Extract slug from canonical URL
        var slug = "";
        var canonicalM = htmlContent.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']https?:\/\/www\.njav\.com\/[a-z]+\/xvideos\/([^"'\/]+)["']/i);
        if (canonicalM) slug = canonicalM[1];

        // Build server list
        var servers = [];
        if (videoId) {
            var ajaxUrl = "https://www.njav.com/api/v/" + videoId + "/videos";
            servers.push({
                name: "NJAV HD",
                episodes: [{
                    id: ajaxUrl,
                    name: "Xem Phim",
                    slug: "njav-hd"
                }]
            });
        }

        // Fallback: iframe src
        if (servers.length === 0) {
            var iframeM = htmlContent.match(/<iframe[^>]+src=["']([^"']+)["']/i);
            if (iframeM) {
                servers.push({
                    name: "Embed",
                    episodes: [{ id: iframeM[1], name: "Embed", slug: "embed" }]
                });
            }
        }

        var statusLine = "";
        if (studio)      statusLine += "Studio: " + studio;
        if (releaseDate) statusLine += (statusLine ? " | " : "") + "Release: " + releaseDate;
        if (series)      statusLine += (statusLine ? " | " : "") + "Series: " + series;

        return JSON.stringify({
            id: slug || videoId || "",
            title: PluginUtils.cleanText(title),
            posterUrl: thumb,
            backdropUrl: thumb,
            description: PluginUtils.cleanText(desc),
            year: year,
            rating: 0,
            quality: "HD",
            servers: servers,
            episode_current: servers.length > 0 ? "Full" : "No Source",
            lang: "NJAV",
            category: genres,
            country: "Japan",
            director: director,
            casts: casts,
            status: statusLine
        });
    } catch (e) {
        return "null";
    }
}

function parseDetailResponse(htmlContent, pageUrl) {
    var nextUrl = "";

    try {
        var parsed = JSON.parse(htmlContent);
        var relativeUrl = "";
        if (parsed) {
            if (Array.isArray(parsed) && parsed.length > 0) {
                relativeUrl = parsed[0].url || parsed[0].src || "";
            } else if (parsed.data) {
                if (Array.isArray(parsed.data) && parsed.data.length > 0) {
                    relativeUrl = parsed.data[0].url || parsed.data[0].src || "";
                } else {
                    relativeUrl = parsed.data.url || parsed.data.src || "";
                }
            } else {
                relativeUrl = parsed.url || parsed.src || "";
            }
        }
        if (relativeUrl) {
            if (relativeUrl.indexOf("http") === 0) {
                nextUrl = relativeUrl;
            } else {
                if (relativeUrl.indexOf("/") !== 0) {
                    relativeUrl = "/" + relativeUrl;
                }
                nextUrl = "https://www.njav.com" + relativeUrl;
            }
        }
    } catch (e) {
        // Not JSON
    }

    if (!nextUrl) {
        // Fallback: search for "/vv/" in raw response
        var vvMatch = htmlContent.match(/\/vv\/[a-zA-Z0-9\-_]+/);
        if (vvMatch) {
            nextUrl = "https://www.njav.com" + vvMatch[0];
        }
    }

    if (nextUrl) {
        return JSON.stringify({
            url: nextUrl,
            isEmbed: true,
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Referer": "https://www.njav.com/"
            },
            subtitles: []
        });
    }

    // Fallback: return pageUrl as embed
    return JSON.stringify({
        url: pageUrl || "",
        isEmbed: true,
        headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Referer": "https://www.njav.com/"
        },
        subtitles: []
    });
}

// Custom-Js chạy trong WebView trang /vv/: tự fetch /jm/<token> (cùng origin, có cookie/Cloudflare)
// rồi bóc m3u8 và đẩy sang SnifferBridge. Dùng khi httpRequest tới /jm/ bị chặn (status=0).
function njavVvSnifferJs() {
    return "(function(){try{\n" +
        "function L(m){try{if(window.SnifferBridge&&window.SnifferBridge.log)window.SnifferBridge.log('[njav] '+m);}catch(e){}}\n" +
        "L('vv-trigger start url='+location.href);\n" +
        "var h=document.documentElement.outerHTML;\n" +
        "var j=h.match(/\\/jm\\/[A-Za-z0-9+/=]+/);\n" +
        "L('jmToken='+(j?j[0]:'NONE'));\n" +
        "if(j){var f=document.getElementById('video-frame');if(f){f.src=j[0];f.style.display='block';L('iframe.src set');}var th=document.querySelector('.thumbnail');if(th)th.style.display='none';try{if(typeof clink==='function'){clink();L('clink called');}}catch(e){L('clink err '+e);}}\n" +
        "function send(u){try{if(!u)return;var s=String(u);var m=s.match(/https?:\\/\\/[^\"'\\s]+?\\.m3u8[^\"'\\s]*/);if(!m)return;L('FOUND m3u8 '+m[0]);if(window.SnifferBridge&&window.SnifferBridge.play)window.SnifferBridge.play(m[0],JSON.stringify({Referer:location.href,'User-Agent':navigator.userAgent}));}catch(e){}}\n" +
        "try{var of=window.fetch;window.fetch=function(i){try{send(typeof i==='string'?i:(i&&i.url));}catch(e){}return of.apply(this,arguments);};L('fetch hook');}catch(e){}\n" +
        "try{var xo=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u){try{send(u);}catch(e){}return xo.apply(this,arguments);};L('xhr hook');}catch(e){}\n" +
        "function scan(){try{var v=document.querySelectorAll('video');for(var i=0;i<v.length;i++){send(v[i].currentSrc);send(v[i].src);}}catch(e){}}\n" +
        "try{new MutationObserver(scan).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});}catch(e){}\n" +
        "setInterval(scan,800);scan();\n" +
        "}catch(e){try{if(window.SnifferBridge&&window.SnifferBridge.log)window.SnifferBridge.log('[njav] trigger ERR '+e);}catch(_){}}})();";
}

// Unescape URL nằm trong string JSON/JS: https:\/\/... \u0026 ... &amp;
function njavUnescapeUrl(raw) {
    if (!raw) return "";
    var s = String(raw);
    try {
        return JSON.parse('"' + s + '"');
    } catch (e) {}
    return s.replace(/\\\//g, "/")
            .replace(/\\u0026/gi, "&")
            .replace(/&amp;/g, "&");
}

// Trích m3u8 từ trang /jm/ (JSON-escape hoặc plain)
function njavExtractJmM3u8(htmlContent) {
    if (!htmlContent) return "";
    var m3u8Url = "";
    var jmJson = htmlContent.match(/m3u8["']?\s*:\s*"((?:[^"\\]|\\.)+)"/);
    if (jmJson) {
        m3u8Url = njavUnescapeUrl(jmJson[1]);
    }
    if (!m3u8Url || m3u8Url.indexOf("http") !== 0) {
        var jmPlain = htmlContent.match(/m3u8["']?\s*:\s*['"](https?:\/\/[^"']+)['"]/);
        if (jmPlain) m3u8Url = jmPlain[1];
    }
    if (!m3u8Url || m3u8Url.indexOf("http") !== 0) {
        var genericM3u8 = htmlContent.match(/(https?:\\?\/\\?\/[^\s"'<>]+?\.m3u8[^\s"'<>]*)/i)
                       || htmlContent.match(/(https?:\/\/[^\s"'<>]+?\.m3u8[^\s"'<>]*)/i);
        if (genericM3u8) m3u8Url = njavUnescapeUrl(genericM3u8[1]);
    }
    // Player /jm/ có thể dùng JS packed eval(p,a,c,k,e,d) → giải nén rồi tìm m3u8.
    if (!m3u8Url || m3u8Url.indexOf("http") !== 0) {
        try {
            var evM = htmlContent.match(/eval\(function\(p,a,c,k,e,d\)[\s\S]*?\}\(['"][\s\S]*?['"],\s*\d+,\s*\d+,\s*'[\s\S]*?'\.split\('\|'\)\)\)/);
            if (!evM) evM = htmlContent.match(/eval\(function\(p,a,c,k,e,d\)[\s\S]*?\}\([\s\S]*?\.split\('\|'\)\)\)/);
            if (evM && typeof unpack === "function") {
                var un = unpack(evM[0]);
                var um = un.match(/(https?:\\?\/\\?\/[^\s"'<>]+?\.m3u8[^\s"'<>]*)/i);
                if (um) m3u8Url = njavUnescapeUrl(um[1]);
            }
        } catch (e) {}
    }
    if (m3u8Url && m3u8Url.indexOf("http") === 0) {
        /*
         * ⭐ KHÔNG append &ext=.m3u8 như host cũ (upload18).
         * helvid.com ký query strict → thêm param lạ → 404 "link hỏng".
         */
        return m3u8Url;
    }
    return "";
}

function njavStreamResult(m3u8Url) {
    m3u8Url = njavPickPlayableUrl(m3u8Url);
    return JSON.stringify({
        url: m3u8Url,
        isEmbed: false,
        mimeType: "application/x-mpegURL",
        headers: {
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
            "Accept": "*/*",
            "Referer": "https://upload18.org/",
            "Origin": "https://upload18.org",
            "Sec-Fetch-Site": "cross-site",
            "Sec-Fetch-Mode": "cors",
            "Sec-Fetch-Dest": "empty",
            "Accept-Language": "en-US,en;q=0.9"
        },
        subtitles: []
    });
}

function njavHelvidHeaders() {
    return {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept": "*/*",
        "Referer": "https://upload18.org/",
        "Origin": "https://upload18.org",
        "Sec-Fetch-Site": "cross-site",
        "Sec-Fetch-Mode": "cors",
        "Sec-Fetch-Dest": "empty",
        "Accept-Language": "en-US,en;q=0.9"
    };
}

/*
 * Probe thử 1 URL m3u8 có sống không (GET dính Range, không tải cả playlist).
 * httpRequest ở native env = direct từ thiết bị.
 */
function njavProbePlayable(url) {
    if (!url || typeof httpRequest !== "function") return false;
    try {
        var r = httpRequest(url, {
            headers: Object.assign(njavHelvidHeaders(), { "Range": "bytes=0-2047" })
        });
        if (!r) return false;
        var st = r.status;
        var ok = r.ok === true || st === 200 || st === 206 || (st >= 200 && st < 300);
        if (!ok) return false;
        var body = String(r.body || r.data || "");
        return body.indexOf("#EXT") !== -1;
    } catch (e) {
        return false;
    }
}

/*
 * Chọn URL stream playable:
 *  1. ƯU TIÊN bỏ param i= — nếu helvid cho qua thì hết phụ thuộc IP
 *     (stream đi vax.local/proxy/NAT/IPv6 khác IP render jm vẫn sống).
 *  2. Giữ nguyên URL signed (kèm i=) nếu URL bỏ i= không sống.
 */
function njavPickPlayableUrl(fullUrl) {
    if (!fullUrl || typeof httpRequest !== "function") return fullUrl;
    var stripped = fullUrl;
    try {
        var p = new URL(fullUrl);
        p.searchParams.delete("i");
        stripped = p.toString();
    } catch (e) {
        stripped = fullUrl.replace(/[&?]i=[^&]*/g, "").replace(/\?&/, "?");
    }
    var stripOk = stripped !== fullUrl && njavProbePlayable(stripped);
    var fullOk = stripOk ? true : njavProbePlayable(fullUrl);
    try { console.log("[njav] probe strip=" + stripOk + " full=" + fullOk + " → " + (stripOk ? "strip" : "full")); } catch (e) {}
    if (stripOk) return stripped;
    return fullUrl;
}

function njavFetchText(u, ref) {
    if (typeof httpRequest !== "function") return "";
    try {
        var r = httpRequest(u, {
            method: "GET",
            headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36", "Referer": ref || "https://www.njav.com/" }
        });
        if (!r) return "";
        if (typeof r === "string") return r;
        if (typeof r.body === "string") return r.body;
        if (r.data) return String(r.data);
        return "";
    } catch (e) { return ""; }
}

// VIDEO flow gomhet dùng list id trực tiếp → tự chạy chuỗi /vv/ → /jm/ → m3u8.
function getStreamLink(episodeId, datasend) {
    try {
        var id = String(episodeId || "").trim();
        if (!id) return "";
        var detailUrl = "";
        if (/^https?:\/\//i.test(id)) detailUrl = id;
        else if (/xvideos\//i.test(id)) detailUrl = "https://www.njav.com/en/" + id.replace(/^\/+/, "").replace(/^en\//i, "");
        else if (/^[a-z0-9\-_]+$/i.test(id)) detailUrl = "https://www.njav.com/en/xvideos/" + id;
        if (!detailUrl) return "";

        var slugM = detailUrl.match(/\/xvideos\/([^\/?#]+)/i);
        var slug = slugM ? slugM[1] : "";
        var vvUrl = slug ? ("https://www.njav.com/vv/" + slug) : "";
        var headers = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36", "Referer": "https://www.njav.com/" };

        // 1) Thử thẳng trang player /vv/<slug> (trang player thật, chứa /jm/).
        if (vvUrl && typeof httpRequest === "function") {
            var vvHtml = njavFetchText(vvUrl, detailUrl);
            if (vvHtml && vvHtml.indexOf("/jm/") !== -1) {
                var res = parseEmbedResponse(vvHtml, vvUrl);
                try { var j = JSON.parse(res); if (j && j.url) return res; } catch (e) {}
            }
        }

        // 2) Trang chi tiết → tìm /vv/.
        var page = njavFetchText(detailUrl, "https://www.njav.com/");
        var direct = njavExtractJmM3u8(page);
        if (direct) return njavStreamResult(direct);

        var vvMatch = page.match(/\/vv\/[a-zA-Z0-9\-_]+/);
        if (vvMatch) {
            var vv2 = "https://www.njav.com" + vvMatch[0];
            var vv2Html = njavFetchText(vv2, detailUrl);
            var res2 = parseEmbedResponse(vv2Html, vv2);
            try { var j2 = JSON.parse(res2); if (j2 && j2.url) return res2; } catch (e2) {}
        }

        var idNum = (page.match(/Video\(\{id:\s*['"]?(\d+)/) || [])[1];
        if (idNum) {
            var apiBody = njavFetchText("https://www.njav.com/api/v/" + idNum + "/videos", detailUrl);
            var vv3 = (String(apiBody).match(/\/vv\/[a-zA-Z0-9\-_]+/) || [])[0];
            if (vv3) {
                var vv3Url = "https://www.njav.com" + vv3;
                var vv3Html = njavFetchText(vv3Url, detailUrl);
                var res3 = parseEmbedResponse(vv3Html, vv3Url);
                try { var j3 = JSON.parse(res3); if (j3 && j3.url) return res3; } catch (e3) {}
            }
        }

        // 4) Fallback: để WebView sniff TRANG PLAYER /vv/<slug> (dễ bắt m3u8 hơn trang chi tiết).
        var embedUrl = vvUrl || detailUrl;
        return JSON.stringify({
            url: embedUrl,
            isEmbed: true,
            headers: Object.assign(njavJmHeaders("https://www.njav.com/"), {
                "Custom-Js": (njavVvSnifferJs() + njavHelvidCustomJs())
            }),
            subtitles: []
        });
    } catch (e) { return ""; }
}

// Custom-Js: bắt link helvid.com/*.m3u8 (giống hook webview) để gửi native sniffer.
function njavHelvidCustomJs() {
    return "(function(){if(window.__njavHelvidHook)return;window.__njavHelvidHook=1;" +
        "var H={Accept:'*/*',Referer:'https://upload18.org/',Origin:'https://upload18.org','Sec-Fetch-Site':'cross-site','Sec-Fetch-Mode':'cors','Sec-Fetch-Dest':'empty','Accept-Language':'en-US,en;q=0.9','User-Agent':navigator.userAgent};" +
        "function p(u){u=String(u||'');if(!/https?:\\/\\/[^/]*helvid\\.com\\/.*\\.m3u8(?:[?#]|$)/i.test(u))return;if(window.__njavPlayed)return;window.__njavPlayed=1;try{if(window.SnifferBridge&&window.SnifferBridge.play)window.SnifferBridge.play(u,JSON.stringify(H));}catch(e){}}" +
        "var F=window.fetch;if(F)window.fetch=function(i,o){try{p(typeof i==='string'?i:i&&i.url)}catch(e){}return F.apply(this,arguments)};" +
        "if(window.XMLHttpRequest){var O=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u){try{p(u)}catch(e){}return O.apply(this,arguments)}}" +
        "})();";
}
function njavJmHeaders(ref) {
    return {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Referer": ref || "https://www.njav.com/",
        "Sec-Fetch-Dest": "document",
        "Sec-Fetch-Mode": "navigate",
        "Sec-Fetch-Site": "same-origin",
        "Upgrade-Insecure-Requests": "1"
    };
}

function njavGetHtml(u, ref) {
    if (typeof httpRequest !== "function") return "";
    try {
        var r = httpRequest(u, { headers: njavJmHeaders(ref || "https://www.njav.com/") });
        if (typeof r === "string") return r;
        if (r && typeof r.body === "string") return r.body;
        if (r && r.data != null) return String(r.data);
    } catch (e) {}
    return "";
}

function njavAbsUrl(u, base) {
    try { return new URL(u, base).href; } catch (e) {
        if (/^https?:\/\//i.test(u)) return u;
        var m = String(base || "").match(/^(https?:\/\/[^\/]+)/);
        if (m) return m[1] + (u.charAt(0) === "/" ? "" : "/") + u;
        return u;
    }
}

// Resolve m3u8 từ trang /jm/: bóc m3u8 trực tiếp, nếu không có thì fetch <script src>/<iframe src>
// (player thường đặt m3u8 trong JS ngoài / packed eval) rồi tìm.
function njavResolveJmDeep(body, jmUrl) {
    var direct = njavExtractJmM3u8(body);
    if (direct) { try { console.log("[njav] deep: m3u8 in /jm/ body"); } catch (e) {} return direct; }
    if (typeof httpRequest !== "function") return "";
    var urls = [], seen = {}, m;
    var re = /<(script|iframe|source)[^>]+src=["']([^"']+)["']/gi;
    while ((m = re.exec(body)) !== null) {
        var u = njavAbsUrl(m[2], jmUrl);
        if (/^https?:\/\//i.test(u) && !seen[u]) { seen[u] = 1; urls.push(u); }
        if (urls.length >= 6) break;
    }
    try { console.log("[njav] deep: /jm/ subresources=" + urls.length); } catch (e) {}
    for (var i = 0; i < urls.length; i++) {
        if (/\.(css|png|jpg|jpeg|gif|svg|woff2?|ico)(\?|$)/i.test(urls[i])) continue;
        var b = njavGetHtml(urls[i], jmUrl);
        if (!b) continue;
        var d = njavExtractJmM3u8(b);
        if (d) { try { console.log("[njav] deep: m3u8 in sub " + urls[i].slice(0, 80)); } catch (e) {} return d; }
        // đệ quy 1 tầng cho iframe player
        if (i < 3 && /<script|<iframe/i.test(b) && b.length < 400000) {
            var d2 = njavResolveJmDeepShallow(b, urls[i]);
            if (d2) return d2;
        }
    }
    return "";
}

function njavResolveJmDeepShallow(body, baseUrl) {
    var d = njavExtractJmM3u8(body);
    if (d) return d;
    if (typeof httpRequest !== "function") return "";
    var m, re = /<(script|iframe)[^>]+src=["']([^"']+)["']/gi, n = 0;
    while ((m = re.exec(body)) !== null) {
        if (n++ >= 4) break;
        var u = njavAbsUrl(m[2], baseUrl);
        if (!/^https?:\/\//i.test(u) || /\.(css|png|jpg|jpeg|gif|svg|woff2?|ico)(\?|$)/i.test(u)) continue;
        var b = njavGetHtml(u, baseUrl);
        if (!b) continue;
        var dd = njavExtractJmM3u8(b);
        if (dd) { try { console.log("[njav] deep2: m3u8 in " + u.slice(0, 80)); } catch (e) {} return dd; }
    }
    return "";
}

function parseEmbedResponse(htmlContent, pageUrl) {
    pageUrl = String(pageUrl || "");
    if (pageUrl.indexOf("/vv/") !== -1) {
        // Step 2: From /vv/ page, extract the /jm/ link
        var jmMatch = htmlContent.match(/\/jm\/[a-zA-Z0-9+/=]+/);
        if (jmMatch) {
            var jmUrl = "https://www.njav.com" + jmMatch[0];

            /*
             * ⭐ TỰ fetch trang /jm/ bằng httpRequest (direct từ thiết bị).
             * Trang /jm/ sinh token m3u8 gắn IP người render (param i=<ip/24>);
             * nếu để app fetch (rơi proxy fallback khi direct bị challenge)
             * thì token gắn IP proxy ≠ IP stream → helvid trả 404 "link hỏng".
             */
            if (typeof httpRequest === "function") {
                try {
                    var r = httpRequest(jmUrl, {
                        headers: njavJmHeaders(pageUrl)
                    });
                    if (r && (r.ok || (r.status >= 200 && r.status < 300)) && (r.body || r.data)) {
                        var _jmb = (typeof r.body === "string" ? r.body : r.data) || "";
                        var directM3u8 = njavResolveJmDeep(_jmb, jmUrl);
                        try { var _jb = (typeof r.body === "string" ? r.body : r.data) || ""; console.log("[njav] httpRequest jm → m3u8=" + (directM3u8 ? "OK" : "MISS") + " len=" + _jb.length + " head=" + _jb.replace(/\s+/g, " ").slice(0, 160)); } catch (e2) {}
                        if (directM3u8) {
                            return njavStreamResult(directM3u8);
                        }
                    } else {
                        try { console.log("[njav] httpRequest jm FAIL status=" + (r && r.status)); } catch (e2) {}
                    }
                } catch (e) {}
            }

            // /jm/ bị WAF nếu mở TRỰC TIẾP (Referer sai). Phải nạp /jm/ dạng IFRAME từ /vv/
            // (trình duyệt gửi Referer=/vv/ → pass) → Custom-Js tự set #video-frame=/jm/ + hook helvid.
            return JSON.stringify({
                url: pageUrl || jmUrl,
                isEmbed: true,
                headers: Object.assign(njavJmHeaders("https://www.njav.com/"), {
                    "Custom-Js": (njavVvSnifferJs() + njavHelvidCustomJs())
                })
            });
        }
    } else if (pageUrl.indexOf("/jm/") !== -1) {
        // Step 3: From /jm/ page, extract the m3u8 stream URL (deep: kể cả script/iframe con)
        var m3u8Direct = njavResolveJmDeep(htmlContent, pageUrl);
        if (m3u8Direct) {
            return njavStreamResult(m3u8Direct);
        }
    }

    // Fallback: try finding any m3u8 in the htmlContent (chấp nhận cả escaped \/ )
    var genericM3u8 = njavExtractJmM3u8(htmlContent);
    if (genericM3u8) {
        return njavStreamResult(genericM3u8);
    }

    return JSON.stringify({ url: "" });
}

function parseCategoriesResponse(html) {
    var categories = [];
    var seen = {};

    // Extract genre links from /en/genre/<name> or /en/xvideos/genre/<name>
    var rx = /href=["'](?:https?:\/\/www\.njav\.com)?\/en\/(?:xvideos\/)?genre\/([^"'\/\?]+)["'][^>]*>([^<]+)<\/a>/gi;
    var match;
    while ((match = rx.exec(html)) !== null) {
        var genreSlug = decodeURIComponent(match[1]).trim();
        var name      = PluginUtils.cleanText(match[2]);
        if (!name || name.length < 2) continue;

        // Clean post counts like (120) or 120
        name = name.replace(/\s*\(\d+\)\s*$/, '') // remove (120)
                   .replace(/\s*\d+\s*$/, '')     // remove 120
                   .trim();

        var id = "en/genre/" + genreSlug;
        if (!seen[id]) {
            categories.push({ name: name, slug: id });
            seen[id] = true;
        }
    }

    return JSON.stringify(categories);
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html)     { return "[]"; }

if (typeof globalThis !== 'undefined') {
    globalThis.parseListResponse       = parseListResponse;
    globalThis.parseSearchResponse     = parseSearchResponse;
    globalThis.parseMovieDetail        = parseMovieDetail;
    globalThis.parseDetailResponse     = parseDetailResponse;
    globalThis.parseEmbedResponse      = parseEmbedResponse;
    globalThis.getStreamLink           = getStreamLink;
    globalThis.parseCategoriesResponse = parseCategoriesResponse;
    globalThis.parseCountriesResponse  = parseCountriesResponse;
    globalThis.parseYearsResponse      = parseYearsResponse;
}

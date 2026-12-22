// =============================================================================
// CONFIGURATION & METADATA
// =============================================================================

var BASEURL = "https://sextop1.house";

function getManifest() {
    return JSON.stringify({
        "id": "sextop2",
        "name": "Sextop2",
        "version": "1.2.1",
        "baseUrl": BASEURL,
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/sextop2.png",
        "isEnabled": true,
        "isAdult": true,
        "type": "VIDEO",
        "playerType": "exoplayer",
        "layoutType": "HORIZONTAL"
    });
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Mới cập nhật', slug: 'moi-nhat' },
        { name: 'Diễn viên', slug: 'actresses' },
        { name: 'Vietsub', slug: 'phim-sex-vietsub' },
        { name: 'Không che', slug: 'phim-sex-khong-che' },
        { name: 'JAV HD', slug: 'jav' }
    ]);
}

function getHomeSections() {
    return JSON.stringify([
        { slug: 'phim-sex-hay', title: 'Phim Hay', type: 'Horizontal', path: 'the-loai' },
        { slug: 'phim-sex-vietsub', title: 'Việt Sub', type: 'Horizontal', path: 'the-loai' },
        { slug: 'phim-sex-khong-che', title: 'Không Che', type: 'Horizontal', path: 'the-loai' },
        { slug: 'jav', title: 'JAV', type: 'Horizontal', path: 'the-loai' },
        { slug: 'phim-sex-chau-au', title: 'Âu Mỹ', type: 'Horizontal', path: 'the-loai' },
        { slug: 'phim-sex-trung-quoc', title: 'Trung Quốc', type: 'Horizontal', path: 'the-loai' },
        { slug: 'moi-nhat', title: 'Phim Mới Cập Nhật', type: 'Grid', path: '' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({
        sort: [
            { name: 'Mới nhất', value: 'latest' },
            { name: 'Xem nhiều', value: 'views' }
        ],
        category: [
            { name: "JAV HD", value: "jav" },
            { name: "Vietsub", value: "phim-sex-vietsub" },
            { name: "Không Che", value: "phim-sex-khong-che" },
            { name: "Loạn Luân", value: "phim-sex-loan-luan" },
            { name: "Hiếp Dâm", value: "phim-sex-hiep-dam" },
            { name: "Âu Mỹ", value: "phim-sex-chau-au" },
            { name: "Vụng Trộm", value: "phim-sex-vung-trom" },
            { name: "Học Sinh", value: "phim-sex-hoc-sinh" },
            { name: "Gái Xinh", value: "phim-sex-gai-xinh" },
            { name: "Bạo Dâm", value: "bao-dam" },
            { name: "Xnxx", value: "xnxx" },
            { name: "Xvideos", value: "xvideos" },
            { name: "Doggy", value: "doggy" },
            { name: "Bú cu", value: "bu-cu" },
            { name: "Mông to", value: "mong-to" },
            { name: "Vú To", value: "vu-to" }
        ]
    });
}

// =============================================================================
// URL GENERATION
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;

    // Prioritize category filter if present
    if (filters.category) {
        return BASEURL + "/category/" + filters.category + "/page/" + page + "/";
    }

    if (slug === 'moi-nhat' || !slug) {
        return page > 1 ? BASEURL + "/page/" + page + "/" : BASEURL + "/";
    }

    if (slug === 'actresses') {
        return BASEURL + "/actresses/" + (page > 1 ? "page/" + page + "/" : "");
    }

    // Handle full URL slugs or relative paths
    if (slug.indexOf("http") === 0) {
        return slug + (slug.indexOf("?") === -1 ? "?" : "&") + "page=" + page;
    }

    if (slug.indexOf("/") === 0) {
        return BASEURL + slug + (slug.indexOf("?") === -1 ? "?" : "&") + "page=" + page;
    }

    return BASEURL + "/category/" + slug + "/page/" + page + "/";
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
    return BASEURL + "/?s=" + encodeURIComponent(keyword) + (page > 1 ? "&paged=" + page : "");
}

function getUrlDetail(slug) {
    if (slug.indexOf("http") === 0) return slug;
    if (slug.indexOf("/video/") === 0) return BASEURL + "/phim-sex-viet" + slug;
    if (slug.indexOf("/") === 0) return BASEURL + slug;
    return BASEURL + "/" + slug;
}

function getUrlCategories() {     return BASEURL + "/category/"; }
function getUrlCountries() { return BASEURL + "/"; }
function getUrlYears() { return BASEURL + "/"; }

// =============================================================================
// PARSERS
// =============================================================================

function parseListResponse(html) {
    var moviesMap = {};
    var parts = html.split(/<article[^>]*class=["'][^"']*card[^"']*["'][^>]*>|<a[^>]*class=["'][^"']*short-card[^"']*["'][^>]*>/i);

    for (var i = 1; i < parts.length; i++) {
        var itemHtml = parts[i];

        var titleMatch = itemHtml.match(/<(?:h2|h3|h4)[^>]*class=["'][^"']*(?:card-title|item__title)[^"']*["'][^>]*>([\s\S]*?)<\/(?:h2|h3|h4)>/i)
            || itemHtml.match(/<h4[^>]*>([\s\S]*?)<\/h4>/i)
            || itemHtml.match(/<img[^>]*alt=["']([^"']+)["']/i);
        var title = titleMatch ? cleanText(titleMatch[1]) : "";

        var linkMatch = itemHtml.match(/href=["']([^"']*(?:\/video\/|\/phim-sex\/|\/actresses\/)[^"']+)["']/i)
            || itemHtml.match(/href=["'](https?:\/\/[^"']+)["']/i);
        var fullUrl = linkMatch ? linkMatch[1] : "";
        var slug = fullUrl ? fullUrl.replace(/^https?:\/\/[^/]+/i, '') : "";

        var thumbMatch = itemHtml.match(/<img[^>]*(?:data-src|src)="([^"]+)"/i);
        var thumb = thumbMatch ? thumbMatch[1] : "";

        if (slug) {
            var rawTitle = cleanText(title);
            var isActress = slug.indexOf("/actresses/") === 0;

            var labels = [];
            var labelsMatch = itemHtml.match(/<div[^>]*class=["'][^"']*(?:item__labels|card-badge)[^"']*["'][^>]*>([\s\S]*?)<\/div>|<span[^>]*class=["'][^"']*card-badge[^"']*["'][^>]*>([\s\S]*?)<\/span>/i);
            if (labelsMatch) {
                var spanRegex = /<span>([\s\S]*?)<\/span>/g;
                var spanMatch;
                while ((spanMatch = spanRegex.exec(labelsMatch[1] || labelsMatch[2] || '')) !== null) {
                    labels.push(cleanText(spanMatch[1]));
                }
            }
            var labelText = isActress ? "Diễn viên" : (labels.length > 0 ? labels.join(" | ") : "Full");

            if (!moviesMap[slug]) {
                moviesMap[slug] = {
                    // Item phải có URL tuyệt đối để native không nhận slug dạng /ten-phim như đường dẫn file.
                    id: BASEURL + slug,
                    title: rawTitle || "Phim không tiêu đề",
                    posterUrl: thumb,
                    backdropUrl: thumb,
                    year: 0,
                    quality: isActress ? "ACTRESS" : "HD",
                    episode_current: labelText,
                    lang: "Vietsub"
                };
            } else {
                var existing = moviesMap[slug];
                if ((!existing.title || existing.title === "Phim không tiêu đề") && rawTitle) {
                    existing.title = rawTitle;
                }
                if (!existing.posterUrl && thumb) {
                    existing.posterUrl = thumb;
                    existing.backdropUrl = thumb;
                }
                if (labelText !== "Full") {
                    existing.episode_current = labelText;
                }
            }
        }
    }

    var movies = [];
    for (var key in moviesMap) {
        if (moviesMap.hasOwnProperty(key)) {
            movies.push(moviesMap[key]);
        }
    }

    var totalPages = 1;
    var pagesMatch = html.match(/page=(\d+)"[^>]*class="paginator__item__link"/g);
    if (!pagesMatch) pagesMatch = html.match(/class="paginator__item__link"[^>]*page=(\d+)"/g);

    if (pagesMatch) {
        for (var j = 0; j < pagesMatch.length; j++) {
            var pMatch = pagesMatch[j].match(/page=(\d+)/);
            if (pMatch) {
                var p = parseInt(pMatch[1]);
                if (p > totalPages) totalPages = p;
            }
        }
    }

    return JSON.stringify({
        items: movies,
        pagination: {
            currentPage: 1,
            totalPages: totalPages || 1,
            totalItems: movies.length,
            itemsPerPage: 20
        }
    });
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

var PluginUtils = {
    cleanText: function (text) {
        if (!text) return "";
        return text.replace(/<[^>]*>/g, "")
            .replace(/&amp;/g, "&")
            .replace(/&quot;/g, '"')
            .replace(/&#039;/g, "'")
            .replace(/\s+/g, " ")
            .trim();
    }
};

function parseMovieDetail(html) {
    try {
        var titleMatch = html.match(/<h1[^>]*class="[^"]*heading__title[^"]*"[^>]*>([\s\S]*?)<\/h1>/i)
            || html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)
            || html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
        var title = titleMatch ? titleMatch[1].trim() : "";

        var descMatch = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i)
            || html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
        var description = descMatch ? descMatch[1].replace(/<[^>]*>/g, "").trim() : "";

        var sourceRegex1 = /class="[^"]*(?:set-player-source|player__cdn)[^"]*"[^>]*data-source="([^"]+)"/gi;
        var sourceRegex2 = /data-source="([^"]+)"[^>]*class="[^"]*(?:set-player-source|player__cdn)[^"]*"/gi;
        var sourceRegex3 = /<link[^>]*rel=["']preload["'][^>]*as=["']fetch["'][^>]*href=["']([^"']+\.(?:m3u8|mp4)(?:\?[^"']*)?)["']/gi;

        var servers = [];
        var serverMap = {};
        // Endpoint player dùng WordPress post ID (postid-24114/data-id=24114),
        // không dùng tiktokVideoId/slug video (68671, 68686...).
        var postIdMatch = html.match(/\bpostid-(\d+)\b/i)
            || html.match(/<div[^>]*class=["'][^"']*videoWrapper[^"']*["'][^>]*data-id=["'](\d+)["']/i)
            || html.match(/data-post(?:-id)?=["'](\d+)["']/i)
            || html.match(/id=["']post-(\d+)["']/i);
        var playerEndpoint = postIdMatch
            ? BASEURL + "/wp-json/sextop1/player/?id=" + postIdMatch[1] + "&server=1"
            : "";

        function extractSources(regex, html) {
            var match;
            while ((match = regex.exec(html)) !== null) {
                var url = match[1];
                if (url && !serverMap[url]) {
                    serverMap[url] = true;
                    var name = "Server " + (servers.length + 1);
                    servers.push({
                        name: name,
                        episodes: [{
                            id: url,
                            name: "Full",
                            slug: "full"
                        }]
                    });
                }
            }
        }

        extractSources(sourceRegex1, html);
        extractSources(sourceRegex2, html);
        // Luôn dùng endpoint player để lấy signed HLS mới, tránh lưu URL CDN đã hết hạn.
        if (playerEndpoint) {
            servers = [];
            servers.push({
                name: "Server 1",
                episodes: [{ id: playerEndpoint, name: "Full", slug: "full-s1" }]
            });
        }

        var thumbMatch = html.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/);
        var thumb = thumbMatch ? thumbMatch[1] : "";

        var labels = [];
        var labelsMatch = html.match(/<div[^>]*class=["'][^"']*(?:item__labels|card-badge)[^"']*["'][^>]*>([\s\S]*?)<\/div>|<span[^>]*class=["'][^"']*card-badge[^"']*["'][^>]*>([\s\S]*?)<\/span>/i);
        if (labelsMatch) {
            var spanRegex = /<span>([\s\S]*?)<\/span>/g;
            var spanMatch;
            while ((spanMatch = spanRegex.exec(labelsMatch[1] || labelsMatch[2] || '')) !== null) {
                labels.push(PluginUtils.cleanText(spanMatch[1]));
            }
        }
        var statusText = labels.length > 0 ? labels.join(" | ") : "Full";

        return JSON.stringify({
            id: "",
            title: PluginUtils.cleanText(title),
            posterUrl: thumb,
            backdropUrl: thumb,
            description: PluginUtils.cleanText(description),
            servers: servers,
            quality: "HD",
            lang: "Vietsub",
            year: 0,
            rating: 0,
            casts: "",
            director: "",
            country: "",
            category: "",
            status: statusText
        });
    } catch (e) {
        return "null";
    }
}

function parseDetailResponse(html, fallbackUrl) {
    try {
        console.log('[sextop2] parseDetailResponse url=', fallbackUrl || '', 'htmlLen=', (html || '').length);
        // Xác định endpoint player: có thể app truyền thẳng endpoint, HOẶC truyền trang phim
        // (khi app dùng movie.id làm episode). Cả 2 đều phải ra được endpoint để lấy m3u8 thật.
        var endpointUrl = "";
        if (/\/wp-json\/sextop1\/player\//i.test(fallbackUrl || "")) {
            endpointUrl = fallbackUrl;
        } else if (html) {
            var pidM = html.match(/\bpostid-(\d+)\b/i)
                || html.match(/data-post-id=["'](\d+)["']/i)
                || html.match(/data-id=["'](\d+)["']/i)
                || html.match(/id=["']post-(\d+)["']/i);
            if (pidM) {
                var hostM = String(fallbackUrl || BASEURL).match(/^https?:\/\/[^\/]+/i);
                var epHost = hostM ? hostM[0] : BASEURL;
                endpointUrl = epHost + "/wp-json/sextop1/player/?id=" + pidM[1] + "&server=1";
            }
        }
        if (endpointUrl) {
            // Endpoint này cần được gọi bằng httpRequest để giữ đúng header/cookie của plugin.
            var response = typeof httpRequest === 'function' ? httpRequest(endpointUrl, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json, text/javascript, */*; q=0.01',
                    'Referer': BASEURL + '/',
                    'Origin': BASEURL,
                    'X-Requested-With': 'XMLHttpRequest'
                }
            }) : null;
            var endpointBody = response && response.body ? String(response.body) : String(html || '');
            console.log('[sextop2] player endpoint=', endpointUrl, 'status=', response && response.status, 'bodyLen=', endpointBody.length);
            var endpointData = endpointBody.match(/(?:file|src)\s*:\s*['"]([^'"]+\.m3u8[^'"]*)['"]/i)
                || endpointBody.match(/https?:\\?\/\\?\/[^'"\\s]+\.m3u8[^'"\\s]*/i);
            var endpointHls = endpointData ? (endpointData[1] || endpointData[0]) : '';
            endpointHls = endpointHls.replace(/\\\//g, '/').replace(/\\\\/g, '').replace(/[\\'"<>),;]+$/g, '');
            if (endpointHls) {
                console.log('[sextop2] player HLS=', endpointHls);
                return JSON.stringify({ url: endpointHls, isEmbed: false, mimeType: 'application/x-mpegURL', headers: { 'Referer': BASEURL + '/', 'Origin': BASEURL }, subtitles: [] });
            }
            console.log('[sextop2] player response không có m3u8');
        }
        var sourceMatch = html.match(/class="[^"]*(?:set-player-source|player__cdn)[^"]*"[^>]*data-source="([^"]+)"/i)
            || html.match(/data-source="([^"]+)"[^>]*class="[^"]*(?:set-player-source|player__cdn)[^"]*"/i)
            || html.match(/<link[^>]*rel=["']preload["'][^>]*as=["']fetch["'][^>]*href=["']([^"']+\.(?:m3u8|mp4)(?:\?[^"']*)?)["']/i)
            || html.match(/["'](https?:\/\/[^"']+\.(?:m3u8|mp4)(?:\?[^"']*)?)["']/i);
        var streamUrl = sourceMatch ? sourceMatch[1].replace(/&amp;/g, "&") : "";
        var isMedia = /\.(?:m3u8|mp4)(?:[?#]|$)/i.test(streamUrl);

        console.log('[sextop2] resolved=', (streamUrl || fallbackUrl || '').slice(0, 160), 'isMedia=', isMedia);
        return JSON.stringify({
            url: streamUrl || fallbackUrl || "",
            isEmbed: !isMedia,
            mimeType: isMedia ? (/\.mp4(?:[?#]|$)/i.test(streamUrl) ? "video/mp4" : "application/x-mpegURL") : "",
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Referer": BASEURL + "/",
                "Origin": BASEURL
            },
            subtitles: []
        });
    } catch (e) {
        return JSON.stringify({ url: fallbackUrl || "", isEmbed: true, headers: {}, subtitles: [] });
    }
}

function parseCategoriesResponse(html) {
    var categories = [];
    var regex = /<a[^>]+href="[^"]*\/the-loai\/([^"]+)"[^>]*>([^<]+)<\/a>/g;
    var match;
    var seen = {};

    while ((match = regex.exec(html)) !== null) {
        var slug = match[1];
        var name = cleanText(match[2]);

        if (slug && name && !seen[slug]) {
            seen[slug] = true;
            categories.push({
                name: name,
                slug: slug
            });
        }
    }

    categories.sort(function (a, b) {
        return a.name.localeCompare(b.name);
    });

    return JSON.stringify(categories);
}
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }

function cleanText(text) {
    if (!text) return "";
    return text.replace(/<[^>]*>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/\s+/g, " ")
        .trim();
}

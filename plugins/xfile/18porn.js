var BaseURL = "https://www.18porn.sex";
var popup_html = "";
function getManifest() {
    return JSON.stringify({
        "id": "18porn",          
        "name": "18porn [XXX]",
        "description": "",
        "version": "2.3",             
        "baseUrl": "https://www.18porn.sex",
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/18porn.png", 
        "info": "",
        "isEnabled": true,
        "isAdult": true,
        "layoutType": "HORIZONTAL",
        "author": "Alokillgtv",
        "type": "VIDEO",
        "playerType": "exoplayer",
        popup_html: popup_html
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: 'top-rated/', title: 'Top Tháng', type: 'HORIZONTAL' },
        { slug: 'best/', title: 'Xem Nhiều', type: 'HORIZONTAL' },
        { slug: 'new/', title: 'Hàng Mới', type: 'Grid' }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Vú Bự', slug: 'categories/big-tits/' },
        { name: 'Xinh Đẹp', slug: 'categories/beuatiful/' },
        { name: 'Châu Á', slug: 'categories/asian/' },
        { name: 'Chơi 3', slug: 'categories/threesome/' },
        { name: 'Lỗ Nhị', slug: 'categories/anal/' },
        { name: 'Black', slug: 'search/black/' },
        { name: 'Clip Hay', slug: 'best/' }
    ]);
}

function getFilters() {
    return JSON.stringify({
        "sort": [
            { "name": "Mới nhất", "value": "newest" }
        ]
    });
}

function getUrlList(slug, filtersJson) {
    try {
        var baseUrl = typeof BaseURL !== 'undefined' ? BaseURL : "";
        var baseUrlClean = baseUrl.replace(/\/+$/, "");
        var page = 1;
        var path = slug || "";

        if (filtersJson) {
            try {
                var fixedJson = filtersJson.replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":').replace(/:,/g, ':');
                var filters = JSON.parse(fixedJson);
                page = parseInt(filters.page) || 1;

                if (!slug && filters.category) {
                    if (Array.isArray(filters.category) && filters.category.length > 0) {
                        path = filters.category[0].slug;
                    } else if (typeof filters.category === 'string') {
                        path = filters.category;
                    }
                }
            } catch (jsonErr) {}
        }

        if (/^https?:\/\//i.test(path)) {
            path = path.replace(/\/+$/, "");
            return page > 1 ? (path + "/" + page).replace(/([^:]\/)\/+/g, "$1") : (path + "/").replace(/([^:]\/)\/+/g, "$1");
        }

        if (!path) return baseUrlClean + "/";

        path = path.replace(/^\/+|\/+$/g, "");
        var targetUrl = baseUrlClean + "/" + path;

        if (page > 1) {
            targetUrl += "/" + page;
        } else {
            if (path.indexOf("?") !== 0) {
                targetUrl += "/";
            }
        }

        return targetUrl.replace(/([^:]\/)\/+/g, "$1");

    } catch (e) {
        console.log("getUrlList Error: " + e);
        var fallbackBase = typeof BaseURL !== 'undefined' ? BaseURL : "";
        var fallback = fallbackBase + (slug ? "/" + slug : "");
        return fallback.replace(/([^:]\/)\/+/g, "$1");
    }
}

function getUrlSearch(keyword, filtersJson) {
    try {
        var baseUrl = typeof BaseURL !== 'undefined' ? BaseURL : "";
        var baseUrlClean = baseUrl.replace(/\/+$/, "");
        var page = 1;

        if (filtersJson) {
            try {
                var fixedJson = filtersJson.replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":').replace(/:,/g, ':');
                var filters = JSON.parse(fixedJson);
                page = parseInt(filters.page) || 1;
            } catch (jsonErr) {}
        }

        var encodedKeyword = encodeURIComponent(keyword || "");
        var targetUrl = baseUrlClean + "/search/" + encodedKeyword;

        targetUrl += page > 1 ? "/" + page + "/" : "/";
        return targetUrl.replace(/([^:]\/)\/+/g, "$1");

    } catch (e) {
        console.log("getUrlSearch Error: " + e);
        var fallbackBase = typeof BaseURL !== 'undefined' ? BaseURL : "";
        return (fallbackBase + "/search/" + encodeURIComponent(keyword || "") + "/").replace(/([^:]\/)\/+/g, "$1");
    }
}

function getUrlDetail(slug) {
    if (!slug) return "";
    if (slug.indexOf('http') === 0) return slug;
    return (BaseURL + "/" + slug).replace(/([^:]\/)\/+/g, "$1");
}

function getUrlCategories() { return BaseURL; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// PARSERS
// =============================================================================

function parseListResponse(html) {
    try {
        var items = [];
        var pattern = /(?=<div[^>]*class="[^"]*item[^"]*")/g;
        var splitItems = html.split(pattern).filter(Boolean);

        for (var j = 0; j < splitItems.length; j++) {
            var block = splitItems[j];
            var hrefMatch = block.match(/href="([^"]+)"/i);
            if (!hrefMatch) continue;

            var id = hrefMatch[1].trim().replace("/ttt/click?url=", "");
            var title = "";

            var altMatch = block.match(/title="([^"]+)"/i);
            if (altMatch) {
                title = altMatch[1].trim();
            } else {
                var labelMatch = block.match(/alt="([^"]+)"/i);
                title = labelMatch ? labelMatch[1].trim() : "";
            }

            if (!title || title === "Video không tiêu đề") continue;

            var srcMatch = block.match(/data-src="([^"]+)"/i) || block.match(/src="([^"]+)"/i);
            var posterUrl = srcMatch ? srcMatch[1].trim() : "";

            items.push({
                "id": id,
                "title": title,
                "posterUrl": posterUrl,
                "backdropUrl": posterUrl
            });
        }

        var currentPage = 1;
        var currentMatch = html.match(/class="page-current"[^>]*>\s*<span>\s*(\d+)/i);
        if (currentMatch) {
            currentPage = parseInt(currentMatch[1], 10);
        }

        var lastPage = 1;
        var lastMatch = html.match(/class="last"[^>]*>\s*<a\s+href="[^"]*\/(\d+)\/"/i);
        if (lastMatch) {
            lastPage = parseInt(lastMatch[1], 10);
        }

        return JSON.stringify({
            items: items,
            pagination: {
                currentPage: currentPage,
                totalPages: lastPage,
                totalItems: items.length * lastPage,
                itemsPerPage: items.length
            }
        });
    } catch (error) {
        console.log("parseListResponse Error: " + error);
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseMovieDetail(html, url) {
    console.log("parseMovieDetail URL: " + url);
    var limg = "";
    var lname = "Đang cập nhật...";
    var ldes = "Không có mô tả.";
    var year = 2026;
    var direc = "????";
    var cast = "????";
    var status = "????";
    var duration = "";

    try {
        var matchImg = html.match(/meta\s+property="og:image"\s+content="([^"]+)"/i);
        if (matchImg && matchImg[1]) { limg = matchImg[1]; }

        var matchTitle = html.match(/meta\s+property="og:title"\s+content="([^"]+)"/i);
        if (matchTitle && matchTitle[1]) { lname = matchTitle[1]; }

        var matchDes = html.match(/meta\s+property="og:description"\s+content="([^"]+)"/i);
        if (matchDes && matchDes[1]) { ldes = matchDes[1]; }

        var matchCast = html.match(/class="item"[\s\S]*?Models:([\s\S]*?)<\/div>/i);
        if (matchCast && matchCast[1]) { cast = matchCast[1].trim().replace(/<[^>]*>|\r|Models:/g, "").replace(/\n+/g, ", "); }

        var matchDur = html.match(/Duration:[\s\S]*?em>([\s\S]*?)<\/em>/i);
        if (matchDur && matchDur[1]) { duration = matchDur[1].trim().replace("min", "phút").replace("sec", "giây"); }

        var servers = [
            {
                name: "Server 18Porn",
                episodes: [{ id: url, name: "Xem Ngay", slug: "full" }]
            }
        ];

        return JSON.stringify({
            id: url,
            title: lname,
            originName: lname || "",
            posterUrl: limg,
            backdropUrl: limg,
            description: ldes,
            year: year,
            quality: "HD",
            duration: duration || "",
            servers: servers,
            category: "????",
            director: direc,
            casts: cast,
            status: status || ""
        });

    } catch (error) {
        console.log("parseMovieDetail Error: " + error);
        return "null";
    }
}

function parseDetailResponse(html, url) {
    try {
        console.log("parseDetailResponse input URL: " + url);
        var dlink = url;

        // Bóc tách link video direct từ HTML
        var rmatch = html.match(/video_url:\s*['"](https:\/\/[^'"]+)['"]/i);
        if (rmatch && rmatch[1]) { 
            dlink = rmatch[1].trim(); 
        }

        console.log("parseDetailResponse raw video link: " + dlink);

        // ⭐ Giải quyết redirect và Cookie session của 18porn
        // Server 18porn /get_file/ sẽ trả về 403 Forbidden nếu không có cookie session (PHPSESSID)
        // hoặc khi client không follow redirect sang stor18.18porn.sex.
        // Khi follow 302 sang stor*.18porn.sex/remote_control.php, link MP4 đích phát trực tiếp 200 OK!
        var resolvedUrl = dlink;
        if (dlink && dlink.indexOf("/get_file/") !== -1) {
            var ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
            var pageUrl = url || BaseURL;
            var sessCookie = "";

            // Trích xuất cookie PHPSESSID từ HTML nếu có hoặc gọi httpRequest
            if (typeof httpRequest === "function") {
                try {
                    var pageRes = httpRequest(pageUrl, {
                        method: "GET",
                        headers: { "User-Agent": ua, "Referer": BaseURL }
                    });
                    if (pageRes && pageRes.headers) {
                        var rawCookie = pageRes.headers["Set-Cookie"] || pageRes.headers["set-cookie"] || "";
                        var mCookie = String(rawCookie).match(/PHPSESSID=[^;]+/i);
                        if (mCookie) sessCookie = mCookie[0];
                    }

                    var getHeaders = {
                        "User-Agent": ua,
                        "Referer": BaseURL
                    };
                    if (sessCookie) {
                        getHeaders["Cookie"] = sessCookie;
                    }

                    var fileRes = httpRequest(dlink, {
                        method: "GET",
                        headers: getHeaders
                    });

                    if (fileRes && fileRes.headers) {
                        var loc = fileRes.headers["Location"] || fileRes.headers["location"];
                        if (loc) {
                            resolvedUrl = loc;
                            console.log("parseDetailResponse resolved redirect URL: " + resolvedUrl);
                        }
                    }
                } catch (netErr) {
                    console.log("parseDetailResponse httpRequest follow error: " + netErr);
                }
            }
        }

        var datareturn = JSON.stringify({
            "url": resolvedUrl,
            "isEmbed": false,
            "mimeType": "video/mp4",
            "headers": {
                "Referer": "https://www.18porn.sex",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            },
            "subtitles": [] 
        });

        console.log("parseDetailResponse output data: " + datareturn);
        return datareturn;

    } catch (e) {
        console.log("parseDetailResponse Error: " + e);
        return JSON.stringify({
            "url": "",
            "headers": {}
        });
    }
}

function parseCategoriesResponse(apiResponseJson) {
    var listurl = getLISTmenu();
    var menulist = buildMenu(listurl);
    return JSON.stringify(menulist);
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }

function getLISTmenu() {
    return `
new/@@Mới Nhất
categories/dildo/@@Dildo
categories/blonde/@@Blonde
categories/small-tits/@@Small Tits
categories/stockings/@@Stockings
categories/brunette/@@Brunette
categories/beuatiful/@@Beautiful
categories/solo/@@Solo
categories/masturbation/@@Masturbation
categories/lesbian/@@Lesbian
categories/blowjob/@@Blowjob
categories/hairy-pussy/@@Hairy Pussy
categories/redhead/@@Redhead
categories/latina/@@Latina
categories/asian/@@Asian
categories/creampie/@@Creampie
categories/fisting/@@Fisting
categories/cumshot/@@Cumshot
categories/threesome/@@Threesome
categories/big-tits/@@Big Tits
categories/cum-in-mouth/@@Cum In Mouth
categories/anal/@@Anal
categories/cum-on-face/@@Cum On Face
categories/striptease/@@Striptease
categories/webcam/@@Webcam
categories/outdoors/@@Outdoors
categories/amateur/@@Amateur
categories/toys/@@Toys
categories/teen/@@Teen
categories/pussy-licking/@@Pussy Licking
categories/shaved-pussy/@@Shaved Pussy
categories/group/@@Group
categories/hardcore/@@Hardcore
categories/rimming/@@Rimming
categories/interracial/@@Interracial
categories/old-and-young/@@Old and Young
`;
}

function buildMenu(listurl) {
    let menulist = [];
    if (!listurl) return menulist;
 
    let lines = listurl.split('\n');
    for (let i = 0; i < lines.length; i++) {
        let line = lines[i].trim();
        if (!line || line.indexOf('@@') === -1) continue;
  
        let parts = line.split('@@');
        let link = parts[0] ? parts[0].trim() : "";
        let name = parts[1] ? parts[1].trim() : "";
        let check = parts[2] ? parts[2].trim() : undefined;
  
        if (!link || !name) continue;
  
        let item = {};
        if (check === "false") {
            item = { "slug": link, "title": name, "type": "Horizontal" };
        } else if (check === "true") {
            item = { "slug": link, "title": name, "type": "Grid" };
        } else {
            item = { "slug": link, "name": name };
        }
        menulist.push(item);
    }
    return menulist;
}

function trimHTML(inhtml) {
    var result = inhtml.replace(/<[^>]*>/g, '');
    result = result.replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/\n|\r/gi, ' - ')
        .replace(/\s+/gi, ' ')
        .replace(/^,+|,+$/g, "");
    return result;
}
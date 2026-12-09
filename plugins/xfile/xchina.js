var BASEURL = "https://xchina.co";
var BASEAPI = BASEURL;
var popup_html = "";

var DEV = true;
function getManifest() {
  return JSON.stringify({
    id: "xchina",
    name: "Xchina [XXX]",
    description: "Nguồn phim Vsmov...",
    "version": "2.2",
    baseUrl: "https://xchina.co",
    iconUrl: "https://vaxplugin.alokillgtv.workers.dev/img/icon2/xchina.png",
    isEnabled: true,
    "adblock": false,
    "isAdult": true,
    "layoutType": "HORIZONTAL",
    type: "VIDEO",
    "author": "Alokillgtv",
    popup_html: popup_html,
    playerType: "exoplayer"
  });
}


function log(msg) {
  	console.log(msg);
}

function getHomeSections() {
    return JSON.stringify([
        {"slug": "/videos/series-61c4d9b653b6d.html","title": "Phim Cấp 3","type": "Horizontal"},
       {"slug": "/videos/series-617d3e7acdcc8.html","title": "Nghiệp Dư","type": "Horizontal"},
       {"slug": "/videos/series-6030196781d85.html","title": "Người Mẫu","type": "Horizontal"},
        {"slug": "/videos/series-6206216719462.html","title": "JAV","type": "Horizontal"},
        {"slug": "/videos/series-63824a975d8ae.html","title": "Phim Mới","type": "Grid"}
    ]);
}



function getPrimaryCategories() {
    try {
        var listurl = getLISTmenu();
        var menulist = buildMenu(listurl);
        return JSON.stringify(menulist);
    } catch (e) {
        log("getPrimaryCategories[err]:\n " + e);
        return JSON.stringify([]);
    }
}

function getFilterConfig() {
    try {
        var listurl = getLISTmenu();
        var menulist = buildMenu(listurl);
        return JSON.stringify({
            category: menulist
        });
    } catch (e) {
        log("getFilterConfig[err]:\n " + e);
        return JSON.stringify({ category: [] });
    }
}

function getUrlList(slug, filtersJson) {
  function getPageUrl(originalUrl, pageNumber) {
    /* Trang đầu của Xchina dùng URL series gốc. Chỉ trang > 1 mới dùng
       hậu tố /N.html; trước đây page=1 cũng bị đổi thành /1.html nên
       server trả rỗng/404. */
    if (Number(pageNumber) <= 1) return originalUrl;
    return originalUrl.replace(/\/\d+\.html$/i, "").replace(/\.html$/i, "") + "/" + pageNumber + ".html";
  }
    try {
        
        log("getUrlList[url]: \n" + slug);

        // 1. Kiểm tra nếu slug là link tuyệt đối (chứa http)
        if (slug && slug.indexOf("http") > -1) {
            log("getUrlList[url]: \n" + slug);
            return slug;
        }

        var page = 1;
        var path = slug || "";

        // 2. Xử lý an toàn filtersJson cho link tương đối
        if (filtersJson) {
            var fixedJson2 = filtersJson
                .replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
                .replace(/:,/g, ':');

            try {
                var filters = JSON.parse(fixedJson2);
                page = parseInt(filters.page) || 1;

                if (filters.category) {
                    if (Array.isArray(filters.category) && filters.category.length > 0) {
                        path = filters.category[0].slug;
                    } else if (typeof filters.category === 'string') {
                        path = filters.category;
                    }
                }
            } catch (jsonErr) {}
        }

        // 3. Ghép URL an toàn với BASEURL
        if(path.indexOf("/danh-sach/phim-le") > -1 || path.indexOf("/danh-sach/phim-bo") > -1 || path.indexOf("/danh-sach/thuyet-minh") > -1 || path.indexOf("/danh-sach/long-tieng") > -1){
            var resultUrl = BASEURL;
        }
        else{
            var resultUrl = BASEURL;
        }
        
        if (path) {
            resultUrl += (path.indexOf("/") === 0 ? "" : "/") + path;
        }

        // 4. Ghép tham số phân trang page (tự động nhận biết ? hay &)
        if (page > 1 && resultUrl.indexOf("page=") === -1) {
            var finalUrl = getPageUrl(resultUrl,page);
            resultUrl = finalUrl;
        }

        // 5. Làm sạch dấu // thừa ở path (giữ nguyên https://)
        var finalUrl = resultUrl.replace(/([^:]\/)\/+/g, "$1");
        log("getUrlList[url]: \n" + finalUrl);
        return finalUrl;

    } catch (e) {
        log("getUrlList[err]:\n " + e);
        if (slug && slug.indexOf("http") > -1) {
            log("getUrlList[url]: \n" + slug);
            return slug;
        }
        var fallback = BASEURL + (slug ? (slug.indexOf("/") === 0 ? slug : "/" + slug) : "");
        var finalFallback = fallback.replace(/([^:]\/)\/+/g, "$1");
        log("getUrlList[url]: \n" + finalFallback);
        return finalFallback;
    }
}

function getUrlSearch(keyword, filtersJson) {
    try {
        var page = 1;

        // 1. Giải mã filtersJson lấy trang đúng chuẩn hàm gốc
        if (filtersJson) {
            var fixedJson = filtersJson
                .replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
                .replace(/:,/g, ':');

            try {
                var filters = JSON.parse(fixedJson);
                page = parseInt(filters.page) || 1;
            } catch (jsonErr) {}
        }

        // 2. Khởi tạo URL tìm kiếm kèm cấu trúc /search?lang=vi-VN&q=
        var encodedKeyword = encodeURIComponent(keyword || "");
        var resultUrl = BASEAPI + "/tim-kiem?keyword=" + encodedKeyword;

        // 3. Nếu page > 1 thì nối thêm &page=
        if (page > 1) {
            resultUrl += "&page=" + page;
        }

        var finalUrl = resultUrl.replace(/([^:]\/)\/+/g, "$1");
        log("getUrlSearch[url]: \n" + finalUrl);
        return finalUrl;

    } catch (e) {
        log("getUrlSearch[err]:\n " + e);
        var fallback = BASEURL + "/tim-kiem?keyword=" + encodeURIComponent(keyword || "");
        var finalFallback = fallback.replace(/([^:]\/)\/+/g, "$1");
        log("getUrlSearch[url]: \n" + finalFallback);
        return finalFallback;
    }
}
// /type/hoat-hinh/
//filtersJson = "{page:5}"
//getUrlList("/danh-sach/phim-moi-cap-nhat", filtersJson)
//getUrlSearch("girl", filtersJson)

  function getUrlDetail(slug) {
    try {
        if (!slug) return "";
        log("slug raw: " + slug);

        // 1. Nếu slug đã bắt đầu bằng BASEURL (kể cả dạng https:/ hay https://)
        // Bỏ hết phần BASEURL bị thừa ở đầu nếu có
        var cleanSlug = slug.replace(/^https?:\/*xchina\.co\/*/i, "");

        // 2. Nếu slug vẫn chứa protocol http/https ở đâu đó khác thì giữ nguyên
        if (cleanSlug.indexOf("http") === 0) {
            return cleanSlug;
        }

        // 3. Ghép chuẩn với BASEURL
        var detailUrl = BASEURL + (cleanSlug.indexOf("/") === 0 ? "" : "/") + cleanSlug;
        
        // 4. Khử sạch dấu // bị lặp (giữ lại https://)
        detailUrl = detailUrl.replace(/([^:]\/)\/+/g, "$1");
        
        log("getUrlDetail[url]: \n" + detailUrl);
        return detailUrl;

    } catch (e) {
        log("getUrlDetail[err]:\n " + e);
        return "";
    }
}


function getUrlCategories() { 
    try {
        log("getUrlCategories[url]: \n" + BASEURL);
        return BASEURL; 
    } catch (e) {
        log("getUrlCategories[err]:\n " + e);
        return "";
    }
}


function getUrlCountries() { 
    try {
        return ""; 
    } catch (e) {
        log("getUrlCountries[err]:\n " + e);
        return "";
    }
}

function getUrlYears() { 
    try {
        return ""; 
    } catch (e) {
        log("getUrlYears[err]:\n " + e);
        return "";
    }
}

// =============================================================================
// PARSERS
// =============================================================================
function parseListResponse(html, $url) {
    try {
        var rawHtml = String(html || "");
        log("parseListResponse[url]:\n" + ($url || "") + " | htmlLen=" + rawHtml.length);
        /* Chẩn đoán ngắn để không làm log native quá lớn. */
        log("parseListResponse[head]:\n" + rawHtml.slice(0, 1200));
        var hrefSamples = rawHtml.match(/href\s*=\s*["'][^"']+["']/gi) || [];
        log("parseListResponse[href samples]:\n" + hrefSamples.slice(0, 12).join("\n"));
        log("parseListResponse[markers]: videos=" + (rawHtml.match(/videos?/gi) || []).length +
            " item=" + (rawHtml.match(/class\s*=\s*["'][^"']*item[^"']*["']/gi) || []).length +
            " json=" + (/\{[\s\S]*\}/.test(rawHtml) ? "yes" : "no"));
        var items = [];
        var $doc = _$(html);
        var year = 2026;
        function isVideoItemHref(href) {
            var h = String(href || "").replace(/&amp;/g, "&");
            /* /videos/* là URL danh sách; phim thật dùng /video/<id>. */
            return /(?:^|\/)(?:video)\/[^/?#]+/i.test(h) && !/(?:series|new|latest|page)/i.test(h);
        }

        $doc.find(".item").each(function(){
            var slug = this.find("a").attr("href");
            if (!slug) return;
            if (!isVideoItemHref(slug)) return;

            // Nếu slug là đường dẫn tương đối (ví dụ /video/id-123.html) thì mới ghép BASEURL
            if (slug.indexOf("http") === -1 && slug.indexOf("://") === -1) {
                slug = BASEURL + (slug.indexOf("/") === 0 ? "" : "/") + slug;
            }

            // Xóa dấu // thừa nhưng GIỮ NGUYÊN https://
            slug = slug.replace(/([^:]\/)\/+/g, "$1");

            var name = this.find("a").attr("title");
            var poster = this.find(".img").attr("style");
            poster = poster ? poster.replace(/.*["']([^"']+)["'].*/, "$1") : "";

            if (name && name.length > 5 && slug.length > 5) {
                items.push({
                    "id": slug, // Lưu trực tiếp URL đã chuẩn hóa
                    "title": name,
                    "posterUrl": typeof poster === "string" ? poster : "",
                    "backdropUrl": typeof poster === "string" ? poster : "",
                    "year": typeof year === "number" ? year : 2026
                });
            }
        });

        /* Xchina đôi lúc đổi class card, không còn .item. Fallback này lấy
           trực tiếp link video trong HTML để danh sách không bị rỗng. */
        if (!items.length) {
            var source = rawHtml;
            var seen = {};
            var re = /<a\b([^>]*href=["'][^"']+["'][^>]*)(?:>|\/?>)([\s\S]*?)<\/a>/gi;
            var m;
            while ((m = re.exec(source)) !== null) {
                var attrs = m[1] || "", body = m[2] || "";
                var hm = attrs.match(/href=["']([^"']+)["']/i);
                if (!hm) continue;
                var href = hm[1];
                href = href.replace(/&amp;/g, "&");
                if (!isVideoItemHref(href)) continue;
                if (href.indexOf("http") !== 0) href = BASEURL + (href.charAt(0) === "/" ? "" : "/") + href;
                href = href.replace(/([^:]\/ )\/+/g, "$1").replace(/([^:]\/)\/+/g, "$1");
                if (seen[href]) continue;
                var tm = attrs.match(/(?:title|data-title)=["']([^"']+)["']/i);
                var am = body.match(/<img\b[^>]*(?:alt|title)=["']([^"']+)["']/i);
                var title = tm ? tm[1] : (am ? am[1] : body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
                if (!title || title.length < 2) continue;
                var im = body.match(/(?:src|data-src|data-original)=["']([^"']+)["']/i);
                seen[href] = true;
                items.push({ id: href, title: decodeHTMLEntities(title), posterUrl: im ? im[1] : "", backdropUrl: im ? im[1] : "", year: year });
            }
        }
        log("parseListResponse[items]: " + items.length + " | rawVideoLinks=" + (rawHtml.match(/\/videos?\//gi) || []).length);

        return JSON.stringify({
            "items": items,
            "pagination": {
                "currentPage": 1,
                "totalPages": 9999
            }
        });
    } catch (e) {
        log("parseListResponse[err]:\n " + e);
        return JSON.stringify({
            "items": [],
            "pagination": { "currentPage": 1, "totalPages": 1 }
        });
    }
}


//html = sourceHTML;
// https://vicdn.cc/api/type/hoat-hinh/1
// https://vicdn.cc/?q=ta
//JSON.parse(parseListResponse(sourceHTML, "https://vicdn.cc/api/type/hoat-hinh/1"))

//$data = parseJSDataIsolated(script);
function parseSearchResponse(html, url) {
    try {
        log("parseSearchResponse[url]: \n" + url);
        return parseListResponse(html, url);
    } catch (e) {
        log("parseSearchResponse[err]:\n " + e);
        return JSON.stringify({
            "items": [],
            "pagination": {
                "currentPage": 1,
                "totalPages": 1
            }
        });
    }
}

function decodeHTMLEntities(str) {
    try {
        if (!str) return "";
        return str.replace(/&#(\d+);|&#x([0-9a-fA-F]+);/g, (match, dec, hex) => {
            if (dec) {
                return String.fromCharCode(parseInt(dec, 10));
            }
            if (hex) {
                return String.fromCharCode(parseInt(hex, 16));
            }
            return match;
        });
    } catch (e) {
        log("decodeHTMLEntities[err]:\n " + e);
    }
}

function _xExtractMedia(html) {
    var s = String(html || "").replace(/\\\//g, "/").replace(/\\u0026/gi, "&");
    var stream = "", subtitle = "", embed = "", m;
    var mediaRe = /(?:https?:)?\/\/[^"'<>\s\\]+\.(?:m3u8|mp4|m3u|mpd)(?:\?[^"'<>\s\\]*)?/ig;
    while ((m = mediaRe.exec(s)) !== null) {
        var u = m[0].indexOf("//") === 0 ? "https:" + m[0] : m[0];
        if (!/\.(?:jpg|jpeg|png|webp|gif)(?:[?#]|$)/i.test(u)) { stream = u; break; }
    }
    var sm = s.match(/(?:vttUrl|subtitle|subtitles?|captions?)["'\s:=]+["'](https?:\/\/[^"']+\.vtt[^"']*)/i);
    if (sm) subtitle = sm[1];
    if (!stream) {
        var fm = s.match(/(?:file|src|source|url|playUrl|videoUrl)["'\s:=]+["'](https?:\/\/[^"']+)["']/i);
        if (fm && /\.(?:m3u8|mp4|mpd)/i.test(fm[1])) stream = fm[1];
    }
    if (!stream) {
        var im = s.match(/<(?:iframe|source|video)\b[^>]*(?:src|data-src|data-url)=["']([^"']+)["']/i);
        if (im) {
            embed = im[1].replace(/&amp;/g, "&");
            if (embed.indexOf("//") === 0) embed = "https:" + embed;
            else if (embed.charAt(0) === "/") embed = BASEURL + embed;
        }
    }
    log("extractMedia stream=" + (stream || "EMPTY") + " embed=" + (embed || "EMPTY") + " subtitle=" + (subtitle || "EMPTY"));
    return { stream: stream, embed: embed, subtitle: subtitle };
}

function _xPlayerScriptDiag(movieUrl) {
    if (typeof httpRequest !== "function") return;
    try {
        var pageRef = movieUrl || (BASEURL + "/");
        var commonHeaders = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept": "*/*", "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
            "Referer": pageRef, "Origin": BASEURL,
            "Sec-Fetch-Dest": "script", "Sec-Fetch-Mode": "no-cors", "Sec-Fetch-Site": "same-origin"
        };
        var scripts = [
            BASEURL + "/assets/player/video.min.js?v=tmqyta",
            BASEURL + "/assets/player/videojs-landscape-fullscreen.min.js?v=tmr9lx",
            BASEURL + "/assets/app.js?v=tnscvh"
        ];
        for (var si = 0; si < scripts.length; si++) {
            var scriptUrl = scripts[si], r = httpRequest(scriptUrl, { method: "GET", headers: commonHeaders });
            var js = r && r.body !== undefined ? String(r.body) : String(r || "");
            var status = r && (r.status || r.statusCode || r.code);
            log("XCHINA NATIVE SCRIPT status=" + (status || "?") + " len=" + js.length + " url=" + scriptUrl);
            if (!js || js.charAt(0) === "<") { log("XCHINA NATIVE SCRIPT BLOCK BODY:\n" + js.slice(0, 260)); continue; }
            var terms = ["TOUCH_PAYLOAD", "m3u8", "mp4", "source", "video", "player", "/api/", "fetch(", "XMLHttpRequest"];
            var out = [];
            for (var ti = 0; ti < terms.length; ti++) {
                var at = js.indexOf(terms[ti]);
                if (at >= 0) out.push("[" + terms[ti] + "] " + js.slice(Math.max(0, at - 220), at + 520));
            }
            log("XCHINA NATIVE SCRIPT MARKERS:\n" + (out.join("\n---\n") || "none"));
        }
    } catch (e) { log("XCHINA NATIVE APPJS error=" + (e && e.message || e)); }
}

function parseMovieDetail(html, url) {
    try {
        log("parseMovieDetail[url]: \n" + url);
        var $doc = _$(html)
        // === BƯỚC 2: TRÍCH XUẤT THÔNG TIN PHIM ===
        var lurl = "";
        var limg = "";
        var lname = "Đang cập nhật...";
        var ldes = "Không có mô tả.";
        var ldirec = "";
        var lactor = "";
        var lduran = "";
        var status = "";
        var category = "";
        var episode_current = "";
        var year = 2026;
        var extra = "";
        var lang = "";
        var country = "";
        var quality = "";
        var director = "";
        var media = _xExtractMedia(html);
        var subtitle = media.subtitle;
        var posterMatch = String(html || "").match(/(?:poster|thumbnail)["'\s:=]+["'](https?:\/\/[^"']+)["']/i);
        if (posterMatch) limg = posterMatch[1];
        lname = $doc.find("h1").text();
        var servers = [];
        servers.push({
            name: "Server",
            episodes: [{
                id: url,
                name: "Tập 1",
                slug: "tap-1",
                subtitle: subtitle
            }]
        })

        
        return JSON.stringify({
            id: url,
            title: lname,
            posterUrl: limg,
            backdropUrl: limg,
            description: ldes,
            quality: quality,
            year: year,
            rating: 8.5,
            status: status,
            category: category,
            episode_current: episode_current,
            servers: servers,
            duration: lduran || "",
            casts: lactor || "",
            director: director || "",
            lang: lang,
            country: country,
            extra: extra
        });

    } catch (e) {
        log("parseMovieDetail[err]:\n " + e);
        return JSON.stringify({
            id: url || url || "error",
            title: "error",
            servers: []
        });
    }
}

//var html = sourceHTML;
//var url = "https://hentaivietsub.com/hentai/enjo-kouhai-tap-11?//current=1&maxEpi=11"
//JSON.parse(parseMovieDetail(sourceHTML, "https://vicdn.cc/api/info/tv-278275-1"))

//$data = JSON.parse(sourceHTML)


function parseDetailResponse(html, url) {
    log("parseDetailResponse url=" + url + " htmlLen=" + String(html || "").length);
    try {
        var media = _xExtractMedia(html);
        if (!media.stream && url && typeof httpRequest === "function") {
            try {
                var r = httpRequest(url, { method: "GET", headers: { "User-Agent": "Mozilla/5.0", "Referer": BASEURL + "/" } });
                var fresh = r && r.body !== undefined ? String(r.body) : String(r || "");
                log("parseDetailResponse retry htmlLen=" + fresh.length);
                media = _xExtractMedia(fresh);
            } catch (retryErr) { log("parseDetailResponse retry error: " + retryErr); }
        }
        if (!media.stream && !media.embed) {
            var body = String(html || "");
            var iframeMatches = body.match(/<(?:iframe|source|video)\b[^>]*>/gi) || [];
            var scripts = body.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) || [];
            var relevantScripts = [];
            for (var si = 0; si < scripts.length; si++) {
                if (/(?:player|video|source|encrypt|m3u8|mp4|iframe|stream|api)/i.test(scripts[si])) {
                    relevantScripts.push(scripts[si].slice(0, 1800));
                    if (relevantScripts.length >= 5) break;
                }
            }
            var relevantLines = body.split(/\r?\n/).filter(function (line) {
                return /(?:player|video|source|encrypt|m3u8|mp4|iframe|stream|\.js\?)/i.test(line) && !/(?:RATING|rating|keywords|description)/i.test(line);
            }).slice(-12);
            log("XCHINA PLAYER DIAG iframeTags=" + iframeMatches.slice(0, 5).join(" | ") +
                " | relevantLines=" + relevantLines.join("\n").slice(0, 5000) +
                " | relevantScripts=" + relevantScripts.join("\n---SCRIPT---\n").slice(0, 8000));
            _xPlayerScriptDiag(url);
        }
        if (!media.stream && media.embed) {
            log("parseDetailResponse returning embed URL=" + media.embed);
            return JSON.stringify({ url: media.embed, isEmbed: true, headers: { "User-Agent": "Mozilla/5.0", Referer: BASEURL + "/" }, subtitles: media.subtitle ? [{ lang: "chines", url: media.subtitle }] : [] });
        }
        return JSON.stringify({
            url: media.stream,
            isEmbed: false,
            mimeType: /\.mp4(?:[?#]|$)/i.test(media.stream) ? "video/mp4" : "application/x-mpegURL",
            headers: { "User-Agent": "Mozilla/5.0", Referer: BASEURL + "/" },
            subtitles: media.subtitle ? [{ lang: "chines", url: media.subtitle }] : []
        });
    } catch (e) {
        log("parseDetailResponse[err]:\n " + e);
        return JSON.stringify({ url: "", isEmbed: false, headers: {}, subtitles: [] });
    }
}

function parseCategoriesResponse(apiResponseJson) {
    try {
        var listurl = getLISTmenu();
        var menulist = buildMenu(listurl);
        return JSON.stringify(menulist);
    } catch (e) {
        log("parseCategoriesResponse[err]:\n " + e);
        return JSON.stringify([]);
    }
}

function parseCountriesResponse(html) {
    try {
        return "[]";
    } catch (e) {
        log("parseCountriesResponse[err]:\n " + e);
        return "[]";
    }
}

function parseYearsResponse(html) {
    try {
        return "[]";
    } catch (e) {
        log("parseYearsResponse[err]:\n " + e);
        return "[]";
    }
}


// https://vsmov.com/api/the-loai/hanh-dong
function getLISTmenu() {
    return `[{"link":"/the-loai/action-adventure/","name":"Action & Adventure"},{"link":"/the-loai/bi-an/","name":"Bí Ẩn"},{"link":"/the-loai/chien-tranh/","name":"Chiến Tranh"},{"link":"/the-loai/chinh-kich/","name":"Chính Kịch"},{"link":"/the-loai/chinh-tri-chien-tranh/","name":"Chính Trị - Chiến Tranh"},{"link":"/the-loai/chu-de-thuc-te/","name":"Chủ Đề Thực Tế"},{"link":"/the-loai/co-trang/","name":"Cổ Trang"},{"link":"/the-loai/drama/","name":"Drama"},{"link":"/the-loai/gia-dinh/","name":"Gia Đình"},{"link":"/the-loai/gia-tuong/","name":"Giả Tưởng"},{"link":"/the-loai/giat-gan/","name":"Giật Gân"},{"link":"/the-loai/hai/","name":"Hài"},{"link":"/the-loai/hanh-dong/","name":"Hành Động"},{"link":"/the-loai/hanh-dong-phieu-luu/","name":"Hành Động & Phiêu Lưu"},{"link":"/the-loai/hinh-su/","name":"Hình Sự"},{"link":"/the-loai/hoat-hinh/","name":"Hoạt Hình"},{"link":"/the-loai/hoc-duong/","name":"Học Đường"},{"link":"/the-loai/hon-nhan/","name":"Hôn Nhân"},{"link":"/the-loai/hu-cau/","name":"Hư Cấu"},{"link":"/the-loai/khoa-hoc-vien-tuong/","name":"Khoa Học Viễn Tưởng"},{"link":"/the-loai/khoa-hoc-vien-tuong-gia-tuong/","name":"Khoa Học Viễn Tưởng & Giả Tưởng"},{"link":"/the-loai/kiem-hiep/","name":"Kiếm hiệp"},{"link":"/the-loai/kinh-di/","name":"Kinh Dị"},{"link":"/the-loai/lang-man/","name":"Lãng Mạng"},{"link":"/the-loai/lang-mang/","name":"Lãng Mạng"},{"link":"/the-loai/lgbt/","name":"LGBT"},{"link":"/the-loai/phieu-luu/","name":"Phiêu Lưu"},{"link":"/the-loai/phim-nhac/","name":"Phim Nhạc"},{"link":"/the-loai/phuctrangcodai/","name":"Phụctrangcổđại"},{"link":"/the-loai/sci-fi-fantasy/","name":"Sci-Fi & Fantasy"},{"link":"/the-loai/thanh-xuan/","name":"Thanh Xuân"},{"link":"/the-loai/thieu-nhi/","name":"Thiếu Nhi"},{"link":"/the-loai/thuong-truong/","name":"Thương Trường"},{"link":"/the-loai/tien-hiep/","name":"Tiên Hiệp"},{"link":"/the-loai/tieu-thuyet-chuyen-the/","name":"Tiểu Thuyết Chuyển Thể"},{"link":"/the-loai/tinh-ban/","name":"Tình Bạn"},{"link":"/the-loai/tinh-tiet/","name":"Tình Tiết"},{"link":"/the-loai/tinh-yeu-ngot-ngao/","name":"Tình Yêu Ngọt Ngào"},{"link":"/the-loai/toi-pham/","name":"Tội Phạm"},{"link":"/the-loai/tra-thu/","name":"Trả Thù"},{"link":"/the-loai/truyen-hinh-thuc-te/","name":"Truyền Hình Thực Tế"},{"link":"/the-loai/vien-tuong/","name":"Viễn Tưởng"},{"link":"/the-loai/vo-hiep/","name":"Võ hiệp"},{"link":"/the-loai/vo-thuat/","name":"Võ Thuật"},{"link":"/the-loai/xa-hoi-den/","name":"Xã Hội Đen"}]`;
}

function buildMenu(menuStr, type) { 
    var menuArray = JSON.parse(menuStr); 
    let menulist = []; 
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

function _$(param) {
    // -------------------------------------------------------------
    // 1. HELPER PARSER & UTILS
    // -------------------------------------------------------------
    function parseHTML(htmlString) {
        let nodes = [];
        let root = { id: 0, tag: "ROOT", attrs: {}, childrenIds: [], parentId: null };
        nodes.push(root);

        try {
            let html = (htmlString || "").trim();
            if (!html) return { root, nodes };

            const VOID_TAGS = new Set(["area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"]);
            let stack = [0];
            let tagRegex = /<(?:\/([a-zA-Z0-9_-]+)|([a-zA-Z0-9_-]+)([^>]*?)(\/)?)\s*>/g;
            
            let lastIndex = 0;
            let match;
            let maxIter = 50000;
            let iter = 0;

            while ((match = tagRegex.exec(html)) !== null && iter++ < maxIter) {
                let textBefore = html.slice(lastIndex, match.index).trim();
                let parentId = stack[stack.length - 1];

                if (textBefore) {
                    let textId = nodes.length;
                    nodes.push({ id: textId, tag: "#text", text: textBefore, attrs: {}, childrenIds: [], parentId: parentId });
                    nodes[parentId].childrenIds.push(textId);
                }

                lastIndex = tagRegex.lastIndex;
                let isCloseTag = !!match[1];
                let tagName = (match[1] || match[2] || "").toLowerCase();
                let attrStr = match[3] || "";
                let isSelfClosing = !!match[4] || VOID_TAGS.has(tagName);

                if (isCloseTag) {
                    for (let i = stack.length - 1; i > 0; i--) {
                        if (nodes[stack[i]].tag === tagName) {
                            stack.splice(i);
                            break;
                        }
                    }
                } else {
                    let attrs = {};
                    let attrRegex = /([a-zA-Z0-9_-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
                    let attrMatch;
                    while ((attrMatch = attrRegex.exec(attrStr)) !== null) {
                        attrs[attrMatch[1].toLowerCase()] = attrMatch[2] || attrMatch[3] || attrMatch[4] || "";
                    }

                    let nodeId = nodes.length;
                    let node = { id: nodeId, tag: tagName, attrs: attrs, childrenIds: [], parentId: parentId };
                    nodes.push(node);
                    nodes[parentId].childrenIds.push(nodeId);

                    if (!isSelfClosing) {
                        stack.push(nodeId);
                    }
                }
            }

            let remainingText = html.slice(lastIndex).trim();
            if (remainingText && stack.length > 0) {
                let parentId = stack[stack.length - 1];
                let textId = nodes.length;
                nodes.push({ id: textId, tag: "#text", text: remainingText, attrs: {}, childrenIds: [], parentId: parentId });
                nodes[parentId].childrenIds.push(textId);
            }
        } catch (err) {
            if (typeof window !== "undefined" && window.log) window.log("parseHTML error: " + err.message);
        }
        return { root, nodes };
    }

    function getNodeText(node, nodes, depth) {
        if (!node || (depth || 0) > 20) return "";
        if (node.tag === "#text") return node.text || "";
        let text = "";
        if (node.childrenIds) {
            for (let cid of node.childrenIds) {
                text += getNodeText(nodes[cid], nodes, (depth || 0) + 1) + " ";
            }
        }
        return text.trim();
    }

    // -------------------------------------------------------------
    // 2. QUERY ENGINE & SELECTOR MATCHING
    // -------------------------------------------------------------
    function matchSingleSelector(node, sel, nodes) {
        if (!node || node.tag === "#text" || node.tag === "ROOT") return false;

        let cleanSel = sel;
        
        // 1. Tách pseudo positional (:first, :last, :eq)
        cleanSel = cleanSel.replace(/:first|:last|:eq\([0-9]+\)/gi, "").trim();

        // 2. Tách pseudo :content(...)
        let pseudoContentArg = null;
        let contentMatch = cleanSel.match(/:content\((['"]?)(.*?)\1\)/i);
        if (contentMatch) {
            pseudoContentArg = contentMatch[2];
            cleanSel = cleanSel.replace(contentMatch[0], "").trim();
        }

        // 3. Khớp Selector gốc
        if (cleanSel && cleanSel !== "*") {
            let tagMatch = cleanSel.match(/^[a-zA-Z0-9_-]+/);
            if (tagMatch && node.tag !== tagMatch[0].toLowerCase()) return false;

            let idMatch = cleanSel.match(/#([a-zA-Z0-9_-]+)/);
            if (idMatch && (!node.attrs || node.attrs.id !== idMatch[1])) return false;

            // Class matching (hỗ trợ Tailwind)
            let classMatches = cleanSel.match(/\.([a-zA-Z0-9_\-\/\\:]+)/g);
            if (classMatches) {
                if (!node.attrs || !node.attrs.class) return false;
                let elClasses = node.attrs.class.split(/\s+/);
                for (let c of classMatches) {
                    let targetClass = c.substring(1);
                    if (!elClasses.includes(targetClass)) return false;
                }
            }

            let attrMatch = cleanSel.match(/\[([a-zA-Z0-9_-]+)(?:=['"]?(.*?)['"]?)?\]/);
            if (attrMatch) {
                let attrName = attrMatch[1].toLowerCase();
                let attrVal = attrMatch[2];
                if (!node.attrs || !(attrName in node.attrs)) return false;
                if (attrVal !== undefined && node.attrs[attrName] !== attrVal) return false;
            }
        }

        if (pseudoContentArg !== null) {
            let fullText = getNodeText(node, nodes, 0);
            let keywords = pseudoContentArg.split("|").map(k => k.trim().toLowerCase());
            let found = keywords.some(kw => fullText.toLowerCase().includes(kw));
            if (!found) return false;
        }

        return true;
    }

    function querySelectorAllSingleLevel(startNode, selector, nodes) {
        let results = [];
        function search(currentId, depth) {
            if (depth > 50) return;
            let current = nodes[currentId];
            if (!current) return;

            if (current.tag !== "ROOT" && current.tag !== "#text" && current.id !== startNode.id) {
                if (matchSingleSelector(current, selector, nodes)) {
                    results.push(current);
                }
            }
            if (current.childrenIds) {
                for (let cid of current.childrenIds) {
                    search(cid, depth + 1);
                }
            }
        }
        search(startNode.id, 0);

        if (selector.indexOf(":first") !== -1) return results.slice(0, 1);
        if (selector.indexOf(":last") !== -1) return results.slice(-1);
        
        let eqMatch = selector.match(/:eq\(([0-9]+)\)/i);
        if (eqMatch) {
            let idx = parseInt(eqMatch[1], 10);
            return results[idx] ? [results[idx]] : [];
        }

        return results;
    }

    function querySelectorAll(startNode, selector, nodes) {
        try {
            if (!startNode || !selector) return [];

            if (selector.indexOf(',') !== -1) {
                let groupSelectors = selector.split(',').map(s => s.trim());
                let resMap = new Map();
                for (let gSel of groupSelectors) {
                    let subRes = querySelectorAll(startNode, gSel, nodes);
                    for (let r of subRes) resMap.set(r.id, r);
                }
                return Array.from(resMap.values());
            }

            let spaceParts = selector.trim().split(/\s+/);
            if (spaceParts.length > 1) {
                let currentNodes = [startNode];
                for (let part of spaceParts) {
                    let nextLevelNodes = [];
                    let addedIds = new Set();
                    for (let cNode of currentNodes) {
                        let subResults = querySelectorAllSingleLevel(cNode, part, nodes);
                        for (let r of subResults) {
                            if (!addedIds.has(r.id)) {
                                addedIds.add(r.id);
                                nextLevelNodes.push(r);
                            }
                        }
                    }
                    currentNodes = nextLevelNodes;
                    if (currentNodes.length === 0) break;
                }
                return currentNodes;
            }

            return querySelectorAllSingleLevel(startNode, selector, nodes);
        } catch (err) {
            return [];
        }
    }

    // -------------------------------------------------------------
    // 3. MINIJQ CLASS CONSTRUCTOR & PROTOTYPE
    // -------------------------------------------------------------
    function MiniJQ(elements, nodesStore) {
        this.elements = Array.isArray(elements) ? elements : (elements ? [elements] : []);
        this.nodes = nodesStore || [];
        this.length = this.elements.length;
    }

    MiniJQ.prototype = {
        find: function(selector) {
            if (this.elements.length === 0) return new MiniJQ([], this.nodes);
            let matched = [];
            let addedIds = new Set();
            for (let el of this.elements) {
                let res = querySelectorAll(el, selector, this.nodes);
                for (let r of res) {
                    if (!addedIds.has(r.id)) {
                        addedIds.add(r.id);
                        matched.push(r);
                    }
                }
            }
            return new MiniJQ(matched, this.nodes);
        },

        text: function() {
            if (this.elements.length === 0) return "";
            return getNodeText(this.elements[0], this.nodes, 0);
        },

        html: function() {
            if (this.elements.length === 0) return "";
            let self = this;
            let serialize = function(nodeId, depth) {
                if (depth > 20) return "";
                let node = self.nodes[nodeId];
                if (!node) return "";
                if (node.tag === "#text") return node.text || "";
                let attrs = Object.entries(node.attrs || {}).map(([k, v]) => ` ${k}="${v}"`).join("");
                let childrenHTML = (node.childrenIds || []).map(cid => serialize(cid, depth + 1)).join("");
                return `<${node.tag}${attrs}>${childrenHTML}</${node.tag}>`;
            };
            return (this.elements[0].childrenIds || []).map(cid => serialize(cid, 0)).join("");
        },

        attr: function(name, value) {
            if (value !== undefined) {
                for (let el of this.elements) {
                    if (el && el.tag !== "#text") {
                        if (!el.attrs) el.attrs = {};
                        el.attrs[name] = value;
                    }
                }
                return this;
            }
            if (this.elements.length === 0 || !this.elements[0].attrs) return "";
            return this.elements[0].attrs[name] || "";
        },

        each: function(callback) {
            if (typeof callback !== 'function') return this;
            this.elements.forEach((el, index) => {
                let jqEl = new MiniJQ([el], this.nodes);
                callback.call(jqEl, index, jqEl);
            });
            return this;
        },

        textAll: function(delimiter) {
            if (delimiter === undefined) delimiter = " ";
            let texts = [];
            for (let el of this.elements) {
                texts.push(getNodeText(el, this.nodes, 0));
            }
            return texts.join(delimiter);
        },

        first: function() {
            return new MiniJQ(this.elements.length > 0 ? [this.elements[0]] : [], this.nodes);
        },

        last: function() {
            return new MiniJQ(this.elements.length > 0 ? [this.elements[this.elements.length - 1]] : [], this.nodes);
        },

        eq: function(index) {
            return new MiniJQ(this.elements[index] ? [this.elements[index]] : [], this.nodes);
        },

        parent: function() {
            let parents = [];
            let addedIds = new Set();
            for (let el of this.elements) {
                if (el && el.parentId !== null && el.parentId !== 0) {
                    let pNode = this.nodes[el.parentId];
                    if (pNode && !addedIds.has(pNode.id)) {
                        addedIds.add(pNode.id);
                        parents.push(pNode);
                    }
                }
            }
            return new MiniJQ(parents, this.nodes);
        },

        next: function() {
            let nexts = [];
            for (let el of this.elements) {
                if (!el || el.parentId === null) continue;
                let pNode = this.nodes[el.parentId];
                if (!pNode) continue;

                let siblings = pNode.childrenIds.map(cid => this.nodes[cid]).filter(c => c && c.tag !== "#text");
                let idx = siblings.findIndex(s => s.id === el.id);
                if (idx !== -1 && idx + 1 < siblings.length) {
                    nexts.push(siblings[idx + 1]);
                }
            }
            return new MiniJQ(nexts, this.nodes);
        },

        before: function() {
            let befores = [];
            for (let el of this.elements) {
                if (!el || el.parentId === null) continue;
                let pNode = this.nodes[el.parentId];
                if (!pNode) continue;

                let siblings = pNode.childrenIds.map(cid => this.nodes[cid]).filter(c => c && c.tag !== "#text");
                let idx = siblings.findIndex(s => s.id === el.id);
                if (idx > 0) {
                    befores.push(siblings[idx - 1]);
                }
            }
            return new MiniJQ(befores, this.nodes);
        },

        after: function() {
            return this.next();
        },

        closest: function(selector) {
            let matched = [];
            let addedIds = new Set();
            for (let el of this.elements) {
                let currParentId = el.parentId;
                let depth = 0;
                while (currParentId !== null && currParentId !== 0 && depth++ < 30) {
                    let curr = this.nodes[currParentId];
                    if (!curr) break;
                    if (matchSingleSelector(curr, selector, this.nodes)) {
                        if (!addedIds.has(curr.id)) {
                            addedIds.add(curr.id);
                            matched.push(curr);
                        }
                        break;
                    }
                    currParentId = curr.parentId;
                }
            }
            return new MiniJQ(matched, this.nodes);
        }
    };

    // -------------------------------------------------------------
    // 4. MAIN ENTRY POINT LOGIC FOR _$
    // -------------------------------------------------------------
    try {
        if (!param) return new MiniJQ([], []);
        if (param instanceof MiniJQ) return param;
        if (typeof param === "string") {
            let parsed = parseHTML(param);
            return new MiniJQ(parsed.root, parsed.nodes);
        }
        return new MiniJQ(param, []);
    } catch (err) {
        return new MiniJQ([], []);
    }
}
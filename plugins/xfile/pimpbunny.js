// https://bilutv.asia
BASEURL = "https://pimpbunny.com";
var popup_html = "";
function getManifest() {
    return JSON.stringify({
        "id": "pimpbunny",
        "name": "Pimpbunny [XXX]",
        "description": "XXX hay",
        "version": "2.9",
        "baseUrl": "https://pimpbunny.com",
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/pimpbunny.png",
        "isEnabled": true,
      "info":"",
    "layoutType": "HORIZONTAL",
        "isAdult": true,
        "type": "VIDEO",
      "author": "Alokillgtv",
popup_html: popup_html,
        "playerType": "exoplayer"
    });
}



DEV = "false"
function log(msg) {
    try {
        if(DEV){
            if (typeof console !== 'undefined' && console.log) {
                console.log("[" + BASEURL.replace(/^(https?:\/\/)?(www\.)?/, "") + "]: " + msg);
            }
        }
    } catch (e) {
        // Dự phòng khi log bị lỗi
    }
}

// https://yanhh3d.ac/moi-cap-nhat?page=2
function getHomeSections() {
    try {
        var listurl = `
        /videos/?videos_per_page=32&sort_by=rating@@Đánh Giá Cao@@false
        /videos/?videos_per_page=32&sort_by=video_viewed@@Xem Nhiều@@false
        /categories/4k/@@Video Mới@@true
        `;
        var menulist = buildMenu(listurl);
        log(menulist);
        return JSON.stringify(menulist);
    } catch (e) {
        log("getHomeSections[err]:\n " + e);
    }
}

function getPrimaryCategories() {
    try {
        var listurl = getLISTmenu();
        var menulist = buildMenu(listurl);
        return JSON.stringify(menulist);
    } catch (e) {
        log("getPrimaryCategories[err]:\n " + e);
    }
}

// ĐÃ SỬA: Lỗi cú pháp khai báo biến trong JSON.stringify
function getFilterConfig() {
    try {
        var listurl = getLISTmenu();
        var menulist = buildMenu(listurl);
        return JSON.stringify({
            category: menulist
        });
    } catch (e) {
        log("getFilterConfig[err]:\n " + e);
    }
}

// =============================================================================
// URL GENERATION
// =============================================================================

function getUrlList(slug, filtersJson) {
    try {
        // 1. Kiểm tra nếu slug là link tuyệt đối (chứa http)
        if (slug && slug.indexOf("http") > -1) {
            return slug;
        }
        
        var page = 1;
        var path = slug || "";
        
        // 2. Xử lý an toàn filtersJson cho các trường hợp link tương đối (không chứa http)
        if (filtersJson) {
            let fixedJson = filtersJson.replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":').replace(/:,/g, ':');
            
            try {
                let filters = JSON.parse(fixedJson);
                page = parseInt(filters.page) || 1;
                
                if (filters.category) {
                    if (Array.isArray(filters.category) && filters.category.length > 0) {
                        path = filters.category[0].slug;
                    } else if (typeof filters.category === 'string') {
                        path = filters.category;
                    }
                }
            } catch (jsonErr) {
                // Coi như bỏ qua nếu lỗi JSON
            }
        }
        
        // 3. Nối chuỗi URL kết quả cho link tương đối
        let resultUrl = BASEURL;
        if (path) {
            resultUrl += path;
        }
        if (page > 1) {
            resultUrl += page + "/";
        }
        
        return resultUrl.replace(/([^:]\/)\/+/g, "$1");
        
    } catch (e) {
        log("getUrlList[err]:\n " + e);
        if (slug && slug.indexOf("http") > -1) {
            return slug;
        }
        let fallback = BASEURL + (slug ? "/" + slug : "");
        return fallback.replace(/([^:]\/)\/+/g, "$1");
    }
}

function getUrlSearch(keyword, filtersJson) {
    try {
        return BASEURL + "/search/" + encodeURIComponent(keyword) + "/?videos_per_page=200";
    } catch (e) {
        log("getUrlSearch[err]:\n " + e);
    }
}

function getUrlDetail(slug) {
    try {
        if (!slug) return "";
        if (slug.indexOf('http') === 0) return slug;
        return BASEURL + "/" + slug;
    } catch (e) {
        log("getUrlDetail[err]:\n " + e);
    }
}

function getUrlCategories() {
    try {
        return BASEURL;
    } catch (e) {
        log("getUrlCategories[err]:\n " + e);
    }
}

function getUrlCountries() {
    try {
        return "";
    } catch (e) {
        log("getUrlCountries[err]:\n " + e);
    }
}

function getUrlYears() {
    try {
        return "";
    } catch (e) {
        log("getUrlYears[err]:\n " + e);
    }
}

// =============================================================================
// PARSERS
// =============================================================================
function parseListResponse(html, $url) {
    try {
        var _src = String(html || "");
        // Site mới (Astro): card <a class="... b6m-video" href="/videos/<slug>/"> + img src + div title + duration.
        if (_src.indexOf("b6m-video") !== -1) {
            var dec = function (s) { return String(s || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">"); };
            var out = [], seen = {}, parts = _src.split("b6m-video");
            for (var bi = 1; bi < parts.length; bi++) {
                var blk = parts[bi];
                var hm = blk.match(/href="([^"]+)"/);
                if (!hm) continue;
                var href = hm[1].replace(/&amp;/g, "&");
                if (href.indexOf("/videos/") === -1) continue;
                if (!/^https?:\/\//i.test(href)) href = BASEURL + (href.charAt(0) === "/" ? "" : "/") + href;
                var tm = blk.match(/title="([^"]*)"/);
                var am = blk.match(/alt="([^"]*)"/);
                var title = dec(tm ? tm[1] : "");
                if (!title && am) title = dec(am[1]);
                // Ảnh có thể lazy-load: ưu tiên data-src/srcset/poster, bỏ placeholder data:.
                var imgTag = (blk.match(/<img[^>]*>/i) || [""])[0];
                var thumb = "";
                var attrList = ["data-src", "data-original", "data-lazy-src", "data-srcset", "srcset", "src", "poster"];
                for (var ai = 0; ai < attrList.length && !thumb; ai++) {
                    var arm = imgTag.match(new RegExp(attrList[ai] + "\\s*=\\s*\"([^\"]+)\"", "i"));
                    if (arm && arm[1]) thumb = arm[1];
                }
                if (/,/.test(thumb)) thumb = thumb.split(",")[0].trim().split(/\s+/)[0];
                if (!thumb) {
                    var bgm = blk.match(/background-image\s*:\s*url\((['"]?)([^)'"]+)\1\)/i);
                    if (bgm) thumb = bgm[2];
                }
                thumb = String(thumb || "").replace(/&amp;/g, "&").trim();
                if (/^data:/i.test(thumb)) thumb = "";
                if (thumb && thumb.indexOf("//") === 0) thumb = "https:" + thumb;
                if (thumb && !/^https?:\/\//i.test(thumb)) thumb = BASEURL + (thumb.charAt(0) === "/" ? "" : "/") + thumb;
                var dm = blk.match(/_duration[^>]*>([^<]+)</);
                var dur = dm ? dm[1].replace(/<[^>]+>/g, "").trim() : "";
                if (seen[href]) continue;
                seen[href] = 1;
                out.push({ id: href, title: title || "Video", posterUrl: thumb, backdropUrl: thumb, quality: "HD", lang: "", episode_current: dur || "Full" });
            }
            if (out.length) {
                return JSON.stringify({ "items": out, "pagination": { "currentPage": 1, "totalPages": 999 } });
            }
        }
        if ($url) {
            log("parseListResponse[url]: \n" + $url);
        }
        var items = [];
        _$(html).find(".col").find("a").each(function() {
            var year = "";
            var lang = "";
            var current = "";
            var href = this.attr("href");
            if (href.indexOf("http") == -1 && href.indexOf("videos") > -1) {
                href = BASEURL + href;
            }
            if (!href.match(/pimpbunny[\s\S]*?\/videos\//g)) {
                href = "";
            }
            var quality = "";
            var title = this.find("img").attr("alt");
            var src = this.find("img").attr("data-original");
            if (src.indexOf("http") == -1) {
                src = BASEURL + src;
            }
            
            if (href && href.indexOf("http") > -1) {
                var cleanThumb = src.replace(/&amp;/g, '&');
                
                items.push({
                    "id": href,
                    "title": title.trim(),
                    "posterUrl": cleanThumb,
                    "backdropUrl": cleanThumb,
                    "quality": quality,
                    "lang": lang,
                    "episode_current": current
                });
            }
        });
        
        return JSON.stringify({
            "items": items,
            "pagination": {
                "currentPage": 1,
                "totalPages": 999
            }
        });
        
    } catch (e) {
        log("parseListResponse[err]:\n " + e);
        return JSON.stringify({
            "items": [{
                "id": $url,
                "title": "Lỗi: " + e,
                "posterUrl": "",
                "backdropUrl": ""
            }],
            "pagination": {
                "currentPage": 1,
                "totalPages": 1
            }
        });
    }
}

function parseSearchResponse(html) {
    try {
        return parseListResponse(html);
    } catch (e) {
        log("parseSearchResponse[err]:\n " + e);
    }
}
// Hàm tạo độ trễ bằng vòng lặp for (Busy-waiting delay)
function sleepSync(ms) {
    const start = Date.now();
    for (let i = 0; i < 1e8; i++) {
        if (Date.now() - start >= ms) {
            break;
        }
    }
}

function decodeKVSUrl(url) {
    try {
        if (!url || typeof url !== 'string') return "";
        log("decodeKVSUrl[url]: \n" + url);

        // Tạo độ trễ 1000ms (1 giây) bằng vòng lặp for
        sleepSync(1000);

        const PERFECT_MAP = [
            29, 3, 1, 16, 22, 6, 23, 8,
            2, 15, 31, 25, 10, 0, 12, 11,
            17, 24, 21, 28, 19, 30, 26, 13,
            5, 14, 18, 20, 27, 9, 7, 4
        ];
        
        // Tách chuỗi hash 42 ký tự từ URL
        const hashRegex = /\/([a-f0-9]{42})\//i;
        const match = url.match(hashRegex);
        
        if (!match) {
            log("decodeKVSUrl: Không tìm thấy chuỗi mã hóa 42 ký tự.");
            return url; // Trả về URL gốc nếu không khớp regex thay vì làm hỏng URL
        }
        
        const fullHash = match[1];
        const encodedPart = fullHash.substring(0, 32);
        const fixedPart = fullHash.substring(32);
        
        // Hoán vị ký tự
        let decodedPart = "";
        for (let i = 0; i < 32; i++) {
            decodedPart += encodedPart[PERFECT_MAP[i]];
        }
        
        const newHash = decodedPart + fixedPart;
        let decodedUrl = url.replace(fullHash, newHash);
        
        // Xử lý chống cache ?rnd
        const rnd = Date.now();
        if (/\?rnd=\d+/.test(decodedUrl)) {
            decodedUrl = decodedUrl.replace(/\?rnd=\d+/, `?rnd=${rnd}`);
        } else if (decodedUrl.includes('?')) {
            decodedUrl += `&rnd=${rnd}`;
        } else {
            decodedUrl += `?rnd=${rnd}`;
        }
        
        return decodedUrl;
    } catch (e) {
        log("decodeKVSUrl[err]:\n " + e);
        return url;
    }
}

function parseScript(rawScript) {
    const result = { success: false, data: {} };
    if (!rawScript || typeof rawScript !== 'string') return result;
    
    try {
        // Regex linh hoạt hơn để quét cặp key: 'value' hoặc key: value
        const pairRegex = /(?:['"]?)(video_[a-zA-Z0-9_]+)(?:['"]?)\s*:\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|([^,\s}]+))/g;
        let match;
        
        while ((match = pairRegex.exec(rawScript)) !== null) {
            const key = match[1];
            let value = match[2] !== undefined ? match[2] : (match[3] !== undefined ? match[3] : match[4]);
            
            if (value === 'true') value = true;
            else if (value === 'false') value = false;
            else if (!isNaN(value) && value !== '') value = Number(value);
            
            result.data[key] = value;
        }
        
        if (Object.keys(result.data).length > 0) {
            result.success = true;
        }
    } catch (error) {
        log("parseScript[err]:\n " + error);
    }
    
    return result;
}

function parseMovieDetail(html, url) {
    try {
        if (url) log("parseMovieDetail[url]: \n" + url);
        
        var id = "";
        var lname = "Đang cập nhật...";
        var limg = "";
        var ldes = "Không có mô tả.";
        var category = "";
        
        // Quét thẻ script chứa dữ liệu KVS
        var scriptTag = _$(html).find("script:contains('video_alt_url')").html() || 
                        _$(html).find("script:contains('video_url')").html();
                        
        if (!scriptTag) {
            // Fallback nếu không dùng DOM parser được
            const scriptMatch = html.match(/<script[\s\S]*?(video_url[\s\S]*?)<\/script>/i);
            scriptTag = scriptMatch ? scriptMatch[1] : html;
        }

        var $dataVD = parseScript(scriptTag);
        
        var idMatch = /<link\s+rel="canonical"\s+href="([^"]+)"/i.exec(html) ||
                      /<meta\s+property="og:url"\s+content="([^"]+)"/i.exec(html);
        id = idMatch ? idMatch[1] : (url || "");
        
        cachedMovieDetailId = id;
        lname = $dataVD.data.video_title || lname;
        limg = $dataVD.data.preview_url || "";
        // Fallback poster cho site mới (Astro/island): og:image, twitter:image, poster/thumbnail trong JSON, <video poster>.
        if (!limg) {
            var og = /<meta[^>]+property=["']og:image["'][^>]*content=["']([^"']+)["']/i.exec(html) ||
                     /<meta[^>]+content=["']([^"']+)["'][^>]*property=["']og:image["']/i.exec(html);
            if (og) limg = og[1];
        }
        if (!limg) {
            var tw = /<meta[^>]+name=["']twitter:image["'][^>]*content=["']([^"']+)["']/i.exec(html);
            if (tw) limg = tw[1];
        }
        if (!limg) {
            var pm = /"(?:poster|thumbnail|preview_url|image)"\s*:\s*"([^"]+)"/i.exec(html);
            if (pm) limg = pm[1];
        }
        if (!limg) {
            var vp = /<video[^>]+poster=["']([^"']+)["']/i.exec(html);
            if (vp) limg = vp[1];
        }
        if (limg) {
            limg = String(limg).replace(/\\\//g, "/").replace(/\\u0026/gi, "&").replace(/&amp;/g, "&").trim();
            if (/^data:/i.test(limg)) limg = "";
            if (limg && limg.indexOf("//") === 0) limg = "https:" + limg;
            if (limg && !/^https?:\/\//i.test(limg)) limg = BASEURL + (limg.charAt(0) === "/" ? "" : "/") + limg;
        }
        ldes = $dataVD.data.video_tags || ldes;
        category = $dataVD.data.video_categories || "";
        var lactor = $dataVD.data.video_models || "";
        
        var episodes = [];
        
        // Hàm phụ hỗ trợ format URL xỉn chuẩn hơn
        function formatStreamUrl(rawUrl) {
            if (!rawUrl) return "";
            var decoded = decodeKVSUrl(rawUrl);
            // Chuẩn hóa protocol HTTP/HTTPS
            var cleanUrl = decoded.replace(/^[\s\S]*?(https?:\/\/)/i, "$1");
            return cleanUrl;
        }

        if ($dataVD.data.video_alt_url3) {
            episodes.push({
                id: formatStreamUrl($dataVD.data.video_alt_url3),
                name: "Độ Phân Giải " + ($dataVD.data.video_alt_url3_text || "HD3"),
                slug: "hd3"
            });
        }
        if ($dataVD.data.video_alt_url2) {
            episodes.push({
                id: formatStreamUrl($dataVD.data.video_alt_url2),
                name: "Độ Phân Giải " + ($dataVD.data.video_alt_url2_text || "HD2"),
                slug: "hd2"
            });
        }
        if ($dataVD.data.video_alt_url) {
            episodes.push({
                id: formatStreamUrl($dataVD.data.video_alt_url),
                name: "Độ Phân Giải " + ($dataVD.data.video_alt_url_text || "HD1"),
                slug: "hd1"
            });
        }
        if ($dataVD.data.video_url) {
            episodes.push({
                id: formatStreamUrl($dataVD.data.video_url),
                name: "Độ Phân Giải " + ($dataVD.data.video_url_text || "Auto"),
                slug: "hd4"
            });
        }
        
        var servers = [{ name: "Server", episodes: (function (arr) {
            var ids = [];
            for (var i = 0; i < arr.length; i++) { ids.push({ name: arr[i].name, url: arr[i].id }); }
            return ids.length ? [{ id: ids[0].url, name: "Xem ngay", slug: "full", ids: ids }] : [];
        })(episodes) }];
        
        return JSON.stringify({
            id: id,
            title: lname,
            posterUrl: limg,
            backdropUrl: limg,
            description: ldes,
            quality: "",
            year: 2026,
            rating: 0,
            status: "",
            category: category,
            episode_current: "",
            servers: servers,
            duration: "",
            casts: lactor,
            director: "",
            extra: ""
        });
        
    } catch (e) {
        log("parseMovieDetail[err]:\n " + e);
        return JSON.stringify({
            id: typeof cachedMovieDetailId !== 'undefined' ? cachedMovieDetailId : (url || "error"),
            title: "error",
            servers: []
        });
    }
}


var PIMP_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

// Bóc link stream thật:
//  - site cũ: flashvars KVS video_url / video_alt_url..3 = /get_file/...mp4/?v-acctoken=
//  - site mới (Astro): island OpenPlayer props initialSource = /get_video/...mp4/?v-acctoken= (HTML-entity &quot;)
function pimpBestMedia(html) {
    var s = String(html || "");
    // Astro props bị escape HTML → giải mã để thấy URL.
    s = s.replace(/&quot;/g, '"').replace(/&#34;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
    var cands = [], seen = {};
    function add(raw) {
        var u = String(raw || "").replace(/\\\//g, "/").replace(/\\u0026/gi, "&").replace(/&amp;/g, "&");
        u = u.replace(/^[\s\S]*?(https?:\/\/)/i, "$1").trim();
        if (!/^https?:\/\//i.test(u)) return;
        if (/\.mp4\.jpg/i.test(u)) return;
        if (/_preview(\.mp4|_)/i.test(u)) return; // preview/ảnh liên quan, không phải phim
        if (seen[u]) return;
        seen[u] = 1;
        cands.push(u);
    }
    var m;
    var re1 = /video_(?:alt_)?url[0-9]?\s*[:=]\s*['"]([^'"]+)['"]/gi;
    while ((m = re1.exec(s)) !== null) add(m[1]);
    // Trang mới: quét mọi URL media (get_video/get_file/.mp4/.m3u8) trong props/JSON.
    var re2 = /https?:\/\/[^"'\s<>\\]+\.(?:mp4|m3u8)(?:\/[^"'\s<>\\]*|\?[^"'\s<>\\]*)?/gi;
    while ((m = re2.exec(s)) !== null) add(m[0]);
    function score(u) { var p = (u.match(/_(\d+)p\.mp4/i) || [])[1]; return p ? parseInt(p, 10) : 9999; }
    cands.sort(function (a, b) { return score(b) - score(a); });
    return cands;
}

function pimpStreamJson(u, referer, cookie) {
    var h = { "Referer": referer || (BASEURL + "/"), "Origin": BASEURL, "User-Agent": PIMP_UA, "Accept": "*/*" };
    if (cookie) h["Cookie"] = cookie;
    return JSON.stringify({
        "url": u,
        "isEmbed": false,
        "mimeType": /\.m3u8/i.test(u) ? "application/x-mpegURL" : "video/mp4",
        "headers": h,
        "subtitles": []
    });
}

function getStreamLink(episodeId, datasend) {
    try {
        var id = String(episodeId || "").trim();
        if (!id) return "";
        var pageUrl = /^https?:\/\//i.test(id) ? id : (BASEURL + "/" + id.replace(/^\/+/, ""));
        var html = "";
        var cookieHeader = "";
        if (typeof httpRequest === "function") {
            try {
                var r = httpRequest(pageUrl, { method: "GET", headers: { "User-Agent": PIMP_UA, "Referer": BASEURL + "/", "Accept": "text/html,application/xhtml+xml,*/*" } });
                if (r) {
                    html = (typeof r.body === "string") ? r.body : (r.data ? String(r.data) : "");
                    // Lấy cookie phiên (kt_acctoken/PHPSESSID) để ExoPlayer gửi kèm — KVS chặn hotlink nếu thiếu.
                    var sc = [];
                    try { sc = (typeof r.setCookies === "string") ? JSON.parse(r.setCookies) : (r.setCookies || []); } catch (e2) { sc = []; }
                    // Bổ sung Set-Cookie từ headers (nếu setCookies rỗng).
                    try {
                        if (r.headers) {
                            for (var hk in r.headers) {
                                if (String(hk).toLowerCase() === "set-cookie") {
                                    var hv = String(r.headers[hk] || "");
                                    var arr = hv.split(/\n|,(?=\s*[A-Za-z0-9_\-]+\s*=)/);
                                    for (var ai = 0; ai < arr.length; ai++) if (arr[ai].trim()) sc.push(arr[ai].trim());
                                }
                            }
                        }
                    } catch (e3) {}
                    var ps = [];
                    for (var ci = 0; ci < sc.length; ci++) {
                        var kv = String(sc[ci]).split(";")[0].trim();
                        if (kv && kv.indexOf("=") > 0) ps.push(kv);
                    }
                    cookieHeader = ps.join("; ");
                }
            } catch (e) {}
        }
        var meds = pimpBestMedia(html);
        log("getStreamLink[page] len=" + (html ? html.length : 0) + " medias=" + meds.length);
        if (meds.length) { log("getStreamLink[stream]: " + meds[0] + " cookie=" + (cookieHeader ? "yes" : "no")); return pimpStreamJson(meds[0], pageUrl, cookieHeader); }
        return "";
    } catch (e) { return ""; }
}

function parseDetailResponse(html, url) {
    try {
        if (url) log("parseDetailResponse[url]: \n" + url);
        var meds = pimpBestMedia(html);
        log("parseDetailResponse[len]: " + (html ? html.length : 0) + " medias=" + meds.length);
        if (meds.length) {
            log("parseDetailResponse[stream]: " + meds[0]);
            return pimpStreamJson(meds[0], url, "");
        }
        // KHÔNG trả URL trang làm stream (gây 403 HTML). Trả rỗng để gomhet thử nhánh khác.
        return JSON.stringify({ "url": "", "headers": {} });
    } catch (e) {
        log("parseDetailResponse[err]:\n " + e);
        return JSON.stringify({ "url": "", "headers": {} });
    }
}

/*
var html = outerHTML;
var url = "https://bilutv.asia/phim/kinh-thanh-ky-tham/tap-tap-01-398150?tapplay=12&type=m3u8";
JSON.parse(parseEmbedResponse(html, url))
function textJS(typevideo, checkepi){
    return `
    typevideo = '${typevideo}';
    checkepi = '${checkepi}';
    `
}
*/

function sortEpisodesByName(data) {
    data.forEach(server => {
        if (server.episodes && Array.isArray(server.episodes)) {
            server.episodes.sort((a, b) => {
                // Sử dụng Regex để tìm số đứng ngay sau chữ "Tập" (Không phân biệt hoa thường)
                const matchA = a.name.match(/Tập\s*(\d+)/i);
                const matchB = b.name.match(/Tập\s*(\d+)/i);

                // Nếu tìm thấy số thì chuyển thành kiểu Int, nếu không thấy thì mặc định là 0
                const numA = matchA ? parseInt(matchA[1], 10) : 0;
                const numB = matchB ? parseInt(matchB[1], 10) : 0;

                // Sắp xếp tăng dần: Số nhỏ xếp trước (lên trên), số lớn xếp sau (xuống dưới)
                return numA - numB;
            });
        }
    });
    return data;
}

function parseCategoriesResponse(apiResponseJson) {
    var listurl = getLISTmenu();
    var menulist = buildMenu(listurl);
    return JSON.stringify(menulist);
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
// https://k8s.onflixcdn.com/api/movies?sort=year_desc&limit=24&category=chien-tranh
function getLISTmenu() {
    return `
/categories/anal/@@Anal
/categories/deep-throat/@@Deep Throat
/categories/bdsm/@@BDSM
/categories/bizarre-porn/@@Bizarre
/categories/double-penetration/@@Double Penetration
/categories/feet/@@Feet
/categories/fetish/@@Fetish
/categories/gang-bang/@@Gang Bang
/categories/lesbian/@@Lesbian
/categories/outdoor/@@Outdoor
/categories/masturbation/@@Masturbation
/categories/threesome/@@Threesome
/categories/blowjob/@@Blowjob
/categories/striptease/@@Striptease
/categories/seduction/@@Seduction
/categories/pawg/@@PAWG
/categories/bunnies/@@Bunnies
/categories/big-boobs/@@Big Boobs
/categories/exclusive/@@Exclusive
/categories/cosplay/@@Cosplay
/categories/asian/@@Asian
/categories/big-beautiful-women/@@Big Beautiful Women
/categories/milf/@@MILF
/categories/latina/@@Latina
/categories/teen/@@Teen
/categories/petite/@@Petite
`
}

function buildMenu(listurl){let menulist=[];if (!listurl)return menulist;let lines=listurl.split('\n');for (let i=0;i < lines.length;i++){let line=lines[i].trim();if (!line||line.indexOf('@@')===-1)continue;let parts=line.split('@@');let link=parts[0]?parts[0].trim():"";let name=parts[1]?parts[1].trim():"";let check=parts[2]?parts[2].trim():undefined;if (!link||!name)continue;let item={};if (check==="false"){item={"slug":link,"title":name,"type":"Horizontal"};}else if (check==="true"){item={"slug":link,"title":name,"type":"Grid"};}else{item={"slug":link,"name":name};}menulist.push(item);}return menulist;}
function _$(htmlOrBlock){if (htmlOrBlock && typeof htmlOrBlock === 'object' && htmlOrBlock.elements) {return htmlOrBlock;} var instance = {sourceHtml: typeof htmlOrBlock === 'string' ? htmlOrBlock : '',elements: Array.isArray(htmlOrBlock) ? htmlOrBlock : (htmlOrBlock ? [htmlOrBlock] : []),find: function (selector) {if (selector.indexOf(',') !== -1) {var results = [];var selectors = selector.split(',').map(function (s) {return s.trim();});for (var s = 0;s < selectors.length;s++) {if (selectors[s] === "") continue;var subInstance = this.find(selectors[s]);for (var r = 0;r < subInstance.elements.length;r++) {var element = subInstance.elements[r];if (results.indexOf(element) === -1) {results.push(element);}}} var multiInstance = _$(results);multiInstance.sourceHtml = this.sourceHtml;return multiInstance;} var results = [];var contentFilter = "";if (selector.indexOf(":content(") !== -1) {var contentMatch = selector.match(/:content\((?:"([^"]*)"|'([^']*)'|([^)]*))\)/);if (contentMatch) {contentFilter = contentMatch[1] || contentMatch[2] || contentMatch[3] || "";selector = selector.replace(/:content\((?:"[^"]*"|'[^']*'|[^)]*)\)/,"");}} var attrNameFilter = "";var attrValueFilter = "";var attrOperator = "=";var hasAttrFilter = false;var attrMatch = selector.match(/\[([a-zA-Z0-9_-]+)\s*([*^$]?=)\s*(?:"([^"]*)"|'([^']*)'|([^\]"']*))\]/);if (attrMatch) {hasAttrFilter = true;attrNameFilter = attrMatch[1];attrOperator = attrMatch[2];attrValueFilter = attrMatch[3] || attrMatch[4] || attrMatch[5] || "";selector = selector.replace(/\[.*?\]/,"");} var notSelector = "";if (selector.indexOf(":not(") !== -1) {var notMatch = selector.match(/:not\(([^)]+)\)/);if (notMatch) {notSelector = notMatch[1];selector = selector.replace(/:not\([^)]+\)/,"");}} var isFirstFilter = selector.indexOf(":first") !== -1;var isLastFilter = selector.indexOf(":last") !== -1;selector = selector.replace(/:first|:last/g,"");var targetTagName = "";var targetId = "";var targetClasses = [];var selectorToParse = selector.trim();if (selectorToParse !== "") {var idIndex = selectorToParse.indexOf('#');if (idIndex !== -1) {var afterId = selectorToParse.substring(idIndex + 1);var nextDot = afterId.indexOf('.');targetId = nextDot === -1 ? afterId : afterId.substring(0,nextDot);selectorToParse = selectorToParse.substring(0,idIndex) + (nextDot === -1 ? "" : "." + afterId.substring(nextDot + 1));} var classParts = selectorToParse.split('.');var possibleTag = classParts.shift();if (possibleTag) {targetTagName = possibleTag.toLowerCase();} targetClasses = classParts.filter(function (c) {return c.length > 0;});} for (var i = 0;i < this.elements.length;i++) {var currentHtml = this.elements[i];var pos = 0;var subResults = [];while ((pos = currentHtml.indexOf('<',pos)) !== -1) {if (currentHtml.charAt(pos + 1) === '/' || currentHtml.charAt(pos + 1) === '!') {pos++;continue;} var endOpenTag = -1;var insideQuote = false;var quoteChar = '';for (var j = pos + 1;j < currentHtml.length;j++) {var char = currentHtml.charAt(j);if ((char === '"' || char === "'") && currentHtml.charAt(j - 1) !== '\\') {if (!insideQuote) {insideQuote = true;quoteChar = char;} else if (char === quoteChar) {insideQuote = false;}} if (char === '>' && !insideQuote) {endOpenTag = j;break;}} if (endOpenTag === -1) break;var fullOpenTag = currentHtml.substring(pos,endOpenTag + 1);var tagMatch = fullOpenTag.match(/^<([a-zA-Z0-9_-]+)/);var currentTagName = tagMatch ? tagMatch[1].toLowerCase() : "";var isMatched = true;if (targetTagName && targetTagName !== currentTagName) {isMatched = false;} var getClassAttr = fullOpenTag.match(/class\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);var classMatchStr = getClassAttr ? (getClassAttr[1] || getClassAttr[2] || getClassAttr[3] || "") : "";var getIdAttr = fullOpenTag.match(/id\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);var idMatchStr = getIdAttr ? (getIdAttr[1] || getIdAttr[2] || getIdAttr[3] || "") : "";if (isMatched && targetId && idMatchStr !== targetId) {isMatched = false;} if (isMatched && targetClasses.length > 0) {if (classMatchStr) {var currentClasses = classMatchStr.trim().split(/\s+/);for (var c = 0;c < targetClasses.length;c++) {if (currentClasses.indexOf(targetClasses[c]) === -1) {isMatched = false;break;}}} else {isMatched = false;}} if (isMatched && hasAttrFilter) {var actualValue = "";if (attrNameFilter === "class") {actualValue = classMatchStr;} else if (attrNameFilter === "id") {actualValue = idMatchStr;} else {var getAnyAttr = fullOpenTag.match(new RegExp(attrNameFilter + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))','i'));actualValue = getAnyAttr ? (getAnyAttr[1] || getAnyAttr[2] || getAnyAttr[3] || "") : "";} var attrExists = fullOpenTag.search(new RegExp(attrNameFilter + '\\s*=','i')) !== -1;if (!attrExists) {isMatched = false;} else {if (attrOperator === "=") {if (attrNameFilter === "class") {var classes = actualValue.trim().split(/\s+/);if (classes.indexOf(attrValueFilter) === -1) isMatched = false;} else if (actualValue !== attrValueFilter) {isMatched = false;}} else if (attrOperator === "*=") {if (actualValue.indexOf(attrValueFilter) === -1) isMatched = false;} else if (attrOperator === "^=") {if (actualValue.indexOf(attrValueFilter) !== 0) isMatched = false;} else if (attrOperator === "$=") {if (actualValue.slice(-attrValueFilter.length) !== attrValueFilter) isMatched = false;}}} if (isMatched) {var startTagPos = pos;var endTagPos = endOpenTag + 1;var selfClosingTags = ['img','source','input','br','hr','link','meta'];if (selfClosingTags.indexOf(currentTagName) === -1 && fullOpenTag.indexOf('/>') === -1) {var depth = 1;var scanPos = endOpenTag + 1;var openStr = '<' + currentTagName;var closeStr = '</' + currentTagName + '>';while (depth > 0 && scanPos < currentHtml.length) {var nextOpen = currentHtml.indexOf(openStr,scanPos);var nextClose = currentHtml.indexOf(closeStr,scanPos);if (nextClose === -1) {scanPos = currentHtml.length;break;} if (nextOpen !== -1 && nextOpen < nextClose) {depth++;scanPos = nextOpen + openStr.length;} else {depth--;scanPos = nextClose + closeStr.length;if (depth === 0) endTagPos = nextClose + closeStr.length;}}} var foundBlock = currentHtml.substring(startTagPos,endTagPos);if (contentFilter) {var pureText = foundBlock.replace(/<[^>]+>/g,"").trim();if (pureText.indexOf(contentFilter) === -1) {pos = endTagPos;continue;}} if (notSelector) {var isNotClass = notSelector.indexOf('.') === 0;var isNotId = notSelector.indexOf('#') === 0;var notValue = notSelector.substring(1);var hasNot = false;if (isNotClass && classMatchStr.indexOf(notValue) !== -1) hasNot = true;if (isNotId && idMatchStr.indexOf(notValue) !== -1) hasNot = true;if (!hasNot) subResults.push(foundBlock);} else {subResults.push(foundBlock);} pos = endTagPos;} else {pos++;}} if (isFirstFilter && subResults.length > 0) subResults = [subResults[0]];if (isLastFilter && subResults.length > 0) subResults = [subResults[subResults.length - 1]];results = results.concat(subResults);} var newInstance = _$(results);newInstance.sourceHtml = this.sourceHtml || currentHtml;return newInstance;},each: function (callback) {for (var i = 0;i < this.elements.length;i++) {var childInstance = _$(this.elements[i]);childInstance.sourceHtml = this.sourceHtml;callback.call(childInstance,i,this.elements[i]);} return this;},eq: function (index) {if (index < 0) index = this.elements.length + index;var matchedElement = this.elements[index];this.elements = matchedElement ? [matchedElement] : [];return this;},attr: function (attrName) {if (this.elements.length === 0) return "";var elem = this.elements[0];var getAttr = elem.match(new RegExp(attrName + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))','i'));return getAttr ? (getAttr[1] || getAttr[2] || getAttr[3] || "") : "";},html: function () {if (this.elements.length === 0) return "";var elem = this.elements[0];var start = elem.indexOf('>') + 1;var end = elem.lastIndexOf('</');if (start > 0 && end > start) return elem.substring(start,end);return "";},text: function (separator) {if (this.elements.length === 0) return "";var elem = this.elements[0];var start = elem.indexOf('>') + 1;var end = elem.lastIndexOf('</');if (start > 0 && end > start) {var content = elem.substring(start,end);var pureText = content.replace(/<\/?[^>]+(>|$)/g,"\n");if (typeof separator === 'string') {return pureText .split('\n') .map(function (item) {return item.trim();}) .filter(function (item) {return item !== '';}) .join(separator);} return pureText .split('\n') .map(function (item) {return item.trim();}) .filter(function (item) {return item !== '';}) .join(' ');} return "";},next: function () {var results = [];if (!this.sourceHtml) return this;for (var i = 0;i < this.elements.length;i++) {var elem = this.elements[i];var idx = this.sourceHtml.indexOf(elem);if (idx === -1) continue;var scanPos = idx + elem.length;var nextOpen = this.sourceHtml.indexOf('<',scanPos);if (nextOpen !== -1) {if (this.sourceHtml.charAt(nextOpen + 1) === '/') continue;var endOpenTag = this.sourceHtml.indexOf('>',nextOpen);if (endOpenTag === -1) continue;var fullOpenTag = this.sourceHtml.substring(nextOpen,endOpenTag + 1);var spacePos = fullOpenTag.indexOf(' ');var currentTagName = (spacePos === -1) ? fullOpenTag.substring(1,fullOpenTag.length - 1).toLowerCase() : fullOpenTag.substring(1,spacePos).toLowerCase();var startTagPos = nextOpen;var endTagPos = endOpenTag + 1;var selfClosingTags = ['img','source','input','br','hr','link','meta'];if (selfClosingTags.indexOf(currentTagName) === -1 && fullOpenTag.indexOf('/>') === -1) {var depth = 1;var sPos = endOpenTag + 1;var openStr = '<' + currentTagName;var closeStr = '</' + currentTagName + '>';while (depth > 0 && sPos < this.sourceHtml.length) {var nOpen = this.sourceHtml.indexOf(openStr,sPos);var nClose = this.sourceHtml.indexOf(closeStr,sPos);if (nClose === -1) break;if (nOpen !== -1 && nOpen < nClose) {depth++;sPos = nOpen + openStr.length;} else {depth--;sPos = nClose + closeStr.length;if (depth === 0) endTagPos = nClose + closeStr.length;}}} results.push(this.sourceHtml.substring(startTagPos,endTagPos));}} var nextInstance = _$(results);nextInstance.sourceHtml = this.sourceHtml;this.elements = results;return this;},parent: function () {var results = [];if (!this.sourceHtml) return this;for (var i = 0;i < this.elements.length;i++) {var elem = this.elements[i];var idx = this.sourceHtml.indexOf(elem);if (idx <= 0) continue;var scanPos = idx - 1;while (scanPos >= 0) {var openTagPos = this.sourceHtml.lastIndexOf('<',scanPos);if (openTagPos === -1) break;if (this.sourceHtml.charAt(openTagPos + 1) !== '/' && this.sourceHtml.charAt(openTagPos + 1) !== '!') {var endOpenTag = this.sourceHtml.indexOf('>',openTagPos);if (endOpenTag !== -1 && endOpenTag > openTagPos) {var fullOpenTag = this.sourceHtml.substring(openTagPos,endOpenTag + 1);var spacePos = fullOpenTag.indexOf(' ');var currentTagName = (spacePos === -1) ? fullOpenTag.substring(1,fullOpenTag.length - 1).toLowerCase() : fullOpenTag.substring(1,spacePos).toLowerCase();var endTagPos = endOpenTag + 1;var selfClosingTags = ['img','source','input','br','hr','link','meta'];if (selfClosingTags.indexOf(currentTagName) === -1 && fullOpenTag.indexOf('/>') === -1) {var depth = 1;var sPos = endOpenTag + 1;var openStr = '<' + currentTagName;var closeStr = '</' + currentTagName + '>';while (depth > 0 && sPos < this.sourceHtml.length) {var nOpen = this.sourceHtml.indexOf(openStr,sPos);var nClose = this.sourceHtml.indexOf(closeStr,sPos);if (nClose === -1) break;if (nOpen !== -1 && nOpen < nClose) {depth++;sPos = nOpen + openStr.length;} else {depth--;sPos = nClose + closeStr.length;if (depth === 0) endTagPos = nClose + closeStr.length;}}} if (endTagPos >= idx + elem.length) {var parentBlock = this.sourceHtml.substring(openTagPos,endTagPos);if (results.indexOf(parentBlock) === -1) results.push(parentBlock);break;}}} scanPos = openTagPos - 1;}} var parentInstance = _$(results);parentInstance.sourceHtml = this.sourceHtml;this.elements = results;return this;},closest: function (selector) {var results = [];if (!this.sourceHtml || this.elements.length === 0) return _$([]);for (var i = 0;i < this.elements.length;i++) {var currentElem = this.elements[i];var currentObj = _$(currentElem);currentObj.sourceHtml = this.sourceHtml;var selfCheck = _$(this.sourceHtml).find(selector);var isSelfMatched = false;for (var s = 0;s < selfCheck.elements.length;s++) {if (selfCheck.elements[s] === currentElem) {isSelfMatched = true;break;}} if (isSelfMatched) {if (results.indexOf(currentElem) === -1) results.push(currentElem);continue;} var parentObj = currentObj.parent();while (parentObj.elements.length > 0) {var parentElem = parentObj.elements[0];var checkMatch = _$(this.sourceHtml).find(selector);var isMatched = false;for (var j = 0;j < checkMatch.elements.length;j++) {if (checkMatch.elements[j] === parentElem) {isMatched = true;break;}} if (isMatched) {if (results.indexOf(parentElem) === -1) results.push(parentElem);break;} parentObj = parentObj.parent();}} var closestInstance = _$(results);closestInstance.sourceHtml = this.sourceHtml;return closestInstance;}};return instance;};
BASEURL = "https://viet69.be";
var iddomain = "viet69";
var NEWDOMAIN = true;
if (NEWDOMAIN) {
    if (typeof httpRequest === "function") {
        var res = httpRequest("https://vaxplugin.alokillgtv.workers.dev/jsonStore/domain.json?debug=9780752&time=2323", {
            method: "POST"
        });
        if (res && res.isSuccessful) {
            var resobj = JSON.parse(res.body);
            if (resobj[iddomain]) {
                BASEURL = resobj[iddomain].new;
            }
        } 
    } 
} 
BASELINK = BASEURL;
console.log("BASEURL " + BASEURL);
var popup_html = "";

function getManifest() {
    return JSON.stringify({
        "id": "viet69",          
        "name": "Viet69 [XXX]",
        "description": "XXX Hay",
        "version": "2.4.3",
        "baseUrl": BASEURL,
        "info": "",
        "author": "Alokillgtv",
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/viet69.png", 
        "isEnabled": true,
        "isAdult": true,
        "adblock": true,
        "author": "Alokillgtv",
        popup_html: popup_html,
        "layoutType": "HORIZONTAL",
        "type": "VIDEO",
        "playerType": "auto"
    });
}

function getHomeSections() {
    return JSON.stringify([
        { "slug": "?s=Vi%E1%BB%87t+nam", "title": "Việt Nam", "type": "HORIZONTA" },
        { "slug": "?s=Hi%E1%BA%BFp+d%C3%A2m", "title": "Hiếp Dâm", "type": "HORIZONTAL" },
        { "slug": "", "title": "Sex Mới", "type": "Grid" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { "slug": "sinh-vien", "name": "Sinh Viên" },
        { "slug": "may-bay-ba-gia", "name": "Máy Bay" },
        { "slug": "?s=Vi%E1%BB%87t+nam", "name": "Việt Nam" },
        { "slug": "?s=T%E1%BA%ADp+th%E1%BB%83", "name": "Tập Thể" }, // ĐÃ SỬA: Thêm dấu phẩy ở đây
        { "slug": "?s=Hi%E1%BA%BFp+d%C3%A2m", "name": "Hiếp Dâm" }
    ]);
}

function getFilters() {
    return JSON.stringify({
        "sort": [
            { "name": "Mới nhất", "value": "newest" }
        ]
    });
}

// =============================================================================
// URL GENERATION
// =============================================================================

function getUrlList(slug, filtersJson) {
    try {
        var filters = JSON.parse(filtersJson || "{}");
        var page = filters.page || 1;
        if (filtersJson.category) {
            return BASEURL + "/" + filters.category + "/page/" + page;
        }
        if (page > 1) {
            if (slug.indexOf("s=") > -1) {
                 return BASEURL + "/page/" + page + "/" + slug;
            } else {
                 return BASEURL + "/" + slug + "/page/" + page;
            }
        }
        return BASEURL + "/" + slug;
    } catch (e) {
        return BASEURL + "/" + slug;
    }
}

function getUrlSearch(keyword, filtersJson) {
    return BASEURL + "/?s=" + encodeURIComponent(keyword);
}

function getUrlDetail(slug) {
    if (!slug) return "";
    if (slug.indexOf('http') === 0) return slug;
    return BASEURL + "/" + slug;
}

function getUrlCategories() { return BASEURL; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// PARSERS
// =============================================================================

function parseListResponse(html) {
    try {
        var items = [];
        var pattern = /(?=<div[^>]*class="[^"]*item-video[^"]*")/g;
        var splitItems = html.split(pattern).filter(Boolean);

        for (var j = 1; j < splitItems.length; j++) {
            var block = splitItems[j];
            var hrefMatch = block.match(/href="([^"]+)"/i);
            if (!hrefMatch) continue; 

            var id = hrefMatch[1].trim();
            var title = "";
            
            var altMatch = block.match(/title="([^"]+)"/i);
            if (altMatch) {
                title = altMatch[1].trim();
            } else {
                var labelMatch = block.match(/aria-label="([^"]+)"/i); // ĐÃ SỬA: Fallback sang aria-label thay vì trùng lặp quét title
                title = labelMatch ? labelMatch[1].trim() : "";
            }
            
            if (!title || title === "Video không tiêu đề") {
                continue; 
            }
            
            var srcMatch = block.match(/img[\s\S]*?src="([^"]+)"/i);
            var posterUrl = srcMatch ? srcMatch[1].trim() : "https://ic-vt-nss.cdnsolutions.media/a/YjgwNDg0MGRkZWVjZjQ1ZGVhZjc5MzQ0ZWJkMDlhOTA/s(w:1280,h:720),webp/026/522/500/1280x720.17475568.jpg";
            
            items.push({
                "id": id,          
                "title": title, 
                "posterUrl": posterUrl, 
                "backdropUrl": posterUrl
            });
        }
		
        // ĐÃ SỬA: Loại bỏ khai báo trùng lặp var/const cho biến currentPage
        var currentRegex = /aria-current="page"[^>]*>([\d]+)<\/span>/;
        var currentMatch = html.match(currentRegex);
        var parsedCurrentPage = currentMatch ? parseInt(currentMatch[1], 10) : 1;

        // Tìm trang cuối cùng (Last Page)
        var pageNumRegex = /\/page\/([\d]+)\//g;
        var match;
        var maxPage = 1; 

        while ((match = pageNumRegex.exec(html)) !== null) {
            var pageNum = parseInt(match[1], 10);
            if (pageNum > maxPage) {
                maxPage = pageNum;
            }
        }

        return JSON.stringify({
            "items": items,
            "pagination": { 
                "currentPage": parsedCurrentPage, 
                "totalPages": maxPage, 
                "totalItems": 20 * maxPage,
                "itemsPerPage": 20
            }
        });
    } catch (e) {
        return JSON.stringify({ "items": [], "pagination": { "currentPage": 1, "totalPages": 1 } });
    }
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseMovieDetail(html) {
    var lurl = "";
    var limg = "";
    var lname = "Đang cập nhật...";
    var ldes = "Không có mô tả.";

    var rmatch = html.match(/<meta[^>]*?property="og:url"[^>]*?content="([^"\s]+)"|<meta[^>]*?content="([^"\s]+)"[^>]*?property="og:url"/i);
    if (rmatch) { lurl = rmatch[1] || rmatch[2]; }

    rmatch = html.match(/property="og:image" content="([^"]+)"/i);
if (rmatch && rmatch[1]) { limg = rmatch[1].replace(/\?[\s\S]*?$/i, ""); }

    rmatch = html.match(/meta\s+property="og:title"\s+content="([^"]+)"/i);
    if (rmatch && rmatch[1]) { lname = rmatch[1]; }

    rmatch = html.match(/meta\s+property="og:description"\s+content="([^"]+)"/i);
    if (rmatch && rmatch[1]) { ldes = rmatch[1]; }   
     
    var streamUrl = "";
    var iframeMatch = html.match(/src="(https:\/\/emb\.cd-vs\.com\/embed\/[^"]+)"/i);
   	if (iframeMatch && iframeMatch[1]) { streamUrl = iframeMatch[1]; }
    var $return = {
        id: lurl,
        title: lname,
        posterUrl: limg,
        backdropUrl: limg,
        description: ldes,
        servers: [
            {
                name: "Server",
                episodes: [{
                    id: lurl + "?sv=1",
                    name: "Xem ngay",
                    slug: "full",
                    ids: [
                        { name: "Server 1", url: lurl + "?sv=1" },
                        { name: "Server 2", url: lurl + "?sv=2" }
                    ]
                }]
            }
        ],
        quality: "HD",
        year: 2026,
        rating: 8.5,
        status: "Full",
        duration: "N/A",
        casts: "N/A",
        director: "N/A",
        category: "18+"
    };
    var jsonreturn = JSON.stringify($return);
    $return.description = jsonreturn;
    return JSON.stringify($return);
}

function BASE64DECODE(base64String) {
  try {
    if (!base64String) return "";

    // 1. Dọn dẹp chuỗi & xử lý nếu App tự động mã hóa URL (ví dụ: %2B, %2F)
    var str = decodeURIComponent(base64String.trim());

    // Chuyển URL-safe base64 về base64 chuẩn
    str = str.replace(/-/g, "+").replace(/_/g, "/");

    // Bảng ký tự Base64
    var chars =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
    var output = [];
    var buffer = 0,
      bits = 0;

    // 2. Decode Base64 thành Mảng Byte (Uint8Array)
    for (var i = 0; i < str.length; i++) {
      var char = str.charAt(i);
      if (char === "=") break; // Bỏ qua padding
      var index = chars.indexOf(char);
      if (index === -1) continue; // Bỏ qua ký tự không hợp lệ

      buffer = (buffer << 6) | index;
      bits += 6;

      if (bits >= 8) {
        bits -= 8;
        output.push((buffer >> bits) & 0xff);
      }
    }

    // 3. Decode UTF-8 từ mảng Byte ra String (không dùng TextDecoder)
    var result = "";
    var j = 0;
    while (j < output.length) {
      var c = output[j++];
      if (c < 128) {
        result += String.fromCharCode(c);
      } else if (c > 191 && c < 224) {
        var c2 = output[j++];
        result += String.fromCharCode(((c & 31) << 6) | (c2 & 63));
      } else if (c > 223 && c < 240) {
        var c2 = output[j++];
        var c3 = output[j++];
        result += String.fromCharCode(
          ((c & 15) << 12) | ((c2 & 63) << 6) | (c3 & 63),
        );
      } else if (c >= 240) {
        var c2 = output[j++];
        var c3 = output[j++];
        var c4 = output[j++];
        var u =
          (((c & 7) << 18) | ((c2 & 63) << 12) | ((c3 & 63) << 6) | (c4 & 63)) -
          0x10000;
        result += String.fromCharCode(0xd800 + (u >> 10), 0xdc00 + (u & 0x3ff));
      }
    }

    return result;
  } catch (e) {
    console.log("[BASE64DECODE Error]:", e.message || e);
    return "";
  }
}
function getCleanReferer(url) {
  try {
    var clean = decodeHtmlEntities(url);
    var qIndex = clean.indexOf("?");
    if (qIndex !== -1) {
      return clean.substring(0, qIndex);
    }
    return clean;
  } catch (e) {
    return url;
  }
}

function parseDetailResponse(html, url) {
  console.log("parseDetailResponse [Tầng 1]: " + url); //console.log("parseDetailResponse [Raw]: " + html);
  
  try {    
    var $doc = _$(html)
    var svMatch = String(url || "").match(/[?&]sv=(\d+)/i);
    var sv = svMatch ? svMatch[1] : "1";
    if (sv === "1") {
      var movieid = $doc.find(".video2-btn").attr("data-video");
      if(!movieid){
        movieid = $doc.find("#jsListServers li").attr("data-url");
      }
    }
    else{
          var movieid = $doc.find(".video2-btn:last").attr("data-video");
          if(!movieid){
            movieid = $doc.find("#jsListServers li:last").attr("data-url");
          }
    }


    if (!movieid) {
      console.log("[viet69] Không tìm thấy data-video trong HTML");
      return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    }
    console.log("movieid\n" + movieid)
    var postbody = `movie_id=${encodeURIComponent(movieid)}&type=25&index=1`;
    return JSON.stringify({
        url: BASEURL + "/get.video.php",
        postBody: postbody,
        isEmbed: true,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          "Referer": BASEURL,
          "Origin": BASEURL,
          "X-Requested-With": "XMLHttpRequest"
        },
        datasend: 1
   });
  }
  catch (e) {
    console.log("[Lỗi parseDetailResponse]", e);
    return JSON.stringify({ url: "", isEmbed: false, headers: {} });
  }
}

// =============================================================================
// BLOGGER VIDEO EXTRACTOR — dùng cho tầng 3 (URL blogger.com/video.g?token=...)
// Giải mã URL MP4 thật từ googlevideo.com thông qua batchexecute (rpcids=WcwnYd)
// =============================================================================

// Helper: bóc mảng/object JSON đầu tiên trong chuỗi (balance bracket)
function extractFirstJson(str) {
    try {
        if (!str) return null;
        var start = str.indexOf('[');
        if (start < 0) return null;
        var depth = 0, inStr = false, strCh = '', esc = false;
        for (var i = start; i < str.length; i++) {
            var ch = str.charAt(i);
            if (esc) { esc = false; continue; }
            if (inStr) {
                if (ch === '\\') { esc = true; continue; }
                if (ch === strCh) inStr = false;
                continue;
            }
            if (ch === '"' || ch === "'") { inStr = true; strCh = ch; continue; }
            if (ch === '[' || ch === '{') depth++;
            else if (ch === ']' || ch === '}') {
                depth--;
                if (depth === 0) return str.substring(start, i + 1);
            }
        }
        return null;
    } catch (e) {
        return null;
    }
}

// Hàm chính: nhận URL blogger video.g → trả về {url, mimeType, quality, allFormats}
function extractBloggerMp4(bloggerUrl) {
    try {
        var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

        // === 1. Fetch trang blogger để lấy f.sid + bl ===
        var pageRes = httpRequest(bloggerUrl, {
            method: 'GET',
            headers: {
                'User-Agent': UA,
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8'
            }
        });
        var pageHtml = (pageRes && pageRes.body) ? String(pageRes.body) : String(pageRes);
        console.log('[Blogger] pageHtml len=' + pageHtml.length);

        // f.sid từ WIZ_global_data.FdrFJe
        var fSid = '';
        var sidMatch = pageHtml.match(/"FdrFJe":"(-?\d+)"/);
        if (sidMatch && sidMatch[1]) fSid = sidMatch[1];

        // bl (build label) từ WIZ_global_data.cfb2h
        var bl = 'boq_bloggeruiserver_20261013.00_p0';
        var blMatch = pageHtml.match(/"cfb2h":"([^"]+)"/);
        if (blMatch && blMatch[1]) bl = blMatch[1];

        console.log('[Blogger] f.sid=' + fSid + ' | bl=' + bl);

        // === 2. Bóc token từ URL ===
        var tokenMatch = bloggerUrl.match(/[?&]token=([^&]+)/);
        var token = tokenMatch ? decodeURIComponent(tokenMatch[1]) : '';
        if (!token) throw new Error('Không tìm thấy token trong blogger URL');
        console.log('[Blogger] token=' + token.substring(0, 50) + '...');

        // === 3. Build batchexecute request ===
        var reqId = Math.floor(Math.random() * 90000) + 10000;
        var apiUrl = 'https://www.blogger.com/_/BloggerVideoPlayerUi/data/batchexecute'
            + '?rpcids=WcwnYd'
            + '&source-path=%2Fvideo.g'
            + (fSid ? ('&f.sid=' + fSid) : '')
            + '&bl=' + encodeURIComponent(bl)
            + '&hl=vi'
            + '&_reqid=' + reqId
            + '&rt=c';

        // Inner payload = [token, null, 0] (đã JSON-stringify)
        var innerPayload = '["' + token.replace(/"/g, '\\"') + '",null,0]';
        // f.req outer = [[["WcwnYd","<inner>",null,"generic"]]]
        var fReq = JSON.stringify([[['WcwnYd', innerPayload, null, 'generic']]]);
        var postBody = 'f.req=' + encodeURIComponent(fReq) + '&';

        console.log('[Blogger] POST ' + apiUrl);

        var apiRes = httpRequest(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8',
                'User-Agent': UA,
                'Referer': bloggerUrl,
                'Origin': 'https://www.blogger.com',
                'x-same-domain': '1',
                'Accept': '*/*',
                'Accept-Language': 'vi-VN,vi;q=0.9'
            },
            body: postBody
        });

        var body = (apiRes && apiRes.body) ? String(apiRes.body) : String(apiRes);
        console.log('[Blogger] batchexecute response len=' + body.length);

        // === 4. Strip prefix )]}' ===
        if (body.indexOf(")]}'") === 0) body = body.substring(4);

        // === 5. Bóc mảng JSON đầu tiên ===
        var jsonStr = extractFirstJson(body);
        if (!jsonStr) throw new Error('Không tìm thấy JSON array trong response');
        var outer = JSON.parse(jsonStr);

        // === 6. Tìm row có rpcid = WcwnYd ===
        var innerStr = null;
        for (var i = 0; i < outer.length; i++) {
            var row = outer[i];
            if (Array.isArray(row) && row[0] === 'wrb.fr' && row[1] === 'WcwnYd') {
                innerStr = row[2];
                break;
            }
        }
        if (!innerStr) throw new Error('Không tìm thấy WcwnYd trong response');

        // === 7. Parse inner JSON ===
        // Cấu trúc: [1, null, [[url,[itag]],...], thumb, "BLOGGER-...", id, false, "{\"streamingData\":...}"]
        var inner = JSON.parse(innerStr);
        var streamingStr = inner[7];
        if (!streamingStr) throw new Error('Không có streamingData (index 7)');

        var streaming = JSON.parse(streamingStr);
        var formats = (streaming.streamingData && streaming.streamingData.formats) || [];
        if (!formats.length) throw new Error('streamingData.formats rỗng');

        // === 8. Sort theo bitrate giảm dần → chọn cao nhất ===
        formats.sort(function(a, b) {
            return (b.bitrate || 0) - (a.bitrate || 0);
        });

        console.log('[Blogger] Tìm được ' + formats.length + ' formats, chọn: '
            + formats[0].qualityLabel + ' (' + formats[0].bitrate + ' bps)');

        return {
            url: formats[0].url,
            mimeType: 'video/mp4',
            quality: formats[0].qualityLabel,
            allFormats: formats.map(function(f) {
                return { url: f.url, quality: f.qualityLabel, itag: f.itag, bitrate: f.bitrate };
            })
        };
    } catch (e) {
        console.log('[Blogger] extractBloggerMp4 ERROR: ' + (e.message || e));
        return null;
    }
}

// =============================================================================
// PARSE EMBED RESPONSE — phiên bản mới: tầng 3 tự giải mã MP4 Blogger
// =============================================================================
function parseEmbedResponse(html, url, datasend) {
    //console.log("parseEmbedResponse [Raw]: " + html);
    try {
        // ===== TẦNG 1: get.video.php → bóc iframe src =====
        if (datasend == 1) {
            console.log("embed tầng 1: " + url + "\nraw\n" + html);
            var stream = url;
            var match = html.match(/src=["']([^"']+)["']/i);
            if (match && match[1]) {
                stream = match[1];
                console.log("embed fetch tiếp\n" + stream);
            }
            var embedId = stream && stream.match(/^https?:\/\/emb\.cd-vs\.com\/embed\/([^/?#]+)/i);
            if (embedId) {
                return JSON.stringify({
                    url: "https://emb.cd-vs.com/api/get-video?id=" + encodeURIComponent(embedId[1]) + "&counter=0&tried_ids=",
                    isEmbed: true,
                    headers: {
                        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                        "Referer": stream,
                        "Origin": "https://emb.cd-vs.com"
                    },
                    datasend: 3
                });
            }
            return JSON.stringify({ url: "", isEmbed: false, headers: {} });
        }

        // ===== TẦNG 2: emb.cd-vs.com/embed/XXX → bóc window.videoId =====
        if (datasend == 2) {
            console.log("embed tầng 2: " + url + "\nraw\n" + html);
            var idMatch = html.match(/window\.videoId\s*=\s*['"]([^'"]+)['"]/i);
            if (!idMatch || !idMatch[1]) {
                throw new Error('Không tìm thấy window.videoId');
            }
            var apiGetVideo = "https://emb.cd-vs.com/api/get-video?id=" + idMatch[1] + "&counter=0&tried_ids=";
            return JSON.stringify({
                url: apiGetVideo,
                isEmbed: true,
                headers: {
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                    "Referer": url,
                    "Origin": BASEURL
                },
                datasend: 3
            });
        }

        // ===== TẦNG 3: api/get-video → JSON có url blogger.com/video.g =====
        if (datasend == 3) {
            console.log("embed tầng 3: " + url + "\nraw\n" + html);
            var $data = JSON.parse(html);
            var stream = $data.url;
            if (!stream) {
                stream = $data.urls;
                if (stream && stream[0]) stream = stream[0];
            }

            // ⭐ Blogger URL → giải mã MP4 thật qua batchexecute
            if (stream && stream.indexOf("blogger.com/video.g") > -1) {
                console.log("Phát hiện Blogger URL, đang giải mã MP4...");
                var mp4Info = extractBloggerMp4(stream);
                if (mp4Info && mp4Info.url) {
                    console.log("Blogger MP4 OK: " + mp4Info.quality + " → " + mp4Info.url.substring(0, 100) + "...");
                    return JSON.stringify({
                        url: mp4Info.url,
                        mimeType: "video/mp4",
                        isEmbed: false,
                        headers: {
                            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                            "Referer": "https://www.blogger.com/",
                            "Origin": "https://www.blogger.com"
                        },
                        subtitles: []
                    });
                }
                console.log("Blogger extraction thất bại — không trả trang Blogger làm video");
                return JSON.stringify({ url: "", isEmbed: false, headers: {} });
            }

            // Fallback: link m3u8/mp4 trực tiếp
            if (stream && (stream.indexOf("m3u8") > -1 || stream.indexOf("mp4") > -1)) {
                var mimeType = stream.indexOf("m3u8") > -1 ? "application/x-mpegURL" : "video/mp4";
                return JSON.stringify({
                    url: stream,
                    mimeType: mimeType,
                    isEmbed: false,
                    headers: {
                        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                        "Referer": "https://cdn2.cd-vs.com",
                        "Origin": "https://cdn2.cd-vs.com"
                    },
                    datasend: 4
                });
            }

            return JSON.stringify({ url: "", isEmbed: false, headers: {} });
        }

        // ===== TẦNG 4: (dự phòng, nếu còn cần) =====
        if (datasend == 4) {
            console.log("embed tầng 4: " + url + "\nraw\n" + html);
            return JSON.stringify({
                url: url,
                isEmbed: false,
                headers: {},
                subtitles: []
            });
        }

    } catch (e) {
        console.log("[Lỗi parseEmbedResponse]", e);
        return JSON.stringify({ url: "", isEmbed: false, headers: {}, subtitles: [] });
    }
}







function parseCategoriesResponse(html) { return JSON.stringify([
    { "slug": "sinh-vien", "name": "Sinh Viên" },
    { "slug": "may-bay-ba-gia", "name": "Máy Bay" },
    { "slug": "?s=Vi%E1%BB%87t+nam", "name": "Việt Nam" },
    { "slug": "?s=T%E1%BA%ADp+th%E1%BB%83", "name": "Tập Thể" }, // ĐÃ SỬA: Thêm dấu phẩy ở đây
    { "slug": "?s=Hi%E1%BA%BFp+d%C3%A2m", "name": "Hiếp Dâm" }
])}
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }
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
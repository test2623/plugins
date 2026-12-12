// =============================================================================
// VAAPP Plugin - SEX MUP (Bản vá chuẩn hóa theo cấu trúc Core mới nhất)
// =============================================================================
var iddomain = "sexmup"
NEWDOMAIN = true;
BASEURL = "https://sexmupxinh.cc";
DEV = "true";
function getManifest() {
    return JSON.stringify({
        "id": "sexmup",          
        "name": "sexmup [XXX]",
        "description": "XXX Hay",
        "version": "2.8",      
      	"info": "",
        "baseUrl": "https://sexmupxinh.cc",
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/sexmup.png", 
        "isEnabled": true,
        "isAdult": true,
        "layoutType": "HORIZONTAL",
        "author": "Alokillgtv",
        "type": "VIDEO",
        "playerType": "exoplayer"
    });
}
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
/*
{ "slug": "phim-sex-hiep-dam", "title": "Hiếp Dâm", "type": "Horizontal" },
        { "slug": "phim-sex-loan-luan", "title": "Loạn Luân", "type": "Horizontal" },
        { "slug": "phim-sex-vung-trom", "title": "Vụng Trộm", "type": "Horizontal" }, // ĐÃ SỬA: Thêm dấu phẩy hợp lệ ở đây
        { "slug": "phim-sex-chau-au", "title": "Châu Âu", "type": "Horizontal" },
        { "slug": "phim-sex-trung-quoc", "title": "Trung Quốc", "type": "Horizontal" }
    ]);
*/
function log(msg) {
  if (DEV && typeof console !== "undefined" && console.log) {
    console.log(
      "[" + BASEURL.replace(/^(https?:\/\/)?(www\.)?/, "") + "]: " + msg,
    );
  }
}


function getHomeSections() {
    return JSON.stringify([
        { "slug": "/phim-sex-loan-luan/", "title": "Loạn Luân", "type": "HORIZONTAL" },
        { "slug": "/phim-sex-hiep-dam/", "title": "Hiếp Dâm", "type": "HORIZONTAL" },
        { "slug": "/phim-sex-chau-au/", "title": "Châu Âu", "type": "HORIZONTAL" },
        { "slug": "/phim-sex-trung-quoc/", "title": "Trung Quốc", "type": "HORIZONTAL" },
        { "slug": "/", "title": "Clip Mới", "type": "Grid" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { "name": "Hiếp Dâm", "slug": "/phim-sex-hiep-dam/"},
        { "name": "Loạn Luân", "slug": "/phim-sex-loan-luan/"},
        { "slug": "/phim-sex-vung-trom/", "name": "Vụng Trộm"},
        { "slug": "/phim-sex-chau-au/", "name": "Châu Âu"},
        { "slug": "/phim-sex-trung-quoc/", "name": "Trung Quốc"},
        { "slug": "search/?do=search&qh=L%E1%BB%97+Nh%E1%BB%8B", "name": "Lỗ Nhị"},
        { "slug": "search/?do=search&qh=Da+%C4%91en", "name": "Da Đen"}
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
    if (slug && slug.indexOf("http") > -1) {
      log("getUrlList[url]: \n" + slug);
      return slug;
    }

    var page = 1;
    var path = slug || "";

    if (filtersJson) {
      var fixedJson2 = filtersJson
        .replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
        .replace(/:,/g, ":");
      try {
        var filters = JSON.parse(fixedJson2);
        page = parseInt(filters.page) || 1;
        if (filters.category) {
          if (Array.isArray(filters.category) && filters.category.length > 0) {
            path = filters.category[0].slug;
          } else if (typeof filters.category === "string") {
            path = filters.category;
          }
        }
      } catch (jsonErr) {}
    }

    var resultUrl = BASEURL;
    if (path) {
      resultUrl += path;
    }
    if (page > 1) {
      resultUrl += "page/" + page + "/";
    }

    var finalUrl = resultUrl;
    log("getUrlList[url]: \n" + finalUrl);
    return finalUrl;
  } catch (e) {
    log("getUrlList[err]:\n " + e);
    if (slug && slug.indexOf("http") > -1) {
      return slug;
    }
    var fallback = BASEURL + (slug ? "/" + slug : "");
    return fallback;
  }
}

function getUrlSearch(keyword, filtersJson) {
  try {
    var resultUrl = "";
    if (filtersJson) {
      var fixedJson = filtersJson
        .replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
        .replace(/:,/g, ":");
      try {
        var filters = JSON.parse(fixedJson);
        var page = parseInt(filters.page) || 1;
        if (page > 1) {
          resultUrl =
            BASEURL +
            "/search/?do=search&qh=" +
            encodeURIComponent(keyword) +
            "&page=" +
            page;
        } else {
          resultUrl = BASEURL + "/search/?do=search&qh=" + encodeURIComponent(keyword);
        }
      } catch (jsonErr) {
        resultUrl = BASEURL + "/search/?do=search&qh=" + encodeURIComponent(keyword);
      }
    } else {
      resultUrl = BASEURL + "/search/?do=search&qh=" + encodeURIComponent(keyword);
    }

    log("getUrlSearch[url]: \n" + resultUrl);
    return resultUrl;
  } catch (e) {
    log("getUrlSearch[err]:\n " + e);
  }
}


function getUrlDetail(slug) {
    if (!slug) return "";
    if (slug.indexOf('http') === 0) return slug;
    return BASEURL + "/" + slug;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// PARSERS
// =============================================================================

function parseListResponse(html) {
    try {
        var items = [];
        // Theme moi: li.item-movie > a[title][href] > img.movie-thumbnail.video-image
        var regex = /class="(?:item-movie|video-list)"[\s\S]*?<a\s+title="([^"]+)"\s+href="([^"]+)"[\s\S]*?(<img[^>]*class="[^"]*video-image[^"]*"[^>]*>)/g;
        var imgSrcRegex = /\bsrc="([^"]+)"/i;
        var dataSrcRegex = /\bdata-src="([^"]+)"/i;
        var imageRegex = /\.(jpg|jpeg|png|gif|webp|bmp)(\?.*)?$/i;
        var match;
        var seen = {};
        
        while ((match = regex.exec(html)) !== null) {
            var title = match[1].trim();
            var id = match[2];
            var imgTag = match[3];

            var srcMatch = imgTag.match(imgSrcRegex);
            var dataSrcMatch = imgTag.match(dataSrcRegex);

            var lurl1 = srcMatch ? srcMatch[1].replace(/&amp;/g, '&') : "";
            var lurl2 = dataSrcMatch ? dataSrcMatch[1].replace(/&amp;/g, '&') : "";

            var limg = (lurl1 && imageRegex.test(lurl1)) ? lurl1 : 
                       (lurl2 && imageRegex.test(lurl2)) ? lurl2 : 
                       "https://sexmupxinh.net/file/cover/ong-chu-dam-duc-lua-em-nu-sinh-vao-cuoc-may-mua-tao-bao.jpg";

            if (seen[id]) continue;
            seen[id] = true;
            items.push({
                "id": id,          
                "title": title, 
                "posterUrl": limg,
                "backdropUrl": limg
            });
        }

        var currentPage = 1;
        var totalPages = 1;

        if (html) {
            var curMatch = html.match(/class="currentpage"[^>]*>\s*(\d+)\s*<\/a>/i) || html.match(/class="active"[^>]*>\s*(\d+)\s*<\/a>/i);
            if (curMatch && curMatch[1]) currentPage = parseInt(curMatch[1], 10);
            var pageNums = html.match(/\/page\/(\d+)\//g) || [];
            for (var pi = 0; pi < pageNums.length; pi++) {
                var pn = parseInt(pageNums[pi].replace(/[^0-9]/g, ""), 10);
                if (pn > totalPages) totalPages = pn;
            }
        }

        return JSON.stringify({
            "items": items,
            "pagination": { 
                "currentPage": currentPage, 
                "totalPages": totalPages,    
                "totalItems":  items.length * totalPages,
                "itemsPerPage": items.length || 24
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

    var rmatch = html.match(/link\srel="canonical"[\s\S]*?href="([\s\S]*?)"/i);
    if (rmatch && rmatch[1]) { lurl = rmatch[1]; }

    rmatch = html.match(/meta\s+property="og:image"\s+content="([\s\S]*?)"/i);
    if (rmatch && rmatch[1]) { limg = rmatch[1]; }

    rmatch = html.match(/meta\s+property="og:title"\s+content="([\s\S]*?)"/i);
    if (rmatch && rmatch[1]) { lname = rmatch[1]; }

    rmatch = html.match(/<div\s+class="content">([\s\S]*?)<\/div>/i);
    if (rmatch && rmatch[1]) { ldes = rmatch[1]; }
     
    return JSON.stringify({
        id: lurl,
        title: lname,
        posterUrl: limg,
        backdropUrl: limg,
        description: ldes,
        servers: [
            {
                name: "Full",
                episodes: [
                    { id: lurl, name: "Full", slug: "" }
                ]
            }
        ],
        quality: "HD",
        year: 2026, // ĐÃ SỬA: Thay "????" bằng số nguyên để không lỗi ép kiểu
        rating: 8.0,
        status: "Full",
        duration: 0, // ĐÃ SỬA: Thay "????" bằng 0 đề phòng lỗi ép kiểu tương tự
        casts: "Diễn viên",
        director: "Đạo diễn",
        category: "18+"
    });
}

function parseDetailResponse(html, apiUrl) {
    try {
        var streamUrl = "";
        var page = String(html || "");
        var playerIdMatch = page.match(/<div[^>]+id=["']video["'][^>]+data-id=["'](\d+)["']/i);
        var playerId = playerIdMatch ? playerIdMatch[1] : "";

        // The detail page creates the player URL asynchronously; resolve it natively
        // so ExoPlayer receives the actual HLS playlist instead of the embed page.
        if (playerId && typeof httpRequest === "function") {
            // Site mới (sexmupxinh.cc) dùng /player-proxy.php?id= (trả embed URL).
            // Giữ fallback /player.php cho domain cũ.
            var endpoints = ["/player-proxy.php?id=", "/player.php?id="];
            var embedUrl = "";
            for (var ei = 0; ei < endpoints.length && !embedUrl; ei++) {
                var proxyUrl = BASEURL + endpoints[ei] + encodeURIComponent(playerId) + "&_ts=" + (new Date().getTime());
                var proxy = httpRequest(proxyUrl, {
                    method: "GET",
                    headers: {
                        "Accept": "text/plain, */*",
                        "Referer": BASEURL + "/",
                        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36"
                    },
                    timeout: 15000
                });
                var body = proxy && proxy.body ? String(proxy.body).trim() : "";
                if (/^https?:\/\//i.test(body)) embedUrl = body;
            }
            if (/^https?:\/\//i.test(embedUrl)) {
                var em = embedUrl.match(/^(https?:\/\/[^/]+\/video\/[^?#/]+)(?:\/[^?#]*)?(?:\?([^#]*))?/i);
                if (em) {
                    streamUrl = em[1] + "/master.m3u8" + (em[2] ? "?" + em[2] : "");
                }
            }
        }

        // Keep support for pages that expose a direct media URL in the markup.
        if (!streamUrl) {
            var direct = page.match(/https?:[^"'\s<>]+\.(?:m3u8|mp4)(?:\?[^"'\s<>]*)?/i);
            streamUrl = direct ? direct[0].replace(/&amp;/g, "&") : "";
        }

        if (!streamUrl) throw new Error("Không resolve được stream SanPlay");
        var isMp4 = /\.mp4(?:[?#]|$)/i.test(streamUrl);
        console.log("[sexmup] native stream: " + streamUrl);
        return JSON.stringify({
            url: streamUrl,
            isEmbed: false,
            mimeType: isMp4 ? "video/mp4" : "application/x-mpegURL",
            headers: {
                "Referer": "https://v1.sanplaystream.com/",
                "Origin": "https://v1.sanplaystream.com",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            },
            subtitles: []
        });
    } catch (error) {
        console.log("[sexmup] native resolve failed: " + error);
        return JSON.stringify({ url: "", isEmbed: false, headers: {}, subtitles: [] });
    }
}



function runjS() {
  return `
(function initEnhancedVideoSniffer() {
  try {
    var processedUrls = {};
    var hasDispatchedAny = false;
    var HTMLRAW = true;

    // ==========================================
    // CẤU HÌNH REGEXP & THAY THẾ ĐUÔI FILE
    // ==========================================
    var STREAM_URL_REGEX = /https?:\\/\\/[^\\s"'<>]*(?:sanstream\\.xyz|m3u8|mp4|cdn=r2)[^\\s"'<>]*/i;

    // CẤU HÌNH REPLACE ĐUÔI FILE (Ví dụ: Đổi .html thành .m3u8)
    var REPLACE_EXTENSION_ENABLED = true; // true: bật replace, false: giữ nguyên link gốc
    var REPLACE_FROM = ".html";           // Đuôi cũ cần tìm (ví dụ: .html)
    var REPLACE_TO = ".m3u8";             // Đuôi mới thay thế (ví dụ: .m3u8)

    var MIME = "application/x-mpegURL"; 

    var ENABLE_FILTER = false; 
    var ALLOWED_DOMAINS = [
      "sanstream.xyz",
      "*.sanstream.xyz"
    ];

    var BLOCKED_DOMAINS = [
      "ads.example.com",
      "*.adnetwork.com"
    ];

    function bridgeLog(msg) {
      try {
        if (window.SnifferBridge && typeof window.SnifferBridge.log === 'function') {
          window.SnifferBridge.log(String(msg));
        } else if (typeof console !== 'undefined' && console.log) {
          console.log('[SNIFFER LOG]', msg);
        }
      } catch (e) {}
    }

    bridgeLog('🎬 [Sniffer v3.6] Khởi chạy với tính năng Replace Extension...');

    function isDomainAllowed(url) {
      try {
        var parsedUrl = new URL(url);
        var hostname = parsedUrl.hostname.toLowerCase();

        if (BLOCKED_DOMAINS && BLOCKED_DOMAINS.length > 0) {
          for (var i = 0; i < BLOCKED_DOMAINS.length; i++) {
            var blockPattern = BLOCKED_DOMAINS[i].toLowerCase().trim();
            if (blockPattern.indexOf('*') !== -1) {
              var cleanBlockPattern = blockPattern.replace(/\\*/g, '');
              if (hostname.indexOf(cleanBlockPattern) !== -1) return false;
            } else {
              var cleanBlockDomain = blockPattern.replace(/^https?:\\/\\//, '').replace(/\\/.*/, '');
              if (hostname === cleanBlockDomain || hostname.endsWith('.' + cleanBlockDomain)) return false;
            }
          }
        }

        if (!ENABLE_FILTER) return true;
        if (!ALLOWED_DOMAINS || ALLOWED_DOMAINS.length === 0) return true;

        for (var j = 0; j < ALLOWED_DOMAINS.length; j++) {
          var pattern = ALLOWED_DOMAINS[j].toLowerCase().trim();
          if (pattern.indexOf('*') !== -1) {
            var cleanPattern = pattern.replace(/\\*/g, '');
            if (hostname.indexOf(cleanPattern) !== -1) return true;
          } else {
            var cleanDomain = pattern.replace(/^https?:\\/\\//, '').replace(/\\/.*/, '');
            if (hostname === cleanDomain || hostname.endsWith('.' + cleanDomain)) return true;
          }
        }
        return false;
      } catch (e) {
        return true;
      }
    }

    function checkUrlPlayable(url, callback) {
      try {
        var xhr = new XMLHttpRequest();
        xhr.open('HEAD', url, true);
        xhr.timeout = 3000;

        xhr.onreadystatechange = function () {
          if (xhr.readyState === 4) {
            var status = xhr.status;
            if ((status >= 200 && status < 300) || status === 206 || status === 0) {
              bridgeLog('🟢 [URL OK - Status ' + status + ']: ' + url);
              callback(true);
            } else {
              bridgeLog('🚫 [URL Chết - Status ' + status + ']: Bỏ qua -> ' + url);
              callback(false);
            }
          }
        };
        xhr.onerror = function () { callback(true); };
        xhr.ontimeout = function () { callback(false); };
        xhr.send();
      } catch (e) {
        callback(true);
      }
    }

    function processCandidateUrl(rawUrl) {
      try {
        if (!rawUrl || typeof rawUrl !== 'string') return;
        if (hasDispatchedAny) return;
        if (rawUrl.indexOf('blob:') === 0) return;

        var absoluteUrl = new URL(rawUrl, document.baseURI || window.location.href).href;

        if (STREAM_URL_REGEX && !STREAM_URL_REGEX.test(absoluteUrl)) {
          return; 
        }

        bridgeLog('🎯 [RegExp Matched!]: ' + absoluteUrl);

        // THỰC HIỆN REPLACE ĐUÔI FILE NẾU ĐƯỢC BẬT
        var finalUrl = absoluteUrl;
        if (REPLACE_EXTENSION_ENABLED) {
          // Xử lý replace an toàn kể cả khi có query params ở đuôi (như ?cdn=r2)
          var queryIndex = absoluteUrl.indexOf('?');
          if (queryIndex !== -1) {
            var baseUrlPart = absoluteUrl.substring(0, queryIndex);
            var queryPart = absoluteUrl.substring(queryIndex);
            if (baseUrlPart.indexOf(REPLACE_FROM) !== -1) {
              baseUrlPart = baseUrlPart.replace(REPLACE_FROM, REPLACE_TO);
              finalUrl = baseUrlPart + queryPart;
              bridgeLog('🔄 [Replaced URL]: ' + finalUrl);
            }
          } else {
            if (absoluteUrl.indexOf(REPLACE_FROM) !== -1) {
              finalUrl = absoluteUrl.replace(REPLACE_FROM, REPLACE_TO);
              bridgeLog('🔄 [Replaced URL]: ' + finalUrl);
            }
          }
        }

        if (!isDomainAllowed(finalUrl)) {
          bridgeLog('🛡️ [Domain Blocked]: ' + finalUrl);
          return;
        }

        if (processedUrls[finalUrl]) return;
        processedUrls[finalUrl] = true;

        bridgeLog('⏳ Đang kiểm tra link...');

        checkUrlPlayable(finalUrl, function(isPlayable) {
          if (hasDispatchedAny) return;
          if (!isPlayable) return;

          hasDispatchedAny = true;
          bridgeLog('📌 [SUCCESS] Gửi link sang Native: ' + finalUrl);

          var headersObj = {
            "Referer": window.location.href,
            "User-Agent": navigator.userAgent,
            "mimeType": MIME
          };
          var headersJson = JSON.stringify(headersObj);

          if (window.SnifferBridge && typeof window.SnifferBridge.play === 'function') {
            try { window.SnifferBridge.play(finalUrl, headersJson); } catch (e1) {}
          }

          if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.m3u8Detected) {
            try { window.webkit.messageHandlers.m3u8Detected.postMessage(finalUrl); } catch (e2) {}
          }
        });

      } catch (errDispatch) {
        bridgeLog('❌ [Error]: ' + errDispatch.message);
      }
    }

    // Interceptor gốc
    (function initEarlyInterceptor() {
      try {
        if (typeof XMLHttpRequest !== 'undefined') {
          var originalOpen = XMLHttpRequest.prototype.open;
          XMLHttpRequest.prototype.open = function (method, url) {
            try { if (url) processCandidateUrl(url); } catch (e) {}
            return originalOpen.apply(this, arguments);
          };
          bridgeLog('🔌 Đã bọc XMLHttpRequest.open');
        }

        if (typeof window.fetch === 'function') {
          var originalFetch = window.fetch;
          window.fetch = function (input, init) {
            try {
              var url = (typeof input === 'string') ? input : (input && input.url ? input.url : '');
              if (url) processCandidateUrl(url);
            } catch (e) {}
            return originalFetch.apply(this, arguments);
          };
          bridgeLog('🔌 Đã bọc window.fetch');
        }
      } catch (e) {}
    })();

    function scanVideoElements() {
      if (hasDispatchedAny) return;
      try {
        var videos = document.getElementsByTagName('video');
        for (var i = 0; i < videos.length; i++) {
          if (hasDispatchedAny) break;
          var v = videos[i];
          if (v.currentSrc) processCandidateUrl(v.currentSrc);
          if (v.src) processCandidateUrl(v.src);
        }
      } catch (e) {}
    }

    function handleMainExecution() {
      try { scanVideoElements(); } catch (errExec) {}
    }

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
      handleMainExecution();
    } else {
      window.addEventListener('load', handleMainExecution);
      setTimeout(handleMainExecution, 500);
    }

  } catch (globalErr) {}
})();
  `;
}




function parseCategoriesResponse(html) { return "[]"; }
function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }

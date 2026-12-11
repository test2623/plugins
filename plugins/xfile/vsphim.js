
var BASEURL = "https://nguon.vsphim.com";
var BASEAPI = "https://nguon.vsphim.com";
var BASELINK = BASEAPI;

var popup_html = "";

function getManifest() {
    try {
        return JSON.stringify({
            "id": "vsphim",
            "name": "VSPHIM [MOVIE]",
            "version": "2.4",
            "author": "Alokillgtv",
            "baseUrl": "https://nguon.vsphim.com",
            "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/vsphim.png",
            "isEnabled": true,
            "isAdult": true,
            "adblock": false,
            "type": "VIDEO",
            "subtitleCat": false,
            popup_html: popup_html,
            "playerType": "exoplayer"
        });
    } catch(e) {
        return JSON.stringify({
            "id": "loiapp",
            "name": "Plugin bị lỗi cài đặt",
            "version": "2.0",
            "info": "Plugin đang bị lỗi: \n" + e,
            "baseUrl": "http://vkey.vn/",
            "iconUrl": "https://raw.githubusercontent.com/alokillgtv03/vaxplugins/main/img/novahd.png",
            "isEnabled": true,
            "type": "MOVIE",
            "playerType": "exoplayer"
        });
    }
}

// ===== HÀM MENU LIST =====
function getHomeSections() {
    /* localStorage.clear(); // disabled: làm mất lịch sử/cache */
    return JSON.stringify([
        {"slug": "/api/danh-sach?sort=modified.time", "title": "Phim Mới", "type": "Horizontal"},
        {"slug": "/api/danh-sach?sort=view", "title": "Xem Nhiều","type": "Horizontal"},
        {"slug": "/api/danh-sach", "title": "Đề Xuất", "type": "Grid"}
    ]);
}

function getLISTmenu() {
    try {
        return `[
            {"link": "/api/danh-sach?category=viet-sub", "name": "Vietsub"},
            {"link": "/api/danh-sach?country=nhat-ban", "name": "Nhật Bản"},
            {"link": "/api/danh-sach?country=trung-quoc", "name": "Trung Quốc"},
            {"link": "/api/danh-sach?country=au-my", "name": "Âu Mỹ"}
        ]`;
    } catch(e) {
        log("getLISTmenu[err]:\n " + e);
        return `[{"link":"/","name":"Đang lỗi getLISTmenu()"}]`;
    }
}

// ===== HÀM TẠO URL =====
function getUrlList(slug, filtersJson) {
    var paramPage = "page=";
    try {
        if (slug && slug.indexOf("http") > -1) {
            return slug;
        }
        var page = 1;
        var path = slug || "/api/danh-sach";
        if (filtersJson) {
            var fixedJson2 = filtersJson
                .replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":').replace(/:,/g, ':');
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
            } catch (e) {log("getUrlList():\n" + e)}
        }
        var resultUrl = BASEAPI;
        if (path) {
            resultUrl += (path.indexOf("/") === 0 ? "" : "/") + path;
        }
        if (page > 0 && resultUrl.indexOf("page=") === -1) {
            
            if(resultUrl.indexOf("?") > -1){
              resultUrl += "&" + paramPage + page;
            }
            else{
              resultUrl += "?" + paramPage + page;
            }
            
        }
        var finalUrl = resultUrl.replace(/([^:]\/)\/+/g, "$1");
        return finalUrl;
    } catch (e) {
        log("getUrlList[err]:\n " + e);
        return BASEAPI;
    }
}

function getUrlSearch(keyword, filtersJson) {
    var paramSearch = "/api/tim-kiem?keyword=";
    var paramPage = "&page=";
    try {
        var page = 1;
        if (filtersJson) {
            var fixedJson = filtersJson
                .replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":').replace(/:,/g, ':');
            try {
                var filters = JSON.parse(fixedJson);
                page = parseInt(filters.page) || 1;
            } catch (e) {log("getUrlList():\n" + e)}
        }
        var encodedKeyword = encodeURIComponent(keyword || "");
        var resultUrl = BASEAPI + paramSearch + encodedKeyword;
        if (page > 1) {
            resultUrl += paramPage + page;
        }
        var finalUrl = resultUrl.replace(/([^:]\/)\/+/g, "$1");
        log("getUrlSearch[url]: \n" + finalUrl);
        return finalUrl;
    } catch (e) {
        log("getUrlSearch[err]:\n " + e);
        return BASEAPI;
    }
}

// ===== HÀM TẠO KHỐI LIST PHIM =====
function parseListResponse(html, $url) {
    console.log("listURL\n" + $url);
    try {
        var $data = JSON.parse(html);
        var items = [];

        // API trả về { status: true, items: [...] }
        var list = $data.items || $data.movies || [];
        if (!Array.isArray(list)) list = [];

        list.forEach(function(item) {
            var slug = "https://nguon.vsphim.com/api/phim/" + item.slug || "";
            var id = slug;
            var title = item.name || "";
            var poster = item.poster_url || "";
            var backdrop = item.thumb_url || poster;
            var quality = item.quality || "HD";
            var episode_current = item.episode_current || "Full";
            var year = item.year || "";
            var lang = item.lang || "Vietsub";

            if (title.length > 1) {
                items.push({
                    "id": id || "",
                    "title": title || "",
                    "quality": quality || "",
                    "episode_current": episode_current || "",
                    "posterUrl": poster || "",
                    "backdropUrl": backdrop || "",
                    "year": year || "",
                    "lang": lang || ""
                });
            }
        });

        var $return = JSON.stringify({
            "items": items,
            "pagination": {
                "currentPage": 1,
                "totalPages": 9999
            }
        });
        return $return;
    } catch (e) {
        log("parseListResponse[err]:\n " + e);
        return JSON.stringify({
            "items": [{
                "id": $url || "error_url",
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

// ===== HÀM TẠO KHỐI CHI TIẾT PHIM =====
function parseMovieDetail(html, url) {
    log("parseMovieDetail[url]: \n" + url);
    try {
        var $data = {};
        if (typeof html === 'object' && html !== null) {
            $data = html;
        } else {
            $data = JSON.parse(html);
        }
        // API trả về { status: true, movie: {...}, episodes: [...] }
        var movie = $data.movie || {};
        var episodesData = $data.episodes || [];

        var id = movie.slug || (url ? url.split('/').pop() : "");
        var title = movie.name || "";
        var originName = movie.origin_name || "";
        var posterUrl = movie.poster_url || "";
        var backdropUrl = movie.thumb_url || posterUrl;
        var description = movie.content || "";
        var quality = movie.quality || "FHD";
        var year = movie.year || "";
        var rating = movie.view ? String(movie.view) : "";
        var status = movie.status || "";
        var episode_current = movie.episode_current || "Full";
        var lang = movie.lang || "Vietsub";
        var duration = movie.time || "";

        // Thể loại
       // Hàm hỗ trợ format mảng thành chuỗi Markdown, tự động bỏ qua item thiếu name hoặc slug
      // Thể loại
      var category = "";
      if (Array.isArray(movie && movie.category)) {
          category = movie.category
              .filter(c => c && c.name && c.slug) // Chỉ giữ lại các phần tử có đầy đủ name và slug
              .map(c => `[${c.name}](/api/the-loai/${c.slug})`)
              .join(",");
      }
      
      // Quốc gia
      var country = "";
      if (Array.isArray(movie && movie.country)) {
          country = movie.country
              .filter(c => c && c.name && c.slug)
              .map(c => `[${c.name}](/api/quoc-gia/${c.slug})`)
              .join(",");
      }
      
      // Diễn viên
      var casts = "";
      if (Array.isArray(movie && movie.actor)) {
          casts = movie.actor
              .filter(c => c && c.name && c.slug)
              .map(c => `[${c.name}](/api/dien-vien/${c.slug})`)
              .join(",");
      }
      
      // Đạo diễn
      var director = "";
      if (Array.isArray(movie && movie.director)) {
          director = movie.director
              .filter(c => c && c.name && c.slug)
              .map(c => `[${c.name}](/api/dao-dien/${c.slug})`)
              .join(",");
      }


        // Tập phim
        var servers = [];
        episodesData.forEach(function(server) {
            var serverName = server.server_name || "Server";
            var serverEpisodes = [];
            if (server.server_data && Array.isArray(server.server_data)) {
                server.server_data.forEach(function(ep) {
                    var epName = ep.name || "Full";
                    var epSlug = ep.slug || "full";
                    var linkEmbed = ep.link_embed || ep.link_m3u8 || "";
                    serverEpisodes.push({
                        id: linkEmbed,
                        name: epName,
                        slug: epSlug,
                        ids: [{
                            name: serverName,
                            url: linkEmbed
                        }]
                    });
                });
            }
            if (serverEpisodes.length > 0) {
                servers.push({
                    name: serverName,
                    episodes: serverEpisodes
                });
            }
        });

        var $return = JSON.stringify({
            id: id || "",
            title: title || "",
            originName: originName || "",
            posterUrl: posterUrl || "",
            backdropUrl: backdropUrl || "",
            description: description || "",
            quality: quality || "",
            year: year || "",
            rating: rating || "",
            status: status || "",
            category: category || "",
            episode_current: episode_current || "",
            servers: servers || [],
            duration: duration || "",
            casts: casts || "",
            director: director || "",
            country: country || "",
            lang: lang || "",
            extra: ""
        });
        return $return;
    } catch (e) {
        log("parseMovieDetail[err]:\n " + e);
        return JSON.stringify({
            id: "error",
            title: "error",
            description: url + "\n" + e,
            servers: []
        });
    }
}

// ===== HÀM TẠO XỬ LÝ STREAM PHIM =====
// Fetch 1 URL -> text, tuong thich ca 2 kieu httpRequest cua app:
//  - gomhet/vaxview: httpRequest(url, {method,headers}) -> {status,body,...}
//  - mot so ban cu:  httpRequest(url, "GET", headers, "") -> string
function _vsFetch(url, headers) {
    try {
        var r = httpRequest(url, { method: "GET", headers: headers || {} });
        if (typeof r === "string") {
            return r;
        }
        if (r && typeof r === "object") {
            return (r.body != null) ? String(r.body) : "";
        }
    } catch (e) {}
    return "";
}

function parseDetailResponse(html, url) {
    console.log("parseDetailResponse dang xu ly: " + url);

    const defaultHeaders = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": "https://nguon.vsphim.com/",
        "Origin": "https://nguon.vsphim.com"
    };

    try {
        // 0. Trường hợp nhận vào là JSON API Phim (khi chạy ở type: VIDEO, card id là link API)
        if (html && typeof html === "string" && (html.indexOf('"episodes"') !== -1 || html.indexOf('"movie"') !== -1)) {
            try {
                var apiData = JSON.parse(html);
                if (apiData && apiData.episodes && Array.isArray(apiData.episodes) && apiData.episodes.length > 0) {
                    var sData = apiData.episodes[0].server_data;
                    if (sData && Array.isArray(sData) && sData.length > 0) {
                        var targetEmbed = sData[0].link_embed || sData[0].link_m3u8 || "";
                        if (targetEmbed) {
                            console.log("[vsphim] Nhận JSON API phim trong parseDetailResponse -> Chuyển sang embed:", targetEmbed);
                            // Fetch embed natively roi bóc m3u8. Dùng object-form httpRequest
                            // (tra ve {body}) de chay duoc ca vaxplayer lan gomhet.
                            if (typeof httpRequest === "function") {
                                var embedHtml = _vsFetch(targetEmbed, defaultHeaders);
                                if (embedHtml && embedHtml.length > 50) {
                                    var resolved = parseDetailResponse(embedHtml, targetEmbed);
                                    try {
                                        var rj = JSON.parse(resolved);
                                        if (rj && rj.url) { return resolved; }
                                    } catch (rjE) {}
                                }
                            }
                            // Fallback: trả embed để player tự mở WebView
                            return JSON.stringify({
                                url: targetEmbed,
                                isEmbed: true,
                                headers: defaultHeaders
                            });
                        }
                    }
                }
            } catch(jsonErr) {
                console.warn("[vsphim] Lỗi parse JSON API trong parseDetailResponse:", jsonErr);
            }
        }

        // 1. Trường hợp URL đã là link video trực tiếp (.m3u8 hoặc .mp4)
        if (url && url.startsWith("http") && (url.includes(".m3u8") || url.includes(".mp4"))) {
            var cleanDirectUrl = url.replace(/[`'";\\)]+$/g, '').trim();
            return JSON.stringify({
                url: cleanDirectUrl,
                mimeType: cleanDirectUrl.includes(".m3u8") ? "application/x-mpegURL" : "video/mp4",
                isEmbed: false,
                headers: defaultHeaders,
                subtitles: []
            });
        }

        // 2. Trường hợp bóc tách từ nội dung HTML
        var m3u8Url = "";
        var parsedSubtitles = [];

        if (html && typeof html === "string") {
            // Regex tìm const url = `https://.../master-b2.m3u8`
            var mUrl = html.match(/const\s+url\s*=\s*[`'"](https?:\/\/[^`'"]+\.m3u8[^`'"]*)[`'"]/i) ||
                       html.match(/https?:\/\/[^\s"'`()<>]+\.m3u8[^\s"'`()<>]*/i);
            if (mUrl) {
                m3u8Url = (mUrl[1] || mUrl[0]).replace(/[`'";\\)]+$/g, '').trim();
            }

            // Fallback theo cấu trúc cũ baseUrl + videoHash nếu có
            if (!m3u8Url) {
                const baseUrlMatch = html.match(/const\s+baseUrl\s*=\s*['"]([^'"]+)['"]/);
                const videoHashMatch = html.match(/const\s+videoHash\s*=\s*['"]([^'"]+)['"]/);
                const baseUrl = baseUrlMatch ? baseUrlMatch[1] : "";
                const videoHash = videoHashMatch ? videoHashMatch[1] : "";
                if (baseUrl && videoHash) {
                    m3u8Url = `${baseUrl}/stream/${videoHash}/master.m3u8`;
                }
            }

            // Trích xuất Subtitles
            var subMatch = html.match(/const\s+subtitleUrl\s*=\s*[`'"](https?:\/\/[^`'"]+\.vtt[^`'"]*)[`'"]/i);
            if (subMatch && subMatch[1]) {
                var sUrl = subMatch[1].replace(/[`'";\\)]+$/g, '').trim();
                parsedSubtitles.push({
                    lang: "Vietsub",
                    url: sUrl,
                    mimeType: "text/vtt"
                });
            } else {
                const subMatchJson = html.match(/subtitles:\s*(\[\s*\{.*?\}\s*\])/s);
                if (subMatchJson && subMatchJson[1]) {
                    try {
                        const rawSubs = JSON.parse(subMatchJson[1]);
                        parsedSubtitles = rawSubs
                            .filter(sub => sub && sub.url)
                            .map(sub => ({
                                lang: sub.name || sub.code || "Vietsub",
                                url: sub.url,
                                mimeType: "text/vtt"
                            }));
                    } catch (e) {}
                }
            }
        }

        if (m3u8Url) {
            return JSON.stringify({
                url: m3u8Url,
                mimeType: "application/x-mpegURL",
                isEmbed: false,
                headers: defaultHeaders,
                subtitles: parsedSubtitles
            });
        }

        return JSON.stringify({
            url: "",
            headers: defaultHeaders
        });

    } catch (e) {
        console.error("parseDetailResponse[err]:\n", e);
        return JSON.stringify({
            url: "",
            headers: defaultHeaders
        });
    }
}

 // parseDetailResnse, parseEmbedResponse
// ===== HÀM TẠO XỬ LÝ STREAM PHIM END ======

// ==== HÀM TẠO CUSTOMpo SCRIPT BEGIN ====

// ==== HÀM TẠO CUSTOM SCRIPT END ====


// ==== HIDEMENU ====
{
// ## Hàm Hỗ Trợ. Hide function
function iframe64(url){
  var html = `
  <html><style>body, html { margin: 0; padding: 0; width: 100%; height: 100%; background: #000; overflow: hidden; }iframe { width: 100%; height: 100%; object-fit: contain; }</style><body style='margin:0;padding:0;background:#000;'><iframe id='player' src='${url}' scrolling='no' frameborder='0' class='openloadvideo lab-pinned-child' allowfullscreen='true' webkitallowfullscreen='true' mozallowfullscreen='true' name='watch'></iframe></body></html>
  `;
  return "data:text/html;base64," + BASE64.encode(html);
  
}
 
  function getUrlDetail(slug) {
      try {
          if (!slug) return "";
          if (slug.indexOf('http') === 0) return slug;
          // Nếu slug chỉ là tên phim (ví dụ: khong-ro-nguoi-phu-nu-...)
          if (slug.indexOf('/api/phim/') === -1 && slug.indexOf('api/phim/') === -1) {
              return BASEURL + "/api/phim/" + slug.replace(/^\/+/, '');
          }
          var detailUrl = BASEURL + "/" + slug.replace(/^\/+/, '');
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
  // Tạo thẻ chủ đè ở menu home lấy dữ liệu ben dưới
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
  // Tạo thẻ chủ đề filter..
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
  // Hàm chuyển đổi text html %20 sang text thuần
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
  
}
// ==== HIDEMENU ====
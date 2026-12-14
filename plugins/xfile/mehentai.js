
BASEURL = "https://mehentai.live";
var NEWDOMAIN = false;

function getManifest() {
    try {
        return JSON.stringify({
            "id": "mehentai",
            "name": "Mehentai [XMANGA]",
            "version": "2.2",
            "author": "Alokillgtv",
            "info": "Plugin đọc truyện hentai, manhwa 18+ từ Mehentai",
            "headers": {
                "Referer": BASEURL,
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
            },
            "baseUrl": BASEURL,
            "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/mehentai.png",
            "isEnabled": true,
            "isAdult": true,
            "adblock": false,
            "orientation": "auto",
            "type": "MANGA",
            "subtitleCat": false
        });
    } catch (e) {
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

if (NEWDOMAIN) {
    if (typeof httpRequest === "function") {
        var res = httpRequest("https://vaxplugin.alokillgtv.workers.dev/jsonStore/domain.json?debug=9780752&time=2323", {
            method: "POST"
        });
        if (res && res.isSuccessful) {
            var resobj = JSON.parse(res.body);
            if (resobj[iddomain]) {
                BASEURL = resobj[iddomain].new;
            } else {
                BASEURL = "https://mehentai.live";
            }
        } else {
            BASEURL = "https://mehentai.live";
        }
    } else {
        BASEURL = "https://mehentai.live";
    }
} else {
    BASEURL = "https://mehentai.live";
    console.log("BASEURL " + BASEURL);
}

// ===== DANH MỤC TRANG CHỦ =====
function getHomeSections() {
    return JSON.stringify([
        {
            "slug": "/truyen-full",
            "title": "Truyện Full",
            "type": "Horizontal"
        },
        {
            "slug": "/the-loai/manhwa",
            "title": "Manhwa",
            "type": "Horizontal"
        },
        {
            "slug": "/the-loai/manga",
            "title": "Manga",
            "type": "Horizontal"
          
        },{
            "slug": "/",
            "title": "Mới Cập Nhật",
            "type": "Grid"
        }
    ]);
}

// ===== DANH SÁCH THỂ LOẠI (Lấy từ menu + sub-header) =====
function getLISTmenu() {
    try {
        return `[
      {"link":"/the-loai/manhwa","name":"Manhwa"},
      {"link":"/the-loai/manga","name":"Manga"},
        {"link":"/doujinshi","name":"Doujinshi"},
        {"link":"/ntr","name":"NTR"},
        {"link":"/loli","name":"Loli"},
        {"link":"/milf","name":"Milf"},
        {"link":"/harem","name":"Harem"},
        {"link":"/incest","name":"Incest"},
        {"link":"/rape","name":"Rape"},
        {"link":"/big-breasts","name":"Big Breasts"},
        {"link":"/anal","name":"Anal"},
        {"link":"/blowjob","name":"Blowjob"},
        {"link":"/schoolgirl-uniform","name":"Schoolgirl Uniform"},
        {"link":"/sole-female","name":"Sole Female"},
        {"link":"/group","name":"Group"},
        {"link":"/mind-break","name":"Mind Break"},
        {"link":"/ahegao","name":"Ahegao"},
        {"link":"/full-color","name":"Full Color"},
        {"link":"/uncensored","name":"Uncensored"},
        {"link":"/tentacles","name":"Tentacles"},
        {"link":"/cheating","name":"Cheating"}
    ]`;
    } catch (e) {
        log("getLISTmenu[err]:\n " + e);
        return `[{"link":"/","name":"Đang lỗi getLISTmenu()"}]`;
    }
}

// ===== TẠO URL DANH SÁCH =====
function getUrlList(slug, filtersJson) {
    try {
        if (slug && slug.indexOf("http") > -1) return slug;
        var page = 1;
        var path = slug || "";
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
            } catch (e) {
                log("getUrlList():\n" + e)
            }
        }
        var resultUrl = BASEURL + (path.indexOf("/") === 0 ? "" : "/") + path;

        if (page > 1) {
            if (resultUrl.indexOf("?") > -1) {
                resultUrl += "&page=" + page;
            } else {
                resultUrl += "?page=" + page;
            }
        }
        var finalUrl = resultUrl.replace(/([^:]\/)\/+/g, "$1");
        log("getUrlList[url]: " + finalUrl);
        return finalUrl;
    } catch (e) {
        log("getUrlList[err]:\n " + e);
        return BASEURL;
    }
}

// ===== TẠO URL TÌM KIẾM =====
function getUrlSearch(keyword, filtersJson) {
    try {
        var page = 1;
        if (filtersJson) {
            var fixedJson = filtersJson
                .replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":').replace(/:,/g, ':');
            try {
                var filters = JSON.parse(fixedJson);
                page = parseInt(filters.page) || 1;
            } catch (e) {
                log("getUrlSearch parse err:" + e)
            }
        }
        var encodedKeyword = encodeURIComponent(keyword || "");
        var resultUrl = BASEURL + "/tim-kiem?s=" + encodedKeyword;
        if (page > 1) {
            resultUrl += "&page=" + page;
        }
        log("getUrlSearch[url]: " + resultUrl);
        return resultUrl;
    } catch (e) {
        log("getUrlSearch[err]:\n " + e);
        return BASEURL;
    }
}


// ===== PARSE DANH SÁCH TRUYỆN =====
function parseListResponse(html, url) {
  console.log("Listurl\n" + url);
  try {
    var $doc = _$(html);
    var items = [];

    // Danh sách truyện ở trang chủ: .page-item-detail hoặc .item (trong slide)
    // Trang danh sách (truyen-full, the-loai) dùng .page-item-detail
    $doc.find(".page-item-detail, .item").each(function() {
      var link = this.find(".item-thumb a").attr("href");
      if (!link) link = this.find("a").attr("href");
      if (link && link.indexOf("http") === -1) link = BASEURL + link;

      var title = this.find(".post-title a").text().trim();
      if (!title) title = this.find(".info-item .line-2 a").text().trim();
      if (!title) title = this.find("a[title]").attr("title") || "";

      var img = this.find(".item-thumb img").attr("src");
      if (!img) img = this.find(".img-item img").attr("src");
      if (img && img.indexOf("http") === -1) img = BASEURL + img;
      if (img && img.indexOf("default.jpg") > -1) img = "";

      var proxy = "";
      var poster = img;
      if (proxy) {
        proxy = "https://proxyimg.alokillgtv.workers.dev/?referer=" + BASEURL + "&url=";
        poster = proxy + encodeURIComponent(img);
      }
      var background = poster;

      // Lấy chapter mới nhất
      var latestChap = "";
      var chapLink = this.find(".list-chapter .chapter a").text().trim();
      if (chapLink) latestChap = chapLink;

      var view = "";
      var viewEl = this.find(".number-view");
      if (viewEl.length) {
        view = viewEl.text().trim();
      }

      // Lấy thời gian cập nhật
      var lang = "";
      var timeEl = this.find(".post-on, .chapter-release-date");
      if (timeEl.length) {
        lang = timeEl.text().trim();
      }

      if (title && poster) {
        items.push({
          "id": link || "",
          "title": title || "",
          "quality": latestChap || "",
          "episode_current": view || "",
          "posterUrl": poster || "",
          "backdropUrl": background || "",
          "year": "",
          "lang": lang || ""
        });
      }
    });

    // Phân trang
    var totalPages = 1;
    var pagination = $doc.find(".pager");
    if (pagination.length) {
      var lastPageLink = pagination.find("li:last-child a").attr("href");
      if (lastPageLink) {
        var match = lastPageLink.match(/[?&]page=(\d+)/);
        if (match) totalPages = parseInt(match[1]);
      }
      if (totalPages === 1) {
        pagination.find("li a").each(function() {
          var href = this.attr("href");
          if (href) {
            var m = href.match(/[?&]page=(\d+)/);
            if (m && parseInt(m[1]) > totalPages) totalPages = parseInt(m[1]);
          }
        });
      }
    }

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
        "id": url || "error_url",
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



// ===== HÀM PARSE VALUE (giữ nguyên) =====
function parseValue(item) {
  const str = typeof item === 'object' && item !== null ? String(item.name || '') : String(item);
  const matches = str.match(/\d+/g);
  if (!matches) {
    return {
      hasNum: false,
      mainNum: 0,
      subNum: 0,
      rawName: str
    };
  }
  return {
    hasNum: true,
    mainNum: Number(matches[0]) || 0,
    subNum: Number(matches[1]) || 0,
    rawName: str
  };
}

// ===== PARSE CHI TIẾT TRUYỆN =====
function parseMovieDetail(html, url) {
  try {
    var $doc = _$(html);
    var id = url;

    // Tiêu đề
    var title = $doc.find(".post-title h1").text().trim();
    if (!title) title = $doc.find("h1").text().trim();

    // Ảnh bìa
    var img = $doc.find(".summary_image img").attr("src");
    if (!img) img = $doc.find(".img-responsive").attr("src");
    if (img && img.indexOf("http") === -1) img = BASEURL + img;
    var proxy = "";
    var posterUrl = img;
    if (proxy) {
      proxy = "https://proxyimg.alokillgtv.workers.dev/?referer=" + BASEURL + "&url=";
      posterUrl = proxy + encodeURIComponent(img);
    }
    var backdropUrl = posterUrl;

    // Mô tả (nếu có)
    var description = $doc.find(".summary__content").text().trim();
    if (!description) description = $doc.find(".description-summary .summary__content").text().trim();

    // Tác giả
    var author = "";
    $doc.find(".post-content_item:has(.summary-heading:contains('Tác giả')) .summary-content").each(function() {
      author = this.text().trim();
    });
    if (!author) author = "Đang cập nhật";

    // Trạng thái
    var status = "";
    $doc.find(".post-content_item:has(.summary-heading:contains('Trạng thái')) .summary-content").each(function() {
      status = this.text().trim();
    });
    if (!status) status = "Đang ra";

    // Thể loại (không có trong HTML mẫu, nhưng vẫn có thể lấy nếu có)
    var category = "";
    $doc.find(".genres-content a").each(function() {
      category += (category ? ", " : "") + "[" + this.text() + "](" + this.attr("href") + ")";
    });

    // Danh sách chapter
    var list_array = [];
    $doc.find(".list-chapter .wp-manga-chapter").each(function() {
      var link = this.find("a").attr("href");
      if (link && link.indexOf("http") === -1) link = BASEURL + link;
      var name = this.find("a").text().trim();
      if (link && name) {
        list_array.push({ url: link, name: name });
      }
    });
    // Nếu không tìm thấy, thử selector khác
    if (list_array.length === 0) {
      $doc.find(".box-list-chapter .wp-manga-chapter a").each(function() {
        var link = this.attr("href");
        if (link && link.indexOf("http") === -1) link = BASEURL + link;
        var name = this.text().trim();
        if (link && name) {
          list_array.push({ url: link, name: name });
        }
      });
    }

    // Sắp xếp chapter tăng dần
    list_array.sort(function(a, b) {
      var valA = parseValue(a);
      var valB = parseValue(b);
      if (!valA.hasNum && !valB.hasNum) return valA.rawName.localeCompare(valB.rawName);
      if (!valA.hasNum) return -1;
      if (!valB.hasNum) return 1;
      if (valA.mainNum !== valB.mainNum) return valA.mainNum - valB.mainNum;
      return valA.subNum - valB.subNum;
    });

    var list_encode = BASE64.encode(JSON.stringify(list_array));
    var slug = encodeURIComponent(url);
    var target = "all";
    var element = encodeURIComponent(".reading-content img");
    var namechapter = encodeURIComponent(title);
    var domain = encodeURIComponent(BASEURL);
    var tester = "&status=false";
    var onproxy = "&proxy=false";

    var servers = [];
    var episodes = [];
    for (var i = 0; i < list_array.length; i++) {
      var startchapter = i;
      var linkStream = "https://manga.alokillgtv.workers.dev/?target=" + target + "&namechapter=" + namechapter + "&maxchapter=" + list_array.length + "&slug=" + slug + "&startchapter=" + startchapter + "&domain=" + domain + "&element=" + element + tester + onproxy;
      var chapName = list_array[i].name;
      var chapNumber = i + 1;
      var matchNum = chapName.match(/\d+/);
      if (matchNum) chapNumber = matchNum[0];
      episodes.push({
        id: list_array[i].url,
        name: chapName,
        slug: "chuong-" + chapNumber
      });
    }

    servers.push({
      name: "Đọc Truyện",
      episodes: episodes
    });

    return JSON.stringify({
      id: url || "",
      title: title || "",
      originName: title || "",
      posterUrl: posterUrl || "",
      backdropUrl: backdropUrl || "",
      description: description || "",
      quality: "",
      year: "",
      rating: "",
      status: status || "",
      category: category || "",
      episode_current: "",
      servers: servers,
      duration: "",
      casts: author || "",
      director: "",
      country: "",
      lang: "",
      extra: "",
      datasend: list_encode
    });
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


   function parseDetailResponse(html, url, list_encode) {
     //console.log("parseDetailResponse dang xu ly: " + url);
     //console.log("Datasend: \n" + list_encode);
    
    try {
      const adPatterns = [
        /quang-cao/i,/quangcao/i,/qcao/i,/banner/i,/logo/i,/avatar/i,/popup/i,/advert/i,/sponsor/i,/khuyen-mai/i,/promo/i,/ad_/i,/adv_/i,/quangcao/i,/quang_cao/i,/banner_/i,/popup_/i,/sponsor_/i,/nettruyenviet1\.png/i,/\/0\.jpg/i, /data:image/i,
        /no-img/i,
        /\/0_/i
      ];
      const BLOCKED_DOMAINS = [
        "sv1.otruyencdn.com",
      ];
      var images = [];
      var imageFallbacks = {};
      var $doc = _$(html);
      $doc.find(".reading-content img").each(function(index) {
  var $img = this;

  // 1. Lấy danh sách URL ứng viên theo thứ tự
  var candidates = [
    $img.attr("data-original"),
    $img.attr("data-src"),
    $img.attr("src"),
    $img.attr("data-cdn")
  ];

  // Tìm URL đầu tiên bắt đầu bằng http
  var src = candidates.find(function(url) {
    return url && url.toLowerCase().trim().indexOf("http") === 0;
  }) || "";

  if (!src) return; // Không có URL hợp lệ thì bỏ qua

  var cleanSrc = src.trim();
  var lower = cleanSrc.toLowerCase();

  // 2. BỘ LỌC QUẢNG CÁO (isAdImage)
  // Lọc data:image, base64...
  if (lower.indexOf("data:") === 0) return;

  // Lọc link không đúng định dạng web
  if (!cleanSrc.match(/^https?:\/\//i) && lower.indexOf("//") !== 0) return;

  // Lọc danh sách Regex Patterns
  var isAd = adPatterns.some(function(pattern) {
    return pattern.test(lower);
  });
  if (isAd) return;

  // Lọc theo tên file (sau dấu / cuối cùng)
  var fileName = lower.split("/").pop();
  var isAdFile = adPatterns.some(function(pattern) {
    return pattern.test(fileName);
  });
  if (isAdFile) return;

  // 3. BỘ LỌC DOMAIN BỊ CHẶN (BLOCKED_DOMAINS)
  var domain = null;
  try {
    domain = new URL(cleanSrc).hostname.toLowerCase();
  } catch (e) {}

  if (domain && BLOCKED_DOMAINS.indexOf(domain) !== -1) {
    console.log("Bỏ qua ảnh thuộc domain bị chặn:", cleanSrc);
    return;
  }

  // 4. Nếu vượt qua tất cả bộ lọc thì lấy
  console.log(index + " - Link hợp lệ: " + cleanSrc);
  var alts = [];
  for (var ci = 0; ci < candidates.length; ci++) {
    var cu = candidates[ci];
    if (!cu || typeof cu !== "string") continue;
    cu = cu.trim();
    if (!/^https?:\/\//i.test(cu) || cu === cleanSrc) continue;
    if (alts.indexOf(cu) === -1) alts.push(cu);
  }
  if (alts.length) imageFallbacks[cleanSrc] = alts;
  images.push(cleanSrc);
});


      var $return = JSON.stringify({
        url: url,
        isEmbed: false,
        images: images,
        imageFallbacks: imageFallbacks,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
           "Block-Ads": "false",
          "Referer": BASEURL
        }     
      });
      //console.log("Return Parse:\n" + $return)
      return $return
    } catch (e) {
      console.log("parseDetailResponse[err]:\n " + e);
      return JSON.stringify({ 
        url: "https://vaxplugin.alokillgtv.workers.dev/blankvd.mp4", 
        mimeType: "video/mp4", 
        isEmbed: false, headers: {}, subtitles: [] 
      });
    }
  }
  
  function parseEmbedResponse(html, url) {
    //console.log(html);
   // log("parseEmbedResponse [url]: " + url); //console.log("parseEmbedResponse [Raw]: " + html);
    try {
      var $return = JSON.stringify({
        url: url,
        isEmbed: false,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Referer": BASEURL,
          "Origin": BASEURL
        },  
      });
      console.log("Return Embed:\n" + $return)
      return $return
    } catch (e) {
      console.log("[Lỗi parseEmbedResponse]", e);
      return JSON.stringify({ 
        url: "https://vaxplugin.alokillgtv.workers.dev/blankvd.mp4", 
        mimeType: "video/mp4", 
        isEmbed: false, headers: {}, subtitles: [] 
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


function getparam(url, param) {
  var escapedparam = param.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  var regex = new RegExp('[?&]' + escapedparam + '=([^&#]*)');
  var match = url.match(regex);
  
  if (match) {
    return decodeURIComponent(match[1]);
  }
  
  return null;
}

 
  function getUrlDetail(slug) {
      try {
          if (!slug) return "";
          if (slug.indexOf('http') === 0) return slug;
          var detailUrl = BASEURL + "/" + slug;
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
  function log(msg) {console.log(msg);}
  
}
// ==== HIDEMENU ====



































































































































































































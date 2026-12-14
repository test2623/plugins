var iddomain = "baotangtruyen";
BASEURL = "https://www.baotangtruyen.vip";
var NEWDOMAIN = false;

function getManifest() {
  try {
    return JSON.stringify({
      "id": "baotangtruyen",
      "name": "BaoTangTruyen [MANGA]",
      "version": "2.2",
      "author": "Alokillgtv",
      "info": "Plugin đọc truyện tranh từ BaoTangTruyen - Kho truyện phong phú",
      "headers": {
        "Referer": BASEURL,
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
      },
      "baseUrl": BASEURL,
      "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/baotangtruyen.png",
      "isEnabled": true,
      "isAdult": false,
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
  // Giữ nguyên logic lấy domain động nếu cần
  if (typeof httpRequest === "function") {
    var res = httpRequest("https://vaxplugin.alokillgtv.workers.dev/jsonStore/domain.json?debug=9780752&time=2323", {
      method: "POST"
    });
    if (res && res.isSuccessful) {
      var resobj = JSON.parse(res.body);
      if (resobj[iddomain]) {
        BASEURL = resobj[iddomain].new;
      } else {
        BASEURL = "https://www.baotangtruyen.vip";
      }
    } else {
      BASEURL = "https://www.baotangtruyen.vip";
    }
  } else {
    BASEURL = "https://www.baotangtruyen.vip";
  }
} else {
  BASEURL = "https://www.baotangtruyen.vip";
  console.log("BASEURL " + BASEURL);
}

// ===== DANH MỤC TRANG CHỦ =====
function getHomeSections() {
  return JSON.stringify([
    { "slug": "/", "title": "Mới Cập Nhật", "type": "Horizontal" },
    { "slug": "/tim-truyen?status=-1&sort=11", "title": "Top Tháng", "type": "Horizontal" },
    { "slug": "/tim-truyen?status=-1&sort=12", "title": "Top Tuần", "type": "Horizontal" },
    { "slug": "/tim-truyen?status=-1&sort=13", "title": "Top Ngày", "type": "Grid" },
    { "slug": "/tim-truyen?status=2&sort=30", "title": "Truyện Full", "type": "Horizontal" }
  ]);
}

// ===== DANH SÁCH THỂ LOẠI (Lấy từ menu HTML) =====
function getLISTmenu() {
  try {
    return `[
      {"link":"/tim-truyen/action","name":"Action"},
      {"link":"/tim-truyen/adventure","name":"Adventure"},
      {"link":"/tim-truyen/anime","name":"Anime"},
      {"link":"/tim-truyen/chuyen-sinh","name":"Chuyển Sinh"},
      {"link":"/tim-truyen/co-dai","name":"Cổ Đại"},
      {"link":"/tim-truyen/comedy","name":"Comedy"},
      {"link":"/tim-truyen/comic","name":"Comic"},
      {"link":"/tim-truyen/cooking","name":"Cooking"},
      {"link":"/tim-truyen/dam-my","name":"Đam Mỹ"},
      {"link":"/tim-truyen/doujinshi","name":"Doujinshi"},
      {"link":"/tim-truyen/drama","name":"Drama"},
      {"link":"/tim-truyen/ecchi","name":"Ecchi"},
      {"link":"/tim-truyen/fantasy","name":"Fantasy"},
      {"link":"/tim-truyen/gender-bender","name":"Gender Bender"},
      {"link":"/tim-truyen/harem","name":"Harem"},
      {"link":"/tim-truyen/historical","name":"Historical"},
      {"link":"/tim-truyen/horror","name":"Horror"},
      {"link":"/tim-truyen/josei","name":"Josei"},
      {"link":"/tim-truyen/live-action","name":"Live action"},
      {"link":"/tim-truyen/manga","name":"Manga"},
      {"link":"/tim-truyen/manhua","name":"Manhua"},
      {"link":"/tim-truyen/manhwa","name":"Manhwa"},
      {"link":"/tim-truyen/martial-arts","name":"Martial Arts"},
      {"link":"/tim-truyen/mature","name":"Mature"},
      {"link":"/tim-truyen/mecha","name":"Mecha"},
      {"link":"/tim-truyen/mystery","name":"Mystery"},
      {"link":"/tim-truyen/ngon-tinh","name":"Ngôn Tình"},
      {"link":"/tim-truyen/one-shot","name":"One shot"},
      {"link":"/tim-truyen/psychological","name":"Psychological"},
      {"link":"/tim-truyen/romance","name":"Romance"},
      {"link":"/tim-truyen/school-life","name":"School Life"},
      {"link":"/tim-truyen/sci-fi","name":"Sci-fi"},
      {"link":"/tim-truyen/seinen","name":"Seinen"},
      {"link":"/tim-truyen/shoujo","name":"Shoujo"},
      {"link":"/tim-truyen/shoujo-ai","name":"Shoujo Ai"},
      {"link":"/tim-truyen/shounen","name":"Shounen"},
      {"link":"/tim-truyen/shounen-ai","name":"Shounen Ai"},
      {"link":"/tim-truyen/slice-of-life","name":"Slice of Life"},
      {"link":"/tim-truyen/smut","name":"Smut"},
      {"link":"/tim-truyen/soft-yaoi","name":"Soft Yaoi"},
      {"link":"/tim-truyen/soft-yuri","name":"Soft Yuri"},
      {"link":"/tim-truyen/sports","name":"Sports"},
      {"link":"/tim-truyen/supernatural","name":"Supernatural"},
      {"link":"/tim-truyen/thieu-nhi","name":"Thiếu Nhi"},
      {"link":"/tim-truyen/tragedy","name":"Tragedy"},
      {"link":"/tim-truyen/trinh-tham","name":"Trinh Thám"},
      {"link":"/tim-truyen/truong-thanh","name":"Adult"},
      {"link":"/tim-truyen/truyen-mau","name":"Truyện Màu"},
      {"link":"/tim-truyen/truyen-scan","name":"Truyện scan"},
      {"link":"/tim-truyen/webtoon","name":"Webtoon"},
      {"link":"/tim-truyen/xuyen-khong","name":"Xuyên Không"}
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
      } catch (e) { log("getUrlList():\n" + e) }
    }
    var resultUrl = BASEURL + (path.indexOf("/") === 0 ? "" : "/") + path;

    // Thêm tham số page nếu page > 1
    if (page > 1) {
      if (resultUrl.indexOf("?") > -1) {
        // Nếu đã có dấu ?, thêm &page=
        resultUrl += "&page=" + page;
      } else {
        // Nếu chưa có ?, thêm ?page=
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
      } catch (e) { log("getUrlSearch parse err:" + e) }
    }
    var encodedKeyword = encodeURIComponent(keyword || "");
    var resultUrl = BASEURL + "/tim-truyen?keyword=" + encodedKeyword;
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

function parseListResponse(html, url) {
  console.log("Listurl\n" + url)
  try {
    var $doc = _$(html);
    var items = [];

    $doc.find(".items .item").each(function() {
      var link = this.find(".image a").attr("href");
      if (link && link.indexOf("http") === -1) link = BASEURL + link;

      var title = this.find("figcaption h3 a").text().trim();
      if (!title) title = this.find(".image a img").attr("alt") || "";

      var img = this.find(".image img").attr("data-original");
      if (!img) img = this.find(".image img").attr("src");
      if (img && img.indexOf("http") === -1) img = BASEURL + img;
      if (img && img.indexOf("loading") > -1) img = "";

      var proxy = "";
      var poster = img
      if(proxy){
          proxy = "https://proxyimg.alokillgtv.workers.dev/?referer=" + BASEURL + "&url=";
     
        poster = proxy + encodeURIComponent(img);
      }
      var background = poster;

      var latestChap = "";
      var firstChapter = this.find(".chapter:first a").text();
      var view = this.find(".view .fa-eye").parent().text().trim().split(/\s+/) || "";
      if(view && view[0]){
          view = "👁️ " + view[0];
      }
      var lang = this.find(".time").text();
      if (title && poster) {
        items.push({
          "id": link || "",
          "title": title || "",
          "quality": firstChapter || "",
          "episode_current": view || "",
          "posterUrl": poster || "",
          "backdropUrl": background || "",
          "year": "",
          "lang": lang
        });
      }
    });

    var totalPages = 1;
    var pagination = $doc.find(".pagination");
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
        "totalPages": 99999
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

function parseValue(item) {
    // Lấy chuỗi name từ item (xử lý được cả khi truyền Object {name: ...} hoặc chuỗi)
    const str = typeof item === 'object' && item !== null ? String(item.name || '') : String(item);

    // Tìm tất cả các chuỗi số
    const matches = str.match(/\d+/g);

    // Nếu không chứa số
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
function parseMovieDetail(html, url) {
  try {
    var $doc = _$(html);
    var id = url;

    var title = $doc.find("h1.title-detail").text().trim();
    if (!title) title = $doc.find("h1").text().trim();

    var img = $doc.find(".col-image img").attr("src");
    if (!img) img = $doc.find(".detail-info img").attr("src");
    if (img && img.indexOf("http") === -1) img = BASEURL + img;
    var proxy = "https://proxyimg.alokillgtv.workers.dev/?referer=" + BASEURL + "&url=";
    var posterUrl = proxy + encodeURIComponent(img);
    var backdropUrl = posterUrl;

    var description = $doc.find(".detail-content .summary").text().trim();
    if (!description) description = $doc.find(".summary").text().trim();

    var author = "";
    $doc.find(".list-info .author .col-xs-8").each(function() {
      author = this.text().trim();
    });
    if (!author) author = "Đang cập nhật";

    var status = "";
    $doc.find(".list-info .status .col-xs-8").each(function() {
      status = this.text().trim();
    });
    if (!status) status = "Đang tiến hành";

    var category = "";
    $doc.find(".kind:content('Thể|loại')").find("a").each(function() {
      category += (category ? ", " : "") + "[" + this.text() + "](" + this.attr("href") + ")";
    });

      
      
    var list_array = [];
    $doc.find("#nt_listchapter .list-chapter nav ul li.row").each(function() {
      var link = this.find(".chapter a").attr("href");
      if (link && link.indexOf("http") === -1) link = BASEURL + link;
      var name = this.find(".chapter a").text().trim();
      if (link && name) {
        list_array.push({ url: link, name: name });
      }
    });
    if (list_array.length === 0) {
      $doc.find(".list-chapter nav ul li a").each(function() {
        var link = this.attr("href");
        if (link && link.indexOf("http") === -1) link = BASEURL + link;
        var name = this.text().trim();
        if (link && name) {
          list_array.push({ url: link, name: name });
        }
      });
    }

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
    var element = encodeURIComponent(".reading-detail a, #images_container img, .chapter-content img, .page-chapter img, .reading-content img");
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

//var url = "https://novahd.cc/api/show/1413"
//var url = "http://vkey.vn/novahd/api/show/1413"
// https://novahd.cc/api/shows/1413
//var html = sourceHTML;
//JSON.parse(parseMovieDetail(sourceHTML, url))
// ===== HÀM TẠO KHỐI CHI TIẾT PHIM END ======

// ===== HÀM TẠO XỬ LÝ STREAM PHIM BEGIN ======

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
      $doc.find(".reading-detail a, #images_container img, .chapter-content img, .page-chapter img, .reading-content img").each(function(index) {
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









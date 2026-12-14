var iddomain = "foxtruyen";
BASEURL = "https://foxtruyen2.com";
var NEWDOMAIN = false; // Có thể bật lên nếu muốn lấy domain động

function getManifest() {
  try {
    return JSON.stringify({
      "id": "foxtruyen",
      "name": "FoxTruyen [MANGA]",
      "version": "2.2",
      "author": "Alokillgtv",
      "info": "Plugin cho FoxTruyen - Đọc truyện tranh, truyện chữ",
      "headers": {
        "Referer": BASEURL,
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
      },
      "baseUrl": BASEURL,
      "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/foxtruyen.png", // Bạn có thể thay icon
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

// ===== DANH MỤC TRANG CHỦ =====
function getHomeSections() {
  return JSON.stringify([
    { "slug": "/truyen-hoan-thanh.html", "title": "Truyện Full", "type": "Horizontal" },
    { "slug": "/top-tuan.html", "title": "Top Tuần", "type": "Horizontal" },
    { "slug": "/top-thang.html", "title": "Top Tháng", "type": "Horizontal" },
    { "slug": "/truyen-moi-cap-nhat.html", "title": "Mới Cập Nhật", "type": "Horizontal" },
  ]);
}

// ===== DANH SÁCH THỂ LOẠI (Lấy từ menu HTML) =====
function getLISTmenu() {
  try {
    return `[
      {"link":"/the-loai/action-37.html","name":"Action"},
      {"link":"/the-loai/adventure-38.html","name":"Adventure"},
      {"link":"/the-loai/anime-39.html","name":"Anime"},
      {"link":"/the-loai/co-dai-40.html","name":"Cổ Đại"},
      {"link":"/the-loai/comedy-41.html","name":"Comedy"},
      {"link":"/the-loai/comic-42.html","name":"Comic"},
      {"link":"/the-loai/detective-43.html","name":"Detective"},
      {"link":"/the-loai/doujinshi-44.html","name":"Doujinshi"},
      {"link":"/the-loai/drama-45.html","name":"Drama"},
      {"link":"/the-loai/fantasy-46.html","name":"Fantasy"},
      {"link":"/the-loai/gender-bender-47.html","name":"Gender Bender"},
      {"link":"/the-loai/historical-48.html","name":"Historical"},
      {"link":"/the-loai/horror-49.html","name":"Horror"},
      {"link":"/the-loai/huyen-huyen-50.html","name":"Huyền Huyễn"},
      {"link":"/the-loai/isekai-51.html","name":"Isekai"},
      {"link":"/the-loai/josei-52.html","name":"Josei"},
      {"link":"/the-loai/magic-53.html","name":"Magic"},
      {"link":"/the-loai/manga-81.html","name":"Manga"},
      {"link":"/the-loai/manhua-54.html","name":"Manhua"},
      {"link":"/the-loai/manhwa-55.html","name":"Manhwa"},
      {"link":"/the-loai/martial-arts-56.html","name":"Martial Arts"},
      {"link":"/the-loai/mystery-57.html","name":"Mystery"},
      {"link":"/the-loai/ngon-tinh-58.html","name":"Ngôn Tình"},
      {"link":"/the-loai/one-shot-59.html","name":"One shot"},
      {"link":"/the-loai/psychological-60.html","name":"Psychological"},
      {"link":"/the-loai/romance-61.html","name":"Romance"},
      {"link":"/the-loai/school-life-62.html","name":"School Life"},
      {"link":"/the-loai/sci-fi-63.html","name":"Sci-fi"},
      {"link":"/the-loai/seinen-64.html","name":"Seinen"},
      {"link":"/the-loai/shoujo-65.html","name":"Shoujo"},
      {"link":"/the-loai/shoujo-ai-66.html","name":"Shoujo Ai"},
      {"link":"/the-loai/shounen-67.html","name":"Shounen"},
      {"link":"/the-loai/shounen-ai-68.html","name":"Shounen Ai"},
      {"link":"/the-loai/slice-of-life-69.html","name":"Slice of life"},
      {"link":"/the-loai/sports-70.html","name":"Sports"},
      {"link":"/the-loai/supernatural-71.html","name":"Supernatural"},
      {"link":"/the-loai/tragedy-72.html","name":"Tragedy"},
      {"link":"/the-loai/truyen-mau-73.html","name":"Truyện Màu"},
      {"link":"/the-loai/webtoon-74.html","name":"Webtoon"},
      {"link":"/the-loai/xuyen-khong-75.html","name":"Xuyên Không"},
      {"link":"/the-loai/yuri-76.html","name":"Yuri"}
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

    // Kiểm tra nếu slug đã có tham số ? thì thêm &page=, ngược lại thêm ?page=
    if (page > 1) {
      if (resultUrl.indexOf("?") > -1) {
        resultUrl += "&page=" + page;
      } else {
        // Nếu path kết thúc bằng .html, ta chèn /trang-{page}.html trước
        if (resultUrl.endsWith(".html")) {
          // Ví dụ: /truyen-moi-cap-nhat.html -> /truyen-moi-cap-nhat/trang-2.html
          resultUrl = resultUrl.replace(/\.html$/, "") + "/trang-" + page + ".html";
        } else {
          resultUrl += "?page=" + page;
        }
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
    var resultUrl = BASEURL + "/tim-kiem.html?q=" + encodedKeyword;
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
  try {
    var $doc = _$(html);
    var items = [];
    // Trang chủ và các danh sách dùng .list_item_home .item_home
    // Trang thể loại có thể dùng .list_grid .item_home hoặc tương tự, nhưng ta dùng chung selector
    $doc.find(".list_item_home .item_home, .list_grid .item_home, .row .item_home").each(function () {
      var link = this.find("a.thumbblock").attr("href");
      if (!link) link = this.find("a.book_name").attr("href");
      if (link && link.indexOf("http") === -1) link = BASEURL + link;

      var title = this.find("a.book_name").text().trim();
      if (!title) title = this.find("a.thumbblock img").attr("alt") || "";

      var img = this.find("a.thumbblock img").attr("data-src");
      if (!img) img = this.find("a.thumbblock img").attr("src");
      if (img && img.indexOf("http") === -1) img = BASEURL + img;
      // Nếu ảnh là loading thì bỏ qua
      if (img && img.indexOf("loading.jpg") > -1) img = "";
      var proxy = "";
      var poster = img
      if(proxy){
          proxy = "https://proxyimg.alokillgtv.workers.dev/?referer=" + BASEURL + "&url=";
     
        poster = proxy + encodeURIComponent(img);
      }
      var background = poster;

      // Lấy chương mới nhất
      var latestChap = "";
      var chapLink = this.find("a.fs14.cl99").attr("href");
      if (chapLink) {
        var chapText = this.find("a.fs14.cl99").text().trim();
        latestChap = chapText;
      }

      // Lấy số sao (nếu có)
      var rating = this.find(".time-ago").text() || "";

      if (title && poster) {
        items.push({
          "id": link || "",
          "title": title || "",
          "quality": latestChap || "",
          "episode_current": "" || "",
          "posterUrl": poster || "",
          "backdropUrl": background || "",
          "year": "",
          "lang": rating
        });
      }
    });

    // Xác định phân trang
    var totalPages = 1;
    var lastPageLink = $doc.find(".pagination li:last-child a").attr("href");
    if (lastPageLink) {
      var match = lastPageLink.match(/trang-(\d+)\.html/);
      if (match) totalPages = parseInt(match[1]);
    }
    // Trường hợp không có phân trang rõ ràng, giữ nguyên 1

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
function formatToCompactNumber(text) {
    const regex = /(\d{1,3}(?:[.,]\d{3})+|\d{4,})/g;

    return text.replace(regex, (match) => {
        const cleanNum = match.replace(/[.,]/g, '');
        const num = parseFloat(cleanNum);
        const len = cleanNum.length;

        // Hàng triệu (>= 7 chữ số)
        if (len >= 7) {
            const millions = num / 1_000_000;
            return `${parseFloat(millions.toFixed(2))} Tr`;
        }

        // Hàng nghìn (4 đến 6 chữ số)
        if (len >= 4) {
            const thousands = num / 1_000;
            return `${parseFloat(thousands.toFixed(2))}K`;
        }

        return match;
    });
}


function parseRelativeToYear(timeStr) {
    const match = timeStr.match(/^(\d+)\s*(năm|tháng|tuần|ngày|giờ|phút)\s*trước$/i);
    if (!match) return null;

    const value = parseInt(match[1], 10);
    const unit = match[2].toLowerCase();

    const now = new Date();

    switch (unit) {
        case 'năm':
            now.setFullYear(now.getFullYear() - value);
            break;
        case 'tháng':
            now.setMonth(now.getMonth() - value);
            break;
        case 'tuần':
            now.setDate(now.getDate() - (value * 7));
            break;
        case 'ngày':
            now.setDate(now.getDate() - value);
            break;
        case 'giờ':
            now.setHours(now.getHours() - value);
            break;
        case 'phút':
            now.setMinutes(now.getMinutes() - value);
            break;
    }

    return now.getFullYear();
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
// ===== PARSE CHI TIẾT TRUYỆN =====
function parseMovieDetail(html, url) {
  try {
    var $doc = _$(html);
    var id = url;

    // 1. Tiêu đề
    var title = $doc.find("h1.fx-info__title").text().trim();
    if (!title) title = $doc.find("h1").text().trim();

    // 2. Ảnh bìa
    var img = $doc.find(".fx-cover__img").attr("src");
    if (!img) img = $doc.find(".thumbblock img").attr("src");
    if (img && img.indexOf("http") === -1) img = BASEURL + img;
    var proxy = "https://proxyimg.alokillgtv.workers.dev/?referer=" + BASEURL + "&url=";
    var posterUrl = proxy + encodeURIComponent(img);
    var backdropUrl = posterUrl;

    // 3. Mô tả
    var description = $doc.find(".fx-synopsis__text").text().trim();
    if (!description) description = $doc.find(".desc-text, .content").text().trim();

    // 4. Tác giả
    var author = "";
    $doc.find(".fx-meta__row").each(function() {
      var label = this.find(".fx-meta__label").text().trim();
      if (label.indexOf("Tác giả") > -1) {
        author = this.find(".fx-meta__val a").text().trim();
        if (!author) author = this.find(".fx-meta__val").text().trim();
      }
    });

    // 5. Trạng thái
    var status = $doc.find(".fx-status").text().trim();
    if (!status) {
      // fallback
      $doc.find(".info-item, .list-info p").each(function() {
        var txt = this.text().trim();
        if (txt.indexOf("Trạng thái") > -1 || txt.indexOf("Status") > -1) {
          status = txt.replace(/Trạng thái|Status/gi, "").trim();
        }
      });
    }
    var category = "";
    $doc.find(".fx-genres a").each(function() {
      category += (category ? ", " : "") + "[" + this.text() + "](" + this.attr("href") + ")";
    });

    // 7. Danh sách chương
    var list_array = [];
    $doc.find(".fx-chap-list a").each(function() {
      var link = this.attr("href");
      if (link && link.indexOf("http") === -1) link = BASEURL + link;
      var name = this.text().trim();
      if (link && name) {
        list_array.push({ url: link, name: name });
      }
    });
    // Nếu không tìm thấy bằng selector trên, thử tìm tất cả a có href chứa -chap-
    if (list_array.length === 0) {
      $doc.find("a[href*='-chap-']").each(function() {
        var link = $(this).attr("href");
        if (link && link.indexOf("http") === -1) link = BASEURL + link;
        var name = $(this).text().trim();
        if (link && name) {
          list_array.push({ url: link, name: name });
        }
      });
    }

    // Sắp xếp chapter (tăng dần)
    list_array.sort((a, b) => {
      const valA = parseValue(a);
      const valB = parseValue(b);
      if (!valA.hasNum && !valB.hasNum) return valA.rawName.localeCompare(valB.rawName);
      if (!valA.hasNum) return -1;
      if (!valB.hasNum) return 1;
      if (valA.mainNum !== valB.mainNum) return valA.mainNum - valB.mainNum;
      return valA.subNum - valB.subNum;
    });

    // Mã hóa danh sách chapter gửi lên Worker
    var list_encode = BASE64.encode(JSON.stringify(list_array));
    var slug = encodeURIComponent(url);
    var target = "all";
    var element = encodeURIComponent(".content_detail img,#images_container img, .chapter-content img, .page-chapter img, .reading-content img");
    var namechapter = encodeURIComponent(title);
    var domain = encodeURIComponent(BASEURL);
    var tester = "&status=false";
    
    var servers = [];
    var episodes = [];
    for (var i = 0; i < list_array.length; i++) {
      var startchapter = i;
      var linkStream = `https://manga.alokillgtv.workers.dev/?target=${target}&namechapter=${namechapter}&maxchapter=${list_array.length}&slug=${slug}&startchapter=${startchapter}&domain=${domain}&element=${element}${tester}`;
      var chapName = list_array[i].name;
      var chapNumber = i + 1;
      var matchNum = chapName.match(/\d+/);
      if (matchNum) chapNumber = matchNum[0];
      episodes.push({
        id: list_array[i].url,
        name: chapName,
        slug: chapName
      });
    }

    servers.push({
      name: "Đọc Truyện",
      episodes: episodes
    });

    var $return = JSON.stringify({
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
    log("parseMovieDetail OK");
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

// ===== XỬ LÝ STREAM ===== (giữ nguyên từ plugin cũ)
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
      $doc.find(".content_detail img,#images_container img, .chapter-content img, .page-chapter img, .reading-content img").each(function(index) {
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
  try {
    return JSON.stringify({
      url: url,
      isEmbed: false,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": BASEURL,
        "Origin": BASEURL
      }
    });
  } catch (e) {
    log("[Lỗi parseEmbedResponse]", e);
    return JSON.stringify({ url: "https://vaxplugin.alokillgtv.workers.dev/blankvd.mp4", mimeType: "video/mp4", isEmbed: false, headers: {}, subtitles: [] });
  }
}



// ===== CÁC HÀM HỖ TRỢ KHÁC (giữ nguyên) =====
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

var iddomain = "truyenvn";
BASEURL = "https://truyenvn.onl";
var NEWDOMAIN = false;

var popup_html = "";

function getManifest() {
  try {
    return JSON.stringify({
      "id": "truyenvn",
      "name": "TruyenVN [XMANGA]",
      "version": "2.2",
      "author": "Alokillgtv",
      "info": "Đọc truyện tranh online miễn phí tại TruyenVN",
      "baseUrl": BASEURL,
      "imageReferer": "https://truyenvn.onl",
      "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/truyenvn.png",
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
        BASEURL = "https://truyenvn.onl";
      }
    } else {
      BASEURL = "https://truyenvn.onl";
    }
  } else {
    BASEURL = "https://truyenvn.onl";
  }
} else {
  BASEURL = "https://truyenvn.onl";
  console.log("BASEURL " + BASEURL);
}

// ===== DANH MỤC TRANG CHỦ =====
function getHomeSections() {
  return JSON.stringify([
    { "slug": "/truyen-tranh", "title": "Truyện Mới", "type": "Grid" }
  ]);
}

// ===== DANH SÁCH THỂ LOẠI (Hardcode từ menu) =====
function getLISTmenu() {
  try {
    return `[
      {"link":"/the-loai/18","name":"18+"},
      {"link":"/the-loai/action","name":"Action"},
      {"link":"/the-loai/adult","name":"Adult"},
      {"link":"/the-loai/adventure","name":"Adventure"},
      {"link":"/the-loai/anime","name":"Anime"},
      {"link":"/the-loai/chuyen-sinh","name":"Chuyển Sinh"},
      {"link":"/the-loai/comedy","name":"Comedy"},
      {"link":"/the-loai/comic","name":"Comic"},
      {"link":"/the-loai/dam-my","name":"Đam Mỹ"},
      {"link":"/the-loai/doujinshi","name":"Doujinshi"},
      {"link":"/the-loai/drama","name":"Drama"},
      {"link":"/the-loai/ecchi","name":"Ecchi"},
      {"link":"/the-loai/fantasy","name":"Fantasy"},
      {"link":"/the-loai/game","name":"Game"},
      {"link":"/the-loai/harem","name":"Harem"},
      {"link":"/the-loai/hentai","name":"Hentai"},
      {"link":"/the-loai/hien-dai","name":"Hiện Đại"},
      {"link":"/the-loai/historical","name":"Historical"},
      {"link":"/the-loai/hoc-duong","name":"Học Đường"},
      {"link":"/the-loai/horror","name":"Horror"},
      {"link":"/the-loai/huyen-huyen","name":"Huyền Huyễn"},
      {"link":"/the-loai/isekai","name":"Isekai"},
      {"link":"/the-loai/josei","name":"Josei"},
      {"link":"/the-loai/kinh-di","name":"Kinh Dị"},
      {"link":"/the-loai/lang-man","name":"Lãng Mạn"},
      {"link":"/the-loai/manga","name":"Manga"},
      {"link":"/the-loai/manhua","name":"Manhua"},
      {"link":"/the-loai/manhwa","name":"Manhwa"},
      {"link":"/the-loai/martial-arts","name":"Martial Arts"},
      {"link":"/the-loai/mature","name":"Mature"},
      {"link":"/the-loai/mecha","name":"Mecha"},
      {"link":"/the-loai/mystery","name":"Mystery"},
      {"link":"/the-loai/ngon-tinh","name":"Ngôn Tình"},
      {"link":"/the-loai/one-shot","name":"One shot"},
      {"link":"/the-loai/psychological","name":"Psychological"},
      {"link":"/the-loai/r-18","name":"R. 18"},
      {"link":"/the-loai/romance","name":"Romance"},
      {"link":"/the-loai/school-life","name":"School Life"},
      {"link":"/the-loai/sci-fi","name":"Sci-fi"},
      {"link":"/the-loai/seinen","name":"Seinen"},
      {"link":"/the-loai/shoujo","name":"Shoujo"},
      {"link":"/the-loai/shoujo-ai","name":"Shoujo Ai"},
      {"link":"/the-loai/shounen","name":"Shounen"},
      {"link":"/the-loai/shounen-ai","name":"Shounen Ai"},
      {"link":"/the-loai/slice-of-life","name":"Slice of Life"},
      {"link":"/the-loai/smut","name":"Smut"},
      {"link":"/the-loai/supernatural","name":"Supernatural"},
      {"link":"/the-loai/tinh-cam","name":"Tình Cảm"},
      {"link":"/the-loai/tragedy","name":"Tragedy"},
      {"link":"/the-loai/truyen-tranh-18","name":"Truyện tranh 18+"},
      {"link":"/the-loai/tu-tien","name":"Tu Tiên"},
      {"link":"/the-loai/webtoon","name":"Webtoon"},
      {"link":"/the-loai/xuyen-khong","name":"Xuyên Không"},
      {"link":"/the-loai/yaoi","name":"Yaoi"},
      {"link":"/the-loai/yuri","name":"Yuri"}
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
      } catch (e) { log("getUrlSearch parse err:" + e) }
    }
    var encodedKeyword = encodeURIComponent(keyword || "");
    var resultUrl = BASEURL + "/tim-kiem?search=" + encodedKeyword;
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
  console.log("Listurl\n" + url)
  try {
    var $doc = _$(html);
    var items = [];

    // Lấy tất cả item trong các hàng .row-eq-height (có thể có nhiều .page-listing-item)
    $doc.find(".page-listing-item .row-eq-height .col-6.col-md-2, .c-tabs-item__content").each(function() {
      var el = this;

      // Lấy link truyện
      var link = el.find("a").attr("href");
      if (link && link.indexOf("http") === -1) link = BASEURL + link;

      // Lấy tiêu đề
      var title = el.find("a").text().trim();
      if (!title) title = el.find("img").attr("alt") || "";

      // Lấy ảnh
      var img = el.find("img").attr("src");
      if (img && img.indexOf("http") === -1) img = BASEURL + img;
      if (img && img.indexOf("default") > -1) img = "";

      var proxy = "1"
      var poster = img;
      if (proxy) {
        proxy = "https://proxyimg.alokillgtv04.workers.dev/?fetch=true&url=";
        // https://proxyimg.alokillgtv04.workers.dev/?fetch=true&url=https://images.fsharetv.co/vrbxgmbnxj.jpg
        poster = proxy + encodeURIComponent(img);
      }


      
      // Lấy chapter mới nhất
      var firstChapter = el.find(".list-chapter .chapter-item:first a,.chapter").text().trim();
      // Lấy thời gian
      var time = el.find(".list-chapter .chapter-item:first .post-on").text().trim();

      if (title && poster) {
        items.push({
          "id": link || "",
          "title": title || "",
          "quality": firstChapter || "",
          "episode_current": "",
          "posterUrl": poster || "",
          "backdropUrl": poster || "",
          "year": "",
          "lang": time || ""
        });
      }
    });

    // Phân trang: lấy từ navigation-ajax hoặc pagination
    var totalPages = 1;
    var nextLink = $doc.find(".navigation-ajax a.load-ajax").attr("href");
    if (nextLink) {
      var match = nextLink.match(/[?&]page=(\d+)/);
      if (match) totalPages = parseInt(match[1]);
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

function getChapterList(storyUrl) {
    // 1. GET trang chi tiết truyện
    var htmlRes = httpRequest(storyUrl, {
        method: "GET",
        headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
    });

    if (!htmlRes || !htmlRes.body) {
        console.log("Lỗi: Không thể tải trang HTML");
        return null;
    }

    var htmlText = htmlRes.body;

    // 2. Bóc tách CSRF Token từ meta tag
    var tokenMatch = htmlText.match(/<meta\s+name=["']csrf-token["']\s+content=["']([^"']+)["']/i);
    var csrfToken = tokenMatch ? tokenMatch[1] : "";

    // 3. Bóc tách Story ID
    var storyIdMatch = htmlText.match(/dataStory\s*=\s*\{[^}]*["']story_id["']\s*:\s*["']?(\d+)["']?/i);
    var storyId = storyIdMatch ? storyIdMatch[1] : "";

    if (!csrfToken || !storyId) {
        console.log("Lỗi: Không tìm thấy CSRF Token hoặc Story ID trong HTML");
        return null;
    }

    // 4. LẤY COOKIE TỪ RESPONSE GET (Rất quan trọng để tránh lỗi CSRF token mismatch)
    // Tùy môi trường client/app của bạn, Cookie thường nằm trong headers["set-cookie"] hoặc response.headers
    var cookieHeader = "";
    if (htmlRes.headers) {
        var setCookie = htmlRes.headers["set-cookie"] || htmlRes.headers["Set-Cookie"];
        if (Array.isArray(setCookie)) {
            cookieHeader = setCookie.map(c => c.split(';')[0]).join('; ');
        } else if (setCookie) {
            cookieHeader = setCookie.split(';')[0];
        }
    }

    console.log(`-> Token: ${csrfToken} | Story ID: ${storyId}`);
    console.log(`-> Cookie thu được: ${cookieHeader}`);

    // 5. Gửi request POST kèm Header Cookie
    var headers = {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "X-Requested-With": "XMLHttpRequest",
        "X-CSRF-TOKEN": csrfToken, // Bổ sung thêm header này nếu server Laravel yêu cầu
        "Referer": storyUrl
    };

    // Nếu bắt được Cookie thì đính kèm vào Header
    if (cookieHeader) {
        headers["Cookie"] = cookieHeader;
    }

    var apiRes = httpRequest("https://truyenvn.onl/webapi/stories/list-chapter", {
        method: "POST",
        headers: headers,
        body: `story_id=${encodeURIComponent(storyId)}&_token=${encodeURIComponent(csrfToken)}&routeName=story.detail`
    });

    return apiRes ? apiRes.body : null;
}

// ===== PARSE CHI TIẾT TRUYỆN =====
function parseMovieDetail(html, url) {
  try {
    var $doc = _$(html);
    var id = url;

    // 1. Tiêu đề
    var title = $doc.find(".post-title h1").text().trim();
    if (!title) title = $doc.find("h1").text().trim();

    // 2. Ảnh bìa
    var img = $doc.find(".summary_image img").attr("src");
    if (img && img.indexOf("http") === -1) img = BASEURL + img;
    var proxy = "https://proxyimg.alokillgtv04.workers.dev/?fetch=true&url=";
    var posterUrl = proxy + encodeURIComponent(img);
   // posterUrl = img;
    var backdropUrl = posterUrl;

    // 3. Mô tả
    var description = $doc.find(".summary__content p").text().trim();
    if (!description) description = $doc.find(".description-summary .summary__content").text().trim();

    // 4. Tác giả - không có trong trang, để trống
    var author = "Đang cập nhật";

    // 5. Trạng thái
    var status = "";
    $doc.find(".post-status .post-content_item").each(function() {
      var heading = this.find(".summary-heading h5").text().trim();
      if (heading.indexOf("Tình trạng") > -1) {
        status = this.find(".summary-content").text().trim();
      }
    });
    if (!status) status = "Đang tiến hành";

    // 6. Thể loại
    var category = "";
    $doc.find(".genres-content a").each(function() {
      var cat = this.text().trim();
      if (cat) category += (category ? ", " : "") + "[" + cat + "](" + this.attr("href") + ")";
    });

    // 7. Danh sách chương
    var list_array = [];
    // Lấy từ ul#list_chapter - trang có thể load động nên selector này có thể rỗng, nhưng ta vẫn dùng
   var chaplis = getChapterList(url);
    console.log(chaplis)
    var $boxlist = "";
    if(chaplis.indexOf("html") > -1){
        var obj = JSON.parse(chaplis);
        var htmlobj = obj.data.html;
       $boxlist = _$(htmlobj);
    }
    $boxlist.find("a").each(function() {
      var link = this.attr("href");
      if (link && link.indexOf("http") === -1) link = BASEURL + link;
      var name = this.text().trim();
      if (link && name) {
        list_array.push({ url: link, name: name });
      }
    });
    // Fallback: nếu không có, lấy từ các li trong .listing-chapters_wrap
    if (list_array.length === 0) {
      $doc.find("#list_chapter a").each(function() {
        var link = this.attr("href");
        if (link && link.indexOf("http") === -1) link = BASEURL + link;
        var name = this.text().trim();
        if (link && name) {
          list_array.push({ url: link, name: name });
        }
      });
    }

    // Sắp xếp chapter (tăng dần)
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
    var target = "truyenvn";
    // Selector ảnh trong chapter: thường là .reading-content img, .chapter-content img
    var element = encodeURIComponent(".reading-content img, .chapter-content img, .page-chapter img, #images_container img");
    var namechapter = encodeURIComponent(title);
    var domain = encodeURIComponent(BASEURL);
    var tester = "&status=false";
    var onproxy = "&proxy=true";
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

// ===== HÀM HỖ TRỢ PARSE VALUE (Sắp xếp chapter) =====
function parseValue(item) {
  var str = typeof item === 'object' && item !== null ? String(item.name || '') : String(item);
  var matches = str.match(/\d+/g);
  if (!matches) {
    return { hasNum: false, mainNum: 0, subNum: 0, rawName: str };
  }
  return {
    hasNum: true,
    mainNum: Number(matches[0]) || 0,
    subNum: Number(matches[1]) || 0,
    rawName: str
  };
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
      $doc.find(".reading-content img, .chapter-content img, .page-chapter img, #images_container img").each(function(index) {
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

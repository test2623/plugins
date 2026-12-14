var iddomain = "hangtruyen";
BASEURL = "https://hangtruyen.online";
BASELINK = BASEURL;
REFERER = BASELINK + "/";
var popup_html = "";
console.log("BASEURL " + BASEURL);

function getManifest() {
  try{
    return JSON.stringify({
      "id": "hangtruyen",
      "name": "HangTruyen [MANGA]",
      "version": "1.1",
      "author": "Alokillgtv",
      "info": "",
      "imageReferer": "https://hangtruyen.online/",
      "headers": {
        "referer": "https://hangtruyen.online/",
        "origin": "https://hangtruyen.online",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
      },
      "baseUrl": BASEURL,
      "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/hangtruyen.png",
      "isEnabled": true,
      "isAdult": false,
      "adblock": false,
      "orientation": "auto",
      "type": "MANGA",
      "subtitleCat": false
    });
  }
  catch(e){
    // VERTICAL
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

// ===== HÀM MENU LIST BEGIN ======
function decodeHTMLtext(str) {
  try {
    if (!str) return "";
    const entities = {
      '&amp;': '&',
      '&lt;': '<',
      '&gt;': '>',
      '&quot;': '"',
      '&apos;': "'",
      '&nbsp;': ' '
    };
    return str.replace(/&#(\d+);|&#x([0-9a-fA-F]+);|&[a-zA-Z0-9#]+;/g, (match, dec, hex) => {
      if (dec) return String.fromCharCode(parseInt(dec, 10));
      if (hex) return String.fromCharCode(parseInt(hex, 16));
      if (entities[match]) return entities[match];
      if (typeof document !== 'undefined') {
        const doc = new DOMParser().parseFromString(match, 'text/html');
        return doc.documentElement.textContent || match;
      }
      return match;
    });
  } catch (e) {
    log("decodeHTMLtext[err]:\n " + e);
    return str;
  }
}

function getparam(url, param) {
  var escapedparam = param.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  var regex = new RegExp('[?&]' + escapedparam + '=([^&#]*)');
  var match = url.match(regex);
  if (match) return decodeURIComponent(match[1]);
  return null;
}

// Tạo List truyện ở menu Home
function getHomeSections() {
  return JSON.stringify([
    { "slug": "/new", "title": "Mới Cập Nhật", "type": "Horizontal" },
    { "slug": "/hot-nhat?type=day", "title": "Hot Trong Ngày", "type": "Horizontal" },
    { "slug": "/hot-nhat?type=week", "title": "Hot Trong Tuần", "type": "Horizontal" },
    { "slug": "/hot-nhat?type=month", "title": "Hot Trong Tháng", "type": "Horizontal" }
  ]);
}

// Hàm khởi tạo thẻ chủ đề (thể loại/tag)
function getLISTmenu() {
  try{
    return `[
      {"link":"/tim-kiem","name":"Tất cả"},
      {"link":"/tim-kiem?genreIds=1","name":"Action"},
      {"link":"/tim-kiem?genreIds=3","name":"Adventure"},
      {"link":"/tim-kiem?genreIds=4","name":"Anime"},
      {"link":"/tim-kiem?genreIds=5","name":"Chuyển Sinh"},
      {"link":"/tim-kiem?genreIds=9","name":"Cổ Đại"},
      {"link":"/tim-kiem?genreIds=6","name":"Comedy"},
      {"link":"/tim-kiem?genreIds=7","name":"Comic"},
      {"link":"/tim-kiem?genreIds=8","name":"Cooking"},
      {"link":"/tim-kiem?genreIds=10","name":"Doujinshi"},
      {"link":"/tim-kiem?genreIds=11","name":"Drama"},
      {"link":"/tim-kiem?genreIds=12","name":"Đam Mỹ"},
      {"link":"/tim-kiem?genreIds=13","name":"Ecchi"},
      {"link":"/tim-kiem?genreIds=14","name":"Fantasy"},
      {"link":"/tim-kiem?genreIds=15","name":"Gender Bender"},
      {"link":"/tim-kiem?genreIds=16","name":"Harem"},
      {"link":"/tim-kiem?genreIds=17","name":"Historical"},
      {"link":"/tim-kiem?genreIds=18","name":"Horror"},
      {"link":"/tim-kiem?genreIds=19","name":"Josei"},
      {"link":"/tim-kiem?genreIds=20","name":"Live action"},
      {"link":"/tim-kiem?genreIds=24","name":"Martial Arts"},
      {"link":"/tim-kiem?genreIds=25","name":"Mature"},
      {"link":"/tim-kiem?genreIds=26","name":"Mecha"},
      {"link":"/tim-kiem?genreIds=27","name":"Mystery"},
      {"link":"/tim-kiem?genreIds=28","name":"Ngôn Tình"},
      {"link":"/tim-kiem?genreIds=29","name":"One shot"},
      {"link":"/tim-kiem?genreIds=30","name":"Psychological"},
      {"link":"/tim-kiem?genreIds=31","name":"Romance"},
      {"link":"/tim-kiem?genreIds=32","name":"School Life"},
      {"link":"/tim-kiem?genreIds=33","name":"Sci-fi"},
      {"link":"/tim-kiem?genreIds=34","name":"Seinen"},
      {"link":"/tim-kiem?genreIds=35","name":"Shoujo"},
      {"link":"/tim-kiem?genreIds=36","name":"Shoujo Ai"},
      {"link":"/tim-kiem?genreIds=37","name":"Shounen"},
      {"link":"/tim-kiem?genreIds=38","name":"Shounen Ai"},
      {"link":"/tim-kiem?genreIds=39","name":"Slice of Life"},
      {"link":"/tim-kiem?genreIds=40","name":"Smut"},
      {"link":"/tim-kiem?genreIds=41","name":"Soft Yaoi"},
      {"link":"/tim-kiem?genreIds=42","name":"Soft Yuri"},
      {"link":"/tim-kiem?genreIds=43","name":"Sports"},
      {"link":"/tim-kiem?genreIds=44","name":"Supernatural"},
      {"link":"/tim-kiem?genreIds=46","name":"Thiếu Nhi"},
      {"link":"/tim-kiem?genreIds=47","name":"Tragedy"},
      {"link":"/tim-kiem?genreIds=48","name":"Trinh Thám"},
      {"link":"/tim-kiem?genreIds=50","name":"Truyện Màu"},
      {"link":"/tim-kiem?genreIds=49","name":"Truyện scan"},
      {"link":"/tim-kiem?genreIds=45","name":"Tạp chí truyện tranh"},
      {"link":"/tim-kiem?genreIds=51","name":"Việt Nam"},
      {"link":"/tim-kiem?genreIds=52","name":"Webtoon"},
      {"link":"/tim-kiem?genreIds=53","name":"Xuyên Không"}
    ]`;
  } catch(e){
    log("getLISTmenu[err]:\n " + e);
    return `[
      {"link":"/","name":"Đang lỗi getLISTmenu()"},
    ]`;
  }
}
// getHomeSections(), getLISTmenu()
// ===== HÀM MENU LIST END ======

// ===== HÀM TẠO URL BEGIN ======

function getUrlList(slug, filtersJson) {
  var paramPage = "page=";
  var charparam = true; // bật ghép ? hoặc &
  try {
    if (slug && slug.indexOf("http") > -1) {
      return slug;
    }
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
        if (filters.keyword) {
          path = "/tim-kiem?keyword=" + encodeURIComponent(filters.keyword);
        }
      } catch (e) { log("getUrlList():\n" + e) }
    }
    var resultUrl = BASELINK;
    if (path) {
      resultUrl += (path.indexOf("/") === 0 ? "" : "/") + path;
    }
    // hot-nhat không hỗ trợ phân trang
    var isHot = resultUrl.indexOf("/hot-nhat") > -1;
    if (!isHot) {
      if (/[?&]page=\d+/.test(resultUrl)) {
        // đã có page -> thay bằng số trang mới
        resultUrl = resultUrl.replace(/([?&]page=)\d+/, "$1" + page);
      } else if (page > 1) {
        if (charparam === true) {
          var prefix = resultUrl.indexOf("?") > -1 ? "&" : "?";
          resultUrl += prefix + paramPage + page;
        } else {
          resultUrl += paramPage + page;
        }
      }
    }
    var finalUrl = resultUrl.replace(/([^:]\/)\/+/g, "$1");
    return finalUrl;
  } catch (e) {
    log("getUrlList[err]:\n " + e);
    return BASEURL;
  }
}

function getUrlSearch(keyword, filtersJson) {
  var paramSearch = "/tim-kiem?keyword=";
  var paramPage = "&page=";
  try {
    var page = 1;
    if (filtersJson) {
      var fixedJson = filtersJson
        .replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":').replace(/:,/g, ':');
      try {
        var filters = JSON.parse(fixedJson);
        page = parseInt(filters.page) || 1;
      } catch (e) { log("getUrlSearch():\n" + e) }
    }
    var encodedKeyword = encodeURIComponent(keyword || "");
    var resultUrl = BASELINK + paramSearch + encodedKeyword + paramPage + page;
    var finalUrl = resultUrl.replace(/([^:]\/)\/+/g, "$1");
    log("getUrlSearch[url]: \n" + finalUrl);
    return finalUrl;
  } catch (e) {
    log("getUrlSearch[err]:\n " + e);
    return BASEURL;
  }
}
// ===== HÀM TẠO URL END ======

// ===== HÀM TẠO KHỐI LIST TRUYỆN BEGIN ======

function extractJsonVar(html, varName) {
  try {
    var idx = html.indexOf(varName);
    if (idx < 0) return null;
    var start = html.indexOf("{", idx);
    if (start < 0) return null;
    var depth = 0, inStr = false, esc = false;
    for (var i = start; i < html.length; i++) {
      var ch = html[i];
      if (inStr) {
        if (esc) { esc = false; }
        else if (ch === "\\") { esc = true; }
        else if (ch === '"') { inStr = false; }
      } else {
        if (ch === '"') inStr = true;
        else if (ch === "{") depth++;
        else if (ch === "}") {
          depth--;
          if (depth === 0) {
            try { return JSON.parse(html.slice(start, i + 1)); }
            catch (e) { log("extractJsonVar parse[err]:\n " + e); return null; }
          }
        }
      }
    }
    return null;
  } catch (e) {
    log("extractJsonVar[err]:\n " + e);
    return null;
  }
}

function getFlink(link) {
  if (!link) return "";
  if (link.indexOf("http") === 0) return link;
  return BASELINK + (link.indexOf("/") === 0 ? "" : "/") + link;
}

function parseListResponse(html, url) {
  try {
    var $doc = _$(html);
    var items = [];
    $doc.find(".m-post").each(function() {
      var linkEl = this.find(".p-thumb a");
      if (!linkEl || linkEl.length === 0) {
        linkEl = this.find(".m-name a");
      }
      var id = getFlink(linkEl.attr("href"));
      var title = decodeHTMLtext(this.find(".m-name a").text());
      var img = this.find("img");
      var poster = img.attr("data-original") || img.attr("data-src") || img.attr("src");
      poster = getFlink(poster);
      var background = poster;
      var view = this.find(".num-view").text().trim();
      var chapEl = this.find(".list-chaps .chapter a");
      var chap = chapEl.attr("title") || chapEl.text().trim();
      var episode_current = chap ? ("📖 " + chap) : "";
      var quality = view ? ("👁️ " + view) : "";
      if (title.length > 1 && poster.length > 5) {
        items.push({
          "id": id || "",
          "title": title || "",
          "quality": quality || "",
          "episode_current": episode_current || "",
          "posterUrl": poster || "",
          "backdropUrl": background || "",
          "year": "",
          "lang": ""
        });
      }
    });
    var total = 1;
    var mTotal = html.match(/Tìm thấy[\s,.]*([\d.,]+)/i);
    if (mTotal) {
      total = parseInt(mTotal[1].replace(/[.,]/g, ""), 10) || 1;
      total = Math.ceil(total / 10) || 1;
    }
    var countPage = html.match(/data-count-page="(\d+)"/);
    if (countPage) total = parseInt(countPage[1], 10) || total;
    if (items.length === 0) total = 1;
    var $return = JSON.stringify({
      "items": items,
      "pagination": {
        "currentPage": 1,
        "totalPages": total
      }
    });
    return $return;
  } catch (e) {
    log("parseListResponse[err]:\n " + e);
    return JSON.stringify({
      "items": [{
        "id": url || "error_url",
        "title": "Lỗi: " + e,
        "posterUrl": "",
        "backdropUrl": ""
      }],
      "pagination": { "currentPage": 1, "totalPages": 1 }
    });
  }
}
// ===== HÀM TẠO KHỐI LIST TRUYỆN END ======

// ===== HÀM TẠO KHỐI CHI TIẾT TRUYỆN BEGIN ======
function parseValue(item) {
  const str = typeof item === 'object' && item !== null ? String(item.name || '') : String(item);
  const matches = str.match(/\d+/g);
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

function parseMovieDetail(html, url) {
  log("parseMovieDetail[url]: \n" + url);
  try {
    var manga = extractJsonVar(html, "window.mangaDetail");
    var $doc = _$(html);

    var title = manga ? decodeHTMLtext(manga.title) : decodeHTMLtext($doc.find("h1").text());
    var posterUrl = manga && manga.posterPath ? manga.posterPath : getFlink($doc.find(".detail-info img, .p-thumb img").attr("src"));
    var backdropUrl = posterUrl;
    var description = manga && manga.overview ? decodeHTMLtext(manga.overview) : "";
    var author = manga && manga.author ? decodeHTMLtext(manga.author) : "";
    var status = manga ? (manga.status === 1 ? "Hoàn thành" : "Đang tiến hành") : "";
    var category = "";
    if (manga && manga.genres) {
      var merge = [];
      for (var gi = 0; gi < manga.genres.length; gi++) {
        merge.push(manga.genres[gi].name);
      }
      category = merge.join(", ");
    }
    var originName = title;
    var chapterCount = manga && manga.chapters ? manga.chapters.length : 0;
    var episode_current = chapterCount ? (chapterCount + " chương") : "";

    // ========== XỬ LÝ CHAPTER ==========
    var list_array = [];
    if (manga && manga.chapters && manga.slug) {
      for (var ci = 0; ci < manga.chapters.length; ci++) {
        var c = manga.chapters[ci];
        if (!c || !c.slug) continue;
        list_array.push({
          url: getFlink(manga.slug + "/" + c.slug),
          name: c.name || c.slug
        });
      }
    }
    // Sắp xếp chapter tăng dần theo số
    list_array.sort(function(a, b) {
      const valA = parseValue(a);
      const valB = parseValue(b);
      if (!valA.hasNum && !valB.hasNum) return valA.rawName.localeCompare(valB.rawName);
      if (!valA.hasNum) return -1;
      if (!valB.hasNum) return 1;
      if (valA.mainNum !== valB.mainNum) return valA.mainNum - valB.mainNum;
      return valA.subNum - valB.subNum;
    });

    var list_encode = BASE64.encode(JSON.stringify(list_array));
    var servers = [];
    var episodes = [];
    for (var $j = 0; $j < list_array.length; $j++) {
      var namepg = list_array[$j].name;
      var chapSlug = list_array[$j].url.split("/").pop() || ("chuong-" + ($j + 1));
      episodes.push({
        id: list_array[$j].url,
        name: namepg,
        slug: chapSlug
      });
    }
    servers.push({
      name: "Đọc Truyện",
      episodes: episodes
    });

    var $return = JSON.stringify({
      id: url || "",
      title: title || "",
      originName: originName || "",
      posterUrl: posterUrl || "",
      backdropUrl: backdropUrl || "",
      description: description || "",
      quality: "",
      year: "",
      rating: "",
      status: status || "",
      category: category || "",
      episode_current: episode_current || "",
      servers: servers || "",
      duration: "",
      casts: "",
      director: author || "",
      country: "",
      lang: "",
      extra: "",
      datasend: list_encode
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
// ===== HÀM TẠO KHỐI CHI TIẾT TRUYỆN END ======

// ===== HÀM TẠO XỬ LÝ ẢNH CHƯƠNG BEGIN ======

function parseDetailResponse(html, url, list_encode) {
  try {
    var adPatterns = [
      /nettruyenviet/i,
      /\/0\.jpg/i,
      /quang-cao/i, /quangcao/i, /banner/i, /logo/i, /avatar/i,
      /popup/i, /advert/i, /sponsor/i, /data:image/i, /no-img/i
    ];
    var images = [];
    var chapter = extractJsonVar(html, "window.chapterDetail");
    if (chapter && chapter.pages && chapter.pages.length > 0) {
      for (var i = 0; i < chapter.pages.length; i++) {
        var src = chapter.pages[i] ? chapter.pages[i].url : "";
        if (!src) continue;
        src = src.trim();
        var lower = src.toLowerCase();
        if (lower.indexOf("http") !== 0) continue;
        var isAd = false;
        for (var p = 0; p < adPatterns.length; p++) {
          if (adPatterns[p].test(lower)) { isAd = true; break; }
        }
        if (isAd) continue;
        images.push(src);
      }
    }
    var $return = JSON.stringify({
      url: url,
      isEmbed: false,
      images: images,
      imageFallbacks: {},
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Block-Ads": "false",
        "Referer": "https://hangtruyen.online/"
      }
    });
    return $return;
  } catch (e) {
    console.log("parseDetailResponse[err]:\n " + e);
    return JSON.stringify({
      url: url,
      isEmbed: false,
      images: [],
      headers: {}
    });
  }
}

function parseEmbedResponse(html, url) {
  log("parseEmbedResponse [url]: " + url);
  try {
    var $return = JSON.stringify({
      url: "",
      mimeType: "",
      isEmbed: false,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": BASEURL,
        "Origin": BASEURL,
        "Block-Ads": "false"
      },
      subtitles: [{ lang: "", url: "" }]
    });
    return $return;
  } catch (e) {
    console.log("[Lỗi parseEmbedResponse]", e);
    return JSON.stringify({
      url: "",
      mimeType: "",
      isEmbed: false,
      headers: {},
      subtitles: []
    });
  }
}
// ===== HÀM TẠO XỬ LÝ ẢNH CHƯƠNG END ======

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
      var detailUrl = BASELINK + "/" + slug;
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
    try { return ""; } catch (e) { log("getUrlCountries[err]:\n " + e); return ""; }
  }
  function getUrlYears() {
    try { return ""; } catch (e) { log("getUrlYears[err]:\n " + e); return ""; }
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
    try { return "[]"; } catch (e) { log("parseCountriesResponse[err]:\n " + e); return "[]"; }
  }
  function parseYearsResponse(html) {
    try { return "[]"; } catch (e) { log("parseYearsResponse[err]:\n " + e); return "[]"; }
  }
  function parseSearchResponse(html, url) {
    try {
      log("parseSearchResponse[url]: \n" + url);
      return parseListResponse(html, url);
    } catch (e) {
      log("parseSearchResponse[err]:\n " + e);
      return JSON.stringify({
        "items": [],
        "pagination": { "currentPage": 1, "totalPages": 1 }
      });
    }
  }
  // Tạo thẻ chủ đề ở menu home lấy dữ liệu bên dưới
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
  // Tạo thẻ chủ đề filter
  function getFilterConfig() {
    try {
      var listurl = getLISTmenu();
      var menulist = buildMenu(listurl);
      return JSON.stringify({ category: menulist });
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

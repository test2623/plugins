var iddomain = "comicz";
BASEURL = "https://comicz.io";
BASELINK = BASEURL;
REFERER = BASELINK + "/";
var popup_html = "";
console.log("BASEURL " + BASEURL);

// ===== SUPABASE (dùng riêng cho tìm kiếm) =====
var SUP = "https://ecgkhnxxnlmnopbfccrx.supabase.co";
var SUPPKEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVjZ2tobnh4bmxtbm9wYmZjY3J4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODExNTExNjUsImV4cCI6MjA5NjcyNzE2NX0.edD_-BVI95XEbXee1ljpSAChsU-lgggzMAgFYMLxNWs";
var CDN = "https://comicz.b-cdn.net";
var LIMIT = 24;

function getManifest() {
  try{
    return JSON.stringify({
      "id": "comicz",
      "name": "ComicZ [MANGA]",
      "version": "1.1",
      "author": "Alokillgtv",
      "info": "",
      "imageReferer": "https://comicz.io/",
      "headers": {
        "referer": "https://comicz.io/",
        "origin": "https://comicz.io",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
      },
      "baseUrl": BASEURL,
      "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/comicz.png",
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
    return String(str).replace(/&#(\d+);|&#x([0-9a-fA-F]+);|&[a-zA-Z0-9#]+;/g, (match, dec, hex) => {
      if (dec) return String.fromCharCode(parseInt(dec, 10));
      if (hex) return String.fromCharCode(parseInt(hex, 16));
      if (entities[match]) return entities[match];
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

function getFlink(link) {
  if (!link) return "";
  if (link.indexOf("http") === 0) return link;
  return BASELINK + (link.indexOf("/") === 0 ? "" : "/") + link;
}

// Tạo List truyện ở menu Home
function getHomeSections() {
  return JSON.stringify([
    { "slug": "/loc?sort=updated", "title": "Mới Cập Nhật", "type": "Horizontal" },
    { "slug": "/loc?sort=views", "title": "Xem Nhiều", "type": "Horizontal" },
    { "slug": "/loc?moi=nam-nay&sort=updated", "title": "Mới Năm Nay", "type": "Horizontal" },
    { "slug": "/loc?sort=chapter", "title": "Nhiều Chương", "type": "Grid" }
  ]);
}

// Hàm khởi tạo thẻ chủ đề (thể loại)
function getLISTmenu() {
  try{
    return `[
      {"link":"/loc?sort=updated","name":"Tất cả"},
      {"link":"/loc?genres=hanh-dong","name":"Hành Động"},
      {"link":"/loc?genres=truyen-mau","name":"Truyện Màu"},
      {"link":"/loc?genres=lang-man","name":"Lãng Mạn"},
      {"link":"/loc?genres=manhua","name":"Manhua"},
      {"link":"/loc?genres=hai-huoc","name":"Hài Hước"},
      {"link":"/loc?genres=fantasy","name":"Fantasy"},
      {"link":"/loc?genres=drama","name":"Drama"},
      {"link":"/loc?genres=manhwa","name":"Manhwa"},
      {"link":"/loc?genres=phieu-luu","name":"Phiêu Lưu"},
      {"link":"/loc?genres=hoc-duong","name":"Học Đường"},
      {"link":"/loc?genres=slice-of-life","name":"Slice Of Life"},
      {"link":"/loc?genres=ngon-tinh","name":"Ngôn Tình"},
      {"link":"/loc?genres=shounen","name":"Shounen"},
      {"link":"/loc?genres=sieu-nhien","name":"Siêu Nhiên"},
      {"link":"/loc?genres=shoujo","name":"Shoujo"},
      {"link":"/loc?genres=co-dai","name":"Cổ Đại"},
      {"link":"/loc?genres=huyen-bi","name":"Huyền Bí"},
      {"link":"/loc?genres=seinen","name":"Seinen"},
      {"link":"/loc?genres=xuyen-khong","name":"Xuyên Không"},
      {"link":"/loc?genres=kinh-di","name":"Kinh Dị"},
      {"link":"/loc?genres=ecchi","name":"Ecchi"},
      {"link":"/loc?genres=chuyen-sinh","name":"Chuyển Sinh"},
      {"link":"/loc?genres=vo-thuat","name":"Võ Thuật"},
      {"link":"/loc?genres=harem","name":"Harem"},
      {"link":"/loc?genres=webtoon","name":"Webtoon"},
      {"link":"/loc?genres=manga","name":"Manga"},
      {"link":"/loc?genres=tam-ly","name":"Tâm Lý"},
      {"link":"/loc?genres=sci-fi","name":"Sci-Fi"},
      {"link":"/loc?genres=bi-kich","name":"Bi Kịch"},
      {"link":"/loc?genres=dam-my","name":"Đam Mỹ"},
      {"link":"/loc?genres=di-gioi","name":"Dị Giới"},
      {"link":"/loc?genres=gender-bender","name":"Gender Bender"},
      {"link":"/loc?genres=josei","name":"Josei"},
      {"link":"/loc?genres=the-thao","name":"Thể Thao"},
      {"link":"/loc?genres=ma-phap","name":"Ma Pháp"},
      {"link":"/loc?genres=mature","name":"Mature"},
      {"link":"/loc?genres=one-shot","name":"One Shot"},
      {"link":"/loc?genres=huyen-huyen","name":"Huyền Huyễn"},
      {"link":"/loc?genres=comic","name":"Comic"},
      {"link":"/loc?genres=yuri","name":"Yuri"},
      {"link":"/loc?genres=yaoi","name":"Yaoi"},
      {"link":"/loc?genres=trong-sinh","name":"Trọng Sinh"},
      {"link":"/loc?genres=trinh-tham","name":"Trinh Thám"},
      {"link":"/loc?genres=shounen-ai","name":"Shounen Ai"},
      {"link":"/loc?genres=shoujo-ai","name":"Shoujo Ai"},
      {"link":"/loc?genres=adult","name":"Adult"},
      {"link":"/loc?genres=doujinshi","name":"Doujinshi"}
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
  try {
    if (slug && slug.indexOf("http") === 0) return slug;
    var page = 1;
    var path = slug || "/loc?sort=updated";
    if (filtersJson) {
      try {
        var filters = JSON.parse(filtersJson);
        page = parseInt(filters.page, 10) || 1;
        if (filters.category) {
          if (Array.isArray(filters.category) && filters.category.length > 0) {
            path = filters.category[0].slug || path;
          } else if (typeof filters.category === "string") {
            path = filters.category;
          }
        }
      } catch (e) {}
    }
    var resultUrl = path.indexOf("http") === 0
      ? path
      : BASELINK + (path.indexOf("/") === 0 ? "" : "/") + path;
    if (/[?&]page=\d+/.test(resultUrl)) {
      resultUrl = resultUrl.replace(/([?&]page=)\d+/, "$1" + page);
    } else if (page > 1) {
      resultUrl += (resultUrl.indexOf("?") > -1 ? "&" : "?") + "page=" + page;
    }
    return resultUrl;
  } catch (e) {
    log("getUrlList[err]:\n " + e);
    return BASELINK;
  }
}

function getUrlSearch(keyword, filtersJson) {
  try {
    var kw = keyword || "";
    var resultUrl = SUP + "/rest/v1/rpc/search_comics?q=" + encodeURIComponent(kw) + "&apikey=" + SUPPKEY;
    log("getUrlSearch[url]: \n" + resultUrl);
    return resultUrl;
  } catch (e) {
    log("getUrlSearch[err]:\n " + e);
    return BASEURL;
  }
}
// ===== HÀM TẠO URL END ======

// ===== HÀM TẠO KHỐI LIST TRUYỆN BEGIN ======

function compactNum(v) {
  try {
    if (v === null || v === undefined || v === "") return "";
    if (typeof v === "string" && v.match(/[a-zA-Z]/)) return v;
    var n = parseInt(v, 10);
    if (isNaN(n)) return String(v);
    if (n >= 1000000000) return (n / 1000000000).toFixed(1).replace(/\.0$/, "") + "B";
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "K";
    return String(n);
  } catch (e) { return String(v); }
}

function mapComicRow(row) {
  var id = row.id || "";
  var poster = row.posterUrl || (CDN + "/" + id + "/cover.jpg?width=300");
  var rating = "";
  if (row.rating_sum !== undefined && row.rating_count) {
    rating = (row.rating_sum / row.rating_count).toFixed(1);
  }
  var quality = rating ? ("⭐ " + rating) : "";
  var views = row.views ? ("👁️ " + compactNum(row.views)) : "";
  var episodes = row.chapter_count ? ("📖 " + row.chapter_count + " chương") : "";
  var year = "";
  var ds = row.last_chapter_at || row.last_chapter_date || "";
  var ym = ds ? String(ds).match(/^(\d{4})/) : null;
  if (ym) year = ym[1];
  return {
    "id": SITE_DETAIL(id),
    "title": decodeHTMLtext(row.title || ""),
    "quality": quality || views,
    "episode_current": episodes,
    "posterUrl": poster,
    "backdropUrl": poster.replace("cover.jpg", "banner.jpg").replace("width=300", "width=600"),
    "year": year,
    "lang": row.status || ""
  };
}

function SITE_DETAIL(id) {
  return BASELINK + "/truyen/" + id;
}

function parseListResponse(html, url) {
  try {
    var raw = (html || "").replace(/^\s+/, "");
    var isJson = (url && url.indexOf("supabase.co") > -1) || raw.charAt(0) === "[" || raw.charAt(0) === "{";
    if (isJson) {
      var rows = JSON.parse(raw);
      if (!Array.isArray(rows)) rows = rows.data || [];
      var jitems = [];
      for (var ri = 0; ri < rows.length; ri++) {
        jitems.push(mapComicRow(rows[ri]));
      }
      return JSON.stringify({
        "items": jitems,
        "pagination": { "currentPage": 1, "totalPages": 1 }
      });
    }

    var $doc = _$(html);
    var items = [];
    $doc.find(".lc-card, .lx-card").each(function() {
      var id = getFlink(this.attr("href"));
      var title = decodeHTMLtext(
        this.find(".lc-one, .lx-card-title").text() || this.find("b").text()
      );
      var img = this.find(".lc-cv img, img").first();
      var poster = img.attr("src") || img.attr("data-src") || img.attr("data-nimg") || "";
      poster = getFlink(poster);
      var rate = this.find(".lc-rate, .lx-rate").text().trim();
      var chap = this.find(".ft span, .lx-ch").text().replace(/^Ch\.\s*/i, "").trim();
      var quality = rate ? ("⭐ " + rate) : "";
      var episode_current = chap ? ("📖 " + chap) : "";
      if (title.length > 1 && poster.length > 5) {
        items.push({
          "id": id || "",
          "title": title || "",
          "quality": quality || "",
          "episode_current": episode_current || "",
          "posterUrl": poster || "",
          "backdropUrl": poster.replace("cover.jpg", "banner.jpg").replace("width=300", "width=600"),
          "year": "",
          "lang": ""
        });
      }
    });

    var currentPage = 1;
    var totalPages = 1;
    var pm = (url || "").match(/[?&]page=(\d+)/);
    if (pm) currentPage = parseInt(pm[1], 10) || 1;
    var countText = $doc.find(".lc-count, .lx-count").text();
    var cm = countText.replace(/<!--[\s\S]*?-->/g, "").match(/trang\s*(\d+)\s*\/\s*(\d+)/);
    if (!cm) {
      cm = (html || "").replace(/<!--[\s\S]*?-->/g, "").match(/trang\s*(\d+)\s*\/\s*(\d+)/);
    }
    if (cm) {
      currentPage = parseInt(cm[1], 10) || 1;
      totalPages = parseInt(cm[2], 10) || 1;
    }
    if (items.length === 0) totalPages = 1;

    return JSON.stringify({
      "items": items,
      "pagination": { "currentPage": currentPage, "totalPages": totalPages }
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

// Ghép toàn bộ payload RSC (self.__next_f) thành 1 chuỗi
function getFlight(html) {
  try {
    var re = /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g;
    var m, parts = [];
    while ((m = re.exec(html))) {
      try { parts.push(JSON.parse("\"" + m[1] + "\"")); }
      catch (e) { parts.push(m[1]); }
    }
    return parts.join("");
  } catch (e) {
    log("getFlight[err]:\n " + e);
    return "";
  }
}

// Lấy mảng JSON đầu tiên sau "key":[ trong chuỗi flight
function extractArrayAfter(str, key) {
  try {
    var idx = str.indexOf(key);
    if (idx < 0) return null;
    var start = str.indexOf("[", idx);
    if (start < 0) return null;
    var depth = 0, inStr = false, esc = false, end = -1;
    for (var i = start; i < str.length; i++) {
      var ch = str[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === "\\") esc = true;
        else if (ch === '"') inStr = false;
      } else {
        if (ch === '"') inStr = true;
        else if (ch === "[") depth++;
        else if (ch === "]") { depth--; if (depth === 0) { end = i + 1; break; } }
      }
    }
    if (end < 0) return null;
    return JSON.parse(str.slice(start, end));
  } catch (e) {
    log("extractArrayAfter[err]:\n " + e);
    return null;
  }
}

// Lấy object JSON đầu tiên sau "key":{ trong chuỗi flight
function extractObjectAfter(str, key) {
  try {
    var idx = str.indexOf(key);
    if (idx < 0) return null;
    var start = str.indexOf("{", idx);
    if (start < 0) return null;
    var depth = 0, inStr = false, esc = false, end = -1;
    for (var i = start; i < str.length; i++) {
      var ch = str[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === "\\") esc = true;
        else if (ch === '"') inStr = false;
      } else {
        if (ch === '"') inStr = true;
        else if (ch === "{") depth++;
        else if (ch === "}") { depth--; if (depth === 0) { end = i + 1; break; } }
      }
    }
    if (end < 0) return null;
    return JSON.parse(str.slice(start, end));
  } catch (e) {
    log("extractObjectAfter[err]:\n " + e);
    return null;
  }
}

function getMeta(html, prop) {
  var re = new RegExp('<meta[^>]*(?:property|name)="' + prop + '"[^>]*content="([^"]*)"', "i");
  var m = (html || "").match(re);
  if (m) return decodeHTMLtext(m[1]);
  var re2 = new RegExp('<meta[^>]*content="([^"]*)"[^>]*(?:property|name)="' + prop + '"', "i");
  var m2 = (html || "").match(re2);
  if (m2) return decodeHTMLtext(m2[1]);
  return "";
}

function parseMovieDetail(html, url) {
  log("parseMovieDetail[url]: \n" + url);
  try {
    var comicId = "";
    var mid = (url || "").match(/\/truyen\/([^\/?#]+)/);
    if (mid) comicId = mid[1];

    var flight = getFlight(html);
    var comic = flight ? extractObjectAfter(flight, "\"comic\":") : null;
    var chapters = flight ? extractArrayAfter(flight, "\"chapters\":") : null;

    if (comic && comic.id) comicId = comic.id;

    var $doc = _$(html);

    var title = comic && comic.title ? decodeHTMLtext(comic.title) : "";
    if (!title) {
      var h1 = $doc.find("h1").text();
      title = decodeHTMLtext((h1 || "").replace(/\(.*?\)\s*—.*$/, "").trim());
    }
    if (!title) title = getMeta(html, "og:title").replace(/\s*—.*$/, "");
    if (!title) title = getMeta(html, "description").slice(0, 60);

    var posterUrl = comic && comic.cover ? comic.cover : (CDN + "/" + comicId + "/cover.jpg?width=600");
    var backdropUrl = posterUrl.replace("cover.jpg", "banner.jpg");

    var description = getMeta(html, "description");
    if (!description && comic && comic.desc && comic.desc.charAt(0) !== "$") description = decodeHTMLtext(comic.desc);

    var status = comic && comic.status ? comic.status : "";
    var rating = comic && comic.rating ? ("⭐ " + comic.rating) : "";
    var views = comic && comic.views ? ("👁️ " + comic.views) : "";
    var follows = comic && comic.follows ? ("❤️ " + comic.follows) : "";
    var category = "";
    var genres = comic && comic.allGenres ? comic.allGenres : (comic && comic.genres ? comic.genres : []);
    if (genres && genres.length) category = genres.join(", ");

    var originName = "";
    if (comic && comic.altNames && comic.altNames.length) originName = comic.altNames.join(", ");
    else originName = title;

    var chapterCount = 0;
    if (comic && comic.chapter) chapterCount = parseInt(comic.chapter, 10) || 0;
    if (!chapterCount && chapters) chapterCount = chapters.length;
    var episode_current = chapterCount ? (chapterCount + " chương") : "";

    // ========== XỬ LÝ CHAPTER ==========
    var list_array = [];
    if (chapters && chapters.length) {
      for (var ci = 0; ci < chapters.length; ci++) {
        var c = chapters[ci];
        if (!c || c.number === undefined || c.number === null || c.number === "") continue;
        list_array.push({
          url: BASELINK + "/truyen/" + comicId + "/chuong/" + c.number,
          name: c.name || ("Chương " + c.number)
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
      var num = list_array[$j].url.split("/chuong/").pop() || ("chuong-" + ($j + 1));
      episodes.push({
        id: list_array[$j].url,
        name: namepg,
        slug: "chuong-" + num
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
      quality: views || "",
      year: "",
      rating: rating || "",
      status: status || "",
      category: category || "",
      episode_current: episode_current || "",
      servers: servers || "",
      duration: "",
      casts: follows || "",
      director: comic && comic.author ? decodeHTMLtext(comic.author) : "",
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
    var images = [];
    var seen = {};
    var src = html || "";

    // 1) Ưu tiên các thẻ <img> trong khung đọc truyện (.rx-page)
    try {
      var $doc = _$(html);
      $doc.find(".rx-page img").each(function() {
        var u = this.attr("src") || this.attr("data-src") || "";
        u = decodeHTMLtext(u).trim();
        if (u && u.indexOf("comicz.b-cdn.net") > -1 && !seen[u]) { seen[u] = 1; images.push(u); }
      });
    } catch (e) { log("parseDetailResponse dom[err]:\n " + e); }

    // 2) Dự phòng: các thẻ <link rel="preload" as="image">
    if (images.length === 0) {
      var rePre = /<link[^>]*rel="preload"[^>]*href="([^"]+)"[^>]*>/gi;
      var m;
      while ((m = rePre.exec(src)) !== null) {
        if (/as="image"/i.test(m[0])) {
          var u2 = decodeHTMLtext(m[1]).trim();
          if (u2 && u2.indexOf("comicz.b-cdn.net") > -1 && !seen[u2]) { seen[u2] = 1; images.push(u2); }
        }
      }
    }

    // 3) Dự phòng cuối: quét toàn bộ URL ảnh trang truyện
    if (images.length === 0) {
      var reImg = /https:\/\/comicz\.b-cdn\.net\/[^"'\\\s<>]*\/chapters\/[^"'\\\s<>]*\.(?:jpg|jpeg|png|webp)[^"'\\\s<>]*/gi;
      var m2;
      while ((m2 = reImg.exec(src)) !== null) {
        var v = decodeHTMLtext(m2[0]).trim();
        if (v && !seen[v]) { seen[v] = 1; images.push(v); }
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
        "Referer": "https://comicz.io/"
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
      var detailUrl = BASELINK + "/truyen/" + slug;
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

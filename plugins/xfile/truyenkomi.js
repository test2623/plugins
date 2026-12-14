/* ═══════════════════════════════════════════════════════════════
   TRUYENKOMI PLUGIN — VAAPP MANGA (API-based, 18+)
   Nguồn: https://truyenkomi.com
   ═══════════════════════════════════════════════════════════════ */

var BASEURL = "https://truyenkomi.com";
var iddomain = "truyenkomi";
var NEWDOMAIN = true;
if (NEWDOMAIN && typeof httpRequest === "function") {
  try {
    var _vaxDomainRes = httpRequest("https://vaxplugin.alokillgtv.workers.dev/jsonStore/domain.json?debug=9780752&time=2323", { method: "POST" });
    if (_vaxDomainRes && _vaxDomainRes.isSuccessful) {
      var _vaxDomainObj = JSON.parse(_vaxDomainRes.body);
      if (_vaxDomainObj && _vaxDomainObj[iddomain] && _vaxDomainObj[iddomain].new) {
        BASEURL = _vaxDomainObj[iddomain].new;
      }
    }
  } catch (e) {}
}

/* ─────────── HELPER ─────────── */
function _absUrl(u) {
  if (!u) return "";
  u = String(u).trim();
  if (!u) return "";
  if (u.indexOf("http") === 0) return u;
  if (u.indexOf("//") === 0) return "https:" + u;
  if (u.indexOf("/") === 0) return BASEURL + u;
  return BASEURL + "/" + u;
}

/* Decode URL thật từ proxy path của site
   Ví dụ: "/api/catalog/image-proxy?url=https%3A%2F%2Fvnht..." 
   → "https://vnht..." */
function _decodeProxyUrl(p) {
  if (!p) return "";
  p = String(p).trim();
  if (p.indexOf("http") === 0) return p;
  var m = p.match(/[?&]url=([^&]+)/);
  if (m) {
    try {
      var real = decodeURIComponent(m[1]);
      if (real && real.indexOf("http") === 0) return real;
    } catch(e) {}
  }
  return _absUrl(p);
}

function _jsonParseSafe(s, fallback) {
  try { return JSON.parse(s); } catch(e) { return fallback; }
}

/* ═══════════════════════════════════════════════════════════════
   MANIFEST
   ═══════════════════════════════════════════════════════════════ */
function getManifest() {
  try {
    return JSON.stringify({
      "id": "truyenkomi",
      "name": "TruyenKomi [XMANGA]",
      "version": "1.0.1",
      "author": "VAAPP Community",
      "description": "Kho truyện tranh người lớn — Manhwa, Manga, Doujinshi",
      "baseUrl": BASEURL,
      "fallbackUrls": [],
      "imageReferer": BASEURL + "/",
      "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/truyenkomi.png",
      "isEnabled": false,
      "isAdult": true,
      "type": "MANGA",
      "layoutType": "VERTICAL",
      "playerType": "exoplayer",
      "subtitleCat": false,
      "adblock": false
    });
  } catch(e) {
    return JSON.stringify({
      "id": "truyenkomi",
      "name": "TruyenKomi [18+]",
      "version": "1.0.0",
      "baseUrl": BASEURL,
      "isEnabled": false,
      "isAdult": true,
      "type": "MANGA",
      "playerType": "exoplayer"
    });
  }
}

/* ═══════════════════════════════════════════════════════════════
   HOME SECTIONS
   ═══════════════════════════════════════════════════════════════ */
function getHomeSections() {
  return JSON.stringify([
    { slug: "home", title: "Truyện Mới Cập Nhật", type: "Grid" }
  ]);
}

/* ═══════════════════════════════════════════════════════════════
   CATEGORIES
   ═══════════════════════════════════════════════════════════════ */
function getPrimaryCategories() {
  return JSON.stringify([
    { slug: "action",       name: "Action" },
    { slug: "adventure",    name: "Adventure" },
    { slug: "comedy",       name: "Comedy" },
    { slug: "doujinshi",    name: "Doujinshi" },
    { slug: "drama",        name: "Drama" },
    { slug: "fantasy",      name: "Fantasy" },
    { slug: "full-color",   name: "Full Color" },
    { slug: "hentai",       name: "Hentai" },
    { slug: "horror",       name: "Horror" },
    { slug: "manhwa",       name: "Manhwa" },
    { slug: "manhua",       name: "Manhua" },
    { slug: "manga",        name: "Manga" },
    { slug: "milf",         name: "MILF" },
    { slug: "ngon-tinh",    name: "Ngôn Tình" },
    { slug: "ntr",          name: "NTR" },
    { slug: "oneshot",      name: "Oneshot" },
    { slug: "romance",      name: "Romance" },
    { slug: "school-life",  name: "School Life" },
    { slug: "vanilla",      name: "Vanilla" },
    { slug: "xuyen-khong",  name: "Xuyên Không" }
  ]);
}

function getFilterConfig() {
  return JSON.stringify({ category: JSON.parse(getPrimaryCategories()) });
}

/* ═══════════════════════════════════════════════════════════════
   URL BUILDERS
   ═══════════════════════════════════════════════════════════════ */
function getUrlList(slug, filtersJson) {
  var page = 1;
  var genre = "";
  try {
    var f = JSON.parse(filtersJson || "{}");
    page = parseInt(f.page) || 1;
    if (f.category) {
      if (Array.isArray(f.category) && f.category[0] && f.category[0].slug) {
        genre = f.category[0].slug;
      } else if (typeof f.category === "string") {
        genre = f.category;
      }
    }
  } catch(e) {}

  /* Filter theo genre → dùng search endpoint */
  if (genre) {
    return BASEURL + "/api/catalog/search?genre="
      + encodeURIComponent(genre)
      + "&page=" + page + "&pageSize=24";
  }
  return BASEURL + "/api/catalog/home?page=" + page;
}

function getUrlSearch(keyword, filtersJson) {
  var page = 1;
  try { page = parseInt(JSON.parse(filtersJson || "{}").page) || 1; } catch(e) {}
  return BASEURL + "/api/catalog/search?q="
    + encodeURIComponent(keyword || "")
    + "&page=" + page + "&pageSize=24";
}

function getUrlDetail(slug, datasend) {
  if (!slug) return "";
  var s = String(slug).trim();

  /* Nếu đã là URL đầy đủ (chapter API URL) → trả về nguyên */
  if (s.indexOf("http") === 0) return s;

  /* Nếu đã có /api/ → ghép BASEURL */
  if (s.indexOf("/api/") === 0) return _absUrl(s);

  /* Mặc định: coi là manga UUID → lấy chapters list */
  return BASEURL + "/api/catalog/" + s
    + "/chapters?page=1&language=vi&ascending=true&pageSize=500";
}

/* ═══════════════════════════════════════════════════════════════
   PARSE LIST
   ═══════════════════════════════════════════════════════════════ */
function parseListResponse(html, apiUrl) {
  try {
    var json = _jsonParseSafe(html, null);
    if (!json) throw new Error("Response không phải JSON");

    var arr = json.items || [];
    var items = [];

    for (var i = 0; i < arr.length; i++) {
      var it = arr[i];
      if (!it.id) continue;

      var epCur = "";
      if (it.totalChapters) epCur = it.totalChapters + " chương";

      var statusText = "";
      if (it.status === "ongoing") statusText = "Đang tiến hành";
      else if (it.status === "completed") statusText = "Hoàn thành";
      else statusText = it.status || "";

      items.push({
        id: it.id,
        title: it.title || "",
        posterUrl: _absUrl(it.cover || ""),
        episode_current: epCur,
        quality: statusText,
        datasend: JSON.stringify({
          id: it.id,
          slug: it.slug || "",
          title: it.title || "",
          cover: it.cover || "",
          description: it.description || "",
          author: it.author || "",
          status: statusText,
          genres: it.genres || [],
          year: it.year || ""
        })
      });
    }

    var total = parseInt(json.total) || items.length;
    var pageSize = parseInt(json.pageSize) || 24;
    var page = parseInt(json.page) || 1;
    var totalPages = Math.max(1, Math.ceil(total / pageSize));

    console.log("[truyenkomi] parseList → " + items.length + " items | page "
      + page + "/" + totalPages);

    return JSON.stringify({
      items: items,
      pagination: { currentPage: page, totalPages: totalPages }
    });
  } catch(e) {
    console.log("[truyenkomi] parseListResponse ERROR: " + e.message);
    return JSON.stringify({
      items: [{ id: "error", title: "Lỗi: " + e.message, posterUrl: "" }],
      pagination: { currentPage: 1, totalPages: 1 }
    });
  }
}

function parseSearchResponse(html, apiUrl) {
  return parseListResponse(html, apiUrl);
}

/* ═══════════════════════════════════════════════════════════════
   PARSE MOVIE DETAIL
   html = JSON chapters list {items:[chapters], total}
   datasend = JSON info từ list {id, title, cover, description, ...}
   ═══════════════════════════════════════════════════════════════ */
function parseMovieDetail(html, apiUrl, datasend) {
  try {
    var info = _jsonParseSafe(datasend, {}) || {};

    var chapters = [];
    try {
      var chJson = _jsonParseSafe(html, null);
      if (chJson && chJson.items) chapters = chJson.items;
    } catch(e) {}

    /* Sort tăng dần theo number */
    chapters.sort(function(a, b) {
      return (parseFloat(a.number) || 0) - (parseFloat(b.number) || 0);
    });

    var episodes = [];
    for (var i = 0; i < chapters.length; i++) {
      var c = chapters[i];
      if (!c.id) continue;
      var name = c.title || ("Chương " + c.number);

      /* ⭐ FIX: episode.id = FULL API URL — loadStream dùng trực tiếp */
      episodes.push({
        id: BASEURL + "/api/chapters/" + c.id,
        name: name,
        slug: c.id
      });
    }

    var genres = info.genres || [];
    var catMd = genres.map(function(g) {
      return "[" + g + "](/the-loai/" + encodeURIComponent(g) + ")";
    }).join(", ");

    console.log("[truyenkomi] parseMovieDetail → " + (info.title || "?")
      + " | " + episodes.length + " chapters");

    return JSON.stringify({
      id: info.id || apiUrl,
      title: info.title || "Đang tải...",
      posterUrl: _absUrl(info.cover || ""),
      description: info.description || "",
      casts: info.author || "",
      status: info.status || "",
      year: info.year || "",
      category: catMd,
      servers: episodes.length ? [{ name: "Server", episodes: episodes }] : [],
      datasend: datasend
    });
  } catch(e) {
    console.log("[truyenkomi] parseMovieDetail ERROR: " + e.message);
    return JSON.stringify({
      id: apiUrl || "error",
      title: "Lỗi: " + e.message,
      servers: []
    });
  }
}

/* ═══════════════════════════════════════════════════════════════
   PARSE DETAIL RESPONSE — đọc chương
   html = JSON {chapter, manga, pages, dataSaverPages}
   ═══════════════════════════════════════════════════════════════ */
function parseDetailResponse(html, apiUrl, datasend) {
  /* ⭐ Ảnh placeholder khi chapter lỗi/rỗng */
  var ERROR_IMG = "https://vaxplugin.alokillgtv02.workers.dev/Plugins/manga/error.jpg";

  try {
    var json = _jsonParseSafe(html, null);
    if (!json) throw new Error("Response không phải JSON");

    var chapter = json.chapter || {};
    var chapterTitle = chapter.title || "";

    var pages = json.pages || [];
    var dataSaver = json.dataSaverPages || [];

    /* Ưu tiên pages > dataSaverPages */
    var src = pages.length > 0 ? pages : dataSaver;

    var images = [];
    var imageFallbacks = {};
    var altPages = (pages.length > 0 ? dataSaver : pages);
    for (var i = 0; i < src.length; i++) {
      var p = src[i];
      if (!p) continue;
      var realUrl = _decodeProxyUrl(p);
      if (realUrl) {
        var altUrl = altPages[i] ? _decodeProxyUrl(altPages[i]) : "";
        if (altUrl && altUrl !== realUrl) imageFallbacks[realUrl] = [altUrl];
        images.push(realUrl);
      }
    }

    /* ⭐ FIX: chapter rỗng → trả ảnh placeholder thay vì embed */
    if (images.length === 0) {
      console.log("[truyenkomi] ⚠️ Chapter rỗng — " 
        + (chapterTitle || "?") 
        + " | chapterId=" + (chapter.id || "?")
        + " → dùng ảnh placeholder");
      images.push(ERROR_IMG);
    } else {
      console.log("[truyenkomi] parseDetailResponse → " + images.length + " images");
    }

    return JSON.stringify({
      images: images,
      imageFallbacks: imageFallbacks,
      headers: {
        "Referer": BASEURL + "/",
        "Origin": BASEURL
      },
      isEmbed: false
    });
  } catch(e) {
    console.log("[truyenkomi] parseDetailResponse ERROR: " + e.message);
    /* ⭐ Lỗi parse cũng trả ảnh placeholder */
    return JSON.stringify({
      images: [ERROR_IMG],
      headers: { "Referer": BASEURL + "/" },
      isEmbed: false
    });
  }
}
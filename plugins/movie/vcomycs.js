var BASEURL = "https://vcomycs.cc";
var RESTAPI = BASEURL + "/wp-json/wp/v2/posts";
var SEARCH_SIZE = 100;   /* search lấy 1 lần hết (xem ghi chú mục 2) */

function log(msg) {
  try { console.log("[vcomycs] " + msg); } catch (e) {}
}

/* ═══════════════════════════════════════════════════════════════════════
   MANIFEST
   ═══════════════════════════════════════════════════════════════════════ */
function getManifest() {
  try {
    return JSON.stringify({
      "id": "vcomycs",
      "name": "Vcomycs [MANGA]",
      "version": "1.2",
      "author": "Alokillgtv",
      "info": "Đọc truyện tranh từ Vcomycs.cc — kho truyện WordPress, danh sách chương đầy đủ ngay trên trang chi tiết, ảnh tải nhanh không chặn hotlink.",
      "baseUrl": BASEURL,
      "imageReferer": BASEURL + "/",
      "readerElement": ".chapter-content .chapter-image img",
      "iconUrl": "https://vaxplugin.alokillgtv02.workers.dev/img/icon2/vcomycs.png",
      "headers": {
        "Referer": BASEURL + "/",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
      },
      "isEnabled": true,
      "isAdult": true,
      "adblock": false,
      "type": "MANGA",
      "layoutType": "VERTICAL",
      "playerType": "exoplayer",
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
      "type": "MANGA",
      "playerType": "exoplayer"
    });
  }
}

/* ═══════════════════════════════════════════════════════════════════════
   MENU
   ═══════════════════════════════════════════════════════════════════════ */
function getLISTmenu() {
  return `[
    {"link":"/manga/","name":"Manga"},
    {"link":"/manhwa/","name":"Manhwa"},
    {"link":"/manhua/","name":"Manhua"},
    {"link":"/comic/","name":"Comic"},
    {"link":"/webtoon/","name":"Webtoon"},
    {"link":"/shounen/","name":"Shounen"},
    {"link":"/seinen/","name":"Seinen"},
    {"link":"/shoujo/","name":"Shoujo"},
    {"link":"/josei/","name":"Josei"},
    {"link":"/action/","name":"Action"},
    {"link":"/adventure/","name":"Adventure"},
    {"link":"/fantasy/","name":"Fantasy"},
    {"link":"/romance/","name":"Romance"},
    {"link":"/comedy/","name":"Comedy"},
    {"link":"/drama/","name":"Drama"},
    {"link":"/horror/","name":"Horror"},
    {"link":"/mystery/","name":"Mystery"},
    {"link":"/psychological/","name":"Psychological"},
    {"link":"/supernatural/","name":"Supernatural"},
    {"link":"/slice-of-life/","name":"Slice of Life"},
    {"link":"/school-life/","name":"School Life"},
    {"link":"/sports/","name":"Sports"},
    {"link":"/historical/","name":"Historical"},
    {"link":"/martial-arts/","name":"Martial Arts"},
    {"link":"/ecchi/","name":"Ecchi"},
    {"link":"/harem/","name":"Harem"},
    {"link":"/dam-my/","name":"Đam Mỹ"},
    {"link":"/ngon-tinh/","name":"Ngôn Tình"},
    {"link":"/chuyen-sinh/","name":"Chuyển Sinh"},
    {"link":"/xuyen-khong/","name":"Xuyên Không"},
    {"link":"/co-dai/","name":"Cổ Đại"},
    {"link":"/hien-dai/","name":"Hiện Đại"},
    {"link":"/tinh-huong/","name":"Tình Huống"},
    {"link":"/truyen-mau/","name":"Truyện Màu"},
    {"link":"/anime/","name":"Anime"},
    {"link":"/duoi-100-chuong/","name":"Dưới 100 chương"},
    {"link":"/duoi-1000-chuong/","name":"Dưới 1000 chương"},
    {"link":"/tren-1000-chuong/","name":"Trên 1000 chương"}
  ]`;
}

function buildMenu(menuStr, type) {
  var menuArray;
  try { menuArray = JSON.parse(menuStr); } catch (e) { return []; }
  if (!menuArray || !menuArray.length) return [];
  var out = [];
  for (var i = 0; i < menuArray.length; i++) {
    var it = menuArray[i];
    if (!it || !it.link || !it.name) continue;
    var slug = String(it.link).trim();
    if (slug.indexOf("/") !== 0) slug = "/" + slug;
    var name = String(it.name).trim();
    if (type === "list") out.push({ "slug": slug, "title": name, "type": "Grid" });
    else out.push({ "slug": slug, "name": name });
  }
  return out;
}

function getHomeSections() {
  try {
    return JSON.stringify([
      { "slug": "/", "title": "Mới Cập Nhật", "type": "Horizontal" },
      { "slug": "/manga/", "title": "Manga", "type": "Grid" },
      { "slug": "/manhwa/", "title": "Manhwa", "type": "Grid" },
      { "slug": "/truyen-mau/", "title": "Truyện Màu", "type": "Horizontal" },
      { "slug": "/tren-1000-chuong/", "title": "Trên 1000 Chương", "type": "Horizontal" }
    ]);
  } catch (e) {
    return JSON.stringify([]);
  }
}

function getPrimaryCategories() {
  try { return JSON.stringify(buildMenu(getLISTmenu())); }
  catch (e) { return JSON.stringify([]); }
}

function getFilterConfig() {
  try {
    var menu = buildMenu(getLISTmenu(), "list");
    return JSON.stringify({ "category": menu });
  } catch (e) {
    return JSON.stringify({ "category": [] });
  }
}

/* ═══════════════════════════════════════════════════════════════════════
   URL BUILDERS
   ═══════════════════════════════════════════════════════════════════════ */
function abs(u) {
  if (!u) return "";
  u = String(u).trim();
  if (u.indexOf("http") === 0) return u;
  if (u.indexOf("//") === 0) return "https:" + u;
  if (u.indexOf("/") !== 0) u = "/" + u;
  return BASEURL + u;
}

/* Giải HTML entities — host có decodeHTMLtext nhưng plugin vẫn phải tự
   an toàn (một số bản QuickJS không expose global này). */
function decodeEntities(s) {
  if (!s) return "";
  s = String(s);
  if (typeof decodeHTMLtext === "function") {
    try { return decodeHTMLtext(s); } catch (e) {}
  }
  return s
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
    .replace(/&#(\d+);/g, function (m, d) {
      try { return String.fromCharCode(parseInt(d, 10)); } catch (e) { return m; }
    });
}

/* Lấy page từ filtersJson.
   App QuickJS có thể trả JSON KHÔNG có dấu nháy:  {page:5}
   App web (tv/*-plugin-loader.js) trả JSON chuẩn:       {"page":5}
   → thử parse thường, thử vá key, cuối cùng regex. */
function getPageArg(filtersJson) {
  if (!filtersJson) return 1;
  var s = String(filtersJson);

  var filters = null;
  try { filters = JSON.parse(s); } catch (e) {}

  if (!filters || typeof filters !== "object") {
    try {
      var fixed = s.replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":').replace(/:\s*,/g, ":null,");
      filters = JSON.parse(fixed);
    } catch (e) {}
  }

  if (filters && typeof filters === "object") {
    var n = parseInt(filters.page, 10) || parseInt(filters.paged, 10) || 0;
    if (n > 0) return n;
  }

  var m = s.match(/["']?(?:page|paged)["']?\s*[:=]\s*["']?(\d+)/i);
  return m ? (parseInt(m[1], 10) || 1) : 1;
}

/* Lấy page hiện tại từ URL (dùng khi parser cần currentPage) */
function getPageFromUrl(url) {
  if (!url) return 1;
  var m = String(url).match(/[?&](?:paged|page)=(\d+)/i);
  return m ? parseInt(m[1], 10) || 1 : 1;
}

function getUrlList(slug, filtersJson) {
  try {
    var page = getPageArg(filtersJson);
    var path = (slug && String(slug).trim()) ? String(slug).trim() : "/";
    if (path.indexOf("http") === 0) return path;
    if (path.indexOf("/") !== 0) path = "/" + path;
    path = path.replace(/\/+$/, "");
    if (!path) path = "";            /* slug = "/" → phân trang ở /page/N/ */

    /* ⭐ WordPress canonical: /<slug>/page/<N>/
       (dạng /page/<N>/<slug>/ bị 301 về trang chủ — đã test) */
    var url = BASEURL + (page > 1 ? path + "/page/" + page + "/" : path + "/");
    return url;
  } catch (e) {
    log("getUrlList[err]: " + e);
    return BASEURL;
  }
}

function getUrlSearch(keyword, filtersJson) {
  try {
    var kw = encodeURIComponent(String(keyword || "").trim());
    if (!kw) return BASEURL;
    return RESTAPI + "?search=" + kw + "&per_page=" + SEARCH_SIZE + "&_embed=1";
  } catch (e) {
    log("getUrlSearch[err]: " + e);
    return BASEURL;
  }
}

function getUrlDetail(slug, datasend) {
  try {
    if (!slug) return "";
    var s = String(slug).trim();
    if (s.indexOf("http") === 0) {
      /* URL tuyệt đối: vẫn phải giữ dấu "/" cuối — WordPress 301 nếu thiếu */
      return s.replace(/\/+$/, "") + "/";
    }
    if (s.indexOf("/") !== 0) s = "/" + s;
    s = s.replace(/\/+$/, "");
    if (!s) return BASEURL + "/";
    /* ⭐ LUÔN có dấu "/" cuối: /<slug> trả 301, /<slug>/ mới trả 200 */
    return BASEURL + s + "/";
  } catch (e) {
    log("getUrlDetail[err]: " + e);
    return "";
  }
}

function getUrlCategories() { return BASEURL; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

/* ═══════════════════════════════════════════════════════════════════════
   LỌC ẢNH RÁC
   ═══════════════════════════════════════════════════════════════════════ */
var AD_PATTERNS = [
  /quang[-_]?cao/i, /banner/i, /logo/i, /avatar/i, /popup/i,
  /advert/i, /sponsor/i, /khuyen[-_]?mai/i, /promo/i, /ad_/i, /adv_/i,
  /gstatic\.com/i, /googleapis\.com/i, /googleusercontent\.com/i,
  /googletag/i, /doubleclick/i, /favicon/i, /placeholder/i,
  /thumb-default/i, /loading\.(?:gif|png)/i
];

function isBadImage(src) {
  if (!src) return true;
  var s = String(src).trim();
  if (!s) return true;
  if (s.toLowerCase().indexOf("data:") === 0) return true;
  if (s.indexOf("http") !== 0 && s.indexOf("/") !== 0) return true;
  for (var i = 0; i < AD_PATTERNS.length; i++) {
    if (AD_PATTERNS[i].test(s)) return true;
  }
  return false;
}

/* ═══════════════════════════════════════════════════════════════════════
   PARSE LIST  (HTML)
   ═══════════════════════════════════════════════════════════════════════ */
function parseListResponse(html, url) {
  try {
    var $doc = _$(html);
    var items = [];
    /* ⭐ Dedupe: trang chủ render 4 khối .comics-section (Mới cập nhật +
       Top Tháng/Tuần/Ngày) — cùng một truyện có thể xuất hiện ở nhiều khối.
       Giữ lần xuất hiện ĐẦU TIÊN để không lặp card. */
    var seen = {};

    $doc.find(".comic-item").each(function () {
      var link = this.find("a.comic-link").first().attr("href");
      if (!link) return;

      var title = this.find("h3.comic-title a").first().attr("title") ||
                  this.find("h3.comic-title a").first().text().trim() ||
                  this.find("img.thumbnail").first().attr("alt") || "";
      title = String(title).trim();
      if (!title) return;

      var img = this.find("img.thumbnail").first();
      var poster = img.attr("data-src") || img.attr("src") || "";
      poster = abs(poster);

      var quality = this.find(".comic-tag").first().text().trim() || "";
      var lastCh = this.find(".comic-chapter-last a").first().text().trim() || "";
      if (!lastCh) lastCh = this.find(".comic-chapter-last").first().text().trim() || "";
      var totalCh = this.find(".comic-chapter-last a").first().attr("title") || "";

      var id = String(link).replace(BASEURL, "").replace(/\/+$/, "");
      if (id.indexOf("/") !== 0) id = "/" + id;
      /* id là slug dạng /<slug-truyen> — getUrlDetail sẽ nối BASEURL */
      if (/\/chapter-\d+\/?$/i.test(id)) return;

      if (seen[id]) return;
      seen[id] = 1;

      items.push({
        "id": id,
        "title": title,
        "posterUrl": poster,
        "backdropUrl": poster,
        "description": "",
        "year": "",
        "quality": quality,
        "episode_current": lastCh,
        "lang": "VI",
        "datasend": totalCh
      });
    });

    /* ⭐ Tổng số trang — chỉ coi là phân trang khi trang CÓ khối pagination.
       Trang chủ "/" là landing page gồm 4 khối .comics-section, KHÔNG có
       phân trang — nếu báo totalPages=9999 thì user cuộn mãi thấy trùng.
       (Đã test: / và /page/2/ và /page/3/ đều không có .pagination-container) */
    var totalPages = 1;
    var raw = String(html || "");
    var hasPager = /class="[^"]*pagination-container/i.test(raw)
                || /class="[^"]*page-numbers/i.test(raw);
    if (hasPager) {
      var re = /page\/(\d+)\//g, m;
      while ((m = re.exec(raw)) !== null) {
        var n = parseInt(m[1], 10) || 0;
        if (n > totalPages) totalPages = n;
      }
    }

    return JSON.stringify({
      "items": items,
      "pagination": {
        "currentPage": getPageFromUrl(url),
        "totalPages": totalPages
      }
    });
  } catch (e) {
    log("parseListResponse[err]: " + e);
    return JSON.stringify({
      "items": [{ "id": url || "error", "title": "Lỗi: " + e, "posterUrl": "" }],
      "pagination": { "currentPage": 1, "totalPages": 1 }
    });
  }
}

/* ═══════════════════════════════════════════════════════════════════════
   PARSE SEARCH  (WordPress REST API — JSON)
   ═══════════════════════════════════════════════════════════════════════ */
function parseSearchResponse(html, url) {
  try {
    var posts;
    try { posts = JSON.parse(html); }
    catch (e) {
      log("parseSearchResponse: không parse được JSON → " + e);
      posts = null;
    }
    if (!posts || !posts.length) {
      return JSON.stringify({ "items": [], "pagination": { "currentPage": 1, "totalPages": 1 } });
    }

    var items = [];
    for (var i = 0; i < posts.length; i++) {
      var p = posts[i];
      if (!p || !p.link) continue;

      var title = "";
      if (p.title && p.title.rendered) {
        title = String(decodeEntities(p.title.rendered)).trim();
      }
      if (!title) title = String(p.slug || "").replace(/-/g, " ");
      if (!title) continue;

      var poster = "";
      var emb = p._embedded || {};
      if (emb["wp:featuredmedia"] && emb["wp:featuredmedia"][0]) {
        var fm = emb["wp:featuredmedia"][0];
        if (fm.media_details && fm.media_details.sizes &&
            fm.media_details.sizes.medium_large && fm.media_details.sizes.medium_large.source_url) {
          poster = fm.media_details.sizes.medium_large.source_url;
        } else if (fm.media_details && fm.media_details.sizes &&
                   fm.media_details.sizes.medium && fm.media_details.sizes.medium.source_url) {
          poster = fm.media_details.sizes.medium.source_url;
        } else {
          poster = fm.source_url || "";
        }
      }

      var id = String(p.link).replace(BASEURL, "").replace(/\/+$/, "");
      if (id.indexOf("/") !== 0) id = "/" + id;

      /* Gom tên thể loại từ _embedded["wp:term"] */
      var genres = [];
      if (emb["wp:term"] && emb["wp:term"].length) {
        for (var g = 0; g < emb["wp:term"].length; g++) {
          var group = emb["wp:term"][g];
          if (!group || !group.length) continue;
          for (var t = 0; t < group.length && genres.length < 4; t++) {
            if (group[t] && group[t].name && genres.indexOf(group[t].name) === -1) {
              genres.push(group[t].name);
            }
          }
        }
      }

      var desc = "";
      if (p.excerpt && p.excerpt.rendered) {
        /* excerpt.rendered là HTML → bỏ thẻ, giải entity, gộp khoảng trắng */
        desc = decodeEntities(String(p.excerpt.rendered).replace(/<[^>]+>/g, " "))
                 .replace(/\s+/g, " ").trim();
        if (desc.length > 300) desc = desc.slice(0, 300);
      }

      items.push({
        "id": id,
        "title": title,
        "posterUrl": poster,
        "backdropUrl": poster,
        "description": desc,
        "year": "",
        "quality": genres.join(", "),
        "episode_current": "",
        "lang": "VI"
      });
    }

    return JSON.stringify({
      "items": items,
      "pagination": { "currentPage": 1, "totalPages": 1 }
    });
  } catch (e) {
    log("parseSearchResponse[err]: " + e);
    return JSON.stringify({ "items": [], "pagination": { "currentPage": 1, "totalPages": 1 } });
  }
}

/* ═══════════════════════════════════════════════════════════════════════
   PARSE DETAIL  (HTML) — servers[0].episodes = danh sách chương
   ═══════════════════════════════════════════════════════════════════════ */
function parseMovieDetail(html, url) {
  try {
    var $doc = _$(html);

    var title = $doc.find("h1.comic-title-detail").first().text().trim() || "";
    var original = $doc.find("h2.comic-original-title").first().text().trim() || "";
    if (!title) title = $doc.find("h1").first().text().trim() || "";

    var poster = $doc.find(".comic-image-container img").first().attr("src") ||
                 $doc.find(".comic-image-container img").first().attr("data-src") || "";
    poster = abs(poster);

    var status = $doc.find(".comic-info__status").first().text().trim() || "";
    var badge = $doc.find(".comic-status-badge").first().text().trim() || "";
    if (!status) status = badge;

    var views = $doc.find(".comic-info__views span").first().text().trim() || "";
    var rating = $doc.find(".comic-info__rating .rating").first().text().trim() || "";

    /* Tác giả: .comic-info__fact có label "Tác giả" */
    var author = "";
    $doc.find(".comic-info__fact").each(function () {
      if (author) return;
      var label = this.find(".comic-info__fact-label").first().text().trim();
      if (label && label.toLowerCase().indexOf("tác giả") !== -1) {
        author = this.find(".comic-info__fact-value a").first().text().trim() ||
                 this.find(".comic-info__fact-value").first().text().trim();
      }
    });

    var updated = "";
    $doc.find(".comic-info__fact").each(function () {
      if (updated) return;
      var label = this.find(".comic-info__fact-label").first().text().trim();
      if (label && label.toLowerCase().indexOf("cập nhật") !== -1) {
        updated = this.find(".comic-info__fact-value").first().text().trim();
      }
    });

    var genres = [];
    $doc.find(".comic-info__genres a").each(function () {
      var g = this.text().trim();
      if (g) genres.push(g);
    });

    var description = $doc.find(".post-content").first().text().replace(/\s+/g, " ").trim();
    if (!description) description = $doc.find(".content-detail").first().text().replace(/\s+/g, " ").trim();
    description = decodeEntities(description);
    if (description.length > 2000) description = description.slice(0, 2000);

    /* ─── DANH SÁCH CHƯƠNG ───
       Site render toàn bộ chương trong a.episode-item, theo thứ tự GIẢM dần.
       Phải sắp TĂNG dần và slug PHẢI DUY NHẤT (App dựa vào slug để
       đánh dấu đã đọc + lưu vị trí trang). */
    var list = [];
    var seen = {};

    $doc.find("a.episode-item").each(function () {
      var href = this.attr("href");
      if (!href) return;
      href = abs(href);

      var m = href.match(/\/chapter-(\d+)\/?$/i);
      if (!m) return;
      var num = parseInt(m[1], 10);

      var key = "c" + num;
      if (seen[key]) return;
      seen[key] = 1;

      var name = this.find(".episode-number").first().text().trim();
      if (!name) name = "Chapter " + num;
      if (name.length > 60) name = "Chapter " + num;

      list.push({ "id": href, "name": name, "slug": key, "n": num });
    });

    list.sort(function (a, b) { return a.n - b.n; });

    var episodes = [];
    for (var i = 0; i < list.length; i++) {
      episodes.push({
        "id": list[i].id,
        "name": list[i].name,
        "slug": list[i].slug
      });
    }

    /* totalPages = 1: danh sách chương nằm trọn trong 1 trang chi tiết */
    var servers = [{
      "name": "Danh sách chương (" + episodes.length + ")",
      "episodes": episodes
    }];

    return JSON.stringify({
      "id": url || "",
      "title": title || "Không có tiêu đề",
      "originName": original,
      "posterUrl": poster,
      "backdropUrl": poster,
      "description": description,
      "quality": "",
      "year": "",
      "rating": rating,
      "status": status,
      "category": genres.join(", "),
      "episode_current": episodes.length ? (episodes.length + " chương") : "",
      "servers": servers,
      "duration": "",
      "casts": author,
      "director": author,
      "country": "",
      "lang": "VI",
      "extra": "",
      "views": views,
      "updated": updated
    });
  } catch (e) {
    log("parseMovieDetail[err]: " + e);
    return JSON.stringify({
      "id": "error",
      "title": "Lỗi: " + e,
      "description": String(url || "") + "\n" + e,
      "servers": []
    });
  }
}

/* ═══════════════════════════════════════════════════════════════════════
   PARSE CHAPTER → DANH SÁCH ẢNH
   ═══════════════════════════════════════════════════════════════════════ */
function parseDetailResponse(html, url, datasend) {
  try {
    var $doc = _$(html);
    var images = [];
    var imageFallbacks = {};

    $doc.find(".chapter-image img").each(function () {
      var raw = this.attr("data-src") || this.attr("src") || this.attr("data-original") || "";
      var alt = this.attr("data-original") || this.attr("src") || "";
      var src = abs(raw);
      if (isBadImage(src)) return;
      var au = alt ? abs(alt) : "";
      if (au && au !== src && !isBadImage(au)) imageFallbacks[src] = [au];
      images.push(src);
    });

    /* Dự phòng: quét mọi <img> trong khối chapter-content */
    if (!images.length) {
      $doc.find(".chapter-content img").each(function () {
        var raw = this.attr("data-src") || this.attr("src") || "";
        var alt = this.attr("data-original") || this.attr("src") || "";
        var src = abs(raw);
        if (isBadImage(src)) return;
        var au = alt ? abs(alt) : "";
        if (au && au !== src && !isBadImage(au)) imageFallbacks[src] = [au];
        images.push(src);
      });
    }

    /* Dự phòng cuối: mọi <img> có trong /chapter-image/ */
    if (!images.length) {
      var raw = String(html || "");
      var re = /\/chapter-image\/[^"'\s<>]+\.(?:jpg|jpeg|png|webp|avif)/gi, m;
      while ((m = re.exec(raw)) !== null) {
        var u = abs(m[0]);
        if (isBadImage(u)) continue;
        if (images.indexOf(u) === -1) images.push(u);
      }
    }

    if (!images.length) {
      throw new Error("Không tìm thấy ảnh trong " + String(url || "").slice(0, 120));
    }

    log("parseDetailResponse: " + images.length + " ảnh | " +
        images[0].slice(0, 90));

    return JSON.stringify({
      "url": "",
      "isEmbed": false,
      "images": images,
      "imageFallbacks": imageFallbacks,
      "headers": {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        "Referer": BASEURL + "/",
        "Origin": BASEURL,
        "Block-Ads": "false",
        "Block-Css": ""
      }
    });
  } catch (e) {
    log("parseDetailResponse[err]: " + e);
    /* KHÔNG trả về link mp4 — type MANGA thì App sẽ đưa vào native reader */
    return JSON.stringify({ "url": "", "isEmbed": false, "images": [], "headers": {} });
  }
}

function parseEmbedResponse(html, url) {
  return JSON.stringify({ "url": url, "isEmbed": false });
}

function parseCategoriesResponse(html) {
  try { return JSON.stringify(buildMenu(getLISTmenu())); }
  catch (e) { return JSON.stringify([]); }
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }

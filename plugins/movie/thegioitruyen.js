/* ═══════════════════════════════════════════════════════════════
   THẾ GIỚI TRUYỆN PLUGIN — VAAPP MANGA
   Nguồn: https://thegioitruyen.vn (WordPress + tgt-comic-sync)
   ═══════════════════════════════════════════════════════════════ */

var BASEURL = "https://thegioitruyen.vn";

/* ─────────── HELPER ─────────── */
function _decodeEntities(s) {
  if (!s) return "";
  return String(s)
    .replace(/&#(\d+);/g, function(m, n){ return String.fromCharCode(parseInt(n, 10)); })
    .replace(/&#x([0-9a-fA-F]+);/g, function(m, h){ return String.fromCharCode(parseInt(h, 16)); })
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function _normWs(s) {
  return String(s || "").replace(/\s+/g, " ").trim();
}

function _absUrl(u) {
  if (!u) return "";
  u = _decodeEntities(String(u).trim());
  if (!u) return "";
  if (u.indexOf("http") === 0) return u;
  if (u.indexOf("//") === 0) return "https:" + u;
  if (u.indexOf("/") === 0) return BASEURL + u;
  return BASEURL + "/" + u;
}

function _extractChapNum(slug) {
  if (!slug) return 0;
  var m = String(slug).match(/chap-([\d.]+)/);
  if (!m) return 0;
  var n = parseFloat(m[1]);
  return isNaN(n) ? 0 : n;
}

function _buildUrl(slug, page) {
  page = parseInt(page) || 1;
  var s = String(slug || "").trim();

  /* Full URL */
  if (s.indexOf("http") === 0) {
    var qIdx = s.indexOf("?");
    var basePath = qIdx > 0 ? s.substring(0, qIdx) : s;
    var queryStr = qIdx > 0 ? s.substring(qIdx) : "";
    var cleanBase = basePath.replace(/\/+$/, "").replace(/\/page\/\d+$/, "");

    if (page > 1) {
      return cleanBase + "/page/" + page + "/" + queryStr;
    }
    return cleanBase + "/" + queryStr;
  }

  /* Relative */
  var clean = s.replace(/^\/+|\/+$/g, "").replace(/\/page\/\d+$/, "");
  if (!clean) {
    if (page > 1) return BASEURL + "/page/" + page + "/";
    return BASEURL + "/";
  }
  if (page > 1) return BASEURL + "/" + clean + "/page/" + page + "/";
  return BASEURL + "/" + clean + "/";
}

/* ═══════════════════════════════════════════════════════════════
   MANIFEST
   ═══════════════════════════════════════════════════════════════ */
function getManifest() {
  try {
    return JSON.stringify({
      "id": "thegioitruyen",
      "name": "Thế Giới Truyện [MANGA]",
      "version": "1.0.1",
      "author": "VAAPP Community",
      "description": "Kho truyện tranh online miễn phí — Manhua, Manhwa, Manga",
      "baseUrl": BASEURL,
      "fallbackUrls": [],
      "imageReferer": BASEURL + "/",
      "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/thegioitruyen.png",
      "isEnabled": true,
      "isAdult": false,
      "type": "MANGA",
      "layoutType": "VERTICAL",
      "playerType": "exoplayer",
      "subtitleCat": false,
      "adblock": false,
      "readerElement": ".tgt-reader-pages img.tgt-reader-page"
    });
  } catch(e) {
    return JSON.stringify({
      "id": "thegioitruyen",
      "name": "Thế Giới Truyện [MANGA]",
      "version": "1.0.0",
      "baseUrl": BASEURL,
      "isEnabled": true,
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
    { slug: "/",                   title: "Truyện Mới Cập Nhật", type: "Horizontal" },
    { slug: "/the-loai/action/",   title: "Action Hot",          type: "Horizontal" },
    { slug: "/the-loai/manhwa/",   title: "Manhwa",              type: "Horizontal" },
    { slug: "/the-loai/manhua/",   title: "Manhua",              type: "Horizontal" },
    { slug: "/the-loai/manga/",    title: "Manga",               type: "Horizontal" },
    { slug: "/the-loai/romance/",  title: "Romance",             type: "Grid" }
  ]);
}

/* ═══════════════════════════════════════════════════════════════
   CATEGORIES — 54 thể loại từ /the-loai/
   ═══════════════════════════════════════════════════════════════ */
function getPrimaryCategories() {
  var cats = [
    { slug: "/the-loai/16/",                     name: "16+" },
    { slug: "/the-loai/action/",                 name: "Action" },
    { slug: "/the-loai/adult/",                  name: "Adult" },
    { slug: "/the-loai/adventure/",              name: "Adventure" },
    { slug: "/the-loai/anime/",                  name: "Anime" },
    { slug: "/the-loai/chuyen-sinh/",            name: "Chuyển Sinh" },
    { slug: "/the-loai/co-dai/",                 name: "Cổ Đại" },
    { slug: "/the-loai/comedy/",                 name: "Comedy" },
    { slug: "/the-loai/comic/",                  name: "Comic" },
    { slug: "/the-loai/cooking/",                name: "Cooking" },
    { slug: "/the-loai/dam-my/",                 name: "Đam Mỹ" },
    { slug: "/the-loai/doujinshi/",              name: "Doujinshi" },
    { slug: "/the-loai/drama/",                  name: "Drama" },
    { slug: "/the-loai/ecchi/",                  name: "Ecchi" },
    { slug: "/the-loai/fantasy/",                name: "Fantasy" },
    { slug: "/the-loai/gender-bender/",          name: "Gender Bender" },
    { slug: "/the-loai/harem/",                  name: "Harem" },
    { slug: "/the-loai/historical/",             name: "Historical" },
    { slug: "/the-loai/horror/",                 name: "Horror" },
    { slug: "/the-loai/josei/",                  name: "Josei" },
    { slug: "/the-loai/live-action/",            name: "Live action" },
    { slug: "/the-loai/manga/",                  name: "Manga" },
    { slug: "/the-loai/manhua/",                 name: "Manhua" },
    { slug: "/the-loai/manhwa/",                 name: "Manhwa" },
    { slug: "/the-loai/martial-arts/",           name: "Martial Arts" },
    { slug: "/the-loai/mature/",                 name: "Mature" },
    { slug: "/the-loai/mecha/",                  name: "Mecha" },
    { slug: "/the-loai/mystery/",                name: "Mystery" },
    { slug: "/the-loai/ngon-tinh/",              name: "Ngôn Tình" },
    { slug: "/the-loai/one-shot/",               name: "One shot" },
    { slug: "/the-loai/psychological/",          name: "Psychological" },
    { slug: "/the-loai/romance/",                name: "Romance" },
    { slug: "/the-loai/school-life/",            name: "School Life" },
    { slug: "/the-loai/sci-fi/",                 name: "Sci-fi" },
    { slug: "/the-loai/seinen/",                 name: "Seinen" },
    { slug: "/the-loai/shoujo/",                 name: "Shoujo" },
    { slug: "/the-loai/shoujo-ai/",              name: "Shoujo Ai" },
    { slug: "/the-loai/shounen/",                name: "Shounen" },
    { slug: "/the-loai/shounen-ai/",             name: "Shounen Ai" },
    { slug: "/the-loai/slice-of-life/",          name: "Slice of Life" },
    { slug: "/the-loai/smut/",                   name: "Smut" },
    { slug: "/the-loai/soft-yaoi/",              name: "Soft Yaoi" },
    { slug: "/the-loai/soft-yuri/",              name: "Soft Yuri" },
    { slug: "/the-loai/sports/",                 name: "Sports" },
    { slug: "/the-loai/supernatural/",           name: "Supernatural" },
    { slug: "/the-loai/tap-chi-truyen-tranh/",   name: "Tạp chí truyện tranh" },
    { slug: "/the-loai/thieu-nhi/",              name: "Thiếu Nhi" },
    { slug: "/the-loai/tragedy/",                name: "Tragedy" },
    { slug: "/the-loai/trinh-tham/",             name: "Trinh Thám" },
    { slug: "/the-loai/truyen-mau/",             name: "Truyện Màu" },
    { slug: "/the-loai/truyen-scan/",            name: "Truyện scan" },
    { slug: "/the-loai/viet-nam/",               name: "Việt Nam" },
    { slug: "/the-loai/webtoon/",                name: "Webtoon" },
    { slug: "/the-loai/xuyen-khong/",            name: "Xuyên Không" }
  ];
  return JSON.stringify(cats);
}

function getFilterConfig() {
  return JSON.stringify({
    category: JSON.parse(getPrimaryCategories())
  });
}

/* ═══════════════════════════════════════════════════════════════
   URL BUILDERS
   ═══════════════════════════════════════════════════════════════ */
function getUrlList(slug, filtersJson) {
  var page = 1;
  try {
    var f = JSON.parse(filtersJson || "{}");
    page = parseInt(f.page) || 1;
    if (f.category) {
      if (Array.isArray(f.category) && f.category.length > 0 && f.category[0].slug) {
        slug = f.category[0].slug;
      } else if (typeof f.category === "string") {
        slug = f.category;
      }
    }
  } catch(e) {}
  return _buildUrl(slug, page);
}

function getUrlSearch(keyword, filtersJson) {
  var page = 1;
  try {
    var f = JSON.parse(filtersJson || "{}");
    page = parseInt(f.page) || 1;
  } catch(e) {}
  var enc = encodeURIComponent(keyword || "");
  if (page > 1) {
    return BASEURL + "/page/" + page + "/?post_type=truyen&s=" + enc;
  }
  return BASEURL + "/?post_type=truyen&s=" + enc;
}

function getUrlDetail(slug) {
  return _absUrl(slug);
}

/* ═══════════════════════════════════════════════════════════════
   PARSE LIST
   ═══════════════════════════════════════════════════════════════ */
function parseListResponse(html, apiUrl) {
  try {
    var $doc = _$(html);
    var items = [];
    var seen = {};

    /* ═══ Trang danh sách thể loại (/the-loai/) ═══ */
    var genreCards = $doc.find(".tgt-genre-card");
    if (genreCards.length > 0) {
      genreCards.each(function() {
        var href = this.attr("href") || "";
        var name = _normWs(this.find(".tgt-genre-name").text());
        var count = _normWs(this.find(".tgt-genre-count").text());
        if (!href || !name) return;
        items.push({
          id: _absUrl(href),
          title: name,
          isCategory: true,
          quality: count
        });
      });
      console.log("[thegioitruyen] parseList → " + items.length + " categories");
      return JSON.stringify({
        items: items,
        pagination: { currentPage: 1, totalPages: 1 }
      });
    }

    /* ═══ Danh sách truyện ═══ */
    $doc.find(".tgt-card").each(function() {
      /* Bỏ qua card trong "Truyện tương tự" / "Cùng tác giả" */
      try {
        var pCls = this.parent().attr("class") || "";
        if (pCls.indexOf("similar-grid") !== -1) return;
      } catch(e) {}

      var thumb = this.find(".tgt-card-thumb").first();
      if (!thumb || thumb.length === 0) return;

      var href = thumb.attr("href") || "";
      if (!href) return;

      var fullId = _absUrl(href);
      if (seen[fullId]) return;
      seen[fullId] = true;

      var img = thumb.find("img").first();
      var posterUrl = _absUrl(img.attr("src") || img.attr("data-src") || "");

      var title = _normWs(this.find(".tgt-card-title").text());
      var chapSpans = this.find(".tgt-card-chap span");
      var episode_current = _normWs(chapSpans.first().text());

      if (!title) return;

      items.push({
        id: fullId,
        title: title,
        posterUrl: posterUrl,
        episode_current: episode_current
      });
    });

    /* ═══ Pagination ═══ */
    var currentPage = 1, totalPages = 1;
    $doc.find(".tgt-pagination .page-numbers").each(function() {
      var cls = this.attr("class") || "";
      var txt = this.text().trim();
      if (cls.indexOf("current") !== -1) {
        var cp = parseInt(txt);
        if (cp) currentPage = cp;
      } else if (cls.indexOf("next") === -1 && cls.indexOf("dots") === -1 && cls.indexOf("prev") === -1) {
        var n = parseInt(txt);
        if (n && n > totalPages) totalPages = n;
      }
    });

    /* Fallback dò /page/N/ trong href */
    if (totalPages === 1) {
      $doc.find("a").each(function() {
        var href = this.attr("href") || "";
        var m = href.match(/\/page\/(\d+)/);
        if (m) {
          var n = parseInt(m[1], 10);
          if (n > totalPages) totalPages = n;
        }
      });
    }

    console.log("[thegioitruyen] parseList → " + items.length + " items | page "
      + currentPage + "/" + totalPages);

    return JSON.stringify({
      items: items,
      pagination: { currentPage: currentPage, totalPages: totalPages }
    });
  } catch(e) {
    console.log("[thegioitruyen] parseListResponse ERROR: " + e.message);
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
   ═══════════════════════════════════════════════════════════════ */
function parseMovieDetail(html, apiUrl, datasend) {
  try {
    var $doc = _$(html);

    var title = _normWs($doc.find("h1.tgt-info-title").text());
    var posterUrl = _absUrl($doc.find(".tgt-info-thumb img").attr("src") || "");
    var description = _normWs($doc.find(".tgt-desc").text());

    /* Meta table: Tác giả + Tình trạng */
    var status = "", author = "";
    $doc.find(".tgt-meta-table tr").each(function() {
      var th = _normWs(this.find("th").text());
      var td = this.find("td");
      if (th === "Tác giả") {
        var aTxt = _normWs(td.find("a").text());
        author = aTxt || _normWs(td.text());
      } else if (th === "Tình trạng") {
        status = _normWs(td.text());
      }
    });

    /* Thể loại dạng Markdown link */
    var cats = [];
    $doc.find(".tgt-genre-tag").each(function() {
      var name = _normWs(this.text());
      var href = this.attr("href") || "";
      if (!name) return;
      cats.push("[" + name + "](" + _absUrl(href) + ")");
    });
    var category = cats.join(", ");

    /* Chapter list — sort tăng dần */
    var list = [];
    $doc.find(".tgt-chapter-item").each(function() {
      var href = this.attr("href") || "";
      if (!href) return;

      /* slug dạng chap-607.7 / chap-443.2 / chap-427 — hỗ trợ cả .html */
      var m = href.match(/\/chap-([\d.]+)(?:\.html)?\/?$/)
           || href.match(/chap-([\d.]+)/);
      if (!m) return;
      var slug = "chap-" + m[1];

      /* Lấy cả text parent — bao gồm suffix "— Ngoại truyện ..." */
      var name = _normWs(this.text());
      if (!name) name = "Chapter " + m[1];

      list.push({
        id: _absUrl(href),
        name: name,
        slug: slug
      });
    });

    list.sort(function(a, b) {
      return _extractChapNum(a.slug) - _extractChapNum(b.slug);
    });

    console.log("[thegioitruyen] parseMovieDetail → " + title + " | " + list.length + " chapters");

    return JSON.stringify({
      id: apiUrl,
      title: title,
      posterUrl: posterUrl,
      description: description,
      status: status,
      casts: author,
      category: category,
      servers: list.length ? [{ name: "Đọc Truyện", episodes: list }] : [],
      datasend: apiUrl
    });
  } catch(e) {
    console.log("[thegioitruyen] parseMovieDetail ERROR: " + e.message);
    return JSON.stringify({
      id: apiUrl || "error",
      title: "Lỗi: " + e.message,
      servers: []
    });
  }
}

/* ═══════════════════════════════════════════════════════════════
   PARSE DETAIL RESPONSE — đọc chương (ảnh)
   ═══════════════════════════════════════════════════════════════ */
function parseDetailResponse(html, apiUrl, datasend) {
  try {
    var $doc = _$(html);
    var images = [];
    var imageFallbacks = {};

    /* Ưu tiên selector chính */
    $doc.find(".tgt-reader-pages img.tgt-reader-page").each(function() {
      var raw = this.attr("data-src") || this.attr("src") || "";
      var alt = this.attr("src") || "";
      if (!raw) return;
      var u = _absUrl(raw);
      var au = alt ? _absUrl(alt) : "";
      if (au && au !== u) imageFallbacks[u] = [au];
      images.push(u);
    });

    /* Fallback 1: mọi img trong khung reader */
    if (!images.length) {
      $doc.find(".tgt-reader-pages img").each(function() {
        var raw = this.attr("data-src") || this.attr("src") || "";
        var alt = this.attr("src") || "";
        if (!raw) return;
        var u = _absUrl(raw);
        var au = alt ? _absUrl(alt) : "";
        if (au && au !== u) imageFallbacks[u] = [au];
        images.push(u);
      });
    }

    /* Fallback 2: quét mọi img (chỉ giữ img có dấu hiệu ảnh chương) */
    if (!images.length) {
      $doc.find("img").each(function() {
        var src = this.attr("data-src") || this.attr("src") || "";
        if (!src) return;
        if (src.indexOf("qq-img-proxy") !== -1
            || /\/\d+\.(jpg|jpeg|png|webp|gif)/i.test(src)) {
          images.push(_absUrl(src));
        }
      });
    }

    /* Loại ảnh rác */
    images = images.filter(function(u) {
      if (!u || typeof u !== "string") return false;
      var low = u.toLowerCase();
      if (low.indexOf("avatar") > -1) return false;
      if (low.indexOf("/logo") > -1) return false;
      if (low.indexOf("/icon") > -1) return false;
      if (low.indexOf("placeholder") > -1) return false;
      return true;
    });

    console.log("[thegioitruyen] parseDetailResponse → " + images.length + " images");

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
    console.log("[thegioitruyen] parseDetailResponse ERROR: " + e.message);
    return JSON.stringify({
      images: [],
      headers: { "Referer": BASEURL + "/" },
      isEmbed: false
    });
  }
}
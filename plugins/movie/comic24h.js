/* ═══════════════════════════════════════════════════════════════
   COMIC24H PLUGIN — VAAPP MANGA
   Nguồn: https://comic24h.com (WordPress + tgt-comic-sync)
   ═══════════════════════════════════════════════════════════════ */

var BASEURL = "https://comic24h.com";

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
    .replace(/&nbsp;/g, " ");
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
  var m = String(slug).match(/chap-(\d+)(?:[.\-](\d+))?/);
  if (!m) return 0;
  var n = parseInt(m[1], 10) || 0;
  var sub = m[2] ? parseInt(m[2], 10) : 0;
  return n + sub / 1000;   /* chap-212.2 = 212.002 < chap-213 */
}

function _buildUrl(slug, page) {
  if (!slug || !String(slug).trim()) {
    return BASEURL + "/";
  }
  var s = String(slug).trim();
  page = parseInt(page) || 1;

  /* Full URL */
  if (s.indexOf("http") === 0) {
    var cleanFull = s.replace(/\/+$/, "").replace(/\/page\/\d+$/, "");
    if (page > 1) return cleanFull + "/page/" + page + "/";
    return cleanFull + "/";
  }

  /* Relative path */
  var clean = s.replace(/^\/+|\/+$/g, "").replace(/\/page\/\d+$/, "");
  if (page > 1) return BASEURL + "/" + clean + "/page/" + page + "/";
  return BASEURL + "/" + clean + "/";
}

/* ═══════════════════════════════════════════════════════════════
   MANIFEST
   ═══════════════════════════════════════════════════════════════ */
function getManifest() {
  try {
    return JSON.stringify({
      "id": "comic24h",
      "name": "Comic24h [MANGA]",
      "version": "1.0.1",
      "author": "VAAPP Community",
      "description": "Kho truyện tranh 10.000+ bộ, cập nhật 24/7",
      "baseUrl": BASEURL,
      "fallbackUrls": [],
      "imageReferer": BASEURL + "/",
      "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/comic24h.png",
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
      "id": "comic24h",
      "name": "Comic24h [MANGA]",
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
    { slug: "/truyen-moi-cap-nhat/", title: "Mới Cập Nhật", type: "Horizontal" },
    { slug: "/truyen-hot/",          title: "Truyện Hot",    type: "Grid" },
    { slug: "/truyen-hoan-thanh/",   title: "Truyện Hoàn Thành", type: "Grid" },
    { slug: "/tinh-trang/sap-ra-mat/", title: "Sắp Ra Mắt",  type: "Grid" }
  ]);
}

/* ═══════════════════════════════════════════════════════════════
   CATEGORIES (thể loại) — hardcode từ trang /the-loai/
   ═══════════════════════════════════════════════════════════════ */
function getPrimaryCategories() {
  var cats = [
    { slug: "/the-loai/16/", name: "16+" },
    { slug: "/the-loai/action/", name: "Action" },
    { slug: "/the-loai/adult/", name: "Adult" },
    { slug: "/the-loai/adventure/", name: "Adventure" },
    { slug: "/the-loai/anime/", name: "Anime" },
    { slug: "/the-loai/chuyen-sinh/", name: "Chuyển Sinh" },
    { slug: "/the-loai/co-dai/", name: "Cổ Đại" },
    { slug: "/the-loai/comedy/", name: "Comedy" },
    { slug: "/the-loai/comic/", name: "Comic" },
    { slug: "/the-loai/cooking/", name: "Cooking" },
    { slug: "/the-loai/dam-my/", name: "Đam Mỹ" },
    { slug: "/the-loai/doujinshi/", name: "Doujinshi" },
    { slug: "/the-loai/drama/", name: "Drama" },
    { slug: "/the-loai/ecchi/", name: "Ecchi" },
    { slug: "/the-loai/fantasy/", name: "Fantasy" },
    { slug: "/the-loai/gender-bender/", name: "Gender Bender" },
    { slug: "/the-loai/harem/", name: "Harem" },
    { slug: "/the-loai/historical/", name: "Historical" },
    { slug: "/the-loai/horror/", name: "Horror" },
    { slug: "/the-loai/josei/", name: "Josei" },
    { slug: "/the-loai/live-action/", name: "Live action" },
    { slug: "/the-loai/manga/", name: "Manga" },
    { slug: "/the-loai/manhua/", name: "Manhua" },
    { slug: "/the-loai/manhwa/", name: "Manhwa" },
    { slug: "/the-loai/martial-arts/", name: "Martial Arts" },
    { slug: "/the-loai/mature/", name: "Mature" },
    { slug: "/the-loai/mecha/", name: "Mecha" },
    { slug: "/the-loai/mystery/", name: "Mystery" },
    { slug: "/the-loai/ngon-tinh/", name: "Ngôn Tình" },
    { slug: "/the-loai/one-shot/", name: "One shot" },
    { slug: "/the-loai/psychological/", name: "Psychological" },
    { slug: "/the-loai/romance/", name: "Romance" },
    { slug: "/the-loai/school-life/", name: "School Life" },
    { slug: "/the-loai/sci-fi/", name: "Sci-fi" },
    { slug: "/the-loai/seinen/", name: "Seinen" },
    { slug: "/the-loai/shoujo/", name: "Shoujo" },
    { slug: "/the-loai/shoujo-ai/", name: "Shoujo Ai" },
    { slug: "/the-loai/shounen/", name: "Shounen" },
    { slug: "/the-loai/shounen-ai/", name: "Shounen Ai" },
    { slug: "/the-loai/slice-of-life/", name: "Slice of Life" },
    { slug: "/the-loai/smut/", name: "Smut" },
    { slug: "/the-loai/soft-yaoi/", name: "Soft Yaoi" },
    { slug: "/the-loai/soft-yuri/", name: "Soft Yuri" },
    { slug: "/the-loai/sports/", name: "Sports" },
    { slug: "/the-loai/supernatural/", name: "Supernatural" },
    { slug: "/the-loai/tap-chi-truyen-tranh/", name: "Tạp chí truyện tranh" },
    { slug: "/the-loai/thieu-nhi/", name: "Thiếu Nhi" },
    { slug: "/the-loai/tragedy/", name: "Tragedy" },
    { slug: "/the-loai/trinh-tham/", name: "Trinh Thám" },
    { slug: "/the-loai/truyen-mau/", name: "Truyện Màu" },
    { slug: "/the-loai/truyen-scan/", name: "Truyện scan" },
    { slug: "/the-loai/viet-nam/", name: "Việt Nam" },
    { slug: "/the-loai/webtoon/", name: "Webtoon" },
    { slug: "/the-loai/xuyen-khong/", name: "Xuyên Không" }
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

    /* ═══ TRANG THỂ LOẠI (/the-loai/) ═══ */
    var genreCards = $doc.find(".tgt-genre-card");
    if (genreCards.length > 0) {
      genreCards.each(function() {
        var href = this.attr("href") || "";
        var name = this.find(".tgt-genre-name").text().trim();
        var count = this.find(".tgt-genre-count").text().trim();
        if (!href || !name) return;
        items.push({
          id: _absUrl(href),
          title: name,
          isCategory: true,
          quality: count
        });
      });
      return JSON.stringify({
        items: items,
        pagination: { currentPage: 1, totalPages: 1 }
      });
    }

    /* ═══ DANH SÁCH TRUYỆN ═══ */
    /* ⭐ FIX: bỏ ">" — dùng descendant selector
       ⭐ FIX: .tgt-card-thumb là <a> trực tiếp, KHÔNG có <a> con
       ⭐ FIX: skip .tgt-card trong .tgt-similar-grid (truyện tương tự) */
    $doc.find(".tgt-card").each(function() {
      /* Skip nếu parent là similar-grid */
      try {
        var parentEl = this.parent();
        var pCls = parentEl.attr("class") || "";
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

      var title = this.find(".tgt-card-title").text().trim();
      var chapSpans = this.find(".tgt-card-chap span");
      var episode_current = chapSpans.first().text().trim();

      if (!title) return;

      items.push({
        id: fullId,
        title: title,
        posterUrl: posterUrl,
        episode_current: episode_current
      });
    });

    /* ═══ PAGINATION ═══ */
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

    /* Fallback — dò /page/N/ trong href khi .page-numbers rỗng */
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

    /* Debug log để verify số item */
    console.log("[comic24h] parseList → " + items.length + " items | page "
      + currentPage + "/" + totalPages);

    return JSON.stringify({
      items: items,
      pagination: { currentPage: currentPage, totalPages: totalPages }
    });
  } catch(e) {
    console.log("[comic24h] parseListResponse ERROR: " + e.message);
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

    var title = $doc.find("h1.tgt-info-title").text().trim();
    var posterUrl = _absUrl($doc.find(".tgt-info-thumb img").attr("src") || "");
    var description = $doc.find(".tgt-desc").text().trim();

    /* Meta table: Tác giả + Tình trạng */
    var status = "", author = "";
    $doc.find(".tgt-meta-table tr").each(function() {
      var th = this.find("th").text().trim();
      var td = this.find("td");
      if (th === "Tác giả") {
        var aTxt = td.find("a").text().trim();
        author = aTxt || td.text().trim();
      } else if (th === "Tình trạng") {
        status = td.text().trim();
      }
    });

    /* Thể loại dạng Markdown link */
    var cats = [];
    $doc.find(".tgt-genre-tag").each(function() {
      var name = this.text().trim();
      var href = this.attr("href") || "";
      if (!name) return;
      cats.push("[" + name + "](" + _absUrl(href) + ")");
    });
    var category = cats.join(", ");

    /* Chapter list — id = URL, slug = chap-N từ URL */
    var list = [];
    $doc.find(".tgt-chapter-list .tgt-chapter-item").each(function() {
      var href = this.attr("href") || "";
      var name = this.find(".tgt-chap-name").text().trim();
      if (!href) return;

      var m = href.match(/chap-([\w-]+?)(?:\.html)?$/);
      var slug = m ? "chap-" + m[1] : href.replace(/[^\w]/g, "-").replace(/-+/g, "-");

      list.push({
        id: _absUrl(href),
        name: name || ("Chapter " + slug.replace(/\D/g, "")),
        slug: slug
      });
    });

    /* Sort tăng dần theo số chương (HTML thường là mới → cũ) */
    list.sort(function(a, b) {
      return _extractChapNum(a.slug) - _extractChapNum(b.slug);
    });

    return JSON.stringify({
      id: apiUrl,
      title: title,
      posterUrl: posterUrl,
      description: description,
      status: status,
      casts: author,
      category: category,
      servers: list.length ? [{ name: "Server", episodes: list }] : [],
      datasend: apiUrl
    });
  } catch(e) {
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

    /* Fallback — quét mọi img có dấu hiệu ảnh chương */
    if (!images.length) {
      $doc.find("img").each(function() {
        var raw = this.attr("data-src") || this.attr("src") || "";
        var alt = this.attr("src") || "";
        if (!raw) return;
        if (raw.indexOf("qq-img-proxy") !== -1
            || /\/\d+\.(jpg|jpeg|png|webp|gif)/i.test(raw)) {
          var u = _absUrl(raw);
          var au = alt ? _absUrl(alt) : "";
          if (au && au !== u) imageFallbacks[u] = [au];
          images.push(u);
        }
      });
    }

    /* Loại bỏ ảnh rác (avatar, icon, logo) */
    images = images.filter(function(u) {
      if (!u || typeof u !== "string") return false;
      var low = u.toLowerCase();
      if (low.indexOf("avatar") > -1) return false;
      if (low.indexOf("/logo") > -1) return false;
      if (low.indexOf("/icon") > -1) return false;
      if (low.indexOf("placeholder") > -1) return false;
      return true;
    });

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
    return JSON.stringify({
      images: [],
      headers: { "Referer": BASEURL + "/" },
      isEmbed: false
    });
  }
}
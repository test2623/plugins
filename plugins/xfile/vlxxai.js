// =============================================================================
// VLXX AI PLUGIN FOR VAX PLAYER
// Website: https://vlxxai.com   (CHỈ domain này còn sống, đừng đổi sang .net/.xyz…)
// =============================================================================
//
// ⚠️ GHI CHÚ SỰ CỐ & KIẾN TRÚC (đọc trước khi sửa — 2026-12)
// -----------------------------------------------------------------------------
// 1. TRANG CÓ CLOUDFLARE + chặn IP datacenter:
//    - curl/fetch trực tiếp từ server/datacenter hay bị 403/404/"Just a moment".
//    - Trên app (IP dân dụng FPT) + vax.local (OkHttp) thường qua được.
//    - Nếu cần cookie: bấm nút "Đăng nhập" trong cài đặt plugin để mở WebView
//      giải Cloudflare 1 lần → lấy cookie cf_clearance qua getCookie().
//
// 2. TẠI SAO getUrlList TRẢ DUMMY "https://example.com/?target=...":
//    - App (movie-module) LUÔN fetch URL do getUrlList trả về trước khi parse.
//    - Ta không muốn app fetch thẳng vlxxai.com (dính CORS/CF) → trả dummy
//      example.com, còn parseListResponse TỰ _fetchHtml(targetUrl) lấy HTML thật
//      (qua httpRequest → vax.local OkHttp, không CORS).
//
// 3. ⚠️ LỖI TỪNG GẶP — "parselist không chạy, không có log gì" (WebView):
//    - Nguyên nhân: code cũ tự chạy `A.useProxy = false` + getUrlList dummy.
//      Trên WebView, fetch(example.com) bị CORS chặn → fetchRaw() throw NGAY
//      (movie-module.list KHÔNG bọc try) → chết trước khi vào parseListResponse
//      → không log dòng [VLXX AI] nào.
//    - FIX 1 (file này): bỏ khối tự tắt proxy. WebView GIỮ useProxy=true
//      (đi qua worker proxy, không CORS). Native OkHttp vẫn fetch thẳng OK.
//    - FIX 2 (tv/hookplugin.js — [VLXXAI-HOOK]): khi raw là dummy example.com/
//      rỗng, hook gọi thẳng parseListResponse nội bộ (parseListResponse tự
//      _fetchHtml target thật) → trả đúng {movies}. Tương tự cho parseDetail.
//    - ⇒ Nếu lại thấy "không log, không list": kiểm tra 2 thứ đó còn tồn tại
//      không (đừng để ai thêm lại useProxy=false; hook trong hookplugin.js).
//
// 4. LUỒNG STREAM:
//    - Trang tập có $.ajax url:'?get_player=1', data:{slug, ep_index}.
//    - parseDetailResponse POST <trang-tập>?get_player=1 → JSON
//      {sources:[{file:".../playlist.m3u8"}]} → trả HLS cho ExoPlayer.
//    - Segment .ts có thể đổi đuôi .png nhưng là TS thật (bắt đầu 0x47),
//      không phải PNG-polyglot.
//
// 5. NẾU TẢI PLUGIN TỪ CDN (movie.html route xxx):
//    - Worker hay CACHE bản cũ ở edge (cf-cache-status: HIT). Luôn kiểm tra
//      bằng URL có ?v=<số> (movie.html dùng v=999). Nếu vẫn cũ → purge cache
//      worker hoặc trỏ sang CDN alokillgtv02 (đã serve đúng).
//
// 6. DEBUG: toàn bộ log có tiền tố [VLXX AI]. Nếu KHÔNG thấy log nào →
//    plugin chưa nạp / chết khi load / fetch chặn trước parser (mục 3).
// =============================================================================

var BASEURL = "https://vlxxai.com";
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
var HDR_SUFFIX = "|Referer=" + encodeURIComponent(BASEURL + "/") + "&User-Agent=" + encodeURIComponent(UA);

var POPUP_HTML = `<div style="
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: stretch;
    min-height: 100%;
    padding: 8px 4px;
    box-sizing: border-box;
    text-align: left;
    line-height: 1.65;
    font-size: 14px;
    gap: 14px;
">
    <p style="margin: 0;">
        Trang <b style="color:#f43f5e">VLXX AI</b> hiện đang bật chế độ bảo vệ chống bot của Cloudflare (<b style="color:#eab308">Just a moment...</b>).
    </p>
    <p style="margin: 0;">
        Để kích hoạt nguồn phim, bạn chỉ cần vào menu cài đặt plugin và nhấn nút <b style="color:#38bdf8">Đăng nhập</b>.
    </p>
    <p style="margin: 0;">
        App sẽ mở WebView trang <b>https://vlxxai.com/</b>. Trình duyệt WebView sẽ tự động giải xác thực Cloudflare trong 2-3 giây. Sau khi trang tải xong, quay lại App để lấy cookie <code>cf_clearance</code> và xem bình thường.
    </p>
</div>`;

function _getEffectiveCookie() {
    try {
        if (typeof getCookie === "function") {
            var urls = [BASEURL, BASEURL + "/", "https://www." + BASEURL.replace(/^https?:\/\//, "").replace(/\/.*$/, "") + "/"];
            for (var i = 0; i < urls.length; i++) {
                var ck = getCookie(urls[i]);
                if (ck && typeof ck === "string" && ck.trim().length > 0) return ck.trim();
            }
        }
    } catch(e) {
        console.log("[VLXX AI] getCookie lỗi: " + e.message);
    }
    return "";
}

function getManifest() {
    return JSON.stringify({
        "id": "vlxxai",
        "name": "VLXX AI",
        "version": "1.2.5",
        "baseUrl": BASEURL + "/?login=1",
        "info": "Nguồn cần xác nhận Cloudflare. Bấm Đăng nhập để mở WebView và lấy cookie. #login",
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/vlxxai.png",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "playerType": "exoplayer",
        "debug": true,
        "author": "alokillgtv",
        "referrer": BASEURL + "/",
        "imageReferer": BASEURL + "/",
        "popup_html": POPUP_HTML
    });
}

function getHomeSections() {
    return JSON.stringify([
        { slug: 'home', title: 'Phim Mới Cập Nhật', type: 'Grid', path: '' }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: 'Trùng Sinh', slug: 'trung-sinh' },
        { name: 'Học Đường', slug: 'hoc-duong' },
        { name: 'Loạn Luân', slug: 'loan-luan' },
        { name: 'Xuyên Không', slug: 'xuyen-khong' },
        { name: 'Hiện Đại', slug: 'hien-ai' },
        { name: 'Công Sở', slug: 'cong-so' },
        { name: 'Cổ Trang', slug: 'co-trang' },
        { name: 'Hệ Thống', slug: 'he-thong' },
        { name: 'Tu Tiên', slug: 'tu-tien' },
        { name: 'Ngoại Tình', slug: 'ngoai-tinh' },
        { name: 'Hấp Diêm', slug: 'hap-diem' }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({});
}

// =============================================================================
// HTTP HELPER (Gọi qua httpRequest native kèm cookie giải Cloudflare)
// =============================================================================

function _fetchHtml(url) {
    if (typeof httpRequest !== "function") {
        console.log("[VLXX AI] httpRequest không khả dụng, dùng URL trực tiếp");
        return "";
    }
    try {
        var cookie = _getEffectiveCookie();
        var headers = {
            "User-Agent": UA,
            "Referer": BASEURL + "/",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
            "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
            "Sec-Ch-Ua": '"Chromium";v="130", "Google Chrome";v="130", "Not?A_Brand";v="99"',
            "Sec-Ch-Ua-Mobile": "?0",
            "Sec-Ch-Ua-Platform": '"Windows"',
            "Sec-Fetch-Dest": "document",
            "Sec-Fetch-Mode": "navigate",
            "Sec-Fetch-Site": "same-origin",
            "Upgrade-Insecure-Requests": "1"
        };
        if (cookie) {
            headers["Cookie"] = cookie;
            console.log("[VLXX AI] Đã gắn Cookie native (len=" + cookie.length + ")");
        } else {
            console.log("[VLXX AI] Chưa có cookie cf_clearance từ Native WebView");
        }

        console.log("[VLXX AI] Đang gửi httpRequest tới: " + url);
        var res = httpRequest(url, {
            method: "GET",
            headers: headers
        });
        if (!res) {
            console.log("[VLXX AI] httpRequest trả về null/undefined");
            return "";
        }
        var status = res.status || (res.isSuccessful ? 200 : 0);
        var body = res.body || "";
        console.log("[VLXX AI] httpRequest hoàn tất | status=" + status + " | len=" + body.length);
        if (body.length > 0) {
            var snippet = body.slice(0, 300).replace(/\r?\n|\r/g, " ");
            console.log("[VLXX AI] HTML xem trước (300 ký tự): " + snippet);
        } else {
            console.log("[VLXX AI] HTML nhận về rỗng (len=0)");
        }

        if (status === 403 || body.indexOf("Just a moment...") !== -1) {
            console.warn("[VLXX AI] ⚠️ Bị Cloudflare chặn (403 Just a moment). Hãy nhấn nút 'Đăng nhập' ở menu cài đặt plugin trên App để mở WebView xác nhận Cloudflare một lần!");
        }

        return body;
    } catch (e) {
        console.log("[VLXX AI] httpRequest ngoại lệ: " + e.message);
        return "";
    }
}

var DUMMY_BASE = "https://example.com/";

function _buildDummyUrl(realUrl) {
    return DUMMY_BASE + "?target=" + encodeURIComponent(realUrl);
}

function _extractTargetUrl(apiUrl, defaultUrl) {
    if (!apiUrl) return defaultUrl || (BASEURL + "/");
    var m = apiUrl.match(/[?&]target=([^&]+)/);
    if (m && m[1]) {
        try { return decodeURIComponent(m[1]); } catch(e) {}
    }
    // Nếu apiUrl không có param target nhưng là vlxxai.com
    if (apiUrl.indexOf(BASEURL) === 0) {
        return apiUrl.split('|')[0];
    }
    return defaultUrl || (BASEURL + "/");
}

// =============================================================================
// URL GENERATION (DÙNG DUMMY URL ĐỂ NATIVE OKHTTP FETCH THÀNH CÔNG 200)
// =============================================================================

// =============================================================================
// THÔNG BÁO TOAST
// =============================================================================

function showToast(msg) {
    try {
        if (typeof toast === "function") {
            toast(msg);
        } else if (typeof SnifferBridge !== "undefined" && SnifferBridge && SnifferBridge.toast) {
            SnifferBridge.toast(msg, 3000);
        } else if (typeof window !== "undefined" && window.SnifferBridge && window.SnifferBridge.toast) {
            window.SnifferBridge.toast(msg, 3000);
        }
    } catch(e) {}
}

function getUrlList(slug, filtersJson) {
    var filters = {};
    try { filters = JSON.parse(filtersJson || "{}"); } catch(e) {}
    var page = parseInt(filters.page || 1, 10);
    var realUrl = "";

    if (!slug || slug === 'home' || slug === '') {
        if (page > 1) {
            realUrl = BASEURL + "/?tab=1&page=" + page;
        } else {
            realUrl = BASEURL + "/";
        }
    } else {
        var cleanSlug = slug.replace(/^\/+|\/+$/g, '');
        if (page > 1) {
            realUrl = BASEURL + "/" + cleanSlug + "?tab=1&page=" + page;
        } else {
            realUrl = BASEURL + "/" + cleanSlug;
        }
    }

    var dummyUrl = _buildDummyUrl(realUrl);
    console.log("[VLXX AI] getUrlList slug=" + slug + " page=" + page + " => Native fetch: " + dummyUrl + " (Target thật: " + realUrl + ")");
    return dummyUrl;
}

function getUrlSearch(keyword, filtersJson) {
    var filters = {};
    try { filters = JSON.parse(filtersJson || "{}"); } catch(e) {}
    var page = parseInt(filters.page || 1, 10);
    var safeKeyword = encodeURIComponent(keyword || "");
    var realUrl = BASEURL + "/search.php?q=" + safeKeyword;
    if (page > 1) {
        realUrl += "&page=" + page;
    }
    var dummyUrl = _buildDummyUrl(realUrl);
    console.log("[VLXX AI] getUrlSearch kw=" + keyword + " => Native fetch: " + dummyUrl);
    return dummyUrl;
}

// Hàm tiện ích fetch GET với đầy đủ headers chuẩn trình duyệt vượt Cloudflare
function _fetchHtml(url, referer) {
    if (typeof httpRequest !== "function" || !url) return "";
    var effCookie = _getEffectiveCookie();
    try {
        var res = httpRequest(url, {
            method: "GET",
            headers: {
                "User-Agent": UA,
                "Cookie": effCookie,
                "Referer": referer || (BASEURL + "/"),
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
                "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
                "Sec-Ch-Ua": '"Chromium";v="130", "Anthropic Chrome";v="130", "Not?A_Brand";v="99"',
                "Sec-Ch-Ua-Mobile": "?0",
                "Sec-Ch-Ua-Platform": '"Windows"',
                "Sec-Fetch-Dest": "document",
                "Sec-Fetch-Mode": "navigate",
                "Sec-Fetch-Site": "same-origin",
                "Upgrade-Insecure-Requests": "1"
            }
        });
        if (res) {
            var body = res.body || "";
            var status = res.status || (res.isSuccessful ? 200 : 0);
            console.log("[VLXX AI] _fetchHtml url=" + url + " | status=" + status + " | len=" + body.length);
            return body;
        }
    } catch (e) {
        console.log("[VLXX AI] _fetchHtml lỗi: " + e.message);
    }
    return "";
}

function getUrlDetail(slug, datasend) {
    if (!slug) return "";
    var target = slug;
    if (target.indexOf("http") !== 0) {
        if (target.charAt(0) !== '/') target = '/' + target;
        target = BASEURL + target;
    }
    var dummyTarget = target;
    if (datasend && typeof datasend === "string" && datasend.charAt(0) === '{') {
        dummyTarget += (dummyTarget.indexOf('?') !== -1 ? '&' : '?') + "_ds=" + encodeURIComponent(datasend);
    }
    var dummyUrl = _buildDummyUrl(dummyTarget);
    console.log("[VLXX AI] getUrlDetail => Native fetch: " + dummyUrl);
    return dummyUrl;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// PARSERS
// =============================================================================

function parseListResponse(html, apiUrl) {
    var targetUrl = _extractTargetUrl(apiUrl, BASEURL + "/");
    var effCookie = _getEffectiveCookie();

    console.log("[VLXX AI] >>> parseListResponse ĐƯỢC GỌI!");
    console.log("[VLXX AI] Target thật cần fetch: " + targetUrl);
    console.log("[VLXX AI] Cookie native len: " + effCookie.length);

    var realHtml = _fetchHtml(targetUrl, BASEURL + "/");

    if (realHtml && (realHtml.indexOf("Just a moment...") !== -1 || realHtml.length < 1000)) {
        console.warn("[VLXX AI] ⚠️ Vẫn dính Cloudflare 403! Vui lòng bấm Đăng nhập để làm mới cookie.");
        showToast("⚠️ Cookie đã hết hạn! Vui lòng bấm Đăng nhập để làm mới.");
    }

    if (!realHtml || realHtml.length < 200) {
        console.log("[VLXX AI] Không có HTML hợp lệ, trả về mảng rỗng");
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }

    var items = [];
    var cardRegex = /<(?:article|div)[^>]*class=["'][^"']*post-card[^"']*["'][\s\S]*?<\/(?:article|div)>/gi;
    var cardMatch;

    while ((cardMatch = cardRegex.exec(realHtml)) !== null) {
        var card = cardMatch[0];

        // Link
        var linkMatch = card.match(/href=["']([^"']+)["']/i);
        var link = linkMatch ? linkMatch[1] : "";
        var cleanSlug = link.replace(BASEURL, "").replace(/^\/+|\/+$/g, "");

        // Title
        var titleMatch = card.match(/class=["']movie-card-title["'][^>]*>([\s\S]*?)<\/h\d>/i)
            || card.match(/alt=["']([^"']+)["']/i)
            || card.match(/title=["']([^"']+)["']/i);
        var title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : "";

        // Thumbnail
        var thumbMatch = card.match(/src=["']([^"']+)["']/i);
        var thumb = thumbMatch ? thumbMatch[1] : "";
        if (thumb && thumb.indexOf("data:image") === 0) thumb = "";
        if (thumb && thumb.indexOf("//") === 0) thumb = "https:" + thumb;

        // Episode & Badge
        var epMatch = card.match(/class=["']ep-status["'][^>]*>([\s\S]*?)<\/span>/i);
        var ep = epMatch ? epMatch[1].replace(/<[^>]+>/g, '').trim() : "";

        var badgeMatch = card.match(/class=["']badge["'][^>]*>([\s\S]*?)<\/span>/i);
        var badge = badgeMatch ? badgeMatch[1].replace(/<[^>]+>/g, '').trim() : "Thuyết Minh";

        if (cleanSlug && title) {
            items.push({
                id: cleanSlug,
                slug: cleanSlug,
                title: title,
                posterUrl: thumb,
                backdropUrl: thumb,
                quality: badge,
                episode_current: ep,
                year: 0
            });
        }
    }

    // Phân trang
    var currentPage = 1;
    var totalPages = 1;

    var curMatch = realHtml.match(/class=["'][^"']*current[^"']*["'][^>]*>(\d+)</i);
    if (curMatch) {
        currentPage = parseInt(curMatch[1], 10);
    }

    var pageRegex = /page=(\d+)/gi;
    var pMatch;
    while ((pMatch = pageRegex.exec(realHtml)) !== null) {
        var pNum = parseInt(pMatch[1], 10);
        if (pNum > totalPages) totalPages = pNum;
    }
    if (currentPage > totalPages) totalPages = currentPage;

    console.log("[VLXX AI] ✅ parseListResponse bóc được: " + items.length + " items | pages=" + totalPages + " | cur=" + currentPage);

    return JSON.stringify({
        items: items,
        pagination: {
            currentPage: currentPage,
            totalPages: totalPages
        }
    });
}

function parseSearchResponse(html, apiUrl) {
    return parseListResponse(html, apiUrl);
}

function parseMovieDetail(html, apiUrl) {
    try {
        var targetUrl = _extractTargetUrl(apiUrl, "");
        console.log("[VLXX AI] >>> parseMovieDetail GỌI | target=" + targetUrl);

        var realHtml = "";
        if (targetUrl) {
            realHtml = _fetchHtml(targetUrl, BASEURL + "/");
        }

        if (!realHtml && html && html.indexOf("ep-item") !== -1) {
            realHtml = html;
        }

        if (!realHtml) {
            console.log("[VLXX AI] parseMovieDetail HTML rỗng");
            return "null";
        }

        // Title
        var titleMatch = realHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)
            || realHtml.match(/<h2[^>]*class=["'][^"']*title[^"']*["'][^>]*>([\s\S]*?)<\/h2>/i);
        var title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : "";

        // Description
        var descMatch = realHtml.match(/id=["']movieContent["'][^>]*>([\s\S]*?)<\/div>/i)
            || realHtml.match(/class=["']movie-desc[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
        var description = descMatch ? descMatch[1].replace(/<[^>]+>/g, '').trim() : "";

        // Poster
        var ogImg = realHtml.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
        var posterUrl = ogImg ? ogImg[1] : "";

        // Movie Slug trích từ targetUrl (ví dụ: /lam-van-vinh-dai-nao... -> lam-van-vinh-dai-nao...)
        var cleanTarget = targetUrl.replace(BASEURL, '').replace(/^\/+|\/+$/g, '').split('?')[0].split('#')[0];
        var movieSlug = cleanTarget.split('/')[0] || "";

        // Episodes
        var episodes = [];
        var epRegex = /<a[^>]*href=["']([^"']+)["'][^>]*class=["'][^"']*ep-item[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi;
        var epMatch;

        while ((epMatch = epRegex.exec(realHtml)) !== null) {
            var epHref = epMatch[1];
            if (epHref.indexOf("http") !== 0) {
                if (epHref.charAt(0) !== '/') epHref = '/' + epHref;
                epHref = BASEURL + epHref;
            }
            var epLabel = epMatch[2].replace(/<[^>]+>/g, '').trim();
            var epSlug = epHref.replace(/\/+$/, '').split('/').pop();
            var numMatch = epLabel.match(/\d+/) || epSlug.match(/tap-(\d+)/) || ["1"];
            var epNum = numMatch[1] || numMatch[0] || "1";

            episodes.push({
                id: epHref,
                name: epLabel || ("Tập " + epNum),
                slug: epSlug,
                datasend: JSON.stringify({ slug: movieSlug, epIndex: epNum, url: epHref })
            });
        }

        // Sắp xếp tập tăng dần
        if (episodes.length > 1) {
            episodes.sort(function(a, b) {
                var numA = parseInt((a.name.match(/\d+/) || [0])[0], 10);
                var numB = parseInt((b.name.match(/\d+/) || [0])[0], 10);
                return numA - numB;
            });
        }

        // Fallback: nếu không thấy tập nào thì tạo tập 1 từ chính URL phim
        if (episodes.length === 0) {
            episodes.push({
                id: targetUrl,
                name: "Tập 1",
                slug: "tap-1",
                datasend: JSON.stringify({ slug: movieSlug, epIndex: "1", url: targetUrl })
            });
        }

        var servers = [{
            name: "Server AI",
            episodes: episodes
        }];

        console.log("[VLXX AI] parseMovieDetail title=" + title + " eps=" + episodes.length + " slug=" + movieSlug);

        return JSON.stringify({
            id: targetUrl,
            title: title || movieSlug,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: description,
            servers: servers,
            quality: "HD",
            lang: "Thuyết Minh",
            year: 0,
            rating: 0,
            casts: "",
            director: "",
            country: "",
            category: "Phim Sex AI",
            status: episodes.length > 0 ? ("Tập " + episodes.length) : "Full"
        });

    } catch (e) {
        console.log("[VLXX AI] parseMovieDetail lỗi: " + e.message);
        return "null";
    }
}

// =============================================================================
// STREAM RESOLUTION
// =============================================================================

function checkLogin() {
  try {
    var ck = _getEffectiveCookie();
    if (!ck) return JSON.stringify({ loggedIn: false, loginUrl: BASEURL + "/?login=1", message: "Chưa có cookie đăng nhập" });
    var html = _fetchHtml(BASEURL + "/", BASEURL + "/");
    var ok = !!html && html.length > 1000 && html.indexOf("Just a moment...") === -1;
    return JSON.stringify({
      loggedIn: ok,
      loginUrl: BASEURL + "/?login=1",
      message: ok ? "" : "Cookie Cloudflare hết hạn hoặc chưa hợp lệ"
    });
  } catch (e) {
    return JSON.stringify({ loggedIn: false, loginUrl: BASEURL + "/?login=1", message: String(e) });
  }
}

function getStreamLink(episodeId, datasend) {
    // Gọi thẳng luồng player, tránh fallback native phải fetch example.com.
    try {
        return parseDetailResponse("", String(episodeId || ""), datasend || "");
    } catch (e) {
        console.log("[VLXX AI] getStreamLink error: " + (e.message || e));
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    }
}

function parseDetailResponse(html, fetchedUrl, datasend) {
    try {
        console.log("[VLXX AI] parseDetailResponse fetchedUrl=" + (fetchedUrl || "") + " | datasend=" + (datasend || ""));

        var targetUrl = _extractTargetUrl(fetchedUrl, "");
        var slug = "";
        var epIndex = "1";

        // 1. Thử lấy từ datasend truyền vào
        var dsObj = null;
        if (datasend && typeof datasend === "string" && datasend.charAt(0) === '{') {
            try { dsObj = JSON.parse(datasend); } catch(e) {}
        }
        if (!dsObj && fetchedUrl && fetchedUrl.indexOf('_ds=') !== -1) {
            try {
                var dsRaw = decodeURIComponent(fetchedUrl.split('_ds=')[1].split('&')[0]);
                dsObj = JSON.parse(dsRaw);
            } catch(e) {}
        }
        if (dsObj && dsObj.slug) {
            slug = dsObj.slug;
            epIndex = dsObj.epIndex || "1";
        }

        // 2. Nếu chưa có slug, trích từ targetUrl
        if (!slug && targetUrl) {
            var clean = targetUrl.replace(BASEURL, '').replace(/^\/+|\/+$/g, '').split('?')[0].split('#')[0];
            var parts = clean.split('/');
            slug = parts[0] || "";
            if (parts.length > 1) {
                var tapM = parts[1].match(/tap-(\d+)/i);
                if (tapM) epIndex = tapM[1];
            }
        }

        // 3. TẢI HTML THẬT CỦA TRANG TẬP PHIM (Ví dụ trang /tap-2)
        var epHtml = "";
        if (targetUrl) {
            epHtml = _fetchHtml(targetUrl, BASEURL + "/");
        }
        if (!epHtml && html && html.indexOf("player") !== -1) {
            epHtml = html;
        }

        // 3a. Kiểm tra nếu trong HTML đã có sẵn link m3u8 (ví dụ ss.cdnz.top/vai/.../playlist.m3u8)
        if (epHtml) {
            var m3u8Direct = epHtml.match(/https?:\/\/[^\s"'<>]+\.m3u8[^\s"'<>]*/i);
            if (m3u8Direct) {
                console.log("[VLXX AI] ✅ Bắt được link m3u8 trực tiếp từ HTML: " + m3u8Direct[0]);
                return JSON.stringify({
                    url: m3u8Direct[0],
                    isEmbed: false,
                    mimeType: "application/x-mpegURL",
                    headers: { "Referer": BASEURL + "/", "User-Agent": UA }
                });
            }

            // 3b. Đọc chính xác slug và ep_index từ script AJAX của chính trang tập phim này
            var ajaxMatch = epHtml.match(/data:\s*\{\s*slug:\s*['"]([^'"]+)['"]\s*,\s*ep_index:\s*['"]?(\d+)['"]?/i);
            if (ajaxMatch) {
                slug = ajaxMatch[1];
                epIndex = ajaxMatch[2];
                console.log("[VLXX AI] ✅ Script trong HTML tập khai báo: slug=" + slug + " | ep_index=" + epIndex);
            } else {
                console.log("[VLXX AI] Không thấy script data: trong HTML tập (len=" + epHtml.length + ")");
            }
        }

        console.log("[VLXX AI] parseDetailResponse xác định: slug=" + slug + " | epIndex=" + epIndex);

        if (!slug) {
            console.log("[VLXX AI] parseDetailResponse không tìm được slug video");
            return JSON.stringify({ url: "", isEmbed: false, headers: {} });
        }

        // 4. HÀM GỌI AJAX ?get_player=1
        var effCookie = _getEffectiveCookie();

        function _callPlayerApi(callUrl, callSlug, callEp) {
            if (typeof httpRequest !== "function") return null;
            var body = "slug=" + encodeURIComponent(callSlug) + "&ep_index=" + encodeURIComponent(callEp);
            console.log("[VLXX AI] POST player: " + callUrl + " | " + body);
            try {
                return httpRequest(callUrl, {
                    method: "POST",
                    headers: {
                        "User-Agent": UA,
                        "Cookie": effCookie,
                        "Referer": targetUrl || (BASEURL + "/" + callSlug),
                        "Origin": BASEURL,
                        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                        "X-Requested-With": "XMLHttpRequest",
                        "Accept": "application/json, text/javascript, */*; q=0.01",
                        "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
                        "Sec-Ch-Ua": '"Chromium";v="130", "Anthropic Chrome";v="130", "Not?A_Brand";v="99"',
                        "Sec-Ch-Ua-Mobile": "?0",
                        "Sec-Ch-Ua-Platform": '"Windows"',
                        "Sec-Fetch-Dest": "empty",
                        "Sec-Fetch-Mode": "cors",
                        "Sec-Fetch-Site": "same-origin"
                    },
                    body: body
                });
            } catch(e) {
                console.log("[VLXX AI] POST player error: " + e.message);
                return null;
            }
        }

        function _extractStreamFromJson(pBody) {
            if (!pBody) return null;
            try {
                var resData = JSON.parse(pBody);
                if (resData.sources && resData.sources.length > 0) {
                    var s0 = resData.sources[0];
                    if (s0.file && s0.file.length > 5) {
                        var isEmb = (s0.type === 'embed');
                        var isHls = (s0.file.indexOf('.m3u8') !== -1);
                        return {
                            url: s0.file,
                            isEmbed: isEmb,
                            mimeType: isHls ? "application/x-mpegURL" : "video/mp4",
                            headers: { "Referer": BASEURL + "/", "User-Agent": UA }
                        };
                    }
                }
                if (resData.link && resData.link.length > 5) {
                    var isEmb2 = (resData.link.indexOf('embed') !== -1 || resData.link.indexOf('iframe') !== -1);
                    return {
                        url: resData.link,
                        isEmbed: isEmb2,
                        mimeType: resData.link.indexOf('.m3u8') !== -1 ? "application/x-mpegURL" : "video/mp4",
                        headers: { "Referer": BASEURL + "/", "User-Agent": UA }
                    };
                }
            } catch(e) {}
            return null;
        }

        var cleanTarget = targetUrl ? targetUrl.split('?')[0].split('#')[0] : (BASEURL + "/" + slug);
        var postUrl = cleanTarget + (cleanTarget.indexOf('?') !== -1 ? '&' : '?') + "get_player=1";

        // Lần 1: Gọi với thông số chuẩn trích xuất từ HTML
        var res1 = _callPlayerApi(postUrl, slug, epIndex);
        var streamObj = res1 ? _extractStreamFromJson(res1.body) : null;

        // Lần 2: Fallback nếu link rỗng, thử gọi với ep_index = 1
        if (!streamObj && epIndex !== "1") {
            console.log("[VLXX AI] Lần 1 link rỗng, thử fallback ep_index=1...");
            var res2 = _callPlayerApi(postUrl, slug, "1");
            streamObj = res2 ? _extractStreamFromJson(res2.body) : null;
        }

        // Lần 3: Fallback nếu vẫn rỗng, thử gọi vào URL gốc của phim (bỏ /tap-N)
        if (!streamObj) {
            var rootMovieUrl = BASEURL + "/" + slug + "?get_player=1";
            console.log("[VLXX AI] Thử fallback URL gốc phim: " + rootMovieUrl);
            var res3 = _callPlayerApi(rootMovieUrl, slug, epIndex);
            streamObj = res3 ? _extractStreamFromJson(res3.body) : null;
        }

        if (streamObj && streamObj.url) {
            console.log("[VLXX AI] ✅ Stream thành công: " + streamObj.url);
            return JSON.stringify(streamObj);
        }

        console.log("[VLXX AI] ❌ Không lấy được stream hợp lệ cho tập này");
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });

    } catch (e) {
        console.log("[VLXX AI] parseDetailResponse error: " + e.message);
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    }
}

function parseEmbedResponse(html, url) {
    try {
        console.log("[VLXX AI] parseEmbedResponse len=" + (html ? html.length : 0));

        // 1. Phản hồi JSON từ ?get_player=1
        if (html && (html.indexOf('"status"') !== -1 || html.indexOf('"link"') !== -1 || html.indexOf('"sources"') !== -1)) {
            try {
                var res = JSON.parse(html);
                if (res.sources && res.sources.length > 0) {
                    var s0 = res.sources[0];
                    var sFile = s0.file || "";
                    if (s0.type === 'embed') {
                        console.log("[VLXX AI] Found embed source: " + sFile);
                        return JSON.stringify({
                            url: sFile,
                            isEmbed: true,
                            headers: { "Referer": BASEURL + "/", "User-Agent": UA }
                        });
                    } else {
                        var isHls = sFile.indexOf('.m3u8') !== -1;
                        console.log("[VLXX AI] Found direct stream from sources: " + sFile);
                        return JSON.stringify({
                            url: sFile,
                            isEmbed: false,
                            mimeType: isHls ? "application/x-mpegURL" : "video/mp4",
                            headers: { "Referer": BASEURL + "/", "User-Agent": UA }
                        });
                    }
                }

                if (res.link) {
                    var vLink = res.link;
                    var isDirect = vLink.indexOf('.m3u8') !== -1 || vLink.indexOf('.mp4') !== -1 || vLink.indexOf('.webp') !== -1;
                    console.log("[VLXX AI] Found res.link: " + vLink + " isDirect=" + isDirect);
                    return JSON.stringify({
                        url: vLink,
                        isEmbed: !isDirect,
                        mimeType: vLink.indexOf('.m3u8') !== -1 ? "application/x-mpegURL" : (isDirect ? "video/mp4" : ""),
                        headers: { "Referer": BASEURL + "/", "User-Agent": UA }
                    });
                }
            } catch (je) {
                console.log("[VLXX AI] parseEmbedResponse JSON parse fail, trying regex");
            }
        }

        // 2. Tìm link video trực tiếp trong HTML embed (JWPlayer hoặc HTML5 video)
        var m3u8Match = html.match(/(https?:\/\/[^\s"'<>\\]+\.m3u8[^\s"'<>\\]*)/i);
        if (m3u8Match) {
            console.log("[VLXX AI] Found m3u8 in embed: " + m3u8Match[1]);
            return JSON.stringify({
                url: m3u8Match[1],
                isEmbed: false,
                mimeType: "application/x-mpegURL",
                headers: { "Referer": BASEURL + "/", "User-Agent": UA }
            });
        }

        var mp4Match = html.match(/(https?:\/\/[^\s"'<>\\]+\.mp4[^\s"'<>\\]*)/i);
        if (mp4Match) {
            console.log("[VLXX AI] Found mp4 in embed: " + mp4Match[1]);
            return JSON.stringify({
                url: mp4Match[1],
                isEmbed: false,
                mimeType: "video/mp4",
                headers: { "Referer": BASEURL + "/", "User-Agent": UA }
            });
        }

        // 3. Tìm iframe embed
        var iframeMatch = html.match(/<iframe[^>]*src=["']([^"']+)["']/i);
        if (iframeMatch && iframeMatch[1] && iframeMatch[1].indexOf('http') === 0) {
            console.log("[VLXX AI] Found iframe embed: " + iframeMatch[1]);
            return JSON.stringify({
                url: iframeMatch[1],
                isEmbed: true,
                headers: { "Referer": BASEURL + "/", "User-Agent": UA }
            });
        }

        console.log("[VLXX AI] parseEmbedResponse không tìm được stream");
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });

    } catch (e) {
        console.log("[VLXX AI] parseEmbedResponse error: " + e.message);
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    }
}

// =============================================================================
// AUTO-CONFIG ADAPTER
// Native (OkHttp, không CORS): tắt proxy để fetch thẳng.
// WebView: GIỮ proxy (useProxy mặc định true) — vì fetch example.com/vlxxai.com
// trực tiếp bị CORS chặn, sẽ throw trước khi vào parseListResponse.
// Hook [VLXXAI-HOOK] trong tv/hookplugin.js sẽ xử lý dummy example.com.
// =============================================================================
if (typeof window !== "undefined" && (window.__VAX_WEB_MODE__ || !window.__VAX_LOCAL_OK)) {
    // WebView/browser mode → KHÔNG tắt proxy
    console.log("[VLXX AI] WebView mode → giữ useProxy (tránh CORS)");
}

// ========================================================
// SIÊU TẦM PHIM VAAPP PLUGIN
// Site đã chuyển sang WordPress + theme sieutamphim (player OK/abyss)
// Xem chi tiết luồng lấy link + lỗi thường gặp: ./sieutamphim_GHI_CHU.md
// ========================================================
// v3.8 (2026-12): GỐC RỄ lỗi "không lấy được danh sách": native GET trang thật
// bằng OkHttp nhận 403 nginx (site chặn dải IP datacenter/Cloudflare) → body null
// → native KHÔNG gọi parser (im lặng). Fix theo README PHẦN II "URL ảo":
//   getUrlList/getUrlSearch/getUrlDetail trả URL proxy tester.../hp?d=<b64>
//   → native GET luôn 200 + HTML thật → parser chạy bình thường.
//   Parser vẫn có refetch dự phòng (httpRequest → worker api/proxy → vax.local).
//   Thêm log rõ [STPhim] để chẩn đoán. KHÔNG đổi logic parse/domain.
// v3.7: refetch trong parser khi body lỗi (giữ).
// ========================================================

var iddomain = "sieutamphim";
NEWDOMAIN = true;

var BASE_URL = "https://www.sieutamphim.fun";
var popup_html = "";

// UA desktop/mobile dùng chung
var STP_UA = "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";

function getManifest() {
    return JSON.stringify({
        "id": "sieutamphim",
        "name": "Sưu Tầm Phim",
        "version": "3.12",
        "baseUrl": BASE_URL,
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/sieutamphim.png",
        "isEnabled": true,
        "isAdult": false,
        "type": "MOVIE",
        "playerType": "exoplayer"
    });
}

function log(msg) {
    var line = "[STPhim] " + msg;
    // Ghi cả console.log (hiện trong log app) LẪN nativeLog (nếu có) để không
    // bị "log nghèo nàn" khi nativeLog không được app bắt.
    try { if (typeof console !== "undefined" && console.log) console.log(line); } catch (e) {}
    try { if (typeof nativeLog !== "undefined") nativeLog(line); } catch (e) {}
}

if (NEWDOMAIN) {
    if (typeof httpRequest === "function") {
        try {
            var res = httpRequest("https://vaxplugin.alokillgtv.workers.dev/jsonStore/domain.json?debug=9780752&time=2323", {
                method: "POST"
            });
            if (res && res.isSuccessful) {
                var resobj = JSON.parse(res.body);
                if (resobj[iddomain] && resobj[iddomain].new) {
                    BASE_URL = String(resobj[iddomain].new).replace(/\/+$/, "");
                }
            }
        } catch (e) { log("domain err: " + e.message); }
    }
}
console.log("[STPhim] BASEURL " + BASE_URL);

// ========================================================
// HELPERS
// ========================================================

function stpAbs(u) {
    if (!u) return "";
    u = String(u).trim();
    if (/^https?:/i.test(u)) return u;
    if (u.indexOf("//") === 0) return "https:" + u;
    return BASE_URL + (u.charAt(0) === "/" ? "" : "/") + u;
}

function stpSlug(url) {
    var s = String(url || "").split("?")[0].split("#")[0].replace(/\/+$/, "");
    return s.substring(s.lastIndexOf("/") + 1);
}

function stpB64Decode(str) {
    var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    var s = String(str || "").replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
    s = s.replace(/=+$/, "");
    var out = "", i = 0;
    while (i < s.length) {
        var c1 = chars.indexOf(s.charAt(i++));
        var c2 = chars.indexOf(s.charAt(i++));
        var c3 = i < s.length ? chars.indexOf(s.charAt(i++)) : -1;
        var c4 = i < s.length ? chars.indexOf(s.charAt(i++)) : -1;
        if (c1 < 0 || c2 < 0) break;
        var b1 = (c1 << 2) | (c2 >> 4);
        out += String.fromCharCode(b1 & 255);
        if (c3 >= 0) {
            var b2 = ((c2 & 15) << 4) | (c3 >> 2);
            out += String.fromCharCode(b2 & 255);
        }
        if (c4 >= 0) {
            var b3 = ((c3 & 3) << 6) | c4;
            out += String.fromCharCode(b3 & 255);
        }
    }
    return out;
}

function stpRot13(s) {
    return String(s || "").replace(/[a-zA-Z]/g, function (c) {
        var base = c <= "Z" ? 90 : 122;
        var x = c.charCodeAt(0) + 13;
        return String.fromCharCode(base >= x ? x : x - 26);
    });
}

// Player abyss: short.ink / abyssplayer → abysscdn
function stpAbyssCdn(u) {
    return String(u || "").replace(
        /https?:\/\/(short\.ink|short\.icu|abyssplayer\.com|player\.abyssplayer\.com|play\.abyssplayer\.com)\//gi,
        "https://abysscdn.com/"
    );
}

// Tải URL bằng IP thiết bị qua vax.local (OK.ru ký link theo IP lúc tải trang)
function stpDeviceFetch(url, headers, method, body) {
    try {
        var h = {}, src = headers || {};
        for (var k in src) if (src.hasOwnProperty(k)) h[k] = src[k];
        if (!h["User-Agent"]) h["User-Agent"] = STP_UA;
        var payload = {
            url: url,
            method: (method || "GET").toUpperCase(),
            headers: h,
            body: body || null,
            sessionId: "vaxpl_sieutamphim",
            via: "direct"
        };
        var b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload))))
            .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
        if (!b64) return "";
        var r = httpRequest("https://vax.local/p?d=" + b64, { method: "GET" });
        if (r && r.isSuccessful && r.body) {
            var out = r.body;
            try {
                var j = JSON.parse(out);
                if (j && typeof j.data === "string") out = j.data;
            } catch (e) {}
            if (out && out.length > 100) return out;
        }
        log("device fetch fail status=" + (r && (r.status || r.statusCode)));
    } catch (e) { log("device fetch err: " + e.message); }
    return "";
}

// Proxy qua worker streamfile: worker vừa ký link OK vừa phát (cùng IP egress)
function stpWorkerProxy(url) {
    return "https://streamfile.alokillgtv04.workers.dev/proxy?url=" + encodeURIComponent(url)
        + "&referer=" + encodeURIComponent("https://ok.ru/")
        + "&origin=" + encodeURIComponent("https://ok.ru");
}

// Chỉ lấy id từ trang ok.ru/videoembed/<id> — KHÔNG dùng param id= của link đã ký
function stpOkPageId(u) {
    var m = String(u || "").match(/ok\.ru\/(?:videoembed|video)\/(\d+)/i);
    return m ? m[1] : "";
}

// Custom-JS: bắt link media trong iframe abysscdn → player native
function buildSnifferJs() {
    return "(function(){"
        + "if(window.__stpSniff)return;window.__stpSniff=1;"
        + "function post(u){try{window.parent.postMessage({__vaxCmd:'url',url:u},'*')}catch(e){}}"
        + "var seen={};"
        + "function grab(u){try{if(!u)return;u=String(u);if(seen[u])return;"
        + "if(!/\\.(mp4|m3u8)(\\?|#|$)/i.test(u))return;seen[u]=1;"
        + "console.log('[STP-SNIFF] '+u.slice(0,160));post(u);}catch(e){}}"
        + "try{var of=window.fetch;window.fetch=function(){try{var a=arguments[0];grab(typeof a==='string'?a:(a&&a.url));}catch(e){}return of.apply(this,arguments);};}catch(e){}"
        + "try{var oo=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u){try{grab(u);}catch(e){}return oo.apply(this,arguments);};}catch(e){}"
        + "var n=0,iv=setInterval(function(){"
        + "try{if(window.jwplayer){var p=window.jwplayer();var it=p&&p.getPlaylistItem&&p.getPlaylistItem();"
        + "if(it){if(it.file)grab(it.file);if(it.sources)for(var i=0;i<it.sources.length;i++)grab(it.sources[i].file);}}}catch(e){}"
        + "try{var vs=document.querySelectorAll('video,source');for(var j=0;j<vs.length;j++){grab(vs[j].src||vs[j].currentSrc);}}catch(e){}"
        + "if(++n>120)clearInterval(iv);},500);"
        + "})();";
}

// ========================================================
// HOME / CATEGORY
// ========================================================

function getHomeSections() {
    return JSON.stringify([
        { slug: "tat-ca-phim", title: "Tất Cả Phim", type: "Grid" },
        { slug: "tu-khoa/phim-bo", title: "Phim Bộ Mới", type: "Horizontal" },
        { slug: "tu-khoa/phim-le", title: "Phim Lẻ Mới", type: "Horizontal" },
        { slug: "tu-khoa/series", title: "Series", type: "Horizontal" },
        { slug: "tu-khoa/movie", title: "Movie", type: "Horizontal" }
    ]);
}

function getPrimaryCategories() {
    return JSON.stringify([
        { name: "Tất Cả Phim", slug: "tat-ca-phim" },
        { name: "Phim Bộ", slug: "tu-khoa/phim-bo" },
        { name: "Phim Lẻ", slug: "tu-khoa/phim-le" },
        { name: "Series", slug: "tu-khoa/series" },
        { name: "Movie", slug: "tu-khoa/movie" },
        { name: "Vietsub", slug: "tu-khoa/vietsub" },
        { name: "Lồng Tiếng", slug: "tu-khoa/dubbing" },
        { name: "Thuyết Minh", slug: "tu-khoa/voice-over" },
        { name: "Phim Việt Nam", slug: "tu-khoa/phim-viet-nam" },
        { name: "Phim Hàn Quốc", slug: "tu-khoa/phim-han-quoc" },
        { name: "Phim Trung Quốc", slug: "tu-khoa/phim-trung-quoc" },
        { name: "Phim Nhật Bản", slug: "tu-khoa/phim-nhat-ban" },
        { name: "Phim Mỹ", slug: "tu-khoa/phim-my" },
        { name: "Phim Thái Lan", slug: "tu-khoa/phim-thai-lan" }
    ]);
}

function getFilterConfig() {
    return JSON.stringify({ sort: [], category: [] });
}

// ========================================================
// URL ẢO (vượt chặn 403 của native)
// --------------------------------------------------------
// Native tự GET trang thật bằng OkHttp (Accept: application/json) → site trả
// 403 nginx (chặn dải IP datacenter/Cloudflare) → native nhận body null và
// KHÔNG gọi parser (im lặng, không list). Theo README (PHẦN II - "URL ảo"):
// getUrlXxx trả về URL proxy luôn HTTP 200 để native fetch OK → parser chạy.
// Dùng /hp?d=<base64url> của worker tester (egress httpie.io, đã verify
// trả 200 + HTML đầy đủ) — URL proxy được nhồi trong tham số d nên native
// GET thẳng là có data. Plugin vẫn có thể refetch nếu body lạc.
// ========================================================
var STP_PROXY = "https://tester.alokillgtv04.workers.dev/hp?d=";
var STP_WORKER_PROXY = "https://tester.alokillgtv04.workers.dev/api/proxy";
var STP_LIST_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7"
};

function stpB64Url(str) {
    try {
        return btoa(unescape(encodeURIComponent(str)))
            .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    } catch (e) { return ""; }
}

// Nhồi URL thật vào payload proxy để native GET trả HTML trang đó (200).
function stpProxyUrl(realUrl) {
    var payload = {
        url: realUrl,
        method: "GET",
        headers: STP_LIST_HEADERS,
        body: null
    };
    var b = stpB64Url(JSON.stringify(payload));
    if (!b) return realUrl;
    return STP_PROXY + b;
}

// Bóc ngược URL THẬT từ URL proxy (/hp?d=<b64>) — dùng cho Referer/Origin khi
// gọi embed.php. Native fetch URL proxy nên tham số url truyền vào parser là
// proxy; phải decode lại URL gốc để Referer đúng, tránh 403.
function stpRealUrl(url) {
    var s = String(url || "");
    var m = s.match(/\/hp\?d=([^&]+)/) || s.match(/\/api\/proxy\?url=([^&]+)/);
    if (!m) return s;
    try {
        if (/\/api\/proxy\?url=/.test(s)) return decodeURIComponent(m[1]);
        var b = m[1].replace(/-/g, "+").replace(/_/g, "/");
        while (b.length % 4) b += "=";
        var json = decodeURIComponent(escape(atob(b)));
        var obj = JSON.parse(json);
        return (obj && obj.url) ? String(obj.url) : s;
    } catch (e) { return s; }
}

// Fetch 1 trang HTML thật (watch/embed). Trên thiết bị, gọi thẳng
// sieutamphim.cloud bị chặn (reset/403) → ưu tiên đi qua proxy /hp.
// ref: Referer cho trang đích (một số trang cần Referer đúng).
function stpFetchDoc(realUrl, ref, accept) {
    var acc = accept || "text/html,application/xhtml+xml,*/*";
    // 1) đi proxy /hp (chắc chắn 200 vì egress httpie.io không bị chặn)
    try {
        var payload = { url: realUrl, method: "GET", headers: {
            "User-Agent": STP_UA, "Accept": acc, "Referer": ref || (BASE_URL + "/")
        }, body: null };
        var b = stpB64Url(JSON.stringify(payload));
        if (b && typeof httpRequest === "function") {
            var rp = httpRequest(STP_PROXY + b, { method: "GET" });
            if (rp && rp.isSuccessful && rp.body && String(rp.body).length > 200) {
                return String(rp.body);
            }
        }
    } catch (e) { log("fetchDoc proxy err: " + e.message); }
    // 2) fallback direct httpRequest (khi proxy lỗi hiếm)
    try {
        if (typeof httpRequest === "function") {
            var r = httpRequest(realUrl, { method: "GET", headers: {
                "User-Agent": STP_UA, "Accept": acc, "Referer": ref || (BASE_URL + "/")
            } });
            if (r && r.isSuccessful && r.body && String(r.body).length > 200) return String(r.body);
        }
    } catch (e2) { log("fetchDoc direct err: " + e2.message); }
    return "";
}

function getUrlList(slug, filtersJson) {
    var filters = {};
    try { filters = JSON.parse(filtersJson || "{}"); } catch (e) {}
    var page = parseInt(filters.page, 10) || 1;
    var s = String(slug || "").replace(/^\/+|\/+$/g, "");
    if (!s) s = "tat-ca-phim";
    var url = BASE_URL + "/" + s + "/";
    if (page > 1) url += "page/" + page + "/";
    var proxied = stpProxyUrl(url);
    log("getUrlList slug=" + s + " page=" + page + " real=" + url + " -> proxy(" + proxied.length + "B)");
    return proxied;
}

function getUrlSearch(keyword, filtersJson) {
    var url = BASE_URL + "/?s=" + encodeURIComponent(keyword || "");
    log("getUrlSearch kw=" + keyword + " -> " + url);
    return stpProxyUrl(url);
}

function getUrlDetail(id) {
    if (!id) { log("getUrlDetail: id rong"); return ""; }
    var s = String(id);
    var real = "";
    if (/^https?:/i.test(s)) real = s;
    else if (/\/tap-[^\/]+-[a-z0-9]+-server/i.test(s)) real = stpAbs(s);
    else {
        var slug = s.replace(/^play-/, "").split("?")[0].replace(/^\/+|\/+$/g, "");
        if (!slug) return "";
        real = BASE_URL + "/xem-phim/" + slug + "/";
    }
    // Episode/tap URL để native fetch cũng đi qua proxy (vượt 403).
    var proxied = stpProxyUrl(real);
    log("getUrlDetail real=" + real + " -> proxy");
    return proxied;
}

// ========================================================
// LIST FETCH FALLBACK
// --------------------------------------------------------
// Native tự fetch trang list bằng OkHttp với Accept: application/json.
// Site (WordPress) đôi khi trả trang 403/lỗi HTML cho request đó → body vào
// parseListResponse KHÔNG có "class=item" → 0 phim. Theo README (PHẦN II,
// "tự gọi httpRequest trong parser"): parser chủ động fetch lại bằng header
// trình duyệt đầy đủ (Accept: text/html, Referer...) rồi fallback worker proxy.
// ========================================================

function stpCountItems(html) {
    return (String(html || "").match(/class="item"/g) || []).length;
}

// httpRequest (IP thiết bị) với header trình duyệt đầy đủ.
function stpTryHttpRequest(url) {
    try {
        if (typeof httpRequest !== "function") return "";
        var r = httpRequest(url, { method: "GET", headers: STP_LIST_HEADERS });
        if (r && r.isSuccessful && r.body) {
            var b = String(r.body);
            try { var j = JSON.parse(b); if (j && typeof j.data === "string") b = j.data; } catch (e) {}
            return b;
        }
        log("httpRequest fetch status=" + (r && (r.status || r.statusCode)));
    } catch (e) { log("httpRequest fetch err: " + e.message); }
    return "";
}

// Worker api/proxy (fallback httprequest.net) — đã verify trả 200 + HTML đầy đủ.
function stpTryWorkerProxy(url) {
    try {
        if (typeof httpRequest !== "function") return "";
        var payload = {
            targetUrl: url,
            method: "GET",
            customHeaders: STP_LIST_HEADERS,
            requestBody: null,
            fallbackOnError: true
        };
        var r = httpRequest(STP_WORKER_PROXY, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-VAX-YB": "deo_co_gi_de_coi" },
            body: JSON.stringify(payload)
        });
        if (r && r.isSuccessful && r.body) {
            var b = String(r.body);
            try {
                var j = JSON.parse(b);
                if (j && j.data != null) b = typeof j.data === "string" ? j.data : JSON.stringify(j.data);
            } catch (e) {}
            return b;
        }
        log("worker fetch status=" + (r && (r.status || r.statusCode)));
    } catch (e) { log("worker fetch err: " + e.message); }
    return "";
}

// Đảm bảo HTML list có item; nếu không thì tự fetch lại (httpRequest → worker → vax.local).
function stpEnsureListHtml(html, url) {
    var b0 = String(html || "");
    if (!url || stpCountItems(b0) > 0) return b0;
    log("list 0 item (body " + b0.length + "B) -> refetch: " + url);
    var b = stpTryHttpRequest(url);
    if (stpCountItems(b) > 0) { log("refetch httpRequest OK items=" + stpCountItems(b)); return b; }
    b = stpTryWorkerProxy(url);
    if (stpCountItems(b) > 0) { log("refetch worker OK items=" + stpCountItems(b)); return b; }
    try {
        var u = url.indexOf("http") === 0 ? url : (BASE_URL + "/" + String(url).replace(/^\/+/, ""));
        var d = stpDeviceFetch(u, STP_LIST_HEADERS);
        if (stpCountItems(d) > 0) { log("refetch vax.local OK items=" + stpCountItems(d)); return d; }
    } catch (e) {}
    log("refetch FAIL, giữ body gốc (items=" + stpCountItems(b0) + ")");
    return b0;
}

// ========================================================
// PARSE LIST
// ========================================================

// Poster trỏ thẳng sieutamphim.cloud bị chặn dải IP (reset/403) như list →
// bọc qua worker proxyimg để tải được ảnh.
function stpProxyImg(u) {
    if (!u || !/^https?:/i.test(u)) return u;
    if (u.indexOf("alokillgtv") > -1 && u.indexOf("proxyimg") > -1) return u;
    return "https://proxyimg.alokillgtv.workers.dev/?url=" + encodeURIComponent(u);
}

function parseListResponse(html, url) {
    try {
        log("parseListResponse: body=" + String(html || "").length + "B items=" + stpCountItems(html) + " url=" + String(url || "").slice(0, 70));
        html = stpEnsureListHtml(html, url);
        var items = [];
        var used = {};
        var chunks = String(html || "").split('class="item"');
        for (var i = 1; i < chunks.length; i++) {
            var block = chunks[i];
            var um = block.match(/href="([^"]*\/xem-phim\/[^"]+)"/i);
            if (!um) continue;
            var url = stpAbs(um[1]);
            if (used[url]) continue;
            used[url] = true;

            var tm = block.match(/class="title"[^>]*>[\s\S]*?<span[^>]*>([\s\S]*?)<\/span>/i)
                || block.match(/alt="([^"]+)"/i);
            var title = tm ? decodeHtmlEntities(tm[1].replace(/<[^>]*>/g, "").trim()) : "Unknown";

            var pm = block.match(/data-src="([^"]+)"/i) || block.match(/src="([^"]+)"/i);
            var poster = pm ? stpProxyImg(stpAbs(pm[1])) : "";

            items.push({
                id: url,
                title: title,
                posterUrl: poster,
                datasend: poster
            });
        }

        return JSON.stringify({
            items: items,
            pagination: { currentPage: 1, totalPages: 999 }
        });
    } catch (e) {
        log("parseList error: " + e.message);
        return JSON.stringify({ items: [], pagination: { currentPage: 1, totalPages: 1 } });
    }
}

function parseSearchResponse(html, url) {
    return parseListResponse(html, url);
}

// ========================================================
// PARSE DETAIL
// ========================================================

// Parse danh sach tap cua server dang mo. Khong gom link doi server trong dropdown.
function stpServerName(code) {
    var names = { kp: "KKPhim", nc: "NguonC", vs: "VSMOV", hx: "Hydrax", ab: "Abyss", ok: "OK.ru" };
    return names[String(code || "").toLowerCase()] || String(code || "").toUpperCase();
}

function stpEpisodeName(raw) {
    var name = String(raw || "").replace(/&amp;/g, "&");
    try { name = decodeURIComponent(name); } catch (e) {}
    name = name.replace(/<[^>]*>/g, "").trim();
    if (/^full$/i.test(name)) return "Full";
    return /^tập\s*/i.test(name) ? name : "Tập " + name;
}

function stpEpisodeNumber(value) {
    var m = String(value || "").match(/(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : Number.MAX_SAFE_INTEGER;
}

function stpParseServers(html) {
    var servers = [], index = {}, order = [], seen = {};
    var anchorRe = /<a\b([^>]*?)href=["']([^"']*\/xem-phim\/[^"']*\/tap-[^"']+-[a-z0-9]+-server\/?)["']([^>]*)>/gi;
    var m;
    while ((m = anchorRe.exec(String(html || ""))) !== null) {
        var attrs = (m[1] || "") + " " + (m[3] || "");
        var href = m[2];
        var cm = attrs.match(/class=["'][^"']*["']/i);
        var cls = cm ? cm[0] : "";
        var isDropdown = /server-dropdown-item/i.test(cls);
        var isEpisode = /ep-card-item/i.test(cls);
        if (isDropdown && !isEpisode) continue;
        var parts = href.match(/\/tap-([^\/]+)-([a-z0-9]+)-server\/?(?:[?#].*)?$/i);
        if (!parts) continue;
        var full = stpAbs(href), code = parts[2].toLowerCase(), rawName = parts[1];
        if (seen[full]) continue;
        seen[full] = true;
        if (!index[code]) {
            index[code] = { name: stpServerName(code), episodes: [] };
            order.push(code);
        }
        index[code].episodes.push({
            id: full,
            name: stpEpisodeName(rawName),
            slug: "tap-" + rawName
        });
    }
    // Một số phiên bản theme không gắn class ep-card-item; chỉ dùng fallback khi chưa parse được.
    if (!order.length) {
        var fallback = /href=["']([^"']*\/xem-phim\/[^"']*\/tap-([^"']+)-([a-z0-9]+)-server\/?)["']/gi;
        while ((m = fallback.exec(String(html || ""))) !== null) {
            var fm = m[1].match(/\/tap-([^\/]+)-([a-z0-9]+)-server\/?(?:[?#].*)?$/i);
            if (!fm) continue;
            var ffull = stpAbs(m[1]), fcode = fm[2].toLowerCase();
            if (seen[ffull]) continue;
            seen[ffull] = true;
            if (!index[fcode]) { index[fcode] = { name: stpServerName(fcode), episodes: [] }; order.push(fcode); }
            index[fcode].episodes.push({ id: ffull, name: stpEpisodeName(fm[1]), slug: "tap-" + fm[1] });
        }
    }
    order.forEach(function (code) {
        index[code].episodes.sort(function (a, b) {
            return stpEpisodeNumber(a.slug) - stpEpisodeNumber(b.slug);
        });
    });
    order.forEach(function (code) { if (index[code].episodes.length) servers.push(index[code]); });
    return servers;
}

function stpParseServerLinks(html) {
    var out = {}, re = /<a\b([^>]*?)href=["']([^"']*\/xem-phim\/[^"']*\/tap-[^"']+-([a-z0-9]+)-server\/?)["']([^>]*)>/gi, m;
    while ((m = re.exec(String(html || ""))) !== null) {
        var attrs = (m[1] || "") + " " + (m[4] || "");
        if (!/server-dropdown-item/i.test(attrs)) continue;
        var code = String(m[3] || "").toLowerCase();
        if (!out[code]) out[code] = stpAbs(m[2]);
    }
    return out;
}

function parseMovieDetail(html, url, datasend) {
    try {
        var page = String(html || "");
        log("parseMovieDetail: body=" + page.length + "B tapLinks=" + ((page.match(/\/tap-[^"']*-server/g) || []).length) + " dataServers=" + /data-servers\s*=/.test(page));
        // Native có thể nhận trang 403/lỗi khi tự fetch detail → body không có
        // link xem-phim/tap. Tự fetch lại bằng header trình duyệt (httpRequest →
        // worker api/proxy) trước khi parse, theo quy ước README.
        if (url && !/\/xem-phim\/[^"']*\/tap-[^"']+-[a-z0-9]+-server/i.test(page)
            && !/data-servers\s*=/.test(page)) {
            log("detail nghi body loi (" + page.length + "B) -> refetch: " + url);
            var rf = stpTryHttpRequest(url);
            if (!/\/xem-phim\//.test(rf) || rf.length < 500) {
                var rf2 = stpTryWorkerProxy(url);
                if (rf2 && rf2.length > (rf ? rf.length : 0)) rf = rf2;
            }
            if (rf && rf.length > page.length) page = rf;
        }
        var movieUrl = (page.match(/<meta property="og:url" content="([^"]+)"/i) || [])[1] || url;
        var servers = stpParseServers(page);
        var epTotal = 0;
        for (var si = 0; si < servers.length; si++) epTotal += servers[si].episodes.length;

        // Trang detail thuong chi co tap dau. Tai watch cua tung server de lay du tap.
        if (typeof httpRequest === "function") {
            var firstEp = page.match(/href=["']([^"']*\/xem-phim\/[^"']*\/tap-[^"']*?-server\/?)["']/i);
            if (firstEp) {
                var watchUrl = stpAbs(firstEp[1]);
                // Trang detail thường chỉ trỏ "tap-0" (tập đặc biệt/placeholder, 1 tập rỗng).
                // Danh sách đầy đủ nằm ở tap-1..N. Thử tap-0 và tap-1..3, chọn bản nhiều tập nhất.
                var baseM = watchUrl.match(/^(https?:\/\/[^\/]+\/xem-phim\/[^\/]+)\/tap-[^\/]+-([a-z0-9]+)-server/i);
                var watchCandidates = [watchUrl];
                if (baseM) {
                    for (var wi = 1; wi <= 3; wi++) {
                        var cand = baseM[1] + "/tap-" + wi + "-" + baseM[2] + "-server";
                        if (cand !== watchUrl) watchCandidates.push(cand);
                    }
                }
                var bestServers = null, bestCount = -1;
                for (var wci = 0; wci < watchCandidates.length; wci++) {
                    try {
                        var candPage = stpFetchDoc(watchCandidates[wci], BASE_URL + "/");
                        if (candPage) {
                            var candServers = stpParseServers(candPage);
                            var cc = 0;
                            for (var csi = 0; csi < candServers.length; csi++) cc += candServers[csi].episodes.length;
                            log("watch " + watchCandidates[wci].slice(-32) + " -> " + cc + " tập");
                            if (cc > bestCount) { bestCount = cc; bestServers = candServers; watchUrl = watchCandidates[wci]; page = candPage; }
                            if (cc > 1) break; // đủ tập thật rồi, khỏi thử tiếp
                        }
                    } catch (eWatch) { log("watch fetch err: " + eWatch.message); }
                }
                if (bestServers) { servers = bestServers; }
            }
            var serverLinks = stpParseServerLinks(page);
            var loaded = {};
            for (var existing = 0; existing < servers.length; existing++) loaded[servers[existing].name] = true;
            for (var code in serverLinks) {
                if (!Object.prototype.hasOwnProperty.call(serverLinks, code)) continue;
                var link = serverLinks[code];
                var already = false;
                for (var si2 = 0; si2 < servers.length; si2++) {
                    if (servers[si2].name === stpServerName(code) && servers[si2].episodes.length > 1) { already = true; break; }
                }
                if (already) continue;
                try {
                    var sbody = stpFetchDoc(link, watchUrl || BASE_URL + "/");
                    if (sbody) {
                        var parsed = stpParseServers(String(sbody));
                        for (var pi = 0; pi < parsed.length; pi++) {
                            var target = null;
                            for (var ti = 0; ti < servers.length; ti++) {
                                if (servers[ti].name === parsed[pi].name) { target = servers[ti]; break; }
                            }
                            if (!target) servers.push(parsed[pi]);
                            else if (parsed[pi].episodes.length > target.episodes.length) target.episodes = parsed[pi].episodes;
                        }
                    }
                } catch (eServer) { log("server " + code + " fetch err: " + eServer.message); }
            }
        }

        // Bỏ episode "tap-0" placeholder (rỗng, không stream) khi server còn tập thật.
        for (var fsx = 0; fsx < servers.length; fsx++) {
            var eps = servers[fsx].episodes;
            if (eps.length > 1) {
                var filtered = [];
                for (var fei = 0; fei < eps.length; fei++) {
                    if (!/^tap-0(?:[\/-]|$)/i.test(String(eps[fei].slug || ""))) filtered.push(eps[fei]);
                }
                if (filtered.length) servers[fsx].episodes = filtered;
            }
        }

        var title = (page.match(/<meta property="og:title" content="([^"]+)"/i) || [])[1] || "";
        title = decodeHtmlEntities(title)
            .replace(/^Xem Phim\s+/i, "")
            .replace(/\s*Mới Nhất\s*$/i, "")
            .replace(/\s*-\s*Siêu Tầm Phim\s*$/i, "")
            .trim();

        var poster = (page.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i) || [])[1]
            || (page.match(/<meta[^>]+content="([^"]+)"[^>]+property="og:image"/i) || [])[1]
            || "";
        if (!poster) {
            var img = page.match(/class="poster-details"[\s\S]*?<img[^>]+(?:src|data-src)="([^"]+)"/i)
                || page.match(/<img[^>]+(?:src|data-src)="([^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/i);
            poster = img ? img[1] : "";
        }
        if (!poster && datasend) poster = datasend;
        poster = stpProxyImg(stpAbs(poster));

        var description = (page.match(/<meta property="og:description" content="([^"]+)"/i) || [])[1] || "";
        description = decodeHtmlEntities(description);

        if (!servers.length) {
            log("No server found: " + movieUrl);
        }

        var out = JSON.stringify({
            id: "",
            title: title || decodeHtmlEntities(stpSlug(movieUrl)),
            posterUrl: poster,
            backdropUrl: poster,
            description: description,
            servers: servers,
            quality: "HD",
            status: "Hoàn tất"
        });
        log("detail: " + (title || movieUrl) + " | servers=" + servers.length);
        for (var sdi = 0; sdi < servers.length; sdi++) {
            var srv = servers[sdi];
            var epNames = [];
            for (var edi = 0; edi < srv.episodes.length; edi++) epNames.push(srv.episodes[edi].slug || srv.episodes[edi].name);
            log("  server[" + sdi + "] " + srv.name + " (" + srv.episodes.length + " tập): " + epNames.slice(0, 12).join(", "));
            if (srv.episodes[0]) log("    ep[0].id=" + String(srv.episodes[0].id || "").slice(0, 110));
        }
        return out;
    } catch (e) {
        log("parseMovieDetail error: " + e.message);
        return JSON.stringify({ servers: [] });
    }
}

// ========================================================
// PARSE STREAM
// ========================================================

// Giải mã entity/html-escape trong JSON của OK.ru
function stpUnescape(s) {
    return String(s || "")
        .replace(/\\u0026/gi, "&").replace(/\\u003d/gi, "=").replace(/\\u002F/gi, "/")
        .replace(/&quot;/g, '"').replace(/&#34;/g, '"').replace(/&#39;/g, "'")
        .replace(/&amp;/g, "&").replace(/\\\//g, "/");
}

// Tìm link phát trong dữ liệu OKVideo (hlsManifestUrl hoặc videos[name=full])
function stpExtractOk(html) {
    var s = stpUnescape(html);
    var m = s.match(/"hlsManifestUrl"\s*:\s*"([^"]+)"/i);
    if (m && m[1]) return { kind: "hls", url: m[1] };
    m = s.match(/"name"\s*:\s*"full"\s*,\s*"url"\s*:\s*"([^"]+)"/i)
        || s.match(/"url"\s*:\s*"(https?:\/\/vd\d+\.okcdn\.ru\/[^"]+)"/i);
    if (m && m[1]) return { kind: "mp4", url: m[1] };
    return null;
}

// Tải trang ok.ru/videoembed/<id> → lấy HLS đã ký (expires/sig)
// QUAN TRỌNG: link ký gắn IP của bên tải trang. Phải tải bằng IP thiết bị
// (vax.local) rồi phát trên thiết bị, nếu không variant/segment trả 400.
function stpResolveOk(url) {
    if (!/ok\.ru\/(?:videoembed|video)\/\d+/i.test(url)) return null;
    var id = stpOkPageId(url);
    if (!id) return null;
    var pageUrl = "https://ok.ru/videoembed/" + id;
    var hdrs = {
        "User-Agent": STP_UA,
        "Referer": "https://ok.ru/",
        "Accept": "text/html,application/xhtml+xml,*/*",
        "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8"
    };

    // 1) IP thiết bị → link ký phát được bằng chính thiết bị
    try {
        var page = stpDeviceFetch(pageUrl, hdrs, "GET");
        if (page) {
            var ok = stpExtractOk(page);
            if (ok) { log("ok device " + ok.kind + ": " + ok.url.slice(0, 140)); return ok; }
            log("ok device: không thấy hlsManifestUrl");
        }
    } catch (e) { log("ok device err: " + e.message); }

    // 2) Fallback: worker ký + worker phát (cùng egress) → tránh 400 do lệch IP
    try {
        var fb = stpOkWorkerFallback(pageUrl);
        if (fb) { log("ok worker " + fb.kind + " (fallback)"); return fb; }
        log("ok worker: không thấy hlsManifestUrl");
    } catch (e2) { log("ok worker err: " + e2.message); }
    return null;
}

// Fallback OK.ru: worker ký link rồi trả variant đã rewrite segment qua worker
function stpOkWorkerFallback(pageUrl) {
    var h = { "User-Agent": STP_UA, "Accept": "text/html,application/xhtml+xml,*/*" };
    var w = httpRequest(stpWorkerProxy(pageUrl), { method: "GET", headers: h });
    if (!w || !w.isSuccessful || !w.body) return null;
    var ok = stpExtractOk(w.body);
    if (!ok) return null;

    if (ok.kind !== "hls") {
        return { kind: "mp4", url: stpWorkerProxy(ok.url) };
    }

    // Tải master qua worker (worker rewrite variant → URL worker)
    var mr = httpRequest(stpWorkerProxy(ok.url), { method: "GET", headers: h });
    if (!mr || !mr.isSuccessful || !mr.body) {
        return { kind: "hls", url: stpWorkerProxy(ok.url) };
    }

    var lines = String(mr.body).split("\n");
    var best = null, bestBw = -1;
    for (var i = 0; i < lines.length; i++) {
        var ln = lines[i].trim();
        if (!/^#EXT-X-STREAM-INF/i.test(ln)) continue;
        var bw = parseInt((ln.match(/BANDWIDTH=(\d+)/i) || [])[1] || "0", 10);
        var uri = "";
        for (var j = i + 1; j < lines.length; j++) {
            var t = lines[j].trim();
            if (!t) continue;
            if (t.charAt(0) !== "#") { uri = t; break; }
        }
        if (uri && bw > bestBw) { bestBw = bw; best = uri; }
    }
    if (!best) return { kind: "hls", url: stpWorkerProxy(ok.url) };

    // Lấy URL variant gốc (worker đã bọc) rồi ép worker rewrite segment
    var vOrig = best;
    var mu = best.match(/[?&]url=([^&]+)/);
    if (mu) { try { vOrig = decodeURIComponent(mu[1]); } catch (e) { vOrig = mu[1]; } }
    if (!/\.m3u8(\?|#|$)/i.test(vOrig)) {
        vOrig += (vOrig.indexOf("?") > -1 ? "&" : "?") + "x=.m3u8";
    }
    return { kind: "hls", url: stpWorkerProxy(vOrig) };
}

var STP_NGUONC_UA = "Mozilla/5.0 (Linux; Android 10; SM-G975F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";
var STP_NGUONC_REF = "https://embed.streamc.xyz/";

function stpOrigin(url) {
    var m = String(url || "").match(/^(https?:\/\/[^\/]+)/i);
    return m ? m[1] : "";
}

function stpPostJson(api, payload, referer) {
    return httpRequest(api, { method: "POST", headers: {
        "Content-Type": "application/json", "Accept": "*/*", "User-Agent": STP_NGUONC_UA,
        "Referer": referer || STP_NGUONC_REF, "Origin": stpOrigin(api)
    }, body: JSON.stringify(payload) });
}

function stpAbsolute(base, rel) {
    rel = String(rel || "").trim();
    if (/^(https?:|data:|blob:)/i.test(rel)) return rel;
    if (rel.indexOf("//") === 0) return "https:" + rel;
    if (rel.charAt(0) === "/") return stpOrigin(base) + rel;
    if (rel.charAt(0) === "#") return base + rel;
    if (rel.charAt(0) === "?") return base.split("?")[0] + rel;
    return base.substring(0, base.lastIndexOf("/") + 1) + rel;
}

function stpAbsPlaylist(text, base) {
    return String(text || "").split(/\r?\n/).map(function (line) {
        var t = line.trim();
        if (!t || t.charAt(0) === "#") {
            return line.replace(/URI="([^"]+)"/g, function (_, u) { return 'URI="' + stpAbsolute(base, u) + '"'; });
        }
        return stpAbsolute(base, t);
    }).join("\n");
}

function stpNguoncResolve(embedUrl) {
    var api = String(embedUrl || "").split("|")[0].replace(/[?&]autoplay=1\b/i, "");
    var boot = null, refs = [STP_NGUONC_REF, BASE_URL + "/"];
    for (var i = 0; i < refs.length && !boot; i++) {
        try {
            var br = stpPostJson(api, { action: "bootstrap", referrer: refs[i], frame_origins: [refs[i].replace(/\/+$/, "")], request_grant: true, playlist_format: "hls", pretty_url: true, path_chunks: true, bootstrap_format: "json" }, refs[i]);
            if (br && (br.status === 200 || br.isSuccessful) && br.body) {
                var bj = typeof br.body === "string" ? JSON.parse(br.body) : br.body;
                if (bj && bj.bootstrap && !bj.turnstileEnabled) boot = bj;
            }
        } catch (e) {}
    }
    if (!boot) throw new Error("NguonC bootstrap failed");
    var requestApi = boot.api || api;
    var ir = stpPostJson(requestApi, { action: "issue", bootstrap: boot.bootstrap, turnstile_response: "", playlist_format: "hls", pretty_url: true, path_chunks: true, frame_origins: [STP_NGUONC_REF.replace(/\/+$/, "")] }, STP_NGUONC_REF);
    if (!ir || !(ir.status === 200 || ir.isSuccessful) || !ir.body) throw new Error("NguonC issue failed");
    var issue = typeof ir.body === "string" ? JSON.parse(ir.body) : ir.body;
    if (!issue.playlist) throw new Error("NguonC playlist missing");
    var pr = httpRequest(issue.playlist, { method: "GET", headers: { "User-Agent": STP_NGUONC_UA, "Referer": STP_NGUONC_REF, "Accept": "*/*" } });
    if (!pr || !(pr.status === 200 || pr.isSuccessful) || !pr.body) throw new Error("NguonC playlist failed");
    var body = stpAbsPlaylist(pr.body, issue.playlist);
    return { kind: "hls", url: issue.playlist, m3u8Content: body, headers: { "User-Agent": STP_NGUONC_UA, "Referer": STP_NGUONC_REF, "Origin": stpOrigin(issue.playlist) } };
}

function stpVsmovResolve(videoUrl) {
    var api = String(videoUrl || "").split("?")[0];
    var origin = stpOrigin(api), idm = api.match(/\/video\/([^\/]+)/i);
    if (!idm) throw new Error("VSMOV id missing");
    var id = idm[1], res = httpRequest(api, { method: "GET", headers: { "User-Agent": STP_UA, "Referer": origin + "/" } });
    var body = res && res.body ? String(res.body) : "";
    var sm = body.match(/signedMasterUrl\s*:\s*["']([^"']+)["']/i);
    return { kind: "hls", url: sm ? sm[1] : origin + "/stream/" + id + "/master.m3u8", headers: { "User-Agent": STP_UA, "Referer": origin + "/" }, subtitles: [] };
}

function stpHydraxUrl(value) {
    var s = String(value || "").replace(/[?&]autoplay=1\b/ig, "");
    var m = s.match(/(?:abyssplayer\.com|short\.ink|short\.icu|abysscdn\.com)\/(?:\?v=)?([^?&#\/]+)/i);
    return m ? "https://abysscdn.com/?v=" + m[1] : s;
}

// Bóc embed.php → embed → player-payload → OK/NguonC/VSMOV/Hydrax
function stpResolvePlayer(watchHtml, watchUrl) {
    try {
        // Trang watch có sẵn link ok.ru/videoembed → ký lại bằng IP thiết bị
        var direct = stpExtractOk(watchHtml);
        if (direct && /ok\.ru\/(?:videoembed|video)\/\d+/i.test(direct.url)) {
            var dOk = stpResolveOk(direct.url);
            if (dOk) return dOk;
        }

        var em = watchHtml.match(/var\s+encodedUrl\s*=\s*"([^"]+)"/i);
        if (!em) em = watchHtml.match(/encodedUrl\s*[:=]\s*"([A-Za-z0-9+\/=_-]+)"/i);
        if (!em) { log("❌ không thấy encodedUrl trong watch page"); return null; }
        log("encodedUrl raw: " + String(em[1]).slice(0, 60) + (em[1] ? "" : " (RỖNG!)"));

        var path = stpB64Decode(em[1]);
        var embedUrl = stpAbs(path);
        log("embed URL: " + embedUrl.slice(0, 160));

        var refs = [watchUrl, BASE_URL + "/"];
        var embedHtml = "";
        for (var i = 0; i < refs.length && !embedHtml; i++) {
            embedHtml = stpFetchDoc(embedUrl, refs[i], "text/html,application/xhtml+xml,*/*");
            if (embedHtml) log("embed body len=" + embedHtml.length + " (ref=" + refs[i].slice(0, 40) + ")");
            else log("embed fetch rỗng ref=" + refs[i].slice(0, 40));
        }
        if (!embedHtml) { log("❌ embed body rỗng"); return null; }

        var inEmbed = stpExtractOk(embedHtml);
        if (inEmbed && /ok\.ru\/(?:videoembed|video)\/\d+/i.test(inEmbed.url)) {
            var iOk = stpResolveOk(inEmbed.url);
            if (iOk) return iOk;
        }

        var pm = embedHtml.match(/name="player-payload"\s+content="([^"]+)"/i)
            || embedHtml.match(/data-payload="([^"]+)"/i);
        if (!pm) { log("❌ không thấy player-payload trong embed"); return null; }

        var payload = stpRot13(stpB64Decode(pm[1]));
        log("payload decoded: " + payload.slice(0, 160));

        var ok = stpResolveOk(payload);
        if (ok) return ok;
        if (/streamc\.xyz\/embed\.php/i.test(payload)) return stpNguoncResolve(payload);
        if (/streamvsmov\.com\/video\//i.test(payload)) return stpVsmovResolve(payload);
        if (/(abyssplayer\.com|short\.ink|short\.icu|abysscdn\.com)/i.test(payload)) {
            log("→ payload là abyss/hydrax");
            return { kind: "hydrax", url: stpHydraxUrl(payload), headers: { "User-Agent": STP_UA, "Referer": "https://abysscdn.com/" } };
        }
        log("→ payload loại khác, qua abyssCdn");
        return { kind: "embed", url: stpAbyssCdn(payload) };
    } catch (e) {
        log("resolve error: " + e.message);
        return null;
    }
}

function stpStreamJson(url, refOverride) {
    var isM3u8 = /\.m3u8(\?|#|$)/i.test(url);
    var cleanUrl = String(url || "").trim();
    var ref = refOverride || (BASE_URL + "/");
    return JSON.stringify({
        url: cleanUrl,
        isEmbed: !isM3u8,
        mimeType: isM3u8 ? "application/x-mpegURL" : "text/html",
        headers: {
            "User-Agent": STP_UA,
            "Referer": ref,
            "Origin": ref.replace(/\/+$/, ""),
            "Custom-Js": buildSnifferJs()
        },
        subtitles: []
    });
}

function stpDirectJson(url, kind) {
    var isHls = kind === "hls" || /\.m3u8(\?|#|$)/i.test(url);
    return JSON.stringify({
        url: url,
        mimeType: isHls ? "application/x-mpegURL" : "video/mp4",
        isEmbed: false,
        headers: {
            "User-Agent": STP_UA,
            "Referer": "https://ok.ru/",
            "Origin": "https://ok.ru"
        },
        subtitles: []
    });
}

// Thử resolve các tập khác cùng server khi tập hiện tại fail (vd tap-0 rỗng).
// realUrl dạng: .../xem-phim/<slug>/tap-<ep>-<code>-server
function stpTrySiblingEpisodes(realUrl) {
    try {
        var m = String(realUrl || "").match(/^(https?:\/\/[^\/]+\/xem-phim\/[^\/]+)\/tap-[^\/]+-([a-z0-9]+)-server/i);
        if (!m) return null;
        var base = m[1], code = m[2];
        var candidates = [];
        for (var e = 1; e <= 4; e++) candidates.push(base + "/tap-" + e + "-" + code + "-server");
        var otherCodes = ["ok", "hx", "ab", "vs", "kp", "nc"];
        for (var ci = 0; ci < otherCodes.length; ci++) {
            if (otherCodes[ci] === code) continue;
            for (var e2 = 1; e2 <= 2; e2++) candidates.push(base + "/tap-" + e2 + "-" + otherCodes[ci] + "-server");
        }
        for (var i = 0; i < candidates.length; i++) {
            var cu = candidates[i];
            var body = "";
            try {
                body = stpFetchDoc(cu, base + "/");
            } catch (e) { }
            if (!body || body.length < 1000) continue;
            var pl = stpResolvePlayer(body, cu);
            if (pl && pl.url) { log("  ✓ tập " + cu.slice(-42) + " có stream"); return pl; }
            log("  ✗ tập " + cu.slice(-42) + " không có stream");
        }
    } catch (e) { log("sibling err: " + e.message); }
    return null;
}

function parseDetailResponse(html, url) {
    var realUrl = stpRealUrl(url);
    log("parseDetailResponse: body=" + String(html || "").length + "B url=" + String(url || "").slice(0, 60) + " real=" + realUrl.slice(0, 80));
    try {
        var page = String(html || "");

        // 1) watch page → embed.php → payload → OK / abyss player / streamc
        // ⚠️ Dùng realUrl (bóc từ proxy) làm Referer — KHÔNG dùng proxy URL.
        var pl = stpResolvePlayer(page, realUrl);
        if (pl) {
            log("→ " + pl.kind + ": " + pl.url.slice(0, 140));
            if (pl.kind === "hls" || pl.kind === "mp4") {
                var direct = JSON.parse(stpDirectJson(pl.url, pl.kind));
                if (pl.m3u8Content) direct.m3u8Content = pl.m3u8Content;
                if (pl.headers) direct.headers = pl.headers;
                if (pl.subtitles) direct.subtitles = pl.subtitles;
                return JSON.stringify(direct);
            }
            // hydrax/abyss: native vaxplayer có HydraxSupport.kt tự bắt abysscdn.com
            // → trả URL gốc video/mp4 isEmbed:false (giống animet/phimlongtieng).
            if (pl.kind === "hydrax") {
                log("→ HYDRAX trả native: " + pl.url);
                return JSON.stringify({ url: pl.url, mimeType: "video/mp4", isEmbed: false, headers: pl.headers || { "User-Agent": STP_UA, "Referer": "https://abysscdn.com/" }, subtitles: [] });
            }
            log("→ EMBED(khác) trả: " + pl.url);
            return stpStreamJson(pl.url);
        }

        // ⭐ FIX "Tập 0 rỗng": trang detail đôi khi trỏ tap-0 là tập placeholder
        // (encodedUrl=""), trong khi tap-1..N mới có stream thật. Khi resolve tap
        // hiện tại fail → tự thử các tap cùng server (tap-1, tap-2...) rồi tap khác.
        var altResolved = stpTrySiblingEpisodes(realUrl);
        if (altResolved) {
            log("→ cứu bằng tập khác: " + altResolved.kind + ": " + altResolved.url.slice(0, 120));
            if (altResolved.kind === "hydrax") {
                log("→ HYDRAX(tập khác) trả native: " + altResolved.url);
                return JSON.stringify({ url: altResolved.url, mimeType: "video/mp4", isEmbed: false, headers: altResolved.headers || { "User-Agent": STP_UA, "Referer": "https://abysscdn.com/" }, subtitles: [] });
            }
            if (altResolved.kind === "hls" || altResolved.kind === "mp4") {
                var d2 = JSON.parse(stpDirectJson(altResolved.url, altResolved.kind));
                if (altResolved.headers) d2.headers = altResolved.headers;
                return JSON.stringify(d2);
            }
            return stpStreamJson(altResolved.url);
        }

        // 2) Trang có iframe thật (loại trừ đoạn code JS nhét iframe mẫu/nối chuỗi)
        var im = page.match(/<iframe\b(?![^>]*decodedUrl)[^>]+src="([^"'\s]+)"/i);
        if (im && im[1] && im[1].length > 5 && im[1].indexOf(url) === -1 && im[1].indexOf("decodedUrl") === -1 && /^https?:\/\//i.test(im[1])) {
            var iu = stpAbs(im[1]);
            log("iframe: " + iu.slice(0, 120));
            return stpStreamJson(iu);
        }

        // 3) m3u8 trực tiếp
        var mm = page.match(/(https?:\/\/[^"'\\\s]+\.m3u8[^"'\\\s]*)/i);
        if (mm && /video\.m3u8\?cmd=videoPlayerCdn/i.test(mm[1]) && !/[?&]sig=/i.test(mm[1])) {
            log("bỏ m3u8 thiếu chữ ký: " + mm[1].slice(0, 120));
            mm = null;
        }
        if (mm) {
            log("m3u8: " + mm[1].slice(0, 120));
            return JSON.stringify({
                url: mm[1],
                mimeType: "application/x-mpegURL",
                isEmbed: false,
                headers: { "User-Agent": STP_UA, "Referer": BASE_URL + "/", "Origin": BASE_URL }
            });
        }

        log("❌ No stream found (real=" + realUrl.slice(0, 80) + ")");
        return JSON.stringify({
            url: url,
            isEmbed: true,
            headers: { "Referer": BASE_URL + "/", "Origin": BASE_URL }
        });
    } catch (e) {
        log("parseDetailResponse error: " + e.message);
        return JSON.stringify({
            url: "https://vaxplugin.alokillgtv.workers.dev/blankvd.mp4",
            mimeType: "video/mp4",
            isEmbed: false,
            headers: {},
            subtitles: []
        });
    }
}

function parseEmbedResponse(html, sourceUrl, datasend) {
    try {
        return parseDetailResponse(html, sourceUrl);
    } catch (e) {
        return JSON.stringify({
            url: "https://vaxplugin.alokillgtv.workers.dev/blankvd.mp4",
            mimeType: "video/mp4",
            isEmbed: false,
            headers: {},
            subtitles: []
        });
    }
}

// ========================================================
// HELPERS
// ========================================================

function decodeHtmlEntities(str) {
    if (!str) return "";
    return String(str)
        .replace(/&#8211;/g, "-").replace(/&#8212;/g, "-")
        .replace(/&#8220;/g, '"').replace(/&#8221;/g, '"')
        .replace(/&#8216;/g, "'").replace(/&#8217;/g, "'")
        .replace(/&#038;/g, "&").replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, " ").trim();
}

function parseCategoriesResponse(raw) {
    try {
        var j = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (Array.isArray(j) && j.length) {
            return JSON.stringify(j.map(function (c) {
                return { slug: c.slug || c.value || '', name: c.name || c.title || '' };
            }));
        }
        return "[]";
    } catch (e) {
        return "[]";
    }
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }

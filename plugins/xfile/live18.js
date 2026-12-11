/* LIVE 18+ - Native plugin
 * Kiến trúc provider registry: thêm nguồn mới = thêm 1 adapter vào SOURCES.
 * Nguồn hiện có: Stripchat (nữ châu Á), CAM4 (public shows).
 */
var LIVE18_UA = "Mozilla/5.0 (Linux; Android 10; SM-G975F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36";
var LIVE18_REF = "https://zh.stripchat.com/robots.txt?vax_live18=1";
var CHATURBATE_BASE = "https://chaturbate.com";
var LIVE18_TAGS = ["tagLanguageChinese", "tagLanguageJapanese", "tagLanguageKorean"];
// Chuyên mục Stripchat mở rộng: [tag API, tiêu đề VI]. Slug dạng "stripchat-<suffix>".
var LIVE18_SC_CATS = [
    { suffix: "vietnamese", tag: "tagLanguageVietnamese", title: "Girl người Việt" },
    { suffix: "european",   tag: "european",              title: "Girl châu Âu" },
    { suffix: "asian",      tag: "ethnicityAsian",        title: "Girl châu Á" },
    { suffix: "chinese",    tag: "tagLanguageChinese",    title: "Girl Trung Quốc" },
    { suffix: "japanese",   tag: "tagLanguageJapanese",   title: "Girl Nhật Bản" },
    { suffix: "korean",     tag: "tagLanguageKorean",     title: "Girl Hàn Quốc" },
    { suffix: "thai",       tag: "tagLanguageThai",       title: "Girl Thái Lan" },
    { suffix: "latino",     tag: "ethnicityLatino",       title: "Girl Mỹ Latinh" },
    { suffix: "ebony",      tag: "ethnicityEbony",        title: "Girl da màu" },
    { suffix: "young",      tag: "ageYoung",              title: "Girl trẻ trung" },
    { suffix: "milf",       tag: "ageMilf",               title: "Girl MILF" }
];
var XLOVECAM_BASE = "https://www.xlovecam.com";
var XLOVECAM_CATS = [
    {slug: "xlovecam-girls", title: "Young women", path: "/en/models/girls/"},
    {slug: "xlovecam-ladies", title: "Ladies", path: "/en/models/ladies/"},
    {slug: "xlovecam-mature", title: "Mature female", path: "/en/models/matures/"},
    {slug: "xlovecam-couples", title: "Couples", path: "/en/models/couples/"},
    {slug: "xlovecam-lesbians", title: "Lesbians", path: "/en/models/lesbians/"},
    {slug: "xlovecam-fetish", title: "Fetish female", path: "/en/models/fetish/"},
    {slug: "xlovecam-trans", title: "Transsexual", path: "/en/models/trans/"},
    {slug: "xlovecam-male", title: "Male", path: "/en/models/gays/"}
];
var SINPARTY_BASE = "https://api.sinparty.com";
var SINPARTY_REF = "https://sinparty.com/";
var NUDELIVE_BASE = "https://nudelive.com";
var NUDELIVE_FEED = NUDELIVE_BASE + "/feed-lite.php";
var LEMONCAMS_BASE = "https://www.lemoncams.com";
var LEMONCAMS_API = "https://api-v2-prod.lemoncams.com/main";
var LEMONCAMS_ASIA = "vn,jp,kr,th,ph,id,my,sg,tw,hk,cn,in";
var LIVE18_CAM4_GENDERS = ["female", "male", "transgender", "couple"];

function live18Json(value, fallback) {
    try { return JSON.parse(String(value || "")); } catch (e) { return fallback; }
}
function live18Array(value) { return Object.prototype.toString.call(value) === "[object Array]"; }
function live18Cover(value) {
    var s = String(value || "").trim();
    return /^https:\/\//i.test(s) ? s : "";
}
function live18Merge(a, b) {
    var o = {}, k;
    for (k in a) if (a.hasOwnProperty(k)) o[k] = a[k];
    for (k in b) if (b.hasOwnProperty(k)) o[k] = b[k];
    return o;
}
function live18Query(url) {
    var out = {}, s = String(url || ""), qi = s.indexOf("?");
    if (qi < 0) return out;
    var parts = s.slice(qi + 1).split("&");
    for (var i = 0; i < parts.length; i++) {
        var kv = parts[i].split("="), key = kv[0], val = kv.slice(1).join("=");
        if (!key) continue;
        try { out[decodeURIComponent(key)] = decodeURIComponent(val); } catch (e) { out[key] = val; }
    }
    return out;
}
function live18GetJson(url, headers) {
    var r = httpRequest(url, {method: "GET", headers: headers, timeout: 20000});
    if (!r || !r.isSuccessful || !r.body) return null;
    return live18Json(r.body, null);
}
function live18Card(room, viewers) {
    return {
        id: room.source + ":" + room.id,
        title: room.username || room.id,
        posterUrl: room.cover || "",
        backdropUrl: room.cover || "",
        quality: "LIVE",
        episode_current: "LIVE",
        isFolder: false,
        datasend: JSON.stringify(room),
        views: Number(viewers) || 0
    };
}
function live18Debug(message) {
    try { if (typeof log === "function") log("[live18] " + String(message)); else if (typeof console !== "undefined" && console.log) console.log("[live18] " + String(message)); } catch (e) {}
}
function live18StreamUrlFor(room) {
    if (!room) return "";
    if (room.streamUrl) return room.streamUrl;
    var src = SOURCES[room.source];
    return src && src.streamUrl ? src.streamUrl(room) : "";
}
function live18CbHeaders() {
    return {"User-Agent": LIVE18_UA, "Accept": "text/html,application/xhtml+xml,application/json", "X-Requested-With": "XMLHttpRequest", "Referer": CHATURBATE_BASE + "/", "Origin": CHATURBATE_BASE};
}
function live18CbHtmlRooms(html) {
    var out = [], seen = {}, s = String(html || ""), re = /(?:https?:\/\/)?(?:www\.)?chaturbate\.com\/([A-Za-z0-9_]+)\/?/gi, rel = /(?:href|data-room|data-username)\s*=\s*["']\/?([A-Za-z0-9_]+)\/?["']/gi, m;
    function add(name) {
        var u = String(name || "").toLowerCase();
        if (!u || seen[u] || /^(about|accounts|affiliates|discover|login|terms|privacy|tags|female|male|couples|trans|room)$/i.test(u)) return;
        seen[u] = 1; out.push({username: String(name), roomUrl: CHATURBATE_BASE + "/" + encodeURIComponent(String(name)) + "/"});
    }
    while ((m = re.exec(s))) add(m[1]);
    while ((m = rel.exec(s))) add(m[1]);
    return out;
}
function live18CbRoom(username, cover) {
    username = String(username || "").replace(/^@/, "");
    if (!username) return null;
    return {source: "chaturbate", id: username, username: username, cover: live18Cover(cover), streamUrl: "", embed: true, roomUrl: CHATURBATE_BASE + "/" + encodeURIComponent(username) + "/"};
}

/* ================= Nguồn: Stripchat ================= */
function live18ScAsian(row, context) {
    var gender = String(row && (row.broadcastGender || row.gender) || "").toLowerCase();
    if (gender && gender !== "female" && gender !== "females") return false;
    var country = String(row && row.country || "").toLowerCase();
    if (/^(cn|tw|jp|kr|hk|mo|sg|my)$/.test(country)) return true;
    var tags = [];
    if (row && live18Array(row.tags)) tags = tags.concat(row.tags);
    if (row && live18Array(row.lastTagsAliases)) tags = tags.concat(row.lastTagsAliases);
    if (row && live18Array(row.tagGroups)) {
        for (var i = 0; i < row.tagGroups.length; i++) if (row.tagGroups[i] && live18Array(row.tagGroups[i].tags)) tags = tags.concat(row.tagGroups[i].tags);
    }
    tags.push(context || "");
    return /chinese|japanese|korean|taiwan|asian|hong[ -]?kong|singapore|malaysia|中国|中文|日本|韩国|台湾|亞洲|亚洲/i.test(tags.join(" "));
}
var STRIPCHAT_CDN = "https://static-proxy.strpst.com";
// Ảnh model Stripchat: ưu tiên live snapshot; fallback CDN + đường dẫn tương đối.
function live18ScImage(row) {
    if (!row) return "";
    var id = String(row.id || "").replace(/[^0-9]/g, "");
    var ts = row.snapshotTimestamp || row.popularSnapshotTimestamp || "";
    if (id && ts && row.status === "public" && row.isLive !== false) {
        return "https://img.doppiocdn.org/snapshot/" + id + "/" + ts;
    }
    var path = row.previewUrlThumbBig || row.previewUrlThumbSmall || row.avatarUrl || "";
    var s = String(path || "").trim();
    if (!s) return "";
    if (/^https?:\/\//i.test(s)) return s;
    return STRIPCHAT_CDN + (s.charAt(0) === "/" ? s : "/" + s);
}
function live18ScRoom(row, context, noFilter) {
    var m = String(row && row.id || "").match(/[1-9]\d{5,11}/), id = m ? m[0] : "";
    if (!id || !row.username || row.status !== "public" || row.isLive !== true) return null;
    if (!noFilter && !live18ScAsian(row, context)) return null;
    return {
        source: "stripchat",
        id: id,
        username: String(row.username),
        stream: String(row.streamName || id),
        hls: String(row.hlsPlaylist || ""),
        cover: live18Cover(live18ScImage(row))
    };
}

/* ================= Nguồn: CAM4 ================= */
function live18Cam4Room(row) {
    var username = String(row && row.username || "");
    if (!/^[A-Za-z0-9_]{1,80}$/.test(username) || !row || row.showType !== "PUBLIC_SHOW") return null;
    var src = String(row.preview && row.preview.src || "");
    return {
        source: "cam4",
        id: username,
        username: username,
        cover: live18Cover(row.preview && row.preview.poster),
        streamUrl: /^https:\/\/.+\.m3u8/i.test(src) ? src : ""
    };
}
function live18Cam4Gender(slug) {
    var g = String(slug || "").replace(/^cam4-?/, "");
    return /^(female|male|transgender|couple)$/.test(g) ? g : "female";
}

/* ================= XloveCam helpers ================= */
function live18XcPage(path) {
    var r = httpRequest("https://www.xlovecam.com" + path, {
        method: "GET",
        headers: {"User-Agent": LIVE18_UA, "Referer": "https://www.xlovecam.com/en/", "Origin": "https://www.xlovecam.com"},
        timeout: 20000
    });
    if (!r || !r.isSuccessful || !r.body) return null;
    var m = String(r.body).match(/<script[^>]+id=["']app-data["'][^>]*>([\s\S]*?)<\/script>/i);
    if (!m) return null;
    return live18Json(m[1], null);
}
function live18XcRoom(x) {
    var id = String(x && x.nickname || "");
    var cover = String(x && x.profileImg || "");
    var hls = String(x && x.hlsPlaylist || "");
    if (!/^[A-Za-z0-9_-]{2,80}$/.test(id) || !cover || !hls || (x.showType !== 1 && x.showType !== "1")) return null;
    return {source: "xlovecam", id: id, username: id, cover: live18Cover(cover), streamUrl: hls};
}
function live18XcPath(slug) {
    for (var i = 0; i < XLOVECAM_CATS.length; i++) if (XLOVECAM_CATS[i].slug === slug) return XLOVECAM_CATS[i].path;
    return "/en/";
}
/* ================= SinParty helpers ================= */
function live18SinpartyList() {
    var r = httpRequest(SINPARTY_BASE + "/v2/web/live-cams/web-rtc", {
        method: "GET",
        headers: {"User-Agent": LIVE18_UA, "Referer": SINPARTY_REF, "Origin": "https://sinparty.com"},
        timeout: 30000
    });
    if (!r || !r.isSuccessful || !r.body) return {rows: []};
    var d = live18Json(r.body, null);
    var data = d && d.data;
    return {rows: (data && live18Array(data.items)) ? data.items : []};
}
function live18SinpartyDetail(id) {
    var r = httpRequest(SINPARTY_BASE + "/v2/web/live-cams/web-rtc/" + encodeURIComponent(id), {
        method: "GET",
        headers: {"User-Agent": LIVE18_UA, "Referer": SINPARTY_REF, "Origin": "https://sinparty.com"},
        timeout: 30000
    });
    if (!r || !r.isSuccessful || !r.body) return null;
    var d = live18Json(r.body, null);
    return d && d.data ? d.data : null;
}
function live18SinpartyRoom(x) {
    if (!x || !x.creator_user_hash || !x.model_hash || !x.slug) return null;
    if (x.live_status !== true && x.isLive !== true) return null;
    if (x.type !== "public") return null;
    var cover = String(x.thumbnail_url || "");
    if (!cover) return null;
    var id = String(x.creator_user_hash);
    if (!/^user[0-9a-f]{8,64}$/.test(id)) return null;
    return {source: "sinparty", id: id, username: String(x.title || x.slug), cover: live18Cover(cover), streamUrl: "", liveUrl: String(x.live_url || "/" + x.slug)};
}

/* ================= Nudelive helpers ================= */
function live18NudeliveList() {
    var r = httpRequest(NUDELIVE_FEED, {
        method: "GET",
        headers: {"User-Agent": LIVE18_UA, "Referer": NUDELIVE_BASE + "/", "Accept": "application/json, text/javascript, */*; q=0.01", "X-Requested-With": "XMLHttpRequest"},
        timeout: 30000
    });
    if (!r || !r.isSuccessful || !r.body) return {rows: []};
    var d = live18Json(r.body, null);
    return {rows: live18Array(d) ? d : []};
}
var ASIAN_CC = {"PH":1,"VN":1,"IN":1,"CN":1,"JP":1,"KR":1,"TH":1,"ID":1,"MY":1,"SG":1,"TW":1,"HK":1,"MN":1,"KZ":1,"BD":1,"PK":1,"LK":1,"NP":1,"MM":1,"KH":1,"LA":1,"BN":1};
function live18NudeliveRoom(x) {
    if (!x || !x.username) return null;
    var cc = String(x.country || "").toUpperCase();
    if (!ASIAN_CC[cc]) return null;
    var u = String(x.username);
    var slug = u.toLowerCase().replace(/_/g, "-");
    var cover = "https://thumb.live.mmcdn.com/ri/" + u + ".jpg";
    return {source: "nudelive", id: u, username: String(x.display_name || x.n || u), cover: cover, streamUrl: NUDELIVE_BASE + "/cam/" + encodeURIComponent(slug) + "/", embed: true};
}

/* ================= LemonCams helpers ================= */
function live18LemonHeaders() {
    return {"User-Agent": LIVE18_UA, "Referer": LEMONCAMS_BASE + "/", "Origin": LEMONCAMS_BASE};
}
function live18LemonApi(params) {
    var q = [], k;
    params = params || {};
    for (k in params) if (params.hasOwnProperty(k) && params[k] !== null && params[k] !== "") q.push(encodeURIComponent(k) + "=" + encodeURIComponent(String(params[k])));
    var r = httpRequest(LEMONCAMS_API + "?" + q.join("&"), {method: "GET", headers: live18LemonHeaders(), timeout: 30000});
    return r && r.isSuccessful && r.body ? live18Json(r.body, null) : null;
}
function live18LemonCustomJs() {
    return "(function(){if(window.__VAX_LEMON_HOOK__)return;window.__VAX_LEMON_HOOK__=1;var done=false,failed=false;function h(){return {Referer:'https://www.lemoncams.com/',Origin:'https://www.lemoncams.com'};}function log(s){try{if(window.SnifferBridge&&typeof SnifferBridge.log==='function')SnifferBridge.log('[LemonCams] '+s);}catch(e){}}function toast(s){try{if(window.SnifferBridge&&typeof SnifferBridge.toast==='function'){SnifferBridge.toast(s,3500);return;}if(window.parent&&window.parent!==window)window.parent.postMessage({__vaxCmd:'toast',msg:s},'*');}catch(e){}}function stop(s){if(failed)return;failed=true;log(s);toast(s);try{if(window.SnifferBridge&&typeof SnifferBridge.onFailed==='function')SnifferBridge.onFailed('NOT_FOUND');}catch(e){}try{if(window.VaxExoNative&&typeof VaxExoNative.stop==='function')VaxExoNative.stop();}catch(e){}try{if(window.parent&&window.parent!==window)window.parent.postMessage({__vaxCmd:'url',url:'https://0.0.0.0/stop.m3u8'},'*');}catch(e){}try{if(window.SnifferBridge&&typeof SnifferBridge.play==='function')SnifferBridge.play('https://0.0.0.0/stop.m3u8','');}catch(e){}}function abs(u){try{return new URL(String(u||''),document.baseURI||location.href).href;}catch(e){return String(u||'');}}function blocked(t){return /not available in your (country|region)|unavailable in your (country|region)|not available for viewing|access (denied|restricted)|you are not allowed|this (model|cam|room|stream) is (offline|unavailable|not available)|content (blocked|restricted)|geo.?blocked|forbidden|permission denied/i.test(String(t||''));}function send(t,u){u=abs(u);t=String(t||'');if(done||failed||!/^https?:[^\\s]+\\.m3u8(?:[?&]|$)/i.test(u))return;if(blocked(t)||!/^#EXTM3U(?:\\r?\\n|$)/i.test(t)){stop('Phòng này bị giới hạn hoặc không được phép xem');return;}done=true;try{if(window.SnifferBridge&&SnifferBridge.playM3u8Content)SnifferBridge.playM3u8Content(t,u,JSON.stringify(h()));else if(window.SnifferBridge&&SnifferBridge.play)SnifferBridge.play(u,JSON.stringify(h()));}catch(e){stop('Không thể phát phòng này');}}function scan(){try{var t=document.body&&document.body.innerText||'';if(blocked(t))stop('Phòng này bị giới hạn hoặc không được phép xem');}catch(e){}}var f=window.fetch;if(f)window.fetch=function(i,o){var u=abs(typeof i==='string'?i:(i&&i.url)||'');var p=f.apply(this,arguments);try{p.then(function(r){var x=abs(r&&r.url||u);if(/\\.m3u8(?:[?&]|$)/i.test(x)){if(!r.ok){stop('Phòng này không cho phép phát stream');return;}r.clone().text().then(function(t){send(t,x);});}}).catch(function(){})}catch(e){}return p;};var O=XMLHttpRequest.prototype.open,S=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.open=function(m,u){this.__vaxUrl=abs(u);return O.apply(this,arguments);};XMLHttpRequest.prototype.send=function(){var x=this,u=x.__vaxUrl;if(/\\.m3u8(?:[?&]|$)/i.test(u||''))x.addEventListener('load',function(){try{if(x.status<200||x.status>=300){stop('Phòng này không cho phép phát stream');return;}send(x.responseText,u);}catch(e){}});return S.apply(this,arguments);};try{var v=document.querySelector('video');if(v&&v.src&&/\\.m3u8/i.test(v.src))window.SnifferBridge.play(v.src,JSON.stringify(h()));}catch(e){}setTimeout(scan,1200);setTimeout(scan,3000);setTimeout(scan,6000);})();";
}
function live18LemonRoom(x) {
    if (!x || !x.username || !x.provider) return null;
    var cc = String(x.country || "").toLowerCase(), langs = String(x.languages || "").toLowerCase();
    var asian = ASIAN_CC[cc.toUpperCase()] || /vietnam|vietnamese|japanese|korean|thai|chinese|mandarin|hindi|indonesian|malay/i.test(langs);
    if (!asian) return null;
    var preview = x.previewUrls && x.previewUrls[0] || "";
    var direct = String((x.embedUrl && /\.m3u8(?:[?&]|$)/i.test(x.embedUrl) ? x.embedUrl : (/\.m3u8(?:[?&]|$)/i.test(preview) ? preview : "")));
    var page = String(x.embedUrlMobile || x.embedUrl || x.chatRoomUrl || "");
    return {source: "lemoncams", id: String(x.username) + "@" + String(x.provider), username: String(x.username), cover: live18Cover(x.imageUrl || x.imageUrlSfw), streamUrl: direct || page, embed: !direct, provider: String(x.provider), country: cc, viewers: Number(x.numberOfUsers) || 0};
}

/* ================= Provider registry ================= */
var SOURCES = {
    stripchat: {
        name: "Stripchat",
        base: "https://zh.stripchat.com",
        headers: function () { return {"User-Agent": LIVE18_UA, "Referer": "https://zh.stripchat.com/", "Origin": "https://zh.stripchat.com"}; },
        list: function (page, slug) {
            var offset = (Math.max(1, page) - 1) * 60, headers = this.headers();
            // Chuyên mục cụ thể: slug "stripchat-<suffix>" → lọc theo 1 tag
            var chosen = null;
            var s = String(slug || "");
            if (s.indexOf("stripchat-") === 0) {
                var suffix = s.substring("stripchat-".length);
                for (var c = 0; c < LIVE18_SC_CATS.length; c++) {
                    if (LIVE18_SC_CATS[c].suffix === suffix) { chosen = LIVE18_SC_CATS[c]; break; }
                }
            }
            var tags = chosen ? [chosen.tag] : LIVE18_TAGS;
            var noFilter = !!chosen;   // tag cụ thể → không ép lọc châu Á
            var out = [];
            for (var i = 0; i < tags.length; i++) {
                var filter = encodeURIComponent(JSON.stringify([[tags[i]]]));
                var url = this.base + "/api/front/v2/models?primaryTag=girls&filterGroupTags=" + filter + "&limit=60&offset=" + offset;
                var data = live18GetJson(url, headers);
                if (!data || !live18Array(data.blocks) || !data.blocks[0] || !live18Array(data.blocks[0].models)) continue;
                var models = data.blocks[0].models;
                for (var j = 0; j < models.length; j++) {
                    var room = live18ScRoom(models[j], tags[i], noFilter);
                    if (room) out.push(room);
                }
            }
            var seen = {}, items = [];
            for (var k = 0; k < out.length; k++) {
                var key = out[k].id;
                if (!seen[key]) { seen[key] = true; items.push(live18Card(out[k], 0)); }
            }
            return {items: items, hasNext: items.length >= 60};
        },
        detail: function (id) {
            var data = live18GetJson(this.base + "/api/front/v2/models/" + encodeURIComponent(id) + "/cam", this.headers());
            var outer = data && data.user, user = (outer && outer.user) ? outer.user : outer, cam = data && data.cam;
            if (!user || String(user.id) !== String(id) || user.isDeleted === true || user.status !== "public" || user.isLive !== true || !cam || cam.isCamAvailable !== true) return null;
            // Ảnh: detail trả URL tuyệt đối; nếu thiếu thì build snapshot từ id+timestamp.
            var cover = user.snapshotTimestamp
                ? ("https://img.doppiocdn.org/snapshot/" + String(id).replace(/[^0-9]/g, "") + "/" + user.snapshotTimestamp)
                : (user.previewUrlThumbBig || user.previewUrlThumbSmall || user.avatarUrl || "");
            return {
                source: "stripchat",
                id: String(id),
                username: String(user.username || user.name || id),
                stream: String(cam.streamName || id),
                hls: String(cam.hlsPlaylist || ""),
                cover: live18Cover(cover)
            };
        },
        /* List API trả hlsPlaylist KHÔNG có pkey -> CDN trả playlist rỗng/quảng cáo.
           Luôn tự dựng master _auto kèm pkey công khai của player gốc để lấy luồng thật. */
        streamUrl: function (room) {
            var stream = String(room && room.stream || "");
            if (!/^\d{6,12}$/.test(stream)) return "";
            var host = "edge-hls.doppiocdn.media";
            var m = String(room.hls || "").match(/^https:\/\/([a-z0-9.-]*doppiocdn[a-z0-9.-]*)\//i);
            if (m) host = m[1];
            return "https://" + host + "/hls/" + stream + "/master/" + stream + "_auto.m3u8?pkey=B0p93vi8Uj6AYyZb";
        }
    },
    cam4: {
        name: "CAM4",
        base: "https://www.cam4.com",
        headers: function () { return {"User-Agent": LIVE18_UA, "Referer": "https://www.cam4.com/", "Origin": "https://www.cam4.com"}; },
        fetch: function (gender, first, offset) {
            var body = JSON.stringify({
                query: "query getTrendingCamsData($input: BroadcastsInput) { broadcasts(input: $input) {total items {id username showType viewers preview {src poster}}} }",
                variables: {input: {cursor: {first: first, offset: offset}, filters: [], gender: gender, orderBy: "trending"}}
            });
            var r = httpRequest(this.base + "/graph", {
                method: "POST",
                headers: live18Merge(this.headers(), {"Content-Type": "application/json"}),
                body: body,
                timeout: 15000
            });
            if (!r || !r.isSuccessful || !r.body) return {rows: [], total: 0};
            var data = live18Json(r.body, null);
            var box = data && data.data && data.data.broadcasts;
            return {rows: box && live18Array(box.items) ? box.items : [], total: Number(box && box.total) || 0};
        },
        list: function (page, slug) {
            var gender = live18Cam4Gender(slug), offset = (Math.max(1, page) - 1) * 20;
            var res = this.fetch(gender, 20, offset), items = [];
            for (var i = 0; i < res.rows.length; i++) {
                var room = live18Cam4Room(res.rows[i]);
                if (room) items.push(live18Card(room, res.rows[i].viewers));
            }
            return {items: items, hasNext: page * 20 < res.total};
        },
        /* 4 thư mục ảo; ảnh bìa = poster của phòng đầu tiên trong từng giới tính. */
        folders: function () {
            var defs = [
                {slug: "cam4-female", title: "LIVE NỮ", gender: "female"},
                {slug: "cam4-male", title: "LIVE NAM", gender: "male"},
                {slug: "cam4-transgender", title: "LIVE LADYBOY", gender: "transgender"},
                {slug: "cam4-couple", title: "LIVE CHƠI CẶP", gender: "couple"}
            ], items = [];
            for (var i = 0; i < defs.length; i++) {
                var cover = "";
                try {
                    var res = this.fetch(defs[i].gender, 1, 0);
                    if (res.rows.length && res.rows[0].preview) cover = live18Cover(res.rows[0].preview.poster);
                } catch (e) {}
                items.push({
                    id: defs[i].slug,
                    title: defs[i].title,
                    posterUrl: cover,
                    backdropUrl: cover,
                    isFolder: true,
                    datasend: JSON.stringify({folder: "cam4", slug: defs[i].slug})
                });
            }
            return {items: items, hasNext: false};
        },
        detail: function (id) {
            var username = String(id || "");
            if (!/^[A-Za-z0-9_]{1,80}$/.test(username)) return null;
            var r = httpRequest(this.base + "/rest/v1.0/profile/" + encodeURIComponent(username) + "/streamInfo", {
                method: "GET",
                headers: live18Merge(this.headers(), {"Referer": this.base + "/" + username}),
                timeout: 30000
            });
            if (!r || !r.isSuccessful || !r.body) return null;
            var d = live18Json(r.body, null);
            var url = String(d && (d.cdnURL || d.edgeURL) || "");
            if (!/^https:\/\/.+\.m3u8/i.test(url)) return null;
            return {source: "cam4", id: username, username: username, cover: "", streamUrl: url};
        },
         streamUrl: function (room) {
            return room && /^https:\/\/.+\.m3u8/i.test(String(room.streamUrl || "")) ? room.streamUrl : "";
        }
    },
    xlovecam: {
        name: "XloveCam",
        base: "https://www.xlovecam.com",
        headers: function () { return {"User-Agent": LIVE18_UA, "Referer": "https://www.xlovecam.com/en/", "Origin": "https://www.xlovecam.com"}; },
        fetchPage: function (path) {
            var data = live18XcPage(path);
            if (!data) return {rows: []};
            var box = data.online && data.online.performerList;
            var rows = box && box.performerList;
            return {rows: live18Array(rows) ? rows : []};
        },
        list: function (page, slug) {
            var path = live18XcPath(slug);
            var res = this.fetchPage(path), items = [];
            for (var i = 0; i < res.rows.length; i++) {
                var room = live18XcRoom(res.rows[i]);
                if (room) items.push(live18Card(room, res.rows[i].viewers));
            }
            return {items: items, hasNext: false};
        },
        folders: function () {
            var items = [];
            for (var i = 0; i < XLOVECAM_CATS.length; i++) {
                var c = XLOVECAM_CATS[i];
                var cover = "";
                try {
                    var res = this.fetchPage(c.path);
                    if (res.rows.length && res.rows[0].profileImg) cover = live18Cover(res.rows[0].profileImg);
                } catch (e) {}
                items.push({
                    id: c.slug,
                    title: c.title,
                    posterUrl: cover,
                    backdropUrl: cover,
                    isFolder: true,
                    datasend: JSON.stringify({folder: "xlovecam", slug: c.slug})
                });
            }
            return {items: items, hasNext: false};
        },
        detail: function (id) {
            var username = String(id || "");
            if (!/^[A-Za-z0-9_-]{2,80}$/.test(username)) return null;
            var data = live18XcPage("/en/model/" + encodeURIComponent(username.toLowerCase()) + "/");
            var p = data && ((data.chat && data.chat.performerInfo && data.chat.performerInfo.performer) || (data.bioPageData && data.bioPageData.performer));
            if (!p || String(p.nickname || "").toLowerCase() !== username.toLowerCase()) return null;
            var stream = p.liveStreamInfo || p.streamInfo || {};
            var hls = String(stream.hlsPlaylist || p.hlsPlaylistFree || "");
            if (!/^https:\/\/.+\.m3u8/i.test(hls)) return null;
            return {source: "xlovecam", id: username, username: username, cover: live18Cover(p.profileImg || stream.profileImg), streamUrl: hls};
        },
        streamUrl: function (room) {
            return room && /^https:\/\/.+\.m3u8/i.test(String(room.streamUrl || "")) ? room.streamUrl : "";
        }
    },
    sinparty: {
        name: "SinParty",
        base: "https://sinparty.com",
        headers: function () { return {"User-Agent": LIVE18_UA, "Referer": "https://sinparty.com/", "Origin": "https://sinparty.com"}; },
        list: function (page, slug) {
            var res = live18SinpartyList(), cands = [], items = [];
            for (var i = 0; i < res.rows.length; i++) {
                var room = live18SinpartyRoom(res.rows[i]);
                if (room) cands.push({room: room, raw: res.rows[i]});
            }
            // verify each room (limit concurrency 4)
            var verified = [];
            for (var o = 0; o < cands.length; o += 4) {
                var batch = cands.slice(o, o + 4);
                for (var b = 0; b < batch.length; b++) {
                    var d = live18SinpartyDetail(batch[b].room.id);
                    if (d && d.user_hash === batch[b].room.id && d.isLive === true && d.type === "public") {
                        var url = "";
                        try { var pu = live18Json(JSON.stringify({}), null); } catch (e) {}
                        // publicUrl check
                        var rawUrl = String(d.playback_url || "");
                        if (/^https:\/\//i.test(rawUrl)) {
                            batch[b].room.streamUrl = rawUrl;
                            verified.push(batch[b].room);
                        }
                    }
                }
            }
            for (var v = 0; v < verified.length; v++) items.push(live18Card(verified[v], 0));
            return {items: items, hasNext: false};
        },
        detail: function (id) {
            var d = live18SinpartyDetail(id);
            if (!d || d.user_hash !== id || d.isLive !== true || d.type !== "public") return null;
            var path = String(d.live_url || "");
            var url = String(d.playback_url || "");
            if (!/^https:\/\//i.test(url)) return null;
            return {source: "sinparty", id: id, username: path.split("/").filter(Boolean).pop() || id, cover: live18Cover(d.thumbnail_url || d.snapshot), streamUrl: url};
        },
         streamUrl: function (room) {
            return room && /^https:\/\/.+\.m3u8/i.test(String(room.streamUrl || "")) ? room.streamUrl : "";
        }
    },
    chaturbate: {
        name: "Chaturbate",
        base: CHATURBATE_BASE,
        headers: live18CbHeaders,
        list: function (page, slug) {
            var url = CHATURBATE_BASE + "/api/ts/roomlist/room-list/?page=" + Math.max(1, Number(page) || 1) + "&genders=f";
            var r = httpRequest(url, {method: "GET", headers: live18CbHeaders(), timeout: 30000}), d = live18Json(r && r.body, null), rows = d && d.rooms || [], items = [];
            for (var i = 0; i < rows.length; i++) { var row = rows[i], room = live18CbRoom(row.username, row.img); if (room && String(row.current_show || row.label || "public").toLowerCase() === "public") items.push(live18Card(room, row.num_users)); }
            return {items: items, hasNext: rows.length >= 20};
        },
        detail: function (id) { return live18CbRoom(String(id || "").replace(/^chaturbate:/i, "")); },
        streamUrl: function () { return ""; }
    },
    lemoncams: {
        name: "LemonCams",
        base: LEMONCAMS_BASE,
        headers: live18LemonHeaders,
        list: function (page, slug) {
            var country = slug === "lemoncams-vietnam" ? "vn" : LEMONCAMS_ASIA;
            var d = live18LemonApi({function: "cams", page: Math.max(1, page), project: "lemoncams", path: ".cams", country: country, gender: "female", order: "most-viewers", tsp: Date.now()}), rows = d && d.cams || [], items = [];
            for (var i = 0; i < rows.length; i++) { var room = live18LemonRoom(rows[i]); if (room) items.push(live18Card(room, room.viewers)); }
            return {items: items, hasNext: !!(d && d.maxPage && page < d.maxPage)};
        },
        detail: function (id) {
            var parts = String(id || "").split("@"), provider = parts.length > 1 ? parts[1] : "", username = parts[0];
            var d = live18LemonApi({function: "cam", username: username, provider: provider, page: 1, project: "lemoncams", path: "." + provider + "." + username, tsp: Date.now()}), room = d && d.cams && d.cams[0];
            return live18LemonRoom(room);
        },
        streamUrl: function (room) { return room && room.streamUrl ? room.streamUrl : ""; }
    },
    nudelive: {
        name: "NudeLive",
        base: NUDELIVE_BASE,
        headers: function () { return {"User-Agent": LIVE18_UA, "Referer": NUDELIVE_BASE + "/", "Origin": NUDELIVE_BASE}; },
        list: function (page, slug) {
            var res = live18NudeliveList(), items = [];
            for (var i = 0; i < res.rows.length; i++) {
                var room = live18NudeliveRoom(res.rows[i]);
                if (room) items.push(live18Card(room, res.rows[i].num_users));
            }
            return {items: items, hasNext: false};
        },
        detail: function (id) {
            var slug = String(id || "").toLowerCase().replace(/_/g, "-");
            return {source: "nudelive", id: id, username: id, cover: "https://thumb.live.mmcdn.com/ri/" + id + ".jpg", streamUrl: NUDELIVE_BASE + "/cam/" + encodeURIComponent(slug) + "/", embed: true};
        },
        streamUrl: function (room) {
            return room && room.streamUrl ? room.streamUrl : "";
        }
    }
};

function live18Route(slug) {
    var s = String(slug || "");
    if (s.indexOf("cam4") === 0) return {source: "cam4", slug: s || "cam4"};
    if (s.indexOf("xlovecam") === 0) return {source: "xlovecam", slug: s || "xlovecam"};
    if (s.indexOf("sinparty") === 0) return {source: "sinparty", slug: s || "sinparty"};
    if (s.indexOf("lemoncams") === 0) return {source: "lemoncams", slug: s || "lemoncams-asia"};
    if (s.indexOf("chaturbate") === 0) return {source: "chaturbate", slug: s || "chaturbate-live"};
    if (s.indexOf("nudelive") === 0) return {source: "nudelive", slug: s || "nudelive"};
    return {source: "stripchat", slug: s || "stripchat-asia"};
}

function getManifest() {
    return JSON.stringify({
      id: "live18", 
      name: "LIVE 18+", 
      version: "1.4", 
      author: "alokillgtv", 
      info: "Live 18+ đa nguồn: Stripchat (Việt/Âu/Á/Latin/MILF...), CAM4, XloveCam, SinParty.", 
      BASEURL: "https://zh.stripchat.com", 
      iconUrl: "https://vaxplugin.alokillgtv.workers.dev/img/icon2/live18.png", 
      isEnabled: true, 
      isAdult: true, 
      layoutType: "Horizontal", 
      type: "VIDEO", 
      playerType: "auto", adblock: true, debug: true});
}
function getHomeSections() {
    return JSON.stringify([
        {slug: "stripchat-vietnamese", title: "Stripchat • Girl người Việt", type: "Horizontal"},
        {slug: "stripchat-european", title: "Stripchat • Girl châu Âu", type: "Horizontal"},
        {slug: "stripchat-asian", title: "Stripchat • Girl châu Á", type: "Horizontal"},
        {slug: "stripchat-asia", title: "Stripchat • Live châu Á (mặc định)", type: "Horizontal"},
        {slug: "stripchat-latino", title: "Stripchat • Mỹ Latinh", type: "Horizontal"},
        {slug: "cam4", title: "CAM4", type: "Grid"},
        {slug: "xlovecam", title: "XloveCam", type: "Grid"},
        {slug: "sinparty", title: "SinParty • Live", type: "Horizontal"},
        {slug: "lemoncams-asia", title: "LemonCams • Việt Nam & Châu Á", type: "Horizontal"},
        {slug: "lemoncams-vietnam", title: "LemonCams • Việt Nam", type: "Horizontal"},
        {slug: "chaturbate-asia", title: "Chaturbate • Asia", type: "Horizontal"}
    ]);
}
function getPrimaryCategories() {
    return JSON.stringify([
        {name: "Stripchat • Girl người Việt", slug: "stripchat-vietnamese"},
        {name: "Stripchat • Girl châu Âu", slug: "stripchat-european"},
        {name: "Stripchat • Girl châu Á", slug: "stripchat-asian"},
        {name: "Stripchat • Live châu Á", slug: "stripchat-asia"},
        {name: "Stripchat • Trung Quốc", slug: "stripchat-chinese"},
        {name: "Stripchat • Nhật Bản", slug: "stripchat-japanese"},
        {name: "Stripchat • Hàn Quốc", slug: "stripchat-korean"},
        {name: "Stripchat • Thái Lan", slug: "stripchat-thai"},
        {name: "Stripchat • Mỹ Latinh", slug: "stripchat-latino"},
        {name: "Stripchat • Da màu", slug: "stripchat-ebony"},
        {name: "Stripchat • Trẻ trung", slug: "stripchat-young"},
        {name: "Stripchat • MILF", slug: "stripchat-milf"},
        {name: "CAM4", slug: "cam4"},
        {name: "Chaturbate • Live", slug: "chaturbate-live"}
    ]);
}
function getFilterConfig() { return JSON.stringify({}); }
function getUrlList(slug, filtersJson) {
    var f = live18Json(filtersJson, {}), page = Math.max(1, Number(f.page) || 1), r = live18Route(slug);
    return LIVE18_REF + "&source=" + r.source + "&slug=" + encodeURIComponent(r.slug) + "&page=" + page;
}
function getUrlSearch(keyword, filtersJson) {
    var f = live18Json(filtersJson, {}), page = Math.max(1, Number(f.page) || 1);
    return LIVE18_REF + "&source=stripchat&slug=stripchat-asia&page=" + page;
}
function parseListResponse(html, apiUrl) {
    var q = live18Query(apiUrl), page = Math.max(1, Number(q.page) || 1), source = q.source || "stripchat";
    var slug = q.slug || "", def = SOURCES[source] || SOURCES.stripchat;
    try {
        var result = (((source === "cam4" && (!slug || slug === "cam4")) || (source === "xlovecam" && (!slug || slug === "xlovecam"))) && def.folders) ? def.folders() : def.list(page, slug);
        return JSON.stringify({items: result.items, pagination: {currentPage: page, totalPages: result.hasNext ? page + 1 : page}});
    } catch (e) {
        return JSON.stringify({items: [], pagination: {currentPage: page, totalPages: page}});
    }
}
function parseSearchResponse(html, apiUrl) { return parseListResponse(html, apiUrl); }
function getUrlDetail(slug, datasend) {
    var raw = String(slug || ""), src = "stripchat", id = raw, ci = raw.indexOf(":");
    if (ci > 0) { src = raw.slice(0, ci); id = raw.slice(ci + 1); }
    var ds = live18Json(datasend, null);
    if (ds) { src = ds.source || src; id = ds.id || id; }
    return LIVE18_REF + "&source=" + src + "&id=" + encodeURIComponent(id);
}
function parseMovieDetail(html, apiUrl, datasend) {
    var q = live18Query(apiUrl), src = q.source || "stripchat", id = q.id || "";
    var room = live18Json(datasend, null);
    live18Debug("parseMovieDetail start source=" + src + " id=" + id + " datasendLen=" + String(datasend || "").length + " room=" + (room ? "yes" : "no"));
    if (room) { src = room.source || src; id = room.id || id; }
    var def = SOURCES[src] || SOURCES.stripchat;
    var url = live18StreamUrlFor(room);
    live18Debug("parseMovieDetail resolved source=" + src + " id=" + id + " embed=" + (room && room.embed) + " streamUrl=" + (url ? String(url).slice(0, 180) : "<empty>") + " roomUrl=" + (room && room.roomUrl || "<empty>"));
    if (!url) {
        try { var fresh = def.detail(id); if (fresh) { room = fresh; url = live18StreamUrlFor(room); live18Debug("parseMovieDetail detail refreshed streamUrl=" + (url || "<empty>")); } } catch (e) { live18Debug("parseMovieDetail detail error=" + e); }
    }
    if (room && room.embed && !url) {
        url = room.roomUrl || room.pageUrl || room.embedUrl || (src === "chaturbate" ? CHATURBATE_BASE + "/" + encodeURIComponent(room.username || id) + "/" : "");
        live18Debug("parseMovieDetail embed fallback url=" + (url || "<empty>"));
    }
    if (!room || !url) {
        live18Debug("parseMovieDetail FAILED source=" + src + " id=" + id + " room=" + JSON.stringify(room || null));
        return JSON.stringify({id: src + ":" + id, title: "LIVE 18+", servers: [{name: def.name, episodes: [{id: "", name: "Không khả dụng"}]}]});
    }
    return JSON.stringify({
        id: src + ":" + room.id,
        title: room.username || room.id || "LIVE 18+",
        posterUrl: room.cover || "",
        backdropUrl: room.cover || "",
        description: "Phát trực tiếp",
        episode_current: "LIVE",
        servers: [{name: def.name, episodes: [{id: url, name: "Trực tiếp", slug: "live", datasend: JSON.stringify(room)}]}]
    });
}
function live18ChaturbateCustomJs() {
    return "(function(){if(window.__VAX_CB_HOOK__)return;window.__VAX_CB_HOOK__=1;var done=false,failed=false;function h(){return {Referer:'https://chaturbate.com/',Origin:'https://chaturbate.com'};}function toast(s){try{if(window.SnifferBridge&&SnifferBridge.toast)SnifferBridge.toast(s,3500);}catch(e){}}function stop(s){if(failed)return;failed=true;toast(s);try{if(window.SnifferBridge&&SnifferBridge.onFailed)SnifferBridge.onFailed('NOT_FOUND');}catch(e){}try{if(window.VaxExoNative&&VaxExoNative.stop)VaxExoNative.stop();}catch(e){}try{if(window.SnifferBridge&&SnifferBridge.play)SnifferBridge.play('https://0.0.0.0/stop.m3u8','');}catch(e){}}function abs(u){try{return new URL(String(u||''),location.href).href;}catch(e){return String(u||'');}}function blocked(t){return /offline|private show|not available|room not found|geo.?blocked|access denied|forbidden|permission denied/i.test(String(t||''));}function send(u,t){u=abs(u);t=String(t||'');if(done||failed||!/\\.m3u8(?:[?&]|$)/i.test(u))return;if(t&&t.indexOf('#EXTM3U')!==0){stop('Phòng Chaturbate không cho phép xem');return;}done=true;try{if(window.SnifferBridge&&SnifferBridge.playM3u8Content&&t)SnifferBridge.playM3u8Content(t,u,JSON.stringify(h()));else if(window.SnifferBridge&&SnifferBridge.play)SnifferBridge.play(u,JSON.stringify(h()));}catch(e){stop('Không thể phát phòng Chaturbate');}}function scan(){try{var text=document.documentElement&&document.documentElement.innerHTML||'';text=text.replace(/\\u([0-9a-f]{4})/gi,function(_,x){return String.fromCharCode(parseInt(x,16));}).replace(/\\\\\//g,'/');var m=text.match(/https?:[^\"'\\s<>]+\\.m3u8(?:[?&][^\"'\\s<>]*)?/i);if(m){send(m[0],'');return;}if(blocked(document.body&&document.body.innerText))stop('Phòng Chaturbate offline hoặc bị giới hạn');}catch(e){}}var f=fetch;if(f)window.fetch=function(i,o){var u=abs(typeof i==='string'?i:(i&&i.url)||'');var p=f.apply(this,arguments);try{p.then(function(r){var x=abs(r&&r.url||u);if(/\\.m3u8(?:[?&]|$)/i.test(x)){if(!r.ok){stop('Phòng Chaturbate không cho phép phát stream');return;}r.clone().text().then(function(t){send(x,t);});}}).catch(function(){})}catch(e){}return p;};var O=XMLHttpRequest.prototype.open,S=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.open=function(m,u){this.__vaxUrl=abs(u);return O.apply(this,arguments);};XMLHttpRequest.prototype.send=function(){var x=this,u=x.__vaxUrl;if(/\\.m3u8(?:[?&]|$)/i.test(u||''))x.addEventListener('load',function(){if(x.status<200||x.status>=300)stop('Phòng Chaturbate không cho phép phát stream');else send(x.responseURL||u,x.responseText);});return S.apply(this,arguments);};setTimeout(scan,1200);setTimeout(scan,3000);setTimeout(scan,6000);})();";
}
function live18NudeliveCustomJs() {
    return "(function(){" +
        "if(window.__VAX_NUDELIVE_HOOK__)return;window.__VAX_NUDELIVE_HOOK__=1;" +
        "var sent={},dispatched=false;" +
        "function log(s){try{if(window.SnifferBridge&&SnifferBridge.log)SnifferBridge.log('[NudeLive] '+s);else if(console&&console.log)console.log('[NudeLive] '+s);}catch(e){}}" +
        "function abs(u){try{return new URL(String(u||''),document.baseURI||location.href).href;}catch(e){return String(u||'');}}" +
        "function media(u){return /\\/(?:llhls|playlist|master|chunklist)[^\\s?]*\\.m3u8(?:[?&]|$)/i.test(u)||/\\.m3u8(?:[?&]|$)/i.test(u);}" +
         "function headers(){var h={Referer:'https://cams.nudelive.com/',Origin:'https://cams.nudelive.com'};try{h['User-Agent']=navigator.userAgent;}catch(e){}return h;}" +
         "function sendUrl(u){u=abs(u);if(!media(u))return;log('M3U8 request '+u);}" +
         "function sendText(text,u){u=abs(u);text=String(text||'');if(dispatched||!media(u)||text.indexOf('#EXTM3U')!==0||sent['text:'+u])return;sent['text:'+u]=1;if(!/chunklist_\\d+_video[^/]*\\.m3u8/i.test(u)){log('Skip non-video playlist '+u);return;}if(text.indexOf('#EXTINF')<0){log('Skip playlist without EXTINF '+u);return;}dispatched=true;var h=JSON.stringify(headers()),parts=(text.match(/#EXT-X-PART:/g)||[]).length,maps=(text.match(/#EXT-X-MAP:/g)||[]).length,inf=(text.match(/#EXTINF:/g)||[]).length,mp4=(text.match(/\.(?:m4s|mp4)(?:[?\"'\\s]|$)/gi)||[]).length;log('Send VIDEO playlist content len='+text.length+' extinf='+inf+' parts='+parts+' maps='+maps+' mp4seg='+mp4+' head='+text.substring(0,240).replace(/[\\r\\n]+/g,' | '));try{if(window.SnifferBridge&&typeof SnifferBridge.playM3u8Content==='function'){window.SnifferBridge.playM3u8Content(text,u,h);return;}if(window.SnifferBridge&&typeof SnifferBridge.play==='function')window.SnifferBridge.play(u,h);}catch(e){log('bridge '+e);}}" +
        "var of=window.fetch; if(of){window.fetch=function(input,init){var req=typeof input==='string'?input:(input&&input.url)||'';var u=abs(req);if(media(u))sendUrl(u);var p=of.apply(this,arguments);try{p.then(function(r){var fu=abs(r&&r.url||u);if(!media(fu))return;sendUrl(fu);var c=r.clone();c.text().then(function(t){sendText(t,fu);}).catch(function(){});}).catch(function(){});}catch(e){}return p;};}" +
        "var O=XMLHttpRequest.prototype.open,S=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.open=function(m,u){this.__vaxUrl=abs(u);if(media(this.__vaxUrl))sendUrl(this.__vaxUrl);return O.apply(this,arguments);};XMLHttpRequest.prototype.send=function(){var x=this,u=x.__vaxUrl;if(media(u)){x.addEventListener('load',function(){try{var fu=abs(x.responseURL||u);if(typeof x.responseText==='string')sendText(x.responseText,fu);}catch(e){}});}return S.apply(this,arguments);};" +
        "try{var OF=window.HTMLMediaElement&&HTMLMediaElement.prototype;var os=OF&&OF.src;if(OF&&os)Object.defineProperty(OF,'src',{get:function(){return os.call(this);},set:function(v){var u=abs(v);if(media(u))sendUrl(u);return os.call(this,v);}});}catch(e){}" +
        "log('hook installed '+location.href);})();";
}

function parseDetailResponse(html, apiUrl, datasend) {
    var rawApi = String(apiUrl || ""), room = live18Json(datasend, null), url = live18StreamUrlFor(room);
    live18Debug("parseDetailResponse start api=" + rawApi.slice(0, 220) + " datasendLen=" + String(datasend || "").length + " room=" + (room ? "yes" : "no") + " initialUrl=" + (url || "<empty>"));
    if (!room && /chaturbate\.com\//i.test(rawApi)) {
        var cbMatch = rawApi.match(/chaturbate\.com\/([A-Za-z0-9_]+)\/?/i);
        if (cbMatch) { room = live18CbRoom(cbMatch[1]); live18Debug("parseDetailResponse rebuilt Chaturbate room=" + cbMatch[1]); }
    }
    if (!url && /^https:\/\/.+\.m3u8/i.test(rawApi)) url = rawApi;
    var src = room && SOURCES[room.source] ? SOURCES[room.source] : SOURCES.stripchat;
    if (room && room.embed) {
        /* Embed/Sniffer phải nhận URL trang HTML, không được để url rỗng. */
        if (!url) url = room.roomUrl || room.pageUrl || room.embedUrl || "";
        var embedBase = src.base || NUDELIVE_BASE;
        var customJs = room.source === "lemoncams" ? live18LemonCustomJs() : (room.source === "chaturbate" ? live18ChaturbateCustomJs() : live18NudeliveCustomJs());
        var embedHeaders = live18Merge(src.headers(), {
            "Referer": embedBase + "/",
            "Origin": embedBase,
            "Block-Ads": "true",
            "Block-Redirects": "true",
             /* Chỉ dùng Custom-JS để bắt playlist; không dispatch URL sớm. */
            "Stream-Regex": "^$",
            "Sniffer": "true",
            "Custom-Js": customJs
        });
        var finalUrl = url || (room.source === "chaturbate" ? CHATURBATE_BASE + "/" + encodeURIComponent(room.username || room.id) + "/" : "");
        live18Debug("parseDetailResponse embed source=" + room.source + " finalUrl=" + (finalUrl || "<empty>") + " sniffer=true customJs=true");
        return JSON.stringify({
            url: finalUrl,
            // isEmbed:true để native/webview MỞ WebView + chạy Custom-Js sniffer.
            // Trước đây để false nên maybeSniff() bị bỏ qua → cố phát trang HTML như video → lỗi.
            isEmbed: true,
            mimeType: "text/html",
            headers: embedHeaders,
            subtitles: []
        });
    }
    return JSON.stringify({url: url || "", mimeType: "application/x-mpegURL", isEmbed: false, headers: src.headers(), subtitles: []});
}
function getStreamLink(episodeId, datasend) { return parseDetailResponse("", episodeId, datasend); }

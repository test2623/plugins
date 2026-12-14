/* ═══════════════════════════════════════════════════════════════
   TCOMIC PLUGIN v3.2 — VAAPP MANGA (API + AES token + vax.local proxy)
   Nguồn: api.tcomicfanqq.com
   ═══════════════════════════════════════════════════════════════ */

var SITE_URL = "https://tcomicfanqq.com";
var API_URL  = "https://api.tcomicfanqq.com";
var IMG_REF  = "https://tcomic.top/";

var _SECRETS = {
  "/api/web/comic/recent-update-comics": "cP5kM9wL4vB8nX2t",
  "/api/web/comic/trending-comics":      "kD4wP8vY6mL2tR5n",
  "/api/web/comic/search":               "qM5cY9nJ3wS7tE4h",
  "/api/web/comic/info":                 "zQ7hB5vC3kL9pM2n",
  "/api/web/comic/chapters":             "tR8cX4vB2nM6pH9q",
  "/api/web/comic/new-comics":           "mW4sX8gH2nR6tE9j",
  "/api/web/comic/completed-comics":     "yH6tB4mS9cR2wQ7n",
  "/api/web/comic/recommend-comics":     "fT3jH7mE2sQ9rY6w",
  "/api/web/comic/boy-comics":           "aF9jR2tY6mN4wS323",
  "/api/web/comic/girl-comics":          "aF9jR2tY6mN4wS8x",
  "/api/web/comic/genres":               "dK5vX8nL3pH7mE4w"
};
var _MAGIC = "iHbS0oIGYjVaLwvjynBpjQFtc5YCCGX6";
var _PASS  = "sTUSpQjxBQIW3EdsadsauVEo6ZGmIEp6zxJgJV";

/* ═══════ BASE64 ENCODE ═══════ */
var _B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function _b64enc(bytes) {
  var out = "", i;
  for (i = 0; i + 2 < bytes.length; i += 3) {
    var b1 = bytes[i], b2 = bytes[i+1], b3 = bytes[i+2];
    out += _B64.charAt((b1 >> 2) & 0x3F);
    out += _B64.charAt(((b1 << 4) | (b2 >> 4)) & 0x3F);
    out += _B64.charAt(((b2 << 2) | (b3 >> 6)) & 0x3F);
    out += _B64.charAt(b3 & 0x3F);
  }
  var rem = bytes.length - i;
  if (rem === 1) {
    var x1 = bytes[i];
    out += _B64.charAt((x1 >> 2) & 0x3F);
    out += _B64.charAt((x1 << 4) & 0x3F);
    out += "==";
  } else if (rem === 2) {
    var y1 = bytes[i], y2 = bytes[i+1];
    out += _B64.charAt((y1 >> 2) & 0x3F);
    out += _B64.charAt(((y1 << 4) | (y2 >> 4)) & 0x3F);
    out += _B64.charAt((y2 << 2) & 0x3F);
    out += "=";
  }
  return out;
}

function _b64Url(bytes) {
  return _b64enc(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/* ═══════ UTF8 ENCODE ═══════ */
function _utf8(str) {
  var out = [];
  for (var i = 0; i < str.length; i++) {
    var c = str.charCodeAt(i);
    if (c < 0x80) out.push(c);
    else if (c < 0x800) { out.push(0xC0 | (c >> 6), 0x80 | (c & 0x3F)); }
    else if (c < 0xD800 || c >= 0xE000) { out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F)); }
    else {
      i++;
      var cp = 0x10000 + (((c & 0x3FF) << 10) | (str.charCodeAt(i) & 0x3FF));
      out.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3F), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F));
    }
  }
  return out;
}

/* ═══════ MD5 ═══════ */
var _md5 = (function() {
  function F(x,y,z){return (x&y)|(~x&z);}
  function G(x,y,z){return (x&z)|(y&~z);}
  function H(x,y,z){return x^y^z;}
  function I(x,y,z){return y^(x|~z);}
  function rotl(x,n){return (x<<n)|(x>>>(32-n));}
  function add(a,b){return (a+b)|0;}
  var K = [
    0xd76aa478,0xe8c7b756,0x242070db,0xc1bdceee,0xf57c0faf,0x4787c62a,0xa8304613,0xfd469501,
    0x698098d8,0x8b44f7af,0xffff5bb1,0x895cd7be,0x6b901122,0xfd987193,0xa679438e,0x49b40821,
    0xf61e2562,0xc040b340,0x265e5a51,0xe9b6c7aa,0xd62f105d,0x02441453,0xd8a1e681,0xe7d3fbc8,
    0x21e1cde6,0xc33707d6,0xf4d50d87,0x455a14ed,0xa9e3e905,0xfcefa3f8,0x676f02d9,0x8d2a4c8a,
    0xfffa3942,0x8771f681,0x6d9d6122,0xfde5380c,0xa4beea44,0x4bdecfa9,0xf6bb4b60,0xbebfbc70,
    0x289b7ec6,0xeaa127fa,0xd4ef3085,0x04881d05,0xd9d4d039,0xe6db99e5,0x1fa27cf8,0xc4ac5665,
    0xf4292244,0x432aff97,0xab9423a7,0xfc93a039,0x655b59c3,0x8f0ccc92,0xffeff47d,0x85845dd1,
    0x6fa87e4f,0xfe2ce6e0,0xa3014314,0x4e0811a1,0xf7537e82,0xbd3af235,0x2ad7d2bb,0xeb86d391
  ];
  var S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,
           5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,
           4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,
           6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  return function(bytes) {
    var ml = bytes.length;
    var padded = [];
    for (var i = 0; i < ml; i++) padded.push(bytes[i] & 0xFF);
    padded.push(0x80);
    while (padded.length % 64 !== 56) padded.push(0);
    var bitLen = ml * 8;
    var lo = bitLen & 0xFFFFFFFF, hi = Math.floor(bitLen / 0x100000000);
    padded.push(lo & 0xFF, (lo >>> 8) & 0xFF, (lo >>> 16) & 0xFF, (lo >>> 24) & 0xFF);
    padded.push(hi & 0xFF, (hi >>> 8) & 0xFF, (hi >>> 16) & 0xFF, (hi >>> 24) & 0xFF);
    var H0 = 0x67452301, H1 = 0xEFCDAB89, H2 = 0x98BADCFE, H3 = 0x10325476;
    for (var c = 0; c < padded.length; c += 64) {
      var M = [];
      for (var k = 0; k < 16; k++) {
        M.push((padded[c+k*4]) | (padded[c+k*4+1]<<8) | (padded[c+k*4+2]<<16) | (padded[c+k*4+3]<<24));
      }
      var A=H0,B=H1,C=H2,D=H3;
      for (var r = 0; r < 64; r++) {
        var f,g;
        if (r < 16) { f = F(B,C,D); g = r; }
        else if (r < 32) { f = G(B,C,D); g = (5*r+1)&15; }
        else if (r < 48) { f = H(B,C,D); g = (3*r+5)&15; }
        else { f = I(B,C,D); g = (7*r)&15; }
        var tmp = D; D = C; C = B;
        B = add(B, rotl(add(add(A,f), add(K[r], M[g])), S[r]));
        A = tmp;
      }
      H0 = add(H0,A); H1 = add(H1,B); H2 = add(H2,C); H3 = add(H3,D);
    }
    var out = [];
    [H0,H1,H2,H3].forEach(function(h) {
      out.push(h & 0xFF, (h>>>8) & 0xFF, (h>>>16) & 0xFF, (h>>>24) & 0xFF);
    });
    return out;
  };
})();

/* ═══════ AES-256-CBC ENCRYPT ═══════ */
var _aesCbc = (function() {
  var SB = [
    0x63,0x7c,0x77,0x7b,0xf2,0x6b,0x6f,0xc5,0x30,0x01,0x67,0x2b,0xfe,0xd7,0xab,0x76,
    0xca,0x82,0xc9,0x7d,0xfa,0x59,0x47,0xf0,0xad,0xd4,0xa2,0xaf,0x9c,0xa4,0x72,0xc0,
    0xb7,0xfd,0x93,0x26,0x36,0x3f,0xf7,0xcc,0x34,0xa5,0xe5,0xf1,0x71,0xd8,0x31,0x15,
    0x04,0xc7,0x23,0xc3,0x18,0x96,0x05,0x9a,0x07,0x12,0x80,0xe2,0xeb,0x27,0xb2,0x75,
    0x09,0x83,0x2c,0x1a,0x1b,0x6e,0x5a,0xa0,0x52,0x3b,0xd6,0xb3,0x29,0xe3,0x2f,0x84,
    0x53,0xd1,0x00,0xed,0x20,0xfc,0xb1,0x5b,0x6a,0xcb,0xbe,0x39,0x4a,0x4c,0x58,0xcf,
    0xd0,0xef,0xaa,0xfb,0x43,0x4d,0x33,0x85,0x45,0xf9,0x02,0x7f,0x50,0x3c,0x9f,0xa8,
    0x51,0xa3,0x40,0x8f,0x92,0x9d,0x38,0xf5,0xbc,0xb6,0xda,0x21,0x10,0xff,0xf3,0xd2,
    0xcd,0x0c,0x13,0xec,0x5f,0x97,0x44,0x17,0xc4,0xa7,0x7e,0x3d,0x64,0x5d,0x19,0x73,
    0x60,0x81,0x4f,0xdc,0x22,0x2a,0x90,0x88,0x46,0xee,0xb8,0x14,0xde,0x5e,0x0b,0xdb,
    0xe0,0x32,0x3a,0x0a,0x49,0x06,0x24,0x5c,0xc2,0xd3,0xac,0x62,0x91,0x95,0xe4,0x79,
    0xe7,0xc8,0x37,0x6d,0x8d,0xd5,0x4e,0xa9,0x6c,0x56,0xf4,0xea,0x65,0x7a,0xae,0x08,
    0xba,0x78,0x25,0x2e,0x1c,0xa6,0xb4,0xc6,0xe8,0xdd,0x74,0x1f,0x4b,0xbd,0x8b,0x8a,
    0x70,0x3e,0xb5,0x66,0x48,0x03,0xf6,0x0e,0x61,0x35,0x57,0xb9,0x86,0xc1,0x1d,0x9e,
    0xe1,0xf8,0x98,0x11,0x69,0xd9,0x8e,0x94,0x9b,0x1e,0x87,0xe9,0xce,0x55,0x28,0xdf,
    0x8c,0xa1,0x89,0x0d,0xbf,0xe6,0x42,0x68,0x41,0x99,0x2d,0x0f,0xb0,0x54,0xbb,0x16
  ];
  var RCON = [0x00,0x01,0x02,0x04,0x08,0x10,0x20,0x40,0x80,0x1b,0x36,0x6c,0xd8,0xab,0x4d];
  function xtime(x) { return ((x << 1) ^ (((x >> 7) & 1) * 0x1b)) & 0xFF; }
  function keyExp(key) {
    var w = key.slice();
    var Nk = 8;
    for (var i = Nk; i < 60; i++) {
      var t = w.slice((i-1)*4, i*4);
      if (i % Nk === 0) {
        t = [t[1], t[2], t[3], t[0]];
        for (var k = 0; k < 4; k++) t[k] = SB[t[k]];
        t[0] ^= RCON[i/Nk];
      } else if (i % Nk === 4) {
        for (var k2 = 0; k2 < 4; k2++) t[k2] = SB[t[k2]];
      }
      for (var k3 = 0; k3 < 4; k3++) w.push(w[(i-Nk)*4 + k3] ^ t[k3]);
    }
    return w;
  }
  function encBlock(block, w) {
    var s = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]];
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) s[r][c] = block[r + c*4];
    function ark(round) {
      for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) s[r][c] ^= w[round*16 + c*4 + r];
    }
    function sub() {
      for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) s[r][c] = SB[s[r][c]];
    }
    function shift() {
      var t;
      t=s[1][0];s[1][0]=s[1][1];s[1][1]=s[1][2];s[1][2]=s[1][3];s[1][3]=t;
      t=s[2][0];s[2][0]=s[2][2];s[2][2]=t; t=s[2][1];s[2][1]=s[2][3];s[2][3]=t;
      t=s[3][3];s[3][3]=s[3][2];s[3][2]=s[3][1];s[3][1]=s[3][0];s[3][0]=t;
    }
    function mix() {
      for (var c = 0; c < 4; c++) {
        var a0=s[0][c],a1=s[1][c],a2=s[2][c],a3=s[3][c];
        s[0][c]=xtime(a0)^(xtime(a1)^a1)^a2^a3;
        s[1][c]=a0^xtime(a1)^(xtime(a2)^a2)^a3;
        s[2][c]=a0^a1^xtime(a2)^(xtime(a3)^a3);
        s[3][c]=(xtime(a0)^a0)^a1^a2^xtime(a3);
      }
    }
    ark(0);
    for (var rr = 1; rr < 14; rr++) { sub(); shift(); mix(); ark(rr); }
    sub(); shift(); ark(14);
    var out = [];
    for (var cc = 0; cc < 4; cc++) for (var r2 = 0; r2 < 4; r2++) out.push(s[r2][cc]);
    return out;
  }
  return function(plain, key, iv) {
    var pad = 16 - (plain.length % 16);
    var padded = plain.slice();
    for (var i = 0; i < pad; i++) padded.push(pad);
    var w = keyExp(key);
    var prev = iv.slice();
    var out = [];
    for (var j = 0; j < padded.length; j += 16) {
      var blk = [];
      for (var k = 0; k < 16; k++) blk.push(padded[j+k] ^ prev[k]);
      var e = encBlock(blk, w);
      for (var k2 = 0; k2 < 16; k2++) out.push(e[k2]);
      prev = e;
    }
    return out;
  };
})();

/* ═══════ KDF + CryptoJS-style encrypt ═══════ */
function _evpKdf(pass, salt, kLen, iLen) {
  var out = [], prev = [];
  while (out.length < kLen + iLen) {
    var blk = _md5(prev.concat(pass, salt));
    for (var i = 0; i < blk.length; i++) out.push(blk[i]);
    prev = blk;
  }
  return { key: out.slice(0, kLen), iv: out.slice(kLen, kLen + iLen) };
}

function _cjsEncrypt(plaintext, passphrase) {
  var salt = [];
  for (var i = 0; i < 8; i++) salt.push(Math.floor(Math.random() * 256));
  var kdf = _evpKdf(_utf8(passphrase), salt, 32, 16);
  var cip = _aesCbc(_utf8(plaintext), kdf.key, kdf.iv);
  var out = _utf8("Salted__");
  for (var j = 0; j < salt.length; j++) out.push(salt[j]);
  for (var k = 0; k < cip.length; k++) out.push(cip[k]);
  return _b64enc(out);
}

/* ═══════ Sinh token ═══════ */
function _genToken(path, params) {
  var secret = String(_SECRETS[path]);
  var hour = Math.floor(Date.now() / 3600000) * 3600000;
  var sorted = {};
  var keys = Object.keys(params || {}).sort();
  for (var i = 0; i < keys.length; i++) sorted[keys[i]] = String(params[keys[i]]);
  var plain = secret + "-" + path + "-" + _MAGIC + "-" + hour + "-" + JSON.stringify(sorted);
  return _cjsEncrypt(plain, _PASS);
}

/* ⭐ Build URL qua vax.local/p proxy (an toàn cho token base64 có + / =) */
function _proxyTok(url, path, params) {
  try {
    var tok = _genToken(path, params);
    var payload = { url: url, headers: { "x-request-id": tok } };
    var json = JSON.stringify(payload);
    var b64 = _b64Url(_utf8(json));
    var finalUrl = "https://vax.local/p?d=" + b64;
    console.log("[tcomic] proxy: " + path + " → " + finalUrl.length + " chars");
    return finalUrl;
  } catch(e) {
    console.log("[tcomic] proxyTok ERR: " + e.message);
    return url;
  }
}

/* ═══════ MANIFEST ═══════ */
function getManifest() {
  return JSON.stringify({
    "id": "tcomic", "name": "Tcomic [MANGA]", "version": "3.2.1",
    "author": "alokillgtv",
    "description": "Kho truyện tranh online — Manga, Manhwa, Manhua",
    "baseUrl": SITE_URL,
    "fallbackUrls": [],
    "imageReferer": IMG_REF,
    "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/tcomic.png",
    "isEnabled": true, "isAdult": false,
    "type": "MANGA", "layoutType": "VERTICAL",
    "playerType": "exoplayer",
    "subtitleCat": false, "adblock": false
  });
}

function getHomeSections() {
  return JSON.stringify([
    { slug: "recent",   title: "Mới Cập Nhật", type: "Horizontal" },
    { slug: "trending", title: "Truyện Hot",   type: "Horizontal" }
  ]);
}

function getPrimaryCategories() {
  return JSON.stringify([
    { slug: "action",       name: "Action" },
    { slug: "adventure",    name: "Adventure" },
    { slug: "comedy",       name: "Comedy" },
    { slug: "drama",        name: "Drama" },
    { slug: "fantasy",      name: "Fantasy" },
    { slug: "romance",      name: "Romance" },
    { slug: "manhwa",       name: "Manhwa" },
    { slug: "manhua",       name: "Manhua" },
    { slug: "manga",        name: "Manga" },
    { slug: "xuyen-khong",  name: "Xuyên Không" },
    { slug: "chuyen-sinh",  name: "Chuyển Sinh" },
    { slug: "hoc-duong",    name: "Học Đường" },
    { slug: "vo-thuat",     name: "Võ Thuật" },
    { slug: "truyen-mau",   name: "Truyện Màu" },
    { slug: "ngon-tinh",    name: "Ngôn Tình" },
    { slug: "he-thong",     name: "Hệ Thống" },
    { slug: "mat-the",      name: "Mạt Thế" },
    { slug: "trong-sinh",   name: "Trọng Sinh" }
  ]);
}

function getFilterConfig() {
  return JSON.stringify({ category: JSON.parse(getPrimaryCategories()) });
}

/* ═══════ URL BUILDERS ═══════ */
function getUrlList(slug, filtersJson) {
  var page = 1;
  try { page = parseInt(JSON.parse(filtersJson||"{}").page) || 1; } catch(e) {}
  var s = String(slug || "recent");

  if (s === "trending") {
    var p1 = "/api/web/comic/trending-comics";
    var u1 = API_URL + p1 + "?page=" + page + "&limit=35";
    return _proxyTok(u1, p1, { page: page, limit: 35 });
  }
  if (s === "recent" || !s) {
    var p2 = "/api/web/comic/recent-update-comics";
    var u2 = API_URL + p2 + "?page=" + page + "&limit=35&isHome=1";
    return _proxyTok(u2, p2, { page: page, limit: 35, isHome: 1 });
  }
  var p3 = "/api/web/comic/genres/" + s;
  var u3 = API_URL + p3 + "?page=" + page + "&limit=35";
  return _proxyTok(u3, p3, { page: page, limit: 35 });
}

function getUrlSearch(keyword, filtersJson) {
  var page = 1;
  try { page = parseInt(JSON.parse(filtersJson||"{}").page) || 1; } catch(e) {}
  var path = "/api/web/comic/search";
  var url = API_URL + path + "?q=" + encodeURIComponent(keyword||"") + "&page=" + page;
  return _proxyTok(url, path, { q: keyword||"", page: page });
}

function getUrlDetail(slug) {
  if (!slug) return "";
  var s = String(slug).trim();
  if (s.indexOf("http") === 0) return s;
  if (s.indexOf("vax.local") >= 0) return s;

  /* ⭐ FIX: chapter id luôn là URL đầy đủ (không dùng "chap/...") */
  if (s.indexOf("chap/") === 0) {
    var parts = s.split("/");
    var comicId = parts[1] || "";
    var chapId = parts[2] || "";
    var path = "/api/web/comic/chapters";
    var url = API_URL + path + "/" + chapId + "?comicId=" + comicId + "&chapterId=" + chapId;
    return _proxyTok(url, path, { comicId: comicId, chapterId: chapId });
  }

  var infoPath = "/api/web/comic/info";
  var infoUrl = API_URL + infoPath + "/" + s;
  console.log("[tcomic] getUrlDetail comicId=" + s);
  return _proxyTok(infoUrl, infoPath, {});
}

/* ═══════ HELPERS ═══════ */
function _absUrl(u) {
  if (!u) return "";
  u = String(u).trim();
  if (!u) return "";
  if (u.indexOf("http") === 0) return u;
  if (u.indexOf("//") === 0) return "https:" + u;
  if (u.indexOf("/") === 0) return SITE_URL + u;
  return SITE_URL + "/" + u;
}

function _j(s, fb) { try { return JSON.parse(s); } catch(e) { return fb; } }
function _num(s) { var m = String(s||"").match(/(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; }

/* ═══════ PARSE LIST ═══════ */
function parseListResponse(html, apiUrl) {
  try {
    var j = _j(html, null);
    if (!j) {
      var preview = String(html||"").slice(0, 200).replace(/\s+/g, " ");
      console.log("[tcomic] ❌ parseList Non-JSON | url=" + String(apiUrl||"").slice(0, 120) + " | raw=" + preview);
      throw new Error("Not JSON");
    }

    var arr = j.comics || (j.data && j.data.comics) || [];
    if (!Array.isArray(arr)) arr = [];

    var items = [];
    for (var i = 0; i < arr.length; i++) {
      var c = arr[i];
      if (!c.id) continue;
      var lc = c.last_chapter || {};
      items.push({
        id: String(c.id),
        title: c.title || "",
        posterUrl: _absUrl(c.thumbnail || ""),
        episode_current: lc.name || "",
        quality: c.status === "completed" ? "Hoàn thành" : "Đang tiến hành"
      });
    }

    var cp = parseInt(j.current_page) || 1;
    var tp = parseInt(j.total_pages) || 1;
    console.log("[tcomic] parseList → " + items.length + " | " + cp + "/" + tp);

    return JSON.stringify({
      items: items,
      pagination: { currentPage: cp, totalPages: tp }
    });
  } catch(e) {
    console.log("[tcomic] parseList ERR: " + e.message);
    return JSON.stringify({
      items: [],
      pagination: { currentPage: 1, totalPages: 1 }
    });
  }
}

function parseSearchResponse(html, apiUrl) {
  return parseListResponse(html, apiUrl);
}

/* ═══════ PARSE MOVIE DETAIL ═══════ */
function parseMovieDetail(html, apiUrl, datasend) {
  console.log("[tcomic] parseMovieDetail raw.len=" + String(html||"").length
    + " apiUrl=" + String(apiUrl||"").slice(0, 100));
  try {
    var j = _j(html, null);
    if (!j) {
      console.log("[tcomic] detail ❌ raw preview=" + String(html||"").slice(0, 150));
      throw new Error("Not JSON");
    }
    var d = j.data || j;
    var comicId = d.id;
    var chapters = (d.chapters || []).slice();
    chapters.sort(function(a, b) { return _num(a.name) - _num(b.name); });

    /* ⭐ FIX: ep.id phải là URL đầy đủ có token (vì loadStream không gọi getUrlDetail) */
    var chapPath = "/api/web/comic/chapters";
    var eps = [];
    for (var i = 0; i < chapters.length; i++) {
      var ch = chapters[i];
      if (!ch.id) continue;
      var chapUrl = API_URL + chapPath + "/" + ch.id + "?comicId=" + comicId + "&chapterId=" + ch.id;
      var chapFinalId = _proxyTok(chapUrl, chapPath, { comicId: comicId, chapterId: ch.id });
      eps.push({
        id: chapFinalId,
        name: ch.name || ("Chapter " + ch.id),
        slug: "chap-" + ch.id
      });
    }

    var catMd = (d.genres || []).map(function(g) {
      return "[" + (g.name||"") + "](/the-loai/" + (g.slug_genre||g.id||"") + ")";
    }).join(", ");

    console.log("[tcomic] detail → " + (d.title||"?") + " | " + eps.length + " chaps");

    return JSON.stringify({
      id: String(comicId),
      title: d.title || "",
      posterUrl: _absUrl(d.thumbnail || ""),
      description: d.description || "",
      casts: d.authors || "",
      status: d.status === "COMPLETED" ? "Hoàn thành" : "Đang tiến hành",
      category: catMd,
      servers: eps.length ? [{ name: "Server", episodes: eps }] : []
    });
  } catch(e) {
    console.log("[tcomic] detail ERR: " + e.message);
    return JSON.stringify({ id: apiUrl || "error", title: "Lỗi: " + e.message, servers: [] });
  }
}

/* ═══════ PARSE DETAIL RESPONSE ═══════ */
function parseDetailResponse(html, apiUrl, datasend) {
  var ERR = "https://vaxplugin.alokillgtv02.workers.dev/Plugins/manga/error.jpg";
  try {
    var j = _j(html, null);
    if (!j) {
      console.log("[tcomic] parseDetail ❌ raw=" + String(html||"").slice(0, 150));
      throw new Error("Not JSON");
    }
    var d = j.data || j;
    var raw = d.images || [];
    var images = [];
    for (var i = 0; i < raw.length; i++) {
      var img = raw[i];
      if (!img) continue;
      var src = img.src || img.url || "";
      if (src) images.push(_absUrl(src));
    }
    if (!images.length) {
      console.log("[tcomic] ⚠️ rỗng → placeholder");
      images.push(ERR);
    } else {
      console.log("[tcomic] parseDetailResponse → " + images.length + " imgs");
    }
    return JSON.stringify({
      images: images,
      imageFallbacks: {},
      headers: {
        "Referer": IMG_REF,
        "Origin": IMG_REF.replace(/\/$/, "")
      },
      isEmbed: false
    });
  } catch(e) {
    console.log("[tcomic] parseDetail ERR: " + e.message);
    return JSON.stringify({
      images: [ERR],
      headers: { "Referer": IMG_REF },
      isEmbed: false
    });
  }
}
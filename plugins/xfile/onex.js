// =============================================================================
// VAAPP Plugin - ONE 一个 (converted from Rex/Widget module)
// Type: MOVIE / playerType: exoplayer / isAdult: true
// 数据源：ONE 官方接口 v2.5（AES-128-CBC 请求体 + MD5 签名，游客 bootstrap token）
// =============================================================================

var APP_KEY = "l*bv%Ziq000Biaog";
var APP_IV = "8597506002939249";
var SIGN_SALT = "m4n2hjPeYWkD6tFpqKF^3HO^h24P@idT";
// 旧协议 (app-version 1.6.0) 会在 video_download 下发完整 MP4，无需登录
var APP_VERSION = "1.6.0";
var UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var SEED_HOSTS = [
  "https://api.2b37894.com",
  "https://api.35a46dd.com",
  "https://api.43b8477.com",
  "https://api.5ce3771.com",
  "https://api.61c76a0.com",
  "https://api.632d809.com",
  "https://api.3459381.com",
  "https://api.em1oifd0.com",
  "https://api.j7y675.com"
];
var SES_KEY = "one:session:v2";
var PAGE_SIZE = 24;
// 占位 URL：native 会先 GET 这个地址（200 才会继续调 parser），所以用自家 worker 根域，
// 比 example.com 更稳更快（~0.25s / 200）
var PLACEHOLDER = "https://vaxplugin.alokillgtv.workers.dev/";
var BLANK_VIDEO = "https://vaxplugin.alokillgtv.workers.dev/blankvd.mp4";
var REQUEST_TIMEOUT = 3000;
var TIME_BUDGET = 5000;
var LIST_CACHE_TTL = 5 * 60 * 1000;
var MAX_MONTHS_PER_CALL = 12;
var STREAM_TTL = 15 * 60 * 1000;
var MONTH_TTL = 10 * 60 * 1000;
var MONTH_TTL_OLD = 12 * 60 * 60 * 1000;

var S = null;
var STREAM_CACHE = {};
var MONTH_CACHE = {};
var PART_CACHE = {};
var NEWEST = { items: [], seen: {}, off: 0, emptyRun: 0, done: false };
var HOT = { items: [], seen: {}, off: 0, emptyRun: 0, done: false };
var HOTMONTH = {};
var PALL = {};

function log(msg) {
  try { console.log("[ONE] " + msg); } catch (e) {}
}

// =============================================================================
// ENCODING / CRYPTO (UTF-8, Base64, MD5, AES-128-CBC)
// =============================================================================
function utf8Encode(str) {
  var out = [];
  for (var i = 0; i < str.length; i++) {
    var c = str.charCodeAt(i);
    if (c < 0x80) out.push(c);
    else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 63)); }
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
      var c2 = str.charCodeAt(i + 1);
      var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
      i++;
      out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    } else { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
  }
  return out;
}
function utf8Decode(bytes) {
  var s = "", i = 0;
  while (i < bytes.length) {
    var b = bytes[i++];
    if (b < 0x80) s += String.fromCharCode(b);
    else if (b < 0xe0) { s += String.fromCharCode(((b & 31) << 6) | (bytes[i++] & 63)); }
    else if (b < 0xf0) { s += String.fromCharCode(((b & 15) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63)); }
    else {
      var cp = ((b & 7) << 18) | ((bytes[i++] & 63) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63);
      cp -= 0x10000;
      s += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 1023));
    }
  }
  return s;
}

var B64C = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
var B64R = null;
function base64Encode(bytes) {
  var out = "", i;
  for (i = 0; i + 2 < bytes.length; i += 3) {
    var n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    out += B64C[(n >> 18) & 63] + B64C[(n >> 12) & 63] + B64C[(n >> 6) & 63] + B64C[n & 63];
  }
  var rem = bytes.length - i;
  if (rem === 1) { var n1 = bytes[i] << 16; out += B64C[(n1 >> 18) & 63] + B64C[(n1 >> 12) & 63] + "=="; }
  else if (rem === 2) { var n2 = (bytes[i] << 16) | (bytes[i + 1] << 8); out += B64C[(n2 >> 18) & 63] + B64C[(n2 >> 12) & 63] + B64C[(n2 >> 6) & 63] + "="; }
  return out;
}
function base64Decode(str) {
  if (!B64R) { B64R = {}; for (var k = 0; k < B64C.length; k++) B64R[B64C.charAt(k)] = k; }
  var s = String(str || "").replace(/[^A-Za-z0-9+/]/g, "");
  var out = [], i;
  for (i = 0; i + 3 < s.length; i += 4) {
    var n = (B64R[s.charAt(i)] << 18) | (B64R[s.charAt(i + 1)] << 12) | (B64R[s.charAt(i + 2)] << 6) | B64R[s.charAt(i + 3)];
    out.push((n >> 16) & 255, (n >> 8) & 255, n & 255);
  }
  var rest = s.length - i;
  if (rest === 3) { var m = (B64R[s.charAt(i)] << 18) | (B64R[s.charAt(i + 1)] << 12) | (B64R[s.charAt(i + 2)] << 6); out.push((m >> 16) & 255, (m >> 8) & 255); }
  else if (rest === 2) { var m2 = (B64R[s.charAt(i)] << 18) | (B64R[s.charAt(i + 1)] << 12); out.push((m2 >> 16) & 255); }
  return out;
}

function md5Hex(str) {
  var msg = utf8Encode(str), len = msg.length;
  var bitLen = len * 8;
  msg.push(0x80);
  while (msg.length % 64 !== 56) msg.push(0);
  var lo = bitLen >>> 0, hi = Math.floor(bitLen / 4294967296) >>> 0;
  msg.push(lo & 255, (lo >>> 8) & 255, (lo >>> 16) & 255, (lo >>> 24) & 255);
  msg.push(hi & 255, (hi >>> 8) & 255, (hi >>> 16) & 255, (hi >>> 24) & 255);
  var a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  var SArr = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
              5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
              4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
              6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
  var K = [];
  for (var i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;
  for (var off = 0; off < msg.length; off += 64) {
    var M = [];
    for (var j = 0; j < 16; j++) M[j] = msg[off + j * 4] | (msg[off + j * 4 + 1] << 8) | (msg[off + j * 4 + 2] << 16) | (msg[off + j * 4 + 3] << 24);
    var A = a0, B = b0, C = c0, D = d0;
    for (var r = 0; r < 64; r++) {
      var F, g;
      if (r < 16) { F = (B & C) | (~B & D); g = r; }
      else if (r < 32) { F = (D & B) | (~D & C); g = (5 * r + 1) % 16; }
      else if (r < 48) { F = B ^ C ^ D; g = (3 * r + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * r) % 16; }
      var tmp = D; D = C; C = B;
      var sum = (A + F + K[r] + M[g]) | 0;
      B = (B + ((sum << SArr[r]) | (sum >>> (32 - SArr[r])))) | 0;
      A = tmp;
    }
    a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0;
  }
  function w(x) { var s = ""; for (var i2 = 0; i2 < 4; i2++) { var b = (x >>> (i2 * 8)) & 255; s += ("0" + b.toString(16)).slice(-2); } return s; }
  return w(a0) + w(b0) + w(c0) + w(d0);
}

var AES = (function () {
  function xt(a) { return ((a << 1) ^ (a & 0x80 ? 0x1b : 0)) & 0xff; }
  function mul(a, b) { var r = 0; while (b) { if (b & 1) r ^= a; a = xt(a); b >>= 1; } return r & 0xff; }
  var SBOX = [], INV = [];
  for (var a = 0; a < 256; a++) {
    var inv = 0;
    if (a) { for (var b = 1; b < 256; b++) { if (mul(a, b) === 1) { inv = b; break; } } }
    var x = inv;
    var s = x ^ ((x << 1 | x >> 7) & 255) ^ ((x << 2 | x >> 6) & 255) ^ ((x << 3 | x >> 5) & 255) ^ ((x << 4 | x >> 4) & 255) ^ 0x63;
    SBOX[a] = s & 0xff;
  }
  for (var i = 0; i < 256; i++) INV[SBOX[i]] = i;
  function expandKey(key) {
    var w = [], i2;
    w[0] = (key[0] << 24) | (key[1] << 16) | (key[2] << 8) | key[3];
    w[1] = (key[4] << 24) | (key[5] << 16) | (key[6] << 8) | key[7];
    w[2] = (key[8] << 24) | (key[9] << 16) | (key[10] << 8) | key[11];
    w[3] = (key[12] << 24) | (key[13] << 16) | (key[14] << 8) | key[15];
    var rcon = 1;
    for (i2 = 4; i2 < 44; i2++) {
      var t = w[i2 - 1];
      if (i2 % 4 === 0) {
        t = ((t << 8) | (t >>> 24)) >>> 0;
        t = ((SBOX[(t >>> 24) & 255] << 24) | (SBOX[(t >>> 16) & 255] << 16) | (SBOX[(t >>> 8) & 255] << 8) | SBOX[t & 255]) >>> 0;
        t = (t ^ (rcon << 24)) >>> 0;
        rcon = xt(rcon);
      }
      w[i2] = (w[i2 - 4] ^ t) >>> 0;
    }
    return w;
  }
  function encBlock(w, s) {
    var st = [];
    for (var i2 = 0; i2 < 4; i2++) st[i2] = s[i2] ^ w[i2];
    for (var round = 1; round <= 10; round++) {
      var t = [];
      for (var c = 0; c < 4; c++) {
        t[c] = (SBOX[(st[c] >>> 24) & 255] << 24) | (SBOX[(st[c] >>> 16) & 255] << 16) | (SBOX[(st[c] >>> 8) & 255] << 8) | SBOX[st[c] & 255];
      }
      var sh = [];
      for (var c2 = 0; c2 < 4; c2++) {
        var b0 = (t[c2] >>> 24) & 255, b1 = (t[c2] >>> 16) & 255, b2 = (t[c2] >>> 8) & 255, b3 = t[c2] & 255;
        sh[c2] = [b0, b1, b2, b3];
      }
      var rows = [[], [], [], []];
      for (var col = 0; col < 4; col++) for (var row = 0; row < 4; row++) rows[row][col] = sh[col][row];
      for (var row2 = 0; row2 < 4; row2++) {
        var tmp = rows[row2].slice();
        for (var col2 = 0; col2 < 4; col2++) rows[row2][col2] = tmp[(col2 + row2) % 4];
      }
      for (var col3 = 0; col3 < 4; col3++) for (var row3 = 0; row3 < 4; row3++) sh[col3][row3] = rows[row3][col3];
      var mixed = [];
      for (var c3 = 0; c3 < 4; c3++) {
        var a0 = sh[c3][0], a1 = sh[c3][1], a2 = sh[c3][2], a3 = sh[c3][3];
        if (round !== 10) {
          mixed[c3] = ((mul(a0, 2) ^ mul(a1, 3) ^ a2 ^ a3) << 24 | (a0 ^ mul(a1, 2) ^ mul(a2, 3) ^ a3) << 16 | (a0 ^ a1 ^ mul(a2, 2) ^ mul(a3, 3)) << 8 | (mul(a0, 3) ^ a1 ^ a2 ^ mul(a3, 2))) >>> 0;
        } else {
          mixed[c3] = ((a0 << 24) | (a1 << 16) | (a2 << 8) | a3) >>> 0;
        }
      }
      for (var c4 = 0; c4 < 4; c4++) st[c4] = (mixed[c4] ^ w[round * 4 + c4]) >>> 0;
    }
    return st;
  }
  function invShift(st) {
    var cols = [];
    for (var c = 0; c < 4; c++) cols[c] = [(st[c] >>> 24) & 255, (st[c] >>> 16) & 255, (st[c] >>> 8) & 255, st[c] & 255];
    var rows = [[], [], [], []];
    for (var cc = 0; cc < 4; cc++) for (var rr = 0; rr < 4; rr++) rows[rr][cc] = cols[cc][rr];
    for (var r2 = 0; r2 < 4; r2++) { var t2 = rows[r2].slice(); for (var c2 = 0; c2 < 4; c2++) rows[r2][(c2 + r2) % 4] = t2[c2]; }
    for (var c3 = 0; c3 < 4; c3++) for (var r3 = 0; r3 < 4; r3++) cols[c3][r3] = rows[r3][c3];
    var out = [];
    for (var c4 = 0; c4 < 4; c4++) out[c4] = ((cols[c4][0] << 24) | (cols[c4][1] << 16) | (cols[c4][2] << 8) | cols[c4][3]) >>> 0;
    return out;
  }
  function invSub(st) {
    var out = [];
    for (var c = 0; c < 4; c++) out[c] = ((INV[(st[c] >>> 24) & 255] << 24) | (INV[(st[c] >>> 16) & 255] << 16) | (INV[(st[c] >>> 8) & 255] << 8) | INV[st[c] & 255]) >>> 0;
    return out;
  }
  function invMix(st) {
    var out = [];
    for (var c = 0; c < 4; c++) {
      var b0 = (st[c] >>> 24) & 255, b1 = (st[c] >>> 16) & 255, b2 = (st[c] >>> 8) & 255, b3 = st[c] & 255;
      out[c] = ((mul(b0, 14) ^ mul(b1, 11) ^ mul(b2, 13) ^ mul(b3, 9)) << 24 |
                (mul(b0, 9) ^ mul(b1, 14) ^ mul(b2, 11) ^ mul(b3, 13)) << 16 |
                (mul(b0, 13) ^ mul(b1, 9) ^ mul(b2, 14) ^ mul(b3, 11)) << 8 |
                (mul(b0, 11) ^ mul(b1, 13) ^ mul(b2, 9) ^ mul(b3, 14))) >>> 0;
    }
    return out;
  }
  function decBlock(w, s) {
    var st = [];
    for (var i2 = 0; i2 < 4; i2++) st[i2] = s[i2] >>> 0;
    for (var round = 10; round >= 1; round--) {
      for (var k = 0; k < 4; k++) st[k] = (st[k] ^ w[round * 4 + k]) >>> 0;
      if (round !== 10) st = invMix(st);
      st = invShift(st);
      st = invSub(st);
    }
    for (var k2 = 0; k2 < 4; k2++) st[k2] = (st[k2] ^ w[k2]) >>> 0;
    return st;
  }
  function cbc(keyBytes, ivBytes, dataBytes, encrypt) {
    var w = expandKey(keyBytes);
    var iv = [];
    for (var i2 = 0; i2 < 4; i2++) iv[i2] = ((ivBytes[i2 * 4] << 24) | (ivBytes[i2 * 4 + 1] << 16) | (ivBytes[i2 * 4 + 2] << 8) | ivBytes[i2 * 4 + 3]) >>> 0;
    var out = [], prev = iv;
    for (var off = 0; off < dataBytes.length; off += 16) {
      var blk = [];
      for (var j = 0; j < 4; j++) blk[j] = ((dataBytes[off + j * 4] << 24) | (dataBytes[off + j * 4 + 1] << 16) | (dataBytes[off + j * 4 + 2] << 8) | dataBytes[off + j * 4 + 3]) >>> 0;
      var res;
      if (encrypt) res = encBlock(w, [blk[0] ^ prev[0], blk[1] ^ prev[1], blk[2] ^ prev[2], blk[3] ^ prev[3]]);
      else {
        res = decBlock(w, blk);
        res = [(res[0] ^ prev[0]) >>> 0, (res[1] ^ prev[1]) >>> 0, (res[2] ^ prev[2]) >>> 0, (res[3] ^ prev[3]) >>> 0];
      }
      for (var j2 = 0; j2 < 4; j2++) out.push((res[j2] >>> 24) & 255, (res[j2] >>> 16) & 255, (res[j2] >>> 8) & 255, res[j2] & 255);
      if (encrypt) prev = res;
      else prev = blk;
    }
    return out;
  }
  return { cbc: cbc };
})();

function aesEncryptCbcBase64(keyStr, ivStr, plainStr) {
  var data = utf8Encode(plainStr);
  var pad = 16 - (data.length % 16);
  for (var i = 0; i < pad; i++) data.push(pad);
  return base64Encode(AES.cbc(utf8Encode(keyStr), utf8Encode(ivStr), data, true));
}
function aesDecryptCbc(keyStr, ivStr, b64) {
  var bytes = base64Decode(b64);
  if (!bytes.length || bytes.length % 16 !== 0) return "";
  var out = AES.cbc(utf8Encode(keyStr), utf8Encode(ivStr), bytes, false);
  var pad = out[out.length - 1];
  if (pad >= 1 && pad <= 16) out = out.slice(0, out.length - pad);
  return utf8Decode(out);
}

// =============================================================================
// SMALL UTILS
// =============================================================================
function clean(s) {
  return String(s === null || s === undefined ? "" : s)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}
function pick() {
  for (var i = 0; i < arguments.length; i++) {
    var v = arguments[i];
    if (v !== undefined && v !== null && String(v).trim() !== "") return v;
  }
  return "";
}
function encQuery(params) {
  if (!params) return "";
  var parts = [];
  var keys = Object.keys(params);
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    var v = params[k];
    if (v === undefined || v === null || v === "") continue;
    parts.push(encodeURIComponent(k) + "=" + encodeURIComponent(String(v)));
  }
  return parts.join("&");
}
function parseQuery(u) {
  var out = {};
  var s = String(u || "").split("|")[0];
  var qi = s.indexOf("?");
  if (qi < 0) return out;
  var pairs = s.substring(qi + 1).split("&");
  for (var i = 0; i < pairs.length; i++) {
    if (!pairs[i]) continue;
    var eq = pairs[i].indexOf("=");
    var k = eq < 0 ? pairs[i] : pairs[i].substring(0, eq);
    var v = eq < 0 ? "" : pairs[i].substring(eq + 1);
    try { k = decodeURIComponent(k); } catch (e) {}
    try { v = decodeURIComponent(v); } catch (e) {}
    out[k] = v;
  }
  return out;
}
function todayStr() {
  var d = new Date();
  var p = function (n) { return (n < 10 ? "0" : "") + n; };
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}
function makeUuid() {
  var hex = [];
  for (var i = 0; i < 32; i++) hex.push("0123456789abcdef".charAt(Math.floor(Math.random() * 16)));
  var s = hex.join("");
  return s.slice(0, 8) + "-" + s.slice(8, 12) + "-4" + s.slice(13, 16) + "-a" + s.slice(17, 20) + "-" + s.slice(20, 32);
}
// 用户码（header user-key）：服务端要求非空，签名串里也带上它。游客用随机 8 位数字即可
function makeUserCode() {
  var s = "";
  for (var i = 0; i < 8; i++) s += Math.floor(Math.random() * 10);
  return s;
}

// =============================================================================
// IMAGES
// =============================================================================
var PLAIN_HOSTS = ["https://imgpw807.s7n7ue8.com", "https://imgpw807.2u7qzt7.com",
  "https://img807.hkq57tt.com", "https://imgsu807.hkq57tt.com"];
var ENC_HOSTS = ["gdliren123.com", "u3wwetf.com", "m6qzbb4.com", "bdsy56.com", "gzjsqx.com", "k8b3rsp.com"];
var BAD_HOSTS = ["imgsu807.hkq57tt.com"];
var IMG_PROXY = "https://wsrv.nl/?url=";

function hostIsBad(h) {
  for (var i = 0; i < BAD_HOSTS.length; i++) if (String(h).indexOf(BAD_HOSTS[i]) >= 0) return true;
  return false;
}
function imgHosts() {
  var list = [];
  function add(arr) {
    if (!arr) return;
    for (var i = 0; i < arr.length; i++) {
      var h = String(arr[i] || "").replace(/\/+$/, "");
      if (!h || list.indexOf(h) >= 0) continue;
      if (hostIsBad(h)) continue;
      list.push(h);
    }
  }
  if (S) { add(S.fimg); add(S.resource); }
  add(PLAIN_HOSTS);
  return list;
}
function pathOf(url) {
  var m = String(url || "").match(/^https?:\/\/[^\/]+(\/.*)$/);
  return m ? m[1] : String(url || "");
}
function pickImgHost(p) {
  var hosts = imgHosts();
  if (!hosts.length) return "https://img807.hkq57tt.com";
  var h = 0;
  for (var i = 0; i < p.length; i++) h = (h * 31 + p.charCodeAt(i)) >>> 0;
  return hosts[h % hosts.length];
}
function absImage(path) {
  if (!path) return "";
  var p = String(path);
  if (/^https?:\/\//.test(p)) {
    for (var i = 0; i < ENC_HOSTS.length; i++) {
      if (p.indexOf(ENC_HOSTS[i]) >= 0) return pickImgHost(pathOf(p)) + pathOf(p);
    }
    return p;
  }
  return pickImgHost(p) + (p.charAt(0) === "/" ? "" : "/") + p;
}
function gifToJpeg(url) {
  if (!/\.gif(\?|$)/i.test(String(url))) return url;
  return IMG_PROXY + encodeURIComponent(url) + "&output=jpg&w=520";
}
function bestImage(a) {
  if (!a) return "";
  var cands = [a.thumbnail, a.thumb, a.video_cover, a.cover, a.thumb_tiny];
  if (a.multi_pic_thumbnail && a.multi_pic_thumbnail.length) cands = cands.concat(a.multi_pic_thumbnail);
  if (a.thumbnail_list && a.thumbnail_list.length) cands = cands.concat(a.thumbnail_list);
  var gif = "";
  for (var i = 0; i < cands.length; i++) {
    var u = absImage(cands[i]);
    if (!u) continue;
    if (/\.gif(\?|$)/i.test(u)) { if (!gif) gif = u; continue; }
    return u;
  }
  return gif ? gifToJpeg(gif) : "";
}

// =============================================================================
// DURATION / LABELS
// =============================================================================
function modelName(mid) {
  var m = parseInt(mid, 10);
  if (m === 1) return "图集";
  if (m === 2) return "视频";
  if (m === 3) return "视频";
  if (m === 4) return "图文";
  if (m === 5) return "音频";
  if (m === 6) return "长视频";
  return "内容";
}
function stripLiveTag(title) {
  var t = String(title || "");
  var m = t.match(/^\[(ONE\s*直播[^\]]*)\]\s*/i);
  if (!m) return { title: t, live: false };
  return { title: t.slice(m[0].length).trim(), live: true };
}
function sizeLabel(v) {
  var t = String(v == null ? "" : v).trim();
  if (!t) return "";
  return /^\d+(\.\d+)?\s*(KB|MB|GB|TB)$/i.test(t) ? t : "";
}
function durationSeconds(a) {
  if (!a) return 0;
  var vl = parseInt(a.video_length, 10) || 0;
  if (vl > 0) return vl;
  var len = String(a.length || a.duration || "").trim();
  if (!len) return 0;
  var hms = len.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (hms) {
    return hms[3] ? (+hms[1]) * 3600 + (+hms[2]) * 60 + (+hms[3]) : (+hms[1]) * 60 + (+hms[2]);
  }
  var mins = len.match(/(\d+(?:\.\d+)?)\s*(?:分钟|分|min)/i);
  if (mins) return Math.round(parseFloat(mins[1]) * 60);
  var hrs = len.match(/(\d+(?:\.\d+)?)\s*(?:小时|h)/i);
  if (hrs) return Math.round(parseFloat(hrs[1]) * 3600);
  var secs = len.match(/(\d+)\s*(?:秒|s)$/i);
  if (secs) return parseInt(secs[1], 10);
  return 0;
}
function secondsToText(sec) {
  var s = parseInt(sec, 10) || 0;
  if (s <= 0) return "";
  var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  var p = function (n) { return (n < 10 ? "0" : "") + n; };
  return h > 0 ? h + ":" + p(m) + ":" + p(ss) : m + ":" + p(ss);
}

// =============================================================================
// SESSION / HTTP
// =============================================================================
function storageGet(key) {
  try { if (typeof localStorage !== "undefined") return localStorage.getItem(key); } catch (e) {}
  return null;
}
function storageSet(key, val) {
  try { if (typeof localStorage !== "undefined") localStorage.setItem(key, val); } catch (e) {}
}
function loadSession() {
  if (S) return S;
  var raw = storageGet(SES_KEY);
  if (typeof raw === "string" && raw) {
    try {
      var saved = JSON.parse(raw);
      if (saved && saved.token) {
        if (!saved.uk) saved.uk = makeUserCode();
        S = saved;
        return S;
      }
    } catch (e) {}
  }
  S = { uuid: makeUuid(), uk: makeUserCode(), host: "", token: "", api: [], image: [], resource: [], fimg: [], video: [], video_hls: [], audio: [], vplay: [], vdl: [], audl: [], ts: 0 };
  return S;
}
function saveSession() {
  try { storageSet(SES_KEY, JSON.stringify(S)); } catch (e) {}
}
function applyDomains(domain) {
  if (!domain) return;
  if (domain.api && domain.api.length) S.api = domain.api.slice();
  if (domain.image && domain.image.length) S.image = domain.image.slice();
  if (domain.resource && domain.resource.length) S.resource = domain.resource.slice();
  if (domain.flutter_img && domain.flutter_img.length) S.fimg = domain.flutter_img.slice();
  if (domain.video && domain.video.length) S.video = domain.video.slice();
  if (domain.video_hls && domain.video_hls.length) S.video_hls = domain.video_hls.slice();
  if (domain.audio && domain.audio.length) S.audio = domain.audio.slice();
  if (domain.flutter_video_play && domain.flutter_video_play.length) S.vplay = domain.flutter_video_play.slice();
  if (domain.flutter_video_download && domain.flutter_video_download.length) S.vdl = domain.flutter_video_download.slice();
  if (domain.audio_download && domain.audio_download.length) S.audl = domain.audio_download.slice();
}
function hostCandidates() {
  var list = [];
  if (S && S.host) list.push(S.host);
  if (S && S.api) for (var i = 0; i < S.api.length; i++) if (list.indexOf(S.api[i]) < 0) list.push(S.api[i]);
  for (var j = 0; j < SEED_HOSTS.length; j++) if (list.indexOf(SEED_HOSTS[j]) < 0) list.push(SEED_HOSTS[j]);
  return list;
}
function buildHeaders(token) {
  var ts = Math.floor(Date.now() / 1000);
  var uk = S.uk || (S.uk = makeUserCode());
  // 签名串格式：ip.platform.timestamp.userKey.uuid
  var sign = md5Hex(md5Hex("0.0.0.0.3." + ts + "." + uk + "." + S.uuid) + SIGN_SALT);
  return {
    "platform": "3",
    "uuid": S.uuid,
    "timestamp": String(ts),
    "token": token === undefined ? (S.token || "") : token,
    "app-version": APP_VERSION,
    "sign": sign,
    "user-key": uk,
    "ip": "0.0.0.0",
    "User-Agent": UA,
    "Accept": "*/*",
    "Content-Type": "application/x-www-form-urlencoded"
  };
}
function parsePayload(text) {
  if (text === null || text === undefined) return null;
  var str = typeof text === "string" ? text : String(text);
  str = str.trim();
  if (!str) return null;
  if (str.charAt(0) === "{") {
    try { return JSON.parse(str); } catch (e) { return null; }
  }
  var plain = "";
  try { plain = aesDecryptCbc(APP_KEY, APP_IV, str); } catch (e) { plain = ""; }
  if (!plain) return null;
  try { return JSON.parse(plain); } catch (e) { return null; }
}
function postRaw(host, path, params, token) {
  var qs = encQuery(params);
  var body = qs ? aesEncryptCbcBase64(APP_KEY, APP_IV, qs) : "";
  var url = host + "/v2.5/" + path;
  var resp = httpRequest(url, { method: "POST", headers: buildHeaders(token), body: body, timeout: REQUEST_TIMEOUT });
  var text = resp && (resp.body !== undefined ? resp.body : resp);
  return parsePayload(text);
}
function call(path, params, opts) {
  opts = opts || {};
  loadSession();
  var hosts = hostCandidates();
  // 有上次成功的主机就只用它 + 最多 2 个备选，避免一个请求失败后把 9 个域名全试一遍
  if (S.host) {
    var prefer = [S.host];
    for (var hi = 0; hi < hosts.length && prefer.length < 3; hi++) {
      if (prefer.indexOf(hosts[hi]) < 0) prefer.push(hosts[hi]);
    }
    hosts = prefer;
  } else if (hosts.length > 3) {
    hosts = hosts.slice(0, 3);
  }
  var lastErr = null;
  for (var i = 0; i < hosts.length; i++) {
    try {
      var json = postRaw(hosts[i], path, params, opts.tokenOverride);
      if (!json) { lastErr = new Error("empty response"); continue; }
      if (json.code === 200) {
        if (!opts.tokenOverride) { S.host = hosts[i]; saveSession(); }
        return json.data;
      }
      if (json.code === 401) { lastErr = new Error("401 " + (json.message || "")); break; }
      throw new Error("ONE " + json.code + " " + (json.message || ""));
    } catch (e) {
      lastErr = e;
    }
  }
  // token 失效：重新 bootstrap 后只重试一次
  if (!opts.__retried && !opts.tokenOverride && String(lastErr && lastErr.message || "").indexOf("401") >= 0) {
    bootstrap(true);
    opts.__retried = true;
    return call(path, params, opts);
  }
  throw lastErr || new Error("ONE 请求失败");
}
function bootstrap(force) {
  loadSession();
  if (!force && S.token && S.host) return S;
  var hosts = hostCandidates();
  var lastErr = null;
  var deadline = Date.now() + 3500;
  for (var i = 0; i < hosts.length; i++) {
    if (Date.now() > deadline) break;
    try {
      var json = postRaw(hosts[i], "bootstrap", null, "");
      if (json && json.code === 200 && json.data) {
        var user = json.data.user || {};
        S.host = hosts[i];
        S.token = user.token || "";
        applyDomains(json.data.domain);
        S.ts = Date.now();
        saveSession();
        return S;
      }
      lastErr = new Error("bootstrap " + (json && json.code));
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error("ONE 初始化失败");
}

// =============================================================================
// CLASSIFICATION (region partitions)
// =============================================================================
var VIDEO_MODELS = [6, 3];
var TILE_TAGS = [1, 2, 3];
var PARTITIONS = [
  { id: "jp", tag: 2, title: "Nhật" },
  { id: "cn", tag: 3, title: "Trung" },
  { id: "us", tag: 1, title: "Mỹ" },
  { id: "live", tag: 4, title: "Xem Live" }
];
var PCOVER = {};

function partitionById(pid) {
  var key = String(pid || "").toLowerCase();
  for (var i = 0; i < PARTITIONS.length; i++) {
    if (PARTITIONS[i].id === key) return PARTITIONS[i];
  }
  return null;
}
function partitionByTag(tag) {
  var t = parseInt(tag, 10);
  for (var i = 0; i < PARTITIONS.length; i++) {
    if (PARTITIONS[i].tag === t) return PARTITIONS[i];
  }
  return null;
}
function monthStart(offset) {
  var d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - (parseInt(offset, 10) || 0));
  var m = d.getMonth() + 1;
  return d.getFullYear() + "-" + (m < 10 ? "0" + m : "" + m) + "-01";
}
function monthLabel(offset) {
  var d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - (parseInt(offset, 10) || 0));
  return d.getFullYear() + "年" + (d.getMonth() + 1) + "月";
}
var TAG_US = /^(欧美|美国|英国|德国|法国|意大利|西班牙|荷兰|瑞典|瑞士|奥地利|波兰|捷克|匈牙利|罗马尼亚|保加利亚|俄罗斯|乌克兰|白俄罗斯|拉脱维亚|立陶宛|爱沙尼亚|巴西|墨西哥|阿根廷|哥伦比亚|秘鲁|智利|古巴|委内瑞拉|拉美|拉丁|加拿大|澳洲|澳大利亚|新西兰|印度|泰国|越南|菲律宾|印尼|马来西亚|阿拉伯|异域|土耳其|迪拜|以色列|伊朗|黑人|金发|白人|碧眼|西方|外国|欧美无码|欧美精品)$/;
var TAG_JP = /^(日本|日系|日韩|日本无码|日本精品)$/;
var TAG_CN = /^(国产|国语|华语|国产精品|国产无码|港台|台湾|香港|新加坡)$/;
function tagList(a) {
  var arr = (a && a.tags) || [];
  var out = [];
  for (var i = 0; i < arr.length; i++) {
    var t = arr[i];
    var v = typeof t === "string" ? t : (t && (t.slug || t.name || t.title || t.tag_name)) || "";
    v = String(v).replace(/\s+/g, " ").trim();
    if (v) out.push(v);
  }
  return out;
}
function regionByTags(a) {
  var tags = tagList(a);
  var us = 0, jp = 0, cn = 0;
  for (var i = 0; i < tags.length; i++) {
    var t = tags[i];
    if (TAG_US.test(t)) us++;
    else if (TAG_JP.test(t)) jp++;
    else if (TAG_CN.test(t)) cn++;
  }
  if (us && us >= jp && us >= cn) return "us";
  if (jp && jp >= cn) return "jp";
  if (cn) return "cn";
  return "";
}
function classifyByText(a) {
  var title = String(pick(a.title, a.video_name, "") || "");
  var t = title + " " + String(a.author || "");
  var low = t.toLowerCase();
  if (/[\u3040-\u30ff]/.test(t)) return "jp";
  if (/(p站|pornhub|onlyfans|fansly|faphouse|pjgirls|deeper|tushy|vixen|blacked|brazzers|realitykings|naught(y|iamerica)|bangbros|teamskeet|mylf|chaturbate|cb站|推特|x站|洋马|白人|金发|碧眼|欧美|美国|英国|德国|法国|俄罗斯|乌克兰|巴西|拉美|拉丁|大洋马|洋妞|老外|外国|bbc|bwc|尼哥|黑大炮|捷克|西班牙|意大利|加拿大|澳洲|印度|泰国|越南|菲律宾|印尼|马来西亚|阿拉伯|异域|土耳其|迪拜|以色列|韩国|韩系|波兰|匈牙利|罗马尼亚|latina|ebony|russian|blonde)/i.test(low)) return "us";
  if (/\b[a-z]{2,5}[-_]\d{2,5}\b/.test(low)) return "jp";
  if (/(无码|有码|人妻|女优|痴女|素人|日系|日本|和服|风俗|fc2|heyzo|jav|myfans|oppai|s1|sod|falen|moodyz|prestige|ideapocket|ipx|ssni|miaa|madonna|ダスッ|カリビアン|加勒比|一本道|天然むすめ|tokyo\s*hot|10musume|heydouga|无修正|中文字幕|熟女|女教师|痴汉|电车|东京|大阪|温泉)/i.test(t)) return "jp";
  if (/(ai短剧|短剧|探花|门事件|绿播|福利姬|网红|主播|大秀|微密圈|抖音|快手|b站|私拍|旗袍|学生妹|御姐|大圈|传媒|天美|麻豆|星空|糖心|91|抖阴|杏吧|蜜桃|精东|国产|国语|华语|coser|cosplay|推特福利|私人订制|定制合集)/i.test(t)) return "cn";
  var cjk = (t.match(/[\u3400-\u9fff]/g) || []).length;
  var lat = (t.match(/[a-z]/gi) || []).length;
  if (lat > cjk * 1.5 && lat > 6) return "us";
  return "cn";
}
var STRONG_US = /(p站|onlyfans|fansly|faphouse|pjgirls|deeper|tushy|vixen|blacked|brazzers|realitykings|bangbros|teamskeet|mylf|chaturbate|cb站|推特|fansone|manyvids)/i;
var STRONG_CN = /(ai短剧|短剧|探花|门事件|绿播|微密圈|抖音|快手|b站|91|抖阴|杏吧|麻豆|天美|糖心|精东|国语|华语|国产精品)/i;
function classifyPart(a) {
  var title = String(pick(a.title, a.video_name, "") || "");
  if (title.indexOf("[ONE直播") >= 0) return "live";
  if (/直播回放/.test(title) && /one直播/i.test(title)) return "live";
  if (STRONG_US.test(title)) return "us";
  if (STRONG_CN.test(title)) return "cn";
  if (/[\u3040-\u30ff]/.test(title)) return "jp";
  if (/\b[a-z]{2,5}[-_]\d{2,5}\b/i.test(title)) return "jp";
  var byTag = regionByTags(a);
  if (byTag) return byTag;
  return classifyByText(a);
}

// =============================================================================
// PREVIEW FILTER
// =============================================================================
function isPreviewOnly(a) {
  if (!a) return true;
  if (String(a.video_download || "")) return false;
  var file = String(a.video_file || "");
  if (!file) {
    if (!String(a.preview_video || "")) return false;
    return true;
  }
  if (String(a.preview_video || "") === file) return true;
  if (/preview|sample|_pr\.mp4|-pr\.mp4/i.test(file)) return true;
  return false;
}

// =============================================================================
// FEEDS (month scan)
// =============================================================================
function monthTtl(offset) {
  return (parseInt(offset, 10) || 0) <= 1 ? MONTH_TTL : MONTH_TTL_OLD;
}
function fetchMonthPage(model, offset, page, size, sortMode) {
  try {
    var arr = call("article/discovery", {
      model_id: model,
      published_at: monthStart(offset),
      page: page,
      size: size,
      sort: sortMode || "published_at"
    });
    return arr || [];
  } catch (e) {
    return [];
  }
}
function mergeChunks(chunks) {
  var arr = [];
  var seen = {};
  for (var ci = 0; ci < chunks.length; ci++) {
    var chunk = chunks[ci] || [];
    for (var i = 0; i < chunk.length; i++) {
      var it = chunk[i];
      var id = String(it.id);
      if (seen[id]) continue;
      if (isPreviewOnly(it)) continue;
      seen[id] = 1;
      arr.push(it);
    }
  }
  arr.sort(function (x, y) {
    return String(y.published_at || "").localeCompare(String(x.published_at || ""));
  });
  return arr;
}
// mode: "fast" 只取 model 6（长视频），当月太少才补 model 3；"full" 两个 model 都取
function monthFeed(offset, mode) {
  mode = mode === "full" ? "full" : "fast";
  var key = "m" + offset + mode;
  var c = MONTH_CACHE[key];
  if (c && Date.now() - c.ts < monthTtl(offset)) return c.arr;
  if (mode === "fast") {
    var full = MONTH_CACHE["m" + offset + "full"];
    if (full && Date.now() - full.ts < monthTtl(offset)) return full.arr;
  }
  var chunks = [];
  var m6 = fetchMonthPage(6, offset, 1, 50) || [];
  chunks.push(m6);
  if (mode === "full") {
    chunks.push(fetchMonthPage(3, offset, 1, 50) || []);
  }
  var arr = mergeChunks(chunks);
  MONTH_CACHE[key] = { ts: Date.now(), arr: arr };
  return arr;
}
function partitionFeed(part, offset) {
  var key = part.id + ":" + offset;
  var c = PART_CACHE[key];
  if (c && Date.now() - c.ts < monthTtl(offset)) return c.arr;
  var all = monthFeed(offset, "fast");
  var out = [];
  for (var i = 0; i < all.length; i++) {
    if (classifyPart(all[i]) === part.id) out.push(all[i]);
  }
  out.sort(function (x, y) {
    return String(y.published_at || "").localeCompare(String(x.published_at || ""));
  });
  PART_CACHE[key] = { ts: Date.now(), arr: out };
  return out;
}
function hotMonth(offset) {
  var key = "h" + offset;
  var c = HOTMONTH[key];
  if (c && Date.now() - c.ts < (offset <= 1 ? MONTH_TTL : 6 * 60 * 60 * 1000)) return c.arr;
  var chunks = [];
  var m6 = fetchMonthPage(6, offset, 1, 50, "like_number") || [];
  chunks.push(m6);
  var arr = mergeChunks(chunks);
  arr.sort(function (x, y) {
    return (parseInt(y.like_number, 10) || 0) - (parseInt(x.like_number, 10) || 0);
  });
  HOTMONTH[key] = { ts: Date.now(), arr: arr };
  return arr;
}
function newestItems(page, size) {
  var need = page * size;
  var guard = 0;
  var deadline = Date.now() + TIME_BUDGET;
  while (NEWEST.items.length < need && !NEWEST.done && NEWEST.off < 400 && guard < MAX_MONTHS_PER_CALL && Date.now() < deadline) {
    guard++;
    var arr = monthFeed(NEWEST.off);
    if (!arr.length) {
      NEWEST.emptyRun++;
      NEWEST.off++;
      if (NEWEST.emptyRun >= 8) NEWEST.done = true;
      continue;
    }
    NEWEST.emptyRun = 0;
    var label = monthLabel(NEWEST.off);
    for (var i = 0; i < arr.length; i++) {
      var key = String(arr[i].id);
      if (NEWEST.seen[key]) continue;
      NEWEST.seen[key] = 1;
      var it = articleItem(arr[i]);
      it.description = label + " · " + it.description;
      NEWEST.items.push(it);
    }
    NEWEST.off++;
  }
  var start = (page - 1) * size;
  return NEWEST.items.slice(start, start + size);
}
function hotItems(page, size) {
  var need = page * size;
  var guard = 0;
  var deadline = Date.now() + TIME_BUDGET;
  while (HOT.items.length < need && !HOT.done && HOT.off < 400 && guard < MAX_MONTHS_PER_CALL && Date.now() < deadline) {
    guard++;
    var arr = hotMonth(HOT.off);
    if (!arr.length) {
      HOT.emptyRun++;
      HOT.off++;
      if (HOT.emptyRun >= 8) HOT.done = true;
      continue;
    }
    HOT.emptyRun = 0;
    var label = monthLabel(HOT.off);
    for (var i = 0; i < arr.length; i++) {
      var key = String(arr[i].id);
      if (HOT.seen[key]) continue;
      HOT.seen[key] = 1;
      var it = articleItem(arr[i]);
      it.description = label + " 热门 · " + it.description;
      HOT.items.push(it);
    }
    HOT.off++;
  }
  var start = (page - 1) * size;
  return HOT.items.slice(start, start + size);
}
function regionItems(part, page, size) {
  var need = page * size;
  var st = PALL[part.id];
  if (!st) {
    st = { items: [], seen: {}, off: 0, emptyRun: 0, done: false, cover: "" };
    PALL[part.id] = st;
  }
  var guard = 0;
  var deadline = Date.now() + TIME_BUDGET;
  while (st.items.length < need && !st.done && st.off < 400 && guard < MAX_MONTHS_PER_CALL && Date.now() < deadline) {
    guard++;
    var arr = partitionFeed(part, st.off);
    if (!arr.length) {
      st.emptyRun++;
      st.off++;
      if (st.emptyRun >= 8) st.done = true;
      continue;
    }
    st.emptyRun = 0;
    var label = monthLabel(st.off);
    for (var i = 0; i < arr.length; i++) {
      var key = String(arr[i].id);
      if (st.seen[key]) continue;
      st.seen[key] = 1;
      var it = articleItem(arr[i], st.cover);
      it.description = label + " · " + it.description;
      st.items.push(it);
    }
    st.off++;
  }
  var from = (page - 1) * size;
  return st.items.slice(from, from + size);
}
function liveItems(page, size) {
  var arr = [];
  try {
    arr = call("article/search", {
      keyword: "ONE直播",
      model_id: 0,
      series_category: 0,
      page: page,
      size: size
    }) || [];
  } catch (e) { arr = []; }
  var out = [];
  for (var i = 0; i < arr.length; i++) {
    if (isPreviewOnly(arr[i]) && !String(arr[i].video_download || "")) {
      // 直播合集条目本身通常没有视频字段，仍保留
    }
    out.push(articleItem(arr[i]));
  }
  return out;
}

// =============================================================================
// ITEM BUILDERS
// =============================================================================
function articleItem(a, fallbackCover) {
  var id = a.id;
  var cover = bestImage(a) || (fallbackCover || "");
  var liveInfo = stripLiveTag(clean(pick(a.title, a.video_name, "ONE #" + id)));
  var bits = [];
  bits.push(liveInfo.live ? "直播回放" : modelName(a.model_id));
  if (a.author) bits.push(clean(a.author));
  if (a.published_at) bits.push(String(a.published_at).slice(0, 10));
  if (a.views) bits.push("观看 " + a.views);
  if (a.like_number) bits.push("赞 " + a.like_number);
  if (sizeLabel(a.size)) bits.push(sizeLabel(a.size));
  var item = {
    // VIDEO plugin: app không mở trang chi tiết mà lấy thẳng id này để stream.
    // id phải là URL fetchable (placeholder) chứa ?one=line&id=... để cả native lẫn
    // webview đều gọi được parseDetailResponse; id số trần sẽ bị loader từ chối.
    id: PLACEHOLDER + "?one=line&id=" + encodeURIComponent(String(id)) + "&line=0",
    title: liveInfo.title,
    posterUrl: cover,
    backdropUrl: cover,
    description: bits.join(" · "),
    quality: "HD",
    episode_current: "",
    lang: "",
    year: 0
  };
  var sec = durationSeconds(a);
  if (sec > 0) item.episode_current = secondsToText(sec);
  return item;
}
function articleDesc(a) {
  var bits = [];
  bits.push(modelName(a.model_id));
  if (a.author) bits.push(clean(a.author));
  if (a.published_at) bits.push(String(a.published_at).slice(0, 10));
  if (a.views) bits.push("观看 " + a.views);
  if (a.like_number) bits.push("赞 " + a.like_number);
  if (a.collection_number) bits.push("收藏 " + a.collection_number);
  if (a.is_limit_free) bits.push("限时免费");
  var dsec2 = durationSeconds(a);
  if (dsec2 > 0) bits.push(secondsToText(dsec2));
  if (sizeLabel(a.size)) bits.push(sizeLabel(a.size));
  var head = bits.join(" · ");
  var body = clean(pick(a.description, a.video_name, ""));
  return body ? head + "\n" + body : head;
}

// =============================================================================
// STREAM LINES
// =============================================================================
function videoHosts() {
  var list = [];
  function add(arr) {
    if (!arr) return;
    for (var i = 0; i < arr.length; i++) {
      var h = String(arr[i] || "").replace(/\/+$/, "");
      if (!h || list.indexOf(h) >= 0 || hostIsBad(h)) continue;
      list.push(h);
    }
  }
  if (S) { add(S.video); add(S.vdl); add(S.vplay); add(S.audl); add(S.audio); }
  if (!list.length) list = ["https://46e9nz.mfpt8g.com", "https://f86xxm.upmf83.com"];
  return list;
}
function videoLines(a) {
  var lines = [];
  var hosts = videoHosts();
  function pushMp4(path, label, desc) {
    if (!path) return;
    var p = String(path);
    for (var i = 0; i < hosts.length && i < 3; i++) {
      var url = /^https?:\/\//.test(p) ? p : hosts[i] + (p.charAt(0) === "/" ? "" : "/") + p;
      lines.push({
        name: label + " · 线路 " + (i + 1) + (/h265/i.test(p) ? "（H.265）" : ""),
        description: desc,
        url: url
      });
    }
  }
  function absVideo(path, kind) {
    if (!path) return "";
    var p = String(path);
    if (/^https?:\/\//.test(p)) return p;
    var hs = kind === "hls" ? (S && S.video_hls) : kind === "audio" ? (S && S.audio) : (S && S.video);
    if (!hs || !hs.length) hs = ["https://46e9nz.mfpt8g.com"];
    return hs[0] + (p.charAt(0) === "/" ? "" : "/") + p;
  }
  var previewOnly = isPreviewOnly(a);
  pushMp4(a.video_download, "完整版 MP4", "ONE 直连 · 完整片 · 支持拖动");
  if (!previewOnly && a.video_file && String(a.video_file) !== String(a.video_download || "")) {
    pushMp4(a.video_file, "MP4", "ONE 直连 · 支持拖动");
  } else if (previewOnly) {
    pushMp4(a.video_file, "预告 MP4", "ONE 直连 · 预告片（非完整版）");
  }
  if (!lines.length || previewOnly) {
    if (a.video_hls) lines.push({ name: "HLS 备用", description: "ONE HLS · 加密清单，可能无法直接播放", url: absVideo(a.video_hls, "hls") });
    if (a.video_hls_h265) lines.push({ name: "HLS H.265 备用", description: "ONE HLS · 加密清单，可能无法直接播放", url: absVideo(a.video_hls_h265, "hls") });
  }
  if (a.audio_file) lines.push({ name: "音频", description: "ONE FM", url: absVideo(a.audio_file, "audio") });
  if (a.audio_hls) lines.push({ name: "音频 HLS", description: "ONE FM · HLS", url: absVideo(a.audio_hls, "hls") });
  if (!lines.length && a.preview_video) lines.push({ name: "预览", description: "ONE 预览片段", url: absVideo(a.preview_video) });
  return lines;
}
function fetchArticle(id) {
  bootstrap(false);
  var a = call("article/detail", { id: id });
  if (!a) throw new Error("ONE 未返回详情：" + id);
  return a;
}
function resolveArticle(id) {
  var cached = STREAM_CACHE[id];
  if (cached && Date.now() - cached.ts < STREAM_TTL) return cached;
  var a = fetchArticle(id);
  var lines = videoLines(a);
  var rec = { article: a, lines: lines, ts: Date.now() };
  STREAM_CACHE[id] = rec;
  return rec;
}
function lineUrl(id, idx) {
  return PLACEHOLDER + "?one=line&id=" + encodeURIComponent(String(id)) + "&line=" + (parseInt(idx, 10) || 0);
}
function mimeOf(url) {
  var u = String(url || "").toLowerCase();
  if (/\.m3u8(\?|$)/.test(u)) return "application/x-mpegURL";
  if (/\.mp3(\?|$)|\.m4a(\?|$)|\.aac(\?|$)/.test(u)) return "audio/mpeg";
  if (/audio/.test(u)) return "audio/mp4";
  return "video/mp4";
}

// =============================================================================
// PLUGIN API - MANIFEST / SECTIONS / FILTERS
// =============================================================================
function getManifest() {
  try {
    return JSON.stringify({
      "id": "onex",
      "name": "ONEX",
      "version": "1.1.2",
      "author": "alokillgtv",
      "info": "ONEX Nguồn XXX của anh bạn trung quốc.",
      "description": "ONEX Nguồn XXX của anh bạn trung quốc.",
      "baseUrl": "https://one.app",
      "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/onex.png",
      "isEnabled": true,
      "isAdult": true,
      "adblock": true,
      "subtitleCat": true,
      "type": "VIDEO",
      "playerType": "exoplayer",
      "debug": false
    });
  } catch (e) {
    return JSON.stringify({
      "id": "one",
      "name": "ONE一个",
      "version": "1.0.0",
      "info": "ONE: " + e,
      "baseUrl": "https://one.app",
      "isEnabled": true,
      "type": "MOVIE",
      "playerType": "exoplayer"
    });
  }
}

function getHomeSections() {
  return JSON.stringify([
    { slug: "newest", title: "Hàng Mới", type: "Grid" }
  ]);
}

function getPrimaryCategories() {
  return JSON.stringify(PARTITIONS.map(function (p) {
    return { name: p.title, slug: p.id };
  }));
}

function getFilterConfig() {
  try {
    return JSON.stringify({
      category: PARTITIONS.map(function (p) {
        return { name: p.title, value: p.id };
      })
    });
  } catch (e) {
    return JSON.stringify({ category: [] });
  }
}

// =============================================================================
// PLUGIN API - URL BUILDERS
// =============================================================================
function kindOf(slug) {
  var s = String(slug || "newest").replace(/^\/+/, "").toLowerCase();
  if (s === "hot" || s === "newest" || s === "live") return s;
  if (s === "jp" || s === "cn" || s === "us") return s;
  return "newest";
}
function getUrlList(slug, filtersJson) {
  try {
    var page = 1;
    var path = kindOf(slug);
    if (filtersJson) {
      var fixed = String(filtersJson).replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":').replace(/:,/g, ":");
      try {
        var filters = JSON.parse(fixed);
        page = parseInt(filters.page) || 1;
        if (filters.category) {
          if (Array.isArray(filters.category) && filters.category.length > 0) {
            path = kindOf(filters.category[0].slug || filters.category[0].value || path);
          } else if (typeof filters.category === "string") {
            path = kindOf(filters.category);
          }
        }
      } catch (e) {}
    }
    if (page < 1) page = 1;
    return PLACEHOLDER + "?one=list&kind=" + encodeURIComponent(path) + "&page=" + page;
  } catch (e) {
    return PLACEHOLDER + "?one=list&kind=newest&page=1";
  }
}
function getUrlSearch(keyword, filtersJson) {
  var page = 1;
  if (filtersJson) {
    try {
      var filters = JSON.parse(String(filtersJson).replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":').replace(/:,/g, ":"));
      page = parseInt(filters.page) || 1;
    } catch (e) {}
  }
  if (page < 1) page = 1;
  return PLACEHOLDER + "?one=search&keyword=" + encodeURIComponent(String(keyword || "").trim()) + "&page=" + page;
}
function getUrlDetail(slug) {
  try {
    var s = String(slug || "").trim();
    if (!s) return "";
    if (/^https?:\/\//i.test(s)) return s;
    var m = s.match(/(?:one:\/\/a\/|^)(\d+)/);
    if (m) return PLACEHOLDER + "?one=detail&id=" + m[1];
    return PLACEHOLDER + "?one=detail&id=" + encodeURIComponent(s);
  } catch (e) {
    return "";
  }
}
function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// PLUGIN API - LIST / SEARCH PARSERS
// =============================================================================
function listResult(items, page) {
  return JSON.stringify({
    items: items,
    pagination: { currentPage: page, totalPages: 999, itemsPerPage: items.length }
  });
}
function emptyList() {
  return listResult([], 1);
}
// 列表缓存：脚本每次调用可能被 native 重置，放 localStorage 里，5 分钟内重复打开秒出
function listCacheKey(kind, page, extra) {
  return "one:list:v1:" + kind + ":" + (extra || "") + ":" + page;
}
function listCacheRead(key, ttl) {
  try {
    var raw = storageGet(key);
    if (!raw) return null;
    var o = JSON.parse(raw);
    if (!o || !o.json || !o.ts) return null;
    return { json: o.json, stale: (Date.now() - o.ts) > ttl };
  } catch (e) { return null; }
}
function listCacheWrite(key, json) {
  try { storageSet(key, JSON.stringify({ ts: Date.now(), json: json })); } catch (e) {}
}
function parseListResponse(html, apiUrl) {
  var kind = "newest";
  var page = 1;
  var cacheKey = "";
  var cached = null;
  try {
    var q = parseQuery(apiUrl);
    kind = kindOf(q.kind);
    page = Math.max(1, parseInt(q.page, 10) || 1);
    cacheKey = listCacheKey(kind, page, "");
    cached = listCacheRead(cacheKey, LIST_CACHE_TTL);
    if (cached && !cached.stale) return cached.json;
    bootstrap(false);
    var items = [];
    if (kind === "newest") items = newestItems(page, PAGE_SIZE);
    else if (kind === "hot") items = hotItems(page, PAGE_SIZE);
    else if (kind === "live") items = liveItems(page, PAGE_SIZE);
    else {
      var part = partitionById(kind);
      if (!part) return cached ? cached.json : emptyList();
      items = regionItems(part, page, PAGE_SIZE);
    }
    if (items.length) {
      var out = listResult(items, page);
      listCacheWrite(cacheKey, out);
      return out;
    }
    return cached ? cached.json : listResult(items, page);
  } catch (e) {
    log("parseListResponse[err]: " + e);
    return cached ? cached.json : emptyList();
  }
}
function parseSearchResponse(html, apiUrl) {
  var page = 1;
  var cacheKey = "";
  var cached = null;
  try {
    var q = parseQuery(apiUrl);
    var keyword = clean(q.keyword || "");
    page = Math.max(1, parseInt(q.page, 10) || 1);
    if (!keyword) return emptyList();
    cacheKey = listCacheKey("search", page, encodeURIComponent(keyword));
    cached = listCacheRead(cacheKey, LIST_CACHE_TTL);
    if (cached && !cached.stale) return cached.json;
    bootstrap(false);
    var arr = call("article/search", {
      keyword: keyword,
      model_id: 0,
      series_category: 0,
      page: page,
      size: PAGE_SIZE
    }) || [];
    var items = [];
    for (var i = 0; i < arr.length; i++) items.push(articleItem(arr[i]));
    if (items.length) {
      var out = listResult(items, page);
      listCacheWrite(cacheKey, out);
      return out;
    }
    return cached ? cached.json : listResult(items, page);
  } catch (e) {
    log("parseSearchResponse[err]: " + e);
    return cached ? cached.json : emptyList();
  }
}

// =============================================================================
// PLUGIN API - DETAIL
// =============================================================================
function parseMovieDetail(html, url) {
  try {
    var q = parseQuery(url);
    var id = q.id || String(url || "").replace(/^.*?(\d+).*$/, "$1");
    var rec = resolveArticle(id);
    var a = rec.article;
    var cover = bestImage(a);
    var liveInfo = stripLiveTag(clean(pick(a.title, a.video_name, "ONE #" + id)));
    var title = liveInfo.title || ("ONE #" + id);
    var tags = [];
    if (a.tag_list && a.tag_list.length) tags = a.tag_list;
    else if (a.tags && a.tags.length) tags = a.tags;
    var names = [];
    for (var ti = 0; ti < tags.length; ti++) {
      var tt = tags[ti];
      var nm = typeof tt === "string" ? tt : (tt && (tt.slug || tt.name || tt.title || tt.tag_name)) || "";
      nm = clean(nm);
      if (nm && names.indexOf(nm) < 0) names.push(nm);
    }

    var episodes = [];
    for (var li = 0; li < rec.lines.length; li++) {
      episodes.push({
        name: rec.lines[li].name,
        slug: "line-" + li,
        id: lineUrl(id, li)
      });
    }
    // 直播合集：每一场都是独立条目
    if (a.collection_list && a.collection_list.length) {
      for (var ei = 0; ei < a.collection_list.length; ei++) {
        var ep = a.collection_list[ei];
        var epTitle = clean(pick(ep.video_name, ep.title, "第 " + (ep.episode || ei + 1) + " 场"));
        var epLines = videoLines(ep);
        STREAM_CACHE[String(ep.id)] = { article: ep, lines: epLines, ts: Date.now() };
        episodes.push({
          name: epTitle,
          slug: "ep-" + String(ep.id),
          id: lineUrl(ep.id, 0)
        });
      }
    }
    if (!episodes.length) {
      episodes.push({ name: "Không có nguồn video", slug: "none", id: PLACEHOLDER + "?one=none&id=" + encodeURIComponent(String(id)) });
    }

    var durationText = secondsToText(durationSeconds(a));
    return JSON.stringify({
      id: String(id),
      title: title,
      originName: clean(pick(a.video_name, a.title, "")),
      posterUrl: cover,
      backdropUrl: cover,
      description: articleDesc(a),
      year: 2026,
      quality: "HD",
      rating: 0,
      status: "",
      category: names.join(" · "),
      episode_current: durationText,
      duration: durationText,
      casts: clean(a.author || ""),
      director: "",
      country: "",
      lang: "",
      extra: "",
      servers: [{ name: "ONE一个", episodes: episodes }]
    });
  } catch (e) {
    log("parseMovieDetail[err]: " + e);
    return JSON.stringify({
      id: url || "error",
      title: "ONE 一个",
      description: String(e && e.message ? e.message : e),
      servers: []
    });
  }
}

// =============================================================================
// PLUGIN API - STREAM
// =============================================================================
function parseDetailResponse(html, apiUrl, datasend) {
  try {
    var q = parseQuery(apiUrl);
    if (q.one === "none") {
      return JSON.stringify({ url: BLANK_VIDEO, mimeType: "video/mp4", isEmbed: false, headers: {}, subtitles: [] });
    }
    var id = q.id;
    // VIDEO plugin: app có thể truyền thẳng id số (không phải URL ?one=line&id=...).
    if (!id) {
      var _mm = String(apiUrl || "").match(/(\d{3,})/);
      if (_mm) id = _mm[1];
    }
    var idx = parseInt(q.line, 10) || 0;
    var rec = STREAM_CACHE[id];
    if (!rec || Date.now() - rec.ts >= STREAM_TTL) rec = resolveArticle(id);
    var lines = (rec && rec.lines) || [];
    if (!lines.length) throw new Error("No stream line");
    var line = lines[idx] || lines[0];
    if (!line || !line.url) throw new Error("No stream url");
    return JSON.stringify({
      url: String(line.url),
      mimeType: mimeOf(line.url),
      isEmbed: false,
      headers: { "User-Agent": UA },
      subtitles: []
    });
  } catch (e) {
    log("parseDetailResponse[err]: " + e);
    return JSON.stringify({ url: BLANK_VIDEO, mimeType: "video/mp4", isEmbed: false, headers: {}, subtitles: [] });
  }
}

// Native gọi getStreamLink TRƯỚC parseDetailResponse. Plugin VIDEO dùng id số trực tiếp
// (không phải URL) nên phải tự resolve ở đây; nếu không sẽ trả blank.
function getStreamLink(episodeId, datasend) {
  try {
    var s = String(episodeId || "");
    var q = parseQuery(s);
    var id = q.id;
    if (!id) {
      var mm = s.match(/(\d{3,})/);
      if (mm) id = mm[1];
    }
    var idx = parseInt(q.line, 10) || 0;
    if (!id) throw new Error("ONE no id: " + s.slice(0, 60));
    var rec = STREAM_CACHE[id];
    if (!rec || Date.now() - rec.ts >= STREAM_TTL) rec = resolveArticle(id);
    var lines = (rec && rec.lines) || [];
    if (!lines.length) throw new Error("ONE no stream line");
    var line = lines[idx] || lines[0];
    if (!line || !line.url) throw new Error("ONE no stream url");
    return JSON.stringify({
      url: String(line.url),
      mimeType: mimeOf(line.url),
      isEmbed: false,
      headers: { "User-Agent": UA },
      subtitles: []
    });
  } catch (e) {
    log("getStreamLink[err]: " + e);
    return JSON.stringify({ url: BLANK_VIDEO, mimeType: "video/mp4", isEmbed: false, headers: {}, subtitles: [] });
  }
}

// =============================================================================
// PLUGIN API - CATEGORIES / COUNTRIES / YEARS
// =============================================================================
function parseCategoriesResponse(apiResponseJson) {
  return JSON.stringify(PARTITIONS.map(function (p) {
    return { name: p.title, slug: p.id };
  }));
}
function parseCountriesResponse() { return "[]"; }
function parseYearsResponse() { return "[]"; }

/**
 * Plugin Tts Free (type: "tts") cho VAAPP
 * Tham khảo từ Cartesia TTS:
 * - Tích hợp 13 giọng đọc AI tiếng Việt (9 Nữ, 4 Nam) kèm link nghe thử trực tiếp.
 * - Tự động xin access-token ngắn hạn (60s) trực tiếp từ https://backend.cartesia.ai/access-token/site
 *   và cache tái sử dụng cho đến khi còn <= 15s để tiết kiệm hạn mức (~150 token/ngày/IP).
 * - Gọi trực tiếp REST endpoint `POST https://api.cartesia.ai/tts/bytes` trả về MP3 44.1kHz 128kbps
 *   dạng Base64 (`audioBase64`) để App giải mã và phát ngay, không cần WebSocket.
 * - Hỗ trợ tốc độ đọc (`rate`: 0.6–1.5) và cảm xúc (`neutral`, `calm`, `angry`, `content`, `sad`).
 *
 * Khai báo trong plugins.json:
 * {
 *   "id": "vax_tts_free",
 *   "name": "Tts Free",
 *   "version": "1.0.0",
 *   "type": "tts",
 *   "isVip": false,
 *   "description": "Kho 13 giọng đọc AI tiếng Việt miễn phí (Nam/Nữ), tốc độ phản hồi nhanh",
 *   "scriptUrl": "https://.../vax_tts_free_plugin.js"
 * }
 */

var TOKEN_URL = "https://backend.cartesia.ai/access-token/site";
var TTS_BYTES_URL = "https://api.cartesia.ai/tts/bytes";
var API_VERSION = "2026-08-14";
var DEFAULT_MODEL = "sonic-3.6";
var DEFAULT_LANGUAGE = "vi";
var DEFAULT_SAMPLE_RATE = 44100;
var DEFAULT_BIT_RATE = 128000;
var REQUEST_TIMEOUT_MS = 30000;

var SAMPLE_BASE = "https://vaxplugin.alokillgtv.workers.dev/tv/novel/file4/";

var DEFAULT_UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

var TTS_FREE_VOICES = [
    {
        id: "8e8f222d-c817-4cc5-822b-8bf76ca7e98d",
        name: "Diễm Liên",
        sex: "Nữ",
        tagline: "Nhẹ nhàng, truyền cảm",
        file: "8e8f222d-c817-4cc5-822b-8bf76ca7e98d - Diễm Liên (Nữ).mp3"
    },
    {
        id: "935a9060-373c-49e4-b078-f4ea6326987a",
        name: "Hoa Linh",
        sex: "Nữ",
        tagline: "Êm dịu, tự nhiên",
        file: "935a9060-373c-49e4-b078-f4ea6326987a - Hoa Linh (Nữ).mp3"
    },
    {
        id: "097283b8-f785-42e2-bbf0-83738e0be65a",
        name: "Ninh Ngọc",
        sex: "Nữ",
        tagline: "Rõ ràng, mạch lạc",
        file: "097283b8-f785-42e2-bbf0-83738e0be65a - Ninh Ngọc (Nữ).mp3"
    },
    {
        id: "b1ef4710-125e-4304-923e-ec243fbe0f9c",
        name: "Phiêu Hương",
        sex: "Nữ",
        tagline: "Điềm tĩnh, dễ nghe",
        file: "b1ef4710-125e-4304-923e-ec243fbe0f9c - Phiêu Hương (Nữ).mp3"
    },
    {
        id: "882d4b0b-d812-4252-8cd4-fbe25cb09f61",
        name: "Bích Trâm",
        sex: "Nữ",
        tagline: "Tươi tắn, thân thiện",
        file: "882d4b0b-d812-4252-8cd4-fbe25cb09f61 - Bích Trâm (Nữ).mp3"
    },
    {
        id: "f1bdc97e-76d1-4bfe-95ba-f3a0bc7e6a7e",
        name: "Thanh Trang",
        sex: "Nữ",
        tagline: "Trầm ổn, ôn hòa",
        file: "f1bdc97e-76d1-4bfe-95ba-f3a0bc7e6a7e - Thanh Trang (Nữ).mp3"
    },
    {
        id: "66dd66aa-0d97-4bc0-be78-e0560923ceef",
        name: "Vũ Hoa",
        sex: "Nữ",
        tagline: "Chuẩn mực, rõ chữ",
        file: "66dd66aa-0d97-4bc0-be78-e0560923ceef - Vũ Hoa (Nữ).mp3"
    },
    {
        id: "d2065f28-70d9-434a-8563-4769b06e8bc0",
        name: "Mỹ Nhung",
        sex: "Nữ",
        tagline: "Sắc nét, dứt khoát",
        file: "d2065f28-70d9-434a-8563-4769b06e8bc0 - Mỹ Nhung (Nữ).mp3"
    },
    {
        id: "b8cd71e3-bc14-4538-a530-d6314731c036",
        name: "Liễu Hồng",
        sex: "Nữ",
        tagline: "Đa ngôn ngữ, êm ái",
        file: "b8cd71e3-bc14-4538-a530-d6314731c036 - Liễu Hồng (Nữ).mp3"
    },
    {
        id: "0e58d60a-2f1a-4252-81bd-3db6af45fb41",
        name: "Minh Dực",
        sex: "Nam",
        tagline: "Hội thoại (miền Trung)",
        file: "0e58d60a-2f1a-4252-81bd-3db6af45fb41 - Minh Dực (Nam).mp3"
    },
    {
        id: "311de63c-7fb4-4a21-b920-a006550b3c98",
        name: "Bắc Hải",
        sex: "Nam",
        tagline: "Trầm ấm, rõ ràng",
        file: "311de63c-7fb4-4a21-b920-a006550b3c98 - Bắc Hải (Nam).mp3"
    },
    {
        id: "4aed132b-81d7-4afb-b0a5-487ca91a37a4",
        name: "Phú Bảo",
        sex: "Nam",
        tagline: "Điềm đạm, tự nhiên",
        file: "4aed132b-81d7-4afb-b0a5-487ca91a37a4 - Phú Bảo (Nam).mp3"
    },
    {
        id: "e866be38-7625-494b-99fe-cc0b45488043",
        name: "Duy Khiêm",
        sex: "Nam",
        tagline: "Ấm áp, dễ nghe",
        file: "e866be38-7625-494b-99fe-cc0b45488043 - Duy Khiêm (Nam).mp3"
    }
];

var _cachedToken = "";
var _cachedTokenExp = 0;

function getManifest() {
    return {
        id: "vax_pro_tts",
        name: "Tts Free",
        version: "1.0.1",
        type: "tts",
        isVip: false,
        author: "VAAPP",
        description: "Kho 13 giọng đọc AI tiếng Việt miễn phí (Nam/Nữ), tốc độ phản hồi nhanh"
    };
}

function isSubtitleToVoice() {
    return false;
}

function getVoices() {
    var list = [];
    for (var i = 0; i < TTS_FREE_VOICES.length; i++) {
        var v = TTS_FREE_VOICES[i];
        list.push({
            id: "ttsfree_" + v.id,
            displayName: v.name + " (" + v.sex + ")",
            gender: v.sex,
            category: "Tts Free",
            description: "Tts Free · " + v.tagline,
            engineType: "js_api",
            sampleUrl: SAMPLE_BASE + encodeURIComponent(v.file),
            isSubtitleToVoice: false,
            isPro: false
        });
    }
    return JSON.stringify(list);
}

/* ============================================================
 *  Tiện ích xử lý văn bản, cảm xúc & Base64URL / JWT
 * ============================================================ */

function stripEmojis(str) {
    return String(str || "")
        .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, " ")
        .replace(/[\u2600-\u27BF\uFE0F]/g, " ")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{2,}/g, "\n")
        .trim();
}

function resolveVoiceId(voiceId) {
    var clean = String(voiceId || "")
        .replace(/^offline_/, "")
        .replace(/^ttsfree_/, "")
        .trim();
    for (var i = 0; i < TTS_FREE_VOICES.length; i++) {
        if (TTS_FREE_VOICES[i].id.toLowerCase() === clean.toLowerCase()) {
            return TTS_FREE_VOICES[i].id;
        }
    }
    // Cho phép truyền trực tiếp UUID voice hợp lệ
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clean)) {
        return clean;
    }
    return TTS_FREE_VOICES[0].id;
}

var VALID_EMOTIONS = {
    neutral: true,
    calm: true,
    angry: true,
    content: true,
    sad: true
};

function resolveEmotion(emotionHint) {
    var raw = String(emotionHint || "").replace(/[\[\]]/g, "").trim().toLowerCase();
    if (!raw) return "";
    if (VALID_EMOTIONS[raw]) return raw;
    if (raw === "happy" || raw === "warm" || raw === "excited" || raw === "laughs" || raw === "chuckles") {
        return "content";
    }
    if (raw === "sobs" || raw === "sighs" || raw === "fearful") {
        return "sad";
    }
    if (raw === "shouting") {
        return "angry";
    }
    if (raw === "whisper" || raw === "whispering") {
        return "calm";
    }
    return "";
}

function decodeBase64UrlToUtf8(input) {
    var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    var str = String(input || "").replace(/-/g, "+").replace(/_/g, "/").replace(/\s+/g, "");
    while (str.length % 4 !== 0) str += "=";
    var out = "";
    for (var i = 0; i < str.length; i += 4) {
        var c1 = chars.indexOf(str.charAt(i));
        var c2 = chars.indexOf(str.charAt(i + 1));
        var c3 = str.charAt(i + 2) === "=" ? -1 : chars.indexOf(str.charAt(i + 2));
        var c4 = str.charAt(i + 3) === "=" ? -1 : chars.indexOf(str.charAt(i + 3));
        if (c1 < 0 || c2 < 0) break;
        out += String.fromCharCode((c1 << 2) | (c2 >> 4));
        if (c3 >= 0) {
            out += String.fromCharCode(((c2 & 15) << 4) | (c3 >> 2));
            if (c4 >= 0) {
                out += String.fromCharCode(((c3 & 3) << 6) | c4);
            }
        }
    }
    return out;
}

function parseJwtExp(token) {
    try {
        var parts = String(token || "").split(".");
        if (parts.length < 2) return 0;
        var payloadStr = decodeBase64UrlToUtf8(parts[1]);
        var payload = JSON.parse(payloadStr);
        return payload && typeof payload.exp === "number" ? payload.exp : 0;
    } catch (e) {
        return 0;
    }
}

/* ============================================================
 *  Quản lý Token (tự động lấy trực tiếp & cache đến khi còn <= 15s)
 * ============================================================ */

function requestFreshToken() {
    var resp = httpRequest(TOKEN_URL, {
        method: "GET",
        headers: {
            "Accept": "application/json",
            "Cache-Control": "no-store",
            "User-Agent": DEFAULT_UA
        },
        timeoutMs: 15000
    });
    if (!resp || !resp.isSuccessful || !resp.body) {
        return "";
    }
    try {
        var j = JSON.parse(resp.body);
        return String((j && (j.token || j.api_key || j.key)) || "").trim();
    } catch (e) {
        return "";
    }
}

function getAccessToken(forceRefresh) {
    var nowSec = Math.floor(Date.now() / 1000);
    if (!forceRefresh && _cachedToken && _cachedTokenExp > nowSec + 15) {
        return _cachedToken;
    }

    var fresh = requestFreshToken();
    if (!fresh) return "";

    var exp = parseJwtExp(fresh);
    _cachedToken = fresh;
    _cachedTokenExp = exp > nowSec ? exp : (nowSec + 60);
    return fresh;
}

function clearCachedToken() {
    _cachedToken = "";
    _cachedTokenExp = 0;
}

/* ============================================================
 *  Tổng hợp giọng nói (POST /tts/bytes -> MP3 Base64)
 * ============================================================ */

function requestTtsBytes(token, payloadStr) {
    return httpRequest(TTS_BYTES_URL, {
        method: "POST",
        headers: {
            "Cartesia-Version": API_VERSION,
            "Authorization": "Bearer " + token,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
            "User-Agent": DEFAULT_UA
        },
        body: payloadStr,
        responseEncoding: "base64",
        timeoutMs: REQUEST_TIMEOUT_MS
    });
}

function synthesize(paramsJson) {
    var params = {};
    try { params = JSON.parse(paramsJson || "{}"); } catch (e) {}

    var cleanText = stripEmojis(params.text || "");
    if (!cleanText) return "";

    var voiceId = resolveVoiceId(params.rawVoiceId || params.voiceId || "");
    var speed = parseFloat(params.rate);
    if (isNaN(speed)) speed = 1.0;
    if (speed < 0.6) speed = 0.6;
    if (speed > 1.5) speed = 1.5;

    var emotion = resolveEmotion(params.emotionHint || "");

    var bodyObj = {
        model_id: DEFAULT_MODEL,
        transcript: cleanText,
        voice: {
            mode: "id",
            id: voiceId
        },
        language: DEFAULT_LANGUAGE,
        output_format: {
            container: "mp3",
            bit_rate: DEFAULT_BIT_RATE,
            sample_rate: DEFAULT_SAMPLE_RATE
        }
    };

    var genCfg = {};
    if (Math.abs(speed - 1.0) >= 0.02) {
        genCfg.speed = Math.round(speed * 100) / 100;
    }
    if (emotion) {
        genCfg.emotion = emotion;
    }
    if (genCfg.speed !== undefined || genCfg.emotion !== undefined) {
        bodyObj.generation_config = genCfg;
    }

    var payloadStr = JSON.stringify(bodyObj);

    for (var attempt = 0; attempt < 2; attempt++) {
        var token = getAccessToken(attempt > 0);
        if (!token) return "";

        var resp = requestTtsBytes(token, payloadStr);
        if (!resp) return "";

        if (resp.isSuccessful && resp.body && resp.body.length > 200) {
            return JSON.stringify({
                audioBase64: resp.body,
                format: "mp3"
            });
        }

        // Hết quota / rate limit -> dừng ngay, không spam retry
        if (resp.status === 429) {
            return "";
        }

        // Token hết hạn hoặc bị từ chối -> xoá cache và thử lấy token mới 1 lần
        if (resp.status === 401 || resp.status === 403) {
            clearCachedToken();
            continue;
        }

        break;
    }

    return "";
}

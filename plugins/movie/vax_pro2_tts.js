/**
 * Plugin VAX PRO 2 TTS (LarVoice AI Subtitle-to-Voice) - type: "tts"
 * - Khai báo hàm `isSubtitleToVoice() { return true; }` để App nhận diện plugin hỗ trợ
 *   gửi kèm mốc thời gian phụ đề SRT:
 *   1
 *   00:00:00,000 --> 00:00:02,350
 *   <Nội dung câu phụ đề>
 * - Tự động tải động toàn bộ danh sách giọng đọc từ API LarVoice (`https://api.larvoice.com/voices`)
 *   trong trang quản lý giọng thay vì khai báo cứng.
 *
 * Khai báo trong plugins.json:
 * {
 *   "id": "vax_pro2_tts",
 *   "name": "Giọng Đọc VAX PRO 2 (Khớp Mốc Sub)",
 *   "version": "1.1.0",
 *   "type": "tts",
 *   "isVip": true,
 *   "description": "Kho giọng đọc AI tự động co giãn khớp tuyệt đối với mốc thời gian phụ đề",
 *   "scriptUrl": "https://.../vax_pro2_tts_plugin.js"
 * }
 */

var LARVOICE_API_KEY = ""; // Điền Bearer API Key LarVoice tại đây
var TTS_API = "https://api.larvoice.com/v1/tts";
var SUBTITLES_API = "https://api.larvoice.com/v1/subtitles";
var VOICES_API = "https://api.larvoice.com/voices";
var USER_VOICES_API = "https://api.larvoice.com/user/voices";
var SAMPLE_VOICE_BASE = "https://api.larvoice.com/voices/";
var MODEL_NAME = "v3-fast"; // Chỉ sử dụng v3-fast vì miễn phí trên LarVoice
var VOICES_PER_PAGE = 30; // Giới hạn tối đa mỗi trang của LarVoice API là 30
var VOICES_MAX_PAGES = 30;
var AGE_LABELS = {
    young: "Trẻ",
    adult: "Trưởng thành",
    middle_aged: "Trung niên",
    old: "Cao tuổi"
};

function getManifest() {
    return {
        id: "vax_pro2_tts",
        name: "Giọng Đọc VAX PRO 2 (Khớp Mốc Sub)",
        version: "1.1.0",
        iconUrl: "https://vaxplugin.alokillgtv02.workers.dev/img/vaxai.png",
        type: "tts",
        isVip: true,
        author: "VAAPP",
        description: "Kho giọng đọc AI tự động căn khớp mốc thời gian phụ đề (Subtitle-to-Voice), đồng bộ động từ"
    };
}

/**
 * Hàm khai báo cho App biết plugin này hỗ trợ nhận mốc thời gian của phụ đề (Subtitle-to-Voice):
 * 1
 * 00:00:00,000 --> 00:00:02,350
 * <Nội dung câu phụ đề>
 */
function isSubtitleToVoice() {
    return true;
}

function buildVoicesPageUrl(page) {
    return VOICES_API + "?page=" + page + "&per_page=" + VOICES_PER_PAGE + "&language=vi";
}

function parseJsonSafe(raw) {
    if (!raw || typeof raw !== "string") return null;
    try {
        return JSON.parse(raw);
    } catch (e) {
        return null;
    }
}

function fetchVoicesJson(url, headers) {
    try {
        var resp = fetch(url, {
            method: "GET",
            headers: headers || { "Accept": "application/json" }
        });
        if (resp && resp.ok) {
            return resp.json();
        }
    } catch (e) {}
    return null;
}

function appendVoicesFromApiArray(items, seenIds, outList, isPersonal) {
    if (!Array.isArray(items)) return;
    for (var i = 0; i < items.length; i++) {
        var v = items[i];
        if (!v || v.available === false) continue;

        var rawId = String(v.voice_id || v.id || "").trim();
        if (!rawId || seenIds[rawId]) continue;
        seenIds[rawId] = true;

        var name = String(v.voice_name || v.name || rawId).trim();
        var sex = String(v.sex || "").trim().toLowerCase();
        var gender = (sex === "male" || sex === "nam") ? "Nam" : "Nữ";
        var ageKey = String(v.age_group || "").trim().toLowerCase();
        var ageLabel = AGE_LABELS[ageKey] || "";
        var desc = isPersonal
            ? "Vax Pro 2 · Giọng cá nhân"
            : (ageLabel ? ("Vax Pro 2 · " + ageLabel) : "Vax Pro 2 · Tự nhiên");
        var sampleUrl = String(v.audio_url || "").trim() || (SAMPLE_VOICE_BASE + rawId + ".mp3");

        outList.push({
            id: "vaxpro2_" + rawId,
            displayName: name + " (" + gender + ")",
            gender: gender,
            category: "Vax Pro 2",
            description: desc,
            engineType: "js_api",
            sampleUrl: sampleUrl,
            isSubtitleToVoice: true,
            isPro: true
        });
    }
}

function getVoices() {
    var list = [];
    var seenIds = {};
    var headers = { "Accept": "application/json" };

    // Nếu người dùng đã cấu hình API Key riêng -> ưu tiên tải thêm giọng cá nhân (/user/voices)
    if (LARVOICE_API_KEY) {
        var ownedJson = fetchVoicesJson(USER_VOICES_API, {
            "Accept": "application/json",
            "Authorization": "Bearer " + LARVOICE_API_KEY
        });
        if (ownedJson && Array.isArray(ownedJson.data)) {
            appendVoicesFromApiArray(ownedJson.data, seenIds, list, true);
        }
    }

    var firstJson = fetchVoicesJson(buildVoicesPageUrl(1), headers);
    if (!firstJson || !Array.isArray(firstJson.data)) {
        return JSON.stringify(list);
    }
    appendVoicesFromApiArray(firstJson.data, seenIds, list, false);

    var rawLastPage = firstJson.meta && firstJson.meta.last_page ? parseInt(firstJson.meta.last_page, 10) : 1;
    var lastPage = Math.min(Math.max(1, isNaN(rawLastPage) ? 1 : rawLastPage), VOICES_MAX_PAGES);

    if (lastPage > 1) {
        var pageUrls = [];
        for (var p = 2; p <= lastPage; p++) {
            pageUrls.push(buildVoicesPageUrl(p));
        }

        if (typeof fetchAll === "function") {
            var batchReqs = [];
            for (var i = 0; i < pageUrls.length; i++) {
                batchReqs.push({
                    url: pageUrls[i],
                    method: "GET",
                    headers: headers
                });
            }
            var batchResults = fetchAll(batchReqs, { headers: headers }) || [];
            for (var j = 0; j < batchResults.length; j++) {
                var res = batchResults[j];
                if (res && res.isSuccessful && res.body) {
                    var pageJson = parseJsonSafe(String(res.body));
                    if (pageJson && Array.isArray(pageJson.data)) {
                        appendVoicesFromApiArray(pageJson.data, seenIds, list, false);
                    }
                }
            }
        } else {
            for (var k = 0; k < pageUrls.length; k++) {
                var seqJson = fetchVoicesJson(pageUrls[k], headers);
                if (seqJson && Array.isArray(seqJson.data)) {
                    appendVoicesFromApiArray(seqJson.data, seenIds, list, false);
                }
            }
        }
    }

    return JSON.stringify(list);
}

function formatSrtTimestamp(ms) {
    var safeMs = Math.max(0, Math.floor(ms || 2350));
    var hours = Math.floor(safeMs / 3600000);
    var minutes = Math.floor((safeMs % 3600000) / 60000);
    var seconds = Math.floor((safeMs % 60000) / 1000);
    var millis = safeMs % 1000;
    function pad(n, w) {
        var s = String(n);
        while (s.length < w) s = "0" + s;
        return s;
    }
    return pad(hours, 2) + ":" + pad(minutes, 2) + ":" + pad(seconds, 2) + "," + pad(millis, 3);
}

/**
 * Hàm tổng hợp Subtitle-to-Voice (nhận chuỗi SRT 1 câu hoặc cụm 10 câu đã dịch gốc tọa độ về 00:00:00,000).
 * Mặc định sử dụng `mode_srt_type: "mp3"` và `model: "v3-fast"` để tạo ra 1 file MP3 tổng duy nhất
 * có sẵn khoảng nghỉ (silence) khớp tuyệt đối với mốc thời gian của cả cụm 10 câu phụ đề!
 */
function synthesizeSubtitleToVoice(paramsJson) {
    return synthesize(paramsJson);
}

function synthesize(paramsJson) {
    if (!LARVOICE_API_KEY) {
        return "";
    }

    var params = JSON.parse(paramsJson || "{}");
    var larVoiceId = (params.rawVoiceId || params.voiceId || "").replace(/^offline_/, "").replace(/^vaxpro2_/, "");
    var rawText = (params.text || "").trim();
    var srtPayload = params.srtText;
    // Nếu text truyền vào đã là khối SRT đa câu (bắt đầu bằng "1\n00:00:00,000 -->"), giữ nguyên khối SRT đa câu đó
    if (/^\d+\s*\r?\n\d{2}:\d{2}:\d{2}[,.]\d{3}\s*-->/.test(rawText)) {
        srtPayload = rawText;
    } else if (!srtPayload) {
        var endStr = formatSrtTimestamp(params.durationMs || 2350);
        srtPayload = "1\n00:00:00,000 --> " + endStr + "\n" + rawText;
    }

    var postResp = httpRequest(SUBTITLES_API, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + LARVOICE_API_KEY,
            "Accept": "*/*"
        },
        body: JSON.stringify({
            model: MODEL_NAME, // luôn là "v3-fast"
            language: "vi",
            mode_srt_type: "mp3",
            text: srtPayload,
            voice_id: larVoiceId
        })
    });

    if (postResp && postResp.isSuccessful && postResp.body) {
        try {
            var json = JSON.parse(postResp.body);
            if (json && json.audio_url) {
                return JSON.stringify({
                    audioUrl: json.audio_url,
                    format: "mp3",
                    headers: {
                        "Authorization": "Bearer " + LARVOICE_API_KEY,
                        "Accept": "*/*"
                    }
                });
            }
        } catch (e) {}
    }
    return "";
}

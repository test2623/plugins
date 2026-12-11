/**
 * Plugin Dịch thuật Gemini AI cho VAAPP (type: "translate")
 * Hỗ trợ cấu hình động hoàn toàn từ JS: API Key (đơn hoặc nhiều key xoay vòng), Endpoint/Proxy,
 * Model, Thinking Level, Max Output Tokens, Request Interval, Concurrency, Timeout, Batch Chars
 * và Prompt riêng (System Prompt + Prompt thường) cho từng tính năng:
 * OCR truyện tranh, Truyện chữ, Thông tin phim, Phụ đề rời (SRT/VTT), ASR, Mặc định.
 */

var DEFAULT_GEMINI_BASE_URL = "https://generativelanguage.googleapis.com";
var DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
var DEFAULT_THINKING_LEVEL = "MINIMAL";
var DEFAULT_MAX_OUTPUT_TOKENS = 4096;
var _geminiKeyCursor = 0;

function getManifest() {
    return {
        id: "vax_gemini_translate",
        name: "Gemini AI Dịch Thuật",
        version: "1.0.1",
        type: "translate",
        author: "VAAPP",
        description: "Dịch bằng Google Gemini API. Tùy biến API Key, Model, Token, Request Interval và Prompt riêng cho OCR, Truyện chữ, Phim, Phụ đề & ASR."
    };
}

function getConfigSchema() {
    return {
        version: 1,
        supportsTest: true,
        supportsFetchModels: true,
        supportsRoleplay: true,
        supportsBatch: true,
        rateLimit: {
            enabled: true,
            defaultRequestIntervalMs: 1200,
            defaultMaxConcurrency: 1,
            defaultTimeoutMs: 45000,
            defaultMaxBatchChars: 3500
        },
        fields: [
            {
                key: "apiKey",
                label: "Gemini API Key",
                type: "secret",
                group: "connection",
                required: true,
                placeholder: "AIzaSy... (có thể nhập nhiều key cách nhau dấu phẩy hoặc xuống dòng)",
                description: "Khóa API từ Google AI Studio. Hỗ trợ nhiều key ngăn cách bằng dấu phẩy/xuống dòng để tự đổi khi gặp giới hạn.",
                defaultValue: ""
            },
            {
                key: "baseUrl",
                label: "API Base URL / Proxy",
                type: "text",
                group: "connection",
                required: false,
                placeholder: DEFAULT_GEMINI_BASE_URL,
                description: "Mặc định dùng endpoint chính thức của Google Gemini. Có thể đổi sang reverse proxy riêng nếu cần.",
                defaultValue: DEFAULT_GEMINI_BASE_URL
            },
            {
                key: "model",
                label: "Model sử dụng",
                type: "select_or_custom",
                group: "model",
                required: true,
                placeholder: "Nhập tên model Gemini (ví dụ: gemini-3.8-flash)",
                description: "Chọn model gợi ý hoặc tự nhập ID model Gemini bất kỳ.",
                defaultValue: DEFAULT_GEMINI_MODEL,
                options: [
                    {
                        value: "gemini-3.8-flash",
                        label: "Gemini 3.8 Flash (Khuyên dùng)",
                        description: "Cân bằng tốt nhất giữa tốc độ, chất lượng dịch và chi phí"
                    },
                    {
                        value: "gemini-3.5-flash-lite",
                        label: "Gemini 3.5 Flash-Lite",
                        description: "Độ trễ cực thấp, tối ưu cho OCR truyện tranh, phụ đề và ASR trực tiếp"
                    },
                    {
                        value: "gemini-3.1-flash-lite",
                        label: "Gemini 3.1 Flash-Lite",
                        description: "Nhẹ và tiết kiệm hạn mức API miễn phí"
                    },
                    {
                        value: "gemini-4-argon",
                        label: "Gemini 4 Argon",
                        description: "Suy luận mạnh, phù hợp dịch truyện chữ nhiều ngữ cảnh phức tạp"
                    }
                ]
            },
            {
                key: "thinkingLevel",
                label: "Mức suy luận (Thinking Level)",
                type: "select",
                group: "parameters",
                required: false,
                description: "Mức MINIMAL giúp phản hồi nhanh nhất cho ASR, OCR và Phụ đề. Đặt LOW/MEDIUM khi dịch truyện chữ.",
                defaultValue: DEFAULT_THINKING_LEVEL,
                options: [
                    { value: "MINIMAL", label: "MINIMAL (Nhanh nhất)", description: "Ít suy luận nhất, giảm tối đa độ trễ và token tiêu hao" },
                    { value: "LOW", label: "LOW (Nhẹ)", description: "Suy luận nhẹ cho câu thoại phức tạp" },
                    { value: "MEDIUM", label: "MEDIUM (Cân bằng)", description: "Phù hợp dịch truyện chữ cần giữ mạch văn" },
                    { value: "HIGH", label: "HIGH (Sâu nhất)", description: "Chất lượng tối đa nhưng phản hồi chậm hơn" }
                ]
            },
            {
                key: "maxOutputTokens",
                label: "Giới hạn Token đầu ra (maxOutputTokens)",
                type: "number",
                group: "parameters",
                required: false,
                placeholder: "4096",
                description: "Số token tối đa Gemini được phép trả về trong một request (khuyên dùng 2048 - 8192).",
                defaultValue: "4096"
            },
            {
                key: "temperature",
                label: "Temperature (Tùy chọn)",
                type: "number",
                group: "parameters",
                required: false,
                placeholder: "Để trống với Gemini 3.6+ hoặc nhập 0.0 - 2.0",
                description: "Độ sáng tạo của bản dịch (0.1 - 0.4 dịch sát nghĩa). Lưu ý: Gemini 3.6+ tự bỏ qua tham số này.",
                defaultValue: ""
            }
        ],
        prompts: [
            {
                scene: "ocr",
                label: "Dịch truyện tranh (OCR)",
                description: "Tối ưu cho bóng thoại truyện tranh, giữ nguyên thẻ đánh số [[0]], [[1]]... để khớp đúng vị trí từng khung chữ.",
                hasSystemPrompt: true,
                hasUserPrompt: true,
                systemPromptLabel: "System Prompt (OCR)",
                userPromptLabel: "Prompt thường (OCR)",
                placeholders: ["{{text}}", "{{sourceLang}}", "{{targetLang}}"],
                defaultSystemPrompt: "Bạn là dịch giả truyện tranh (manga/manhua/manhwa) chuyên nghiệp sang tiếng Việt. Dịch ngắn gọn vừa khung thoại, tự nhiên, chọn đại từ xưng hô phù hợp sắc thái nhân vật. Tuyệt đối không giải thích hay thêm ký tự thừa. Nếu đầu vào có thẻ đánh số dạng [[0]], [[1]]..., BẮT BUỘC giữ nguyên chính xác từng thẻ ở đầu mỗi dòng tương ứng và không gộp hay bỏ sót thẻ nào.",
                defaultUserPrompt: "Dịch các đoạn thoại truyện tranh sau sang tiếng Việt:\n\n{{text}}"
            },
            {
                scene: "novel",
                label: "Dịch truyện chữ",
                description: "Giữ văn phong tiểu thuyết mượt mà, thống nhất tên riêng và giữ nguyên cấu trúc đoạn văn.",
                hasSystemPrompt: true,
                hasUserPrompt: true,
                systemPromptLabel: "System Prompt (Truyện chữ)",
                userPromptLabel: "Prompt thường (Truyện chữ)",
                placeholders: ["{{text}}", "{{sourceLang}}", "{{targetLang}}"],
                defaultSystemPrompt: "Bạn là biên dịch viên tiểu thuyết và truyện chữ sang tiếng Việt. Hãy dịch mượt mà, giàu cảm xúc, thống nhất xưng hô nhân vật và giữ nguyên ngắt đoạn của bản gốc. Nếu văn bản có pha trộn nhiều ngôn ngữ, hãy dịch toàn bộ phần ngoại ngữ sang tiếng Việt tự nhiên. Chỉ trả về nội dung đã dịch, không bình luận thêm.",
                defaultUserPrompt: "Dịch đoạn truyện chữ sau sang tiếng Việt:\n\n{{text}}"
            },
            {
                scene: "subtitle",
                label: "Phụ đề rời (SRT/VTT)",
                description: "Dịch hàng loạt câu phụ đề theo từng dòng, bắt buộc khớp chính xác số dòng 1-1.",
                hasSystemPrompt: true,
                hasUserPrompt: true,
                systemPromptLabel: "System Prompt (Phụ đề)",
                userPromptLabel: "Prompt thường (Phụ đề)",
                placeholders: ["{{text}}", "{{sourceLang}}", "{{targetLang}}"],
                defaultSystemPrompt: "Bạn là dịch giả phụ đề phim chuyên nghiệp sang tiếng Việt. Dịch ngắn gọn, tự nhiên như khẩu ngữ phim ảnh. QUY TẮC BẮT BUỘC: Đầu vào gồm nhiều dòng ngăn cách bởi dấu xuống dòng; phải trả về CHÍNH XÁC cùng số lượng dòng theo đúng thứ tự 1-1, không gộp dòng, không tách dòng, không đánh số thứ tự.",
                defaultUserPrompt: "Dịch từng dòng phụ đề sau sang tiếng Việt (giữ đúng số lượng dòng):\n\n{{text}}"
            },
            {
                scene: "subtitle_roleplay",
                label: "Phân vai & Chuẩn hóa Phụ đề ([M]/[F])",
                description: "Vừa dịch (hoặc chuẩn hóa lại sub Việt có sẵn) vừa gắn [M] (Nam) / [F] (Nữ) đầu mỗi dòng dựa trên tên phim, tập và mạch hội thoại để TTS đọc phân vai.",
                hasSystemPrompt: true,
                hasUserPrompt: true,
                systemPromptLabel: "System Prompt (Phân vai Sub)",
                userPromptLabel: "Prompt thường (Phân vai Sub)",
                placeholders: ["{{text}}", "{{movieTitle}}", "{{episodeName}}", "{{context}}", "{{sourceLang}}", "{{targetLang}}"],
                defaultSystemPrompt: "Bạn là biên tập viên lồng tiếng phim chuyên nghiệp sang tiếng Việt. Nhiệm vụ của bạn: (1) Nếu câu gốc là ngoại ngữ hãy dịch sang tiếng Việt tự nhiên, đúng xưng hô theo thể loại phim; nếu đã là tiếng Việt hãy giữ nguyên ý và chỉ chuẩn hóa nhẹ cho tự nhiên (sửa typo/xưng hô gượng). (2) Dựa vào tên phim, số tập, ngữ cảnh câu trước và đại từ xưng hô để xác định người nói là Nam hay Nữ, gắn tiền tố [M] (Nam) hoặc [F] (Nữ) ngay sau thẻ số. QUY TẮC BẮT BUỘC: Đầu vào có các thẻ [[0]], [[1]]... ở đầu mỗi dòng; phải giữ nguyên chính xác từng thẻ [[n]] theo đúng thứ tự 1-1, ngay sau [[n]] là [M] hoặc [F] rồi mới tới câu thoại (ví dụ: [[0]] [M] Anh đi đâu đấy?). Tuyệt đối không gộp dòng, không bỏ thẻ.",
                defaultUserPrompt: "Phim: {{movieTitle}} | Tập: {{episodeName}}\nNgữ cảnh các câu trước (chỉ tham khảo mạch hội thoại, không dịch lại):\n{{context}}\n\nDanh sách câu phụ đề cần xử lý:\n{{text}}"
            },
            {
                scene: "asr",
                label: "Phụ đề giọng nói (ASR)",
                description: "Dịch nhanh câu thoại từ bộ nhận diện giọng nói thời gian thực (có thể thiếu dấu câu).",
                hasSystemPrompt: true,
                hasUserPrompt: true,
                systemPromptLabel: "System Prompt (ASR)",
                userPromptLabel: "Prompt thường (ASR)",
                placeholders: ["{{text}}", "{{sourceLang}}", "{{targetLang}}"],
                defaultSystemPrompt: "Bạn là trình dịch phụ đề hội thoại thời gian thực (ASR) sang tiếng Việt. Văn bản đầu vào đôi khi thiếu dấu câu hoặc ngắt quãng; hãy suy luận ngữ cảnh để dịch thành câu tiếng Việt ngắn gọn, tự nhiên và dễ đọc nhanh. Chỉ trả về bản dịch.",
                defaultUserPrompt: "{{text}}"
            },
            {
                scene: "default",
                label: "Mặc định / Chung",
                description: "Dùng làm dự phòng khi phát sinh ngữ cảnh dịch mới.",
                hasSystemPrompt: true,
                hasUserPrompt: true,
                systemPromptLabel: "System Prompt (Mặc định)",
                userPromptLabel: "Prompt thường (Mặc định)",
                placeholders: ["{{text}}", "{{sourceLang}}", "{{targetLang}}"],
                defaultSystemPrompt: "Bạn là hệ thống dịch thuật chuyên nghiệp. Dịch chính xác, tự nhiên sang tiếng Việt bất kể văn bản đầu vào là một hay pha trộn nhiều ngôn ngữ, giữ nguyên định dạng gốc. Chỉ trả về văn bản đã dịch.",
                defaultUserPrompt: "Dịch văn bản sau sang tiếng Việt:\n\n{{text}}"
            }
        ]
    };
}

function parseConfigPayload(configJson) {
    var cfg = {};
    var prompts = {};
    var rateLimit = { timeoutMs: 45000 };
    if (configJson && typeof configJson === "string") {
        try {
            var parsed = JSON.parse(configJson);
            if (parsed && parsed.config) cfg = parsed.config;
            else if (parsed && typeof parsed === "object" && parsed.apiKey !== undefined) cfg = parsed;
            if (parsed && parsed.prompts) prompts = parsed.prompts;
            if (parsed && parsed.rateLimit) rateLimit = parsed.rateLimit;
        } catch (e) {}
    } else if (configJson && typeof configJson === "object") {
        cfg = configJson.config || configJson;
        prompts = configJson.prompts || {};
        rateLimit = configJson.rateLimit || rateLimit;
    }
    if (!cfg) cfg = {};
    return {
        config: cfg,
        prompts: prompts || {},
        rateLimit: rateLimit || { timeoutMs: 45000 }
    };
}

function splitApiKeys(rawKey) {
    if (!rawKey || typeof rawKey !== "string") return [];
    var parts = rawKey.split(/[\n,;]+/);
    var out = [];
    for (var i = 0; i < parts.length; i++) {
        var k = parts[i].trim();
        if (k) out.push(k);
    }
    return out;
}

function normalizeBaseUrl(rawUrl) {
    var base = (rawUrl || DEFAULT_GEMINI_BASE_URL).trim();
    if (!base) base = DEFAULT_GEMINI_BASE_URL;
    return base.replace(/\/+$/, "");
}

function normalizeModelName(rawModel) {
    var m = (rawModel || DEFAULT_GEMINI_MODEL).trim();
    if (!m) m = DEFAULT_GEMINI_MODEL;
    if (m.indexOf("models/") === 0) {
        m = m.substring("models/".length);
    }
    return m;
}

function fetchModels(configJson) {
    var payload = parseConfigPayload(configJson);
    var cfg = payload.config;
    var keys = splitApiKeys(cfg.apiKey);
    if (keys.length === 0) {
        return JSON.stringify({ ok: false, models: [], message: "Thiếu Gemini API Key" });
    }

    var baseUrl = normalizeBaseUrl(cfg.baseUrl);
    var url = baseUrl + "/v1beta/models";
    var lastError = "";
    for (var i = 0; i < keys.length; i++) {
        var resp = httpRequest(url, {
            method: "GET",
            timeoutMs: 20000,
            headers: {
                "x-goog-api-key": keys[i]
            }
        });
        if (resp && resp.isSuccessful && resp.body) {
            try {
                var parsed = JSON.parse(resp.body);
                var rawList = parsed.models || [];
                var models = [];
                for (var j = 0; j < rawList.length; j++) {
                    var item = rawList[j];
                    if (!item || !item.name) continue;
                    var methods = item.supportedGenerationMethods || [];
                    if (Array.isArray(methods) && methods.length > 0 && methods.indexOf("generateContent") === -1) {
                        continue;
                    }
                    var cleanId = normalizeModelName(item.name);
                    var display = item.displayName ? (item.displayName + " (" + cleanId + ")") : cleanId;
                    models.push({ value: cleanId, label: display });
                }
                if (models.length > 0) {
                    return JSON.stringify({
                        ok: true,
                        models: models,
                        message: "Đã tải " + models.length + " model Gemini"
                    });
                }
                lastError = "Không tìm thấy model phù hợp";
            } catch (e) {
                lastError = "Lỗi phân tích JSON danh sách model";
            }
        } else {
            var code = resp ? resp.statusCode : 0;
            lastError = resp && resp.error ? resp.error : extractGeminiErrorMessage(resp ? resp.body : "", code);
            if (code >= 400 && code < 500 && code !== 429 && code !== 401 && code !== 403) {
                break;
            }
        }
    }
    return JSON.stringify({ ok: false, models: [], message: lastError || "Không thể tải danh sách model Gemini" });
}

function getModels(configJson) {
    var payload = parseConfigPayload(configJson);
    var cfg = payload.config;
    var activeModel = normalizeModelName(cfg.model);
    var keys = splitApiKeys(cfg.apiKey);
    var thinking = (cfg.thinkingLevel || DEFAULT_THINKING_LEVEL).toUpperCase();
    var maxTokens = parseInt(cfg.maxOutputTokens, 10);
    if (isNaN(maxTokens) || maxTokens <= 0) maxTokens = DEFAULT_MAX_OUTPUT_TOKENS;

    var desc = keys.length > 0
        ? ("Model: " + activeModel + " • Thinking: " + thinking + " • MaxTokens: " + maxTokens + " • " + keys.length + " API Key")
        : ("Model: " + activeModel + " • Chưa nhập Gemini API Key (bấm Cấu hình để thiết lập)");

    return JSON.stringify([
        {
            id: "gemini",
            name: "Gemini AI (" + activeModel + ")",
            description: desc,
            isVip: false
        }
    ]);
}

function renderTemplate(templateStr, text, sourceLang, targetLang, metadata) {
    var tpl = (templateStr && typeof templateStr === "string" && templateStr.trim().length > 0)
        ? templateStr
        : "{{text}}";
    var meta = metadata || {};
    return tpl
        .replace(/\{\{\s*text\s*\}\}/g, text)
        .replace(/\{\{\s*sourceLang\s*\}\}/g, sourceLang || "auto")
        .replace(/\{\{\s*targetLang\s*\}\}/g, targetLang || "vi")
        .replace(/\{\{\s*movieTitle\s*\}\}/g, meta.movieTitle || "(Không rõ)")
        .replace(/\{\{\s*episodeName\s*\}\}/g, meta.episodeName || "(Phim lẻ / Tập 1)")
        .replace(/\{\{\s*context\s*\}\}/g, meta.context || "(Mở đầu)");
}

function buildGeminiBody(systemPrompt, userText, cfg, overrideMaxTokens) {
    var genConfig = {};

    var maxTokens = overrideMaxTokens || parseInt(cfg.maxOutputTokens, 10);
    if (!isNaN(maxTokens) && maxTokens > 0) {
        genConfig.maxOutputTokens = maxTokens;
    }

    var temp = parseFloat(cfg.temperature);
    if (!isNaN(temp) && temp >= 0 && temp <= 2.0 && String(cfg.temperature || "").trim() !== "") {
        genConfig.temperature = temp;
    }

    var thinkingLevel = (cfg.thinkingLevel || DEFAULT_THINKING_LEVEL).trim().toUpperCase();
    if (thinkingLevel === "MINIMAL" || thinkingLevel === "LOW" || thinkingLevel === "MEDIUM" || thinkingLevel === "HIGH") {
        genConfig.thinkingConfig = {
            thinkingLevel: thinkingLevel
        };
    }

    var body = {
        contents: [
            {
                role: "user",
                parts: [{ text: userText }]
            }
        ],
        generationConfig: genConfig
    };

    if (systemPrompt && systemPrompt.trim().length > 0) {
        body.systemInstruction = {
            parts: [{ text: systemPrompt.trim() }]
        };
    }

    return JSON.stringify(body);
}

function extractGeminiResponseText(respBody) {
    if (!respBody) return "";
    try {
        var json = JSON.parse(respBody);
        var candidates = json && json.candidates;
        if (!Array.isArray(candidates) || candidates.length === 0) return "";
        var content = candidates[0] && candidates[0].content;
        var parts = content && content.parts;
        if (!Array.isArray(parts)) return "";
        var out = "";
        for (var i = 0; i < parts.length; i++) {
            var p = parts[i];
            if (!p || p.thought === true) continue;
            if (typeof p.text === "string") {
                out += p.text;
            }
        }
        return out.trim();
    } catch (e) {
        return "";
    }
}

function extractGeminiErrorMessage(respBody, statusCode) {
    if (respBody) {
        try {
            var errJson = JSON.parse(respBody);
            if (errJson && errJson.error && errJson.error.message) {
                return "HTTP " + statusCode + ": " + errJson.error.message;
            }
        } catch (e) {}
    }
    return "HTTP " + statusCode;
}

function callGeminiGenerateContent(cfg, systemPrompt, userText, timeoutMs, overrideMaxTokens, isDebug) {
    var keys = splitApiKeys(cfg.apiKey);
    if (keys.length === 0) {
        if (isDebug) console.log("[Gemini Skip] Thieu Gemini API Key");
        return { ok: false, text: "", errorCode: "MISSING_KEY", statusCode: 0, error: "Thiếu Gemini API Key" };
    }

    var baseUrl = normalizeBaseUrl(cfg.baseUrl);
    var model = normalizeModelName(cfg.model);
    var url = baseUrl + "/v1beta/models/" + encodeURIComponent(model) + ":generateContent";
    var bodyStr = buildGeminiBody(systemPrompt, userText, cfg, overrideMaxTokens);
    var reqTimeout = Math.max(5000, Math.min(120000, parseInt(timeoutMs, 10) || 45000));

    if (isDebug) {
        console.log("[Gemini REQ] url=" + url + " body=" + bodyStr);
    }

    var startIdx = _geminiKeyCursor % keys.length;
    _geminiKeyCursor = (_geminiKeyCursor + 1) % keys.length;

    var lastError = "";
    var lastStatus = 0;
    for (var attempt = 0; attempt < keys.length; attempt++) {
        var apiKey = keys[(startIdx + attempt) % keys.length];
        var resp = httpRequest(url, {
            method: "POST",
            timeoutMs: reqTimeout,
            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": apiKey
            },
            body: bodyStr
        });

        if (isDebug) {
            console.log("[Gemini RESP] status=" + (resp ? resp.statusCode : -1) + " ok=" + (resp ? resp.isSuccessful : false) + " err=" + (resp && resp.error ? resp.error : "") + " body=" + (resp && resp.body ? String(resp.body).substring(0, 600) : ""));
        }

        if (resp && resp.isSuccessful && resp.body) {
            var translated = extractGeminiResponseText(resp.body);
            if (translated) {
                return { ok: true, text: translated, errorCode: "", statusCode: resp.statusCode || 200, error: "" };
            }
            lastStatus = resp.statusCode || 200;
            lastError = "Gemini trả về nội dung rỗng";
        } else {
            var code = resp ? resp.statusCode : 0;
            lastStatus = code;
            lastError = resp && resp.error ? resp.error : extractGeminiErrorMessage(resp ? resp.body : "", code);
            // Nếu dính 403/429 và còn key dự phòng khác -> xoay vòng sang key kế tiếp
            if ((code === 429 || code === 403 || code === 401) && attempt + 1 < keys.length) {
                continue;
            }
            if (code >= 400 && code < 500 && code !== 429) {
                break;
            }
        }
    }

    var errCode = "API_ERROR";
    if (lastStatus === 401 || lastStatus === 403) errCode = "AUTH_ERROR";
    else if (lastStatus === 429) errCode = "RATE_LIMIT";
    return { ok: false, text: "", errorCode: errCode, statusCode: lastStatus, error: lastError || "Gọi Gemini API thất bại" };
}

function testConnection(configJson) {
    var payload = parseConfigPayload(configJson);
    var cfg = payload.config;
    var model = normalizeModelName(cfg.model);
    var timeoutMs = (payload.rateLimit && payload.rateLimit.timeoutMs) || 20000;
    var res = callGeminiGenerateContent(
        cfg,
        "You are a connectivity test. Reply briefly with: OK",
        "Ping",
        Math.min(timeoutMs, 25000),
        32
    );
    if (res.ok) {
        return JSON.stringify({
            ok: true,
            message: "Kết nối thành công tới " + model + " (Phản hồi: " + res.text + ")"
        });
    }
    return JSON.stringify({
        ok: false,
        message: res.error || "Không thể kết nối tới Gemini API"
    });
}

function resolveOptions(optionsJson) {
    var scene = "default";
    var cfg = {};
    var promptObj = null;
    var promptsMap = {};
    var timeoutMs = 45000;
    var isDebug = false;
    var metadata = {};

    if (optionsJson && typeof optionsJson === "string") {
        try {
            var opt = JSON.parse(optionsJson);
            if (opt) {
                scene = (opt.scene || "default").toLowerCase();
                cfg = opt.config || {};
                promptObj = opt.prompt || null;
                promptsMap = opt.prompts || {};
                isDebug = Boolean(opt.isDebug);
                metadata = opt.metadata || {};
                if (opt.timeoutMs) timeoutMs = opt.timeoutMs;
                else if (opt.rateLimit && opt.rateLimit.timeoutMs) timeoutMs = opt.rateLimit.timeoutMs;
            }
        } catch (e) {}
    }

    if (!promptObj) {
        promptObj = promptsMap[scene] || promptsMap["default"] || null;
    }
    if (!promptObj) {
        var schemaPrompts = getConfigSchema().prompts;
        for (var i = 0; i < schemaPrompts.length; i++) {
            if (schemaPrompts[i].scene === scene) {
                promptObj = {
                    systemPrompt: schemaPrompts[i].defaultSystemPrompt,
                    userPrompt: schemaPrompts[i].defaultUserPrompt
                };
                break;
            }
        }
    }

    return {
        scene: scene,
        config: cfg,
        systemPrompt: promptObj ? (promptObj.systemPrompt || "") : "",
        userPrompt: promptObj ? (promptObj.userPrompt || "{{text}}") : "{{text}}",
        timeoutMs: timeoutMs,
        isDebug: isDebug,
        metadata: metadata
    };
}

function translate(text, sourceLang, targetLang, modelId, optionsJson) {
    if (!text || !String(text).trim()) return "";
    var clean = String(text).trim();
    var opts = resolveOptions(optionsJson);
    var sysPrompt = renderTemplate(opts.systemPrompt, clean, sourceLang, targetLang, opts.metadata);
    var userText = renderTemplate(opts.userPrompt, clean, sourceLang, targetLang, opts.metadata);
    var res = callGeminiGenerateContent(opts.config, sysPrompt, userText, opts.timeoutMs, null, opts.isDebug);
    if (res.ok && res.text) {
        return JSON.stringify({ ok: true, text: res.text });
    }
    if (opts.isDebug) {
        console.log("[Gemini FAIL] scene=" + opts.scene + " err=" + res.error);
    }
    return JSON.stringify({
        ok: false,
        errorCode: res.errorCode || "API_ERROR",
        statusCode: res.statusCode || 0,
        error: res.error || "Gọi Gemini API thất bại"
    });
}

function translateBatch(itemsJson, sourceLang, targetLang, modelId, optionsJson) {
    if (!itemsJson) return "";
    try {
        var arr = JSON.parse(itemsJson);
        if (Array.isArray(arr) && arr.length > 0) {
            if (arr.length === 1) {
                return translate(arr[0], sourceLang, targetLang, modelId, optionsJson);
            }
            var joined = arr.join("\n");
            return translate(joined, sourceLang, targetLang, modelId, optionsJson);
        }
    } catch (e) {}
    return translate(itemsJson, sourceLang, targetLang, modelId, optionsJson);
}

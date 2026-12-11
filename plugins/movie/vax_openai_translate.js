/**
 * Plugin Dịch thuật OpenAI-Compatible (mặc định GPT-6 Luna / sv.devquote.shop) cho VAAPP (type: "translate")
 * Hỗ trợ cấu hình động hoàn toàn từ JS: API Key (hỗ trợ nhiều key xoay vòng), Endpoint URL,
 * Model, max_tokens, temperature, top_p, Request Interval, Concurrency, Timeout, Batch Chars
 * và Prompt riêng (System Prompt + Prompt thường) cho từng tính năng:
 * OCR truyện tranh, Truyện chữ, Thông tin phim, Phụ đề rời (SRT/VTT), ASR, Mặc định.
 */

var DEFAULT_OPENAI_BASE_URL = "https://sv.devquote.shop/v1";
var DEFAULT_OPENAI_MODEL = "gpt-6-luna";
var DEFAULT_MAX_TOKENS = 8192;
var _openaiKeyCursor = 0;

function getManifest() {
    return {
        id: "vax_openai_translate",
        name: "OpenAI / GPT-6 Luna Dịch Thuật",
        version: "1.0.0",
        type: "translate",
        author: "VAAPP",
        description: "Dịch thuật qua chuẩn OpenAI Chat Completions (mặc định gpt-6-luna tại sv.devquote.shop). Tùy biến API Key, Endpoint, Model, Token, Request Interval và Prompt theo tính năng."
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
            defaultRequestIntervalMs: 300,
            defaultMaxConcurrency: 3,
            defaultTimeoutMs: 60000,
            defaultMaxBatchChars: 4000
        },
        fields: [
            {
                key: "apiKey",
                label: "API Key (Bearer Token)",
                type: "secret",
                group: "connection",
                required: true,
                placeholder: "sk-... (có thể nhập nhiều key cách nhau dấu phẩy hoặc xuống dòng)",
                description: "Bearer token xác thực cho endpoint Chat Completions. Hỗ trợ nhập nhiều key để tự đổi khi gặp giới hạn.",
                defaultValue: ""
            },
            {
                key: "baseUrl",
                label: "API Endpoint / Base URL",
                type: "text",
                group: "connection",
                required: true,
                placeholder: "https://sv.devquote.shop/v1",
                description: "Hỗ trợ URL gốc (vd: https://sv.devquote.shop/v1) hoặc URL đầy đủ kết thúc bằng /chat/completions.",
                defaultValue: DEFAULT_OPENAI_BASE_URL
            },
            {
                key: "model",
                label: "Model sử dụng",
                type: "select_or_custom",
                group: "model",
                required: true,
                placeholder: "Nhập tên model (ví dụ: gpt-6-luna)",
                description: "Chọn model gợi ý hoặc tự nhập ID model bất kỳ của máy chủ OpenAI-compatible.",
                defaultValue: DEFAULT_OPENAI_MODEL,
                options: [
                    {
                        value: "gpt-6-luna",
                        label: "GPT-6 Luna (Mặc định)",
                        description: "Model chính từ sv.devquote.shop"
                    },
                    {
                        value: "gpt-4o-mini",
                        label: "GPT-4o Mini",
                        description: "Nhanh, tiết kiệm cho OCR / ASR / Phụ đề (nếu dùng endpoint OpenAI)"
                    },
                    {
                        value: "gpt-4.1-mini",
                        label: "GPT-4.1 Mini",
                        description: "Cân bằng tốc độ và chất lượng dịch"
                    }
                ]
            },
            {
                key: "max_tokens",
                label: "Giới hạn Token đầu ra (max_tokens)",
                type: "number",
                group: "parameters",
                required: false,
                placeholder: "8192 (để trống hoặc 0 để dùng mặc định máy chủ)",
                description: "Số token tối đa trả về cho mỗi request (mặc định 8192; để trống hoặc 0 nếu muốn bỏ qua max_tokens).",
                defaultValue: String(DEFAULT_MAX_TOKENS)
            },
            {
                key: "temperature",
                label: "Temperature",
                type: "number",
                group: "parameters",
                required: false,
                placeholder: "0.2",
                description: "Độ sáng tạo của bản dịch (0.0 - 2.0, khuyên dùng 0.1 - 0.3 để dịch sát nghĩa).",
                defaultValue: "0.2"
            },
            {
                key: "top_p",
                label: "Top P (Tùy chọn)",
                type: "number",
                group: "parameters",
                required: false,
                placeholder: "Để trống nếu dùng mặc định máy chủ (0.0 - 1.0)",
                description: "Giới hạn xác suất tích lũy khi lấy mẫu từ vựng.",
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
    var rateLimit = { timeoutMs: 60000 };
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
    return {
        config: cfg || {},
        prompts: prompts || {},
        rateLimit: rateLimit || { timeoutMs: 60000 }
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

function buildCompletionsEndpoint(rawUrl) {
    var base = (rawUrl || DEFAULT_OPENAI_BASE_URL).trim();
    if (!base) base = DEFAULT_OPENAI_BASE_URL;
    base = base.replace(/\/+$/, "");
    if (/\/chat\/completions$/i.test(base)) {
        return base;
    }
    if (/\/v\d+$/i.test(base)) {
        return base + "/chat/completions";
    }
    return base + "/v1/chat/completions";
}

function buildModelsEndpoint(rawUrl) {
    var base = (rawUrl || DEFAULT_OPENAI_BASE_URL).trim();
    if (!base) base = DEFAULT_OPENAI_BASE_URL;
    base = base.replace(/\/+$/, "");
    if (/\/chat\/completions$/i.test(base)) {
        return base.replace(/\/chat\/completions$/i, "/models");
    }
    if (/\/models$/i.test(base)) {
        return base;
    }
    if (/\/v\d+$/i.test(base)) {
        return base + "/models";
    }
    return base + "/v1/models";
}

function fetchModels(configJson) {
    var payload = parseConfigPayload(configJson);
    var cfg = payload.config;
    var keys = splitApiKeys(cfg.apiKey);
    if (keys.length === 0) {
        return JSON.stringify({ ok: false, models: [], message: "Thiếu API Key" });
    }

    var url = buildModelsEndpoint(cfg.baseUrl);
    var lastError = "";
    for (var i = 0; i < keys.length; i++) {
        var resp = httpRequest(url, {
            method: "GET",
            timeoutMs: 20000,
            headers: {
                "Authorization": "Bearer " + keys[i]
            }
        });
        if (resp && resp.isSuccessful && resp.body) {
            try {
                var parsed = JSON.parse(resp.body);
                var rawList = Array.isArray(parsed) ? parsed : (parsed.data || parsed.models || []);
                var models = [];
                for (var j = 0; j < rawList.length; j++) {
                    var item = rawList[j];
                    var id = (typeof item === "string") ? item : (item && (item.id || item.name));
                    if (id && String(id).trim()) {
                        var cleanId = String(id).trim();
                        models.push({ value: cleanId, label: cleanId });
                    }
                }
                if (models.length > 0) {
                    return JSON.stringify({
                        ok: true,
                        models: models,
                        message: "Đã tải " + models.length + " model từ máy chủ"
                    });
                }
                lastError = "Máy chủ không trả về model nào";
            } catch (e) {
                lastError = "Lỗi phân tích JSON danh sách model";
            }
        } else {
            var code = resp ? resp.statusCode : 0;
            lastError = resp && resp.error ? resp.error : extractOpenAiErrorMessage(resp ? resp.body : "", code);
            if (code >= 400 && code < 500 && code !== 429 && code !== 401 && code !== 403) {
                break;
            }
        }
    }
    return JSON.stringify({ ok: false, models: [], message: lastError || "Không thể tải danh sách model" });
}

function getModels(configJson) {
    var payload = parseConfigPayload(configJson);
    var cfg = payload.config;
    var activeModel = (cfg.model || DEFAULT_OPENAI_MODEL).trim() || DEFAULT_OPENAI_MODEL;
    var keys = splitApiKeys(cfg.apiKey);
    var maxTokens = parseInt(cfg.max_tokens, 10);
    if (isNaN(maxTokens) || maxTokens <= 0) maxTokens = DEFAULT_MAX_TOKENS;

    var desc = keys.length > 0
        ? ("Model: " + activeModel + " • MaxTokens: " + maxTokens + " • " + keys.length + " API Key")
        : ("Model: " + activeModel + " • Chưa nhập API Key (bấm Cấu hình để thiết lập)");

    return JSON.stringify([
        {
            id: "openai_custom",
            name: "OpenAI AI (" + activeModel + ")",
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

function buildOpenAiBody(systemPrompt, userText, cfg, overrideMaxTokens) {
    var model = (cfg.model || DEFAULT_OPENAI_MODEL).trim() || DEFAULT_OPENAI_MODEL;
    var messages = [];
    if (systemPrompt && systemPrompt.trim().length > 0) {
        messages.push({ role: "system", content: systemPrompt.trim() });
    }
    messages.push({ role: "user", content: userText });

    var body = {
        model: model,
        messages: messages
    };

    var maxTokensRaw = overrideMaxTokens !== null && overrideMaxTokens !== undefined
        ? String(overrideMaxTokens)
        : String(cfg.max_tokens !== undefined ? cfg.max_tokens : "").trim();
    if (maxTokensRaw !== "") {
        var maxTokens = parseInt(maxTokensRaw, 10);
        if (!isNaN(maxTokens) && maxTokens > 0) {
            body.max_tokens = maxTokens;
        }
    }

    var tempRaw = String(cfg.temperature !== undefined ? cfg.temperature : "").trim();
    if (tempRaw !== "") {
        var temp = parseFloat(tempRaw);
        if (!isNaN(temp) && temp >= 0 && temp <= 2.0) {
            body.temperature = temp;
        }
    }

    var topPRaw = String(cfg.top_p !== undefined ? cfg.top_p : "").trim();
    if (topPRaw !== "") {
        var topP = parseFloat(topPRaw);
        if (!isNaN(topP) && topP > 0 && topP <= 1.0) {
            body.top_p = topP;
        }
    }

    return JSON.stringify(body);
}

function extractOpenAiResponseText(respBody) {
    if (!respBody) return "";
    try {
        var data = JSON.parse(respBody);
        var choices = data && data.choices;
        if (!Array.isArray(choices) || choices.length === 0) return "";
        var msg = choices[0] && choices[0].message;
        if (!msg) return "";
        var content = msg.content;
        var text = "";
        if (typeof content === "string") {
            text = content;
        } else if (Array.isArray(content)) {
            for (var i = 0; i < content.length; i++) {
                var part = content[i];
                if (part && typeof part.text === "string") {
                    text += part.text;
                }
            }
        }
        // Loại bỏ thẻ <think>...</think> nếu model có sinh chuỗi suy luận nội bộ
        text = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
        return text;
    } catch (e) {
        return "";
    }
}

function extractOpenAiErrorMessage(respBody, statusCode) {
    if (respBody) {
        try {
            var errJson = JSON.parse(respBody);
            if (errJson && errJson.error && errJson.error.message) {
                return "HTTP " + statusCode + ": " + errJson.error.message;
            }
            if (errJson && errJson.message) {
                return "HTTP " + statusCode + ": " + errJson.message;
            }
        } catch (e) {}
        return "HTTP " + statusCode + ": " + String(respBody).substring(0, 180);
    }
    return "HTTP " + statusCode;
}

function callOpenAiChatCompletions(cfg, systemPrompt, userText, timeoutMs, overrideMaxTokens, isDebug) {
    var keys = splitApiKeys(cfg.apiKey);
    if (keys.length === 0) {
        if (isDebug) console.log("[OpenAI Skip] Thieu API Key");
        return { ok: false, text: "", errorCode: "MISSING_KEY", statusCode: 0, error: "Thiếu API Key" };
    }

    var url = buildCompletionsEndpoint(cfg.baseUrl);
    var bodyStr = buildOpenAiBody(systemPrompt, userText, cfg, overrideMaxTokens);
    var reqTimeout = Math.max(5000, Math.min(120000, parseInt(timeoutMs, 10) || 60000));

    if (isDebug) {
        console.log("[OpenAI REQ] url=" + url + " model=" + ((cfg.model || DEFAULT_OPENAI_MODEL)) + " body=" + bodyStr);
    }

    var startIdx = _openaiKeyCursor % keys.length;
    _openaiKeyCursor = (_openaiKeyCursor + 1) % keys.length;

    var lastError = "";
    var lastStatus = 0;
    for (var attempt = 0; attempt < keys.length; attempt++) {
        var apiKey = keys[(startIdx + attempt) % keys.length];
        var resp = httpRequest(url, {
            method: "POST",
            timeoutMs: reqTimeout,
            headers: {
                "Authorization": "Bearer " + apiKey,
                "Content-Type": "application/json"
            },
            body: bodyStr
        });

        if (isDebug) {
            console.log("[OpenAI RESP] status=" + (resp ? resp.statusCode : -1) + " ok=" + (resp ? resp.isSuccessful : false) + " err=" + (resp && resp.error ? resp.error : "") + " body=" + (resp && resp.body ? String(resp.body).substring(0, 600) : ""));
        }

        if (resp && resp.isSuccessful && resp.body) {
            var translated = extractOpenAiResponseText(resp.body);
            if (translated) {
                return { ok: true, text: translated, errorCode: "", statusCode: resp.statusCode || 200, error: "" };
            }
            lastStatus = resp.statusCode || 200;
            lastError = "Máy chủ trả về nội dung rỗng";
        } else {
            var code = resp ? resp.statusCode : 0;
            lastStatus = code;
            lastError = resp && resp.error ? resp.error : extractOpenAiErrorMessage(resp ? resp.body : "", code);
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
    return { ok: false, text: "", errorCode: errCode, statusCode: lastStatus, error: lastError || "Gọi API Chat Completions thất bại" };
}

function testConnection(configJson) {
    var payload = parseConfigPayload(configJson);
    var cfg = payload.config;
    var model = (cfg.model || DEFAULT_OPENAI_MODEL).trim() || DEFAULT_OPENAI_MODEL;
    var timeoutMs = (payload.rateLimit && payload.rateLimit.timeoutMs) || 25000;
    var res = callOpenAiChatCompletions(
        cfg,
        "Bạn là trợ lý AI hữu ích.",
        "Xin chào, trả lời ngắn gọn 1 câu: OK.",
        Math.min(timeoutMs, 25000),
        64
    );
    if (res.ok) {
        return JSON.stringify({
            ok: true,
            message: "Kết nối thành công tới " + model + " (" + res.text + ")"
        });
    }
    return JSON.stringify({
        ok: false,
        message: res.error || "Không thể kết nối tới API"
    });
}

function resolveOptions(optionsJson) {
    var scene = "default";
    var cfg = {};
    var promptObj = null;
    var promptsMap = {};
    var timeoutMs = 60000;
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
    var res = callOpenAiChatCompletions(opts.config, sysPrompt, userText, opts.timeoutMs, null, opts.isDebug);
    if (res.ok && res.text) {
        return JSON.stringify({ ok: true, text: res.text });
    }
    if (opts.isDebug) {
        console.log("[OpenAI FAIL] scene=" + opts.scene + " err=" + res.error);
    }
    return JSON.stringify({
        ok: false,
        errorCode: res.errorCode || "API_ERROR",
        statusCode: res.statusCode || 0,
        error: res.error || "Gọi API thất bại"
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

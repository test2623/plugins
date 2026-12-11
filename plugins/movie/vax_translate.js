/**
 * Plugin Dịch thuật đầy đủ cho VAAPP (type: "translate")
 * Bao gồm cả Google Dịch (GTX) và Bing / Microsoft Translator (tự động lấy IG/IID/Token từ trang Bing).
 *
 * Khai báo trong plugins.json (chung với các plugin phim/truyện):
 * {
 *   "id": "vax_translate",
 *   "name": "Gói Dịch Thuật Google & Bing",
 *   "version": "1.0.0",
 *   "type": "translate",
 *   "description": "Google Dịch & Bing Microsoft Dịch cho truyện chữ và phụ đề phim",
 *   "scriptUrl": "https://.../vax_translate_plugin.js"
 * }
 */

var EDGE_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 Edg/124.0.0.0";
var _cachedBingAuth = null;

function getManifest() {
    return {
        id: "vax_translate",
        name: "Gói Dịch Thuật Google & Bing",
        iconUrl: "https://vaxplugin.alokillgtv02.workers.dev/img/vaxai.png",
        version: "1.0.0",
        type: "translate",
        author: "VAAPP",
        description: "Google Dịch & Bing Microsoft Dịch cho truyện chữ, thông tin phim và phụ đề"
    };
}

function getModels() {
    return JSON.stringify([
        {
            id: "google",
            name: "Google Dịch",
            description: "Google Dịch (Hỗ trợ hơn 100 ngôn ngữ, tốc độ cao, hoàn toàn miễn phí)",
            isVip: false
        },
        {
            id: "bing",
            name: "Bing / Microsoft Dịch",
            description: "Bing / Microsoft Dịch (Chất lượng rất tốt với phim & truyện Trung/Nhật/Hàn, miễn phí, tự động dự phòng khi Google lỗi)",
            isVip: false
        }
    ]);
}

function translateWithGoogle(text, sl, tl) {
    var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl="
        + encodeURIComponent(sl || "auto")
        + "&tl=" + encodeURIComponent(tl || "vi")
        + "&dt=t&q=" + encodeURIComponent(text);

    var resp = httpRequest(url, {
        method: "GET",
        headers: { "User-Agent": EDGE_UA }
    });

    if (resp && resp.isSuccessful && resp.body) {
        try {
            var arr = JSON.parse(resp.body);
            var sentences = arr[0];
            if (Array.isArray(sentences)) {
                var out = "";
                for (var i = 0; i < sentences.length; i++) {
                    if (sentences[i] && sentences[i][0]) {
                        out += sentences[i][0];
                    }
                }
                return out.trim();
            }
        } catch (e) {}
    }
    return "";
}

function fetchBingAuth(force) {
    var now = Date.now();
    if (!force && _cachedBingAuth && (now - _cachedBingAuth.time < 40 * 60 * 1000)) {
        return _cachedBingAuth;
    }
    var resp = httpRequest("https://www.bing.com/translator", {
        method: "GET",
        sessionId: "bing_trans_session",
        headers: {
            "User-Agent": EDGE_UA,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7"
        }
    });
    if (!resp || !resp.isSuccessful || !resp.body) return null;
    var html = resp.body;
    var igMatch = html.match(/IG:"([A-F0-9]+)"/);
    var iidMatch = html.match(/data-iid="(translator\.[0-9]+)"/);
    var abuseMatch = html.match(/params_AbusePreventionHelper\s*=\s*\[(\d+),\s*"([^"]+)"/);
    if (!igMatch || !abuseMatch) return null;

    _cachedBingAuth = {
        ig: igMatch[1],
        iid: iidMatch ? iidMatch[1] : "translator.5023",
        key: abuseMatch[1],
        token: abuseMatch[2],
        time: now
    };
    return _cachedBingAuth;
}

function translateWithBing(text, sl, tl) {
    for (var attempt = 0; attempt < 2; attempt++) {
        var auth = fetchBingAuth(attempt > 0);
        if (!auth) return "";
        var url = "https://www.bing.com/ttranslatev3?isVertical=1&&IG=" + auth.ig + "&IID=" + auth.iid;
        var fromLang = (!sl || sl === "auto") ? "auto-detect" : sl;
        var bodyStr = "fromLang=" + encodeURIComponent(fromLang)
            + "&to=" + encodeURIComponent(tl || "vi")
            + "&text=" + encodeURIComponent(text)
            + "&token=" + encodeURIComponent(auth.token)
            + "&key=" + encodeURIComponent(auth.key)
            + "&tryFetchingGenderDebiasedTranslations=true";

        var resp = httpRequest(url, {
            method: "POST",
            sessionId: "bing_trans_session",
            headers: {
                "User-Agent": EDGE_UA,
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                "Origin": "https://www.bing.com",
                "Referer": "https://www.bing.com/translator"
            },
            body: bodyStr
        });

        if (resp && resp.isSuccessful && resp.body) {
            var trimmed = resp.body.trim();
            if (trimmed.indexOf("[") === 0) {
                try {
                    var rootArr = JSON.parse(trimmed);
                    var transArr = rootArr[0] && rootArr[0].translations;
                    if (Array.isArray(transArr) && transArr.length > 0 && transArr[0].text) {
                        return transArr[0].text.trim();
                    }
                } catch (e) {}
            }
        }
    }
    return "";
}

function translate(text, sourceLang, targetLang, modelId) {
    if (!text || !text.trim()) return "";
    var clean = text.trim();
    var m = (modelId || "google").toLowerCase();

    var primaryResult = "";
    if (m.indexOf("bing") !== -1) {
        primaryResult = translateWithBing(clean, sourceLang, targetLang);
        if (!primaryResult) {
            primaryResult = translateWithGoogle(clean, sourceLang, targetLang);
        }
    } else {
        primaryResult = translateWithGoogle(clean, sourceLang, targetLang);
        if (!primaryResult) {
            primaryResult = translateWithBing(clean, sourceLang, targetLang);
        }
    }

    if (primaryResult) {
        return JSON.stringify({ text: primaryResult });
    }
    return "";
}

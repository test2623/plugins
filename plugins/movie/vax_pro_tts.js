/**
 * Plugin VAX PRO TTS (type: "tts")
 * Chứa toàn bộ:
 * - Danh sách 200 giọng đọc biểu cảm Vax Pro
 * - Link gói mẫu `audio.zip` (getSamplePackConfig) để App tự tải & giải nén nghe thử 0ms
 * - Bộ chèn thẻ cảm xúc tự động (`[laughs]`, `[sobs]`, `[sighs]`, `[warm]`, `[curious]`...)
 * - Hàm `synthesize(paramsJson)` tạo file MP3 trực tiếp.
 *
 * Khai báo trong plugins.json:
 * {
 *   "id": "vax_pro_tts",
 *   "name": "Giọng Đọc Vax Pro (200 Giọng Biểu Cảm)",
 *   "version": "1.0.0",
 *   "type": "tts",
 *   "isVip": true,
 *   "description": "Kho 200 giọng đọc AI tự động chèn cảm xúc, nghe thử qua gói audio.zip",
 *   "scriptUrl": "https://.../vax_pro_tts_plugin.js"
 * }
 */

var SAMPLE_ZIP_URL = "https://github.com/youngbi/vaxapp/releases/download/NewUpdate/audio.zip";
var SAMPLE_WORKER_BASE = "https://vaxplugin.alokillgtv02.workers.dev/tv/novel/file/";
var DIRECT_TTS_API = "https://soniox.com/api/text-to-speech";

var VAX_PRO_RAW = [
    ["mai", "Xuân Mai (Nữ Việt)", "Mai"],
    ["huong", "Thu Hương (Nữ Việt)", "Huong"],
    ["linh", "Linh Chi (Nữ Việt)", "Linh"],
    ["daniel", "Đức Thịnh (Nam)", "Daniel"],
    ["nina", "Bảo Ngọc (Nữ)", "Nina"],
    ["emma", "Ngọc Lan (Nữ)", "Emma"],
    ["adrian", "Minh Quân (Nam)", "Adrian"],
    ["grace", "Mai Anh (Nữ)", "Grace"],
    ["owen", "Hoàng Nam (Nam)", "Owen"],
    ["mina", "Thu Hà (Nữ)", "Mina"],
    ["kenji", "Tuấn Anh (Nam JP)", "Kenji"],
    ["rafael", "Quốc Bảo (Nam)", "Rafael"],
    ["mateo", "Thành Long (Nam)", "Mateo"],
    ["lucia", "Hồng Nhung (Nữ)", "Lucia"],
    ["oliver", "Văn Hùng (Nam)", "Oliver"],
    ["arthur", "Đình Khôi (Nam)", "Arthur"],
    ["isla", "Bích Ngọc (Nữ)", "Isla"],
    ["victoria", "Phương Anh (Nữ)", "Victoria"],
    ["cooper", "Trung Kiên (Nam)", "Cooper"],
    ["mason", "Bảo Long (Nam)", "Mason"],
    ["ruby", "Khánh Linh (Nữ)", "Ruby"],
    ["arjun", "Hữu Phước (Nam IN)", "Arjun"],
    ["rohan", "Xuân Trường (Nam IN)", "Rohan"],
    ["priya", "Ngọc Ánh (Nữ IN)", "Priya"],
    ["bryce", "Tiến Dũng (Nam)", "Bryce"],
    ["trevor", "Hồng Sơn (Nam)", "Trevor"],
    ["evan", "Quang Huy (Nam)", "Evan"],
    ["nathan", "Anh Tuấn (Nam)", "Nathan"],
    ["karan", "Cao Sơn (Nam IN)", "Karan"],
    ["wesley", "Bình An (Nam)", "Wesley"],
    ["curtis", "Đăng Khoa (Nam)", "Curtis"],
    ["miles", "Thanh Tùng (Nam)", "Miles"],
    ["preston", "Minh Trí (Nam)", "Preston"],
    ["walter", "Quốc Khánh (Nam)", "Walter"],
    ["russell", "Duy Khánh (Nam)", "Russell"],
    ["tunde", "Nhật Minh (Nam AF)", "Tunde"],
    ["nigel", "Thiên Bảo (Nam)", "Nigel"],
    ["shane", "Gia Huy (Nam)", "Shane"],
    ["silas", "Hải Đăng (Nam)", "Silas"],
    ["reid", "Tuấn Kiệt (Nam)", "Reid"],
    ["emilio", "Đức Duy (Nam ES)", "Emilio"],
    ["alistair", "Hùng Dũng (Nam)", "Alistair"],
    ["dominic", "Khánh Duy (Nam)", "Dominic"],
    ["emerson", "Việt Hoàng (Nam)", "Emerson"],
    ["harlan", "Đông Nghi (Nam)", "Harlan"],
    ["bennett", "Minh Khoa (Nam)", "Bennett"],
    ["elliot", "Trọng Nghĩa (Nam)", "Elliot"],
    ["sebastian", "Hữu Đạt (Nam)", "Sebastian"],
    ["haruto", "Công Thành (Nam JP)", "Haruto"],
    ["freddie", "Phú Quý (Nam)", "Freddie"],
    ["logan", "Đại Nghĩa (Nam)", "Logan"],
    ["poppy", "Thanh Thảo (Nữ)", "Poppy"],
    ["harper", "Diễm My (Nữ)", "Harper"],
    ["cordelia", "Mỹ Linh (Nữ)", "Cordelia"],
    ["reese", "Hồng Ngọc (Nữ)", "Reese"],
    ["hazel", "Kim Chi (Nữ)", "Hazel"],
    ["juliet", "Yến Nhi (Nữ)", "Juliet"],
    ["piper", "Bảo Châu (Nữ)", "Piper"],
    ["reyna", "Quỳnh Anh (Nữ)", "Reyna"],
    ["kayla", "Trúc Ly (Nữ)", "Kayla"],
    ["sloane", "Ngọc Trinh (Nữ)", "Sloane"],
    ["iris", "Thu Thảo (Nữ)", "Iris"],
    ["freya", "Hà My (Nữ)", "Freya"],
    ["brooke", "Minh Thư (Nữ)", "Brooke"],
    ["bonnie", "Ngọc Hân (Nữ)", "Bonnie"],
    ["imogen", "Tuyết Mai (Nữ)", "Imogen"],
    ["arabella", "Hải Yến (Nữ)", "Arabella"],
    ["colleen", "Thu Trang (Nữ)", "Colleen"],
    ["margo", "Phương Linh (Nữ)", "Margo"],
    ["nora", "Ngọc Diệp (Nữ)", "Nora"],
    ["bianca", "Hồng Đào (Nữ)", "Bianca"],
    ["sari", "Kim Ngân (Nữ)", "Sari"],
    ["kabir", "Xuân Bắc (Nam IN)", "Kabir"],
    ["kavya", "Ánh Tuyết (Nữ IN)", "Kavya"],
    ["aarav", "Nam Khánh (Nam IN)", "Aarav"],
    ["dev", "Bảo Khang (Nam IN)", "Dev"],
    ["nikhil", "Khang Duy (Nam IN)", "Nikhil"],
    ["ashok", "Đức Anh (Nam IN)", "Ashok"],
    ["ishita", "Tường Vy (Nữ IN)", "Ishita"],
    ["aman", "Quốc Anh (Nam IN)", "Aman"],
    ["shalini", "Ngọc Huyền (Nữ IN)", "Shalini"],
    ["manav", "Trường Sơn (Nam IN)", "Manav"],
    ["nisha", "Thanh Hằng (Nữ IN)", "Nisha"],
    ["karthik", "Văn Nam (Nam IN)", "Karthik"],
    ["meena", "Bảo Trâm (Nữ IN)", "Meena"],
    ["vani", "Mai Phương (Nữ IN)", "Vani"],
    ["surya", "Đình Bảo (Nam IN)", "Surya"],
    ["deepa", "Thu Giang (Nữ IN)", "Deepa"],
    ["sundar", "Nhật Nam (Nam IN)", "Sundar"],
    ["gurpreet", "Hải Long (Nam IN)", "Gurpreet"],
    ["madhura", "Hồng Vân (Nữ IN)", "Madhura"],
    ["venkat", "Trung Hiếu (Nam IN)", "Venkat"],
    ["rajan", "Minh Hiếu (Nam IN)", "Rajan"],
    ["lekha", "Ngọc Bích (Nữ IN)", "Lekha"],
    ["sneha", "Bạch Tuyết (Nữ IN)", "Sneha"],
    ["bhavana", "Thanh Vân (Nữ IN)", "Bhavana"],
    ["mohan", "Xuân Hòa (Nam IN)", "Mohan"],
    ["divya", "Yến Linh (Nữ IN)", "Divya"],
    ["camila", "Hoàng Yến (Nữ ES)", "Camila"],
    ["santiago", "Thái Sơn (Nam ES)", "Santiago"],
    ["damian", "Đức Long (Nam ES)", "Damian"],
    ["facundo", "Hồng Quân (Nam ES)", "Facundo"],
    ["valentina", "Thu Cúc (Nữ ES)", "Valentina"],
    ["alonso", "Quốc Trung (Nam ES)", "Alonso"],
    ["renata", "Ngọc Hà (Nữ ES)", "Renata"],
    ["mariana", "Tú Anh (Nữ ES)", "Mariana"],
    ["lorenzo", "Trọng Tấn (Nam ES)", "Lorenzo"],
    ["emiliano", "Văn Tiến (Nam ES)", "Emiliano"],
    ["paulina", "Ngọc Mai (Nữ ES)", "Paulina"],
    ["alvaro", "Anh Khoa (Nam ES)", "Alvaro"],
    ["rodrigo", "Đình Nam (Nam ES)", "Rodrigo"],
    ["guillermo", "Công Danh (Nam ES)", "Guillermo"],
    ["marta", "Minh Châu (Nữ ES)", "Marta"],
    ["sergio", "Phước Long (Nam ES)", "Sergio"],
    ["hector", "Bảo Khôi (Nam ES)", "Hector"],
    ["javier", "Nhật Huy (Nam ES)", "Javier"],
    ["carmen", "Diệu Linh (Nữ ES)", "Carmen"],
    ["thiago", "Hữu Khánh (Nam PT)", "Thiago"],
    ["juliana", "Thanh Ngọc (Nữ PT)", "Juliana"],
    ["larissa", "Hương Giang (Nữ PT)", "Larissa"],
    ["vinicius", "Mạnh Cường (Nam PT)", "Vinicius"],
    ["bruna", "Mỹ Duyên (Nữ PT)", "Bruna"],
    ["leandro", "Tuấn Vũ (Nam PT)", "Leandro"],
    ["diogo", "Hoàng Long (Nam PT)", "Diogo"],
    ["rui", "Minh Nhật (Nam PT)", "Rui"],
    ["nuno", "Đông Hải (Nam PT)", "Nuno"],
    ["bernardo", "Xuân Đông (Nam PT)", "Bernardo"],
    ["matilde", "Kiều Anh (Nữ PT)", "Matilde"],
    ["duarte", "Hồng Đức (Nam PT)", "Duarte"],
    ["julien", "Trung Kiệt (Nam FR)", "Julien"],
    ["genevieve", "Ngọc Thảo (Nữ FR)", "Genevieve"],
    ["olivier", "Văn Khánh (Nam FR)", "Olivier"],
    ["antoine", "Công Khánh (Nam FR)", "Antoine"],
    ["elodie", "Ái Vân (Nữ FR)", "Elodie"],
    ["camille", "Diệu Hương (Nữ FR)", "Camille"],
    ["manon", "Lệ Hằng (Nữ FR)", "Manon"],
    ["mathieu", "Thiện Nam (Nam FR)", "Mathieu"],
    ["celine", "Hồng Hạnh (Nữ FR)", "Celine"],
    ["baptiste", "Đình Trung (Nam FR)", "Baptiste"],
    ["noemie", "Thanh Mai (Nữ FR)", "Noemie"],
    ["jonas", "Hữu Trung (Nam DE)", "Jonas"],
    ["konrad", "Xuân Huy (Nam DE)", "Konrad"],
    ["matthias", "Thành Đạt (Nam DE)", "Matthias"],
    ["florian", "Đăng Duy (Nam DE)", "Florian"],
    ["annika", "Ngọc Phương (Nữ DE)", "Annika"],
    ["tobias", "Duy Anh (Nam DE)", "Tobias"],
    ["lena", "Thu Phương (Nữ DE)", "Lena"],
    ["reinhard", "Nhật Duy (Nam DE)", "Reinhard"],
    ["stefan", "Hải Quân (Nam DE)", "Stefan"],
    ["marlene", "Tuyết Nhung (Nữ DE)", "Marlene"],
    ["marco", "Đức Huy (Nam IT)", "Marco"],
    ["giulia", "Nhã Uyên (Nữ IT)", "Giulia"],
    ["riccardo", "Anh Duy (Nam IT)", "Riccardo"],
    ["valeria", "Bảo Yến (Nữ IT)", "Valeria"],
    ["massimo", "Quang Minh (Nam IT)", "Massimo"],
    ["alessandro", "Hồng Phúc (Nam IT)", "Alessandro"],
    ["davide", "Công Minh (Nam IT)", "Davide"],
    ["giulio", "Trọng Hiếu (Nam IT)", "Giulio"],
    ["taras", "Đông Quân (Nam UA)", "Taras"],
    ["andrei", "Xuân Khánh (Nam RU)", "Andrei"],
    ["yana", "Kim Anh (Nữ RU)", "Yana"],
    ["bohdan", "Trường Khánh (Nam UA)", "Bohdan"],
    ["vadim", "Văn Lâm (Nam RU)", "Vadim"],
    ["kirill", "Xuân Lâm (Nam RU)", "Kirill"],
    ["marek", "Đình Khánh (Nam PL)", "Marek"],
    ["szymon", "Hữu Nghĩa (Nam PL)", "Szymon"],
    ["faisal", "Tuấn Tú (Nam AR)", "Faisal"],
    ["layla", "Ngọc Quỳnh (Nữ AR)", "Layla"],
    ["hind", "Diệp Anh (Nữ AR)", "Hind"],
    ["rania", "Hồng Loan (Nữ AR)", "Rania"],
    ["yousef", "Đăng Khôi (Nam AR)", "Yousef"],
    ["karim", "Hoàng Khang (Nam AR)", "Karim"],
    ["wei", "Việt Dũng (Nam ZH)", "Wei"],
    ["meilin", "Thu Yến (Nữ ZH)", "Meilin"],
    ["haoran", "Đức Trung (Nam ZH)", "Haoran"],
    ["zihan", "Lan Anh (Nữ ZH)", "Zihan"],
    ["aoi", "Ngọc Vân (Nữ JP)", "Aoi"],
    ["yuki", "Minh Ngọc (Nữ JP)", "Yuki"],
    ["sota", "Quốc Duy (Nam JP)", "Sota"],
    ["riku", "Xuân Quý (Nam JP)", "Riku"],
    ["hikari", "Phương Nga (Nữ JP)", "Hikari"],
    ["nanami", "Hạnh Nguyên (Nữ JP)", "Nanami"],
    ["yuto", "Phúc An (Nam JP)", "Yuto"],
    ["sakura", "Ngọc Trân (Nữ JP)", "Sakura"],
    ["rina", "Ánh Nguyệt (Nữ JP)", "Rina"],
    ["jihoon", "Huy Hoàng (Nam KR)", "Jihoon"],
    ["minjun", "Nhật Quang (Nam KR)", "Minjun"],
    ["seojun", "Đình Khang (Nam KR)", "Seojun"],
    ["daeho", "Văn Khôi (Nam KR)", "Daeho"],
    ["jiwoo", "Thùy Linh (Nữ KR)", "Jiwoo"],
    ["hyunwoo", "Đông Huy (Nam KR)", "Hyunwoo"],
    ["junseo", "Bảo Quân (Nam KR)", "Junseo"],
    ["aiman", "Trung Quân (Nam MY)", "Aiman"],
    ["nurul", "Cẩm Tú (Nữ MY)", "Nurul"],
    ["bayu", "Anh Quân (Nam ID)", "Bayu"],
    ["rizky", "Đức Quân (Nam ID)", "Rizky"],
    ["wahyu", "Trọng Khang (Nam ID)", "Wahyu"],
    ["gilang", "Hữu Long (Nam ID)", "Gilang"],
    ["maricel", "Ngân Hà (Nữ PH)", "Maricel"],
    ["budi", "Đông Khang (Nam ID)", "Budi"]
];

function getManifest() {
    return {
        id: "vax_pro_tts",
        name: "Giọng Đọc Vax Pro (200 Giọng Biểu Cảm)",
        version: "1.0.0",
        type: "tts",
        isVip: true,
        author: "VAAPP",
        description: "Kho 200 giọng đọc AI tự động chèn thẻ cảm xúc, gói mẫu audio.zip"
    };
}

/**
 * Khai báo gói file mẫu audio.zip cho Vax Pro để App tự tải & giải nén khi bấm Nghe thử
 */
function getSamplePackConfig() {
    return JSON.stringify({
        sampleZipUrl: SAMPLE_ZIP_URL
    });
}

function isSubtitleToVoice() {
    return false;
}

function getVoices() {
    var list = [];
    for (var i = 0; i < VAX_PRO_RAW.length; i++) {
        var row = VAX_PRO_RAW[i];
        var key = row[0];
        var rawLabel = row[1];
        var apiVoiceId = row[2];

        var pStart = rawLabel.indexOf("(");
        var pEnd = rawLabel.indexOf(")");
        var insideParen = (pStart !== -1 && pEnd !== -1) ? rawLabel.substring(pStart + 1, pEnd).trim() : "";
        var baseName = (pStart !== -1) ? rawLabel.substring(0, pStart).trim() : rawLabel;
        var isFemale = insideParen.toLowerCase().indexOf("nữ") === 0;
        var gender = isFemale ? "Nữ" : "Nam";
        var extraTag = insideParen.replace(/^Nữ/i, "").replace(/^Nam/i, "").trim();
        var desc = extraTag ? ("Vax Pro · " + extraTag) : "Vax Pro · Biểu cảm";
        var zipEntryName = apiVoiceId + " - " + rawLabel + ".mp3";

        list.push({
            id: "vaxpro_" + key,
            displayName: baseName + " (" + gender + ")",
            gender: gender,
            category: "Vax Pro",
            description: desc,
            engineType: "js_api",
            sampleZipUrl: SAMPLE_ZIP_URL,
            sampleZipEntry: zipEntryName,
            sampleUrl: SAMPLE_WORKER_BASE + encodeURIComponent(zipEntryName),
            isSubtitleToVoice: false,
            isPro: true
        });
    }
    return JSON.stringify(list);
}

var EMOTION_RULES = [
    ["[laughs]", /(ha\s*ha|haha|kaka|hê\s*hê|hehe|hô\s*hô|cười phá lên|cười sảng khoái|cười ngất|cười to|cười lớn)/i],
    ["[chuckles]", /(cười nhẹ|cười khẽ|cười mỉm|khẽ cười|nở nụ cười)/i],
    ["[sobs]", /(nức nở|khóc nấc|khóc òa|gào khóc|nước mắt tuôn)/i],
    ["[sighs]", /(thở dài|haizz|hazz|than ôi|hừm\b)/i],
    ["[shouting]", /(hét lên|gào thét|quát lớn|la hét)/i],
    ["[whispering]", /(thì thầm|thì thào|nói nhỏ|nói khẽ|hạ giọng)/i],
    ["[angry]", /(tức giận|phẫn nộ|giận dữ|nổi giận|mắng nhiếc)/i],
    ["[fearful]", /(sợ hãi|hoảng sợ|kinh hãi|khiếp sợ|hoảng loạn)/i],
    ["[sad]", /(buồn|đau lòng|xót xa|bi thương|tuyệt vọng|cô đơn)/i],
    ["[excited]", /(phấn khích|hào hứng|sung sướng|vui mừng)/i],
    ["[surprised]", /(kinh ngạc|sửng sốt|ngỡ ngàng|bất ngờ)/i]
];

function applyAutoEmotion(text, emotionHint) {
    var s = (text || "").trim();
    if (!s) return "";
    if (/^\[[^\]]+\]/.test(s)) return s;

    for (var i = 0; i < EMOTION_RULES.length; i++) {
        if (EMOTION_RULES[i][1].test(s)) {
            return EMOTION_RULES[i][0] + " " + s;
        }
    }
    if (emotionHint) {
        var tag = emotionHint.indexOf("[") === 0 ? emotionHint : ("[" + emotionHint + "]");
        return tag + " " + s;
    }
    if (/\?\s*["']?\s*$/.test(s)) return "[curious] " + s;
    if (/!\s*["']?\s*$/.test(s)) return "[excited] " + s;
    if (/(…|\.\.\.)\s*["']?\s*$/.test(s)) return "[calm] " + s;
    return "[warm] " + s;
}

function resolveApiVoiceName(voiceId) {
    var clean = (voiceId || "").replace(/^offline_/, "").replace(/^vaxpro_/, "").toLowerCase();
    for (var i = 0; i < VAX_PRO_RAW.length; i++) {
        if (VAX_PRO_RAW[i][0].toLowerCase() === clean || VAX_PRO_RAW[i][2].toLowerCase() === clean) {
            return VAX_PRO_RAW[i][2];
        }
    }
    return "Daniel";
}

function synthesize(paramsJson) {
    var params = JSON.parse(paramsJson || "{}");
    var textWithEmotion = applyAutoEmotion(params.text || "", params.emotionHint || "");
    if (!textWithEmotion) return "";

    var apiVoice = resolveApiVoiceName(params.voiceId || params.rawVoiceId || "daniel");
    var url = DIRECT_TTS_API
        + "?text=" + encodeURIComponent(textWithEmotion)
        + "&language=vi"
        + "&voice=" + encodeURIComponent(apiVoice);

    return JSON.stringify({
        audioUrl: url,
        format: "mp3",
        headers: {
            "User-Agent": "Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
            "Referer": "https://soniox.com/text-to-speech/vietnamese",
            "Accept": "*/*",
            "Accept-Language": "vi-VN,vi;q=0.9",
            "Range": "bytes=0-"
        }
    });
}

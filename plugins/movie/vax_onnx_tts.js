/**
 * Plugin Giọng Đọc Offline ONNX (Vax Piper, VieNeu Nano 24kHz, VieNeu Turbo 48kHz) - type: "tts"
 * - Thư viện ONNX Runtime vẫn nằm trong App để suy luận tốc độ cao trên CPU.
 * - Toàn bộ danh sách giọng, link tải file `.onnx`, `.json` và các file phụ thuộc đi kèm (`bundles`)
 *   đều được khai báo trong plugin này.
 *
 * Khai báo trong plugins.json:
 * {
 *   "id": "vax_onnx_tts",
 *   "name": "Kho Giọng Đọc AI Offline ONNX (Vax, Nano, Turbo)",
 *   "version": "1.0.0",
 *   "type": "tts",
 *   "description": "54 giọng đọc AI Offline chạy trực tiếp trên thiết bị (Vax Piper, Nano 24kHz, Turbo 48kHz)",
 *   "scriptUrl": "https://.../vax_onnx_tts_plugin.js"
 * }
 */

var MODEL_BASE_URL = "https://huggingface.co/dinhphuongvn/ttsvn/resolve/main";
var NANO_BASE_URL = "https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Nano/resolve/main";
var TURBO_BASE_URL = "https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo/resolve/main";
var CODEC_BASE_URL = "https://huggingface.co/OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX/resolve/main";
var SAMPLE_BASE_URL = "https://raw.githubusercontent.com/Darkrai9x/vbook-settings/main/tts/sample";

function getManifest() {
    return {
        id: "vax_onnx_tts",
        name: "Kho Giọng Đọc AI Offline (Vax, Nano, Turbo)",
        version: "1.0.0",
        type: "tts",
        author: "VAAPP",
        description: "Giọng đọc AI Offline chạy trực tiếp trên thiết bị (Vax, Nano, Turbo)"
    };
}

function isSubtitleToVoice() {
    return false;
}

function getVoices() {
    var sharedBundles = {
        "onnx_turbo": [
            { url: TURBO_BASE_URL + "/onnx_int8/config.json", fileName: "config.json", weight: 1, minBytes: 500 },
            { url: TURBO_BASE_URL + "/onnx_int8/tokenizer.json", fileName: "tokenizer.json", weight: 1, minBytes: 5000 },
            { url: "https://raw.githubusercontent.com/pnnbao97/VieNeu-TTS/main/src/vieneu/assets/voices_v3_turbo.json", fileName: "voices_v3_turbo.json", weight: 1, minBytes: 10000 },
            { url: TURBO_BASE_URL + "/onnx_int8/vieneu_prefill.onnx", fileName: "vieneu_prefill.onnx", weight: 1, minBytes: 500000 },
            { url: TURBO_BASE_URL + "/onnx_int8/vieneu_decode_step.onnx", fileName: "vieneu_decode_step.onnx", weight: 1, minBytes: 500000 },
            { url: TURBO_BASE_URL + "/onnx_int8/vieneu_acoustic_cached.onnx", fileName: "vieneu_acoustic_cached.onnx", weight: 4, minBytes: 500000 },
            { url: TURBO_BASE_URL + "/onnx_int8/vieneu_backbone_shared.data", fileName: "vieneu_backbone_shared.data", weight: 47, minBytes: 90000000 },
            { url: TURBO_BASE_URL + "/onnx_int8/vieneu_v3_heads.npz", fileName: "vieneu_v3_heads.npz", weight: 24, minBytes: 40000000 },
            { url: CODEC_BASE_URL + "/moss_audio_tokenizer_decode_full.onnx", fileName: "moss_audio_tokenizer_decode_full.onnx", weight: 1, minBytes: 100000 },
            { url: CODEC_BASE_URL + "/moss_audio_tokenizer_decode_shared.data", fileName: "moss_audio_tokenizer_decode_shared.data", weight: 19, minBytes: 35000000 }
        ],
        "onnx_nano": [
            { url: NANO_BASE_URL + "/config.json", fileName: "config.json", weight: 1, minBytes: 500 },
            { url: NANO_BASE_URL + "/constants.npz", fileName: "constants.npz", weight: 1, minBytes: 10000 },
            { url: NANO_BASE_URL + "/text_encoder.onnx", fileName: "text_encoder.onnx", weight: 10, minBytes: 500000 },
            { url: NANO_BASE_URL + "/duration_predictor.onnx", fileName: "duration_predictor.onnx", weight: 2, minBytes: 500000 },
            { url: NANO_BASE_URL + "/vector_estimator.onnx", fileName: "vector_estimator.onnx", weight: 54, minBytes: 50000000 },
            { url: NANO_BASE_URL + "/codec_decoder.onnx", fileName: "codec_decoder.onnx", weight: 32, minBytes: 500000 }
        ]
    };

    var piperRaw = [
        ["ban_mai", "Ban Mai (Nữ)", "Nữ", "Miền Bắc"],
        ["chieu_thanh", "Chiêu Thành (Nam)", "Nam", "Miền Bắc"],
        ["duy_oryx", "Duy Oryx (Nam)", "Nam", "Miền Bắc"],
        ["lac_phi", "Lạc Phi (Nữ)", "Nữ", "Miền Bắc"],
        ["mai_phuong", "Mai Phương (Nữ)", "Nữ", "Miền Bắc"],
        ["manh_dung", "Mạnh Dũng (Nam)", "Nam", "Miền Bắc"],
        ["minh_khang", "Minh Khang (Nam)", "Nam", "Miền Bắc"],
        ["minh_quang", "Minh Quang (Nam)", "Nam", "Miền Bắc"],
        ["my_tam", "Mỹ Tâm (Nữ)", "Nữ", "Miền Bắc"],
        ["ngoc_huyen_new", "Ngọc Huyền (Nữ)", "Nữ", "Miền Bắc"],
        ["ngoc_ngan", "Ngọc Ngạn (Nam)", "Nam", "Miền Nam"],
        ["phuong_trang", "Phương Trang (Nữ)", "Nữ", "Miền Bắc"],
        ["tai_an", "Tài An (Nữ)", "Nữ", "Miền Bắc"],
        ["thanh_phuong", "Thanh Phương (Nữ)", "Nữ", "Miền Bắc"],
        ["thien_tam", "Thiên Tâm (Nữ)", "Nữ", "Miền Bắc"],
        ["tran_thanh", "Trấn Thành (Nam)", "Nam", "Miền Nam"],
        ["viet_thao", "Việt Thảo (Nam)", "Nam", "Miền Nam"]
    ];

    var nanoRaw = [
        ["nano_minh_quan", "Minh Quân (Nam)", "Nam", "Miền Bắc"],
        ["nano_mai_anh", "Mai Anh (Nữ)", "Nữ", "Miền Bắc"],
        ["nano_truc_ly", "Trúc Ly (Nữ)", "Nữ", "Miền Bắc"],
        ["nano_anh_khoi", "Anh Khôi (Nam)", "Nam", "Miền Bắc"],
        ["nano_manh_dung", "Mạnh Dũng (Nam)", "Nam", "Miền Bắc"],
        ["nano_duc_tri", "Đức Trí (Nam)", "Nam", "Miền Bắc"],
        ["nano_huu_quan", "Hữu Quân (Nam)", "Nam", "Miền Bắc"],
        ["nano_xuan_tien", "Xuân Tiên (Nữ)", "Nữ", "Miền Bắc"],
        ["nano_my_duyen", "Mỹ Duyên (Nữ)", "Nữ", "Miền Bắc"],
        ["nano_adam", "Adam (Nam)", "Nam", "Miền Nam"],
        ["nano_ai_han", "Ái Hân (Nữ)", "Nữ", "Miền Nam"]
    ];

    var turboRaw = [
        ["turbo_minh_quan_pro", "Hải Đăng (Nam)", "Nam", "Miền Bắc"],
        ["turbo_anh_khoi", "Thiện Minh (Nam)", "Nam", "Miền Bắc"],
        ["turbo_mai_anh", "Mai Anh (Nữ)", "Nữ", "Miền Bắc"],
        ["turbo_truc_ly", "Trúc Ly (Nữ)", "Nữ", "Miền Bắc"],
        ["turbo_adam_bua", "Adam bựa (Nam)", "Nam", "Miền Bắc"],
        ["turbo_thuy_dung", "Thùy Dung (Nữ)", "Nữ", "Miền Nam"],
        ["turbo_thien_tam_duc", "Thiền Tâm Đức (Nam)", "Nam", "Miền Bắc"],
        ["turbo_ngoc_huyen", "Ngọc Huyền (Nữ)", "Nữ", "Miền Bắc"],
        ["turbo_quang_son", "Quang Sơn (Nam)", "Nam", "Miền Trung"],
        ["turbo_ngoc_tran", "Ngọc Trân (Nữ)", "Nữ", "Miền Trung"],
        ["turbo_minh_duc", "Minh Đức (Nam)", "Nam", "Miền Bắc"],
        ["turbo_pham_tuyen", "Phạm Tuyên (Nam)", "Nam", "Miền Bắc"],
        ["turbo_thai_son", "Thái Sơn (Nam)", "Nam", "Miền Nam"],
        ["turbo_xuan_vinh", "Xuân Vĩnh (Nam)", "Nam", "Miền Bắc"],
        ["turbo_thanh_binh", "Thanh Bình (Nam)", "Nam", "Miền Bắc"],
        ["turbo_ngoc_linh", "Ngọc Linh (Nữ)", "Nữ", "Miền Bắc"],
        ["turbo_doan_trang", "Đoan Trang (Nữ)", "Nữ", "Miền Bắc"],
        ["turbo_thuc_doan", "Thục Đoan (Nữ)", "Nữ", "Miền Nam"],
        ["turbo_minh_triet", "Minh Triết (Nam)", "Nam", "Miền Nam"],
        ["turbo_my_duyen", "Mỹ Duyên (Nữ)", "Nữ", "Miền Nam"],
        ["turbo_quynh_anh", "Quỳnh Anh (Nữ)", "Nữ", "Miền Bắc"],
        ["turbo_duc_tri", "Đức Trí (Nam)", "Nam", "Miền Nam"],
        ["turbo_kim_thanh", "Kim Thanh (Nữ)", "Nữ", "Miền Nam"],
        ["turbo_adam", "Adam (Nam)", "Nam", "Miền Nam"],
        ["turbo_manh_dung", "Quốc Tuấn (Nam)", "Nam", "Miền Bắc"]
    ];

    var voices = [];

    for (var t = 0; t < turboRaw.length; t++) {
        var tr = turboRaw[t];
        var tShort = tr[0].replace(/^turbo_/, "");
        voices.push({
            id: tr[0],
            displayName: tr[1],
            gender: tr[2],
            category: "Turbo",
            description: tr[3],
            engineType: "onnx_turbo",
            onnxUrl: TURBO_BASE_URL + "/onnx_int8/vieneu_prefill.onnx",
            jsonUrl: "",
            sizeMb: 210.5,
            sampleUrl: SAMPLE_BASE_URL + "/vieneu-v3-turbo_" + tShort + ".m4a",
            isPro: true
        });
    }

    for (var n = 0; n < nanoRaw.length; n++) {
        var nr = nanoRaw[n];
        var nShort = nr[0].replace(/^nano_/, "");
        voices.push({
            id: nr[0],
            displayName: nr[1],
            gender: nr[2],
            category: "Nano",
            description: nr[3],
            engineType: "onnx_nano",
            onnxUrl: NANO_BASE_URL + "/text_encoder.onnx",
            jsonUrl: "",
            sizeMb: 281.5,
            sampleUrl: SAMPLE_BASE_URL + "/vieneu-v3-nano_" + nShort + ".m4a",
            isPro: true
        });
    }

    for (var p = 0; p < piperRaw.length; p++) {
        var pr = piperRaw[p];
        var pShort = pr[0].replace(/_/g, "");
        voices.push({
            id: pr[0],
            displayName: pr[1],
            gender: pr[2],
            category: "Vax",
            description: pr[3],
            engineType: "onnx_piper",
            onnxUrl: MODEL_BASE_URL + "/" + pr[0] + ".onnx",
            jsonUrl: MODEL_BASE_URL + "/" + pr[0] + ".onnx.json",
            sizeMb: 63.5,
            sampleUrl: SAMPLE_BASE_URL + "/" + pShort + "_0.m4a",
            isPro: false
        });
    }

    return JSON.stringify({
        sharedBundles: sharedBundles,
        voices: voices
    });
}

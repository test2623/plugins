// VAX Offline ASR Plugin (Offline)
const manifest = {
  id: "vax_offline_asr",
  name: "VAX Offline ASR",
  version: "1.0.0",
  iconUrl: "https://vaxplugin.alokillgtv02.workers.dev/img/vaxai.png",
  description: "Nhận diện giọng nói offline trên thiết bị (Cần tải gói mô hình 230MB)",
  type: "ASR",
  scriptFile: "vax_offline_asr.js",
  isEnabled: true
};

function getManifest() {
  return manifest;
}

function transcribe(pcmBase64, lang) {
  return { status: "ready" };
}

// VAX Cloud ASR Plugin (Online)
const manifest = {
  id: "vax_cloud_asr",
  name: "VAX Cloud ASR",
  version: "1.0.0",
  description: "Nhận diện và dịch trực tiếp giọng nói qua đám mây VAX AI (Không cần tải mô hình)",
  type: "ASR",
  scriptFile: "vax_cloud_asr.js",
  isEnabled: true
};

function getManifest() {
  return manifest;
}

function transcribeAndTranslate(pcmBase64, lang) {
  // Logic kết nối WebSocket Soniox/VAX Cloud sẽ được gọi từ Engine thực thi trong JVM
  // Plugin chỉ định nghĩa manifest và các entry point để PluginManager nhận diện
  return { status: "ready" };
}

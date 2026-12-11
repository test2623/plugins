// VAX VoiceTone AI - Gender Classifier Plugin (Offline AI)
const manifest = {
  id: "vax_gender_ai",
  name: "VAX VoiceTone AI",
  version: "1.0.0",
  description: "Mô hình AI phân biệt giọng Nam / Nữ chuyên sâu theo âm sắc đường thanh âm (~16MB)",
  type: "ASR",
  scriptFile: "vax_gender_ai.js",
  isEnabled: true
};

function getManifest() {
  return manifest;
}

function classifyGender(pcmBase64) {
  return { status: "ready" };
}

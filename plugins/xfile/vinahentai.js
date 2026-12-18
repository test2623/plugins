// vx3 legacy endpoint: plugin disabled, no real script is served here.
function getManifest() {
  return JSON.stringify({
    id: "vinahentai",
    name: "vinahentai",
    version: "0.0.0",
    author: "Alokillgtv",
    info: "Nguồn đã ngừng hỗ trợ trên bản app cũ. Vui lòng cập nhật ứng dụng.",
    baseUrl: "",
    headers: {},
    iconUrl: "",
    isEnabled: false,
    isAdult: false,
    adblock: false,
    type: "MANGA",
    subtitleCat: false,
    popup_html: "",
    debug: false,
    playerType: "exoplayer"
  });
}
function getHomeSections() { return "[]"; }
function getPrimaryCategories() { return "[]"; }
function getFilterConfig() { return "{}"; }
function getList() { return "{}"; }
function getSearch() { return "{}"; }
function getDetail() { return "{}"; }
function getStream() { return "{}"; }

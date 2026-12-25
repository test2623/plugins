BASEURL = "https://krx18.com";
var popup_html = "";
function getManifest() {
    return JSON.stringify({
        "id": "krx18",
        "name": "Phim 18+ Hàn [XXX]",
        "description": "", 
        "version": "2.9",
        "BASEURL": "https://krx18.com",
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/krx18.png",
        "isEnabled": true,
        "isAdult": true,
        "type": "VIDEO",
        "author": "Alokillgtv",
        popup_html: popup_html,
        "playerType": "auto"
    });
}
// https://krx18.com/movies/page/2/
function getHomeSections() {
    return JSON.stringify([
        { "slug": "/movies/", "title": "Phim Có Nội Dung", "type": "Grid" }
    ]);
}

function getPrimaryCategories() {
    var listurl = getLISTmenu();
    var menulist = buildMenu(listurl);
    return JSON.stringify(menulist);
}
// ĐÃ SỬA: Lỗi cú pháp khai báo biến trong JSON.stringify
function getFilterConfig() {
    var listurl = getLISTmenu();
    var menulist = buildMenu(listurl);
    return JSON.stringify({
        category: menulist
    });
}
// =============================================================================
// URL GENERATION
// ===================================================================
function getUrlList(slug, filtersJson) {
    try {
        // 1. Kiểm tra nếu slug là link tuyệt đối (chứa http) và không có bộ lọc thì trả về luôn
        if (slug && slug.indexOf("http") > -1 || slug.indexOf("search/") > -1) {
            // thường là link search sẽ bị trả về ở đây
            return slug;
        }
        let page = 1;
        let path = slug || "";
        
        // 2. Xử lý an toàn filtersJson nếu có truyền vào
        if (filtersJson) {
            // Nếu có số trang hoặc  có menu categ
            // Sửa lỗi nếu JSON thiếu dấu ngoặc kép ở key hoặc sai cú pháp cơ bản
            let fixedJson = filtersJson.replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
                .replace(/:,/g, ':');
            // Sửa lỗi nếu truyền kiểu {"page",24} thành {"page":24}
            
            try {
                let filters = JSON.parse(fixedJson);
                page = parseInt(filters.page) || 1;
                
                // Nếu có category trong JSON, ưu tiên lấy category làm đường dẫn (path)
                if (filters.category) {
                    if (Array.isArray(filters.category) && filters.category.length > 0) {
                        path = filters.category[0].slug;
                    } else if (typeof filters.category === 'string') {
                        path = filters.category;
                    }
                }
            } catch (jsonErr) {
                //console.log("JSON parse lỗi, dùng giá trị mặc định");
            }
        }
        
        
        // 4. Chuẩn hóa path (Xóa dấu gạch chéo thừa ở đầu/cuối để tránh nhân đôi dấu //)        
        // 5. Nối chuỗi URL kết quả
        let resultUrl = BASEURL;
        if (path) {
            resultUrl += path;
        }
        // https://www.tranny.one/recent/?mix=true&pageId=2&_=1783573720196
        if (page > 1 && resultUrl.indexOf("filter=latest") == -1) {
            resultUrl += "page/" + page + "/";
        }
        // Trả về kết quả, chỉ gộp dấu // ở phần path, giữ nguyên https://
        return resultUrl.replace(/([^:]\/)\/+/g, "$1");
        
    } catch (e) {
        // console.log("Lỗi hệ thống: " + e.message);
        // Trả về URL gốc an toàn nếu có lỗi
        let fallback = BASEURL + (slug ? "/" + slug : "");
        return fallback.replace(/([^:]\/)\/+/g, "$1");
    }
}
// https://krx18.com/genre/china/page/3/
// https://krx18.com/movies/page/4/

//BASEURL = "https://www.trannymovs.com";
//filtersJson = '{"page":5,"category":[{"slug":"/categories/ladyboy/","name":"ladyboy"}]}';
//filtersJson = '{"page":13}';
//console.log(getUrlList("", filtersJson));


function getUrlSearch(keyword, filtersJson) {
    return BASEURL + "/search/" + encodeURIComponent(keyword) + "/";
}

function getUrlDetail(slug) {
    if (!slug) return "";
    if (slug.indexOf('http') === 0) return slug;
    return BASEURL + slug;
}

function getUrlCategories() { return BASEURL; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// PARSERS
// =============================================================================

function parseListResponse(html, $url) {
    try {
        var items = [];
        var listURL = [];
        var seen = {};
        // Tách theo từng <article> để regex không "tràn" sang card kế tiếp
        // (bản cũ dùng class...movies[\s\S]*?href nên có card lấy nhầm href).
        var blocks = String(html || "").split(/<article\b/i);
        for (var bi = 0; bi < blocks.length; bi++) {
            var blk = blocks[bi];
            if (!/\bitem\s+movies\b/i.test(blk)) continue;   // chỉ card phim
            if (/dp-ad-item/i.test(blk)) continue;           // bỏ card quảng cáo
            var hrefM = blk.match(/href=["']((?:https?:\/\/(?:www\.)?krx18\.com)?\/movies\/[^"'#?]+)["']/i);
            if (!hrefM || !hrefM[1]) continue;
            var href = hrefM[1];
            if (href.charAt(0) === "/") href = "https://krx18.com" + href;
            if (seen[href]) continue;
            seen[href] = 1;
            var srcM = blk.match(/<img[^>]*\bsrc=["']([^"']+)["']/i) || blk.match(/\bsrc=["']([^"']+)["']/i);
            var altM = blk.match(/<img[^>]*\balt=["']([^"']*)["']/i);
            var title = altM ? altM[1].replace(/<[^>]*>/g, "").trim() : "";
            if (!title) {
                var h3 = blk.match(/<h3[^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>/i);
                if (h3) title = h3[1].replace(/<[^>]*>/g, "").trim();
            }
            var cleanThumb = srcM ? srcM[1].replace(/&amp;/g, "&") : "";
            listURL.push(href);
            items.push({
                "id": href,
                "title": title || href,
                "posterUrl": cleanThumb,
                "backdropUrl": cleanThumb
            });
        }
        
        var datasendValue = BASE64.encode(JSON.stringify(listURL));
        
        for (var i = 0; i < items.length; i++) {
            items[i].datasend = datasendValue;
        }
        
        var totalPages = 999;
        var currentPage = 1;
        
        var $return = JSON.stringify({
            "items": items,
            "pagination": { "currentPage": currentPage, "totalPages": totalPages }
        });
        return $return;
    } catch (e) {
        var items = [];
        items.push({
            "id": $url,
            "title": "Lỗi: " + e,
            "posterUrl": "",
            "backdropUrl": "",
            "datasend": ""
        });
        return JSON.stringify({ "items": items, "pagination": { "currentPage": 1, "totalPages": 1 } });
    }
}

///*
//html = $("html")[0].outerHTML;
//JSON.parse(parseListResponse(html));
// Bỏ dấu / ở đầu chuỗi
//*/



function parseSearchResponse(html) {
    return parseListResponse(html);
}




function extractMovieInfo(inputUrl, pageTitle = "", html = "") {
  // Loại bỏ query params (nếu có) trước khi match regex
  const cleanUrl = inputUrl.split('?')[0];
  const urlRegex = /\/movies\/(?:(?:\d+)-)?(?<title>.+?)-(?<year>\d{4})\/?$/;
  const countryRegex = /\|\s*(?<country>.+?)\s+Adult\s+Movie/i;
  const idRegex = /id=["']dooplay-ajax-counter["']\s+data-postid=["']([^"']+)["']/i;

  const urlMatch = cleanUrl.match(urlRegex);
  if (!urlMatch) return null;

  const { title, year } = urlMatch.groups;

  const idMatch = html.match(idRegex);
  const idvideo = idMatch ? idMatch[1] : null;

  const countryMatch = pageTitle.match(countryRegex);
  const country = countryMatch ? countryMatch.groups.country.trim() : null;

  return {
    idvideo,
    title: title.replace(/-/g, ' '),
    year,
    country
  };
}

function parseMovieDetail(html,$url, datasend) {
   // console.log("datasend:\n" + datasend)
    try{
          var lurl = "";
          var limg = "";
          var lname = "Đang cập nhật...";
          var ldes = "Không có mô tả.";
          var streamUrl = ""; // ĐÃ SỬA: Khai báo rõ ràng biến streamUrl tránh lỗi Global leak
          var country = "";
          var rmatch = html.match(/link\s+rel="canonical"\s+href=["']([^"']+)["']/i);
          if (rmatch && rmatch[1]) { lurl = rmatch[1] }
      
          rmatch = html.match(/property=["']og:image["']\s+content=["']([^"']+)["']/i);
          if (rmatch && rmatch[1]) { limg = rmatch[1]; }
      
          rmatch = html.match(/property=["']og:title["']\s+content=["']([^"']+)["']/i);
          if (rmatch && rmatch[1]) { 
            country = rmatch[1]; 
          }
          console.log("country:\n" + country + "\n" + lurl )
          rmatch = html.match(/<title>([^<]+)/i);
          if (rmatch && rmatch[1]) { lname = rmatch[1]; }
      
          rmatch = html.match(/meta\s+property=["']og:description["']\s+content=["']([^"']+)["']/i);
          if (rmatch && rmatch[1]) { ldes = rmatch[1]; }
          // https://krx18.com/wp-json/dooplayer/v2/85671/movie/1
          // <meta id="dooplay-ajax-counter" data-postid="85671" />
          var idvideo = "";
          var $linkser = "";
          rmatch = html.match(/id=["']dooplay-ajax-counter["']\s+data-postid=["']([^"']+)["']/i);
          // https://krx18.com/movies/87814-intimate-confessions-of-a-chinese-courtesan-1972/
          var objMV = extractMovieInfo(lurl , country, html);
          console.log("objMV\n" + JSON.stringify(objMV))
          if (rmatch && rmatch[1]) { 
              idvideo = rmatch[1];
              $linkser = "https://krx18.com/wp-json/dooplayer/v2/"+idvideo+"/movie/";
          }
          var $stream = "";
          var epi = [];
          var listUrl = [];
          try {
              var listtext = BASE64.decode(datasend);
              if (listtext) {
                  var _parsed = JSON.parse(listtext);
                  if (Array.isArray(_parsed)) listUrl = _parsed;
              }
          } catch (e) { listUrl = []; }
          
          // Lọc bỏ link trang chủ (hoặc link chứa dấu / cuối cùng nếu là trang gốc)
          listUrl = listUrl.filter(function(item) {
              return item !== "https://krx18.com" && item !== "https://krx18.com/" && item !== "https://krx18.com/movies" && item !== "https://krx18.com/movies/";
          });
          
          // Đưa $url lên đầu và loại bỏ các phần tử trùng lặp
          var uniqueUrl = [];
          if ($url && $url !== "https://krx18.com/movies") {
              uniqueUrl.push($url);
          }
          var servers = [];
          for (var i = 0; i < listUrl.length; i++) {
              if (listUrl[i] !== $url && uniqueUrl.indexOf(listUrl[i]) === -1) {
                  uniqueUrl.push(listUrl[i]);
              }
          }
          listUrl = uniqueUrl;
          
          //console.log("url: " + $url + "\nraw\n" + JSON.stringify(listUrl));

          // Mỗi /movies/<slug>/ là 1 phim đơn, KHÔNG phải danh sách tập.
          // Bản cũ lấy toàn bộ link trong list làm "Video 1..N" (sai) -> chỉ dùng phim hiện tại.
          var playLink = ($url && /\/movies\/[^\/?#]+\/?$/i.test($url)) ? $url : (listUrl[0] || $url);
          if (playLink) {
            var serverIds = [];
            // Lấy đúng danh sách server + thứ tự như trang phim (Server 1, 2, ...).
            // Server 1 của site = playkrx18 (mượt hơn Abyss) nên mặc định chính là nó.
            var pageOpts = [];
            var liRe = /<li[^>]*data-nume=['"](\d+)['"][^>]*>([\s\S]*?)<\/li>/gi;
            var lm;
            while ((lm = liRe.exec(html)) !== null) {
              var inner = lm[2];
              var tM = inner.match(/<span class=['"]title['"]>([\s\S]*?)<\/span>/i);
              var sM = inner.match(/<span class=['"]server['"]>([\s\S]*?)<\/span>/i);
              var label = tM ? tM[1].replace(/<[^>]*>/g, "").trim() : ("Server " + lm[1]);
              var host = sM ? sM[1].replace(/<[^>]*>/g, "").trim() : "";
              pageOpts.push({ nume: lm[1], name: host ? (label + " · " + host) : label });
            }
            if (!pageOpts.length) {
              pageOpts = [
                { nume: "1", name: "Server 1 · playkrx18.site" },
                { nume: "2", name: "Server 2 · Hydrax (Abyss)" }
              ];
            }
            for (var $s = 0; $s < pageOpts.length; $s++) {
              var serverUrl = playLink + (playLink.indexOf("?") > -1 ? "&" : "?") + "server=" + pageOpts[$s].nume;
              serverIds.push({
                url: serverUrl,
                name: pageOpts[$s].name,
                datasend: "server-" + pageOpts[$s].nume
              });
            }
            // Mỗi server của site là 1 mục riêng để UI hiện đủ tab server.
            // Trong mỗi server vẫn giữ toàn bộ ids để tự fallback nếu server đó lỗi.
            for (var sv = 0; sv < serverIds.length; sv++) {
              servers.push({
                name: serverIds[sv].name,
                episodes: [{
                  id: serverIds[sv].url,
                  slug: "full",
                  name: "Xem phim",
                  ids: [serverIds[sv]]
                }]
              });
            }
          }
          var extra = "";

          
          //var extra = "https://kx18.alokillgtv.workers.dev/" + "?title=" + objMV.title + "&year=" + objMV.year + "&idvideo=" + objMV.idvideo + "&country=" + objMV.country;
          //  + "?title=" + objMV.title + "&year=" + objMV.year + "&id=" + objMV.idvideo + "&country=" + objMV.country
      
          var $return = JSON.stringify({
              id: $url,
              title: lname,
              posterUrl: limg,
              backdropUrl: limg,
              description: "",
              servers: servers,
              quality: "HD",
              year: 2026,
              rating: 8.5,
              status: "Full",
              duration: "N/A",
              casts: "N/A",
              director: "N/A",
              category: "18+",
              extra: extra
          })
          return $return
    } catch(e){
      console.log("MV:\n" + e);
      return JSON.stringify({
        title: "Lỗi rồi. Phim lỗi hoặc không có.",
        description: "Bạn tìm phim khác xem đi. Ở đây làm chi",
        servers: [{
          name: "Không bấm vào phim",
          episodes: [{
            id: "",
            name: "Phim lỗi rồi, ra kiếm phim khác đi bạn ơi."
          }]
        }]
      })
    }
}


/*
BASEURL = "https://www.justporn.com";
var html = $("html")[0].outerHTML;
var $url = "https://www.justporn.com/video/18058/hot-babe-remy-cheats-with-bbc/";
JSON.parse(parseMovieDetail(html,$url))
*/
function getparam(url, param) {
  var escapedparam = param.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  var regex = new RegExp('[?&]' + escapedparam + '=([^&#]*)');
  var match = url.match(regex);
  
  if (match) {
    return decodeURIComponent(match[1]);
  }
  
  return null;
}

function parseDetailResponse(html, url) {
    console.log("Detailt URL\n" + url);
    try {
          var country = "";
          var title = "";
          var year = "";
          var lurl = "";
          var rmatch = html.match(/link\s+rel="canonical"\s+href=["']([^"']+)["']/i);
          if (rmatch && rmatch[1]) { lurl = rmatch[1]; }
      
          rmatch = html.match(/property=["']og:title["']\s+content=["']([^"']+)["']/i);
          if (rmatch && rmatch[1]) { 
            country = rmatch[1]; 
          }
          console.log("country:\n" + country + "\n" + lurl);
          rmatch = html.match(/<title>([^<]+)/i);
          if (rmatch && rmatch[1]) { title = rmatch[1]; }
      
          var idvideo = "";
          var $linkser = "";
          rmatch = html.match(/id=["']dooplay-ajax-counter["']\s+data-postid=["']([^"']+)["']/i);
          
          var objMV = extractMovieInfo(url, country, html);
          console.log("objMV\n" + JSON.stringify(objMV));
          
          if (!objMV) {
              objMV = { title: "", year: "", idvideo: "", country: "" };
          }
          
          if (rmatch && rmatch[1]) { 
              idvideo = rmatch[1];
              $linkser = "https://krx18.com/wp-json/dooplayer/v2/"+idvideo+"/movie/";
              if (!objMV.idvideo) {
                  objMV.idvideo = idvideo;
              }
          }
          
        var server = getparam(url, "server") || "1";
        var listsub = [];
        var $embed = null;
        // Worker kx18: chủ yếu lấy phụ đề; streams dùng làm fallback.
        try {
          var linkfetch = "https://kx18.alokillgtv.workers.dev/" + "?title=" + encodeURIComponent(objMV.title || "") + "&year=" + encodeURIComponent(objMV.year || "") + "&idvideo=" + encodeURIComponent(objMV.idvideo || "") + "&country=" + encodeURIComponent(objMV.country || "");
          console.log("Fetch\n" + linkfetch);
          var res = httpRequest(linkfetch, {
              method: "GET",
              headers: {
                  "Content-Type": "application/x-www-form-urlencoded",
                  "User-Agent": "Mozilla/5.0..."
              }
          });
          if (res && res.isSuccessful && res.body) {
              $embed = JSON.parse(res.body);
              if ($embed.subtitle) {
                $embed.subtitle.forEach(function(item, index) {
                  var name = item.name + (index + 1);
                  if (name.match(/english/i)) name = "English";
                  listsub.push({ url: item.url, mimeType: item.mimeType, lang: name });
                });
              }
          }
        } catch (e) { console.log("kx18 worker: " + e); }

        var stream = url;
        var link = "";
        var referer = BASEURL;
        var origin = BASEURL;
        var mimeType = "text/html";
        var isEmbed = false;
        var customjs = "";

        // 1) Dooplay API trực tiếp: trả ĐÚNG embed của server người dùng chọn
        //    (Server 1 = playkrx18, 2 = mov18plus/Abyss, ... Nếu site thêm server mới vẫn lấy được).
        var _pid = idvideo || (objMV && objMV.idvideo) || "";
        if (_pid) {
          try {
            var dpUrl = "https://krx18.com/wp-json/dooplayer/v2/" + _pid + "/movie/" + server;
            var dr = httpRequest(dpUrl, { method: "GET", headers: {
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
              "Referer": String(url).split("?")[0],
              "X-Requested-With": "XMLHttpRequest",
              "Accept": "application/json, text/plain, */*"
            }});
            if (dr && dr.isSuccessful && dr.body) {
              var dj = JSON.parse(dr.body);
              if (dj && dj.embed_url) link = dj.embed_url;
            }
          } catch (e) { console.log("dooplay api: " + e); }
        }
        // 2) Fallback: streams từ worker kx18 (2 server cố định).
        if (!link && $embed && $embed.streams) {
          var _idx = Number(server) - 1;
          if ($embed.streams[_idx] && $embed.streams[_idx].stream) link = $embed.streams[_idx].stream;
        }

        if (!link || link == "null" || link.indexOf("helvid.net") > -1) {
          return JSON.stringify({
            url: "https://vaxplugin.alokillgtv.workers.dev/blankvd.mp4",
            mimeType: "video/mp4",
            isEmbed: false,
            headers: {},
            subtitles: []
          });
        }
        
        if (link.indexOf("playkrx18") > -1) {
            console.log("stream krx18 " + link);
            var directKrx = resolveKrx18Play(link);
            if (directKrx && directKrx.url) {
              console.log("stream krx18 direct " + directKrx.url + " playlist=" + directKrx.content.length);
              return JSON.stringify({
                "url": directKrx.url,
                "mimeType": "application/x-mpegURL",
                "isEmbed": false,
                "m3u8Content": directKrx.content,
                "headers": {
                    "Referer": "https://m3u8-play-9str.playkrx18.site/",
                    "Origin": "https://m3u8-play-9str.playkrx18.site",
                    "User-Agent": "Mozilla/5.0 (Linux; Android 10; SM-G975F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36"
                },
                subtitles: listsub,
                datasend: JSON.stringify(listsub)
              });
            }
            stream = link;
            customjs = runjS();
            console.log("stream krx18 fallback webview " + stream);
              return JSON.stringify({
                "url": stream,
                "headers": {
                    "Referer": BASEURL + "/",
                    "Origin": BASEURL,
                    "Custom-Js": customjs,
                    "User-Agent": "Mozilla/5.0 (Linux; Android 10; SM-G975F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
                     "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
                    "X-Requested-With": "com.android.chrome",
                  	"Block-Ads": "true",
                    "Block-Css": "*"
                },
                "isEmbed": true,
                "playerType": "embed",
                "mimeType": "text/html",
                subtitles: listsub
            });
        } 
        else if (link.indexOf("mov18plus") > -1) {
          // id Abyss/Hydrax hay chứa "_" và "-" (vd iM_Bb28oKr) -> phải giữ nguyên,
          // trước đây [a-zA-Z0-9]+ cắt còn "iM" làm abysscdn sai id -> không phát được.
          var match = link.match(/(?:\/v\/|v=)([A-Za-z0-9_-]+)/i);
          var id = match ? match[1] : "";
          
          stream = "https://abysscdn.com/?v=" + id;
          /* Hydrax/Abyss là player embed chính: Native tự giải mã qua AbyssPlayer,
             WebView thì mở embed để player/sniffer bắt link. */
          isEmbed = true;
          mimeType = "text/html";
      }
        else if (link.indexOf("loadvid.com") > -1) {
            stream = link;
            mimeType = "application/x-mpegURL";
            referer = "https://cdn.loadvid.com";
            isEmbed = false;
        }
        else if (/\.(m3u8|mp4)([?#]|$)/i.test(link)) {
            // Server khác trả link media trực tiếp.
            stream = link;
            mimeType = /\.mp4([?#]|$)/i.test(link) ? "video/mp4" : "application/x-mpegURL";
            isEmbed = false;
        }
        else {
            // Server lạ (site thêm mới) -> mở embed bằng WebView + sniffer.
            stream = link;
            mimeType = "text/html";
            isEmbed = true;
        }
        console.log("Stream\n" + stream);
        
        return JSON.stringify({
            "url": stream,
            "mimeType": mimeType,
                "isEmbed": isEmbed || mimeType === "text/html",
                "playerType": (mimeType === "text/html" ? "embed" : "exoplayer"),
            "headers": {
                "Referer": referer,
                "Origin": origin,
                "Custom-Js": (mimeType === "text/html" ? runHydraxWebViewJs() : "")
            },
            subtitles: listsub,
            datasend: JSON.stringify(listsub)
        });
    } catch (e) {
        console.log("parseDetailResponse[error]: " + e);
        return JSON.stringify({
            url: "https://vaxplugin.alokillgtv.workers.dev/blankvd.mp4",
            mimeType: "video/mp4",
            isEmbed: false,
            headers: {},
            subtitles: []
        });
    }
}




function runHydraxWebViewJs() {
    return "(function(){if(window.__KRX_HYDRAX_HOOK__)return;window.__KRX_HYDRAX_HOOK__=1;function c(){try{var v=document.querySelector('video');if(v){v.controls=true;v.autoplay=true;v.play().catch(function(){});}}catch(e){}}setTimeout(c,500);setInterval(c,1500);})();";
}

function resolveKrx18Play(playUrl) {
  try {
    var w = "https://krx18-resolver.alokillgtv05.workers.dev/?url=" + encodeURIComponent(playUrl);
    var r = httpRequest(w, { method: "GET", headers: {
      "User-Agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/127.0.0.0 Safari/537.36"
    }});
    if (r && r.body) {
      var j = JSON.parse(r.body);
      if (j && j.ok && j.url) {
        var u = String(j.url);
        var content = String(j.content || "");
        if (!content) {
          try {
            var pr = httpRequest(u, { method: "GET", headers: {
              "Referer": "https://m3u8-play-9str.playkrx18.site/",
              "Origin": "https://m3u8-play-9str.playkrx18.site",
              "User-Agent": "Mozilla/5.0 (Linux; Android 10; SM-G975F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36"
            }});
            if (pr && pr.body && String(pr.body).indexOf("#EXTM3U") === 0) content = String(pr.body);
          } catch (ep) { console.log("krx18 m3u8: " + ep); }
        }
        return { url: u, content: content };
      }
    }
  } catch (e) { console.log("krx18 resolver: " + e); }
  return null;
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        var s = String(html == null ? "" : html).trim();
        // Chỉ xử lý khi thực sự là JSON (một số nguồn trả JSON stream).
        if (s.charAt(0) === "{") {
            var data = JSON.parse(s);
            var streams = data.streams || [];
            var streamObj = streams[0] || {};
            var streamUrl = streamObj.url || streamObj.stream || "";
            if (streamUrl) {
                console.log("Embed\n" + streamUrl);
                return JSON.stringify({
                    url: streamUrl,
                    mimeType: "video/mp4",
                    isEmbed: false,
                    headers: {}
                });
            }
        }
        // Trang player HTML (playkrx18/hydrax...) -> KHÔNG tự phá stream.
        // Trả {} để native giữ nguyên embed isEmbed=true (kèm Custom-Js) và chạy
        // WebView sniffer để bắt m3u8. Trước đây JSON.parse(html) lỗi -> trả blankvd
        // khiến PlayerScreen phát file trắng.
        return "{}";
    } catch (e) {
        console.log("parseEmbedResponse[error]: " + e);
        return "{}";
    }
}








function runjS() {

  // =========================================================================
  // 1. CONFIG JS: Cấu hình linh hoạt
  // =========================================================================
  function configJS() {
    return `
    // ⚙️ GLOBAL CONFIG
    var LOGGER = true; 
    var processedUrls = {};
    var hasDispatchedAny = false;
    var activeWorkerIndex = 0;

    var PLAYER_MODE = "EXO"; // "EXO": Phát qua Native App | "CUSTOM": Nhúng ArtPlayer
    var PROXY_ENABLED = true;
    var VAX_LOCAL_PROXY = true;

    // 👉 BẬT CUSTOM DECODER (SETVIDEO QUYỀN ƯU TIÊN HÀNG ĐẦU)
    var USE_CUSTOM_DECODER = false; 
    var SET_VIDEO_WAIT_MS = 3000; // Thời gian tối đa chờ setVideo xử lý trước khi kích hoạt Fallback Sniffer

    var WORKER_POOL = [
      "https://soft-surf-c11d.alokillgtv.workers.dev",
      "https://soft-water-25b0.alokillgtv02.workers.dev",
      "https://raspy-king-7894.alokillgtv03.workers.dev"
    ];

    var CUSTOM_REFERER = 'https://play.playkrx18.site/';

    // 🚀 REGEX TỔNG QUÁT BẮT LINK MEDIA & API (Đã fix escape \\/hls\\/)
    var STREAM_URL_REGEX = /https?:\\/\\/[^\\s"'<>]*(?:m3u8|mp4|streaming|stream|playlist|embed|sanstream\\.xyz|cdn=|\\/hls\\/|\\?id=)[^\\s"'>]*/i;

    // 🎯 HÀNG ĐỢI (QUEUE) LƯU TẤT CẢ LINK SNIFFER BẮT ĐƯỢC ĐỂ CHỜ FALLBACK
    var snifferQueue = [];
    var setVideoSuccess = false;
    var setVideoTimer = null;

    var ENABLE_FILTER = false; 
    var BLOCKED_DOMAINS = ["ads.example.com", "*.adnetwork.com"];

    var SNIFFER_TIMEOUT_MS = 30000;
    var HTMLRAW = false;
    var ENDEMBED = true; 
    
    activeWorkerIndex = Math.floor(Math.random() * WORKER_POOL.length);

    function bridgeLog(msg) {
      if (!LOGGER) return;
      try {
        var strMsg = String(msg);
        var formattedContent = strMsg;

        var match = strMsg.match(/^(\\S+\\s*\\[[^\\]]+\\]:?)(.*)$/);
        if (match) {
          var header = match[1].trim();
          var body = match[2].trim();
          formattedContent = header + "\\r\\n\\t" + body;
        }

        var logMessage = '[CustomJS][LOG] [SNIFFER LOG] ' + formattedContent;

        if (window.SnifferBridge && typeof window.SnifferBridge.log === 'function') {
          window.SnifferBridge.log(logMessage);
        } else if (typeof console !== 'undefined' && console.log) {
          console.log(logMessage);
        }
      } catch (e) {}
    }

    // Gửi NỘI DUNG m3u8 cho native khi URL HLS không có đuôi .m3u8
    // (vd https://m3u8-play-9str.playkrx18.site/hls/.../token) — native isMedia()
    // sẽ bỏ qua URL này, nên phải đẩy content qua playM3u8Content để sniffer hoàn tất.
    function vaxSendM3u8(mediaUrl) {
      try {
        if (!(window.SnifferBridge && typeof window.SnifferBridge.playM3u8Content === 'function')) return;
        var u = String(mediaUrl || '');
        var low = u.toLowerCase();
        if (low.indexOf('m3u8') === -1 && low.indexOf('/hls/') === -1) return;
        fetch(u).then(function(r){ return r.text(); }).then(function(t){
          if (t && t.indexOf('#EXTM3U') === 0) {
            window.SnifferBridge.playM3u8Content(t, u, JSON.stringify({'Referer': CUSTOM_REFERER, 'Origin': 'https://play.playkrx18.site'}));
          }
        }).catch(function(){});
      } catch (e) {}
    }
    `;
  }

  // =========================================================================
  // 🚀 SETVIDEO JS: Chạy ưu tiên & Đánh dấu trạng thái
  // =========================================================================
  function setVideoJS() {
  return `
  function setVideo(rawUrl, sourceName) {
    try {
      bridgeLog('⏳ [setVideo - ĐANG XỬ LÝ ƯU TIÊN] Nguồn: [' + sourceName + ']');

      var html = document.documentElement ? document.documentElement.outerHTML : '';

      var idvideo = html.match(/videoId[^"']+["']([^"']+)["']/i);
      var urlvideo = html.match(/videoId[\\s\\S]*?(\\/\\?token1=[^"']+)["']/i);
      var linkVD = "";

      // 🛡️ Bắt buộc kiểm tra null trước khi truy cập idvideo[1]
      if (idvideo && idvideo[1] && urlvideo && urlvideo[1]) {
        linkVD = "https://cdn.neuronix.sbs/segment/" + idvideo[1] + urlvideo[1];
        bridgeLog("🎉 Đã tìm ra link video: " + linkVD);
      } else {
        bridgeLog("⚠️ Không tìm thấy regex videoId trong HTML!");
      }

      var decodedUrl = linkVD; 

      if (decodedUrl && typeof decodedUrl === 'string' && decodedUrl.length > 10) {
        setVideoSuccess = true;
        hasDispatchedAny = true;
        if (setVideoTimer) clearTimeout(setVideoTimer);

        bridgeLog('🎉 [setVideo - THÀNH CÔNG]: Đã lấy được link -> ' + decodedUrl);
        dispatchToPlayer(decodedUrl, "setVideo");
        return true;
      } else {
        bridgeLog('⚠️ [setVideo - KHÔNG THỎA MÃN]: Chờ Sniffer Fallback...');
        return false;
      }

    } catch (e) {
      bridgeLog('❌ [setVideo - LỖI XỬ LÝ]: ' + e.message);
      return false;
    }
  }
  `;
}


  // =========================================================================
  // 📡 GET LINK JS: Vừa chạy setVideo vừa Cache link cho Fallback Sniffer
  // =========================================================================
  function getLinkJS() {
    return `
    function getLinkJS(rawUrl, sourceName) {
      try {
        if (!rawUrl || typeof rawUrl !== 'string') return;
        if (hasDispatchedAny) return;
        if (rawUrl.indexOf('blob:') === 0 || rawUrl.indexOf('data:') === 0) return;

        var absoluteUrl = new URL(rawUrl, document.baseURI || window.location.href).href;

        if (STREAM_URL_REGEX && !STREAM_URL_REGEX.test(absoluteUrl)) return; 
        if (processedUrls[absoluteUrl]) return;
        processedUrls[absoluteUrl] = true;

        bridgeLog('🎯 [Sniffer - TÓM ĐƯỢC LINK] Nguồn [' + (sourceName || 'Unknown') + ']: ' + absoluteUrl);

        if (!isDomainAllowed(absoluteUrl)) {
          bridgeLog('🚫 [Sniffer - Bị Filter Domain]: ' + absoluteUrl);
          return; 
        }

        // 1. LƯU LINK VÀO QUEUE ĐỂ PHÒNG KHÍ SETVIDEO THẤT BẠI
        snifferQueue.push({ url: absoluteUrl, source: sourceName });

        // 1b. HLS không đuôi -> gửi kèm NỘI DUNG playlist cho native (sniffer native
        //     bỏ qua URL không có .m3u8; content giúp chốt stream + đúng mime).
        try { vaxSendM3u8(absoluteUrl); } catch (e) {}

        // 2. NẾU BẬT USE_CUSTOM_DECODER -> CHO SETVIDEO CHẠY THỬ TRƯỚC
        if (typeof USE_CUSTOM_DECODER !== 'undefined' && USE_CUSTOM_DECODER && typeof setVideo === 'function') {
          
          var success = setVideo(absoluteUrl, sourceName);
          
          // Nếu setVideo chưa có kết quả thành công, kích hoạt Timer đếm ngược chờ Fallback Sniffer
          if (!success && !setVideoTimer && !setVideoSuccess) {
            bridgeLog('⏱️ [Sniffer]: Bắt đầu hẹn giờ ' + SET_VIDEO_WAIT_MS + 'ms chờ setVideo... Nếu hết giờ sẽ chuyển sang dùng link Sniffer.');
            
            setVideoTimer = setTimeout(function() {
              triggerSnifferFallback();
            }, SET_VIDEO_WAIT_MS);
          }
          return;
        }

        // 3. NẾU KHÔNG BẬT USE_CUSTOM_DECODER -> PHÁT THẲNG
        dispatchToPlayer(absoluteUrl, "DirectSniffer");

      } catch (e) {
        bridgeLog('❌ [getLinkJS - Lỗi]: ' + e.message);
      }
    }

    /**
     * 🔄 HÀM FALLBACK: Gọi khi setVideo hết thời gian chờ mà không gửi được link nào
     */
    function triggerSnifferFallback() {
      if (hasDispatchedAny || setVideoSuccess) return;

      bridgeLog('🔄 [Sniffer Fallback]: setVideo không trả về link! Tiến hành xả hàng đợi Sniffer Queue (' + snifferQueue.length + ' link)...');

      if (snifferQueue.length > 0) {
        var fallbackItem = snifferQueue[0]; // Lấy link đầu tiên tóm được
        bridgeLog('🚀 [Sniffer Fallback]: Lấy link từ Sniffer gửi Player -> ' + fallbackItem.url);
        
        hasDispatchedAny = true;
        dispatchToPlayer(fallbackItem.url, "SnifferFallback (" + fallbackItem.source + ")");
      } else {
        bridgeLog('⚠️ [Sniffer Fallback]: Hàng đợi rỗng, chờ Sniffer tìm thêm...');
      }
    }
    `;
  }

  // =========================================================================
  // 🎨 PLAYER DISPATCHER: Hàm dùng chung để phát qua Native hoặc Custom Player
  // =========================================================================
  function mainJS() {
    return `
    function dispatchToPlayer(mediaUrl, dispatchSource) {
      try {
        hasDispatchedAny = true;
        bridgeLog('🎬 [DISPATCH TO PLAYER] [Nguồn: ' + dispatchSource + '] -> ' + mediaUrl);

        if (PLAYER_MODE === "EXO") {
          var playUrl = VAX_LOCAL_PROXY ? buildVaxLocalUrl(mediaUrl) : (PROXY_ENABLED ? buildProxyUrl(mediaUrl, activeWorkerIndex) : mediaUrl);
          bridgeLog('📱 [DISPATCH EXO NATIVE]: ' + playUrl  + "#.m3u8");

          if (window.SnifferBridge && typeof window.SnifferBridge.onMediaFound === 'function') {
            window.SnifferBridge.onMediaFound(playUrl, JSON.stringify({ 'Referer': CUSTOM_REFERER, 'Origin': 'https://play.playkrx18.site' }));
          } 
          else if (window.SnifferBridge && typeof window.SnifferBridge.playVideo === 'function') {
            window.SnifferBridge.playVideo(playUrl, JSON.stringify({ 'Referer': CUSTOM_REFERER, 'Origin': 'https://play.playkrx18.site' }));
          } 
          else if (window.SnifferBridge && typeof window.SnifferBridge.play === 'function') {
            // Bridge native thực tế chỉ có play(url, headersJson) -> gửi thẳng link media.
            window.SnifferBridge.play(mediaUrl, JSON.stringify({ 'Referer': CUSTOM_REFERER, 'Origin': 'https://play.playkrx18.site' }));
          } 
          else {
            window.location.href = "intent://" + playUrl.replace(/^https?:\\/\\//, '') + "#Intent;scheme=https;type=video/*;end";
          }
        } 
        else {
          bridgeLog('🎨 [DISPATCH CUSTOM ARTPLAYER] Rendering...');
          dispatchMediaStream(mediaUrl);
          SnifferBridge.toast("Đã setup thành công, trình phát có hỗ trợ chuyển server. Bạn hãy sử dụng chúng nếu video không xem được.")
          
        }
      } catch (e) {
        bridgeLog('❌ [dispatchToPlayer - Lỗi]: ' + e.message);
      }
    }

    function beginJS() {
      try {
        bridgeLog('🚀 [beginJS] Khởi chạy Sniffer! Tiến hành gắn Interceptors...');

        // 🛡️ ANTI-REDIRECT SHIELD
        (function blockNavigation() {
          try {
            var noop = function() { bridgeLog('🛡️ [Anti-Redirect] Đã chặn chuyển trang!'); };
            Object.defineProperty(window, 'onbeforeunload', { configurable: false, get: function() { return null; }, set: function() {} });
            if (window.location) { window.location.assign = noop; window.location.replace = noop; }
            window.open = function() { bridgeLog('🛡️ [Anti-Redirect] Đã chặn window.open()!'); return null; };
          } catch (err) {}
        })();

        // ⏱️ TIMER TIMEOUT TOÀN CỤC
        setTimeout(function() {
          if (!hasDispatchedAny) {
            onSnifferFailed();
          }
        }, SNIFFER_TIMEOUT_MS);

        // 📡 INTERCEPT XHR
        if (typeof XMLHttpRequest !== 'undefined') {
          var originalOpen = XMLHttpRequest.prototype.open;
          XMLHttpRequest.prototype.open = function (method, url) {
            try { if (url) getLinkJS(url, 'XHR.' + method); } catch (e) {}
            return originalOpen.apply(this, arguments);
          };
        }

        // 📡 INTERCEPT FETCH
        if (typeof window.fetch === 'function') {
          var originalFetch = window.fetch;
          window.fetch = function (input, init) {
            try {
              var url = (typeof input === 'string') ? input : (input && input.url ? input.url : '');
              if (url) getLinkJS(url, 'Fetch');
            } catch (e) {}
            return originalFetch.apply(this, arguments);
          };
        }

        // 🎬 SCAN DOM ON LOAD
        if (document.readyState === 'complete' || document.readyState === 'interactive') {
          handleMainExecution();
        } else {
          window.addEventListener('load', handleMainExecution);
          setTimeout(handleMainExecution, 800);
        }

      } catch (e) {
        bridgeLog('❌ [beginJS - Lỗi]: ' + e.message);
      }
    }

    function onSnifferFailed() {
      try {
        if (hasDispatchedAny) return;

        // Thử kích hoạt Fallback Sniffer một lần nữa trước khi báo lỗi
        if (snifferQueue.length > 0) {
          triggerSnifferFallback();
          return;
        }

        bridgeLog('⚠️ [onSnifferFailed]: Hết thời gian chờ, cả setVideo và Sniffer đều không tìm thấy link!');
        window.SnifferBridge.play("https://vaxplugin.alokillgtv.workers.dev/blankvd.mp4")
        if (typeof HTMLRAW !== 'undefined' && HTMLRAW) {
          var htmlContent = document.documentElement ? document.documentElement.outerHTML : document.body.innerHTML;
          bridgeLog('[In Raw HTML]: ' + htmlContent + '...');
          
          if (ENDEMBED && window.SnifferBridge && typeof window.SnifferBridge.toast === 'function') {
            window.SnifferBridge.toast("Không tìm thấy link media. Thử lại sau nhé!");
          }
        }

        if (window.SnifferBridge && typeof window.SnifferBridge.onFailed === 'function') {
          window.SnifferBridge.onFailed("NOT_FOUND");
        }
      } catch (e) {
        bridgeLog('❌ [onSnifferFailed - Lỗi]: ' + e.message);
      }
    }

    function isDomainAllowed(url) {
      try {
        if (!ENABLE_FILTER) return true;
        var parsedUrl = new URL(url);
        var hostname = parsedUrl.hostname.toLowerCase();

        if (BLOCKED_DOMAINS && BLOCKED_DOMAINS.length > 0) {
          for (var i = 0; i < BLOCKED_DOMAINS.length; i++) {
            var blockPattern = BLOCKED_DOMAINS[i].toLowerCase().trim();
            if (hostname.indexOf(blockPattern.replace('*', '')) !== -1) return false;
          }
        }
        return true;
      } catch (e) {
        return true;
      }
    }

    function buildVaxLocalUrl(targetUrl) {
      var payload = { url: targetUrl, headers: { 'Referer': CUSTOM_REFERER, 'Origin': 'https://play.playkrx18.site', 'User-Agent': navigator.userAgent || '' }, fallback: true };
      var json = JSON.stringify(payload);
      var b64 = btoa(unescape(encodeURIComponent(json))).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
      return 'https://vax.local/px?d=' + b64;
    }

    function buildProxyUrl(targetUrl, workerIdx) {
      try {
        if (VAX_LOCAL_PROXY) {
          return 'https://vax.local/fetch?url=' + encodeURIComponent(targetUrl) + '&referer=' + encodeURIComponent(CUSTOM_REFERER);
        }
        if (!PROXY_ENABLED || !WORKER_POOL || WORKER_POOL.length === 0) return targetUrl;
        var selectedWorker = WORKER_POOL[workerIdx % WORKER_POOL.length];
        return selectedWorker + "?url=" + encodeURIComponent(targetUrl) + "&referer=" + encodeURIComponent(CUSTOM_REFERER);
      } catch (e) {
        return targetUrl;
      }
    }

    function dispatchMediaStream(rawStreamUrl) {
      try {
        var playUrl = PROXY_ENABLED ? buildProxyUrl(rawStreamUrl, activeWorkerIndex) : rawStreamUrl;
        bridgeLog('🎨 [dispatchMediaStream]: Tải CDN ArtPlayer cho link -> ' + playUrl);
        loadAndRenderArtPlayer(playUrl, rawStreamUrl);
      } catch (e) {
        bridgeLog('❌ [dispatchMediaStream - Lỗi]: ' + e.message);
      }
    }

    function loadAndRenderArtPlayer(initialPlayUrl, rawStreamUrl) {
      try {
        if (!document.getElementById('artplayer-css')) {
          var linkCss = document.createElement('link');
          linkCss.id = 'artplayer-css';
          linkCss.rel = 'stylesheet';
          linkCss.href = 'https://cdn.jsdelivr.net/npm/artplayer/dist/artplayer.css';
          document.head.appendChild(linkCss);
        }

        var loadedCount = 0;
        function checkLoaded() {
          loadedCount++;
          if (loadedCount >= 2) renderArtPlayer(initialPlayUrl, rawStreamUrl);
        }

        if (typeof Hls === 'undefined') {
          var scriptHls = document.createElement('script');
          scriptHls.src = 'https://cdn.jsdelivr.net/npm/hls.js@latest';
          scriptHls.onload = checkLoaded;
          document.head.appendChild(scriptHls);
        } else {
          checkLoaded();
        }

        if (typeof Artplayer === 'undefined') {
          var scriptArt = document.createElement('script');
          scriptArt.src = 'https://cdn.jsdelivr.net/npm/artplayer/dist/artplayer.js';
          scriptArt.onload = checkLoaded;
          document.head.appendChild(scriptArt);
        } else {
          checkLoaded();
        }
      } catch (e) {
        bridgeLog('❌ [loadAndRenderArtPlayer - Lỗi]: ' + e.message);
      }
    }

function renderArtPlayer(playUrl, rawStreamUrl) {
  try {
    bridgeLog('🚀 [renderArtPlayer]: Tạo Giao diện ArtPlayer Fullscreen đầy đủ tính năng...');

    document.body.innerHTML = '';
    var style = document.createElement('style');
    style.innerHTML = 'html, body { width: 100vw !important; height: 100vh !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important; background-color: #000 !important; } #artplayer-container { width: 100vw !important; height: 100vh !important; position: fixed !important; top: 0 !important; left: 0 !important; z-index: 999999 !important; }';
    document.head.appendChild(style);

    var container = document.createElement('div');
    container.id = 'artplayer-container';
    document.body.appendChild(container);

    // 🎯 1. NHẬN DIỆN M3U8 THÔNG MINH
    var lowerPlayUrl = (playUrl || '').toLowerCase();
    var lowerRawUrl = (rawStreamUrl || '').toLowerCase();
    
    var isProxyLink = PROXY_ENABLED && WORKER_POOL.some(function(worker) {
      return lowerPlayUrl.indexOf(worker.toLowerCase()) !== -1;
    });

    var isM3U8 = lowerRawUrl.indexOf('.m3u8') !== -1 || 
                 lowerPlayUrl.indexOf('.m3u8') !== -1 || 
                 lowerPlayUrl.indexOf('%2fm3u8') !== -1 ||
                 isProxyLink;

    // 🎯 2. BẢNG CÀI ĐẶT BÁNH RĂNG (SETTINGS) ĐẦY ĐỦ
    var customSettings = [];

    // Tùy chọn Server Proxy
    if (PROXY_ENABLED && WORKER_POOL && WORKER_POOL.length > 0) {
      customSettings.push({
        html: 'Server Proxy',
        tooltip: 'Server ' + (activeWorkerIndex + 1),
        selector: WORKER_POOL.map(function(workerUrl, idx) {
          return {
            default: idx === activeWorkerIndex,
            html: 'Server ' + (idx + 1) + (idx === activeWorkerIndex ? ' (Đang chọn)' : ''),
            url: workerUrl,
            index: idx
          };
        }),
        onSelect: function (item) {
          bridgeLog('🔄 [ArtPlayer]: Chuyển sang ' + item.html);
          activeWorkerIndex = item.index;
          var newPlayUrl = buildProxyUrl(rawStreamUrl, activeWorkerIndex);
          window.art.switchUrl(newPlayUrl);
          return item.html;
        }
      });
    }

    // Tùy chọn Tỉ lệ khung hình (Aspect Ratio)
    customSettings.push({
      html: 'Tỉ lệ màn hình',
      tooltip: 'Mặc định',
      selector: [
        { default: true, html: 'Mặc định', value: 'default' },
        { html: '16:9', value: '16:9' },
        { html: '4:3', value: '4:3' },
        { html: 'Phủ kín (Crop)', value: 'cover' }
      ],
      onSelect: function (item) {
        window.art.aspectRatio = item.value;
        return item.html;
      }
    });

    // 🎯 3. KHỞI TẠO ARTPLAYER VỚI ĐẦY ĐỦ CONTROL & TÙY CHỌN
    window.art = new Artplayer({
      container: '#artplayer-container',
      url: playUrl,
      type: isM3U8 ? 'm3u8' : 'mp4',
      autoplay: true,
      volume: 0.8,
      isLive: false,
      
      // 🕹️ BẬT ĐẦY ĐỦ CÁC NÚT ĐIỀU KHIỂN NATIVE
      setting: true,         // Bánh răng cài đặt
      playbackRate: true,    // Nút tua nhanh / tốc độ phát (0.5x, 0.75x, 1.0x, 1.25x, 1.5x, 2.0x)
      aspectRatio: true,     // Chỉnh tỉ lệ khung hình
      fullscreen: true,      // Nút Toàn màn hình
      fullscreenWeb: true,   // Nút Fullscreen trình duyệt
      pip: true,             // Nút Bật Hình trong hình (Picture-in-Picture)
      autoOrientation: true, // Tự xoay màn hình điện thoại
      airplay: true,         // Nút Airplay
      screenshot: true,      // Nút Chụp ảnh màn hình
      theme: '#23ade5',       // Màu chủ đạo giao diện player
      
      // Gắn danh sách Cài đặt mở rộng vào Bánh Răng
      settings: customSettings,

      // 🛠️ TỐI ƯU HLS.JS ĐỂ TUA KHÔNG BỊ TRỮ/KẸT VIDEO
      customType: {
        m3u8: function (video, url, art) {
          if (Hls.isSupported()) {
            if (art.hls) art.hls.destroy();
            var hls = new Hls({
              enableWorker: true,
              lowLatencyMode: false,
              backBufferLength: 90,
              maxBufferLength: 30, // Giới hạn bộ nhớ đệm để tua mượt hơn
              maxMaxBufferLength: 600,
              enableCEA708Captions: false
            });

            hls.loadSource(url);
            hls.attachMedia(video);
            art.hls = hls;

            // Xử lý sự kiện tua video (seek) để tránh giật lag
            art.on('seek', function (time) {
              if (art.hls) {
                bridgeLog('⏩ [ArtPlayer]: Đang tua đến ' + time + 's');
              }
            });

            art.on('destroy', function () {
              if (art.hls) art.hls.destroy();
            });
          } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
            video.src = url;
          }
        }
      }
    });

    window.art.on('ready', function() {
      bridgeLog('🎉 [ArtPlayer]: Trình phát sẵn sàng đầy đủ tính năng!');
      window.art.play().catch(function() {
        window.art.muted = true;
        window.art.play();
      });
    });

  } catch (e) {
    bridgeLog('❌ [renderArtPlayer - Lỗi]: ' + e.message);
  }
}


    function scanVideoElements() {
      if (hasDispatchedAny) return;
      try {
        var videos = document.getElementsByTagName('video');
        for (var i = 0; i < videos.length; i++) {
          if (hasDispatchedAny) break;
          var v = videos[i];
          if (v.currentSrc) getLinkJS(v.currentSrc, 'HTMLVideoElement.currentSrc');
          if (v.src) getLinkJS(v.src, 'HTMLVideoElement.src');
        }
      } catch (e) {}
    }

function handleMainExecution() {
  try { 
    // 🚀 ƯU TIÊN 1: Ép setVideo chạy ngay lập tức khi vào trang
    if (typeof USE_CUSTOM_DECODER !== 'undefined' && USE_CUSTOM_DECODER && typeof setVideo === 'function' && !hasDispatchedAny) {
      bridgeLog('⚡ [handleMainExecution]: Ép setVideo chạy ưu tiên ngay khi tải trang...');
      var success = setVideo(window.location.href, 'DirectDOM');
      if (success) return; // Nếu thành công thì dừng luôn, không cần quét gì nữa
    }

    // 🎯 ƯU TIÊN 2: Quét tag <video>
    scanVideoElements(); 
  } catch (e) {
    bridgeLog('❌ [handleMainExecution - Lỗi]: ' + e.message);
  }
}

    `;
  }

  // =========================================================================
  // KẾT NỐI TOÀN BỘ SCRIPT
  // =========================================================================
  return `
(function initEnhancedVideoSniffer() {
  if (window.__SNIFFER_INITIALIZED__) return;
  window.__SNIFFER_INITIALIZED__ = true;

  try {
    ${configJS()}
    ${setVideoJS()}
    ${getLinkJS()}
    ${mainJS()}

    beginJS();

  } catch (globalErr) {
    if (typeof bridgeLog === 'function') {
      bridgeLog('❌ [initEnhancedVideoSniffer - Lỗi Toàn Cục]: ' + globalErr.message);
    }
  }
})();
  `;
}



function parseCategoriesResponse(apiResponseJson) {
    var listurl = getLISTmenu();
    var menulist = buildMenu(listurl);
    return JSON.stringify(menulist);
}

function parseCountriesResponse(html) { return "[]"; }
function parseYearsResponse(html) { return "[]"; }

function getLISTmenu() {
    return `
/genre/korea/@@Korea
/genre/australia/@@Australia
/genre/belgium/@@Belgium
/genre/canada/@@Canada
/genre/china/@@China
/genre/denmark/@@Denmark
/genre/france/@@France
/genre/germany/@@Germany
/genre/indonesia/@@Indonesia
/genre/india/@@India
/genre/italy/@@Italy
/genre/japan/@@Japan
/genre/netherlands/@@Netherlands
/genre/philippines/@@Philippines
/genre/poland/@@Poland
/genre/russia/@@Russia
/genre/singapore/@@Singapore
/genre/spain/@@Spain
/genre/switzerland/@@Switzerland
/genre/taiwan/@@Taiwan
/genre/thailand/@@Thailand
`;
}

function buildMenu(listurl) {
    let menulist = [];
    if (!listurl) return menulist;
    
    let lines = listurl.split('\n');
    for (let i = 0; i < lines.length; i++) {
        let line = lines[i].trim();
        if (!line || line.indexOf('@@') === -1) continue;
        
        let parts = line.split('@@');
        let link = parts[0] ? parts[0].trim() : "";
        let name = parts[1] ? parts[1].trim() : "";
        let check = parts[2] ? parts[2].trim() : undefined;
        
        if (!link || !name) continue;
        
        let item = {};
        if (check === "false") {
            item = { "slug": link, "title": name, "type": "Horizontal" };
        } else if (check === "true") {
            item = { "slug": link, "title": name, "type": "Grid" };
        } else {
            item = { "slug": link, "name": name };
        }
        menulist.push(item);
    }
    return menulist;
}


BASE64 = {
  encode: function (str) {
    try {
      if (!str) return "";

      // 1. Encode String ra mảng UTF-8 Bytes trước
      var utf8Bytes = [];
      for (var i = 0; i < str.length; i++) {
        var code = str.charCodeAt(i);
        if (code < 128) {
          utf8Bytes.push(code);
        } else if (code < 2048) {
          utf8Bytes.push((code >> 6) | 192, (code & 63) | 128);
        } else if (
          (code & 0xfc00) === 0xd800 &&
          i + 1 < str.length &&
          (str.charCodeAt(i + 1) & 0xfc00) === 0xdc00
        ) {
          // Ký tự Surrogate Pair
          code =
            0x10000 + ((code & 0x03ff) << 10) + (str.charCodeAt(++i) & 0x03ff);
          utf8Bytes.push(
            (code >> 18) | 240,
            ((code >> 12) & 63) | 128,
            ((code >> 6) & 63) | 128,
            (code & 63) | 128
          );
        } else {
          utf8Bytes.push(
            (code >> 12) | 224,
            ((code >> 6) & 63) | 128,
            (code & 63) | 128
          );
        }
      }

      // 2. Chuyển mảng UTF-8 Bytes thành chuỗi Base64
      var chars =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
      var encoded = "";
      var byte1, byte2, byte3;
      var b1, b2, b3, b4;

      for (var j = 0; j < utf8Bytes.length; j += 3) {
        byte1 = utf8Bytes[j];
        byte2 = j + 1 < utf8Bytes.length ? utf8Bytes[j + 1] : NaN;
        byte3 = j + 2 < utf8Bytes.length ? utf8Bytes[j + 2] : NaN;

        b1 = byte1 >> 2;
        b2 = ((byte1 & 3) << 4) | (isNaN(byte2) ? 0 : byte2 >> 4);
        b3 = isNaN(byte2)
          ? 64
          : ((byte2 & 15) << 2) | (isNaN(byte3) ? 0 : byte3 >> 6);
        b4 = isNaN(byte3) ? 64 : byte3 & 63;

        encoded +=
          chars.charAt(b1) +
          chars.charAt(b2) +
          chars.charAt(b3) +
          chars.charAt(b4);
      }

      return encoded;
    } catch (e) {
      console.log("[BASE64.encode Error]:", e.message || e);
      return "";
    }
  },

  decode: function (base64String) {
    try {
      if (!base64String) return "";

      // 1. Dọn dẹp chuỗi & xử lý nếu URL-encoded (ví dụ: %2B, %2F)
      var str = decodeURIComponent(base64String.trim());

      // Chuyển URL-safe base64 về base64 chuẩn
      str = str.replace(/-/g, "+").replace(/_/g, "/");

      // Bảng ký tự Base64
      var chars =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
      var output = [];
      var buffer = 0,
        bits = 0;

      // 2. Decode Base64 thành Mảng Byte
      for (var i = 0; i < str.length; i++) {
        var char = str.charAt(i);
        if (char === "=") break; // Bỏ qua padding
        var index = chars.indexOf(char);
        if (index === -1) continue; // Bỏ qua ký tự không hợp lệ

        buffer = (buffer << 6) | index;
        bits += 6;

        if (bits >= 8) {
          bits -= 8;
          output.push((buffer >> bits) & 0xff);
        }
      }

      // 3. Decode UTF-8 từ mảng Byte ra String
      var result = "";
      var j = 0;
      while (j < output.length) {
        var c = output[j++];
        if (c < 128) {
          result += String.fromCharCode(c);
        } else if (c > 191 && c < 224) {
          var c2 = output[j++];
          result += String.fromCharCode(((c & 31) << 6) | (c2 & 63));
        } else if (c > 223 && c < 240) {
          var c2 = output[j++];
          var c3 = output[j++];
          result += String.fromCharCode(
            ((c & 15) << 12) | ((c2 & 63) << 6) | (c3 & 63)
          );
        } else if (c >= 240) {
          var c2 = output[j++];
          var c3 = output[j++];
          var c4 = output[j++];
          var u =
            (((c & 7) << 18) | ((c2 & 63) << 12) | ((c3 & 63) << 6) | (c4 & 63)) -
            0x10000;
          result += String.fromCharCode(0xd800 + (u >> 10), 0xdc00 + (u & 0x3ff));
        }
      }

      return result;
    } catch (e) {
      console.log("[BASE64.decode Error]:", e.message || e);
      return "";
    }
  }
};
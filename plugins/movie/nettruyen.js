BASEURL = "https://nettruyen.gg";
var popup_html = "";
// https://raw.githubusercontent.com/alokillgtv03/vaxplugins/main/img/phimchill.ico
function getManifest() {
  try{
    return JSON.stringify({
      "id": "nettruyen",
      "name": "Nettruyen [MANGA]",
      "version": "2.2",
      "author": "Alokillgtv",
      "info": "",
      "imageReferer": "https://nettruyen.gg/",
      "headers": {
        "referer": "https://nettruyen.gg/",
        "origin": "https://nettruyen.gg",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
      },
      "baseUrl": BASEURL,
      "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/nettruyen.png",
      "isEnabled": true,
      "isAdult": false,
      "adblock": false,
      "orientation": "auto",
      "type": "MANGA",
      "subtitleCat": false
    });
  }
  catch(e){
    // VERTICAL
    return JSON.stringify({
      "id": "loiapp",
      "name": "Plugin bị lỗi cài đặt",
      "version": "2.0",
      "info": "Plugin đang bị lỗi: \n" + e,
      "baseUrl": "http://vkey.vn/",
      "iconUrl": "https://raw.githubusercontent.com/alokillgtv03/vaxplugins/main/img/novahd.png",
      "isEnabled": true,
      "type": "MOVIE",
      "playerType": "exoplayer"
     });
  }
}
/*
if (typeof httpRequest === "function") {
  var res = httpRequest("https://vaxplugin.alokillgtv.workers.dev/jsonStore/domain.json?debug=9780752&time=2323", {method: "POST"});
  if (res && res.isSuccessful) {
    var resobj = JSON.parse(res.body);
    BASEURL = resobj[iddomain].new;   
  } else {
    BASEURL = "https://vkey.vn/" + iddomain;
  }
} else {
  BASEURL = "https://vkey.vn/" + iddomain;
}
*/

BASELINK = "https://nettruyen.alokillgtv02.workers.dev";
BASELINK = "https://nettruyen.gg";
console.log("BASEURL " + BASEURL);



// ===== HÀM MENU LIST BEGIN ======

function getparam(url, param) {
  var escapedparam = param.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  var regex = new RegExp('[?&]' + escapedparam + '=([^&#]*)');
  var match = url.match(regex);
  
  if (match) {
    return decodeURIComponent(match[1]);
  }
  
  return null;
}
// Tạo List phim ở menu Home
function getHomeSections() {

      return JSON.stringify([
          {"slug": "/tim-truyen?status=2&sort=30","title": "Truyện Đã Full","type": "Horizontal"},
          {"slug": "/tim-truyen?trangmoi=1","title": "Truyện Mới","type": "Grid"}
      ]);
  }
  
  // Hàm khởi tạo thẻ chủ đề
function getLISTmenu() {
    try{
      return `[{
    "link": "/tim-truyen",
    "name": "Tất cả"
}, {
    "link": "/tim-truyen/action-95",
    "name": "Action"
}, {
    "link": "/tim-truyen/adventure",
    "name": "Adventure"
}, {
    "link": "/tim-truyen/anime",
    "name": "Anime"
}, {
    "link": "/tim-truyen/chuyen-sinh-2130",
    "name": "Chuyển Sinh"
}, {
    "link": "/tim-truyen/comedy-99",
    "name": "Comedy"
}, {
    "link": "/tim-truyen/comic",
    "name": "Comic"
}, {
    "link": "/tim-truyen/cooking",
    "name": "Cooking"
}, {
    "link": "/tim-truyen/co-dai-207",
    "name": "Cổ Đại"
}, {
    "link": "/tim-truyen/doujinshi",
    "name": "Doujinshi"
}, {
    "link": "/tim-truyen/drama-103",
    "name": "Drama"
}, {
    "link": "/tim-truyen/dam-my",
    "name": "Đam Mỹ"
}, {
    "link": "/tim-truyen/fantasy-105",
    "name": "Fantasy"
}, {
    "link": "/tim-truyen/gender-bender",
    "name": "Gender Bender"
}]`;
    } catch(e){
      log("getLISTmenu[err]:\n " + e);
      return `[
        {"link":"/","name":"Đang lỗi getLISTmenu()"},
      ]`;
    }
  }
 // getHomeSections(), getLISTmenu()
// ===== HÀM MENU LIST END ======

// ===== HÀM TẠO URL BEGIN ======

function getUrlList(slug, filtersJson) {
    var paramPage = "page=";
    var charparam = true; // Flag bật/tắt ghép dấu (? hoặc &)
    try {
        if (slug && slug.indexOf("http") > -1) {
            return slug;
        }
        var page = 1;
        var path = slug || "";
        if (filtersJson) {
            var fixedJson2 = filtersJson
                .replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":').replace(/:,/g, ':');
            try {
                var filters = JSON.parse(fixedJson2);
                page = parseInt(filters.page) || 1;

                if (filters.category) {
                    if (Array.isArray(filters.category) && filters.category.length > 0) {
                        path = filters.category[0].slug;
                    } else if (typeof filters.category === 'string') {
                        path = filters.category;
                    }
                }
            } catch (e) { log("getUrlList():\n" + e) }
        }
        var resultUrl = BASELINK;
        if (path) {
            resultUrl += (path.indexOf("/") === 0 ? "" : "/") + path;
        }

        if (page > 0 && resultUrl.indexOf("page=") === -1) {
            // Chỉ khi charparam = true MỚI tiến hành ghép ? hoặc &
            if (charparam === true) {
                var prefix = resultUrl.indexOf("?") > -1 ? "&" : "?";
                resultUrl += prefix + paramPage + page;
            } else {
                // Khi charparam = false: Ghép trực tiếp không có ? hay &
                resultUrl += paramPage + page;
            }
        }
        var finalUrl = resultUrl.replace(/([^:]\/)\/+/g, "$1");
        return finalUrl;
    } catch (e) {
        log("getUrlList[err]:\n " + e);
        return BASEURL;
    }
}
 
function getUrlSearch(keyword, filtersJson) {
      var paramSearch = "/tim-truyen?keyword=";
      var charsearch = ""
      var paramPage = "&page=";
      try {
          var page = 1;
          if (filtersJson) {
              var fixedJson = filtersJson
                  .replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":').replace(/:,/g, ':');
              try {
                  var filters = JSON.parse(fixedJson);
                  page = parseInt(filters.page) || 1;
              } catch (e) {log("getUrlList():\n" + e)}
          }
          var encodedKeyword = encodeURIComponent(keyword || "");
          
          var resultUrl = BASELINK + paramSearch + encodedKeyword +  paramPage + page;
  
          var finalUrl = resultUrl.replace(/([^:]\/)\/+/g, "$1");
          
          log("getUrlSearch[url]: \n" + finalUrl);
          return finalUrl;
  
      } catch (e) {
          log("getUrlSearch[err]:\n " + e);
          return BASEURL;
      }
  }
 // getUrlList, getUrlSearch
// http://vkey.vn/animevv
// /quoc-gia/M%E1%BB%B9
// /top
//filtersJson = "{page:5}"
//getUrlList("/top", filtersJson)
//getUrlSearch("girl", filtersJson)
// ===== HÀM TẠO URL END ======

// ===== HÀM TẠO KHỐI LIST PHIM BEGIN ======
function formatToCompactNumber(text) {
  // Regex bắt các chuỗi số có phân tách (.,) hoặc số liền từ 4 chữ số trở lên
  const regex = /(\d{1,3}(?:[.,]\d{3})+|\d{4,})/g;

  return text.replace(regex, (match) => {
    // Lấy dấu phân tách gốc (nếu có)
    const separator = match.includes(',') ? ',' : (match.includes('.') ? '.' : '');
    
    // Xóa bỏ tất cả dấu chấm/phẩy để lấy số thuần túy
    const cleanNum = match.replace(/[.,]/g, '');
    const len = cleanNum.length;

    // Hàng triệu (>= 7 chữ số) -> 3.801 Tr
    if (len >= 7) {
      const p1 = cleanNum.slice(0, len - 6);
      const p2 = cleanNum.slice(len - 6, len - 3);
      return `${p1}${separator}${p2} Tr`;
    }

    // Hàng nghìn (4 đến 6 chữ số) -> 82K
    if (len >= 4) {
      const kVal = cleanNum.slice(0, len - 3);
      return `${kVal}K`;
    }

    return match;
  });
}


function parseRelativeToYear(timeStr) {
  const match = timeStr.match(/^(\d+)\s*(năm|tháng|tuần|ngày|giờ|phút)\s*trước$/i);
  if (!match) return null;

  const value = parseInt(match[1], 10);
  const unit = match[2].toLowerCase();
  
  const now = new Date();

  switch (unit) {
    case 'năm':
      now.setFullYear(now.getFullYear() - value);
      break;
    case 'tháng':
      now.setMonth(now.getMonth() - value);
      break;
    case 'tuần':
      now.setDate(now.getDate() - (value * 7));
      break;
    case 'ngày':
      now.setDate(now.getDate() - value);
      break;
    case 'giờ':
      now.setHours(now.getHours() - value);
      break;
    case 'phút':
      now.setMinutes(now.getMinutes() - value);
      break;
  }

  return now.getFullYear();
}

function parseListResponse(html, url) {
    try {
        var $doc = _$(html)
        var items = [];
        $doc.find(".item").each(function() {
            var id = this.find("a").attr("href");
            var title = this.find("h3 a").text();
            var linksrc = this.find("img").attr("data-original");
            var poster = linksrc;
            var background = poster;
            // https://nettruyen.gg/assets/images/thumb-default.jpg
            var split = this.find(".pull-left").text().split(/\s+/);
            var quality = "";
            var year = parseRelativeToYear(this.find(".time").text());
            var episode_current = "";
            if (split && split[0] && split[2]) {
                quality = "👁️ " + "(" + formatToCompactNumber(split[0]) + ")";
                episode_current = "❤️ " + "(" + formatToCompactNumber(split[2]) + ")";
            }

            var lang = this.find(".time").text();
            if (title.length > 1 && poster.length > 5) {
                items.push({
                    "id": id || "",
                    "title": title || "",
                    "quality": quality || "",
                    "episode_current": episode_current || "",
                    "posterUrl": poster || "",
                    "backdropUrl": background || "",
                    "year": year || "",
                    "lang": lang || ""
                });
            }
        })
        //console.log("List item ["+$url+"]: \n" + JSON.stringify(items))
        var $return = JSON.stringify({
            "items": items,
            "pagination": {
                "currentPage": 1,
                "totalPages": 9999
            }
        });
       // console.log("Return List:\n" + $return)
        return $return
    } catch (e) {
        log("parseListResponse[err]:\n " + e);
        return JSON.stringify({
            "items": [{
                "id": url || "error_url",
                "title": "Lỗi: " + e,
                "posterUrl": "",
                "backdropUrl": ""
            }],
            "pagination": {
                "currentPage": 1,
                "totalPages": 1
            }
        });
    }
}
//html = sourceHTML;
//$data = parseJSDataIsolated(script);
// ===== HÀM TẠO KHỐI LIST PHIM END ======
function parseValue(item) {
    // Lấy chuỗi name từ item (xử lý được cả khi truyền Object {name: ...} hoặc chuỗi)
    const str = typeof item === 'object' && item !== null ? String(item.name || '') : String(item);

    // Tìm tất cả các chuỗi số
    const matches = str.match(/\d+/g);

    // Nếu không chứa số
    if (!matches) {
        return {
            hasNum: false,
            mainNum: 0,
            subNum: 0,
            rawName: str
        };
    }

    return {
        hasNum: true,
        mainNum: Number(matches[0]) || 0,
        subNum: Number(matches[1]) || 0,
        rawName: str
    };
}
// ===== HÀM TẠO KHỐI CHI TIẾT PHIM BEGIN ======
function parseMovieDetail(html, url) {
    log("parseMovieDetail[url]: \n" + url);
    try {
        var $doc = _$(html);
        var id = url;

        // -- Lấy thông tin phim theo cách của server cũ --
        var posterUrl = $doc.find(".detail-info .image-thumb").attr("src");
        var backdropUrl = posterUrl;
        var title = $doc.find("h1").text();
        var originName = $doc.find(".other-name").text();
        var description = $doc.find(".list-title:content('Nội|dung|truyện')").next().find("div:first").text();
        var director = $doc.find(".author p:last").text();
        var casts = "";
        var duration = "";
        var status = $doc.find(".status p:last").text();
        var episode_current = $doc.find("#chapter_list a:first").text();
        var year = "";
        var quality = "";
        var rating = "";
        var country = "";
        var lang = "";
        var extra = "";

        // -- Lấy thể loại (category) --
        var merge = [];
        $doc.find(".kind").find("a").each(function() {
            merge.push("[" + this.text() + "](" + this.attr("href") + ")");
        });
        var category = merge.join(", ");

        // ========== PHẦN XỬ LÝ CHAPTER (đồng bộ với code mới) ==========
        var list_array = [];
        // Lấy tất cả link chapter (sử dụng selector giống code mới, hoặc #chapter_list li a nếu phù hợp)
        // Ở đây tôi dùng #chapter_list li a để tương thích với server cũ
       
          $doc.find("#chapter_list a").each(function() {
            var href = this.attr("href") || "";
            var name = this.text().trim();
            if (!href || href.indexOf("javascript:") === 0) return;
            var full = href.indexOf("http") === 0 ? href
              : (href.indexOf("/") === 0 ? BASEURL + href : BASEURL + "/" + href);
            if (!name) return;
            list_array.push({ url: full, name: name });
          });
          // Fallback cho trang không render sẵn danh sách href.
          if (list_array.length === 0) {
            var match = $doc.find("#chapter_list a:first").attr("href") || "";
            var maxChapter = match.replace(/.*chuong-(\d+)/, "$1");
            var count = parseInt(maxChapter, 10) || 0;
            for (var $k = 0; $k < count; $k++) {
              var number = $k + 1;
              list_array.push({
                url: url.replace(/\.html$/, "") + "/chuong-" + number,
                name: "Chương " + number
              });
            }
          }
          // Nettruyen chỉ render một phần chapter ở trang chi tiết (lazy load).
          // Nếu số chapter lớn hơn nhiều so với danh sách đã có, bù các chương số còn thiếu.
          if (list_array.length > 0) {
            var maxNum = 0;
            for (var mi = 0; mi < list_array.length; mi++) {
              var mh = (list_array[mi].url || "").match(/chuong-(\d+)/i);
              var mn = (list_array[mi].name || "").match(/(?:chương|chapter|chap|trang)\s*(\d+)/i);
              var mv = parseInt(mh ? mh[1] : (mn ? mn[1] : "0"), 10) || 0;
              if (mv > maxNum) maxNum = mv;
            }
            if (maxNum > list_array.length + 5 && maxNum <= 50000) {
              var tpl = null;
              for (var ti = 0; ti < list_array.length; ti++) {
                var tu = list_array[ti].url || "";
                // Chỉ bù khi URL đúng dạng .../chuong-<số>[.html]; tránh URL có id/slug riêng.
                if (/chuong-\d+(?:\.html)?\/?(?:[?#].*)?$/i.test(tu)) { tpl = tu; break; }
              }
              if (tpl) {
                var haveNum = {};
                for (var hi = 0; hi < list_array.length; hi++) {
                  var hm = (list_array[hi].url || "").match(/chuong-(\d+)/i);
                  var hn = (list_array[hi].name || "").match(/(?:chương|chapter|chap|trang)\s*(\d+)/i);
                  if (hm) haveNum[parseInt(hm[1], 10)] = true;
                  else if (hn) haveNum[parseInt(hn[1], 10)] = true;
                }
                for (var ni = 1; ni <= maxNum; ni++) {
                  if (haveNum[ni]) continue;
                  list_array.push({
                    url: tpl.replace(/chuong-\d+/i, "chuong-" + ni),
                    name: "Chương " + ni
                  });
                }
              }
            }
          }

        // Sắp xếp chapter theo số (dùng parseValue)
        list_array.sort((a, b) => {
            const valA = parseValue(a);
            const valB = parseValue(b);

            if (!valA.hasNum && !valB.hasNum) {
                return valA.rawName.localeCompare(valB.rawName);
            }
            if (!valA.hasNum) return -1;
            if (!valB.hasNum) return 1;

            if (valA.mainNum !== valB.mainNum) {
                return valA.mainNum - valB.mainNum;
            }
            return valA.subNum - valB.subNum;
        });

        // Mã hóa danh sách chapter thành base64 và gửi POST lên worker
        var list_encode = BASE64.encode(JSON.stringify(list_array));
        var slug = encodeURIComponent(url.replace(".html", "").replace("/truyen/", "/doc-truyen/"));
/*
      
        var res = httpRequest(
            "https://manga.alokillgtv.workers.dev/?postslug=true&slug=" + slug,
            {
                method: "POST",
                headers: {
                    "Content-Type": "text/plain"
                },
                body: list_encode
            }
        );
        if (res.isSuccessful) {
            console.log("Đã lưu thành công, response:", res.body);
        } else {
            console.error("Lỗi khi lưu:", res.status, res.body);
        }
*/
        // Tạo servers và episodes theo format mới
        var servers = [];
        var episodes = [];
       // giữ nguyên như code mới
        var maxchapter = list_array.length;
        var namechapter = encodeURIComponent(title);
        var target = "all"; // giữ nguyên target
        var element = encodeURIComponent("img");
        // Sử dụng BASELINK (có sẵn trong môi trường) để làm domain
        var domain = encodeURIComponent(BASELINK);
        var logger = "";
        if(logger){
          logger = "&console=true"
        }
        for (var $j = 0; $j < maxchapter; $j++) {
            var startchapter = $j;
            var linkStream = `https://manga.alokillgtv.workers.dev/?target=${target}&namechapter=${namechapter}&maxchapter=${maxchapter}&slug=${slug}&startchapter=${startchapter}&domain=${domain}&element=${element}${logger}&status=false`;
            var numberpg = $j;
            var namepg = list_array[$j].name;
            episodes.push({
                id: list_array[$j].url,
                name: namepg,
                slug: "chuong-" + numberpg
            });
        }
        servers.push({
            name: "Đọc Truyện",
            episodes: episodes
        });

        // ========== KẾT THÚC PHẦN CHAPTER ==========

        // Trả về JSON chuẩn
        var $return = JSON.stringify({
            id: url || "",
            title: title || "",
            originName: originName || "",
            posterUrl: posterUrl || "",
            backdropUrl: backdropUrl || "",
            description: description || "",
            quality: quality || "",
            year: year || "",
            rating: rating || "",
            status: status || "",
            category: category || "",
            episode_current: episode_current || "",
            servers: servers || "",
            duration: duration || "",
            casts: casts || "",
            director: director || "",
            country: country || "",
            lang: lang || "",
            extra: extra || "",
            datasend: list_encode
        });
        return $return;
    } catch (e) {
        log("parseMovieDetail[err]:\n " + e);
        return JSON.stringify({
            id: "error",
            title: "error",
            description: url + "\n" + e,
            servers: []
        });
    }
}
//var url = "https://novahd.cc/api/show/1413"
//var url = "http://vkey.vn/novahd/api/show/1413"
// https://novahd.cc/api/shows/1413
//var html = sourceHTML;
//JSON.parse(parseMovieDetail(sourceHTML, url))
// ===== HÀM TẠO KHỐI CHI TIẾT PHIM END ======

// ===== HÀM TẠO XỬ LÝ STREAM PHIM BEGIN ======

  function parseDetailResponse(html, url, list_encode) {
     //console.log("parseDetailResponse dang xu ly: " + url);
     //console.log("Datasend: \n" + list_encode);
    
    try {
      const adPatterns = [
        /quang-cao/i,/quangcao/i,/qcao/i,/banner/i,/logo/i,/avatar/i,/popup/i,/advert/i,/sponsor/i,/khuyen-mai/i,/promo/i,/ad_/i,/adv_/i,/quangcao/i,/quang_cao/i,/banner_/i,/popup_/i,/sponsor_/i,/nettruyenviet1\.png/i,/\/0\.jpg/i, /data:image/i,
        /no-img/i,
        /\/0_/i
      ];
      const BLOCKED_DOMAINS = [
        "sv1.otruyencdn.com",
      ];
      var images = [];
      var imageFallbacks = {};
      var $doc = _$(html);
      $doc.find("img").each(function(index) {
      var $img = this;

  // 1. Lấy danh sách URL ứng viên theo thứ tự
  var candidates = [
    $img.attr("data-original"),
    $img.attr("data-src"),
    $img.attr("src"),
    $img.attr("data-cdn")
  ];

  // Tìm URL đầu tiên bắt đầu bằng http
  var src = candidates.find(function(url) {
    return url && url.toLowerCase().trim().indexOf("http") === 0;
  }) || "";

  if (!src) return; // Không có URL hợp lệ thì bỏ qua

  var cleanSrc = src.trim();
  var lower = cleanSrc.toLowerCase();

  // 2. BỘ LỌC QUẢNG CÁO (isAdImage)
  // Lọc data:image, base64...
  if (lower.indexOf("data:") === 0) return;

  // Lọc link không đúng định dạng web
  if (!cleanSrc.match(/^https?:\/\//i) && lower.indexOf("//") !== 0) return;

  // Lọc danh sách Regex Patterns
  var isAd = adPatterns.some(function(pattern) {
    return pattern.test(lower);
  });
  if (isAd) return;

  // Lọc theo tên file (sau dấu / cuối cùng)
  var fileName = lower.split("/").pop();
  var isAdFile = adPatterns.some(function(pattern) {
    return pattern.test(fileName);
  });
  if (isAdFile) return;

  // 3. BỘ LỌC DOMAIN BỊ CHẶN (BLOCKED_DOMAINS)
  var domain = null;
  try {
    domain = new URL(cleanSrc).hostname.toLowerCase();
  } catch (e) {}

  if (domain && BLOCKED_DOMAINS.indexOf(domain) !== -1) {
    console.log("Bỏ qua ảnh thuộc domain bị chặn:", cleanSrc);
    return;
  }

  // 4. Nếu vượt qua tất cả bộ lọc thì lấy
  console.log(index + " - Link hợp lệ: " + cleanSrc);
  var alts = [];
  for (var ci = 0; ci < candidates.length; ci++) {
    var cu = candidates[ci];
    if (!cu || typeof cu !== "string") continue;
    cu = cu.trim();
    if (!/^https?:\/\//i.test(cu) || cu === cleanSrc) continue;
    if (alts.indexOf(cu) === -1) alts.push(cu);
  }
  if (alts.length) imageFallbacks[cleanSrc] = alts;
  images.push(cleanSrc);
});


      var $return = JSON.stringify({
        url: url,
        isEmbed: false,
        images: images,
        imageFallbacks: imageFallbacks,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
           "Block-Ads": "false",
          "Referer": BASEURL + "/"
        }     
      });
      //console.log("Return Parse:\n" + $return)
      return $return
    } catch (e) {
      console.log("parseDetailResponse[err]:\n " + e);
      return JSON.stringify({ 
        url: "https://vaxplugin.alokillgtv.workers.dev/blankvd.mp4", 
        mimeType: "video/mp4", 
        isEmbed: false, headers: {}, subtitles: [] 
      });
    }
  }
  
  function parseEmbedResponse(html, url) {
    log("parseEmbedResponse [url]: " + url); //console.log("parseEmbedResponse [Raw]: " + html);
    try {
      var stream = "";
      var customJS = clearJS(rawJS);
      // Mimetype application/x-mpegURL video/mp4
      console.log("parseEmbedResponse fetch\n" + stream);
  
      var $return = JSON.stringify({
        url: stream,
        mimeType: "",
        isEmbed: false,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Referer": BASEURL,
          "Origin": BASEURL,
          "Block-Ads": "false",
          "Block-Css": "",
          "Custom-Js": customJS
        },
        subtitles: [{
          lang: "",
          url: ""
        }],      
      });
      console.log("Return Embed:\n" + $return)
      return $return
    } catch (e) {
      console.log("[Lỗi parseEmbedResponse]", e);
      return JSON.stringify({ 
        url: "https://vaxplugin.alokillgtv.workers.dev/blankvd.mp4", 
        mimeType: "video/mp4", 
        isEmbed: false, headers: {}, subtitles: [] 
      });
    }
  }
 // parseDetailResnse, parseEmbedResponse
// ===== HÀM TẠO XỬ LÝ STREAM PHIM END ======

// ==== HÀM TẠO CUSTOMpo SCRIPT BEGIN ====

// ==== HÀM TẠO CUSTOM SCRIPT END ====


// ==== HIDEMENU ====
{
// ## Hàm Hỗ Trợ. Hide function
function iframe64(url){
  var html = `
  <html><style>body, html { margin: 0; padding: 0; width: 100%; height: 100%; background: #000; overflow: hidden; }iframe { width: 100%; height: 100%; object-fit: contain; }</style><body style='margin:0;padding:0;background:#000;'><iframe id='player' src='${url}' scrolling='no' frameborder='0' class='openloadvideo lab-pinned-child' allowfullscreen='true' webkitallowfullscreen='true' mozallowfullscreen='true' name='watch'></iframe></body></html>
  `;
  return "data:text/html;base64," + BASE64.encode(html);
  
}


function getparam(url, param) {
  var escapedparam = param.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  var regex = new RegExp('[?&]' + escapedparam + '=([^&#]*)');
  var match = url.match(regex);
  
  if (match) {
    return decodeURIComponent(match[1]);
  }
  
  return null;
}

 
  function getUrlDetail(slug) {
      try {
          if (!slug) return "";
          if (slug.indexOf('http') === 0) return slug;
          var detailUrl = BASEURL + "/" + slug;
          log("getUrlDetail[url]: \n" + detailUrl);
          return detailUrl;
      } catch (e) {
          log("getUrlDetail[err]:\n " + e);
          return "";
      }
  }
  function getUrlCategories() { 
      try {
          log("getUrlCategories[url]: \n" + BASEURL);
          return BASEURL; 
      } catch (e) {
          log("getUrlCategories[err]:\n " + e);
          return "";
      }
  }
  function getUrlCountries() { 
      try {
          return ""; 
      } catch (e) {
          log("getUrlCountries[err]:\n " + e);
          return "";
      }
  }
  function getUrlYears() { 
      try {
          return ""; 
      } catch (e) {
          log("getUrlYears[err]:\n " + e);
          return "";
      }
  }
  function parseCategoriesResponse(apiResponseJson) {
      try {
          var listurl = getLISTmenu();
          var menulist = buildMenu(listurl);
          return JSON.stringify(menulist);
      } catch (e) {
          log("parseCategoriesResponse[err]:\n " + e);
          return JSON.stringify([]);
      }
  }
  function parseCountriesResponse(html) {
      try {
          return "[]";
      } catch (e) {
          log("parseCountriesResponse[err]:\n " + e);
          return "[]";
      }
  }
  function parseYearsResponse(html) {
      try {
          return "[]";
      } catch (e) {
          log("parseYearsResponse[err]:\n " + e);
          return "[]";
      }
  }
  function parseSearchResponse(html, url) {
      try {
          log("parseSearchResponse[url]: \n" + url);
          return parseListResponse(html, url);
      } catch (e) {
          log("parseSearchResponse[err]:\n " + e);
          return JSON.stringify({
              "items": [],
              "pagination": {
                  "currentPage": 1,
                  "totalPages": 1
              }
          });
      }
  }
  // Tạo thẻ chủ đè ở menu home lấy dữ liệu ben dưới
  function getPrimaryCategories() {
      try {
          var listurl = getLISTmenu();
          var menulist = buildMenu(listurl);
          return JSON.stringify(menulist);
      } catch (e) {
          log("getPrimaryCategories[err]:\n " + e);
          return JSON.stringify([]);
      }
  }
  // Tạo thẻ chủ đề filter..
  function getFilterConfig() {
      try {
          var listurl = getLISTmenu();
          var menulist = buildMenu(listurl);
          return JSON.stringify({
              category: menulist
          });
      } catch (e) {
          log("getFilterConfig[err]:\n " + e);
          return JSON.stringify({ category: [] });
      }
  }
  // Hàm chuyển đổi text html %20 sang text thuần
  function buildMenu(menuStr, type) { 
      var menuArray = JSON.parse(menuStr); 
      let menulist = []; 
      if (!menuArray || !Array.isArray(menuArray)) return menulist; 
      var typeStr = type !== undefined ? String(type).trim() : undefined; 
      for (var i = 0; i < menuArray.length; i++) { 
          var item = menuArray[i]; 
          if (!item) continue; 
          var link = item.link ? String(item.link).trim() : ""; 
          var name = item.name ? String(item.name).trim() : ""; 
          if (!link || !name) continue; 
          var menuItem = {}; 
          if (typeStr === "false") { 
              menuItem = { "slug": link, "title": name, "type": "Horizontal" }; 
          } else if (typeStr === "true") { 
              menuItem = { "slug": link, "title": name, "type": "Grid" }; 
          } else { 
              menuItem = { "slug": link, "name": name }; 
          } 
          menulist.push(menuItem); 
      } 
      return menulist; 
  }

}
// ==== HIDEMENU ====

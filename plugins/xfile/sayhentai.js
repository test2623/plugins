var iddomain = "sayhentai"
BASEURL = "https://vkey.vn/" + iddomain;
BASEURL = "https://sayhentai.loan"
var popup_html = "";
// https://raw.githubusercontent.com/alokillgtv03/vaxplugins/main/img/phimchill.ico
function getManifest() {
  try{
    return JSON.stringify({
      "id": "sayhentai",
      "name": "SayHentai [XMANGA]",
      "version": "2.2",
      "author": "Alokillgtv",
      "info": "",
      "imageReferer": "https://sayhentai.loan/",
      "baseUrl": BASEURL,
      "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/sayhentai.png",
      "isEnabled": true,
      "isAdult": true,
      "adblock": false,
      "type": "MANGA",
      "orientation": "auto",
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
      "type": "MANGA",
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

BASELINK = BASEURL;
console.log("BASEURL " + BASEURL);



// ===== HÀM MENU LIST BEGIN ======
function decodeHTMLtext(str) {
      try {
          if (!str) return "";
          
          // Bảng ánh xạ các tên thực thể HTML phổ biến
          const entities = {
              '&amp;': '&',
              '&lt;': '<',
              '&gt;': '>',
              '&quot;': '"',
              '&apos;': "'",
              '&nbsp;': ' '
          };

          // Thay thế cả mã số (dec/hex) lẫn tên thực thể
          return str.replace(/&#(\d+);|&#x([0-9a-fA-F]+);|&[a-zA-Z0-9#]+;/g, (match, dec, hex) => {
              if (dec) {
                  return String.fromCharCode(parseInt(dec, 10));
              }
              if (hex) {
                  return String.fromCharCode(parseInt(hex, 16));
              }
              // Nếu là dạng tên như &amp;, &lt;...
              if (entities[match]) {
                  return entities[match];
              }
              
              // Fallback dùng trình duyệt nếu có hỗ trợ môi trường DOM, ngược lại giữ nguyên
              if (typeof document !== 'undefined') {
                  const doc = new DOMParser().parseFromString(match, 'text/html');
                  return doc.documentElement.textContent || match;
              }
              
              return match;
          });
      } catch (e) {
          // Đảm bảo hàm log tồn tại hoặc thay bằng console.log
          if (typeof log === 'function') {
              log("decodeHTMLEntities[err]:\n " + e);
          } else {
              console.error("decodeHTMLEntities[err]:\n ", e);
          }
          return str;
      }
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
// Tạo List phim ở menu Home
function getHomeSections() {

      return JSON.stringify([
          {"slug": "/danh-sach?order_by=view","title": "Xem Nhiều","type": "Horizontal"},
          {"slug": "/danh-sach?order_by=update_time","title": "Truyện Mới","type": "Grid"}
      ]);
  }
  
  // Hàm khởi tạo thẻ chủ đề
function getLISTmenu() {
    try{
      return `[{"link":"/the-loai/16","name":"- 16+"},{"link":"/the-loai/18","name":"- 18+"},{"link":"/the-loai/19","name":"- 19+"},{"link":"/the-loai/3d-hentai","name":"- 3D Hentai"},{"link":"/the-loai/3p","name":"- 3P"},{"link":"/the-loai/action","name":"- Action"},{"link":"/the-loai/adult","name":"- Adult"},{"link":"/the-loai/adventure","name":"- Adventure"},{"link":"/the-loai/ahegao","name":"- Ahegao"},{"link":"/the-loai/ai","name":"- AI"},{"link":"/the-loai/anal","name":"- Anal"},{"link":"/the-loai/angel","name":"- Angel"},{"link":"/the-loai/anh-dong","name":"- Ảnh động"},{"link":"/the-loai/animal","name":"- Animal"},{"link":"/the-loai/animal-girl","name":"- Animal girl"},{"link":"/the-loai/ao-dai","name":"- Áo Dài"},{"link":"/the-loai/apron","name":"- Apron"},{"link":"/the-loai/armpit","name":"- Armpit"},{"link":"/the-loai/artist-cg","name":"- Artist CG"},{"link":"/the-loai/based-game","name":"- Based Game"},{"link":"/the-loai/bbm","name":"- BBM"},{"link":"/the-loai/bbw","name":"- BBW"},{"link":"/the-loai/bdsm","name":"- BDSM"},{"link":"/the-loai/bestiality","name":"- Bestiality"},{"link":"/the-loai/big-ass","name":"- Big Ass"},{"link":"/the-loai/big-boobs","name":"- Big Boobs"},{"link":"/the-loai/big-penis","name":"- Big Penis"},{"link":"/the-loai/blackmail","name":"- Blackmail"},{"link":"/the-loai/bloomers","name":"- Bloomers"},{"link":"/the-loai/blowjobs","name":"- BlowJobs"},{"link":"/the-loai/body-swap","name":"- Body Swap"},{"link":"/the-loai/bodysuit","name":"- Bodysuit"},{"link":"/the-loai/bondage","name":"- Bondage"},{"link":"/the-loai/breast-sucking","name":"- Breast Sucking"},{"link":"/the-loai/breastjobs","name":"- BreastJobs"},{"link":"/the-loai/brocon","name":"- Brocon"},{"link":"/the-loai/brother","name":"- Brother"},{"link":"/the-loai/business-suit","name":"- Business Suit"},{"link":"/the-loai/catgirls","name":"- Catgirls"},{"link":"/the-loai/che-it","name":"- Che ít"},{"link":"/the-loai/che-nhieu","name":"- Che nhiều"},{"link":"/the-loai/cheating","name":"- Cheating"},{"link":"/the-loai/chikan","name":"- Chikan"},{"link":"/the-loai/chinese-dress","name":"- Chinese Dress"},{"link":"/the-loai/chua-phan-loai","name":"- Chưa Phân Loại"},{"link":"/the-loai/co-che","name":"- Có che"},{"link":"/the-loai/comedy","name":"- Comedy"},{"link":"/the-loai/comic","name":"- Comic"},{"link":"/the-loai/con-gai","name":"- Con gái"},{"link":"/the-loai/condom","name":"- Condom"},{"link":"/the-loai/cosplay","name":"- Cosplay"},{"link":"/the-loai/cousin","name":"- Cousin"},{"link":"/the-loai/cong-so","name":"- Công Sở"},{"link":"/the-loai/crotch-tattoo","name":"- Crotch Tattoo"},{"link":"/the-loai/cunnilingus","name":"- Cunnilingus"},{"link":"/the-loai/dark-skin","name":"- Dark Skin"},{"link":"/the-loai/daughter","name":"- Daughter"},{"link":"/the-loai/deepthroat","name":"- Deepthroat"},{"link":"/the-loai/demon","name":"- Demon"},{"link":"/the-loai/demongirl","name":"- DemonGirl"},{"link":"/the-loai/devil","name":"- Devil"},{"link":"/the-loai/devilgirl","name":"- DevilGirl"},{"link":"/the-loai/dirty","name":"- Dirty"},{"link":"/the-loai/dirty-old-man","name":"- Dirty Old Man"},{"link":"/the-loai/doggirl","name":"- DogGirl"},{"link":"/the-loai/double-penetration","name":"- Double Penetration"},{"link":"/the-loai/doujinshi","name":"- Doujinshi"},{"link":"/the-loai/drama","name":"- Drama"},{"link":"/the-loai/drug","name":"- Drug"},{"link":"/the-loai/da-full","name":"- Đã full"},{"link":"/the-loai/ecchi","name":"- Ecchi"},{"link":"/the-loai/echi","name":"- Echi"},{"link":"/the-loai/elder-sister","name":"- Elder Sister"},{"link":"/the-loai/elf","name":"- Elf"},{"link":"/the-loai/exhibitionism","name":"- Exhibitionism"},{"link":"/the-loai/fantasy","name":"- Fantasy"},{"link":"/the-loai/father","name":"- Father"},{"link":"/the-loai/femdom","name":"- Femdom"},{"link":"/the-loai/fingering","name":"- Fingering"},{"link":"/the-loai/footjob","name":"- Footjob"},{"link":"/the-loai/foxgirls","name":"- Foxgirls"},{"link":"/the-loai/full-color","name":"- Full Color"},{"link":"/the-loai/furry","name":"- Furry"},{"link":"/the-loai/futanari","name":"- Futanari"},{"link":"/the-loai/gangbang","name":"- GangBang"},{"link":"/the-loai/garter-belts","name":"- Garter Belts"},{"link":"/the-loai/gender-bender","name":"- Gender Bender"},{"link":"/the-loai/ghost","name":"- Ghost"},{"link":"/the-loai/glasses","name":"- Glasses"},{"link":"/the-loai/gothic-lolita","name":"- Gothic Lolita"},{"link":"/the-loai/group","name":"- Group"},{"link":"/the-loai/guro","name":"- Guro"},{"link":"/the-loai/hai-huoc","name":"- Hài hước"},{"link":"/the-loai/hairy","name":"- Hairy"},{"link":"/the-loai/handjob","name":"- Handjob"},{"link":"/the-loai/harem","name":"- Harem"},{"link":"/the-loai/hentai","name":"- Hentai"},{"link":"/the-loai/hentaivn","name":"- HentaiVN"},{"link":"/the-loai/hien-dai","name":"- Hiện đại"},{"link":"/the-loai/historical","name":"- Historical"},{"link":"/the-loai/horror","name":"- Horror"},{"link":"/the-loai/housewife","name":"- Housewife"},{"link":"/the-loai/humiliation","name":"- Humiliation"},{"link":"/the-loai/idol","name":"- Idol"},{"link":"/the-loai/imouto","name":"- Imouto"},{"link":"/the-loai/incest","name":"- Incest"},{"link":"/the-loai/insect-con-trung","name":"- Insect (Côn Trùng)"},{"link":"/the-loai/isekai","name":"- Isekai"},{"link":"/the-loai/khong-che","name":"- Không che"},{"link":"/the-loai/khong-ntr","name":"- không NTR"},{"link":"/the-loai/kimono","name":"- Kimono"},{"link":"/the-loai/kissing","name":"- Kissing"},{"link":"/the-loai/kuudere","name":"- Kuudere"},{"link":"/the-loai/lang-man","name":"- Lãng Mạn"},{"link":"/the-loai/lolicon","name":"- Lolicon"},{"link":"/the-loai/maids","name":"- Maids"},{"link":"/the-loai/manga","name":"- MANGA"},{"link":"/the-loai/manhua","name":"- Manhua"},{"link":"/the-loai/manhwa","name":"- Manhwa"},{"link":"/the-loai/masturbation","name":"- Masturbation"},{"link":"/the-loai/mature","name":"- Mature"},{"link":"/the-loai/miko","name":"- Miko"},{"link":"/the-loai/milf","name":"- Milf"},{"link":"/the-loai/mind-break","name":"- Mind Break"},{"link":"/the-loai/mind-control","name":"- Mind Control"},{"link":"/the-loai/mizugi","name":"- Mizugi"},{"link":"/the-loai/monster","name":"- Monster"},{"link":"/the-loai/monstergirl","name":"- Monstergirl"},{"link":"/the-loai/mother","name":"- Mother"},{"link":"/the-loai/nakadashi","name":"- Nakadashi"},{"link":"/the-loai/netori","name":"- Netori"},{"link":"/the-loai/ngon-tinh","name":"- Ngôn Tình"},{"link":"/the-loai/non-hen","name":"- Non-hen"},{"link":"/the-loai/ntr","name":"- NTR"},{"link":"/the-loai/nun","name":"- Nun"},{"link":"/the-loai/nurse","name":"- Nurse"},{"link":"/the-loai/old-man","name":"- Old Man"},{"link":"/the-loai/one-shot","name":"- One shot"},{"link":"/the-loai/oneshot","name":"- Oneshot"},{"link":"/the-loai/oral","name":"- Oral"},{"link":"/the-loai/osananajimi","name":"- Osananajimi"},{"link":"/the-loai/paizuri","name":"- Paizuri"},{"link":"/the-loai/pantyhose","name":"- Pantyhose"},{"link":"/the-loai/ponytail","name":"- Ponytail"},{"link":"/the-loai/pregnant","name":"- Pregnant"},{"link":"/the-loai/prostitution","name":"- Prostitution"},{"link":"/the-loai/rape","name":"- Rape"},{"link":"/the-loai/rimjob","name":"- Rimjob"},{"link":"/the-loai/romanc","name":"- Romanc"},{"link":"/the-loai/romance","name":"- Romance"},{"link":"/the-loai/ryona","name":"- Ryona"},{"link":"/the-loai/scat","name":"- Scat"},{"link":"/the-loai/school-uniform","name":"- School Uniform"},{"link":"/the-loai/schoolgirl","name":"- SchoolGirl"},{"link":"/the-loai/series","name":"- Series"},{"link":"/the-loai/sex-toys","name":"- Sex Toys"},{"link":"/the-loai/shimapan","name":"- Shimapan"},{"link":"/the-loai/short-hentai","name":"- Short Hentai"},{"link":"/the-loai/shota","name":"- Shota"},{"link":"/the-loai/shoujo","name":"- Shoujo"},{"link":"/the-loai/siscon","name":"- Siscon"},{"link":"/the-loai/sister","name":"- Sister"},{"link":"/the-loai/slave","name":"- Slave"},{"link":"/the-loai/sleeping","name":"- Sleeping"},{"link":"/the-loai/sm-bdsm-sub-dom","name":"- SM/BDSM/SUB-DOM"},{"link":"/the-loai/small-boobs","name":"- Small Boobs"},{"link":"/the-loai/smut","name":"- Smut"},{"link":"/the-loai/son","name":"- Son"},{"link":"/the-loai/sports","name":"- Sports"},{"link":"/the-loai/stockings","name":"- Stockings"},{"link":"/the-loai/supernatural","name":"- Supernatural"},{"link":"/the-loai/sweating","name":"- Sweating"},{"link":"/the-loai/swimsuit","name":"- Swimsuit"},{"link":"/the-loai/tall-girl","name":"- Tall Girl"},{"link":"/the-loai/teacher","name":"- Teacher"},{"link":"/the-loai/tentacles","name":"- Tentacles"},{"link":"/the-loai/time-stop","name":"- Time Stop"},{"link":"/the-loai/tinh-cam","name":"- Tình Cảm"},{"link":"/the-loai/tomboy","name":"- Tomboy"},{"link":"/the-loai/tracksuit","name":"- Tracksuit"},{"link":"/the-loai/transformation","name":"- Transformation"},{"link":"/the-loai/trap","name":"- Trap"},{"link":"/the-loai/truyen-chu","name":"- Truyện chữ"},{"link":"/the-loai/truyen-mau","name":"- Truyện Màu"},{"link":"/the-loai/truyen-tranh-18","name":"- Truyện tranh 18+"},{"link":"/the-loai/truyen-viet","name":"- Truyện Việt"},{"link":"/the-loai/tsundere","name":"- Tsundere"},{"link":"/the-loai/twins","name":"- Twins"},{"link":"/the-loai/twintails","name":"- Twintails"},{"link":"/the-loai/vampire","name":"- Vampire"},{"link":"/the-loai/vanilla","name":"- Vanilla"},{"link":"/the-loai/veu-to","name":"- Vếu to"},{"link":"/the-loai/virgin","name":"- Virgin"},{"link":"/the-loai/webtoon","name":"- Webtoon"},{"link":"/the-loai/x-ray","name":"- X-ray"},{"link":"/the-loai/yandere","name":"- Yandere"},{"link":"/the-loai/yaoi","name":"- Yaoi"},{"link":"/the-loai/yuri","name":"- Yuri"},{"link":"/the-loai/zombie","name":"- Zombie"}]`;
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
      var paramSearch = "/search?q=";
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


function formatToCompactNumber(text) {
    const regex = /(\d{1,3}(?:[.,]\d{3})+|\d{4,})/g;

    return text.replace(regex, (match) => {
        const cleanNum = match.replace(/[.,]/g, '');
        const num = parseFloat(cleanNum);
        const len = cleanNum.length;

        // Hàng triệu (>= 7 chữ số)
        if (len >= 7) {
            const millions = num / 1_000_000;
            return `${parseFloat(millions.toFixed(2))} Tr`;
        }

        // Hàng nghìn (4 đến 6 chữ số)
        if (len >= 4) {
            const thousands = num / 1_000;
            return `${parseFloat(thousands.toFixed(2))}K`;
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
        $doc.find(".grid-item").each(function() {
            var id = this.find("a").attr("href");
            if (id.indexOf("http") == -1) {
                id = BASELINK + id;
            }
            var title = decodeHTMLtext(this.find("a").attr("title"));
            var linksrc = this.find("img").attr("data-src");
            if (linksrc.indexOf("http") == -1) {
                linksrc = BASELINK + linksrc;
            }
            var poster = linksrc;
            var background = poster;
            // https://nettruyen.gg/assets/images/thumb-default.jpg
            var split = this.find(".status").text();
            var quality = split;
            var year = "";
            var episode_current = "";
            var lang = this.find(".episode").text();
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

function parseMovieDetail(html, url) {
    log("parseMovieDetail[url]: \n" + url);
    try {
        // === TRÍCH XUẤT THÔNG TIN PHIM (giữ nguyên của server sayhentai) ===  
        var $doc = _$(html);
        var id = url;
        var $box = $doc.find(".movie_info");
        var linkimg = $box.find("img").attr("src");
        if (linkimg && linkimg.indexOf("http") == -1) {
            linkimg = BASELINK + linkimg;
        }
        var posterUrl = linkimg || "";
        var backdropUrl = posterUrl;
        var title = decodeHTMLtext($box.find("h1").text());
        var originName = title;
        var description = decodeHTMLtext($doc.find('article[itemprop="description"]').text());
        var director = "";
        var casts = "";
        var duration = "";
        var status = $box.find("span:content('Trạng|Thái')").next().text();
        var episode_current = "";
        var year = "";
        var quality = "";
        var rating = "";
        var country = "";
        var lang = "";
        var extra = "";

        // Thể loại
        var merge = [];
        $doc.find('.thong-tin a[rel*="category"]').each(function() {
            merge.push("[" + this.text() + "](" + this.attr("href") + ")");
        });
        var category = merge.join(", ");

        // === LẤY DANH SÁCH CHAPTER ===
        var list_array = [];
        $doc.find("#list-chap a").each(function() {
            var href = this.attr("href");
            list_array.push({
                url: href,
                name: this.find(".chap-name").text() || href   // lấy text làm tên, nếu không có thì dùng href
            });
        });

        // Sắp xếp theo logic mới (ưu tiên tên không số, so sánh mainNum, subNum)
        list_array.sort((a, b) => {
            const valA = parseValue(a);
            const valB = parseValue(b);

            // 1. Ưu tiên các tên KHÔNG chứa số lên đầu
            if (!valA.hasNum && !valB.hasNum) {
                return valA.rawName.localeCompare(valB.rawName);
            }
            if (!valA.hasNum) return -1;
            if (!valB.hasNum) return 1;

            // 2. So sánh số chính
            if (valA.mainNum !== valB.mainNum) {
                return valA.mainNum - valB.mainNum;
            }
            // 3. So sánh số phụ
            return valA.subNum - valB.subNum;
        });

        // Mã hóa base64 và gửi POST lên worker (giống code mới)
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
        // === TẠO EPISODES VÀ SERVER ===
        var servers = [];
        var episodes = [];
        var target = "all"; // giữ nguyên target
        var element = encodeURIComponent(".contentimg img");  // giữ nguyên target của server này
        var maxchapter = list_array.length;
        var namechapter = encodeURIComponent(title);
        var domain = encodeURIComponent(BASELINK);
        var logger = "";
        if(logger){
          logger = "&console=true"
        }
        for (var $j = 0; $j < maxchapter; $j++) {
            var startchapter = $j;
            var linkStream = `https://manga.alokillgtv.workers.dev/?target=${target}&namechapter=${namechapter}&maxchapter=${maxchapter}&slug=${slug}&startchapter=${startchapter}&domain=${domain}&element=${element}${logger}&status=false`;

            // Lấy tên và số chương từ object (giữ logic cũ nếu cần)
            var chapName = list_array[$j].name;
            var chapNumber = $j; // mặc định
            // Nếu tên có dạng "Chương 1" hoặc "chapter-1.html" thì trích số
            var matchNum = chapName.match(/\d+/);
            if (matchNum) {
                chapNumber = matchNum[0];
            } else {
                // thử tìm trong url
                var urlMatch = list_array[$j].url.match(/chapter[-_]?(\d+)/i);
                if (urlMatch) chapNumber = urlMatch[1];
            }
            var namepg = chapName;

            episodes.push({
                id: list_array[$j].url,
                name: namepg,
                slug: "chuong-" + chapNumber
            });
        }

        servers.push({
            name: "Đọc Truyện",
            episodes: episodes
        });

        // === TRẢ VỀ JSON ===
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
      $doc.find(".contentimg img").each(function(index) {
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
          "Referer": BASEURL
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

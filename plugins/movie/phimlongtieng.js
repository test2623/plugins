var iddomain = "1phim"
BASEURL = "https://vkey.vn/" + iddomain;
var BASELINK = BASEURL;
var popup_html = "";
// https://raw.githubusercontent.com/alokillgtv03/vaxplugins/main/img/phimchill.ico
function getManifest() {
  try{
    return JSON.stringify({
      "id": "phimlongtieng",
      "name": "Phim Lồng Tiếng [MOVIE]",
      "version": "3.4",
      "author": "Alokillgtv",
      "info": "Stream abyss native (playhydrax/?v=) qua AbyssPlayer + fallback HLS relay.",
      "baseUrl": "https://www.baprangtv.com",
      "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/phimlongtieng.png",
      "isEnabled": true,
      "isAdult": false,
      "adblock": false,
      "type": "MOVIE",
      "subtitleCat": false,
      "playerType": "auto"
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

// ===== HÀM MENU LIST BEGIN ======
{
// Tạo List phim ở menu Home
  function getHomeSections() {
      /* localStorage.clear(); // disabled: làm mất lịch sử/cache */
      return JSON.stringify([
          {"slug": "/index.php?do=phim&act=searchs&year=2026&phim_group=1","title": "Phim Lẻ","type": "Horizontal"},
          {"slug": "/index.php?do=phim&act=searchs&year=2026&phim_group=2","title": "Phim Bộ","type": "Horizontal"},
          {"slug": "/search/ffvn/","title": "Lồng Tiếng FFVN","type": "Horizontal"},
          {"slug": "/search/uslt/","title": "Lồng Tiếng US","type": "Horizontal"},
          {"slug": "/phim-moi","title": "Phim Mới","type": "Grid"}
      ]);
  }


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

BASELINK = BASEURL;
console.log("BASEURL " + BASEURL);

// ===== PROXY (baprangtv chặn IP datacenter/device → đi qua worker 1testcode) =====
// Native GET URL worker trả HTML trang đích (200). Parser decode URL thật để
// build Referer đúng khi fetch watch/embed.
var PLT_PROXY = "https://1testcode.alokillgtv.workers.dev/";
var PLT_RESOLVER = "https://pltresolver.alokillgtv05.workers.dev";
function pltProxyUrl(realUrl) {
    if (!realUrl) return realUrl;
    if (realUrl.indexOf(PLT_PROXY) === 0) return realUrl;
    return PLT_PROXY + realUrl;
}
function pltRealUrl(url) {
    var s = String(url || "");
    var i = s.indexOf(PLT_PROXY);
    if (i === 0) return s.substring(PLT_PROXY.length);
    return s;
}
function pltFetchDoc(realUrl, ref, accept) {
    var acc = accept || "text/html,application/xhtml+xml,*/*";
    try {
        if (typeof httpRequest === "function") {
            // 1) qua proxy worker
            var rp = httpRequest(pltProxyUrl(realUrl), { method: "GET", headers: {
                "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
                "Accept": acc, "Referer": ref || (BASEURL + "/")
            } });
            if (rp && rp.isSuccessful && rp.body && String(rp.body).length > 200) return String(rp.body);
            // 2) direct
            var r = httpRequest(realUrl, { method: "GET", headers: {
                "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
                "Accept": acc, "Referer": ref || (BASEURL + "/")
            } });
            if (r && r.isSuccessful && r.body && String(r.body).length > 200) return String(r.body);
        }
    } catch (e) { log("pltFetchDoc[err]: " + e); }
    return "";
}

// Sniffer chạy trong WebView: mở trang WATCH thật (baprangtv), JS tự giải trailer()
// -> document.write iframe vpm.php (nên check window.top===window.self của vpm ko kích hoạt)
// -> player nạp m3u8. Sniffer hook fetch/XHR + quét video/performance, kể cả bên trong
// iframe CÙNG origin (baprangtv.com) -> postMessage {__vaxCmd:'url'} lên native.
function pltSnifferJs() {
    return "(function(){"
        + "if(window.__pltSniff)return;window.__pltSniff=1;"
        + "var ORG=location.origin;"
        + "function L(m){try{if(window.SnifferBridge&&typeof window.SnifferBridge.log==='function')window.SnifferBridge.log('[PLT] '+m);}catch(e){}try{console.log('[PLT] '+m);}catch(e){}}"
        + "L('init href='+location.href);"
        + "window.onerror=function(msg,src,ln){L('onerror '+msg+' @'+src+':'+ln);return false;};"
        + "function isMedia(u){return !!u&&/(\\.m3u8|\\.mp4|\\.mpd|\\/master\\.m3u8|\\/playlist\\.m3u8|master\\.txt)(\\?|#|$)/i.test(u)&&!/(\\.html|\\.js|\\.css|\\.png|\\.jpe?g|\\.webp|\\.gif)(\\?|#|$)/i.test(u);}"
        + "var seen={};"
        + "function post(u){try{if(!isMedia(u))return;if(seen[u])return;seen[u]=1;L('GOT '+u);"
        + "var hdrs={Referer:ORG+'/',Origin:ORG};"
        + "if(window.SnifferBridge&&typeof window.SnifferBridge.play==='function'){try{window.SnifferBridge.play(u,JSON.stringify(hdrs));}catch(e){}}"
        + "try{window.parent.postMessage({__vaxCmd:'url',url:u,headers:hdrs},'*');}catch(e){}"
        + "}catch(e){}}"
        + "function hookWin(w){try{if(!w||w.__pltHooked)return;w.__pltHooked=1;"
        + "var of=w.fetch;if(of){w.fetch=function(){try{var a=arguments[0];var u=typeof a==='string'?a:(a&&a.url);if(u)post(u);}catch(e){}return of.apply(this,arguments);};}"
        + "var X=w.XMLHttpRequest;if(X&&X.prototype){var oo=X.prototype.open;X.prototype.open=function(m,u){try{if(u)post(u);}catch(e){}return oo.apply(this,arguments);};}"
        + "}catch(e){}}"
        + "function scan(w){try{var ds=w.document;if(!ds)return;"
        + "var vs=ds.querySelectorAll('video,source');for(var i=0;i<vs.length;i++){post(vs[i].src||vs[i].currentSrc);}"
        + "try{if(w.jwplayer){var p=w.jwplayer();var it=p&&p.getPlaylistItem&&p.getPlaylistItem();if(it){if(it.file)post(it.file);if(it.sources)for(var k=0;k<it.sources.length;k++)post(it.sources[k].file);}}}catch(e){}"
        + "try{var pe=w.performance&&w.performance.getEntriesByType?w.performance.getEntriesByType('resource'):[];for(var j=0;j<pe.length;j++)post(pe[j].name);}catch(e){}"
        + "}catch(e){}}"
        + "hookWin(window);scan(window);"
        + "var n=0,iv=setInterval(function(){"
        + "try{scan(window);"
        + "var fr=document.querySelectorAll('iframe');"
        + "if(n%4===0){var vc=document.querySelectorAll('video,source').length;L('tick rs='+document.readyState+' vids='+vc+' iframes='+fr.length+' len='+(document.body?document.body.innerHTML.length:0));}"
        + "for(var i=0;i<fr.length;i++){try{var cw=fr[i].contentWindow;if(cw){hookWin(cw);scan(cw);}}catch(e){}}"
        + "}catch(e){}"
        + "if(++n>360)clearInterval(iv);},500);"
        + "})();";
}

  
  // Hàm khởi tạo thẻ chủ đề
  function getLISTmenu() {
    try{
      return `[
  {
    "link": "/index.php?do=phim&act=searchs&year=2026&phim_group=1",
    "name": "Phim Lẻ"
  },
    {
    "link": "/index.php?do=phim&act=searchs&year=2026&phim_group=2",
    "name": "Phim Bộ"
  },
    {
    "link": "/search/ffvn/",
    "name": "Lồng Tiếng FFVN"
  },
    {
    "link": "/search/uslt/",
    "name": "Lồng Tiếng US"
  },
  {
    "link": "/index.php?do=phim&act=searchs&phim_theloai=phim-hanh-dong",
    "name": "Phim Hành Động"
  },
  {
    "link": "/index.php?do=phim&act=searchs&phim_theloai=phim-vo-thuat",
    "name": "Phim Võ Thuật"
  },
  {
    "link": "/index.php?do=phim&act=searchs&phim_theloai=phim-tam-ly",
    "name": "Phim Tâm Lý"
  },
  {
    "link": "/index.php?do=phim&act=searchs&phim_theloai=phim-hai-huoc",
    "name": "Phim Hài Hước"
  },
  {
    "link": "/index.php?do=phim&act=searchs&phim_theloai=phim-hoat-hinh",
    "name": "Phim Hoạt Hình"
  },
  {
    "link": "/index.php?do=phim&act=searchs&phim_theloai=phim-phieu-luu",
    "name": "Phim Phiêu Lưu"
  },
  {
    "link": "/index.php?do=phim&act=searchs&phim_theloai=phim-kinh-di",
    "name": "Phim Kinh Dị"
  },
  {
    "link": "/index.php?do=phim&act=searchs&phim_theloai=phim-hinh-su",
    "name": "Phim Hình Sự"
  },
  {
    "link": "/index.php?do=phim&act=searchs&phim_theloai=phim-chien-tranh",
    "name": "Phim Chiến Tranh"
  },
  {
    "link": "/the-loai/phim-than-thoai/",
    "name": "Phim Thần Thoại"
  },
  {
    "link": "/the-loai/phim-vien-tuong/",
    "name": "Phim Viễn Tưởng"
  },
  {
    "link": "/the-loai/phim-co-trang/",
    "name": "Phim Cổ Trang"
  },
  {
    "link": "/the-loai/am-nhac/",
    "name": "Âm Nhạc"
  },
  {
    "link": "/the-loai/tv-show/",
    "name": "TV Show"
  }
]`;
    } catch(e){
      log("getLISTmenu[err]:\n " + e);
      return `[
        {"link":"/","name":"Đang lỗi getLISTmenu()"},
      ]`;
    }
  }
} // getHomeSections(), getLISTmenu()
// ===== HÀM MENU LIST END ======

// ===== HÀM TẠO URL BEGIN ======
{
  function getUrlList(slug, filtersJson) {
      var paramPage = "page=";
      try {
          //log("getUrlList[url]: \n" + slug);
          if (slug && slug.indexOf("http") > -1) {
              return pltProxyUrl(slug);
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
              } catch (e) {log("getUrlList():\n" + e)}
          }
          var resultUrl = BASELINK;
          if (path) {
              resultUrl += (path.indexOf("/") === 0 ? "" : "/") + path;
          }
          var _isSearchPath = /\/search\//i.test(resultUrl);
          if (page > 0 && resultUrl.indexOf("page") === -1 && resultUrl.indexOf("phim-moi") == -1 && !_isSearchPath) {
              
              if(resultUrl.indexOf("?") > -1){
                paramPage = "&" + paramPage;
              }
              else{
                paramPage = "?" + paramPage;
              }
              resultUrl += paramPage + page;
          }
          if (page > 0 && resultUrl.indexOf("phim-moi") > -1) {
              resultUrl += "-" + paramPage.replace("=","") + "-" + page + "/";
          }
          if (page > 0 && _isSearchPath) {
              resultUrl += page + "/";
          }
          var finalUrl = resultUrl.replace(/([^:]\/)\/+/g, "$1");
          log("getUrlList real=" + finalUrl);
          return pltProxyUrl(finalUrl);
      } catch (e) {
          log("getUrlList[err]:\n " + e);
          return BASEURL;
      }
  }
  
  function toSlug(str) {
    if (!str) return "";
    return str
        .toLowerCase()
        .normalize("NFD") // Tách chữ cái và dấu thanh
        .replace(/[\u0300-\u036f]/g, "") // Xóa các dấu thanh
        .replace(/đ/g, "d")
        .replace(/Đ/g, "d")
        .replace(/[^a-z0-9\s-]/g, "") // Xóa ký tự đặc biệt
        .trim()
        .replace(/\s+/g, "-") // Thay khoảng trắng bằng dấu -
        .replace(/-+/g, "-"); // Xóa dấu - trùng lặp
}

function getUrlSearch(keyword, filtersJson) {
    var paramSearch = "/search/";
    var paramPage = "/";
    try {
        var page = 1;
        if (filtersJson) {
            var fixedJson = filtersJson
                .replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
                .replace(/:,/g, ':');
            try {
                var filters = JSON.parse(fixedJson);
                page = parseInt(filters.page) || 1;
            } catch (e) {
                log("getUrlList():\n" + e);
            }
        }

        // Chuyển keyword từ "Xuyên Không" -> "xuyen-khong"
        var slugKeyword = toSlug(keyword || "");
        
        var resultUrl = BASELINK + paramSearch + slugKeyword;
        if (page > 1) {
            if (resultUrl.indexOf("danh-sach-phim") > -1) {
                paramPage = "/" + paramPage;
            } else {
                paramPage = "-" + paramPage;
            }
            resultUrl += paramPage + page;
        }

        var finalUrl = resultUrl.replace(/([^:]\/)\/+/g, "$1") + "/";
        
        log("getUrlSearch[url]: \n" + finalUrl);
        return pltProxyUrl(finalUrl);

    } catch (e) {
        log("getUrlSearch[err]:\n " + e);
        return BASEURL;
    }
}
}  // getUrlList, getUrlSearch
// http://vkey.vn/animevv
// /quoc-gia/M%E1%BB%B9
// /top
//filtersJson = "{page:5}"
//getUrlList("/top", filtersJson)
//getUrlSearch("girl", filtersJson)
// ===== HÀM TẠO URL END ======

// ===== HÀM TẠO KHỐI LIST PHIM BEGIN ======
function pltPosterFrom($a) {
    var img = $a.find("img");
    if (!img.length) img = $a.parent().find("img");
    var src = img.attr("src") || img.attr("data-src") || img.attr("data-lazy-src") ||
        img.attr("data-original") || img.attr("data-image") || "";
    if (!src || src.indexOf("data:image") === 0) {
        var srcset = img.attr("srcset") || img.attr("data-srcset") || "";
        var sm = srcset.match(/(?:^|,)\s*([^\s,]+)/);
        if (sm) src = sm[1];
    }
    // Một số CDN ảnh bị chặn theo ISP; ảnh có onerror trỏ host dự phòng.
    if (/cdncloudsw\.com/i.test(src)) {
        var oe = img.attr("onerror") || "";
        var fm = oe.match(/src\s*=\s*['"]([^'"]+)['"]/i);
        if (fm && fm[1]) src = fm[1];
    }
    return src || "";
}

function parseListResponse(html, $url) {
    console.log("listMV\n" + $url)
    try {
        var $doc = _$(html);
        var items = [];
        log("parseListResponse url=" + $url + " htmlLen=" + String(html || "").length);

        // Theme mới có 2 kiểu item: a.poster (grid/poster lớn) và a.rc-item (list compact).
        // Gộp cả 2, dedupe theo href. Fallback theme cũ .list-film li.
        var seen = {};
        function pushItem(o) {
            if (!o || !o.id) return;
            if (!o.title || o.title.length <= 1) return;
            if (!o.posterUrl || o.posterUrl.length <= 5) return;
            if (seen[o.id]) return;
            seen[o.id] = true;
            items.push(o);
        }

        function collectItem($a) {
            var id = $a.attr("href");
            var title = $a.attr("data-title") || $a.find(".rc-ttl").text() || $a.attr("aria-label") || $a.find(".card-title").text() || "";
            title = String(title).replace(/^Xem\s+/i, "").trim();
            var poster = pltPosterFrom($a);
            var year = $a.attr("data-year") || "";
            var epCurrent = $a.attr("data-ep") || "";
            var meta = $a.find(".rc-meta").text().replace(/\s+/g, " ").trim();
            var lang = "";
            var lm = ($a.find(".ep-tag em").text() || "").trim();
            if (lm) lang = lm;
            else if (meta) lang = meta.replace(/[\d\/]+/g, "").trim();
            var epShow = epCurrent || $a.find(".ep-tag b").text() || meta;
            pushItem({
                "id": id || "",
                "title": title,
                "quality": "",
                "episode_current": epShow || "",
                "posterUrl": poster || "",
                "backdropUrl": poster || "",
                "year": year || "",
                "lang": lang || ""
            });
        }

        $doc.find("a.poster").each(function() { collectItem(this); });
        var nPoster = items.length;
        $doc.find("a.rc-item").each(function() { collectItem(this); });
        log("parseListResponse items: poster=" + nPoster + " total=" + items.length);

        if (items.length === 0) {
            // Theme cũ: .list-film li
            $doc.find(".list-film li").each(function() {
                var id = this.find("a").attr("href");
                var title = this.find("a").attr("title");
                var poster = pltPosterFrom(this);
                var background = poster;
                var quality = this.find(".HD").text();
                var episode_current = this.find(".status").text();
                var match = this.find(".name").text();
                var year = 2026
                if (match) {
                    var ym = match.match(/(\d+)$/);
                    if (ym) year = ym[1];
                }
                var lang = episode_current.replace(/\d+\/\d+/, "");
                pushItem({
                    "id": id || "",
                    "title": title || "",
                    "quality": quality || "",
                    "episode_current": episode_current || "",
                    "posterUrl": poster || "",
                    "backdropUrl": background || "",
                    "year": year || "",
                    "lang": lang || ""
                });
            });
        }

        var $return = JSON.stringify({
            "items": items,
            "pagination": {
                "currentPage": 1,
                "totalPages": 9999
            }
        });
        return $return
    } catch (e) {
        log("parseListResponse[err]:\n " + e);
        return JSON.stringify({
            "items": [{
                "id": $url || "error_url",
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

// ===== HÀM TẠO KHỐI CHI TIẾT PHIM BEGIN ======
function parseMovieDetail(html, url) {
    log("parseMovieDetail[url]: \n" + url);
    try {
        // === BƯỚC 2: TRÍCH XUẤT THÔNG TIN PHIM ===  
        var $doc = _$(html);
        var id = url;
        var posterUrl = $doc.find('meta[property="og:image"]').attr("content");
        var backdropUrl = posterUrl;
        var title = $doc.find('meta[property="og:title"]').attr("content");;
        var originName = title;
        var description = decodeHTMLtext($doc.find('.detail-content-main').text());
        var director = "";
        var casts = "";
        var category = $doc.find("dt:content('Genre:')").next().text();;
        // menu category
        var duration = "";
        var status = $doc.find("dt:content('Status:')").next().text();
        var episode_current = "episode_current";
        var year = $doc.find("dt:content('Year:')").next().text();
        var quality = "";
        var rating = "";
        var country = $doc.find("dt:content('Country:')").next().text();
        var lang = $doc.find("dt:content('Episode:')").next().text();
        var extra = ""; //BASEAPI + "/sources?type="+tags+"&tmdbId=" + $data.tmdbId;
        /*
        // menu casts
        var merge = [];
        $doc.find("#extras:content('Diễn|viên:')").find("a").each(function(){
        merge.push("[" + this.attr("title") + "](" + this.attr("href") + ")");
        })
        var casts = merge.join(", ");
        */

        // menu casts
        /*
        // menu category
        var merge = [];
        $doc.find("#extras:content('Thể|loại:')").find("a").each(function(){
        merge.push("[" + this.attr("title") + "](" + this.attr("href") + ")");
        })
        var category = merge.join(", ");
        */
        var servers = [];
        var episodes = [];
        // Theme mới: danh sách tập nằm trong .fd-eps > a.fd-ep (href=/phim/<slug>/tap-N hoặc /tap-full)
        // Theme cũ: .page-tap li > a
        var $epAnchors = $doc.find(".fd-eps a.fd-ep");
        var useNewTheme = $epAnchors.length > 0;
        if (!useNewTheme) $epAnchors = $doc.find(".page-tap li a");

        $epAnchors.each(function(index) {
            var href = this.attr("href") || "";
            if (!href) return;
            var fullUrl = href.indexOf("http") === 0 ? href : (BASELINK + (href.indexOf("/") === 0 ? "" : "/") + href);
            var isFull = fullUrl.indexOf("-full") > -1 || /\/tap-full/.test(fullUrl);
            var txt = this.text().replace(/\s+/g, " ").trim();
            var mNum = txt.match(/\d+/);
            var epNum = mNum ? parseInt(mNum[0], 10) : (index + 1);
            var name, slug;
            if (isFull) {
                name = "Full";
                slug = "tap-full";
            } else {
                name = "Tập " + epNum;
                slug = "tap-" + epNum;
            }
            episodes.push({
                name: name,
                slug: slug,
                id: pltProxyUrl(fullUrl + "?server=1"),
                ids: [{
                    name: "Server 1",
                    url: pltProxyUrl(fullUrl + "?server=1")
                }, {
                    name: "Server 2",
                    url: pltProxyUrl(fullUrl + "?server=2")
                }, {
                    name: "Server 3",
                    url: pltProxyUrl(fullUrl + "?server=3")
                }, {
                    name: "Server 4",
                    url: pltProxyUrl(fullUrl + "?server=4")
                }]
            });
        });

        // Sắp xếp tập tăng dần theo số tập (giữ "Full" cuối)
        episodes.sort(function(a, b) {
            var na = a.slug === "tap-full" ? 99999 : (parseInt((a.slug.match(/\d+/) || [0])[0], 10) || 0);
            var nb = b.slug === "tap-full" ? 99999 : (parseInt((b.slug.match(/\d+/) || [0])[0], 10) || 0);
            return na - nb;
        });

        servers.push({
            name: "Server",
            episodes: episodes
        })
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
            extra: extra || ""
        });
        //console.log("Return Movie:\n" + $return)
        return $return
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
{

var __pltResolveCache = {};
if (typeof getparam !== "function") {
  function getparam(url, name) {
    var m = new RegExp("[?&]" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "=([^&#]*)", "i").exec(String(url || ""));
    if (!m) return "";
    try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
  }
}
function pltServerNo(url) {
  var m = String(url || "").match(/[?&]server=(\d+)/i);
  return m ? (parseInt(m[1], 10) || 1) : 1;
}
function pltDecodePlay2(link) {
  var s = String(link || "");
  if (s.indexOf("hash=") === -1) return "";
  var h = getparam(s, "hash");
  if (!h) return "";
  try {
    var out = BASE64.decode(h);
    return /^https?:\/\//i.test(out) ? out : "";
  } catch (e) { return ""; }
}
function pltResolveData(watchUrl) {
  var key = String(watchUrl || "");
  var now = Date.now();
  var hit = __pltResolveCache[key];
  if (hit && hit.data && (now - hit.at) < 300000) return hit.data;
  if (typeof httpRequest !== "function") return null;
  try {
    var rr = httpRequest(PLT_RESOLVER + "/resolve?u=" + encodeURIComponent(key), {
      method: "GET",
      headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36" },
      timeout: 30000
    });
    if (!rr || !rr.isSuccessful || !rr.body) return null;
    var data = JSON.parse(String(rr.body));
    if (data && (data.m3u8 || data.abyss || data.serverLinks)) {
      __pltResolveCache[key] = { at: now, data: data };
      return data;
    }
  } catch (e) { console.log("PLT resolve[err]: " + e); }
  return null;
}
function pltStreamJSON(watchUrl) {
  var watch = pltRealUrl(watchUrl);
  if (!watch || !/^https?:\/\//i.test(watch)) return "";
  var data = pltResolveData(watch);
  if (!data) return "";
  var server = pltServerNo(watch);
  var candidates = [];
  if (data.m3u8) candidates.push({ url: data.m3u8, mime: "application/x-mpegURL" });
  var links = data.serverLinks || [];
  for (var i = 0; i < links.length; i++) {
    var dec = pltDecodePlay2(links[i]);
    if (!dec) continue;
    if (/\.m3u8(?:[?#]|$)/i.test(dec)) candidates.push({ url: dec, mime: "application/x-mpegURL" });
    else if (/\.(mp4|webm)(?:[?#]|$)/i.test(dec)) candidates.push({ url: dec, mime: "video/mp4" });
  }
  var pick = candidates[0] || null;
  if (server > 1 && candidates.length > 1) pick = candidates[(server - 1) % candidates.length];
  if (!pick && data.abyss) pick = { url: String(data.abyss), mime: "", embed: false };
  if (!pick && data.m3u8) pick = { url: data.m3u8, mime: "application/x-mpegURL" };
  if (!pick) return "";
  var site = (BASEURL || "").replace(/\/+$/, "");
  return JSON.stringify({
    url: pick.url,
    mimeType: pick.mime || "application/x-mpegURL",
    isEmbed: false,
    headers: {
      "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
      "Referer": watch,
      "Origin": site
    },
    subtitles: []
  });
}
function getStreamLink(episodeId, datasend) {
  try { return pltStreamJSON(episodeId) || ""; } catch (e) { return ""; }
}

  function parseDetailResponse(html, url) {
  console.log("parseDetailResponse dang xu ly: " + url);
  try {
    var fast = pltStreamJSON(url);
    if (fast) return fast;
    var sourceHTML = html;
    var $doc = _$(sourceHTML);
    var stream = "";
    var mimeType = "video/mp4";
    var isEmbed = true;

    // Helper: 1 tầng decrypt. html -> link kế tiếp (vpm/play2/m3u8) hoặc "".
    // KHÔNG tự fetch lồng (native resolveEmbedChain sẽ fetch từng tầng — nhanh, ổn định).
    function _oneStep(pageHtml) {
      var du = extractAndDecryptM3u8(pageHtml);
      if (!du || du.indexOf("http") !== 0) return "";
      // play2.php?hash=<b64 m3u8> -> lấy m3u8 ngay
      if (du.indexOf("hash=") > -1) {
        var h = getparam(du, "hash");
        var m3u = h ? BASE64.decode(h) : "";
        if (m3u && m3u.indexOf("http") === 0) return m3u;
      }
      return du;
    }

    // ── BƯỚC 1: trang tập (tapN) chứa 1 khối CryptoJS -> vpm.php ──
    var next = _oneStep(sourceHTML);

    if (next) {
      if (next.indexOf(".m3u8") > -1) {
        stream = next; isEmbed = false; mimeType = "application/x-mpegURL";
      } else {
        // vpm.php: server cắt <head> nếu fetch rời rạc (session-bound) và máy không reach
        // baprangtv. Resolver worker làm trọn chuỗi (watch->vpm cùng session) và trả id abyss.
        // Ưu tiên native AbyssPlayer (playhydrax.com/?v=<id>) -> phát /sora/ bằng IP máy,
        // KHÔNG relay segment qua worker (tiết kiệm quota). Fallback: HLS relay worker.
        var watchReal = pltRealUrl(url);
        var abyssId = "";
        try {
          if (typeof httpRequest === "function") {
            var rr = httpRequest(PLT_RESOLVER + "/resolve?u=" + encodeURIComponent(watchReal), {
              method: "GET",
              headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36" }
            });
            if (rr && rr.isSuccessful && rr.body) {
              var rj = JSON.parse(String(rr.body));
              var ab = (rj && rj.abyss) ? String(rj.abyss) : "";
              var mv = ab.match(/[?&]v=([A-Za-z0-9_-]+)/);
              if (mv && mv[1]) abyssId = mv[1];
            }
          }
        } catch (e) { console.log("PLT resolve[err]: " + e); }
        if (abyssId) {
          var nativeAbyss = "https://playhydrax.com/?v=" + abyssId;
          console.log("PLT vpm gate -> Abyss native " + nativeAbyss);
          return JSON.stringify({
            url: nativeAbyss,
            isEmbed: false,
            mimeType: "",
            headers: { "Referer": "https://abysscdn.com/" },
            subtitles: []
          });
        }
        // Fallback: HLS relay worker (bóc prefix PNG segment)
        var hlsRelay = PLT_RESOLVER + "/hls.m3u8?u=" + encodeURIComponent(watchReal);
        console.log("PLT vpm gate -> HLS relay fallback " + hlsRelay);
        return JSON.stringify({
          url: hlsRelay,
          isEmbed: false,
          mimeType: "application/x-mpegURL",
          headers: {
            "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36"
          },
          subtitles: []
        });
      }
    }

    // ── Dự phòng: nếu trang tập có sẵn #vb_server_list (không có CryptoJS) ──
    if (!stream) {
      var serverMatch = url.match(/server=(\d+)/i);
      var server = serverMatch ? parseInt(serverMatch[1], 10) : 1;

      var links = [];
      $doc.find("#vb_server_list span").each(function() {
        var string = this.attr("onclick") || "";
        var match = string.match(/["'](https?:\/\/[^"']+)["']/i);
        if (match && match[1]) {
          links.push(match[1].replace(/&amp;/g, "&"));
        }
      });

      function processLink(linkUrl) {
        if (!linkUrl) return "";
        if (linkUrl.indexOf("player-cdn.com") !== -1) {
          var vMatch = linkUrl.match(/[?&]v=([^&]+)/i);
          if (vMatch && vMatch[1]) {
            return "https://sc.k-20.xyz/stream/series/clbpx:lo2b09rr074-2q1390mfi:" + vMatch[1] + ".json";
          }
        }
        return linkUrl;
      }

      function getPriorityLink(linkArray) {
        if (!linkArray || linkArray.length === 0) return "";
        var p1 = linkArray.find(function(l) { return l.indexOf("1phim23.com") !== -1 || l.indexOf("1phim25.com") !== -1; });
        var p2 = linkArray.find(function(l) { return l.indexOf("cdn.loadvid.com") !== -1; });
        var p3 = linkArray.find(function(l) { return l.indexOf("player-cdn.com") !== -1; });
        if (p1) return p1;
        if (p2) return p2;
        if (p3) return p3;
        return linkArray[0];
      }

      if (server === 1) {
        var primelink = $doc.find("#vb_server_list .activelive").attr("data-url");
        if (primelink) {
          stream = processLink(primelink.replace(/&amp;/g, "&"));
        } else {
          stream = processLink(getPriorityLink(links));
        }
      } else {
        var targetIndex = server - 1;
        if (links.length > targetIndex && links[targetIndex]) {
          
          if (links[targetIndex].indexOf("player-cdn.com") !== -1) {
          var vMatch = links[targetIndex].match(/[?&]v=([^&]+)/i);
          if (vMatch && vMatch[1]) {
              stream = "https://abysscdn.com/?v="  + vMatch[1];
              mimeType = "video/mp4";
              isEmbed = false;
            }
          }
          stream = processLink(links[targetIndex]);
          
        } else {
          stream = processLink(getPriorityLink(links));
        }
      }
    }

    if (!stream) {
      stream = url;
    }

    console.log("parseDetailResponse fetch\n" + stream);

    var $return = JSON.stringify({
      url: stream,
      mimeType: mimeType,
      isEmbed: isEmbed,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": BASEURL + "/",
        "Origin": BASEURL
      }
    });

    console.log("Return Parse:\n" + $return);
    return $return;

  } catch (e) {
    console.log("parseDetailResponse[err]:\n " + e);
    return JSON.stringify({ 
      url: "https://vaxplugin.alokillgtv.workers.dev/blankvd.mp4", 
      mimeType: "video/mp4", 
      isEmbed: false, 
      headers: {}, 
      subtitles: [] 
    });
  }
}

function extractAndDecryptM3u8(htmlString) {
  try {
    if (!htmlString || typeof htmlString !== "string") return "";
    var regex = /CryptoJSAesDecrypt\s*\(\s*['"`]([^'"`]+)['"`]\s*,\s*[`'"]?\s*(\{[\s\S]*?"ciphertext"[\s\S]*?\})\s*[`'"]?\s*\)/i;
    var match = htmlString.match(regex);
    if (!match) return "";

    var passphrase = match[1];
    var encryptedJsonStr = match[2].replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    return CryptoJSAesDecrypt(passphrase, encryptedJsonStr);
  } catch (e) {
    console.error("Lỗi extractAndDecryptM3u8:", e);
    return "";
  }
}
  
function parseEmbedResponse(html, url) {
  console.log("parseEmbedResponse [url]: " + url);
  try {
    var stream = "";
    var mimeType = "application/x-mpegURL";
    var referer = BASEURL;
    var isEmbed = false;

    // 1 tầng: html hiện tại -> link kế tiếp. play2.php?hash -> bóc m3u8 luôn.
    function _oneStep(pageHtml) {
      var du = extractAndDecryptM3u8(pageHtml);
      if (!du || du.indexOf("http") !== 0) return "";
      if (du.indexOf("hash=") > -1) {
        var h = getparam(du, "hash");
        var m3u = h ? BASE64.decode(h) : "";
        if (m3u && m3u.indexOf("http") === 0) return m3u;
      }
      return du;
    }

    // 0. url đã là m3u8 / play2 hash trực tiếp
    if (url.indexOf(".m3u8") > -1) { stream = url; isEmbed = false; }
    else if (url.indexOf("hash=") > -1) {
      var h0 = getparam(url, "hash");
      var m0 = h0 ? BASE64.decode(h0) : "";
      if (m0 && m0.indexOf("http") === 0) { stream = m0; isEmbed = false; }
    }

    // 1. Decrypt trang hiện tại 1 tầng
    if (!stream) {
      var next = _oneStep(html);
      if (next) {
        if (next.indexOf(".m3u8") > -1) { stream = next; isEmbed = false; }
        else { stream = next; isEmbed = true; }  // vpm/play2 trung gian -> native fetch tiếp
      }
    }

    // 2. cdn.loadvid.com (trang player)
    if (!stream && url.indexOf("cdn.loadvid.com") > -1) {
      stream = url; referer = "https://cdn.loadvid.com"; isEmbed = true;
    }
    // 3. k-20 (JSON stream)
    if (!stream && url.indexOf("k-20") > -1) {
      try {
        var $data = typeof html === "string" ? JSON.parse(html) : html;
        if ($data && $data.streams && $data.streams.length > 0) {
          stream = $data.streams[0].url; isEmbed = false; mimeType = "video/mp4";
        }
      } catch (e2) {}
    }

    // Không ra media -> giữ isEmbed=true (KHÔNG nạp HTML vào player).
    if (!stream) { stream = url; isEmbed = true; }
    if (!/\.(m3u8|mp4|mpd)([?#]|$)/i.test(stream)) { isEmbed = true; }

    console.log("parseEmbedResponse fetch\n" + stream + " | isEmbed=" + isEmbed);

    var $return = JSON.stringify({
      url: stream,
      mimeType: isEmbed ? "" : mimeType,
      isEmbed: isEmbed,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": referer + "/",
        "Origin": referer
      }
    });

    console.log("Return Embed:\n" + $return);
    return $return;

  } catch (e) {
    console.log("[Lỗi parseEmbedResponse]", e);
    return JSON.stringify({ 
      url: "", 
      mimeType: "", 
      isEmbed: false, 
      headers: {}, 
      subtitles: [] 
    });
  }
}
} // parseDetailResponse, parseEmbedResponse
// ===== HÀM TẠO XỬ LÝ STREAM PHIM END ======



// ==== HIDEMENU ====
{
// ## Hàm Hỗ Trợ. Hide function
function iframe64(url){
  var html = `
  <html><style>body, html { margin: 0; padding: 0; width: 100%; height: 100%; background: #000; overflow: hidden; }iframe { width: 100%; height: 100%; object-fit: contain; }</style><body style='margin:0;padding:0;background:#000;'><iframe id='player' src='${url}' scrolling='no' frameborder='0' class='openloadvideo lab-pinned-child' allowfullscreen='true' webkitallowfullscreen='true' mozallowfullscreen='true' name='watch'></iframe></body></html>
  `;
  return "data:text/html;base64," + BASE64.encode(html);
  
}
  
  function getUrlDetail(slug) {
      try {
          if (!slug) return "";
          if (slug.indexOf('http') === 0) return pltProxyUrl(slug);
          var detailUrl = BASEURL + "/" + slug;
          log("getUrlDetail[url]: \n" + detailUrl);
          return pltProxyUrl(detailUrl);
      } catch (e) {
          log("getUrlDetail[err]:\n " + e);
          return "";
      }
  }
  function getUrlCategories() { 
      try {
          log("getUrlCategories[url]: \n" + BASEURL);
          return pltProxyUrl(BASEURL); 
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
  function log(msg) {console.log(msg);}
}
// ==== HIDEMENU ====


BASEURL = "https://koreanpornmovie.com";
DEV = "false";
var popup_html = "";
function getManifest() {
    return JSON.stringify({
        "id": "koreaporn",          
        "name": "Sex Hàn [XXX]",
        "description": "Nguồn XXX Hay",
        "version": "2.3",      
        "info": "",
        "baseUrl": "https://koreanpornmovie.com",
        "iconUrl": "https://vaxplugin.alokillgtv.workers.dev/img/icon2/koreaporn.png", 
        "isEnabled": true,
        "isAdult": true,
        "layoutType": "HORIZONTAL",
        "author": "Alokillgtv",
        popup_html: popup_html,
        "type": "VIDEO",
        "playerType": "auto"
    });
}

function log(msg) {
  	if(DEV){
			if (typeof console !== 'undefined' && console.log) {
          console.log("[" + BASEURL.replace(/^(https?:\/\/)?(www\.)?/, "") + "]: " + msg);
      }
    }
}


function getHomeSections() {
    try {
        return JSON.stringify([
            { "slug": "/?filter=latest", "title": "Hàng Mới", "type": "Grid" }
        ]);
    } catch (e) {
        log("getHomeSections[err]:\n " + e);
    }
}

function getPrimaryCategories() {
    try {
        var listurl = getLISTmenu();
        var menulist = buildMenu(listurl);
        return JSON.stringify(menulist);
    } catch (e) {
        log("getPrimaryCategories[err]:\n " + e);
    }
}

function getFilterConfig() {
    try {
        var listurl = getLISTmenu();
        var menulist = buildMenu(listurl);
        return JSON.stringify({
            category: menulist
        });
    } catch (e) {
        log("getFilterConfig[err]:\n " + e);
    }
}

function getUrlList(slug, filtersJson) {
    try {
        if (slug && slug.indexOf("http") > -1 || slug.indexOf("?s=") > -1) {
            log("getUrlList[url]: \n" + slug);
            return slug;
        }
        let page = 1;
        let path = slug || "";
        
        if (filtersJson) {
            let fixedJson = filtersJson.replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
                .replace(/:,/g, ':');
            
            try {
                let filters = JSON.parse(fixedJson);
                page = parseInt(filters.page) || 1;
                
                if (filters.category) {
                    if (Array.isArray(filters.category) && filters.category.length > 0) {
                        path = filters.category[0].slug;
                    } else if (typeof filters.category === 'string') {
                        path = filters.category;
                    }
                }
            } catch (jsonErr) {
                // Ignore inner json parse error
            }
        }
        
        let resultUrl = BASEURL;
        if (path) {
            resultUrl += path;
        }
        if (page > 1 && resultUrl.indexOf("filter=latest") == -1) {
            resultUrl += "page/" + page + "/";
        }
        if (page > 1 && resultUrl.indexOf("filter=latest") > -1) {
            resultUrl = BASEURL + "/page/" + page + path;
        }
        if (page == 1 && resultUrl.indexOf("filter=latest") > -1) {
            resultUrl = BASEURL + path;
        }
        
        let finalUrl = resultUrl.replace(/([^:]\/)\/+/g, "$1");
        log("getUrlList[url]: \n" + finalUrl);
        return finalUrl;
        
    } catch (e) {
        log("getUrlList[err]:\n " + e);
        let fallback = BASEURL + (slug ? "/" + slug : "");
        let finalFallback = fallback.replace(/([^:]\/)\/+/g, "$1");
        log("getUrlList[url]: \n" + finalFallback);
        return finalFallback;
    }
}

function getUrlSearch(keyword, filtersJson) {
    try {
         var page = 1;
            if (filtersJson) {
                var fixedJson = filtersJson.replace(/([{,])\s*([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
                    .replace(/:,/g, ':');
                var filters = JSON.parse(fixedJson);
                page = parseInt(filters.page) || 1;
                var url = BASEURL + "/page/" + page + "/?s=" + encodeURIComponent(keyword);
                log("getUrlSearch[url]: \n" + url);
                return url
                
            }
        
        var url =  BASEURL + "/?s=" + encodeURIComponent(keyword);
        log("getUrlSearch[url]: \n" + url);
        return url;
    } catch (e) {
        log("getUrlSearch[err]:\n " + e);
    }
}

function getUrlDetail(slug) {
    try {
        if (!slug) {
            log("getUrlDetail[url]: \n");
            return "";
        }
        if (slug.indexOf('http') === 0) {
            log("getUrlDetail[url]: \n" + slug);
            return slug;
        }
        var url = BASEURL + slug;
        log("getUrlDetail[url]: \n" + url);
        return url;
    } catch (e) {
        log("getUrlDetail[err]:\n " + e);
    }
}

function getUrlCategories() {
    try {
        var url = BASEURL;
        log("getUrlCategories[url]: \n" + url);
        return url;
    } catch (e) {
        log("getUrlCategories[err]:\n " + e);
    }
}

function getUrlCountries() {
    try {
        log("getUrlCountries[url]: \n");
        return "";
    } catch (e) {
        log("getUrlCountries[err]:\n " + e);
    }
}

function getUrlYears() {
    try {
        log("getUrlYears[url]: \n");
        return "";
    } catch (e) {
        log("getUrlYears[err]:\n " + e);
    }
}

function parseListResponse(html, $url) {
    try {
        var items = [];
        var regexList = `
data-main-thumb=["']([^"']+)["'][\\s\\S]*?
href="([^"']+)"[\\s\\S]*?
title=["']([^"']+)["']
`;
        regexList = regexList.replace(/\r|\n|\t/g, "");
        regmath = new RegExp(regexList, "g");
        var matchList;
        while ((matchList = regmath.exec(html)) !== null) {
            if (matchList[2] && matchList[2].indexOf("http") > -1) {
                var cleanThumb = matchList[1].replace(/&amp;/g, '&');
                
                items.push({
                    "id": matchList[2],
                    "title": matchList[3].trim(),
                    "posterUrl": cleanThumb,
                    "backdropUrl": cleanThumb
                });
            }
        }
        
        var totalPages = 999;
        var currentPage = 1;
        
        return JSON.stringify({
            "items": items,
            "pagination": { "currentPage": currentPage, "totalPages": totalPages }
        });
    } catch (e) {
        log("parseListResponse[err]:\n " + e);
        var items = [];
        items.push({
            "id": $url,
            "title": "Lỗi: " + e,
            "posterUrl": "",
            "backdropUrl": ""
        });
        return JSON.stringify({ "items": items, "pagination": { "currentPage": 1, "totalPages": 1 } });
    }
}

function parseSearchResponse(html) {
    try {
        return parseListResponse(html);
    } catch (e) {
        log("parseSearchResponse[err]:\n " + e);
    }
}

function parseMovieDetail(html, $url) {
    try {
        var lurl = "";
        var limg = "";
        var lname = "Đang cập nhật...";
        var ldes = "Không có mô tả.";
        var streamUrl = "";

        var rmatch = html.match(/link\s+rel="canonical"\s+href=["']([^"]+)["']/i);
        if (rmatch && rmatch[1]) { lurl = rmatch[1] }

        rmatch = html.match(/property=["']og:image["']\s+content=["']([^"]+)["']/i);
        if (rmatch && rmatch[1]) { limg = rmatch[1]; }

        rmatch = html.match(/<title>([^<]+)/i);
        if (rmatch && rmatch[1]) { lname = rmatch[1]; }

        rmatch = html.match(/meta\s+property=["']og:description["']\s+content=["']([^"]+)["']/i);
        if (rmatch && rmatch[1]) { ldes = rmatch[1]; }

        var epi = [];
        // Trang chi tiet luon co 1 tap = chinh URL trang (parseDetailResponse se bóc mp4).
        epi.push({ id: $url, name: "Full", slug: "full" });
        
        return JSON.stringify({
            id: $url,
            title: lname,
            posterUrl: limg,
            backdropUrl: limg,
            description: ldes + "\r\n\r\n" + limg + "\r\n\r\n"  + "\r\n\r\n" + JSON.stringify(epi),
            servers: [
                {
                    name: "Servers: ",
                    episodes: epi
                }
            ],
            quality: "HD",
            year: 2026,
            rating: 8.5,
            status: "Full",
            duration: "N/A",
            casts: "N/A",
            director: "N/A",
            category: "18+"
        });
    } catch (e) {
        log("parseMovieDetail[err]:\n " + e);
    }
}

function parseDetailResponse(html, url) {
    try {
        console.log("parseDetailResponse: " + url);
        var page = String(html || "");
        var streamUrl = "";

        // 1) Meta itemprop="contentUrl" -> MP4 truc tiep (khong ma hoa entity).
        var m = page.match(/<meta[^>]+itemprop=["']contentUrl["'][^>]+content=["']([^"']+)["']/i);
        // 2) Dang HTML-entity trong iframe srcdoc: &lt;source src=&quot;...mp4&quot;
        if (!m) m = page.match(/&lt;source\s+src=&quot;([^&]+?)&quot;/i);
        // 3) Dang thuong: <source src="...mp4"> hoac <video src>
        if (!m) m = page.match(/<source\s+src=["']([^"']+)["']/i);
        if (!m) m = page.match(/<video[^>]+src=["']([^"']+)["']/i);
        // 4) Kieu cu: responsive-player iframe src
        if (!m) m = page.match(/responsive-player[\s\S]*?iframe[\s\S]*?src=["']([^"']+)["']/i);

        if (m && m[1]) streamUrl = m[1].replace(/&amp;/g, "&").replace(/&quot;/g, '"').trim();

        var isMp4 = /\.mp4(?:[?#]|$)/i.test(streamUrl);
        console.log("[koreaporn] stream: " + streamUrl);
        if (!streamUrl) return JSON.stringify({ url: "", isEmbed: false, headers: {}, subtitles: [] });
        return JSON.stringify({
            url: streamUrl,
            isEmbed: false,
            mimeType: isMp4 ? "video/mp4" : "application/x-mpegURL",
            headers: {
                "Referer": BASEURL + "/",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            },
            subtitles: []
        });
    } catch (e) {
        log("parseDetailResponse[err]:\n " + e);
        return JSON.stringify({ "url": "", "isEmbed": false, "headers": {}, "subtitles": [] });
    }
}

function parseEmbedResponse(html, sourceUrl) {
    try {
        console.log("parseEmbedResponse: " + sourceUrl)
        var videoUrl = sourceUrl;
        var linkvid = html.match(/source\ssrc=["']([^"']+)["']/i);
        if (linkvid && linkvid[1]) {
            videoUrl = linkvid[1];
        }
        console.log("videoUrl: " + videoUrl);
        return JSON.stringify({
          "url": videoUrl,
          "isEmbed": false,
          "mimeType": "video/mp4",
          "headers": {
            "Referer": BASEURL,
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
          },
          "subtitles": []
        });
    } catch (e) {
        log("parseEmbedResponse[err]:\n " + e);
        return JSON.stringify({ url: "", isEmbed: false });
    }
}

function parseCategoriesResponse(apiResponseJson) {
    try {
        var listurl = getLISTmenu();
        var menulist = buildMenu(listurl);
        return JSON.stringify(menulist);
    } catch (e) {
        log("parseCategoriesResponse[err]:\n " + e);
    }
}

function parseCountriesResponse(html) {
    try {
        return "[]";
    } catch (e) {
        log("parseCountriesResponse[err]:\n " + e);
    }
}

function parseYearsResponse(html) {
    try {
        return "[]";
    } catch (e) {
        log("parseYearsResponse[err]:\n " + e);
    }
}

function getLISTmenu() {
    try {
        return `
/tag/anal/@@Lỗ Nhị
/tag/beautiful/@@Gái Đẹp
/tag/big-tit/@@Vú Bự
/tag/chinese/@@Trung Quốc
/tag/korea/@@Hàn Quốc
/tag/Japan/@@Nhật Bản
/tag/gay/@@Gay
/tag/full-movie/@@Movie
/tag/gangbang/@@Tập Thể
/tag/big-boobs/@@Cu Bự
`;
    } catch (e) {
        log("getLISTmenu[err]:\n " + e);
    }
}

function buildMenu(listurl) {
    try {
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
    } catch (e) {
        log("buildMenu[err]:\n " + e);
    }
}

// ShareLink Privacy Cleaner for Loon 3.5+ (v1.1)
// - Lossless query stripping for share-identity & tracking params (preserves xsec_token/xsec_source)
// - Request hook: 302 clean redirect for browser HTML navigations, silent rewrite otherwise
// - Response hook: scrubs short-link 30x Location headers (incl. Netease hash routes) with lowercase H2 dedup

const BYPASS_PATH_RE = /\/(?:oauth2?|authorize|login|signin|sign-?in|sso|auth|callback|passport|pay|checkout|api|graphql|ajax)\b/i;

const UNIVERSAL_EXACT = new Set([
  "fbclid", "gclid", "dclid", "gbraid", "wbraid", "msclkid", "yclid", "ttclid", "twclid",
  "li_fat_id", "mc_cid", "mc_eid", "igshid", "igsh", "_ga", "_gl", "_hsenc", "_hsmi",
  "mkt_tok", "vero_id", "oly_enc_id", "oly_anon_id", "spm_id_from",
]);

const UNIVERSAL_PREFIXES = ["utm_"];

const HOST_RULES = [
  {
    match: (h) => h === "open.spotify.com" || h === "spotify.link",
    exact: new Set(["si", "context", "pt", "pi", "nd", "dlsi", "flow_ctx", "referral"]),
  },
  {
    match: (h) => h === "music.163.com" || h === "y.music.163.com" || h === "163cn.tv",
    exact: new Set([
      "userid", "uct", "uct2", "dlt", "app_version", "sc", "tn",
      "fx-wechatnew", "fx-wxqd", "fx-wordpos", "fx-listentogether",
      "h5_downloadvipgift", "playeruimodeid", "thirdfrom", "from", "share_source", "source",
    ]),
  },
  {
    match: (h) => h === "douyin.com" || h === "www.douyin.com" || h === "www.iesdouyin.com" || h === "v.douyin.com",
    exact: new Set([
      "u_code", "sec_uid", "share_uid", "did", "iid", "timestamp", "app", "from_ssr",
      "enter_from", "previous_page", "extra_params", "share_sign", "share_version",
      "share_track_info", "with_sec_did", "titletype", "ts", "from", "is_from_webapp",
      "sender_device", "sender_web_id", "web_rid", "ug_btm", "social_share_type",
    ]),
  },
  {
    match: (h) => h === "weibo.com" || h === "www.weibo.com" || h === "m.weibo.cn" || h === "weibo.cn" || h === "t.cn",
    exact: new Set([
      "luicode", "lfid", "u", "wm", "mark_id", "sourcetype", "featurecode", "from",
      "s_channel", "s_trans", "jumpfrom", "sudaref", "display", "retcode", "ua", "is_all",
    ]),
  },
  {
    match: (h) => h === "bilibili.com" || h === "www.bilibili.com" || h === "m.bilibili.com" || h === "b23.tv",
    exact: new Set([
      "vd_source", "spm_id_from", "from_spmid", "share_source", "share_medium", "share_plat",
      "share_session_id", "share_tag", "share_times", "share_from", "buvid", "bbid", "ts",
      "mid", "unique_k", "is_story_h5", "up_id", "plat_id", "broadcast_type", "referfrom",
      "from", "seid", "csource", "launch_id", "live_from", "vt", "from_source",
    ]),
  },
  {
    match: (h) => h === "xiaohongshu.com" || h === "www.xiaohongshu.com" || h === "xhslink.com",
    // Keep xsec_token, xsec_source, type so notes remain accessible
    exact: new Set([
      "app_uid", "appuid", "share_from_user_hidden", "xhsshare", "author_share", "apptime",
      "share_id", "shareredid", "exsource", "share_channel", "share_link_type", "wechatwid", "wechatsns",
    ]),
  },
  {
    match: (h) => h === "youtube.com" || h === "www.youtube.com" || h === "m.youtube.com" || h === "youtu.be",
    exact: new Set(["si", "pp", "feature", "kw", "app", "embeds_referring_euri", "source_ve_path"]),
  },
  {
    match: (h) => h === "x.com" || h === "twitter.com",
    exact: new Set(["s", "t", "ref_src", "ref_url", "src", "cxt", "cn", "ref"]),
  },
  {
    match: (h) => h === "www.zhihu.com" || h === "zhuanlan.zhihu.com",
    exact: new Set([
      "utm_oi", "utm_psn", "utm_id", "utm_division", "share_code",
      "hybrid_search_source", "hybrid_search_extra", "hb_search_extra",
    ]),
  },
  {
    match: (h) => h === "item.taobao.com" || h === "detail.tmall.com" || h === "m.tb.cn",
    exact: new Set([
      "spm", "scm", "abbucket", "ns", "ut_sk", "sourcetype", "suid", "shareuniqueid", "un",
      "share_crt_v", "un_site", "sp_tk", "cpp", "shareurl", "short_name", "bxsign", "tk",
      "sm", "app", "pvid", "algo_pvid", "algo_exp_id", "xxc", "pricetid",
    ]),
  },
  {
    match: (h) => h === "item.jd.com" || h === "item.m.jd.com",
    exact: new Set([
      "utm_user", "ad_od", "gx", "gxd", "share_source", "share_from", "un_area", "cu", "ptag",
    ]),
  },
  {
    match: (h) => h === "mp.weixin.qq.com",
    // Keep __biz, mid, idx, sn, chksm, src, timestamp, ver, signature, pass_ticket, exportkey
    exact: new Set([
      "poc_token", "scene", "subscene", "clicktime", "enterid", "ascene", "from",
      "isappinstalled", "sharer_shareinfo", "sharer_shareinfo_first", "sharer_sharetime",
      "mpshare", "srcid", "wx_header",
    ]),
  },
  {
    match: (h) => h === "y.qq.com" || h === "c6.y.qq.com" || h === "i.y.qq.com",
    exact: new Set([
      "uin", "share_uid", "adtag", "openinqqmusic", "source", "from", "fromtag", "g_f",
      "channelid", "shareid",
    ]),
  },
  {
    match: (h) => h === "mobile.yangkeduo.com" || h === "yangkeduo.com",
    exact: new Set([
      "refer_share_id", "refer_share_uin", "refer_share_channel", "refer_share_suin",
      "_oak_share_detail_id", "_oak_share_time", "_oak_share_snapshot_num", "_wv", "_wvx",
      "pxq_secret_key", "share_uin", "uin", "page_from", "refer_page_name", "refer_page_id",
      "refer_page_sn", "refer_page_el_sn", "_x_cid", "_x_src",
    ]),
  },
  {
    match: (h) => h === "goofish.com" || h === "m.goofish.com" || h === "www.goofish.com",
    exact: new Set([
      "ut_sk", "spm", "sourcetype", "suid", "shareuniqueid", "un", "share_crt_v", "un_site",
      "sp_tk", "cpp", "shareurl", "short_name", "bxsign", "tk", "sm", "app", "forceflush", "from",
    ]),
  },
  {
    match: (h) => h === "www.douban.com" || h === "m.douban.com" || h === "movie.douban.com" || h === "book.douban.com",
    exact: new Set(["_i", "dt_dapp", "dt_platform", "dt_time_source", "from", "_spm_id", "share_source"]),
  },
  {
    match: (h) => h === "v.kuaishou.com" || h === "www.kuaishou.com" || h === "m.gifshow.com",
    exact: new Set([
      "fid", "cc", "sharetoken", "shareobjectid", "sharemethod", "kpn", "subbiz", "shareid",
      "sharemode", "apptype", "shareurlopen", "shareurlopened", "timestamp", "hyid", "et",
      "shareitemid", "shareitemtype", "shareresourcetype", "userid", "did", "client_key",
    ]),
  },
  {
    match: (h) => h === "dpurl.cn" || h === "m.dianping.com" || h === "i.meituan.com",
    exact: new Set([
      "share_id", "shareid", "sharertoken", "userid", "uid", "from", "source", "app",
      "dpshare", "utm_fromapp", "lch", "mt_share_id",
    ]),
  },
  {
    match: (h) => h === "www.smzdm.com" || h === "m.smzdm.com" || h === "post.smzdm.com",
    exact: new Set(["zdm_ss", "from", "send_by", "invite_code", "source"]),
  },
  {
    match: (h) => h === "vt.tiktok.com" || h === "vm.tiktok.com" || h === "www.tiktok.com" || h === "m.tiktok.com",
    exact: new Set([
      "_r", "_t", "is_from_webapp", "sender_device", "sender_web_id", "is_copy_url", "u_code",
      "sec_uid", "share_app_id", "share_item_id", "share_link_id", "social_sharing", "tt_from",
      "checksum", "timestamp", "user_id", "preview_pb", "sharer_language",
    ]),
  },
  {
    match: (h) => h === "www.instagram.com" || h === "instagram.com",
    // Keep img_index for carousel position
    exact: new Set(["igsh", "igshid"]),
  },
  {
    match: (h) => h === "www.reddit.com" || h === "reddit.com" || h === "old.reddit.com",
    // Keep context for comment thread context
    exact: new Set(["share_id", "rdt", "ref", "ref_source", "ref_campaign"]),
  },
  {
    match: (h) => h === "www.threads.net" || h === "www.threads.com",
    exact: new Set(["xmt", "slof", "igsh", "igshid"]),
  },
  {
    match: (h) => h === "www.amazon.com" || h === "www.amazon.co.jp" || h === "www.amazon.co.uk" || h === "a.co" || h === "amzn.to",
    exact: new Set([
      "ref", "ref_", "tag", "qid", "sr", "keywords", "dib", "dib_tag", "sprefix", "crid",
      "pd_rd_w", "pd_rd_wg", "pd_rd_r", "pf_rd_p", "pf_rd_r", "pf_rd_s", "pf_rd_t", "pf_rd_i",
      "pf_rd_m", "content-id", "linkcode", "linkid", "camp", "creative", "creativeasin",
      "hvadid", "hvdev", "hvlocphy", "hvnetw", "hvqmt", "hvrand", "hvtargid", "hydadcr", "mcid",
    ]),
  },
];

function unquote(v, fallback) {
  if (v === undefined || v === null || v === "") return fallback;
  return String(v).trim().replace(/^["']|["']$/g, "") || fallback;
}

function toBool(v, fallback) {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") {
    const s = unquote(v, "").toLowerCase();
    if (s === "true" || s === "1") return true;
    if (s === "false" || s === "0") return false;
  }
  return fallback;
}

function parseArgs(raw) {
  let obj = {};
  if (raw && typeof raw === "object") {
    obj = raw;
  } else if (typeof raw === "string" && raw.trim()) {
    const s = raw.trim();
    if (s.startsWith("{")) {
      try {
        obj = JSON.parse(s);
      } catch (_) {}
    } else {
      s.split("&").forEach((pair) => {
        const idx = pair.indexOf("=");
        if (idx > 0) {
          obj[decodeURIComponent(pair.slice(0, idx).trim())] = decodeURIComponent(pair.slice(idx + 1).trim());
        }
      });
    }
  }
  return {
    enable: toBool(obj.enable, true),
    browserRedirect: toBool(obj.browserRedirect, true),
    cleanShortLink: toBool(obj.cleanShortLink, true),
    cleanUniversal: toBool(obj.cleanUniversal, true),
    debugLog: toBool(obj.debugLog, false),
  };
}

function getHeader(headers, name) {
  if (!headers) return "";
  const target = name.toLowerCase();
  for (const k of Object.keys(headers)) {
    if (k.toLowerCase() === target) return String(headers[k] || "");
  }
  return "";
}

function deleteHeaders(headers, names) {
  const out = Object.assign({}, headers || {});
  const lower = new Set(names.map((n) => n.toLowerCase()));
  for (const k of Object.keys(out)) {
    if (lower.has(k.toLowerCase())) delete out[k];
  }
  return out;
}

function cleanRedirectHeaders(headers, newLocation) {
  const h = deleteHeaders(headers, ["Location", "Cache-Control"]);
  h["location"] = newLocation;
  h["cache-control"] = "no-store";
  return h;
}

function safeDecodeKey(k) {
  try {
    return decodeURIComponent(k);
  } catch (_) {
    return k;
  }
}

function shouldStripKey(keyLower, hostRule, cleanUniversal) {
  if (hostRule && hostRule.exact.has(keyLower)) return true;
  if (cleanUniversal) {
    if (UNIVERSAL_EXACT.has(keyLower)) return true;
    for (let i = 0; i < UNIVERSAL_PREFIXES.length; i++) {
      if (keyLower.startsWith(UNIVERSAL_PREFIXES[i])) return true;
    }
  }
  return false;
}

function cleanQueryString(qs, host, cfg) {
  if (!qs) return { query: "", removed: [] };
  const hostRule = HOST_RULES.find((r) => r.match(host)) || null;
  const parts = qs.split("&");
  const kept = [];
  const removed = [];
  for (let i = 0; i < parts.length; i++) {
    const token = parts[i];
    if (!token) continue;
    const eq = token.indexOf("=");
    const rawKey = eq >= 0 ? token.slice(0, eq) : token;
    const keyLower = safeDecodeKey(rawKey).toLowerCase();
    if (shouldStripKey(keyLower, hostRule, cfg.cleanUniversal)) {
      removed.push(rawKey);
    } else {
      kept.push(token);
    }
  }
  return { query: kept.join("&"), removed };
}

function cleanUrl(rawUrl, cfg) {
  const opts = cfg || { cleanUniversal: true };
  const m = String(rawUrl || "").match(/^(https?):\/\/([^\/?#]+)([^?#]*)(\?[^#]*)?(#.*)?$/i);
  if (!m) return { changed: false, url: rawUrl, removed: [] };

  const proto = m[1];
  const authority = m[2];
  const host = authority.toLowerCase().replace(/:\d+$/, "");
  const pathname = m[3] || "";
  const queryPart = m[4] || "";
  let hashPart = m[5] || "";

  if (BYPASS_PATH_RE.test(pathname)) {
    return { changed: false, url: rawUrl, removed: [] };
  }

  let removed = [];
  let newQuery = queryPart;
  if (queryPart.length > 1) {
    const res = cleanQueryString(queryPart.slice(1), host, opts);
    removed = removed.concat(res.removed);
    newQuery = res.query ? `?${res.query}` : "";
  }

  // Netease SPA hash routes carry tracking params like #/song?id=123&userid=999
  if ((host === "music.163.com" || host === "y.music.163.com") && hashPart.includes("?")) {
    const qIdx = hashPart.indexOf("?");
    const hashPath = hashPart.slice(0, qIdx);
    const hashQs = hashPart.slice(qIdx + 1);
    const res = cleanQueryString(hashQs, host, opts);
    removed = removed.concat(res.removed);
    hashPart = res.query ? `${hashPath}?${res.query}` : hashPath;
  }

  const out = `${proto}://${authority}${pathname}${newQuery}${hashPart}`;
  return { changed: out !== rawUrl, url: out, removed };
}

function resolveLocation(loc, baseUrl) {
  const target = String(loc || "").trim();
  if (!target) return "";
  if (/^https?:\/\//i.test(target)) return target;
  const bm = String(baseUrl || "").match(/^(https?:)\/\/([^\/?#]+)([^?#]*)/i);
  if (!bm) return target;
  if (target.startsWith("//")) return `${bm[1]}${target}`;
  if (target.startsWith("/")) return `${bm[1]}//${bm[2]}${target}`;
  const dir = (bm[3] || "/").replace(/[^\/]*$/, "");
  return `${bm[1]}//${bm[2]}${dir}${target}`;
}

function main() {
  const cfg = parseArgs(typeof $argument !== "undefined" ? $argument : undefined);
  const debug = (msg) => {
    if (cfg.debugLog) console.log(`[LinkClean] ${msg}`);
  };

  if (!cfg.enable) {
    $done({});
    return;
  }

  if (typeof $response === "undefined") {
    const method = String($request?.method || "GET").toUpperCase();
    if (method !== "GET" && method !== "HEAD") {
      $done({});
      return;
    }
    const url = String($request?.url || "");
    const res = cleanUrl(url, cfg);
    if (!res.changed) {
      $done({});
      return;
    }
    const accept = getHeader($request?.headers, "Accept").toLowerCase();
    if (cfg.browserRedirect && method === "GET" && accept.includes("text/html")) {
      debug(`302 clean removed=[${res.removed.join(",")}] -> ${res.url}`);
      $done({
        response: {
          status: 302,
          headers: { Location: res.url, "Cache-Control": "no-store" },
        },
      });
      return;
    }
    debug(`rewrite removed=[${res.removed.join(",")}] -> ${res.url}`);
    $done({ url: res.url });
    return;
  }

  if (!cfg.cleanShortLink) {
    $done({});
    return;
  }
  const status = Number($response.status ?? $response.statusCode ?? 0);
  if (![301, 302, 303, 307, 308].includes(status)) {
    $done({});
    return;
  }
  const loc = getHeader($response.headers, "Location");
  if (!loc) {
    $done({});
    return;
  }
  const resolved = resolveLocation(loc, $request?.url || "");
  const res = cleanUrl(resolved, cfg);
  if (!res.changed) {
    $done({});
    return;
  }
  debug(`shortlink ${status} removed=[${res.removed.join(",")}] -> ${res.url}`);
  $done({ headers: cleanRedirectHeaders($response.headers, res.url) });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    parseArgs,
    cleanQueryString,
    cleanUrl,
    resolveLocation,
    cleanRedirectHeaders,
  };
} else {
  main();
}

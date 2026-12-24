(() => {
  const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const BANNER = /(剩余流量|套餐到期|流量|到期|过期|重置|获取|官网|网址|倍率格式|平谷|高峰|群组|频道|通知|公告|客服|订阅|导航|Traffic|Expire|Reset|Remaining|Quota)/i;
  const PROTOS = /^(shadowsocks|shadowsocksr|ss|ssr|vmess|vless|trojan|http|https|socks5|socks5-tls|wireguard|hysteria2|tuic|anytls|snell|mieru|direct|reject)$/i;
  const URI_RE = /^(ss|ssr|vmess|vless|trojan|anytls|hysteria2|hy2|tuic|socks5|http|https):\/\//i;

  function b64Decode(str) {
    const clean = String(str).replace(/[\s=]+/g, "").replace(/-/g, "+").replace(/_/g, "/");
    const bytes = [];
    for (let i = 0; i < clean.length; i += 4) {
      const a = B64.indexOf(clean[i]);
      const b = B64.indexOf(clean[i + 1]);
      const c = i + 2 < clean.length ? B64.indexOf(clean[i + 2]) : -1;
      const d = i + 3 < clean.length ? B64.indexOf(clean[i + 3]) : -1;
      if (a < 0 || b < 0) break;
      bytes.push((a << 2) | (b >> 4));
      if (c >= 0) bytes.push(((b & 15) << 4) | (c >> 2));
      if (d >= 0) bytes.push(((c & 3) << 6) | d);
    }
    let out = "";
    for (let i = 0; i < bytes.length; ) {
      const b1 = bytes[i++];
      if (b1 < 0x80) out += String.fromCharCode(b1);
      else if ((b1 & 0xe0) === 0xc0) out += String.fromCharCode(((b1 & 0x1f) << 6) | (bytes[i++] & 0x3f));
      else if ((b1 & 0xf0) === 0xe0) out += String.fromCharCode(((b1 & 0x0f) << 12) | ((bytes[i++] & 0x3f) << 6) | (bytes[i++] & 0x3f));
      else {
        const cp = (((b1 & 0x07) << 18) | ((bytes[i++] & 0x3f) << 12) | ((bytes[i++] & 0x3f) << 6) | (bytes[i++] & 0x3f)) - 0x10000;
        out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
      }
    }
    return out;
  }

  function b64Encode(str) {
    const bytes = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        c = 0x10000 + ((c - 0xd800) << 10) + (str.charCodeAt(++i) - 0xdc00);
      }
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else if (c < 0x10000) bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      else bytes.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    let out = "";
    for (let i = 0; i < bytes.length; i += 3) {
      const a = bytes[i], b = i + 1 < bytes.length ? bytes[i + 1] : -1, c = i + 2 < bytes.length ? bytes[i + 2] : -1;
      out += B64[a >> 2] + B64[((a & 3) << 4) | (b >= 0 ? b >> 4 : 0)];
      out += b >= 0 ? B64[((b & 15) << 2) | (c >= 0 ? c >> 6 : 0)] : "=";
      out += c >= 0 ? B64[c & 63] : "=";
    }
    return out;
  }

  function safeDecode(s) {
    try { return decodeURIComponent(s); } catch { return s; }
  }

  function matchDomainMap(rawMap, url) {
    if (!rawMap || !url) return "";
    const target = String(url).toLowerCase();
    const entries = String(rawMap).split(/[;\r\n]+/);
    for (let i = 0; i < entries.length; i++) {
      const item = entries[i].trim();
      if (!item) continue;
      const sep = item.indexOf("::");
      if (sep <= 0) continue;
      const keys = item.slice(0, sep).split("|");
      const val = item.slice(sep + 2).trim();
      if (!val) continue;
      for (let j = 0; j < keys.length; j++) {
        const k = keys[j].trim().toLowerCase();
        if (k && target.indexOf(k) >= 0) return val;
      }
    }
    return "";
  }

  function parseArgs() {
    let args = {};
    if (typeof $argument !== "undefined" && $argument !== null) {
      if (typeof $argument === "object") args = $argument;
      else if (typeof $argument === "string") {
        $argument.split("&").forEach((pair) => {
          const idx = pair.indexOf("=");
          if (idx > 0) args[safeDecode(pair.slice(0, idx).trim())] = safeDecode(pair.slice(idx + 1).trim());
        });
      }
    }
    const url = typeof $resourceUrl === "string" ? $resourceUrl : "";
    if (!args.suffix && url) {
      const hi = url.indexOf("#");
      if (hi >= 0) {
        url.slice(hi + 1).split("&").forEach((pair) => {
          const idx = pair.indexOf("=");
          if (idx > 0 && safeDecode(pair.slice(0, idx)) === "suffix") args.suffix = safeDecode(pair.slice(idx + 1));
        });
      }
    }
    let suffix = String(args.suffix || "").trim();
    if (!suffix && url && args.domainMap) {
      suffix = matchDomainMap(args.domainMap, url);
    }
    const fb = args.filterBanner;
    const filterBanner = !(fb === false || fb === "false" || fb === "0" || fb === 0);
    return { suffix, filterBanner };
  }

  function addSuffix(name, suffix) {
    const t = String(name || "").trim();
    return t.endsWith(suffix) ? t : t + suffix;
  }

  function processLines(text, suffix, filterBanner) {
    const eol = text.indexOf("\r\n") >= 0 ? "\r\n" : "\n";
    const lines = text.split(/\r?\n/);
    const isYaml = /^proxies\s*:/m.test(text);
    const hasSections = !isYaml && /^\s*\[[^\[\]]+\]\s*$/m.test(text);
    let inProxy = !hasSections;
    let inYamlProxies = false;
    let count = 0;
    const mode = isYaml ? "yaml" : hasSections ? "loon-profile" : "lines";
    const out = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trim = line.trim();
      if (!trim || trim.startsWith("#") || trim.startsWith(";") || /^(STATUS|REMARKS)=/i.test(trim)) {
        out.push(line);
        continue;
      }

      if (isYaml) {
        if (/^proxies\s*:/.test(line)) { inYamlProxies = true; out.push(line); continue; }
        if (inYamlProxies && /^[A-Za-z0-9_-]+\s*:/.test(line)) inYamlProxies = false;
        if (inYamlProxies) {
          const m = line.match(/^(\s*(?:-\s*\{\s*|-\s+|\s+)name\s*:\s*)(['"]?)([^'",}\r\n]+?)\2(\s*(?:,|\}|$).*)$/);
          if (m) {
            count++;
            out.push(m[1] + m[2] + addSuffix(m[3], suffix) + m[2] + m[4]);
            continue;
          }
        }
        out.push(line);
        continue;
      }

      if (hasSections) {
        const sm = trim.match(/^\[([^\[\]]+)\]$/);
        if (sm) {
          inProxy = sm[1].trim().toLowerCase() === "proxy";
          out.push(line);
          continue;
        }
      }

      if (URI_RE.test(trim)) {
        if (/^vmess:\/\//i.test(trim) && trim.indexOf("@") < 0) {
          try {
            const obj = JSON.parse(b64Decode(trim.slice(8)));
            const ps = String(obj.ps || "");
            if (filterBanner && BANNER.test(ps)) continue;
            obj.ps = addSuffix(ps, suffix);
            count++;
            out.push("vmess://" + b64Encode(JSON.stringify(obj)));
            continue;
          } catch {}
        }
        const hi = trim.lastIndexOf("#");
        if (hi > 0) {
          const base = trim.slice(0, hi);
          const name = safeDecode(trim.slice(hi + 1));
          if (filterBanner && BANNER.test(name)) continue;
          count++;
          out.push(base + "#" + encodeURIComponent(addSuffix(name, suffix)));
          continue;
        }
        out.push(line);
        continue;
      }

      if (inProxy) {
        const lm = line.match(/^([^=#;\[\]]+?)\s*=\s*([A-Za-z0-9_-]+)\s*,(.*)$/);
        if (lm && PROTOS.test(lm[2])) {
          const name = lm[1].trim();
          if (filterBanner && BANNER.test(name)) continue;
          count++;
          out.push(addSuffix(name, suffix) + " = " + lm[2] + "," + lm[3]);
          continue;
        }
      }

      out.push(line);
    }

    return { text: out.join(eol), count, mode };
  }

  const raw = typeof $resource === "string" ? $resource : "";
  try {
    if (typeof $resourceType !== "undefined" && $resourceType && Number($resourceType) !== 1) {
      $done(raw);
      return;
    }
    const { suffix, filterBanner } = parseArgs();
    if (!suffix || !raw.trim()) {
      console.log("[NodeSuffixParser] skip (empty suffix or resource)");
      $done(raw);
      return;
    }
    const compact = raw.replace(/\s+/g, "");
    let isB64 = false;
    let decoded = "";
    if (compact.length > 20 && /^[A-Za-z0-9+/_-]+={0,2}$/.test(compact) && !raw.includes("://") && !/^proxies\s*:/m.test(raw)) {
      decoded = b64Decode(compact);
      if (decoded && (decoded.includes("://") || decoded.includes("="))) isB64 = true;
    }
    const res = isB64 ? processLines(decoded, suffix, filterBanner) : processLines(raw, suffix, filterBanner);
    const mode = isB64 ? "base64-" + res.mode : res.mode;
    console.log("[NodeSuffixParser] suffix=" + suffix + " count=" + res.count + " mode=" + mode);
    if (res.count === 0) $done(raw);
    else $done(isB64 ? b64Encode(res.text) : res.text);
  } catch (e) {
    console.log("[NodeSuffixParser] fallback raw: " + (e && e.message ? e.message : e));
    $done(raw);
  }
})();

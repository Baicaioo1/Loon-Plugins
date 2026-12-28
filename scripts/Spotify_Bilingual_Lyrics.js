// Spotify Bilingual & External Lyrics for Loon 3.5+ (v2.3)
// - Lossless JSON & Protobuf (ColorLyricsResponse, incl. 2026 preview f17 & available langs f19)
// - Multi-endpoint Google Translate failover with encoded-URL chunking (avoids HTTP 429 & long URLs)
// - External synced lyrics: NeteaseMusic (human tlyric priority) -> LRCLIB
// - Loon $httpClient timeout strictly in milliseconds (ms)

const MAX_ENCODED_CHUNK = 1600;
const TRACK_CACHE_KEY = "SpotifyLyrics.TrackCache.v1";
const TRACK_CACHE_LIMIT = 100;
const BASE62_ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const CHROME_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1";
const GTRANS_UA = "GoogleTranslate/6.29.59279 (iPhone; iOS 15.4; en; iPhone14,2)";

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
    externalLyrics: unquote(obj.externalLyrics, "prefer"),
    targetLang: unquote(obj.targetLang, "zh-CN"),
    displayMode: unquote(obj.displayMode, "inline"),
    order: unquote(obj.order, "origin_first"),
    debugLog: toBool(obj.debugLog, false),
  };
}

function normalizeLang(lang) {
  const s = String(lang || "").trim().toLowerCase().replace(/_/g, "-");
  if (!s) return "";
  if (s === "z1" || s === "zh-tw" || s === "zh-hk" || s === "zh-hant") return "zh-tw";
  if (s === "zh-cn" || s === "zh-hans" || s === "zh-sg") return "zh-cn";
  return s;
}

function spotifyAltLangCode(targetLang) {
  const n = normalizeLang(targetLang);
  if (n.startsWith("zh")) return "zh";
  return n.split("-")[0] || "zh";
}

function isSameLang(src, target) {
  const a = normalizeLang(src);
  const b = normalizeLang(target);
  if (!a || !b || a === "auto" || a === "und") return false;
  if (a === b) return true;
  if (a.startsWith("zh") && b.startsWith("zh")) return true;
  return a.split("-")[0] === b.split("-")[0];
}

function isTranslatable(line) {
  const s = String(line || "").trim();
  if (!s) return false;
  return /[\p{L}\p{N}]/u.test(s);
}

// Convert Spotify 22-char base62 track ID to 32-char lowercase hex GID
function base62ToHex(id) {
  const bytes = new Uint8Array(16);
  for (let i = 0; i < id.length; i++) {
    const val = BASE62_ALPHABET.indexOf(id[i]);
    if (val < 0) return "";
    let carry = val;
    for (let j = 15; j >= 0; j--) {
      const cur = bytes[j] * 62 + carry;
      bytes[j] = cur & 0xff;
      carry = cur >>> 8;
    }
  }
  let hex = "";
  for (let i = 0; i < 16; i++) hex += (bytes[i] < 16 ? "0" : "") + bytes[i].toString(16);
  return hex;
}

// ---------- Pure-JS UTF-8 codec ----------
function utf8Encode(str) {
  const out = [];
  for (let i = 0; i < str.length; i++) {
    let cp = str.charCodeAt(i);
    if (cp >= 0xd800 && cp <= 0xdbff && i + 1 < str.length) {
      const next = str.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        cp = 0x10000 + ((cp - 0xd800) << 10) + (next - 0xdc00);
        i++;
      }
    }
    if (cp < 0x80) out.push(cp);
    else if (cp < 0x800) out.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
    else if (cp < 0x10000) out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    else out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
  }
  return new Uint8Array(out);
}

function utf8Decode(bytes) {
  let out = "";
  let i = 0;
  while (i < bytes.length) {
    const b1 = bytes[i++];
    if (b1 < 0x80) {
      out += String.fromCharCode(b1);
    } else if (b1 < 0xe0) {
      const b2 = bytes[i++] & 0x3f;
      out += String.fromCharCode(((b1 & 0x1f) << 6) | b2);
    } else if (b1 < 0xf0) {
      const b2 = bytes[i++] & 0x3f;
      const b3 = bytes[i++] & 0x3f;
      out += String.fromCharCode(((b1 & 0x0f) << 12) | (b2 << 6) | b3);
    } else {
      const b2 = bytes[i++] & 0x3f;
      const b3 = bytes[i++] & 0x3f;
      const b4 = bytes[i++] & 0x3f;
      let cp = ((b1 & 0x07) << 18) | (b2 << 12) | (b3 << 6) | b4;
      cp -= 0x10000;
      out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
    }
  }
  return out;
}

function toBytes(body) {
  if (body instanceof Uint8Array) return body;
  if (body instanceof ArrayBuffer) return new Uint8Array(body);
  if (ArrayBuffer.isView(body)) return new Uint8Array(body.buffer, body.byteOffset, body.byteLength);
  if (typeof body === "string") return utf8Encode(body);
  return new Uint8Array(0);
}

// ---------- Lossless Protobuf wire codec ----------
function concatBytes(chunks) {
  let total = 0;
  for (let i = 0; i < chunks.length; i++) total += chunks[i].length;
  const out = new Uint8Array(total);
  let off = 0;
  for (let i = 0; i < chunks.length; i++) {
    out.set(chunks[i], off);
    off += chunks[i].length;
  }
  return out;
}

function encodeVarint(num) {
  const out = [];
  let n = Math.max(0, Math.floor(Number(num) || 0));
  while (n > 0x7f) {
    out.push((n & 0x7f) | 0x80);
    n = Math.floor(n / 128);
  }
  out.push(n & 0x7f);
  return new Uint8Array(out);
}

// Protobuf int32 negative values use 10-byte 64-bit two's-complement varint
function encodeInt32Varint(num) {
  const n = num | 0;
  if (n >= 0) return encodeVarint(n);
  let lo = n >>> 0;
  let hi = 0xffffffff;
  const out = [];
  for (let i = 0; i < 9; i++) {
    out.push((lo & 0x7f) | 0x80);
    lo = ((lo >>> 7) | ((hi & 0x7f) << 25)) >>> 0;
    hi = hi >>> 7;
  }
  out.push(lo & 0x01);
  return new Uint8Array(out);
}

function readVarintEnd(buf, pos) {
  while (pos < buf.length) {
    if ((buf[pos++] & 0x80) === 0) return pos;
  }
  throw new Error("Truncated varint");
}

function readVarintValue(buf, pos) {
  let val = 0;
  let mult = 1;
  while (pos < buf.length) {
    const b = buf[pos++];
    val += (b & 0x7f) * mult;
    if ((b & 0x80) === 0) return { val, pos };
    mult *= 128;
  }
  throw new Error("Truncated varint");
}

function parseFields(buf) {
  const fields = [];
  let pos = 0;
  while (pos < buf.length) {
    const tag = readVarintValue(buf, pos);
    pos = tag.pos;
    const fieldNo = Math.floor(tag.val / 8);
    const wireType = tag.val & 0x07;
    if (fieldNo <= 0) throw new Error("Invalid field number");
    if (wireType === 0) {
      const end = readVarintEnd(buf, pos);
      fields.push({ fieldNo, wireType, raw: buf.subarray(pos, end) });
      pos = end;
    } else if (wireType === 1) {
      if (pos + 8 > buf.length) throw new Error("Truncated fixed64");
      fields.push({ fieldNo, wireType, raw: buf.subarray(pos, pos + 8) });
      pos += 8;
    } else if (wireType === 2) {
      const len = readVarintValue(buf, pos);
      pos = len.pos;
      if (pos + len.val > buf.length) throw new Error("Truncated length-delimited");
      fields.push({ fieldNo, wireType, raw: buf.subarray(pos, pos + len.val) });
      pos += len.val;
    } else if (wireType === 5) {
      if (pos + 4 > buf.length) throw new Error("Truncated fixed32");
      fields.push({ fieldNo, wireType, raw: buf.subarray(pos, pos + 4) });
      pos += 4;
    } else {
      throw new Error(`Unsupported wire type ${wireType}`);
    }
  }
  return fields;
}

function encodeFields(fields) {
  const chunks = [];
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    chunks.push(encodeVarint(f.fieldNo * 8 + f.wireType));
    if (f.wireType === 2) chunks.push(encodeVarint(f.raw.length));
    chunks.push(f.raw);
  }
  return concatBytes(chunks);
}

// ---------- Persistent track metadata cache ----------
function loadTrackCache() {
  if (typeof $persistentStore === "undefined" || !$persistentStore.read) return {};
  try {
    const raw = $persistentStore.read(TRACK_CACHE_KEY);
    const obj = raw ? JSON.parse(raw) : {};
    return obj && typeof obj === "object" ? obj : {};
  } catch (_) {
    return {};
  }
}

function saveTrackCache(cache) {
  if (typeof $persistentStore === "undefined" || !$persistentStore.write) return;
  try {
    const keys = Object.keys(cache);
    if (keys.length > TRACK_CACHE_LIMIT) {
      const trimmed = {};
      keys.slice(-TRACK_CACHE_LIMIT).forEach((k) => (trimmed[k] = cache[k]));
      cache = trimmed;
    }
    $persistentStore.write(JSON.stringify(cache), TRACK_CACHE_KEY);
  } catch (_) {}
}

function cacheTrackEntry(id, info) {
  if (!id || !info || !info.track) return;
  const cache = loadTrackCache();
  cache[id] = { track: info.track, artist: info.artist || "", album: info.album || "" };
  saveTrackCache(cache);
}

// ---------- HTTP helper (Loon timeout unit is MILLISECONDS) ----------
function httpGet(url, headers, timeoutMs) {
  return new Promise((resolve, reject) => {
    if (typeof $httpClient === "undefined" || !$httpClient.get) {
      return reject(new Error("$httpClient unavailable"));
    }
    $httpClient.get({ url, headers, timeout: timeoutMs || 5000 }, (err, resp, data) => {
      if (err) return reject(err);
      const status = resp?.status ?? resp?.statusCode ?? 0;
      if (status < 200 || status >= 300) return reject(new Error(`HTTP ${status}`));
      resolve(data);
    });
  });
}

// ---------- Translation with 3-endpoint failover ----------
function parseGooglePayload(kind, bodyText) {
  const data = JSON.parse(bodyText);
  if (kind === "clients5") {
    if (Array.isArray(data)) {
      if (Array.isArray(data[0])) return { text: String(data[0][0] ?? ""), lang: String(data[0][1] ?? "") };
      return { text: String(data[0] ?? ""), lang: "" };
    }
  } else if (kind === "dj1") {
    const text = (data?.sentences || []).map((s) => s?.trans || "").join("");
    return { text, lang: String(data?.src || "") };
  } else if (kind === "gtx") {
    const text = Array.isArray(data?.[0]) ? data[0].map((s) => s?.[0] || "").join("") : "";
    return { text, lang: typeof data?.[2] === "string" ? data[2] : "" };
  }
  throw new Error(`Unexpected response from ${kind}`);
}

function buildEndpoints(targetLang, query) {
  const q = encodeURIComponent(query);
  const tl = encodeURIComponent(targetLang);
  return [
    {
      name: "clients5",
      kind: "clients5",
      url: `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=${tl}&q=${q}`,
      headers: { Accept: "*/*", "User-Agent": CHROME_UA },
    },
    {
      name: "google-it",
      kind: "dj1",
      url: `https://translate.google.com/translate_a/single?client=it&dt=t&otf=2&dj=1&sl=auto&tl=${tl}&q=${q}`,
      headers: { Accept: "*/*", "User-Agent": GTRANS_UA },
    },
    {
      name: "google-gtx",
      kind: "gtx",
      url: `https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=auto&tl=${tl}&q=${q}`,
      headers: { Accept: "*/*", "User-Agent": CHROME_UA, Referer: "https://translate.google.com/" },
    },
  ];
}

async function translateChunk(lines, targetLang, debug) {
  const endpoints = buildEndpoints(targetLang, lines.join("\n"));
  let lastErr = null;
  let fallbackResult = null;
  for (let i = 0; i < endpoints.length; i++) {
    const ep = endpoints[i];
    try {
      const bodyText = await httpGet(ep.url, ep.headers, 5000);
      const parsed = parseGooglePayload(ep.kind, bodyText);
      const out = parsed.text.replace(/\r\n?/g, "\n").split("\n");
      if (out.length === lines.length) {
        debug(`translated ${lines.length} lines via ${ep.name} (src=${parsed.lang || "?"})`);
        return { lines: out.map((s) => s.trim()), detectedLang: parsed.lang };
      }
      debug(`line mismatch from ${ep.name}: got ${out.length}, expected ${lines.length}`);
      if (!fallbackResult && out.length > 0) {
        fallbackResult = { lines: out.map((s) => s.trim()), detectedLang: parsed.lang };
      }
    } catch (e) {
      lastErr = e;
      debug(`endpoint ${ep.name} failed: ${e?.message || e}`);
    }
  }
  if (fallbackResult) return fallbackResult;
  throw lastErr || new Error("All translation endpoints failed");
}

// Chunk by percent-encoded URL size so CJK/Japanese lines never exceed GET URL limits
function splitIntoChunks(texts) {
  const chunks = [];
  let cur = [];
  let curEncoded = 0;
  for (let i = 0; i < texts.length; i++) {
    const t = texts[i];
    const encLen = encodeURIComponent(t).length + 3; // + "%0A"
    if (cur.length > 0 && curEncoded + encLen > MAX_ENCODED_CHUNK) {
      chunks.push(cur);
      cur = [];
      curEncoded = 0;
    }
    cur.push(t);
    curEncoded += encLen;
  }
  if (cur.length > 0) chunks.push(cur);
  return chunks;
}

async function translateLyricsLines(origWords, targetLang, debug) {
  const indices = [];
  const texts = [];
  for (let i = 0; i < origWords.length; i++) {
    if (isTranslatable(origWords[i])) {
      indices.push(i);
      texts.push(origWords[i].replace(/\r?\n/g, " ").trim());
    }
  }
  if (texts.length === 0) return { translated: null, detectedLang: "" };

  const chunks = splitIntoChunks(texts);
  const flatTranslated = [];
  let detectedLang = "";
  for (let i = 0; i < chunks.length; i++) {
    const res = await translateChunk(chunks[i], targetLang, debug);
    if (!detectedLang && res.detectedLang) detectedLang = res.detectedLang;
    for (let j = 0; j < chunks[i].length; j++) flatTranslated.push(res.lines[j] ?? chunks[i][j]);
  }

  const full = origWords.slice();
  for (let i = 0; i < indices.length; i++) full[indices[i]] = flatTranslated[i];
  return { translated: full, detectedLang };
}

function formatInlineWord(orig, trans, order) {
  const o = String(orig ?? "").trim();
  const t = String(trans ?? "").trim();
  const same = !isTranslatable(o) || !t || t.toLowerCase() === o.toLowerCase();
  if (order === "trans_only") return same ? o : t;
  if (same) return o;
  return order === "trans_first" ? `${t}\n${o}` : `${o}\n${t}`;
}

// ---------- LRC Parser & Bilingual Merger (Netease / LRCLIB) ----------
function parseLrc(lrcText) {
  if (!lrcText || typeof lrcText !== "string") return [];
  const entries = [];
  const rawLines = lrcText.replace(/\r\n?/g, "\n").split("\n");
  const tsRe = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i].trim();
    if (!line) continue;
    if (line.startsWith("{") && line.endsWith("}")) {
      try {
        const j = JSON.parse(line);
        if (typeof j.t === "number" && Array.isArray(j.c)) {
          const text = j.c.map((x) => x?.tx || "").join("").trim();
          if (text) entries.push({ startTimeMs: Math.max(0, Math.round(j.t)), words: text });
        }
      } catch (_) {}
      continue;
    }
    tsRe.lastIndex = 0;
    const times = [];
    let m;
    let lastEnd = 0;
    while ((m = tsRe.exec(line)) !== null) {
      const min = parseInt(m[1], 10);
      const sec = parseInt(m[2], 10);
      const fracStr = m[3] || "0";
      const ms = fracStr.length === 3 ? parseInt(fracStr, 10) : fracStr.length === 2 ? parseInt(fracStr, 10) * 10 : parseInt(fracStr, 10) * 100;
      times.push(min * 60000 + sec * 1000 + ms);
      lastEnd = tsRe.lastIndex;
    }
    if (times.length === 0) continue;
    const words = line.slice(lastEnd).trim();
    for (let k = 0; k < times.length; k++) {
      entries.push({ startTimeMs: times[k], words });
    }
  }
  entries.sort((a, b) => a.startTimeMs - b.startTimeMs);
  return entries;
}

function mergeBilingualLrc(origEntries, transEntries, toleranceMs) {
  const tol = toleranceMs || 800;
  const out = new Array(origEntries.length).fill("");
  if (!transEntries || transEntries.length === 0) return out;
  let j = 0;
  for (let i = 0; i < origEntries.length; i++) {
    const t = origEntries[i].startTimeMs;
    while (j + 1 < transEntries.length && transEntries[j + 1].startTimeMs <= t + tol && Math.abs(transEntries[j + 1].startTimeMs - t) <= Math.abs(transEntries[j].startTimeMs - t)) {
      j++;
    }
    if (j < transEntries.length && Math.abs(transEntries[j].startTimeMs - t) <= tol) {
      out[i] = transEntries[j].words || "";
    }
  }
  return out;
}

function cleanTrackTitle(s) {
  return String(s || "")
    .replace(/\s*[\(\[（【](?:feat\.?|ft\.?|remaster|live|version|radio edit|acoustic|ver\.?)[^\)\]）】]*[\)\]）】]/gi, "")
    .replace(/\s*-\s*(?:remaster|live|single|radio|acoustic|deluxe).*$/i, "")
    .trim();
}

function scoreSongCandidate(candName, candArtist, targetTrack, targetArtist) {
  const cn = cleanTrackTitle(candName).toLowerCase();
  const ca = String(candArtist || "").toLowerCase();
  const tn = cleanTrackTitle(targetTrack).toLowerCase();
  const ta = String(targetArtist || "").toLowerCase();
  let score = 0;
  if (cn === tn) score += 10;
  else if (cn.includes(tn) || tn.includes(cn)) score += 5;
  if (ta && (ca === ta || ca.includes(ta) || ta.includes(ca))) score += 8;
  if (/cover|翻唱|伴奏|纯音乐|instrumental|remix|dj版/i.test(candName) && !/cover|remix|live|instrumental/i.test(targetTrack)) score -= 6;
  return score;
}

// ---------- Track Info Lookup ----------
function extractTrackId(url) {
  const m = String(url || "").match(/\/color-lyrics\/v2\/track\/([A-Za-z0-9]+)/i);
  return m ? m[1] : "";
}

function extractOrigin(url) {
  const m = String(url || "").match(/^(https?:\/\/[^\/]+)/i);
  return m ? m[1] : "https://spclient.wg.spotify.com";
}

async function resolveTrackInfo(trackId, reqUrl, reqHeaders, debug) {
  const cached = loadTrackCache()[trackId];
  if (cached && cached.track) {
    debug(`track cache hit: ${cached.track} - ${cached.artist}`);
    return cached;
  }

  const auth = getHeader(reqHeaders, "Authorization");
  if (auth) {
    const apiHeaders = {
      Authorization: auth,
      Accept: "application/json",
      "User-Agent": getHeader(reqHeaders, "User-Agent") || CHROME_UA,
    };
    const clientToken = getHeader(reqHeaders, "client-token");
    if (clientToken) apiHeaders["client-token"] = clientToken;

    // Primary: same spclient host /metadata/4/track/<hex> (works even when Spotify is DIRECT)
    const hexId = base62ToHex(trackId);
    if (hexId) {
      try {
        const origin = extractOrigin(reqUrl);
        const body = await httpGet(`${origin}/metadata/4/track/${hexId}`, apiHeaders, 4000);
        const t = JSON.parse(body);
        if (t && t.name) {
          const info = {
            track: t.name,
            artist: (t.artist || t.artists || []).map((a) => a?.name).filter(Boolean).join(" "),
            album: t.album?.name || "",
          };
          cacheTrackEntry(trackId, info);
          debug(`spclient meta hit: ${info.track} - ${info.artist}`);
          return info;
        }
      } catch (e) {
        debug(`spclient meta failed: ${e?.message || e}`);
      }
    }

    // Secondary: api.spotify.com/v1/tracks
    try {
      const body = await httpGet(`https://api.spotify.com/v1/tracks?ids=${trackId}`, apiHeaders, 4000);
      const t = JSON.parse(body)?.tracks?.[0];
      if (t && t.name) {
        const info = {
          track: t.name,
          artist: (t.artists || []).map((a) => a?.name).filter(Boolean).join(" "),
          album: t.album?.name || "",
        };
        cacheTrackEntry(trackId, info);
        debug(`tracks api hit: ${info.track} - ${info.artist}`);
        return info;
      }
    } catch (e) {
      debug(`tracks api failed: ${e?.message || e}`);
    }
  }

  // Last resort: public oEmbed (short timeout so DIRECT doesn't stall)
  try {
    const body = await httpGet(`https://open.spotify.com/oembed?url=https://open.spotify.com/track/${trackId}`, { "User-Agent": CHROME_UA }, 2500);
    const title = JSON.parse(body)?.title;
    if (title) {
      const info = { track: title, artist: "", album: "" };
      cacheTrackEntry(trackId, info);
      debug(`oembed hit: ${title}`);
      return info;
    }
  } catch (e) {
    debug(`oembed failed: ${e?.message || e}`);
  }
  return null;
}

// ---------- External Lyrics Providers ----------
async function fetchNeteaseLyrics(info, debug) {
  const q = `${cleanTrackTitle(info.track)} ${info.artist || ""}`.trim();
  const hdrs = {
    Referer: "https://music.163.com",
    Cookie: "os=ios; __remember_me=true; NMTID=xxx",
    "User-Agent": CHROME_UA,
  };
  let songs = [];
  for (const searchUrl of [
    `https://music.163.com/api/cloudsearch/pc?s=${encodeURIComponent(q)}&type=1&limit=5&offset=0`,
    `https://music.163.com/api/search/get/web?s=${encodeURIComponent(q)}&type=1&limit=5&offset=0`,
  ]) {
    try {
      const data = JSON.parse(await httpGet(searchUrl, hdrs, 4000));
      songs = data?.result?.songs || [];
      if (songs.length > 0) break;
    } catch (e) {
      debug(`netease search failed: ${e?.message || e}`);
    }
  }
  if (songs.length === 0) return null;

  songs.sort((a, b) => {
    const aArt = (a.ar || a.artists || []).map((x) => x.name).join(" ");
    const bArt = (b.ar || b.artists || []).map((x) => x.name).join(" ");
    return scoreSongCandidate(b.name, bArt, info.track, info.artist) - scoreSongCandidate(a.name, aArt, info.track, info.artist);
  });

  const best = songs[0];
  const lyrData = JSON.parse(await httpGet(`https://music.163.com/api/song/lyric?id=${best.id}&lv=1&tv=1&rv=1`, hdrs, 4000));
  const origEntries = parseLrc(lyrData?.lrc?.lyric || "");
  if (origEntries.length === 0) return null;

  const transEntries = parseLrc(lyrData?.tlyric?.lyric || "");
  const mergedTrans = transEntries.length > 0 ? mergeBilingualLrc(origEntries, transEntries, 800) : null;
  const hasHumanZh = Boolean(mergedTrans && mergedTrans.some((s) => s && /[\u4e00-\u9fff]/.test(s)));
  debug(`netease hit id=${best.id} "${best.name}" lines=${origEntries.length} tlyric=${hasHumanZh}`);

  return {
    provider: "NeteaseMusic",
    providerId: String(best.id),
    entries: origEntries,
    humanZhLines: hasHumanZh ? mergedTrans : null,
  };
}

async function fetchLrclibLyrics(info, debug) {
  const params = `track_name=${encodeURIComponent(cleanTrackTitle(info.track))}` + (info.artist ? `&artist_name=${encodeURIComponent(info.artist)}` : "");
  const data = JSON.parse(await httpGet(`https://lrclib.net/api/search?${params}`, { "User-Agent": "SpotifyBilingualLyrics/2.1" }, 4500));
  if (!Array.isArray(data) || data.length === 0) return null;

  const synced = data.filter((x) => x && x.syncedLyrics && !x.instrumental);
  if (synced.length === 0) return null;
  synced.sort((a, b) => scoreSongCandidate(b.trackName, b.artistName, info.track, info.artist) - scoreSongCandidate(a.trackName, a.artistName, info.track, info.artist));

  const best = synced[0];
  const entries = parseLrc(best.syncedLyrics);
  if (entries.length === 0) return null;
  debug(`lrclib hit id=${best.id} "${best.trackName}" lines=${entries.length}`);
  return { provider: "LRCLIB", providerId: String(best.id), entries, humanZhLines: null };
}

// requireHumanZh=true is used in "prefer" mode when Spotify already has official 200 lyrics:
// only override official lyrics if Netease actually has human Chinese tlyric (best quality & fast).
async function fetchExternalLyrics(trackId, reqUrl, reqHeaders, cfg, debug, requireHumanZh) {
  const info = await resolveTrackInfo(trackId, reqUrl, reqHeaders, debug);
  if (!info) return null;

  const wantZh = normalizeLang(cfg.targetLang).startsWith("zh");
  let res = null;
  try {
    res = await fetchNeteaseLyrics(info, debug);
  } catch (e) {
    debug(`netease error: ${e?.message || e}`);
  }

  if (requireHumanZh) {
    if (wantZh && res && res.humanZhLines) {
      return {
        provider: res.provider,
        providerId: res.providerId,
        sourceTag: `${res.provider}(tlyric)`,
        trackName: info.track,
        entries: res.entries,
        transLines: res.humanZhLines,
      };
    }
    return null;
  }

  if (!res) {
    try {
      res = await fetchLrclibLyrics(info, debug);
    } catch (e) {
      debug(`lrclib error: ${e?.message || e}`);
    }
  }
  if (!res) return null;

  const origWords = res.entries.map((e) => e.words);
  let transLines = null;
  let sourceTag = res.provider;

  if (wantZh && res.humanZhLines) {
    transLines = res.humanZhLines;
    sourceTag = `${res.provider}(tlyric)`;
  } else {
    const sampleText = origWords.slice(0, 12).join(" ");
    const mostlyZh = (sampleText.match(/[\u4e00-\u9fff]/g) || []).length > sampleText.length * 0.25;
    if (!(wantZh && mostlyZh)) {
      try {
        const tr = await translateLyricsLines(origWords, cfg.targetLang, debug);
        if (tr.translated && !isSameLang(tr.detectedLang, cfg.targetLang)) {
          transLines = tr.translated;
          sourceTag = `${res.provider}+google`;
        }
      } catch (e) {
        debug(`external translate failed, keeping raw external lyrics: ${e?.message || e}`);
      }
    }
  }

  return {
    provider: res.provider,
    providerId: res.providerId,
    sourceTag,
    trackName: info.track,
    entries: res.entries,
    transLines,
  };
}

// ---------- Build ColorLyricsResponse (JSON or Protobuf) from external lyrics ----------
function buildExternalColorLyrics(ext, cfg, isProto, origColorsRaw) {
  const altLang = spotifyAltLangCode(cfg.targetLang);
  const hasTrans = Array.isArray(ext.transLines) && ext.transLines.length === ext.entries.length;
  const finalLines = ext.entries.map((e, idx) => ({
    startTimeMs: e.startTimeMs,
    words: hasTrans && cfg.displayMode === "inline" ? formatInlineWord(e.words, ext.transLines[idx], cfg.order) : e.words,
  }));

  if (!isProto) {
    const obj = {
      lyrics: {
        syncType: "LINE_SYNCED",
        lines: finalLines.map((l) => ({
          startTimeMs: String(l.startTimeMs),
          words: l.words,
          syllables: [],
          endTimeMs: "0",
        })),
        provider: ext.provider,
        providerLyricsId: ext.providerId,
        providerDisplayName: ext.provider,
        syncLyricsUri: "",
        isDenseTypeface: false,
        alternatives: hasTrans && cfg.displayMode === "native" ? [{ language: altLang, lines: ext.transLines }] : [],
        language: "und",
        isRtlLanguage: false,
        fullscreenAction: "FULLSCREEN_LYRICS",
      },
      colors: { background: -12500671, text: -16777216, highlightText: -1 },
      hasVocalRemoval: false,
    };
    return JSON.stringify(obj);
  }

  // Protobuf ColorLyricsResponse (includes 2026 preview f17 & available langs f19)
  const lyricsFields = [{ fieldNo: 1, wireType: 0, raw: encodeVarint(1) }];
  const encodedLines = [];
  for (let i = 0; i < finalLines.length; i++) {
    const lineRaw = encodeFields([
      { fieldNo: 1, wireType: 0, raw: encodeVarint(finalLines[i].startTimeMs) },
      { fieldNo: 2, wireType: 2, raw: utf8Encode(finalLines[i].words) },
    ]);
    encodedLines.push(lineRaw);
    lyricsFields.push({ fieldNo: 2, wireType: 2, raw: lineRaw });
  }
  lyricsFields.push({ fieldNo: 3, wireType: 2, raw: utf8Encode(ext.provider) });
  lyricsFields.push({ fieldNo: 4, wireType: 2, raw: utf8Encode(ext.providerId) });
  lyricsFields.push({ fieldNo: 5, wireType: 2, raw: utf8Encode(ext.provider) });
  lyricsFields.push({ fieldNo: 8, wireType: 0, raw: encodeVarint(1) });
  if (hasTrans && cfg.displayMode === "native") {
    const altFields = [{ fieldNo: 1, wireType: 2, raw: utf8Encode(altLang) }];
    for (let i = 0; i < ext.transLines.length; i++) altFields.push({ fieldNo: 2, wireType: 2, raw: utf8Encode(ext.transLines[i]) });
    lyricsFields.push({ fieldNo: 9, wireType: 2, raw: encodeFields(altFields) });
  }
  lyricsFields.push({ fieldNo: 10, wireType: 2, raw: utf8Encode("und") });
  // Populate f17 preview lines (first 5 non-empty lines for Now Playing card)
  let prevAdded = 0;
  for (let i = 0; i < finalLines.length && prevAdded < 5; i++) {
    if (finalLines[i].words && finalLines[i].words.trim()) {
      lyricsFields.push({ fieldNo: 17, wireType: 2, raw: encodedLines[i] });
      prevAdded++;
    }
  }
  if (hasTrans && cfg.displayMode === "native") {
    lyricsFields.push({ fieldNo: 19, wireType: 2, raw: utf8Encode(altLang) });
  }

  const colorsRaw = origColorsRaw || encodeFields([
    { fieldNo: 1, wireType: 0, raw: encodeInt32Varint(-12500671) },
    { fieldNo: 2, wireType: 0, raw: encodeInt32Varint(-16777216) },
    { fieldNo: 3, wireType: 0, raw: encodeInt32Varint(-1) },
  ]);

  return encodeFields([
    { fieldNo: 1, wireType: 2, raw: encodeFields(lyricsFields) },
    { fieldNo: 2, wireType: 2, raw: colorsRaw },
  ]);
}

// ---------- Header helpers ----------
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

function makeResponseHeaders(headers, isProto) {
  const h = deleteHeaders(headers, ["Content-Type", "Cache-Control", "Content-Length", "Content-Encoding", "ETag"]);
  h["content-type"] = isProto ? "application/vnd.google.protobuf" : "application/json; charset=utf-8";
  h["cache-control"] = "no-store";
  return h;
}

// ---------- Official JSON / Protobuf Translation Handlers ----------
async function handleOfficialJson(bodyText, cfg, debug) {
  const obj = JSON.parse(bodyText);
  const lines = obj?.lyrics?.lines;
  if (!Array.isArray(lines) || lines.length === 0) return { empty: true, body: null };

  const srcLang = obj.lyrics.language || "";
  if (isSameLang(srcLang, cfg.targetLang)) return { skipped: `same-lang(${srcLang})`, body: null };

  const origWords = lines.map((l) => String(l?.words ?? ""));
  const { translated, detectedLang } = await translateLyricsLines(origWords, cfg.targetLang, debug);
  if (!translated || isSameLang(detectedLang, cfg.targetLang)) {
    return { skipped: `same-lang(${detectedLang || "?"})`, body: null };
  }

  if (cfg.displayMode === "native") {
    if (!Array.isArray(obj.lyrics.alternatives)) obj.lyrics.alternatives = [];
    obj.lyrics.alternatives.unshift({ language: spotifyAltLangCode(cfg.targetLang), lines: translated });
  } else {
    obj.lyrics.lines = lines.map((l, i) => ({
      startTimeMs: String(l?.startTimeMs ?? "0"),
      words: formatInlineWord(origWords[i], translated[i], cfg.order),
      syllables: [],
      endTimeMs: String(l?.endTimeMs ?? "0"),
    }));
  }
  return { count: lines.length, body: JSON.stringify(obj) };
}

async function handleOfficialProtobuf(bytes, cfg, debug) {
  const topFields = parseFields(bytes);
  const lyricsFieldIdx = topFields.findIndex((f) => f.fieldNo === 1 && f.wireType === 2);
  if (lyricsFieldIdx === -1) return { empty: true, body: null };

  const lyricsFields = parseFields(topFields[lyricsFieldIdx].raw);
  const langField = lyricsFields.find((f) => f.fieldNo === 10 && f.wireType === 2);
  const srcLang = langField ? utf8Decode(langField.raw) : "";
  if (isSameLang(srcLang, cfg.targetLang)) return { skipped: `same-lang(${srcLang})`, body: null };

  const lineMeta = [];
  for (let i = 0; i < lyricsFields.length; i++) {
    if (lyricsFields[i].fieldNo === 2 && lyricsFields[i].wireType === 2) {
      const sub = parseFields(lyricsFields[i].raw);
      const wordsField = sub.find((f) => f.fieldNo === 2 && f.wireType === 2);
      const startField = sub.find((f) => f.fieldNo === 1 && f.wireType === 0);
      lineMeta.push({
        fieldIdx: i,
        startRaw: startField ? startField.raw : new Uint8Array([0]),
        words: wordsField ? utf8Decode(wordsField.raw) : "",
      });
    }
  }
  if (lineMeta.length === 0) return { empty: true, body: null };

  const origWords = lineMeta.map((m) => m.words);
  const { translated, detectedLang } = await translateLyricsLines(origWords, cfg.targetLang, debug);
  if (!translated || isSameLang(detectedLang, cfg.targetLang)) {
    return { skipped: `same-lang(${detectedLang || "?"})`, body: null };
  }

  let newLyricsFields;
  if (cfg.displayMode === "native") {
    const altLang = spotifyAltLangCode(cfg.targetLang);
    const altFields = [{ fieldNo: 1, wireType: 2, raw: utf8Encode(altLang) }];
    for (let i = 0; i < translated.length; i++) altFields.push({ fieldNo: 2, wireType: 2, raw: utf8Encode(translated[i]) });
    const altMsg = { fieldNo: 9, wireType: 2, raw: encodeFields(altFields) };
    newLyricsFields = lyricsFields.slice();
    const firstAlt = newLyricsFields.findIndex((f) => f.fieldNo === 9);
    if (firstAlt !== -1) newLyricsFields.splice(firstAlt, 0, altMsg);
    else newLyricsFields.push(altMsg);
    // Ensure f19 availableTranslationLanguages includes altLang
    const hasF19 = newLyricsFields.some((f) => f.fieldNo === 19 && f.wireType === 2 && utf8Decode(f.raw).toLowerCase() === altLang);
    if (!hasF19) newLyricsFields.push({ fieldNo: 19, wireType: 2, raw: utf8Encode(altLang) });
  } else {
    const idxMap = new Map();
    const previewByStart = new Map();
    for (let i = 0; i < lineMeta.length; i++) {
      idxMap.set(lineMeta[i].fieldIdx, i);
      const combined = formatInlineWord(lineMeta[i].words, translated[i], cfg.order);
      previewByStart.set(lineMeta[i].startRaw.join(","), combined);
    }
    newLyricsFields = lyricsFields.map((f, i) => {
      if (idxMap.has(i)) {
        const m = lineMeta[idxMap.get(i)];
        const combined = formatInlineWord(m.words, translated[idxMap.get(i)], cfg.order);
        if (combined === m.words) return f;
        return {
          fieldNo: 2,
          wireType: 2,
          raw: encodeFields([
            { fieldNo: 1, wireType: 0, raw: m.startRaw },
            { fieldNo: 2, wireType: 2, raw: utf8Encode(combined) },
          ]),
        };
      }
      // Also update 2026 preview card lines (f17) using translated map (zero extra requests)
      if (f.fieldNo === 17 && f.wireType === 2) {
        try {
          const sub = parseFields(f.raw);
          const sf = sub.find((x) => x.fieldNo === 1 && x.wireType === 0);
          if (sf) {
            const mapped = previewByStart.get(sf.raw.join(","));
            if (mapped) {
              return {
                fieldNo: 17,
                wireType: 2,
                raw: encodeFields([
                  { fieldNo: 1, wireType: 0, raw: sf.raw },
                  { fieldNo: 2, wireType: 2, raw: utf8Encode(mapped) },
                ]),
              };
            }
          }
        } catch (_) {}
      }
      return f;
    });
  }

  const nextTop = topFields.slice();
  nextTop[lyricsFieldIdx] = { fieldNo: 1, wireType: 2, raw: encodeFields(newLyricsFields) };
  return { count: lineMeta.length, body: encodeFields(nextTop) };
}

// ---------- Passive track cache hook (/v1/tracks?) ----------
function handleTracksMetadataCache(debug) {
  try {
    const raw = typeof $response.body === "string" ? $response.body : utf8Decode(toBytes($response.body));
    const tracks = JSON.parse(raw)?.tracks;
    if (Array.isArray(tracks) && tracks.length > 0) {
      const cache = loadTrackCache();
      let added = 0;
      for (let i = 0; i < tracks.length; i++) {
        const t = tracks[i];
        if (t && t.id && t.name) {
          cache[t.id] = {
            track: t.name,
            artist: (t.artists || []).map((a) => a?.name).filter(Boolean).join(" "),
            album: t.album?.name || "",
          };
          added++;
        }
      }
      if (added > 0) {
        saveTrackCache(cache);
        debug(`cached ${added} tracks from /v1/tracks`);
      }
    }
  } catch (e) {
    debug(`track cache parse error: ${e?.message || e}`);
  }
  $done({});
}

// ---------- Entrypoint ----------
async function main() {
  const cfg = parseArgs(typeof $argument !== "undefined" ? $argument : undefined);
  const debug = (msg) => {
    if (cfg.debugLog) console.log(`[SpotifyLyrics] ${msg}`);
  };
  const info = (msg) => console.log(`[SpotifyLyrics] ${msg}`);

  if (!cfg.enable) {
    $done({});
    return;
  }

  const url = String($request?.url || "");

  if (typeof $response !== "undefined" && /api\.spotify\.com\/v1\/tracks\?/i.test(url)) {
    handleTracksMetadataCache(debug);
    return;
  }

  if (typeof $response === "undefined") {
    const reqHeaders = deleteHeaders($request.headers, ["If-None-Match", "If-Modified-Since"]);
    debug(`req -> ${url}`);
    $done({ headers: reqHeaders });
    return;
  }

  const status = Number($response.status ?? $response.statusCode ?? 0);
  const trackId = extractTrackId(url);
  const respCT = getHeader($response.headers, "Content-Type").toLowerCase();
  const reqAccept = getHeader($request?.headers, "Accept").toLowerCase();
  const isStringBody = typeof $response.body === "string";
  const bytes = $response.body ? toBytes($response.body) : new Uint8Array(0);
  const isJson = /format=json/i.test(url) || respCT.includes("json") || reqAccept.includes("json") || (bytes.length > 0 && bytes[0] === 0x7b);
  const isProto = !isJson;
  const hasOfficial = status === 200 && bytes.length > 0;
  let origColorsRaw = null;
  if (hasOfficial) {
    let officialLang = "";
    try {
      if (isProto) {
        const top = parseFields(bytes);
        const cf = top.find((f) => f.fieldNo === 2 && f.wireType === 2);
        if (cf) origColorsRaw = cf.raw;
        const lf = top.find((f) => f.fieldNo === 1 && f.wireType === 2);
        if (lf) {
          const langF = parseFields(lf.raw).find((f) => f.fieldNo === 10 && f.wireType === 2);
          if (langF) officialLang = utf8Decode(langF.raw);
        }
      } else {
        officialLang = JSON.parse(isStringBody ? $response.body : utf8Decode(bytes))?.lyrics?.language || "";
      }
    } catch (_) {}
    if (isSameLang(officialLang, cfg.targetLang)) {
      info(`SKIP ${isProto ? "proto" : "json"} same-lang(${officialLang}) track=${trackId}`);
      $done({});
      return;
    }
  }



  // 3a. In "prefer" mode: try Netease human bilingual tlyric first when Spotify has 200 (or full external when 404)
  if (cfg.externalLyrics === "prefer" && trackId) {
    const ext = await fetchExternalLyrics(trackId, url, $request?.headers, cfg, debug, hasOfficial);
    if (ext) {
      const built = buildExternalColorLyrics(ext, cfg, isProto, origColorsRaw);
      const outBody = isProto ? built : isStringBody ? built : utf8Encode(built);
      info(`OK ${isProto ? "proto" : "json"} ${ext.sourceTag} "${ext.trackName}" lines=${ext.entries.length} mode=${cfg.displayMode}`);
      $done({ status: 200, headers: makeResponseHeaders($response.headers, isProto), body: outBody });
      return;
    }
  }

  // 3b. Official Spotify lyrics (HTTP 200)
  let needFallback = !hasOfficial;
  if (hasOfficial) {
    const res = isProto
      ? await handleOfficialProtobuf(bytes, cfg, debug)
      : await handleOfficialJson(isStringBody ? $response.body : utf8Decode(bytes), cfg, debug);
    if (res.empty) {
      needFallback = true;
    } else if (res.skipped) {
      info(`SKIP ${isProto ? "proto" : "json"} ${res.skipped} track=${trackId}`);
      $done({});
      return;
    } else if (res.body !== null) {
      const outBody = isProto ? res.body : isStringBody ? res.body : utf8Encode(res.body);
      info(`OK ${isProto ? "proto" : "json"} official+google lines=${res.count} mode=${cfg.displayMode}`);
      $done({ status: 200, headers: makeResponseHeaders($response.headers, isProto), body: outBody });
      return;
    }
  }

  // 3c. External lyrics FALLBACK when Spotify returned 404 or empty lyrics
  if (needFallback && cfg.externalLyrics !== "off" && trackId) {
    const ext = await fetchExternalLyrics(trackId, url, $request?.headers, cfg, debug, false);
    if (ext) {
      const built = buildExternalColorLyrics(ext, cfg, isProto, origColorsRaw);
      const outBody = isProto ? built : isStringBody ? built : utf8Encode(built);
      info(`OK ${isProto ? "proto" : "json"} fallback:${ext.sourceTag} "${ext.trackName}" lines=${ext.entries.length} mode=${cfg.displayMode}`);
      $done({ status: 200, headers: makeResponseHeaders($response.headers, isProto), body: outBody });
      return;
    }
    info(`MISS status=${status} external=none track=${trackId}`);
  } else {
    info(`PASS status=${status} track=${trackId}`);
  }

  $done({});
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    parseArgs,
    base62ToHex,
    spotifyAltLangCode,
    isSameLang,
    isTranslatable,
    utf8Encode,
    utf8Decode,
    encodeVarint,
    encodeInt32Varint,
    parseFields,
    encodeFields,
    splitIntoChunks,
    parseLrc,
    mergeBilingualLrc,
    scoreSongCandidate,
    formatInlineWord,
    makeResponseHeaders,
    buildExternalColorLyrics,
    handleOfficialJson,
    handleOfficialProtobuf,
    fetchNeteaseLyrics,
    fetchLrclibLyrics,
    fetchExternalLyrics,
  };
} else {
  main().catch((e) => {
    console.log(`[SpotifyLyrics] ERR: ${e?.message || e}`);
    $done({});
  });
}

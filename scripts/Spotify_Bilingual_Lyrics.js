// Spotify Bilingual Lyrics for Loon 3.5+
// Supports JSON & lossless Protobuf (ColorLyricsResponse), multi-endpoint failover against Google 429.

const MAX_CHUNK_CHARS = 1600;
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
          const k = decodeURIComponent(pair.slice(0, idx).trim());
          const val = decodeURIComponent(pair.slice(idx + 1).trim());
          obj[k] = val;
        }
      });
    }
  }
  return {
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

function isSameLang(src, target) {
  const a = normalizeLang(src);
  const b = normalizeLang(target);
  if (!a || !b || a === "auto" || a === "und") return false;
  if (a === b) return true;
  if (a === "zh" && b.startsWith("zh")) return true;
  return a.split("-")[0] === b.split("-")[0] && !(a.startsWith("zh-") && b.startsWith("zh-"));
}

function isTranslatable(line) {
  const s = String(line || "").trim();
  if (!s) return false;
  // Skip pure musical symbols / punctuation / zero-width chars
  return /[\p{L}\p{N}]/u.test(s);
}

// ---------- Pure-JS UTF-8 codec (safe across JSC & Node) ----------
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

// ---------- Minimal lossless Protobuf wire codec ----------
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
  let n = num >>> 0;
  while (n > 0x7f) {
    out.push((n & 0x7f) | 0x80);
    n >>>= 7;
  }
  out.push(n);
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
  let shift = 0;
  while (pos < buf.length) {
    const b = buf[pos++];
    val |= (b & 0x7f) << shift;
    if ((b & 0x80) === 0) return { val: val >>> 0, pos };
    shift += 7;
  }
  throw new Error("Truncated varint");
}

function parseFields(buf) {
  const fields = [];
  let pos = 0;
  while (pos < buf.length) {
    const tag = readVarintValue(buf, pos);
    pos = tag.pos;
    const fieldNo = tag.val >>> 3;
    const wireType = tag.val & 0x07;
    if (fieldNo === 0) throw new Error("Invalid field number 0");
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
    chunks.push(encodeVarint((f.fieldNo << 3) | f.wireType));
    if (f.wireType === 2) chunks.push(encodeVarint(f.raw.length));
    chunks.push(f.raw);
  }
  return concatBytes(chunks);
}

// ---------- Translation with automatic endpoint failover ----------
function httpGet(url, headers, timeoutMs) {
  return new Promise((resolve, reject) => {
    if (typeof $httpClient === "undefined" || !$httpClient.get) {
      return reject(new Error("$httpClient unavailable"));
    }
    $httpClient.get({ url, headers, timeout: timeoutMs / 1000 }, (err, resp, data) => {
      if (err) return reject(err);
      const status = resp?.status ?? resp?.statusCode ?? 0;
      if (status < 200 || status >= 300) return reject(new Error(`HTTP ${status}`));
      resolve(data);
    });
  });
}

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
      url: `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=${tl}&q=${q}`,
      headers: { Accept: "*/*", "User-Agent": CHROME_UA },
    },
    {
      name: "google-it",
      url: `https://translate.google.com/translate_a/single?client=it&dt=t&otf=2&dj=1&sl=auto&tl=${tl}&q=${q}`,
      headers: { Accept: "*/*", "User-Agent": GTRANS_UA },
    },
    {
      name: "google-gtx",
      url: `https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=auto&tl=${tl}&q=${q}`,
      headers: { Accept: "*/*", "User-Agent": CHROME_UA, Referer: "https://translate.google.com/" },
    },
  ];
}

async function translateChunk(lines, targetLang, log) {
  const query = lines.join("\n");
  const endpoints = buildEndpoints(targetLang, query);
  let lastErr = null;
  let fallbackResult = null;

  for (let i = 0; i < endpoints.length; i++) {
    const ep = endpoints[i];
    try {
      const bodyText = await httpGet(ep.url, ep.headers, 5000);
      const kind = ep.name === "clients5" ? "clients5" : ep.name === "google-it" ? "dj1" : "gtx";
      const parsed = parseGooglePayload(kind, bodyText);
      const out = parsed.text.replace(/\r\n?/g, "\n").split("\n");
      if (out.length === lines.length) {
        log(`translated ${lines.length} lines via ${ep.name} (src=${parsed.lang || "?"})`);
        return { lines: out.map((s) => s.trim()), detectedLang: parsed.lang };
      }
      log(`line count mismatch from ${ep.name}: got ${out.length}, expected ${lines.length}`);
      if (!fallbackResult && out.length > 0) {
        fallbackResult = { lines: out.map((s) => s.trim()), detectedLang: parsed.lang };
      }
    } catch (e) {
      lastErr = e;
      log(`endpoint ${ep.name} failed: ${e?.message || e}`);
    }
  }
  if (fallbackResult) return fallbackResult;
  throw lastErr || new Error("All translation endpoints failed");
}

function splitIntoChunks(texts) {
  const chunks = [];
  let cur = [];
  let curLen = 0;
  for (let i = 0; i < texts.length; i++) {
    const t = texts[i];
    const addLen = t.length + 1;
    if (cur.length > 0 && curLen + addLen > MAX_CHUNK_CHARS) {
      chunks.push(cur);
      cur = [];
      curLen = 0;
    }
    cur.push(t);
    curLen += addLen;
  }
  if (cur.length > 0) chunks.push(cur);
  return chunks;
}

async function translateLyricsLines(origWords, targetLang, log) {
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
    const res = await translateChunk(chunks[i], targetLang, log);
    if (!detectedLang && res.detectedLang) detectedLang = res.detectedLang;
    for (let j = 0; j < chunks[i].length; j++) {
      flatTranslated.push(res.lines[j] ?? chunks[i][j]);
    }
  }

  const full = origWords.slice();
  for (let i = 0; i < indices.length; i++) {
    full[indices[i]] = flatTranslated[i];
  }
  return { translated: full, detectedLang };
}

function buildInlinePairs(orig, trans, order) {
  const o = String(orig ?? "");
  const t = String(trans ?? "");
  const same = !isTranslatable(o) || !t.trim() || t.trim().toLowerCase() === o.trim().toLowerCase();
  if (order === "trans_only") return [same ? o : t];
  if (same) return [o];
  return order === "trans_first" ? [t, o] : [o, t];
}

// ---------- Header & Format helpers ----------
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

// ---------- JSON handler ----------
async function handleJson(bodyText, cfg, log) {
  const obj = JSON.parse(bodyText);
  const lines = obj?.lyrics?.lines;
  if (!Array.isArray(lines) || lines.length === 0) return null;

  const srcLang = obj.lyrics.language || "";
  if (isSameLang(srcLang, cfg.targetLang)) {
    log(`skip JSON: source lang (${srcLang}) matches target (${cfg.targetLang})`);
    return null;
  }

  const origWords = lines.map((l) => String(l?.words ?? ""));
  const { translated, detectedLang } = await translateLyricsLines(origWords, cfg.targetLang, log);
  if (!translated || isSameLang(detectedLang, cfg.targetLang)) {
    log(`skip JSON: detected lang (${detectedLang}) matches target (${cfg.targetLang})`);
    return null;
  }

  if (cfg.displayMode === "native") {
    if (!Array.isArray(obj.lyrics.alternatives)) obj.lyrics.alternatives = [];
    obj.lyrics.alternatives.unshift({
      language: cfg.targetLang.toLowerCase(),
      lines: translated,
    });
  } else {
    const nextLines = [];
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      const pair = buildInlinePairs(origWords[i], translated[i], cfg.order);
      for (let p = 0; p < pair.length; p++) {
        nextLines.push({
          startTimeMs: String(l?.startTimeMs ?? "0"),
          words: pair[p],
          syllables: p === 0 && pair[p] === origWords[i] && Array.isArray(l?.syllables) ? l.syllables : [],
          endTimeMs: String(l?.endTimeMs ?? "0"),
        });
      }
    }
    obj.lyrics.lines = nextLines;
  }
  return JSON.stringify(obj);
}

// ---------- Lossless Protobuf handler ----------
async function handleProtobuf(bytes, cfg, log) {
  const topFields = parseFields(bytes);
  const lyricsFieldIdx = topFields.findIndex((f) => f.fieldNo === 1 && f.wireType === 2);
  if (lyricsFieldIdx === -1) return null;

  const lyricsFields = parseFields(topFields[lyricsFieldIdx].raw);
  const langField = lyricsFields.find((f) => f.fieldNo === 10 && f.wireType === 2);
  const srcLang = langField ? utf8Decode(langField.raw) : "";
  if (isSameLang(srcLang, cfg.targetLang)) {
    log(`skip Proto: source lang (${srcLang}) matches target (${cfg.targetLang})`);
    return null;
  }

  const lineMeta = [];
  for (let i = 0; i < lyricsFields.length; i++) {
    if (lyricsFields[i].fieldNo === 2 && lyricsFields[i].wireType === 2) {
      const sub = parseFields(lyricsFields[i].raw);
      const wordsField = sub.find((f) => f.fieldNo === 2 && f.wireType === 2);
      const startField = sub.find((f) => f.fieldNo === 1 && f.wireType === 0);
      lineMeta.push({
        fieldIdx: i,
        subFields: sub,
        startRaw: startField ? startField.raw : new Uint8Array([0]),
        words: wordsField ? utf8Decode(wordsField.raw) : "",
      });
    }
  }
  if (lineMeta.length === 0) return null;

  const origWords = lineMeta.map((m) => m.words);
  const { translated, detectedLang } = await translateLyricsLines(origWords, cfg.targetLang, log);
  if (!translated || isSameLang(detectedLang, cfg.targetLang)) {
    log(`skip Proto: detected lang (${detectedLang}) matches target (${cfg.targetLang})`);
    return null;
  }

  let newLyricsFields;
  if (cfg.displayMode === "native") {
    const altFields = [{ fieldNo: 1, wireType: 2, raw: utf8Encode(cfg.targetLang.toLowerCase()) }];
    for (let i = 0; i < translated.length; i++) {
      altFields.push({ fieldNo: 2, wireType: 2, raw: utf8Encode(translated[i]) });
    }
    const altMsg = { fieldNo: 9, wireType: 2, raw: encodeFields(altFields) };
    newLyricsFields = lyricsFields.slice();
    const firstAlt = newLyricsFields.findIndex((f) => f.fieldNo === 9);
    if (firstAlt !== -1) newLyricsFields.splice(firstAlt, 0, altMsg);
    else newLyricsFields.push(altMsg);
  } else {
    const lineIdxSet = new Map();
    for (let i = 0; i < lineMeta.length; i++) lineIdxSet.set(lineMeta[i].fieldIdx, i);
    newLyricsFields = [];
    for (let i = 0; i < lyricsFields.length; i++) {
      if (!lineIdxSet.has(i)) {
        newLyricsFields.push(lyricsFields[i]);
        continue;
      }
      const m = lineMeta[lineIdxSet.get(i)];
      const pair = buildInlinePairs(m.words, translated[lineIdxSet.get(i)], cfg.order);
      for (let p = 0; p < pair.length; p++) {
        if (pair[p] === m.words) {
          newLyricsFields.push(lyricsFields[i]);
        } else {
          newLyricsFields.push({
            fieldNo: 2,
            wireType: 2,
            raw: encodeFields([
              { fieldNo: 1, wireType: 0, raw: m.startRaw },
              { fieldNo: 2, wireType: 2, raw: utf8Encode(pair[p]) },
            ]),
          });
        }
      }
    }
  }

  const nextTop = topFields.slice();
  nextTop[lyricsFieldIdx] = { fieldNo: 1, wireType: 2, raw: encodeFields(newLyricsFields) };
  return encodeFields(nextTop);
}

// ---------- Entrypoint (exported for unit tests when loaded via Node) ----------
async function main() {
  const cfg = parseArgs(typeof $argument !== "undefined" ? $argument : undefined);
  const log = (msg) => {
    if (cfg.debugLog) console.log(`[SpotifyLyrics] ${msg}`);
  };

  if (typeof $response === "undefined") {
    const headers = deleteHeaders($request.headers, ["If-None-Match", "If-Modified-Since"]);
    log(`request -> ${$request.url}`);
    $done({ headers });
    return;
  }

  const status = $response.status ?? $response.statusCode ?? 0;
  if (status !== 200 || !$response.body) {
    log(`pass through status=${status}`);
    $done({});
    return;
  }

  const contentType = getHeader($response.headers, "Content-Type").toLowerCase();
  const isStringBody = typeof $response.body === "string";
  const bytes = toBytes($response.body);
  if (bytes.length === 0) {
    $done({});
    return;
  }

  const looksJson = contentType.includes("json") || bytes[0] === 0x7b;
  let nextBody = null;
  if (looksJson) {
    log(`handling JSON (${bytes.length}B), mode=${cfg.displayMode}, order=${cfg.order}, target=${cfg.targetLang}`);
    const outStr = await handleJson(isStringBody ? $response.body : utf8Decode(bytes), cfg, log);
    if (outStr !== null) nextBody = isStringBody ? outStr : utf8Encode(outStr);
  } else {
    log(`handling Protobuf (${bytes.length}B), mode=${cfg.displayMode}, order=${cfg.order}, target=${cfg.targetLang}`);
    const outBytes = await handleProtobuf(bytes, cfg, log);
    if (outBytes !== null) nextBody = outBytes;
  }

  if (nextBody === null) {
    $done({});
    return;
  }

  const headers = deleteHeaders($response.headers, ["Content-Length", "Content-Encoding", "ETag"]);
  headers["Cache-Control"] = "no-store";
  $done({ headers, body: nextBody });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    parseArgs,
    isSameLang,
    isTranslatable,
    utf8Encode,
    utf8Decode,
    parseFields,
    encodeFields,
    parseGooglePayload,
    buildInlinePairs,
    handleJson,
    handleProtobuf,
  };
} else {
  main().catch((e) => {
    console.log(`[SpotifyLyrics] error: ${e?.message || e}`);
    $done({});
  });
}

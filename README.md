<div align="center">

<img src="https://raw.githubusercontent.com/sooyaaabo/IconLibrary/main/App/Loon.png" width="84" height="84" alt="Loon Plugins Icon" />

# Loon Plugins

**轻量、透明、可按需开关的 Loon 3.5+ 插件、脚本与分流规则仓库**

<p>
  <img src="https://img.shields.io/badge/Loon-3.5%2B-38BDF8?style=flat-square&labelColor=0F172A" alt="Loon 3.5+" />
  <img src="https://img.shields.io/badge/Plugins-5-6366F1?style=flat-square&labelColor=0F172A" alt="Plugins: 5" />
  <img src="https://img.shields.io/badge/Rules-1-10B981?style=flat-square&labelColor=0F172A" alt="Rules: 1" />
  <img src="https://img.shields.io/badge/License-MIT-0EA5E9?style=flat-square&labelColor=0F172A" alt="MIT License" />
  <img src="https://img.shields.io/github/last-commit/Baicaioo1/Loon-Plugins?style=flat-square&labelColor=0F172A&color=A78BFA&label=Updated" alt="Last Commit" />
</p>

<p>
  <a href="#插件目录">插件目录</a> ·
  <a href="#分流规则">分流规则</a> ·
  <a href="#使用指南">使用指南</a> ·
  <a href="#目录结构">目录结构</a> ·
  <a href="#常见问题">常见问题</a> ·
  <a href="#更新日志">更新日志</a>
</p>

</div>

---

## 插件目录

| 图标 | 插件名称 | 类型 | 资源开销 | 简介 | 安装 | 源码 |
| :---: | :--- | :---: | :---: | :--- | :---: | :---: |
| <img src="https://fastly.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Airport.png" width="24" height="24" alt="Airport" /> | **节点后缀解析器** | `parser` | `1 脚本 / 0 MITM` | 自动识别机场域名并统一追加短名后缀，过滤信息横幅，零协议参数改动 | [一键安装](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FBaicaioo1%2FLoon-Plugins%2Fmain%2Fplugins%2FNodeSuffixParser.lpx) | [`NodeSuffixParser.lpx`](plugins/NodeSuffixParser.lpx) |
| <img src="https://raw.githubusercontent.com/sooyaaabo/IconLibrary/main/App/CheLaiLe.png" width="24" height="24" alt="CheLaiLe" /> | **车来了去广告** | `adblock` | `0 脚本 / 8 MITM` | 适配车来了 7.6.7+（开屏、横幅、运营位、详情页信息流），保业务与推送 | [一键安装](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FBaicaioo1%2FLoon-Plugins%2Fmain%2Fplugins%2FCheLaiLe_Remove_Ads.lpx) | [`CheLaiLe_Remove_Ads.lpx`](plugins/CheLaiLe_Remove_Ads.lpx) |
| <img src="https://raw.githubusercontent.com/sooyaaabo/IconLibrary/main/App/Soul.png" width="24" height="24" alt="Soul" /> | **Soul全能净化** | `adblock` | `5 脚本 / 7 MITM` | 去广告、界面净化、私聊免礼、阅后即焚预览、隐藏访客与 26 项独立开关 | [一键安装](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FBaicaioo1%2FLoon-Plugins%2Fmain%2Fplugins%2FSoul_AllInOne.lpx) | [`Soul_AllInOne.lpx`](plugins/Soul_AllInOne.lpx) |
| <img src="https://raw.githubusercontent.com/sooyaaabo/IconLibrary/main/App/Spotify.png" width="24" height="24" alt="Spotify" /> | **Spotify 双语歌词** | `enhance` | `1 脚本 / 4 MITM` | 官方歌词翻译 + 网易云人工双语 / LRCLIB 第三方歌词补全，多端点避开 429，免点按钮显示 | [一键安装](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FBaicaioo1%2FLoon-Plugins%2Fmain%2Fplugins%2FSpotify_Bilingual_Lyrics.lpx) | [`Spotify_Bilingual_Lyrics.lpx`](plugins/Spotify_Bilingual_Lyrics.lpx) |
| <img src="https://fastly.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Lock.png" width="24" height="24" alt="Lock" /> | **分享链接防追踪** | `enhance` | `1 脚本 / 68 MITM` | 覆盖 24 个高频平台与 15 个短链，剥离分享身份 ID 与追踪尾巴，保留 `xsec_token` / 公众号 `chksm` | [一键安装](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FBaicaioo1%2FLoon-Plugins%2Fmain%2Fplugins%2FShareLink_Privacy_Cleaner.lpx) | [`ShareLink_Privacy_Cleaner.lpx`](plugins/ShareLink_Privacy_Cleaner.lpx) |

> Raw 订阅地址（手动导入用）：
>
> ```text
> https://raw.githubusercontent.com/Baicaioo1/Loon-Plugins/main/plugins/NodeSuffixParser.lpx
> https://raw.githubusercontent.com/Baicaioo1/Loon-Plugins/main/plugins/CheLaiLe_Remove_Ads.lpx
> https://raw.githubusercontent.com/Baicaioo1/Loon-Plugins/main/plugins/Soul_AllInOne.lpx
> https://raw.githubusercontent.com/Baicaioo1/Loon-Plugins/main/plugins/Spotify_Bilingual_Lyrics.lpx
https://raw.githubusercontent.com/Baicaioo1/Loon-Plugins/main/plugins/ShareLink_Privacy_Cleaner.lpx
> ```

---

## 分流规则

| 规则集 | 条数 | 建议策略 | 简介 | 源码 |
| :--- | :---: | :---: | :--- | :---: |
| **Ultra Mobile** | `17` | `家宽` | Ultra Mobile 业务/支付风控/客服与 T-Mobile Wi-Fi Calling（ePDG）分流规则 | [`UltraMobile.list`](rules/UltraMobile.list) |

> Raw 规则订阅地址（无策略后缀，适配 Loon / Surge）：
>
> ```text
> https://raw.githubusercontent.com/Baicaioo1/Loon-Plugins/main/rules/UltraMobile.list
> ```

---

## 使用指南

### 1. 节点后缀解析器

[`plugins/NodeSuffixParser.lpx`](plugins/NodeSuffixParser.lpx) · [`scripts/NodeSuffixParser.js`](scripts/NodeSuffixParser.js)

- **零协议侵入**：仅重写节点名称与过滤信息横幅，`AnyTLS`、`VLESS-Reality`、`Hysteria2`、`VMess`、`Trojan`、`SS`、`TUIC` 等协议参数原样透传。
- **隐私安全**：公开仓库不含任何个人订阅或机场域名，映射规则仅保存在本机 Loon 插件参数中。
- **幂等与自动回退**：末尾已含目标后缀时跳过追加；空后缀、非节点订阅、解析异常或过滤后节点为 0 时自动返回原始内容，绝不清空节点。

```diff
# 原始订阅节点（多机场混在一起，难以区分来源）
- 剩余流量：888.88 GB = AnyTLS, ...
- 套餐到期：长期有效 = AnyTLS, ...
- 🇭🇰 香港 01丨1x = AnyTLS, ...
- 🇯🇵 日本 01 = vless, ..., flow=xtls-rprx-vision, public-key="...", short-id=...

# 经过「节点后缀解析器」处理后（协议字段字节级保持原样）
+ 🇭🇰 香港 01丨1x「示例A」 = AnyTLS, ...
+ 🇯🇵 日本 01「示例A」 = vless, ..., flow=xtls-rprx-vision, public-key="...", short-id=...
```

**快速上手**

1. 安装并启用「**节点后缀解析器**」。
2. 进入插件详情 → **`机场域名映射（domainMap）`**，按 `关键词1|关键词2::后缀` 填写，多机场用 `;` 分隔：
   ```text
   alpha.example|alp::「示例A」;beta.test::「示例B」;/path-c::「示例C」
   ```
3. 在 Loon **配置 → 所有节点 → 点进对应订阅 → 选择解析器 →「节点后缀解析器」**，手动更新一次即可生效。后续更换临时 URL 会自动保留绑定。

**参数与优先级**

| 参数键 | 界面名称 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- |
| `suffix` | 强制后缀 | `""` | 留空时按 `domainMap` 或订阅 URL 尾部 `#suffix=` 自动匹配；填写则强制统一使用此后缀。 |
| `domainMap` | 机场域名映射 | `""` | 格式：`关键词1\|关键词2::后缀`，多组用 `;` 或换行分隔（不区分大小写，子串匹配订阅 URL）。 |
| `filterBanner` | 过滤信息横幅 | `true` | 自动跳过流量、到期、重置、官网、倍率说明等非可用节点条目。 |

```text
优先级：1. 插件参数 suffix  →  2. 订阅链接尾部 #suffix=...  →  3. 域名映射 domainMap  →  4. 原样透传
```

<details>
<summary><strong>支持格式与默认横幅过滤关键词</strong></summary>

- **支持格式**
  - Loon 完整配置（仅处理 `[Proxy]` 段，`[General]` / `[Proxy Group]` 原样保留）
  - Loon 平面节点表（`名称 = 协议, ...`）
  - Base64 或明文分享链接列表（保留 `STATUS=` / `REMARKS=` 行，支持 `vmess://` JSON `ps` 字段）
  - Clash YAML（仅改写 `proxies:` 段内 `name` 字段，保持 `proxy-groups:` 不动）
- **默认过滤关键词**（仅作用于节点名，不影响 `2.8×`、`1x`、`家宽` 等正常节点）：
  `剩余流量`、`套餐到期`、`流量`、`到期`、`过期`、`重置`、`获取`、`官网`、`网址`、`倍率格式`、`平谷`、`高峰`、`群组`、`频道`、`通知`、`公告`、`客服`、`订阅`、`导航`、`Traffic`、`Expire`、`Reset`、`Remaining`、`Quota`

</details>

---

### 2. 车来了去广告

[`plugins/CheLaiLe_Remove_Ads.lpx`](plugins/CheLaiLe_Remove_Ads.lpx)

- **适配车来了 7.6.7+**：精准拦截 `smartimg.chelaile.net.cn` 横幅素材、首页/我的页面运营位 `flowPos`、`adpub/sdk/adConfig`、活动弹窗 `encourage/activity/control`、公交详情页信息流 `infoflow`、亿广 `yg84.com` 及广点通新增上报子域（`c3/t/v/v3.gdt.qq.com`）。
- **零脚本轻量实现**：共 `43` 条规则 + `24` 条重写 + `8` 个 MITM 域名 + `0` 脚本；刻意保留百度地图定位、到站推送与公交业务接口，避免误伤。
- **使用提醒**：
  - 安装后请**停用其他旧版车来了去广告插件**，确保开启 MITM 与重写，并**彻底划掉车来了 App 重开**（有旧开屏缓存时清一次缓存）。
  - 规则中的 `jomoxc.com` 为百度广告视频动态回源 CDN 池，如发现误伤其他 App 视频加载，删除该行即可。

---

### 3. Soul全能净化

[`plugins/Soul_AllInOne.lpx`](plugins/Soul_AllInOne.lpx) · [`scripts/Soul_AllInOne.js`](scripts/Soul_AllInOne.js)

- **精简可控**：共 `21` 条规则 + `30` 条重写 + `5` 条本地化响应脚本 + `7` 个 `soulapp.cn` MITM 域名（剔除第三方合集中冗余裸 IP）；官方广告域名置于 `DOMAIN-SUFFIX, soulapp.cn, DIRECT` 之前避免被遮蔽。
- **使用提醒**：安装后请**停用/删除其他重复的 Soul 去广告插件**，再彻底重启 Soul App；`私聊免礼` 与 `阅后即焚通知预览` 依赖客户端响应改写，如服务端调整校验可单独关闭对应开关。

| 分组 | 开关内容 | 默认状态 | 作用 |
| :--- | :--- | :---: | :--- |
| **去广告与界面净化** | `基础去广告`、`私聊与消息页净化`、`广场与派对页净化`、`我的页面精简`、`星球去红点与福袋` | **默认开** | 开屏/悬浮/横幅广告、青少年弹窗、更新提示、礼物榜、聊天推荐、派对横幅、星轨 Tab、红点与福袋 |
| **功能增强** | `隐藏主页访问数量提示`、`私聊免礼`、`阅后即焚通知预览` | **默认开** | 清零访客提示卡、去除客户端私聊送礼限制提示、阅后即焚图片弹出系统通知预览（不改原响应体） |
| **星球入口自定义** | `自定义星球页面按钮` + 6 个入口子开关 | **总开关默认关** | 关着仅去红点与福袋；开启后仅显示勾选的入口 |
| **派对分类自定义** | `自定义派对频道分类` + 10 个分类子开关 | **总开关默认关** | 关着保留全部分类；开启后仅显示勾选的分类 |

---

### 4. Spotify 双语歌词

[`plugins/Spotify_Bilingual_Lyrics.lpx`](plugins/Spotify_Bilingual_Lyrics.lpx) · [`scripts/Spotify_Bilingual_Lyrics.js`](scripts/Spotify_Bilingual_Lyrics.js)

- **官方翻译 + 第三方歌词补全（对标 DualSubs）**：
  - 内置 **网易云音乐**（`cloudsearch/pc` + `/api/song/lyric`，优先采用高质量人工中文 `tlyric`）与 **LRCLIB**（`syncedLyrics`）双重第三方曲库，配合 `/v1/tracks?` 被动曲目缓存、`api.spotify.com` 按需查询与 `oEmbed` 兜底。
  - 翻译层按顺序自动切换 `clients5.google.com` → `translate.google.com (client=it)` → `translate.googleapis.com (client=gtx)` 避开 `HTTP 429`，请求阶段剥离 `If-None-Match` / `If-Modified-Since` 避免 `304` 跳过。
- **零依赖原生 Loon 3.5+ 实现**：无需 BoxJs、PreferencePanes 或 `DualSubs: Universal`；覆盖 `api.spotify.com`、`spclient.wg.spotify.com`、`spclient.spotify.com`、`*-spclient.spotify.com`，无损支持 JSON 与 Protobuf（`ColorData` 10 字节有符号 varint 完整编码）。
- **参数说明**：
  - `externalLyrics`：默认 `prefer`（优先使用网易云人工中文双语 `tlyric`，无人工译文则翻译官方歌词，无官方歌词时自动用网易云/LRCLIB 补全）；可选 `fallback`（仅在 `404` / 空歌词时补全）、`off`（仅翻译官方歌词）。
  - `displayMode`：默认 `inline`（同句 `\n` 换行直接双语显示，保持 1:1 `startTimeMs` 并同步更新 2026 播放页预览卡片 `f17`）；可选 `native`（写入 `alternatives` `"zh"` 并补充 `f19` 可用翻译语言列表，需点击右上角翻译图标）。
  - `order`：`origin_first`（原文在上）/ `trans_first`（译文在上）/ `trans_only`（仅译文），仅对 `inline` 生效。
  - `targetLang`：`zh-CN` / `zh-TW` / `en` / `ja` / `ko`；与源语言相同时自动跳过。
  - `debugLog`：默认关闭时仍会输出 1 行 `[SpotifyLyrics]` 命中摘要，开启后输出完整排障信息。
- **排障提醒**：
  1. 先**停用** `DualSubs: Spotify` 与其他旧版 Spotify 歌词插件避免冲突。
  2. 在 Loon **MITM 设置中开启「MITM over HTTP/2」和「QUIC 回退」**（Spotify 走 HTTP/2，未开启将无法捕获歌词请求），并确保 `Spotify` 策略组正常走代理。
  3. **彻底划掉 Spotify 重开**并切一首新歌（避开本地歌词缓存）；仍未显示时到 Loon 脚本日志搜索 **`[SpotifyLyrics]`** 查看命中状态。

---

### 5. 分享链接防追踪

[`plugins/ShareLink_Privacy_Cleaner.lpx`](plugins/ShareLink_Privacy_Cleaner.lpx) · [`scripts/ShareLink_Privacy_Cleaner.js`](scripts/ShareLink_Privacy_Cleaner.js)

- **两段式零开销脱敏**：
  - **请求阶段**：仅匹配带 `?` 查询串的 `GET`/`HEAD` 请求（干净链接零脚本触发），浏览器打开网页时自动 `302` 净化地址栏方便直接复制转发，非 HTML 请求则静默重写。
  - **短链响应阶段**：拦截 `b23.tv`、`v.douyin.com`、`163cn.tv`、`t.cn`、`xhslink.com`、`spotify.link`、`youtu.be`、`m.tb.cn`、`c6.y.qq.com`、`v.kuaishou.com`、`dpurl.cn`、`vt.tiktok.com`、`vm.tiktok.com`、`a.co`、`amzn.to` 共 15 个短链的 `30x` `Location` 头（含网易云 `#/song?` 哈希路由），在发出第二跳前脱敏并以小写 `location` / `cache-control: no-store` 去重输出。
- **覆盖平台与参数边界（24 个平台 / 68 个精确叶子 MITM 域名）**：
  - **国内高频**：微信公众号（`poc_token`、`scene`、`sharer_shareinfo`，**严格保留 `__biz`/`mid`/`idx`/`sn`/`chksm`/`signature`**）、网易云音乐（`userid`、`uct2`、`dlt`）、QQ 音乐（`uin`、`ADTAG`、`share_uid`）、抖音（`u_code`、`sec_uid`、`iid`、`did`）、快手（`fid`、`shareToken`、`userid`）、微博（`luicode`、`lfid`、`u`、`wm`）、B 站（`vd_source`、`spm_id_from`、`buvid`）、小红书（`app_uid`、`shareRedId`、`xhsshare`，**严格保留 `xsec_token` / `xsec_source`**）、知乎（`utm_oi`、`share_code`）、豆瓣（`_i`、`dt_dapp`）、淘宝/天猫（`spm`、`ut_sk`）、京东（`gx`、`utm_user`）、拼多多（`refer_share_uin`、`refer_share_id`）、闲鱼（`ut_sk`、`spm`）、美团/点评（`sharertoken`、`utm_fromapp`）、什么值得买（`zdm_ss`、`send_by`）。
  - **海外高频**：Spotify（`si`、`context`）、YouTube（`si`、`pp`）、TikTok（`_r`、`_t`、`u_code`）、Instagram（`igsh`/`igshid`，保留 `img_index`）、Threads（`xmt`、`slof`）、Reddit（`share_id`、`rdt`，保留 `context`）、X（`s`、`t`）、Amazon（`tag`、`ref`、`qid`、`dib`）及全站通用 `utm_*` / `fbclid` / `gclid` / `igshid`。
  - **安全白名单**：绝不对 `*.apple.com`、`*.google.com`、`github.com`、AI 服务（OpenAI/Gemini/Grok 等）、Netflix、音视频流及 `oauth`/`login`/`api` 路径开启 MITM 或剥参。
- **本地剪贴板说明**：若 App 在本地离线生成带身份 ID 的链接写入剪贴板（不发网络请求），代理层无法拦截；发人前在 Chrome/Safari 打开一次会自动 `302` 变干净再复制，或配合 iOS 快捷指令清洗剪贴板。

---

### 6. Ultra Mobile 分流规则

[`rules/UltraMobile.list`](rules/UltraMobile.list)

- **覆盖范围**：Ultra Mobile 官网/App 登录、支付风控（`request.eprotect.vantivcnp.com`）、在线客服（`livechatinc.com`），以及 T-Mobile Wi-Fi Calling（`ePDG` 信令域名与 `208.54.0.0/16`、`66.94.0.0/19`、`206.29.177.36/32` 核心网段，带 `no-resolve`）。
- **策略建议**：绑定到**手动美国家宽 / 美国原生纯净节点策略组**（如 `家宽`），不建议走自动切换测速组，避免登录与支付环节频繁换 IP。
- **iOS 限制说明**：iOS 系统底层的 VoWiFi（IPSec UDP 500/4500）常绕过本机代理 App 的 TUN 网卡；若本地宽带封锁 UDP 500/4500 导致无法注册 `T-Mobile Wi-Fi`，需在路由器/旁路由层做 UDP 转发或分流。

---

## 目录结构

```text
Loon-Plugins/
├── plugins/
│   ├── NodeSuffixParser.lpx       # 节点后缀解析器
│   ├── CheLaiLe_Remove_Ads.lpx    # 车来了去广告（7.6.7+）
│   ├── Soul_AllInOne.lpx          # Soul 全能净化（26 项开关）
│   ├── Spotify_Bilingual_Lyrics.lpx # Spotify 双语歌词（零依赖）
│   └── ShareLink_Privacy_Cleaner.lpx # 分享链接防追踪（68 MITM）
├── scripts/
│   ├── NodeSuffixParser.js        # 节点后缀解析脚本
│   ├── Soul_AllInOne.js           # Soul 响应处理脚本
│   ├── Spotify_Bilingual_Lyrics.js # Spotify 双语歌词脚本
│   └── ShareLink_Privacy_Cleaner.js # 分享链接去追踪脚本
├── rules/
│   └── UltraMobile.list           # Ultra Mobile / T-Mobile ePDG 规则集
├── LICENSE
└── README.md
```

---

## 常见问题

<details>
<summary><strong>点击展开（节点解析器 / iCloud 同步 / 去广告缓存）</strong></summary>

- **能不能由插件默认自动给所有机场开启解析器？**
  不能。Loon 安全隔离禁止插件自动修改主配置 `[Remote Proxy]` 中的订阅开关，每个机场手动绑定一次后，后续刷新或替换临时链接会自动沿用。
- **能不能不重新拉取链接，直接给已缓存的节点改名？**
  远程订阅的已缓存节点不支持离线改名。`#!type=parser` 仅在拉取/刷新远端订阅时执行；若临时链接已过期，可先提前挂好解析器，下次换新链接刷新时自动生效。
- **多设备开启 iCloud 同步后，节点后缀解析器为什么没生效？**
  Loon 不会把插件 `[Argument]` 参数（如 `domainMap`）写入 `.lcf` 同步文件，参数仅保存在单台设备本地。在第二台设备重新填入一次 `domainMap` 即可。
- **机场更换了新域名怎么办？**
  直接在手机插件参数的 `domainMap` 中用 `|` 并列追加新关键词，例如 `old.example|new.example::「示例A」`，无需改动仓库代码。
- **如何确认节点后缀解析器是否正常执行？**
  在 Loon 日志中搜索 `[NodeSuffixParser]`，会输出类似 `suffix=「示例A」 count=42 mode=base64-lines` 的摘要。
- **装完去广告插件还是弹出旧开屏广告怎么办？**
  先停用同类重复插件并确认 MITM + 重写已开启，再彻底划掉对应 App 进程重新打开（仍有旧图缓存时清除 App 缓存或重装一次）。

</details>

---

## 更新日志

<details>
<summary><strong>点击展开版本记录</strong></summary>

- **v1.5.1**（2026-12-28）
  - 扩充 `ShareLink_Privacy_Cleaner` 至 `v1.1`：新增微信公众号（保留 `__biz`/`mid`/`idx`/`sn`/`chksm`）、QQ 音乐、拼多多、闲鱼、豆瓣、快手、美团/点评、什么值得买、TikTok、Instagram、Reddit、Threads、Amazon 共 13 个高频平台与 7 个短链（累计 24 个平台 / 15 个短链 / 68 个精确叶子 MITM 域名）；移除路径白名单中的 `v[0-9]+` 以兼容 QQ 音乐 `/v8/playsong.html`。
- **v1.5.0**（2026-12-28）
  - 新增 `ShareLink_Privacy_Cleaner.lpx` + `scripts/ShareLink_Privacy_Cleaner.js`：原生 Loon 3.5+ 零依赖分享链接防追踪插件（30 个精确叶子 MITM 域名，支持浏览器 302 地址栏净化、短链 `Location` 头脱敏、网易云哈希路由清理，保留小红书 `xsec_token`/`xsec_source`，不触碰 Apple/Google/AI/登录接口）。
- **v1.4.3**（2026-12-28）
  - 修复 HTTP/2 小写响应头 `content-type` / `cache-control` 未去重导致 Loon 发出重复头被 Spotify 9.2.10 拒收重试的问题。
  - 修复 `zh-Hant` / `z1` 等繁体中文歌曲被误翻成简体中文的问题（同属 `zh` 系自动跳过），并在 `prefer` 覆盖官方歌词时原样保留专辑封面配色 `colors` 字段、省略 proto3 默认零值字段 `f3`/`f12`。
- **v1.4.2**（2026-12-28）
  - 修复真机致命 Bug：Loon `$httpClient.get` 的 `timeout` 单位为毫秒（ms）而非秒，此前传入 `4`/`5` 导致全部外发请求在 `7–11 ms` 内超时；同时改为按 `encodeURIComponent` 编码后长度分片（`<= 1600`），避免日/韩/中文 GET URL 膨胀超长。
  - 新增同域名 `spclient /metadata/4/track/<hex>`（纯 JS Base62→Hex）曲目元数据查询，将 `externalLyrics` 默认设为 `prefer`（优先采用网易云人工 `tlyric`），并适配 2026 Spotify Protobuf 预览卡片字段 `f17` 与可用翻译语言字段 `f19`。
- **v1.4.1**（2026-12-28）
  - 升级 `Spotify_Bilingual_Lyrics` v2：参考 `DualSubs: Spotify` 新增网易云音乐（含人工 `tlyric`）与 LRCLIB 第三方歌词补全（支持 `fallback` / `prefer` / `off`）、`/v1/tracks?` 曲目缓存与按需查询 + `oEmbed` 兜底。
  - 修复 Loon 3.5+ V2 `[Script]` 语法兼容性（移除 `enable=` / `timeout=` 混用）、改为同句 `\n` 换行保持 1:1 `startTimeMs` 防 iOS 吞行、修正 `native` 语言码为 `zh`，并补全 10 字节有符号 `int32` varint 与常驻 1 行 `[SpotifyLyrics]` 命中日志。
- **v1.4.0**（2026-12-28）
  - 新增 `Spotify_Bilingual_Lyrics.lpx` + `scripts/Spotify_Bilingual_Lyrics.js`：原生 Loon 3.5+ 零依赖 Spotify 双语歌词插件（支持 `*-spclient.spotify.com`、JSON/Protobuf 无损解析、3 端点自动故障切换避开 Google 429、`inline` 免点击双行 / `native` 原生按钮双模式）。
- **v1.3.0**（2026-12-28）
  - 新增 `rules/UltraMobile.list`：收录 17 条 Ultra Mobile 业务/支付风控/客服及 T-Mobile Wi-Fi Calling（ePDG）分流规则。
  - 重排 `README.md`，统一展示全部插件、分流规则、使用指南与目录结构。
- **v1.2.0**（2026-12-25）
  - 新增 `Soul_AllInOne.lpx` + `scripts/Soul_AllInOne.js`：整合去广告、界面净化、私聊免礼、阅后即焚通知预览、隐藏访客提示及 26 项独立开关（7 个精简 MITM 域名）。
- **v1.1.0**（2026-12-25）
  - 新增 `CheLaiLe_Remove_Ads.lpx`：基于 [CaoXiaoMann/XiaoMan](https://github.com/CaoXiaoMann/XiaoMan) 适配为原生 Loon 插件（车来了 7.6.7+ 去广告，0 脚本、8 MITM 域名，补充公交详情页信息流拦截）。
- **v1.0.0**（2026-12-25）
  - 首发 `NodeSuffixParser.lpx`：支持多机场 `domainMap` 自动识别、4 类订阅格式兼容、横幅过滤、幂等与零丢失回退。

</details>

---

<div align="center">

<sub><a href="LICENSE">MIT License</a> · Maintained by <a href="https://github.com/Baicaioo1">Baicaioo1</a> · Credits: <a href="https://github.com/Koolson/Qure">Koolson/Qure</a>, <a href="https://github.com/sooyaaabo/IconLibrary">sooyaaabo/IconLibrary</a>, <a href="https://github.com/CaoXiaoMann/XiaoMan">CaoXiaoMann/XiaoMan</a>, ZenmoFeiShi, ishowshu, RuCu6, iKeLee</sub>

</div>

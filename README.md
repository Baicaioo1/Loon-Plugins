<div align="center">

<img src="https://fastly.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Airport.png" width="84" height="84" alt="Loon Plugins Icon" />

# Loon Plugins

**轻量、无侵入、开箱即用的 Loon 3.5+ 实用插件与资源解析器集合**

<p>
  <img src="https://img.shields.io/badge/Loon-3.5%2B-38BDF8?style=flat-square&labelColor=0F172A" alt="Loon 3.5+" />
  <img src="https://img.shields.io/badge/Plugins-Parser%20%26%20AdBlock-6366F1?style=flat-square&labelColor=0F172A" alt="Plugins: Parser & AdBlock" />
  <img src="https://img.shields.io/badge/Protocol-Zero--Loss-10B981?style=flat-square&labelColor=0F172A" alt="Zero-Loss" />
  <img src="https://img.shields.io/badge/License-MIT-0EA5E9?style=flat-square&labelColor=0F172A" alt="MIT License" />
  <img src="https://img.shields.io/github/last-commit/Baicaioo1/Loon-Plugins?style=flat-square&labelColor=0F172A&color=A78BFA&label=Updated" alt="Last Commit" />
</p>

<p>
  <a href="https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FBaicaioo1%2FLoon-Plugins%2Fmain%2Fplugins%2FNodeSuffixParser.lpx">
    <img src="https://img.shields.io/badge/%E4%B8%80%E9%94%AE%E5%AF%BC%E5%85%A5%20Loon-%E8%8A%82%E7%82%B9%E5%90%8E%E7%BC%80%E8%A7%A3%E6%9E%90%E5%99%A8-38BDF8?style=for-the-badge&logo=apple&logoColor=white&labelColor=0F172A" alt="一键导入 Loon" />
  </a>
</p>

<p>
  <a href="#插件目录">插件目录</a> ·
  <a href="#效果预览">效果预览</a> ·
  <a href="#快速上手">快速上手</a> ·
  <a href="#参数说明">参数说明</a> ·
  <a href="#常见问题">常见问题</a>
</p>

</div>

---

## 插件目录

| 图标 | 插件名称 | 类型 | 简介 | 安装 | 源码 |
| :---: | :--- | :---: | :--- | :---: | :---: |
| <img src="https://fastly.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Airport.png" width="24" height="24" alt="Airport" /> | **节点后缀解析器** | `parser` | 自动识别机场域名并统一追加短名后缀，过滤信息横幅，零协议参数改动 | [一键安装](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FBaicaioo1%2FLoon-Plugins%2Fmain%2Fplugins%2FNodeSuffixParser.lpx) | [`NodeSuffixParser.lpx`](plugins/NodeSuffixParser.lpx) |
| <img src="https://raw.githubusercontent.com/sooyaaabo/IconLibrary/main/App/CheLaiLe.png" width="24" height="24" alt="CheLaiLe" /> | **车来了去广告** | `adblock` | 适配车来了 7.6.7+ 去广告（开屏、横幅、运营位、详情页信息流），0 脚本、保业务与推送 | [一键安装](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FBaicaioo1%2FLoon-Plugins%2Fmain%2Fplugins%2FCheLaiLe_Remove_Ads.lpx) | [`CheLaiLe_Remove_Ads.lpx`](plugins/CheLaiLe_Remove_Ads.lpx) |
| <img src="https://raw.githubusercontent.com/sooyaaabo/IconLibrary/main/App/Soul.png" width="24" height="24" alt="Soul" /> | **Soul全能净化** | `adblock` | 去广告、私聊/广场/派对/我的页面净化、私聊免礼、阅后即焚预览、隐藏访客与入口/分类独立开关（7 MITM） | [一键安装](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2FBaicaioo1%2FLoon-Plugins%2Fmain%2Fplugins%2FSoul_AllInOne.lpx) | [`Soul_AllInOne.lpx`](plugins/Soul_AllInOne.lpx) |

> Raw 订阅地址（手动导入用）：
>
> ```text
> https://raw.githubusercontent.com/Baicaioo1/Loon-Plugins/main/plugins/NodeSuffixParser.lpx
> https://raw.githubusercontent.com/Baicaioo1/Loon-Plugins/main/plugins/CheLaiLe_Remove_Ads.lpx
> https://raw.githubusercontent.com/Baicaioo1/Loon-Plugins/main/plugins/Soul_AllInOne.lpx
> ```

---

## 分流规则

| 规则集 | 条数 | 建议策略 | 简介 | 源码 |
| :--- | :---: | :---: | :--- | :---: |
| **Ultra Mobile** | `17` | `家宽` | Ultra Mobile 业务/支付风控/客服与 T-Mobile Wi-Fi Calling（ePDG）分流规则 | [`UltraMobile.list`](rules/UltraMobile.list) |

> Raw 规则订阅地址：
>
> ```text
> https://raw.githubusercontent.com/Baicaioo1/Loon-Plugins/main/rules/UltraMobile.list
> ```

---

## 效果预览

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

---

## 核心特性

- **零协议侵入**：仅重写节点名称与过滤信息横幅，`AnyTLS`、`VLESS-Reality`、`Hysteria2`、`VMess`、`Trojan`、`SS`、`TUIC` 等所有协议参数原样透传。
- **全格式兼容**：支持 Loon 完整配置（`[General]` + `[Proxy]`）、Loon 平面节点表、Base64 / 明文 URI（含 `vmess://` JSON 与 `STATUS=`）、Clash YAML（inline / block）。
- **隐私安全**：公开仓库不含任何个人订阅或机场域名，映射规则仅保存在你本机 Loon 插件参数中。
- **异常自动回退**：空后缀、非节点订阅、解析异常或过滤后节点数为 0 时自动返回原始内容，绝不因刷新失败清空节点。
- **幂等不重复**：节点末尾已含目标后缀时跳过追加，反复解析结果始终一致。

---

## 快速上手

1. **安装插件**：点击上方「一键导入 Loon」按钮，或在 Loon 插件页粘贴上方 Raw 地址添加并启用「**节点后缀解析器**」。
2. **配置映射**：进入插件设置 → **`机场域名映射（domainMap）`**，按 `关键词1|关键词2::后缀` 填入你的机场规则，多机场用 `;` 分隔：
   ```text
   alpha.example|alp::「示例A」;beta.test::「示例B」;/path-c::「示例C」
   ```
3. **绑定订阅**：在 Loon **配置 → 所有节点 → 点进对应订阅 → 选择解析器 →「节点后缀解析器」**，手动更新一次即可生效。
   - 后续即使更换该订阅的临时 URL，解析器绑定和映射规则都会**自动保留**。

---

## 参数说明

| 参数键 | 界面名称 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- |
| `suffix` | 强制后缀 | `""` | 留空时按 `domainMap` 或订阅 URL 尾部 `#suffix=` 自动匹配；填写则强制所有绑定该解析器的机场统一追加此后缀。 |
| `domainMap` | 机场域名映射 | `""` | 格式：`关键词1\|关键词2::后缀`，多组用 `;` 或换行分隔（不区分大小写，子串匹配订阅 URL）。 |
| `filterBanner` | 过滤信息横幅 | `true` | 自动跳过流量、到期、重置、官网、倍率格式说明等非可用节点条目。 |

**后缀解析优先级**

```text
1. 插件参数 suffix  →  2. 订阅链接尾部 #suffix=...  →  3. 域名映射 domainMap  →  4. 原样透传（不改名）
```

---

## 进阶说明

<details>
<summary><strong>支持格式与横幅过滤关键词</strong></summary>

- **支持格式**
  - Loon 完整配置（仅处理 `[Proxy]` 段，`[General]` / `[Proxy Group]` 原样保留）
  - Loon 平面节点表（`名称 = 协议, ...`）
  - Base64 或明文分享链接列表（保留 `STATUS=` / `REMARKS=` 行，支持 `vmess://` JSON `ps` 字段）
  - Clash YAML（仅改写 `proxies:` 段内 `name` 字段，保持 `proxy-groups:` 不动）
- **默认过滤关键词**（仅作用于节点名，不影响 `2.8×`、`1x`、`家宽` 等正常节点）：
  `剩余流量`、`套餐到期`、`流量`、`到期`、`过期`、`重置`、`获取`、`官网`、`网址`、`倍率格式`、`平谷`、`高峰`、`群组`、`频道`、`通知`、`公告`、`客服`、`订阅`、`导航`、`Traffic`、`Expire`、`Reset`、`Remaining`、`Quota`

</details>

<details id="常见问题">
<summary><strong>常见问题（FAQ）</strong></summary>

- **能不能由插件默认自动给所有机场开启解析器？**
  不能。Loon 的安全隔离禁止插件自动修改主配置 `[Remote Proxy]` 中的订阅开关，且 `[General]` 的全局 `resource-parser` 仍需各订阅行开启 `parser-enabled=true` 才会触发。每个机场手动绑定一次后，后续刷新或替换临时链接会自动沿用。
- **能不能不重新拉取链接，直接给已缓存的节点改名？**
  远程订阅的已缓存节点不支持离线改名。`#!type=parser` 仅在拉取/刷新远端订阅时执行；若某家机场的临时链接已过期，建议先保留旧缓存并提前挂好解析器，等下次换新链接刷新时会自动生效。
- **机场更换了新域名怎么办？**
  直接在手机插件参数的 `domainMap` 里追加新关键词（用 `|` 并列），例如 `old.example|new.example::「示例A」`，无需改仓库代码。
- **如何确认插件是否正常执行？**
  在 Loon 日志中搜索 `[NodeSuffixParser]`，会输出类似 `suffix=「示例A」 count=42 mode=base64-lines` 的单行摘要。

</details>

<details>
<summary><strong>更新日志（Changelog）</strong></summary>

- **v1.3.0**（2026-12-28）
  - 新增 `rules/UltraMobile.list`：收录 17 条 Ultra Mobile 业务/支付风控/客服及 T-Mobile Wi-Fi Calling（ePDG）分流规则（无策略后缀，适配 Loon / Surge 远程订阅）。
- **v1.2.0**（2026-12-25）
  - 新增 `Soul_AllInOne.lpx` + `scripts/Soul_AllInOne.js`：整合基础去广告、私聊/广场/派对/我的页面净化、私聊免礼、阅后即焚通知预览、隐藏主页访客提示，以及星球入口与派对分类共 26 项独立开关（7 个精简 MITM 域名）。
- **v1.1.0**（2026-12-25）
  - 新增 `CheLaiLe_Remove_Ads.lpx`：基于 [CaoXiaoMann/XiaoMan](https://github.com/CaoXiaoMann/XiaoMan) 适配为原生 Loon 插件（车来了 7.6.7+ 去广告，0 脚本、8 MITM 域名，补充公交详情页信息流拦截）。
- **v1.0.0**（2026-12-25）
  - 首发 `NodeSuffixParser.lpx`：支持多机场 `domainMap` 自动识别、4 类订阅格式兼容、横幅过滤、幂等与零丢失回退。

</details>

---

<div align="center">

<sub>MIT License · Maintained by <a href="https://github.com/Baicaioo1">Baicaioo1</a> · Credits: <a href="https://github.com/Koolson/Qure">Koolson/Qure</a>, <a href="https://github.com/CaoXiaoMann/XiaoMan">CaoXiaoMann/XiaoMan</a>, <a href="https://github.com/sooyaaabo/IconLibrary">sooyaaabo/IconLibrary</a>, ZenmoFeiShi, ishowshu, RuCu6, iKeLee</sub>

</div>

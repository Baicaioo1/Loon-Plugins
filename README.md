# Loon-Plugins

自用 Loon（iOS 3.5+）插件与资源解析器集合。

## 节点后缀解析器（`NodeSuffixParser.lpx`）

- **安装链接（Raw）**：`https://raw.githubusercontent.com/Baicaioo1/Loon-Plugins/main/plugins/NodeSuffixParser.lpx`
- **作用**：为远端节点订阅统一追加机场短名后缀、过滤流量/到期/官网等非节点横幅，**不改动任何协议参数字段**。
- **支持格式**：Loon 完整配置（`[General]` + `[Proxy]`）、Loon 平面节点表、Base64 / 明文 URI（含 `vmess://` JSON 与 `STATUS=`）、Clash YAML（inline / block）。
- **安全回退**：空后缀、非节点订阅、解析异常或过滤后节点数为 0 时自动返回原始内容，避免刷新丢失节点。

### 参数说明

| 参数 | 说明 |
| :--- | :--- |
| `suffix`（强制后缀） | 留空时按下方 `domainMap` 或订阅 URL 尾部 `#suffix=` 自动识别；填写则强制所有使用该解析器的机场统一加上该后缀。 |
| `domainMap`（机场域名映射） | 格式：`关键词1\|关键词2::后缀`，多机场用 `;` 分隔，例如 `example.com\|demo::「示例」;foo.net::「测试」`（不区分大小写，子串匹配订阅 URL）。公开仓库不含任何个人机场信息。 |
| `filterBanner`（过滤信息横幅） | 默认开启；跳过流量、到期、重置、官网、倍率格式说明等横幅条目。 |

### 后缀优先级

1. 插件参数 `suffix`
2. 订阅链接尾部 `#suffix=...`
3. 插件参数 `domainMap` 自动匹配
4. 均未命中则原样透传（不改名）

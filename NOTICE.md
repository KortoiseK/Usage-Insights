# NOTICE

## 非官方声明

本项目是第三方开源插件，**不是** OpenCode 官方产品，也未获得其背书。

- 「OpenCode」「OpenCode Go」「OpenCode Zen」等名称与标识属于 ANOMALY INNOVATIONS, INC. 或其关联方。
- 本项目不使用其商标标识（logo）作为自己的图标；图标为本项目原创绘制。
- 名称中出现的 OpenCode 仅用于说明兼容对象（nominative use）。

## 数据来源

本插件在运行时由使用者的电脑直接请求以下公开接口，仓库中不含任何官方数据副本：

- `https://opencode.ai/inference/go/v1/usage` —— 账号额度百分比（官方文档列出的客户端用法）
- `https://opencode.ai/inference/go/v1/models` —— 模型清单、单价与各档月额度
- `https://open.er-api.com/v6/latest/USD`、`https://api.frankfurter.app/latest?from=USD&to=CNY` —— 美元兑人民币汇率

请求都带使用者本人的 API Key，只为使用者自己的账号服务，不代第三方调用、不转售、不做代理。

## 使用边界

使用时请自行遵守 OpenCode 的服务条款（<https://opencode.ai/legal/terms-of-service>），其中与本项目相关的要求包括：

- 服务仅供「自己的内部使用」，不得代表或为第三方利益使用；
- 不得批量注册账号以绕过额度；
- 不得让程序在未登录状态下持续运行并给服务带来不合理负载；
- 不得抓取、复制或存储服务的大比例内容。

本插件按上述边界设计：只用自己的 Key、只读自己的账号、默认每 10 分钟一次低频轮询、不缓存超过必要范围的元数据、不内置任何官方数据快照。

## 无担保

本项目按 MIT 许可「按现状」提供，不附带任何明示或默示担保。额度金额与单价由官方接口决定，官方调整规则后本插件的换算可能滞后，请以官方控制台为准。

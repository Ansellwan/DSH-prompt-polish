# dsh-prompt-polish

[![release](https://img.shields.io/github/v/release/Ansellwan/DSH-prompt-polish?label=release)](https://github.com/Ansellwan/DSH-prompt-polish/releases/latest)
[![npm version](https://img.shields.io/npm/v/dsh-polish-prompt)](https://www.npmjs.com/package/dsh-polish-prompt)
[![npm downloads](https://img.shields.io/npm/dm/dsh-polish-prompt)](https://www.npmjs.com/package/dsh-polish-prompt)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)
[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
[![GitHub topic: dsh-plugin](https://img.shields.io/badge/github-dsh--plugin-blue)](https://github.com/topics/dsh-plugin)
![dsh](https://img.shields.io/badge/dsh-%5E0.3.0--rc.4-blue)

**简体中文** | [English](README.en.md) · [更新日志](CHANGELOG.md) · [反馈问题](https://github.com/Ansellwan/DSH-prompt-polish/issues)

DSH（DeepSeek Harness）输入框提示词打磨插件：在输入框写好草稿后，点击右侧的 ✦ 按钮，插件会用你当前对话选中的模型，把草稿重写成一段清楚、可直接发送的提示词。

## 功能

- **一键打磨**：按钮挂在输入框右下角，点一下即重写草稿
- **模型用当前对话选的那个**：插件不自带、不指定模型，你此刻在输入框选的是什么，优化就用什么；结果条也会标明本次所用（如「已用 glm-5.3-flash 优化」）
- **假设透明**：模型改了什么（补全任务细节、删除多余标点等）会以「假设」逐条列在结果条里，点开可查看
- **一键还原**：对结果不满意，点「恢复原文」立即回到打磨前的草稿
- **零配置**：没有设置页、没有模式、没有开关，装上即用

## 界面

| 输入框按钮 | 结果条（收起） | 结果条（展开假设） |
| --- | --- | --- |
| ![输入框右侧的打磨按钮](docs/button.png) | ![结果条收起态](docs/dock-collapsed.png) | ![结果条展开假设列表](docs/dock-expanded.png) |

## 安装（复制即用）

> 要求：DeepSeek Harness 桌面版，dsh ≥ 0.3.0-rc.4。**本插件以桌面版为主**：打磨按钮和结果条都长在输入框（composer）里，需要桌面 UI 才有入口。

```bash
# 方式一：从 npm 安装（推荐）
dsh plugin --profile desktop add dsh-polish-prompt

# 方式二：GitHub 仓库直装（github: 简写，无需 npm）
dsh plugin --profile desktop add github:Ansellwan/DSH-prompt-polish

# 方式三：完整 git 地址同样可行
dsh plugin --profile desktop add https://github.com/Ansellwan/DSH-prompt-polish.git
```

`--profile` 后写你想装进哪个 profile（桌面软件用 `desktop`）；名字不存在会自动创建。

> 包名说明：GitHub 仓库名是 `DSH-prompt-polish`，npm 包名是 `dsh-polish-prompt`（词序不同——npm 上原名 `dsh-prompt-polish` 已被他人占用，故错开）。

## 与同类插件的差异

现成的同类插件大多只返回纯文本，你看不见模型改了什么。本插件用结构化输出 `{ prompt, assumptions }` 把假设摆到明面上：每一条补全都可展开查看，不满意一键还原。

## 隐私

不自带模型、不碰任何 Key、不写会话日志。优化调用只发送固定系统指令 + 草稿文本。

## 结构

| 文件 | 作用 |
| --- | --- |
| `index.js` | Host 半：`POST /dsh-prompt-polish/enhance`，解析会话模型 → `ctx.llm` 一次调用 → 解析 `{prompt, assumptions}` |
| `client.js` | Client 半：✦ 按钮（三态禁用）+ 结果条（三态 + 恢复原文） |
| `locale/*.json` | 中英文文案与插件页元数据 |

详见 [docs/DETAIL.md](docs/DETAIL.md)。

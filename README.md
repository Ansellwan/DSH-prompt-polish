# dsh-prompt-polish

**一个按钮。点一下，草稿变清楚；它替你做了假设会告诉你；不满意，一键还原。**

极简的 DSH 输入框提示词打磨插件：按钮挂 `conversation.input.right`，结果条挂 `conversation.composer.dock`。没有设置页、没有模式、没有开关 —— 模型用会话当前那个，你在输入框选的模型就是设置。

## 与同类插件的差异

所有现成同类插件返回纯文本，你看不见模型偷偷补了什么。本插件用结构化输出 `{ prompt, assumptions }` 把**假设摆到明面上**：每一条补全都可展开查看，不满意一键还原。

## 隐私

不自带模型、不碰任何 Key、不写会话日志。优化调用只发送固定系统指令 + 草稿文本。

## 结构

| 文件 | 作用 |
|---|---|
| `index.js` | Host 半：`POST /dsh-prompt-polish/enhance`，解析会话模型 → `ctx.llm` 一次调用 → 解析 `{prompt, assumptions}` |
| `client.js` | Client 半：✨ 按钮（三态禁用）+ 结果条（三态 + 恢复原文） |
| `locale/*.json` | 中英文文案与插件页元数据 |

详见 `docs/DETAIL.md`。

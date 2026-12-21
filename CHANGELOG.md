# 更新日志

## v1.0.2 — 2026-12-21

### 修复
- **Client 半入口无法激活（打磨按钮不出现）**：`__ModuleLoader__.load` 的模块 id 误写为 `dsh-prompt-polish`，与包名 `dsh-polish-prompt` 词序不一致。宿主模块系统按包名做注册去重与激活判定，id 不一致导致脚本被重复执行、第二次注册撞 `duplicate factory registration`、入口被判定未激活——已将 id 修正为与包名一致。
- 移除 `dsh.client.immediately`：stage-one 通道与依赖注入通道可能先后加载同一脚本；对齐 reasoning-effort / dsh-pet / genui 等正常插件的声明，加载时机交由注入依赖（conversation UI）就绪后触发。

## v1.0.1 — 2026-12-18

首个正式发布（[Release v1.0.1](https://github.com/Ansellwan/DSH-prompt-polish/releases/tag/v1.0.1)）。

### 新增
- 输入框右侧 ✦ 一键打磨按钮：草稿重写为清晰、可直接发送的提示词，模型跟随当前对话所选
- 结果条三态：优化完成（模型名 + 假设可展开）/ 已清晰 / 失败
- 假设透明：模型改了什么逐条可展开查看
- 一键还原原文
- 中英双语文案与插件页元数据

### 文档
- README 标准化重写 + 界面截图入库（docs/）
- 徽章行：release / license / powered by dsh / dsh-plugin topic / dsh 引擎兼容

> 注：1.0.0 为开发版本号，未单独发布；全部功能随 v1.0.1 首发。

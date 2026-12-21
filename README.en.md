# dsh-prompt-polish

**English** | [简体中文](README.md) · [Changelog](CHANGELOG.md) · [Feedback](https://github.com/Ansellwan/DSH-prompt-polish/issues)

[![release](https://img.shields.io/github/v/release/Ansellwan/DSH-prompt-polish?label=release)](https://github.com/Ansellwan/DSH-prompt-polish/releases/latest)
[![npm version](https://img.shields.io/npm/v/dsh-polish-prompt)](https://www.npmjs.com/package/dsh-polish-prompt)
[![npm downloads](https://img.shields.io/npm/dm/dsh-polish-prompt)](https://www.npmjs.com/package/dsh-polish-prompt)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)
[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
[![GitHub topic: dsh-plugin](https://img.shields.io/badge/github-dsh--plugin-blue)](https://github.com/topics/dsh-plugin)
![dsh](https://img.shields.io/badge/dsh-%5E0.3.0--rc.4-blue)

DSH (DeepSeek Harness) composer prompt-polish plugin: after writing a draft in the input box, click the ✦ button on the right and the plugin rewrites it into a clear, ready-to-send prompt using the model currently selected in the conversation.

## Features

- **One-click polish**: the button sits at the right end of the composer; one click rewrites your draft
- **The model is the one you picked**: the plugin bundles no model and pins none — it uses whatever model you currently have selected in the input box, and the result bar shows which one was used (e.g. 已用 glm-5.3-flash 优化 / "optimized with glm-5.3-flash")
- **Transparent assumptions**: everything the model changed (completed task details, removed redundant punctuation, …) is listed item by item in the result bar, expandable
- **One-click restore**: not happy with the result? Click 恢复原文 (restore original) to get back your pre-polish draft
- **Zero config**: no settings page, no modes, no switches — install and use

## UI

| Composer button | Result bar (collapsed) | Result bar (assumptions expanded) |
| --- | --- | --- |
| ![The polish button at the right end of the composer](docs/button.png) | ![Result bar, collapsed](docs/dock-collapsed.png) | ![Result bar with the assumption list expanded](docs/dock-expanded.png) |

## Install (copy and paste)

> Requires the DeepSeek Harness desktop app, dsh ≥ 0.3.0-rc.4. **Desktop-first by design**: the polish button and the result bar live inside the composer, so a desktop UI is where they get their entry point.

```bash
# Method 1: install from npm (recommended)
dsh plugin --profile desktop add dsh-polish-prompt

# Method 2: install straight from the GitHub repo (github: shorthand, no npm needed)
dsh plugin --profile desktop add github:Ansellwan/DSH-prompt-polish

# Method 3: the full git URL works as well
dsh plugin --profile desktop add https://github.com/Ansellwan/DSH-prompt-polish.git
```

After `--profile`, name the profile you want to install into (use `desktop` for the desktop app); a missing name is created automatically.

## How it differs from similar plugins

Most similar plugins return plain text — you cannot see what the model changed behind your back. This plugin uses structured output `{ prompt, assumptions }` to put the assumptions on the table: every completion is expandable, and the original draft is always one click away.

## Privacy

No bundled model, never touches any Key, writes no session logs. The polish call sends only a fixed system instruction + your draft text.

## Structure

| File | Role |
| --- | --- |
| `index.js` | Host half: `POST /dsh-prompt-polish/enhance`, resolves the session model → a single `ctx.llm` call → parses `{prompt, assumptions}` |
| `client.js` | Client half: ✦ button (three-state disabling) + result bar (three states + restore original) |
| `locale/*.json` | zh/en copy and plugin-page metadata |

See [docs/DETAIL.md](docs/DETAIL.md) for details.

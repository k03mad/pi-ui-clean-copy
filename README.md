[cmd-btw](https://github.com/k03mad/pi-cmd-btw/blob/master/README.md) · [cmd-context](https://github.com/k03mad/pi-cmd-context/blob/master/README.md)\
[prompt-code-audit](https://github.com/k03mad/pi-prompt-code-audit/blob/master/README.md) · [prompt-codex-image](https://github.com/k03mad/pi-prompt-codex-image/blob/master/README.md) · [prompt-deps-rollout](https://github.com/k03mad/pi-prompt-deps-rollout/blob/master/README.md)\
[tool-background](https://github.com/k03mad/pi-tool-background/blob/master/README.md) · [tool-recall](https://github.com/k03mad/pi-tool-recall/blob/master/README.md) · [tool-reload](https://github.com/k03mad/pi-tool-reload/blob/master/README.md) · [tool-todo](https://github.com/k03mad/pi-tool-todo/blob/master/README.md) · [tool-web](https://github.com/k03mad/pi-tool-web/blob/master/README.md)\
[ui-bell](https://github.com/k03mad/pi-ui-bell/blob/master/README.md) · **`ui-clean-copy`** · [ui-edit](https://github.com/k03mad/pi-ui-edit/blob/master/README.md) · [ui-footer](https://github.com/k03mad/pi-ui-footer/blob/master/README.md) · [ui-rounded](https://github.com/k03mad/pi-ui-rounded/blob/master/README.md) · [ui-shell](https://github.com/k03mad/pi-ui-shell/blob/master/README.md) · [ui-sidebar](https://github.com/k03mad/pi-ui-sidebar/blob/master/README.md) · [ui-timer](https://github.com/k03mad/pi-ui-timer/blob/master/README.md)\
[session-name](https://github.com/k03mad/pi-session-name/blob/master/README.md) · [session-temp](https://github.com/k03mad/pi-session-temp/blob/master/README.md)\
[agents-md](https://github.com/k03mad/pi-agents-md/blob/master/README.md) · [config-backup](https://github.com/k03mad/pi-config-backup/blob/master/README.md) · [openai-fast](https://github.com/k03mad/pi-openai-fast/blob/master/README.md)

# [Pi UI Clean Copy](https://pi.dev/packages/@k03mad/pi-ui-clean-copy)

Copy a command from [Pi](https://pi.dev) as one line, even when it wraps across several rows or sits inside a Markdown table.

## After

![The wrapped command from the selected table cell pastes as a single line](https://raw.githubusercontent.com/k03mad/pi-ui-clean-copy/master/after.svg)

## Before

![The pasted command includes table borders, parts of neighboring cells and a line break](https://raw.githubusercontent.com/k03mad/pi-ui-clean-copy/master/before.svg)

## Install

```bash
pi install npm:@k03mad/pi-ui-clean-copy
```

## Usage

Drag to select text in Pi’s **fullscreen** transcript. Pi copies it on release by default. If you turned off `fullscreenCopyOnSelect`, use the copy shortcut (`Ctrl+X` by default).

- **Code:** remove the extra margin Pi adds to code blocks, keeping indentation and line breaks in the code itself.
- **Prose, lists and quotes:** join lines split by the terminal without joining separate paragraphs or list items. Select just part of a line if that’s all you need.
- **Tables:** start and end the selection inside the same cell to copy only its text. The highlight still spans whole rows in between. Selections across cells keep Pi’s usual formatting.

This copies rendered text, not the original Markdown markup. It doesn’t change your clipboard settings, `/copy`, or selections made by the terminal itself in regular mode.

[cmd-btw](https://github.com/k03mad/pi-cmd-btw/blob/master/README.md) · [cmd-context](https://github.com/k03mad/pi-cmd-context/blob/master/README.md)\
[prompt-code-audit](https://github.com/k03mad/pi-prompt-code-audit/blob/master/README.md) · [prompt-codex-image](https://github.com/k03mad/pi-prompt-codex-image/blob/master/README.md) · [prompt-deps-rollout](https://github.com/k03mad/pi-prompt-deps-rollout/blob/master/README.md)\
[tool-background](https://github.com/k03mad/pi-tool-background/blob/master/README.md) · [tool-reload](https://github.com/k03mad/pi-tool-reload/blob/master/README.md) · [tool-subagent](https://github.com/k03mad/pi-tool-subagent/blob/master/README.md) · [tool-todo](https://github.com/k03mad/pi-tool-todo/blob/master/README.md) · [tool-web](https://github.com/k03mad/pi-tool-web/blob/master/README.md)\
[ui-bell](https://github.com/k03mad/pi-ui-bell/blob/master/README.md) · **`ui-clean-copy`** · [ui-edit](https://github.com/k03mad/pi-ui-edit/blob/master/README.md) · [ui-editor](https://github.com/k03mad/pi-ui-editor/blob/master/README.md) · [ui-footer](https://github.com/k03mad/pi-ui-footer/blob/master/README.md) · [ui-rounded](https://github.com/k03mad/pi-ui-rounded/blob/master/README.md) · [ui-shell](https://github.com/k03mad/pi-ui-shell/blob/master/README.md) · [ui-sidebar](https://github.com/k03mad/pi-ui-sidebar/blob/master/README.md)\
[session-memory](https://github.com/k03mad/pi-session-memory/blob/master/README.md) · [session-name](https://github.com/k03mad/pi-session-name/blob/master/README.md) · [session-temp](https://github.com/k03mad/pi-session-temp/blob/master/README.md)\
[agents-md](https://github.com/k03mad/pi-agents-md/blob/master/README.md) · [config-backup](https://github.com/k03mad/pi-config-backup/blob/master/README.md) · [openai-fast](https://github.com/k03mad/pi-openai-fast/blob/master/README.md)

# [Pi UI Clean Copy](https://pi.dev/packages/@k03mad/pi-ui-clean-copy)

Copy text, code and tables from [Pi](https://pi.dev) without extra padding or terminal line wraps.

**Text and code**

![Selection follows the text and code instead of filling the terminal width](https://raw.githubusercontent.com/k03mad/pi-ui-clean-copy/master/text.svg)

**Tables**

![A rectangular selection of four table cells instead of whole lines](https://raw.githubusercontent.com/k03mad/pi-ui-clean-copy/master/table.svg)

**Edit diffs**

![Selected code without line numbers or change markers](https://raw.githubusercontent.com/k03mad/pi-ui-clean-copy/master/edit.svg)

## Install

```bash
pi install npm:@k03mad/pi-ui-clean-copy
```

## Usage

Drag to select text in Pi’s **fullscreen** transcript. Pi copies it on release by default. If you turned off `fullscreenCopyOnSelect`, use the copy shortcut (`Ctrl+X` by default).

- **Code:** remove the extra margin Pi adds to code blocks, keeping indentation and line breaks in the code itself.
- **Tool output:** skip the card margin and keep the indentation in the output.
- **Edit diffs:** drag across code rows to copy without line numbers, change markers or shared indentation.
- **Prose, lists and quotes:** join lines split by the terminal without joining separate paragraphs or list items. Select just part of a line if that’s all you need.
- **Tables:** drag inside one cell to copy part of its text. Drag to another cell in the same table to select whole rows, columns or a rectangle. Paste into a spreadsheet as tab-separated values.

Pi copies the rendered text, not the original Markdown markup.

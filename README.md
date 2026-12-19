<p align="center">
  <a href="https://github.com/k03mad/pi-cmd-btw">cmd-btw</a> · <a href="https://github.com/k03mad/pi-cmd-context">cmd-context</a><br>
  <a href="https://github.com/k03mad/pi-prompt-code-audit">prompt-code-audit</a> · <a href="https://github.com/k03mad/pi-prompt-codex-image">prompt-codex-image</a> · <a href="https://github.com/k03mad/pi-prompt-deps-rollout">prompt-deps-rollout</a><br>
  <a href="https://github.com/k03mad/pi-tool-background">tool-background</a> · <a href="https://github.com/k03mad/pi-tool-recall">tool-recall</a> · <a href="https://github.com/k03mad/pi-tool-reload">tool-reload</a> · <a href="https://github.com/k03mad/pi-tool-todo">tool-todo</a> · <a href="https://github.com/k03mad/pi-tool-web">tool-web</a><br>
  <a href="https://github.com/k03mad/pi-ui-bell">ui-bell</a> · <strong><code>ui-clean-copy</code></strong> · <a href="https://github.com/k03mad/pi-ui-edit">ui-edit</a> · <a href="https://github.com/k03mad/pi-ui-footer">ui-footer</a> · <a href="https://github.com/k03mad/pi-ui-rounded">ui-rounded</a> · <a href="https://github.com/k03mad/pi-ui-shell">ui-shell</a> · <a href="https://github.com/k03mad/pi-ui-sidebar">ui-sidebar</a> · <a href="https://github.com/k03mad/pi-ui-timer">ui-timer</a><br>
  <a href="https://github.com/k03mad/pi-session-name">session-name</a> · <a href="https://github.com/k03mad/pi-session-temp">session-temp</a><br>
  <a href="https://github.com/k03mad/pi-agents-md">agents-md</a> · <a href="https://github.com/k03mad/pi-config-backup">config-backup</a> · <a href="https://github.com/k03mad/pi-openai-fast">openai-fast</a>
</p>

# Pi UI Clean Copy

Copy a command from [Pi](https://pi.dev) as one line, even when it wraps across several rows or sits inside a Markdown table.

![After: the wrapped command from the selected table cell pastes as a single line](./after.svg)

<details>
<summary>Before — the same selection in Pi without the extension</summary>

![Before: the pasted command includes table borders, parts of neighboring cells and a line break](./before.svg)

</details>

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

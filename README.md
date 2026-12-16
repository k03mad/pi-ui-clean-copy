<p align="center">
  <a href="https://github.com/k03mad/pi-cmd-btw">btw</a>
  <a href="https://github.com/k03mad/pi-cmd-context">context</a>&thinsp;│&thinsp;<a href="https://github.com/k03mad/pi-tool-background">background</a>
  <a href="https://github.com/k03mad/pi-tool-recall">recall</a>
  <a href="https://github.com/k03mad/pi-tool-todo">todo</a>
  <a href="https://github.com/k03mad/pi-tool-web">web</a>&thinsp;│&thinsp;<a href="https://github.com/k03mad/pi-ui-bell">bell</a>
  <strong><code>copy</code></strong>
  <a href="https://github.com/k03mad/pi-ui-edit">edit</a>
  <a href="https://github.com/k03mad/pi-ui-footer">footer</a>
  <a href="https://github.com/k03mad/pi-ui-timer">timer</a>&thinsp;│&thinsp;<a href="https://github.com/k03mad/pi-session-name">name</a>
  <a href="https://github.com/k03mad/pi-session-temp">temp</a>&thinsp;│&thinsp;<a href="https://github.com/k03mad/pi-openai-fast">fast</a>&thinsp;│&thinsp;<a href="https://github.com/k03mad/pi-config-backup">backup</a>&thinsp;│&thinsp;<a href="https://github.com/k03mad/pi-prompt-code-audit">audit</a>
  <a href="https://github.com/k03mad/pi-prompt-codex-image">image</a>
</p>

# Pi UI Clean Copy

Copy a command from [Pi](https://pi.dev) as one line, even when it wraps across several rows or sits inside a Markdown table.

![After: the wrapped command from the selected table cell pastes as a single line](./after.png)

<details>
<summary>Before — the same selection in Pi without the extension</summary>

![Before: the pasted command includes table borders, parts of neighboring cells and a line break](./before.png)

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

# Demo

```bash
./demo/run.sh
```

Use a terminal about 120 columns wide so the command wraps.

1. Drag from the `n` in `npm run test:e2e` to the final `t` in `--reporter=list` within the same table cell. Releasing the mouse copies the selection.
2. Paste into the editor without pressing `Enter`. The command should fit on one logical line without table borders or neighboring text.
3. Press `Ctrl+C` to clear the editor, then `Ctrl+D` to exit.

For comparison, run `./demo/run.sh --before` at the same width and repeat the steps without the extension.

## Screenshots

```bash
./demo/screenshot.sh
```

Requires ImageMagick 7. Rebuilds `before.png` and `after.png` from the matching files in `demo/`.

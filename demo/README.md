# Demo

Run `./demo/run.sh` with [Pi](https://pi.dev) on your PATH. The script opens a sample conversation in a temporary Pi profile. Use a terminal around 120 columns wide so the end-to-end command wraps inside the table.

1. Drag from the `n` in `npm run test:e2e` to the final `t` in `--reporter=list`. Stay inside the command cell at both ends. Pi copies the selection to your clipboard.
2. Paste into the Pi editor without pressing `Enter`. The command should be one line, with no borders or neighboring text.
3. Clear the editor with `Ctrl+C` and exit with `Ctrl+D`.

Run `./demo/run.sh --before` to try the same selection without the extension. Keep the terminal at the same width for comparison.

## Screenshots

Run `./demo/screenshot.sh` with ImageMagick 7 to regenerate `before.png` and `after.png` from the captures in `demo/`. The script removes the same empty space from both images and highlights the command cell and the pasted text. The blue outlines and dimming are not part of Pi.

If you replace the captures, strip private data and metadata first. Adjust the highlight coordinates and `-chop` for the new window size.

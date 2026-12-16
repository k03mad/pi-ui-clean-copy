import type {ExtensionAPI} from '@earendil-works/pi-coding-agent';
import * as tui from '@earendil-works/pi-tui';

import {createSelectionReader, type Screen} from './app/selection.ts';

const install = (warn: () => void): (() => void) => {
  const screen = tui.TuiAltScreen.prototype as unknown as Screen;
  const original = screen.getActiveSelectionText;
  const markdown = tui.Markdown.prototype;

  const required = [
    original,
    screen.getSelectionBounds,
    screen.getSelectionColumns,
    screen.getTopmostVisibleOverlay,
    screen.hasOverlay,
    tui.Container,
    tui.MouseRegion,
    tui.wrapTextWithAnsi,
    tui.visibleWidth,
    tui.stripTerminalSequences,
    tui.sliceByColumn,
    markdown.render,
    markdown['renderToken'],
    markdown['renderInlineTokens'],
  ];

  if (required.some(method => typeof method !== 'function')) {
    throw new Error('Unsupported Pi TUI');
  }

  const read = createSelectionReader();
  let enabled = true;
  let warned = false;

  const copy = function (this: Screen): string | undefined {
    if (enabled) {
      try {
        const text = read(this);

        if (text !== undefined) {
          return text;
        }
      } catch {
        if (!warned) {
          warned = true;
          warn();
        }
      }
    }

    return original.call(this);
  };

  screen.getActiveSelectionText = copy;

  return (): void => {
    enabled = false;

    if (screen.getActiveSelectionText === copy) {
      screen.getActiveSelectionText = original;
    }
  };
};

export default function cleanCopy(pi: ExtensionAPI): void {
  let restore: (() => void) | undefined;

  const reset = (): void => {
    restore?.();
    restore = undefined;
  };

  pi.on('session_start', (_event, ctx) => {
    reset();

    if (ctx.mode !== 'tui') {
      return;
    }

    try {
      restore = install(() =>
        ctx.ui.notify(
          'ui-clean-copy: Unrecognized layout. Using Pi’s default copy for this selection.',
          'warning',
        ),
      );
    } catch {
      ctx.ui.notify('ui-clean-copy: Incompatible Pi TUI. Using Pi’s default copy.', 'warning');
    }
  });

  pi.on('session_shutdown', reset);
}

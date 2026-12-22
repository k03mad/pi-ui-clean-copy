import type {ExtensionAPI} from '@earendil-works/pi-coding-agent';
import * as tui from '@earendil-works/pi-tui';

import {createSelectionReader, type Screen} from './app/selection.ts';

// shared with pi-ui-rounded so either wrapper can unlink itself first
const PREVIOUS = Symbol.for('k03mad.applySelection.previous.v1');

interface SelectionLink {
  applySelection: Screen['applySelection'] & {[PREVIOUS]?: SelectionLink};
}

const install = (warn: () => void): (() => void) => {
  const screen = tui.TuiAltScreen.prototype as unknown as Screen;
  const original = screen.getActiveSelectionText;
  const previous = {applySelection: screen.applySelection};
  const markdown = tui.Markdown.prototype;

  const required = [
    original,
    screen.getSelectionBounds,
    screen.getSelectionColumns,
    previous.applySelection,
    screen.applySelectionHighlight,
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
    let text: string | undefined;

    if (enabled) {
      try {
        text = read.copy(this);
      } catch {
        if (!warned) {
          warned = true;
          warn();
        }
      }
    }

    return text ?? original.call(this);
  };

  const highlight: Screen['applySelection'] = function (this: Screen, lines, layout) {
    let result: string[] | undefined;

    if (enabled) {
      try {
        result = read.highlight(this, lines, layout);
      } catch {
        // never interrupt a frame when Pi changes its layout
      }
    }

    return result ?? previous.applySelection.call(this, lines, layout);
  };

  screen.getActiveSelectionText = copy;
  screen.applySelection = Object.assign(highlight, {[PREVIOUS]: previous});

  return (): void => {
    enabled = false;

    if (screen.getActiveSelectionText === copy) {
      screen.getActiveSelectionText = original;
    }

    let link: SelectionLink | undefined = screen;

    while (link && link.applySelection !== highlight) {
      link = link.applySelection[PREVIOUS];
    }

    if (link) {
      link.applySelection = previous.applySelection;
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

import {stripTerminalSequences as plain, type Text, wrapTextWithAnsi} from '@earendil-works/pi-tui';

import {line, prefix, type Row, wrap} from '../lib/rows.ts';

export const textRows = (
  component: Text,
  width: number,
  lines: readonly string[],
): Row[] | undefined => {
  const size = Math.min(component['paddingX'], Math.max(0, Math.floor((width - 1) / 2)));
  const margin = ' '.repeat(size);
  const inner = Math.max(1, width - size * 2);
  const padding = Array.from({length: component['paddingY']}, () => line(' '.repeat(width), width));

  // Keep ANSI state across hard breaks before mapping soft wraps to source spans.
  const content = wrapTextWithAnsi(component['text'].replaceAll('\t', '   '), Infinity)
    .flatMap(part => wrap(line(part), inner))
    .map(row => prefix(row, margin));

  const rows = [...padding, ...content, ...padding];

  if (rows.length !== lines.length) {
    return;
  }

  for (const [i, styled] of lines.entries()) {
    const row = rows[i];
    const display = plain(styled);

    if (!row || row.display.padEnd(display.length) !== display) {
      return;
    }

    row.display = display;
  }

  return rows;
};

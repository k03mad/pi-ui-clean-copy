import type {ToolExecutionComponent} from '@earendil-works/pi-coding-agent';
import {Box, MouseRegion, stripTerminalSequences as plain} from '@earendil-works/pi-tui';

import {line, type Row} from '../lib/rows.ts';

import {editRows} from './edit.ts';

// pi-ui-edit marks labels once and encloses code in a pair of zero-width foreground resets
const boundary = '\u001B[39;39m';

export const toolRows = (
  tool: ToolExecutionComponent,
  lines: readonly string[],
  outputPad: () => number,
  width: number,
  remaining: number,
): Row[] => {
  // self-rendered tools own their margins, unlike Pi's Box and generic text renderer
  const framed = tool.children.some(child => child instanceof Box || child instanceof MouseRegion);
  const edit = framed ? undefined : editRows(tool, width, remaining);
  const pad = framed ? outputPad() : (edit?.pad ?? 0);

  return lines.map((text, index) => {
    const row = line(text, 0, false);
    const display = row.display.trimEnd();
    const projected = edit?.at(index);
    const native = projected?.display === display ? projected : undefined;
    const left = framed || edit ? -1 : text.indexOf(boundary);
    const right = left === -1 ? -1 : text.indexOf(boundary, left + boundary.length);
    const margin = display.startsWith(' ') ? pad : 0;
    const start = native?.start ?? (left === -1 ? margin : plain(text.slice(0, left)).length);
    row.spans = [{start, end: Math.max(start, display.length)}];
    row.tool = native?.code || right !== -1 ? 'code' : 'text';
    row.joiner = native?.joiner ?? '\n';
    return row;
  });
};

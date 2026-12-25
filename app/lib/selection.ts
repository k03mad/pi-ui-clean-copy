import {
  Markdown,
  Text,
  sliceByColumn,
  stripTerminalSequences as plain,
  visibleWidth,
} from '@earendil-works/pi-tui';

import {dedent} from '../formats/edit.ts';
import {createRowReader} from '../formats/markdown.ts';
import {selectTable} from '../formats/table.ts';
import {textRows} from '../formats/text.ts';
import {toolRows} from '../formats/tool.ts';

import {type Box, range, type Screen, type Source, unobscured, walk} from './layout.ts';
import {check, type Row, selected} from './rows.ts';

interface Block {
  offset: number;
  rows: Row[];
}

interface SelectionReader {
  copy: (screen: Screen) => string | undefined;
  highlight: (screen: Screen, lines: string[], layout?: {root: Box}) => string[] | undefined;
}

export const createSelectionReader = (getPad: () => number): SelectionReader => {
  const markdown = createRowReader();
  const cache = new WeakMap<readonly string[], Block>();

  const blocks = (
    source: Source,
    start: number,
    end: number,
    mode: 'all' | 'table' = 'all',
  ): Block[] => {
    const {content, lines} = source;
    const {width} = content.rect;
    const result: Block[] = [];
    let pad: number | undefined;
    const outputPad = (): number => (pad ??= getPad());

    walk(source, start, end, (component, offset, size) => {
      if (component instanceof Markdown || component instanceof Text) {
        if (mode === 'table' && component instanceof Text) {
          return;
        }

        const rows =
          component instanceof Markdown
            ? markdown(component, width)
            : textRows(component, width, lines.slice(offset, offset + size));

        if (rows) {
          result.push({offset, rows});
        }
      } else if (mode !== 'table') {
        const top = Math.max(start, offset);
        const bottom = Math.min(end + 1, offset + size);
        const remaining = offset + size - top;
        const rows = toolRows(component, lines.slice(top, bottom), outputPad, width, remaining);
        result.push({offset: top, rows});
      }
    });

    return result;
  };

  // both copying and painting consume rows in display order
  const rowsIn = (
    source: Source,
    top: number,
    bottom: number,
    mode: 'copy' | 'highlight',
  ): ((index: number, text: string) => Row | undefined) | undefined => {
    const parts = blocks(source, top, bottom);

    if ((mode === 'copy' && parts.length === 0) || !unobscured(source, top, bottom)) {
      return;
    }

    let part = 0;

    return (index: number, text: string): Row | undefined => {
      while ((parts[part + 1]?.offset ?? Infinity) <= index) {
        part++;
      }

      const block = parts[part];
      const row = block?.rows[index - block.offset];
      // tool rows come directly from the screen
      check(!row || row.tool || row.display === plain(text));
      return row;
    };
  };

  const table = (screen: Screen, source: Source): ReturnType<typeof selectTable> => {
    const {lines, selection} = source;
    const {start, end} = selection;
    const first = lines[start.row];
    const last = lines[end.row];

    if (!first?.includes('│') || !last?.includes('│')) {
      return;
    }

    // both endpoints must belong to one Markdown block; never walk the selected rows on drag
    let block = cache.get(lines);

    if (!block || start.row < block.offset || start.row >= block.offset + block.rows.length) {
      [block] = blocks(source, start.row, start.row, 'table');

      if (!block) {
        return;
      }

      cache.set(lines, block);
    }

    const {offset, rows} = block;
    const at = (index: number): Row | undefined => rows[index - offset];

    if (at(start.row)?.display !== plain(first) || at(end.row)?.display !== plain(last)) {
      return;
    }

    const left = screen.getSelectionColumns(first, start.row, selection).start;
    const right = screen.getSelectionColumns(last, end.row, selection).end;
    const cells = selectTable(at, start.row, end.row, left, right);
    return cells && unobscured(source, cells.top, cells.bottom) ? cells : undefined;
  };

  const copy = (screen: Screen): string | undefined => {
    const source = range(screen);

    if (!source) {
      return;
    }

    const cells = table(screen, source);

    if (cells) {
      return cells.copy();
    }

    const {lines, selection} = source;
    const {start, end} = selection;
    const at = rowsIn(source, start.row, end.row, 'copy');

    if (!at) {
      return;
    }

    let result = '';
    let codeOnly = true;
    let skipped = 0;

    for (let index = start.row; index <= end.row; index++) {
      const text = lines[index];
      check(text !== undefined);
      const row = at(index, text);
      const columns = screen.getSelectionColumns(text, index, selection);
      codeOnly &&= row?.tool === 'code';

      if (index > start.row) {
        result += row?.spans ? row.joiner : '\n';
      }

      if (row?.spans) {
        const left = columns.start ? sliceByColumn(row.display, 0, columns.start, true).length : 0;
        const right = sliceByColumn(row.display, 0, columns.end, true).length;
        const fragment = selected(row, left, right);
        result += row.tool ? fragment.trimEnd() : fragment;

        if (codeOnly && index === start.row && fragment) {
          const from = row.spans[0]?.start ?? 0;
          const omitted = row.display.slice(from, left);
          codeOnly = /^ *$/u.test(omitted);
          skipped = omitted.length;
        }
      } else {
        result += plain(
          sliceByColumn(text, columns.start, Math.max(0, columns.end - columns.start), true),
        ).trimEnd();
      }
    }

    return codeOnly ? dedent(result, skipped) : result;
  };

  const highlight: SelectionReader['highlight'] = (screen, lines, layout) => {
    const source = range(screen, layout, lines);

    if (!source) {
      return;
    }

    const {clip, x, y, selection} = source;
    const cells = table(screen, source);
    const top = Math.max(0, clip.y, y + (cells?.top ?? selection.start.row));

    const bottom = Math.min(
      lines.length - 1,
      clip.y + clip.height - 1,
      y + (cells?.bottom ?? selection.end.row),
    );

    const at = cells || top > bottom ? undefined : rowsIn(source, top - y, bottom - y, 'highlight');

    if (!cells && !at) {
      return;
    }

    const result = [...lines];

    for (let row = top; row <= bottom; row++) {
      const line = lines[row];
      const index = row - y;
      const text = source.lines[index];
      check(line !== undefined && text !== undefined);

      if (line.includes('\u001B_G') || line.includes('\u001B]1337;File=')) {
        continue;
      }

      const columns = cells?.columns(index) ?? screen.getSelectionColumns(text, index, selection);
      const width = visibleWidth(line);
      const left = Math.max(0, clip.x, x + columns.start);
      const right = Math.min(width, clip.x + clip.width, x + columns.end);
      let cursor = 0;
      let painted = '';

      const paint = (from: number, to: number): void => {
        const start = Math.max(left, x + from);
        const end = Math.min(right, x + to);

        if (end > start) {
          painted += sliceByColumn(line, cursor, start - cursor, true);
          painted += screen.applySelectionHighlight(sliceByColumn(line, start, end - start, true));
          cursor = end;
        }
      };

      const mapped = at?.(index, text);

      if (cells) {
        paint(columns.start, columns.end);
      } else if (mapped?.spans) {
        // spans use UTF-16 offsets, while Pi selects terminal columns
        for (const span of mapped.spans) {
          const start = visibleWidth(mapped.display.slice(0, span.start));
          paint(start, start + visibleWidth(mapped.display.slice(span.start, span.end)));
        }
      } else {
        paint(0, visibleWidth(plain(text).trimEnd()));
      }

      if (cursor) {
        result[row] = painted + sliceByColumn(line, cursor, width - cursor, true);
      }
    }

    return result;
  };

  return {copy, highlight};
};

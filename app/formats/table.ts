import {sliceByColumn, visibleWidth} from '@earendil-works/pi-tui';

import {check, type Row} from '../lib/rows.ts';

interface Columns {
  start: number;
  end: number;
}

interface TableSelection {
  top: number;
  bottom: number;
  columns: (row: number) => Columns;
  copy: () => string;
}

const field = (text: string): string =>
  /[\t\r\n"]/u.test(text) ? `"${text.replaceAll('"', '""')}"` : text;

export const selectTable = (
  rowAt: (row: number) => Row | undefined,
  top: number,
  bottom: number,
  left: number,
  right: number,
): TableSelection | undefined => {
  const first = rowAt(top)?.table;
  const last = rowAt(bottom)?.table;

  // the values array is shared only by lines of the same Markdown table
  if (!first || !last || first.values !== last.values) {
    return;
  }

  // include Pi's one-column padding, but not the vertical borders
  const from = first.cells.findIndex(cell => left >= cell.start - 1 && left <= cell.end);
  const to = last.cells.findIndex(cell => right >= cell.start && right <= cell.end + 1);

  if (from === -1 || to === -1) {
    return;
  }

  if (first.index !== last.index || from !== to) {
    const low = Math.min(from, to);
    const high = Math.max(from, to);
    const start = first.cells[low];
    const end = first.cells[high];
    check(start && end);
    const columns = {start: start.start - 1, end: end.end + 1};

    return {
      top: top - first.line,
      bottom: bottom - last.line + last.height - 1,
      columns: () => columns,
      copy: (): string =>
        first.values
          .slice(first.index, last.index + 1)
          .map(row =>
            row
              .slice(low, high + 1)
              .map(value => field(value))
              .join('\t'),
          )
          .join('\n'),
    };
  }

  // within a single cell, keep partial text selections and restore only soft-wrap spaces
  const cellAt = (row: number): (typeof first.cells)[number] => {
    const cell = rowAt(row)?.table?.cells[from];
    check(cell);
    return cell;
  };

  const columns = (row: number): Columns => {
    const cell = cellAt(row);
    const end = cell.start + visibleWidth(cell.text);

    return {
      start: row === top ? Math.max(left, cell.start) : cell.start,
      end: row === bottom ? Math.min(right, end) : end,
    };
  };

  return {
    top,
    bottom,
    columns,
    copy: (): string => {
      let text = '';

      for (let row = top; row <= bottom; row++) {
        const cell = cellAt(row);
        const {start, end} = columns(row);

        if (end <= start) {
          continue;
        }

        const fragment = sliceByColumn(cell.text, start - cell.start, end - start, true);

        if (text && fragment) {
          text += cell.joiner;
        }

        text += fragment;
      }

      return text;
    },
  };
};

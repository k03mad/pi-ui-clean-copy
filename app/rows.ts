import {
  stripTerminalSequences as plain,
  visibleWidth,
  wrapTextWithAnsi,
} from '@earendil-works/pi-tui';

// cell bounds are terminal columns; spans below are UTF-16 offsets
interface Cell {
  start: number;
  end: number;
  text: string;
  joiner: string;
}

interface TableLine {
  values: string[][];
  index: number;
  line: number;
  height: number;
  cells: Cell[];
}

interface Span {
  start: number;
  end: number;
}

export interface Row {
  styled: string;
  display: string;
  spans: Span[] | undefined;
  tool?: 'code' | 'text';
  table?: TableLine | undefined;
  joiner: string;
}

export const check: (value: unknown) => asserts value = value => {
  if (!value) {
    throw new Error('Unexpected Markdown layout');
  }
};

export const line = (styled: string, skip = 0, supported = true): Row => {
  const display = plain(styled);

  return {
    styled,
    display,
    joiner: '\n',
    spans: supported ? [{start: skip, end: display.length}] : undefined,
  };
};

export const prefix = (row: Row, styled: string, selectable = false): Row => {
  const text = plain(styled);

  const shift = ({start, end}: Span): Span => ({
    start: start + text.length,
    end: end + text.length,
  });

  const spans = row.spans?.map(shift);

  if (selectable) {
    spans?.unshift({start: 0, end: text.length});
  }

  const {table} = row;
  const width = table ? visibleWidth(text) : 0;

  return {
    display: text + row.display,
    styled: styled + row.styled,
    joiner: row.joiner,
    spans,
    table: table && {
      ...table,
      cells: table.cells.map(cell => ({...cell, start: cell.start + width, end: cell.end + width})),
    },
  };
};

// Offsets are UTF-16 indices in the visible string, not terminal columns.
export const selected = (row: Row, left: number, right: number): string =>
  row.spans
    ?.map(span => row.display.slice(Math.max(left, span.start), Math.min(right, span.end)))
    .join('') ?? '';

export const wrap = (row: Row, width: number): Row[] => {
  if (visibleWidth(row.styled) <= width) {
    return [row];
  }

  check(!row.table);
  let cursor = 0;

  return wrapTextWithAnsi(row.styled, width).map((styled, index) => {
    const display = plain(styled);
    const start = row.display.indexOf(display, cursor);
    check(start >= cursor && /^\s*$/u.test(row.display.slice(cursor, start)));
    // Pi discards whitespace at a soft wrap. Put back only the part that belongs to the text.
    const joiner = index ? selected(row, cursor, start) : row.joiner;
    cursor = start + display.length;

    const spans = row.spans?.flatMap(span => {
      const from = Math.max(start, span.start);
      const to = Math.min(cursor, span.end);
      return from < to ? [{start: from - start, end: to - start}] : [];
    });

    return {styled, display, spans, joiner};
  });
};

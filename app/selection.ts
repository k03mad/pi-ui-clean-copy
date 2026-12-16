import {
  type Component,
  Container,
  Markdown,
  MouseRegion,
  type ScrollView,
  sliceByColumn,
  stripTerminalSequences as plain,
} from '@earendil-works/pi-tui';

import {createRowReader, type RowReader} from './markdown.ts';
import {check, type Row, selected} from './rows.ts';

interface Point {
  col: number;
  row: number;
  scrollView?: ScrollView;
}

interface Selection {
  start: Point;
  end: Point;
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Box {
  component: Component;
  rect: Rect;
  clip: Rect;
  children: Box[];
  scrollView?: ScrollView;
  scrollContentLines?: readonly string[];
  lineOffset?: number;
}

interface Layout {
  width: number;
  children: Component[];
  parts: (readonly string[])[];
}

export interface Screen {
  getActiveSelectionText: () => string | undefined;
  getSelectionBounds: () => Selection | undefined;
  getSelectionColumns: (
    line: string,
    row: number,
    selection: Selection,
  ) => {start: number; end: number};
  getTopmostVisibleOverlay: () => unknown;
  hasOverlay: () => boolean;
  currentLayout?: {root: Box};
  previousScreen: readonly string[];
}

interface Source {
  selection: Selection;
  content: Box;
  lines: readonly string[];
}

interface Fragment {
  row: Row | undefined;
  text: string;
  columns: {start: number; end: number};
  left: number;
  right: number;
}

const inside = (point: Point, rect: Rect): boolean =>
  point.col >= rect.x &&
  point.col < rect.x + rect.width &&
  point.row >= rect.y &&
  point.row < rect.y + rect.height;

const scrollBox = (box: Box, {start, end}: Selection): Box | undefined => {
  if (
    box.scrollView &&
    (start.scrollView
      ? box.scrollView === start.scrollView
      : inside(start, box.clip) && inside(end, box.clip))
  ) {
    return box;
  }

  for (const child of box.children) {
    const found = scrollBox(child, {start, end});

    if (found) {
      return found;
    }
  }

  return undefined;
};

const range = (screen: Screen): Source | undefined => {
  const selection = screen.getSelectionBounds();

  if (!selection || !screen.currentLayout || screen.getTopmostVisibleOverlay()) {
    return;
  }

  const box = scrollBox(screen.currentLayout.root, selection);
  const content = box?.children[0];

  if (!content || content.lineOffset || !box?.scrollView || !box.scrollContentLines) {
    return;
  }

  const lines = box.scrollContentLines;

  if (selection.start.scrollView) {
    return screen.hasOverlay() ? undefined : {selection, content, lines};
  }

  // Passive overlays can switch Pi to screen coordinates. Never copy text hidden underneath one.
  const {rect, scrollView} = box;

  const convert = (point: Point): Point => ({
    ...point,
    col: point.col - rect.x,
    row: point.row - rect.y + scrollView.scrollTop,
    scrollView,
  });

  const start = convert(selection.start);
  const end = convert(selection.end);

  for (let {row} = selection.start; row <= selection.end.row; row++) {
    const source = lines[row - rect.y + scrollView.scrollTop];

    const visible = sliceByColumn(
      screen.previousScreen[row] ?? '',
      rect.x,
      content.rect.width,
      true,
    );

    if (source === undefined || plain(source) !== plain(visible)) {
      return;
    }
  }

  return {selection: {start, end}, content, lines};
};

const collect = (read: RowReader, content: Box, {start, end}: Selection): Map<number, Row> => {
  const {width} = content.rect;
  const rows = new Map<number, Row>();

  const visit = (component: Component, offset: number): void => {
    if (component instanceof Markdown) {
      const block = read(component, width);

      if (block) {
        for (
          let i = Math.max(0, start.row - offset);
          i < block.length && i <= end.row - offset;
          i++
        ) {
          const row = block[i];

          if (row) {
            rows.set(offset + i, row);
          }
        }
      }
    } else if (component instanceof MouseRegion) {
      visit((component as unknown as {child: Component}).child, offset);
    } else if (component instanceof Container) {
      // Assistant messages add terminal sequences but preserve the order of their children.
      if (
        component.render !== Container.prototype.render &&
        component.constructor.name !== 'AssistantMessageComponent'
      ) {
        return;
      }

      const {childLines} = component as unknown as {childLines?: Layout};

      if (childLines?.width !== width) {
        return;
      }

      let top = offset;

      for (const [index, child] of childLines.children.entries()) {
        if (top > end.row) {
          break;
        }

        const part = childLines.parts[index];
        check(part);

        if (part.length > 0 && top + part.length > start.row) {
          visit(child, top);
        }

        top += part.length;
      }
    }
  };

  visit(content.component, 0);
  return rows;
};

export const createSelectionReader = (): ((screen: Screen) => string | undefined) => {
  const read = createRowReader();

  return (screen: Screen): string | undefined => {
    const source = range(screen);

    if (!source) {
      return;
    }

    const {content, lines, selection} = source;
    const {start, end} = selection;
    const rows = collect(read, content, selection);

    if (rows.size === 0) {
      return;
    }

    const bounds = (index: number): Fragment => {
      const text = lines[index];
      check(text !== undefined);
      const row = rows.get(index);

      if (row) {
        check(row.display === plain(text));
      }

      const columns = screen.getSelectionColumns(text, index, selection);
      const left = plain(sliceByColumn(text, 0, columns.start, true)).length;
      const right = plain(sliceByColumn(text, 0, columns.end, true)).length;
      return {row, text, columns, left, right};
    };

    const first = bounds(start.row);
    const last = start.row === end.row ? first : bounds(end.row);

    const fragment = (index: number): Fragment => {
      if (index === start.row) {
        return first;
      }

      return index === end.row ? last : bounds(index);
    };

    const from = first.row?.cells?.find(cell => first.left >= cell.start && first.left < cell.end);
    const to = last.row?.cells?.find(cell => last.right > cell.start && last.right <= cell.end);
    const cellId = from && from.id === to?.id ? from.id : undefined;
    let result = '';
    let previous = false;

    for (let index = start.row; index <= end.row; index++) {
      const {row, text, columns, left, right} = fragment(index);

      if (cellId) {
        const cell = row?.cells?.find(candidate => candidate.id === cellId);
        check(cell);

        if (index > start.row) {
          result += cell.joiner;
        }

        result += cell.text.slice(Math.max(0, left - cell.start), Math.max(0, right - cell.start));
      } else if (row?.spans) {
        if (index > start.row) {
          result += previous ? row.joiner : '\n';
        }

        result += selected(row, left, right);
      } else {
        if (index > start.row) {
          result += '\n';
        }

        result += plain(
          sliceByColumn(text, columns.start, Math.max(0, columns.end - columns.start), true),
        ).trimEnd();
      }

      previous = Boolean(row?.spans);
    }

    return result || undefined;
  };
};

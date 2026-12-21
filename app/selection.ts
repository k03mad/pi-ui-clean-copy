import {
  type Component,
  Container,
  Markdown,
  MouseRegion,
  type ScrollView,
  sliceByColumn,
  stripTerminalSequences as plain,
  visibleWidth,
} from '@earendil-works/pi-tui';

import {createRowReader, type RowReader} from './markdown.ts';
import {check, type Row, selected} from './rows.ts';
import {selectTable} from './table.ts';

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
  entries: (
    | {kind: 'lines'; lines: readonly string[]}
    | {kind: 'nested'; childLines: {height: number}}
  )[];
}

export interface Screen {
  getActiveSelectionText: () => string | undefined;
  getSelectionBounds: () => Selection | undefined;
  getSelectionColumns: (
    line: string,
    row: number,
    selection: Selection,
  ) => {start: number; end: number};
  applySelection: (lines: string[], layout?: {root: Box}) => string[];
  applySelectionHighlight: (text: string) => string;
  getTopmostVisibleOverlay: () => unknown;
  hasOverlay: () => boolean;
  currentLayout?: {root: Box};
  previousScreen: readonly string[];
}

interface Source {
  selection: Selection;
  content: Box;
  lines: readonly string[];
  x: number;
  y: number;
  clip: Rect;
  visible?: readonly string[];
}

const inside = (point: Point, rect: Rect): boolean =>
  point.col >= rect.x &&
  point.col < rect.x + rect.width &&
  point.row >= rect.y &&
  point.row < rect.y + rect.height;

const scrollBox = (box: Box, selection: Selection): Box | undefined => {
  const {start, end} = selection;

  if (
    box.scrollView &&
    (start.scrollView
      ? box.scrollView === start.scrollView
      : inside(start, box.clip) && inside(end, box.clip))
  ) {
    return box;
  }

  for (const child of box.children) {
    const found = scrollBox(child, selection);

    if (found) {
      return found;
    }
  }

  return undefined;
};

const range = (
  screen: Screen,
  layout = screen.currentLayout,
  visible = screen.previousScreen,
): Source | undefined => {
  const selection = screen.getSelectionBounds();

  if (!selection || !layout || screen.getTopmostVisibleOverlay()) {
    return;
  }

  const box = scrollBox(layout.root, selection);
  const content = box?.children[0];

  if (!content || content.lineOffset || !box?.scrollView || !box.scrollContentLines) {
    return;
  }

  const {rect, clip, scrollView, scrollContentLines: lines} = box;
  const {x} = rect;
  const y = rect.y - scrollView.scrollTop;

  if (selection.start.scrollView) {
    return screen.hasOverlay() ? undefined : {selection, content, lines, x, y, clip};
  }

  const convert = (point: Point): Point => ({
    ...point,
    col: point.col - x,
    row: point.row - y,
    scrollView,
  });

  const start = convert(selection.start);
  const end = convert(selection.end);
  return {selection: {start, end}, content, lines, x, y, clip, visible};
};

// screen coordinates can mean a passive overlay: never select hidden content, including expanded rows
const unobscured = (source: Source, top: number, bottom: number): boolean => {
  const {visible, lines, content, x, y, clip} = source;

  if (!visible) {
    return true;
  }

  for (let row = top; row <= bottom; row++) {
    const line = lines[row];

    if (line === undefined || row + y < clip.y || row + y >= clip.y + clip.height) {
      return false;
    }

    const drawn = sliceByColumn(visible[row + y] ?? '', x, content.rect.width, true);

    if (plain(line) !== plain(drawn)) {
      return false;
    }
  }

  return true;
};

interface Block {
  offset: number;
  rows: Row[];
}

const blocks = (read: RowReader, content: Box, start: number, end: number): Block[] => {
  const {width} = content.rect;
  const result: Block[] = [];

  const visit = (component: Component, offset: number): void => {
    if (component instanceof Markdown) {
      const rows = read(component, width);

      if (rows) {
        result.push({offset, rows});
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
        if (top > end) {
          break;
        }

        const entry = childLines.entries[index];
        check(entry);
        const height = entry.kind === 'nested' ? entry.childLines.height : entry.lines.length;

        if (height > 0 && top + height > start) {
          visit(child, top);
        }

        top += height;
      }
    }
  };

  visit(content.component, 0);
  return result;
};

const copyText = (read: RowReader, screen: Screen, source: Source): string | undefined => {
  const {content, lines, selection} = source;
  const {start, end} = selection;
  const parts = blocks(read, content, start.row, end.row);

  if (parts.length === 0 || !unobscured(source, start.row, end.row)) {
    return;
  }

  let result = '';
  let part = 0;

  for (let index = start.row; index <= end.row; index++) {
    const text = lines[index];
    check(text !== undefined);

    while ((parts[part + 1]?.offset ?? Infinity) <= index) {
      part++;
    }

    const block = parts[part];
    const row = block?.rows[index - block.offset];
    check(!row || row.display === plain(text));
    const columns = screen.getSelectionColumns(text, index, selection);

    if (index > start.row) {
      result += row?.spans ? row.joiner : '\n';
    }

    if (row?.spans) {
      const left = plain(sliceByColumn(text, 0, columns.start, true)).length;
      const right = plain(sliceByColumn(text, 0, columns.end, true)).length;
      result += selected(row, left, right);
    } else {
      result += plain(
        sliceByColumn(text, columns.start, Math.max(0, columns.end - columns.start), true),
      ).trimEnd();
    }
  }

  return result || undefined;
};

interface SelectionReader {
  copy: (screen: Screen) => string | undefined;
  highlight: (screen: Screen, lines: string[], layout?: {root: Box}) => string[] | undefined;
}

export const createSelectionReader = (): SelectionReader => {
  const read = createRowReader();
  const cache = new WeakMap<readonly string[], Block>();

  const table = (screen: Screen, source: Source): ReturnType<typeof selectTable> => {
    const {content, lines, selection} = source;
    const {start, end} = selection;
    const first = lines[start.row];
    const last = lines[end.row];

    if (!first?.includes('│') || !last?.includes('│')) {
      return;
    }

    // both endpoints must belong to one Markdown block; never walk the selected rows on drag
    let block = cache.get(lines);

    if (!block || start.row < block.offset || start.row >= block.offset + block.rows.length) {
      [block] = blocks(read, content, start.row, start.row);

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
    return cells ? cells.copy() : copyText(read, screen, source);
  };

  const highlight: SelectionReader['highlight'] = (screen, lines, layout) => {
    const source = range(screen, layout, lines);
    const cells = source && table(screen, source);

    if (!source || !cells) {
      return;
    }

    const {clip, x, y} = source;
    const top = Math.max(0, clip.y, y + cells.top);
    const bottom = Math.min(lines.length - 1, clip.y + clip.height - 1, y + cells.bottom);
    const result = [...lines];

    for (let row = top; row <= bottom; row++) {
      const line = lines[row];
      check(line !== undefined);
      const columns = cells.columns(row - y);
      const start = Math.max(0, clip.x, x + columns.start);
      const width = visibleWidth(line);
      const end = Math.min(width, clip.x + clip.width, x + columns.end);

      if (end <= start) {
        continue;
      }

      const before = sliceByColumn(line, 0, start, true);
      const text = sliceByColumn(line, start, end - start, true);
      const after = sliceByColumn(line, end, width - end, true);
      result[row] = before + screen.applySelectionHighlight(text) + after;
    }

    return result;
  };

  return {copy, highlight};
};

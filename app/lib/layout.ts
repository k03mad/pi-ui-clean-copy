import {
  AssistantMessageComponent,
  ToolExecutionComponent,
  UserMessageComponent,
} from '@earendil-works/pi-coding-agent';
import {
  type Component,
  Container,
  Markdown,
  MouseRegion,
  type ScrollView,
  sliceByColumn,
  stripTerminalSequences as plain,
} from '@earendil-works/pi-tui';

import {check} from './rows.ts';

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

export interface Box {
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
  height: number;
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

export interface Source {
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

export const range = (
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
export const unobscured = (source: Source, top: number, bottom: number): boolean => {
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

export const mouseChild = (region: MouseRegion): Component =>
  (region as unknown as {child: Component}).child;

const cursors = new WeakMap<Layout, {index: number; top: number}>();

const heightAt = (layout: Layout, index: number): number => {
  const entry = layout.entries[index];
  check(entry);
  return entry.kind === 'nested' ? entry.childLines.height : entry.lines.length;
};

export const walk = (
  source: Source,
  start: number,
  end: number,
  read: (component: Markdown | ToolExecutionComponent, offset: number, size: number) => void,
): void => {
  const visit = (component: Component, offset: number, size: number): void => {
    if (component instanceof Markdown || component instanceof ToolExecutionComponent) {
      read(component, offset, size);
      return;
    }

    if (component instanceof MouseRegion) {
      visit(mouseChild(component), offset, size);
      return;
    }

    // user and assistant messages add terminal sequences but preserve the order of their children
    if (
      !(component instanceof Container) ||
      (component.render !== Container.prototype.render &&
        !(component instanceof AssistantMessageComponent) &&
        !(component instanceof UserMessageComponent))
    ) {
      return;
    }

    const {childLines} = component as unknown as {childLines?: Layout};

    if (childLines?.width !== source.content.rect.width) {
      return;
    }

    // resume near the previous selection, or the closer end of a new layout
    const cursor = cursors.get(childLines);
    const fromEnd = start - offset > childLines.height / 2;
    let i = cursor?.index ?? (fromEnd ? childLines.children.length : 0);
    let top = offset + (cursor?.top ?? (fromEnd ? childLines.height : 0));

    while (i && top > start) {
      top -= heightAt(childLines, --i);
    }

    for (; i < childLines.children.length && top <= end; i++) {
      const height = heightAt(childLines, i);
      const child = childLines.children[i];

      if (height && child && top + height > start) {
        if (top <= start && i !== cursor?.index) {
          cursors.set(childLines, {index: i, top: top - offset});
        }

        visit(child, top, height);
      }

      top += height;
    }
  };

  visit(source.content.component, 0, source.lines.length);
};

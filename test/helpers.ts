import assert from 'node:assert/strict';

import {
  initTheme,
  ToolExecutionComponent,
  type ToolRenderers,
} from '@earendil-works/pi-coding-agent';
import {
  Markdown,
  type Component,
  type MarkdownTheme,
  ScrollView,
  type Terminal,
  TuiAltScreen,
} from '@earendil-works/pi-tui';
import {renderLayoutFrame} from '@earendil-works/pi-tui/dist/layout.js';

import type {Box, Screen} from '../app/lib/layout.ts';

const plain = (text: string): string => text;

export const theme: MarkdownTheme = {
  heading: plain,
  link: plain,
  linkUrl: plain,
  code: plain,
  codeBlock: plain,
  codeBlockBorder: plain,
  quote: plain,
  quoteBorder: plain,
  hr: plain,
  listBullet: plain,
  bold: plain,
  italic: plain,
  strikethrough: plain,
  underline: plain,
};

export const markdown = (text: string): Markdown => new Markdown(text, 0, 0, theme);

export const toolCard = (renderer?: ToolRenderers): ToolExecutionComponent => {
  initTheme('dark', false);
  const ui = new TuiAltScreen({rows: 24, columns: 80} as Terminal);
  return new ToolExecutionComponent('edit', 'id', {path: 'a.ts'}, {}, renderer, ui, process.cwd());
};

export const setup = (
  component: Component,
  width: number,
  lines = [...component.render(width)],
): {
  screen: Screen;
  lines: string[];
  content: Box;
  root: Box;
  selection: {
    start: {row: number; col: number; scrollView?: ScrollView};
    end: {row: number; col: number; scrollView?: ScrollView};
  };
} => {
  const view = new ScrollView(component, {primary: true});

  const frame = renderLayoutFrame(view, width, lines.length, () => {
    // tests render a single frame
  });

  const {root} = frame;
  const [content] = root.children;
  assert.ok(content);
  root.scrollContentLines = lines;
  const selection = {start: {row: 0, col: 0}, end: {row: lines.length - 1, col: width - 1}};
  const terminal = {columns: width, rows: lines.length} as Terminal;
  const screen = new TuiAltScreen(terminal) as unknown as Screen;
  screen.previousScreen = lines;
  screen.currentLayout = frame;
  screen.getSelectionBounds = (): typeof selection => selection;
  screen.applySelectionHighlight = (text): string => `[${text}]`;

  return {screen, lines, content, root, selection};
};

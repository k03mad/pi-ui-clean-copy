import {
  Container,
  Markdown,
  type Component,
  type MarkdownTheme,
  type ScrollView,
} from '@earendil-works/pi-tui';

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
  const rect = {x: 0, y: 0, width, height: lines.length};
  const content = {component, rect, clip: rect, children: []};

  const root = {
    component: new Container(),
    children: [content],
    rect,
    clip: rect,
    scrollView: {scrollTop: 0} as ScrollView,
    scrollContentLines: lines,
  };

  const selection = {start: {row: 0, col: 0}, end: {row: lines.length - 1, col: width - 1}};

  const screen: Screen = {
    getSelectionBounds: () => selection,
    getSelectionColumns: (_, row, {start, end}) => ({
      start: row === start.row ? start.col : 0,
      end: row === end.row ? end.col + 1 : width,
    }),
    getTopmostVisibleOverlay: () => null,
    hasOverlay: () => false,
    currentLayout: {root},
    previousScreen: lines,
    getActiveSelectionText: () => 'fallback',
    applySelection: rows => rows,
    applySelectionHighlight: text => `[${text}]`,
  };

  return {screen, lines, content, root, selection};
};

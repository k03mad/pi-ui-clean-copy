import assert from 'node:assert/strict';
import {test} from 'node:test';

import {
  initTheme,
  ToolExecutionComponent,
  UserMessageComponent,
} from '@earendil-works/pi-coding-agent';
import {Box, Container, stripTerminalSequences as plain, Text} from '@earendil-works/pi-tui';

import {createSelectionReader} from '../../app/lib/selection.ts';
import {markdown, setup, theme} from '../helpers.ts';

// model Pi 1.11+ child layouts with the rendered lines from the pinned TUI
const setupContainer = (container: Container, width: number): ReturnType<typeof setup> => {
  const result = setup(container, width);
  const {children} = container;
  const entries = children.map(child => ({kind: 'lines', lines: child.render(width)}));
  const height = result.lines.length;
  Object.assign(container, {childLines: {width, height, children, entries}});
  return result;
};

test('excludes user message padding from highlights and rejoins wrapped text on copy', () => {
  initTheme('dark', false);
  const reader = createSelectionReader(() => 2);
  const message = new UserMessageComponent('hello world', theme, 2);
  const {screen, lines, selection} = setupContainer(message, 10);
  selection.start.row = 1;
  selection.end.row = 2;
  assert.equal(reader.copy(screen), 'hello world');
  const painted = reader.highlight(screen, lines)?.map(line => plain(line));
  assert.deepEqual(painted?.slice(1, 3), ['  [hello]   ', '  [world]   ']);
});

test('copies and highlights visible Markdown text without quote decoration or line wrapping', () => {
  const reader = createSelectionReader(() => 1);
  const {screen, lines, selection} = setup(markdown('> hello world here'), 10);
  assert.equal(reader.copy(screen), 'hello world here');
  const highlight = reader.highlight(screen, lines);
  assert.match(highlight?.[0] ?? '', /^│ \[hello\]/u);
  selection.start.col = 3;
  assert.match(reader.copy(screen) ?? '', /^ello/u);
  screen.previousScreen = ['overlay'];
  assert.equal(reader.copy(screen), undefined);
  assert.equal(reader.highlight(screen, ['overlay']), undefined);
  screen.getSelectionBounds = (): undefined => undefined;
  assert.equal(reader.copy(screen), undefined);
  assert.equal(reader.highlight(screen, lines), undefined);
});

test('refuses to copy or paint stale Markdown over different screen text', () => {
  const reader = createSelectionReader(() => 1);
  const {screen, lines} = setup(markdown('hidden'), 12);
  lines[0] = 'replacement ';
  assert.throws(() => reader.copy(screen), /Unexpected Markdown layout/u);
  assert.throws(() => reader.highlight(screen, lines), /Unexpected Markdown layout/u);
});

test('copies across multiple Markdown blocks with an unmapped text line in between', () => {
  const children = [markdown('> hello'), new Text('plain', 0, 0), markdown('> bye')];
  const container = new Container();

  for (const child of children) {
    container.addChild(child);
  }

  const {screen} = setupContainer(container, 20);
  assert.equal(createSelectionReader(() => 1).copy(screen), 'hello\nplain\nbye');
});

test('selects and highlights rectangular table cells, caching the projection across drags', () => {
  const {screen, lines, selection} = setup(markdown('|a|b|\n|-|-|\n|alpha|beta|'), 40);
  const reader = createSelectionReader(() => 1);
  selection.start = {row: 1, col: 2};
  selection.end = {row: 3, col: 11};
  assert.equal(reader.copy(screen), 'a\tb\nalpha\tbeta');
  const painted = reader.highlight(screen, lines);
  assert.match(painted?.[3] ?? '', /\[ alpha .*beta \]/u);
  selection.end = {row: 1, col: 2};
  assert.equal(reader.copy(screen), 'a');
});

test('cleans marked edit code, framed tool margins and unsupported content without highlighting image escapes', () => {
  const tool = Object.assign(Object.create(ToolExecutionComponent.prototype), {children: []});
  const marker = '\u001B[39;39m';
  const lines = [`│ ${marker}  foo${marker}`, `│ ${marker}    bar${marker}`];
  const {screen, selection} = setup(tool, 12, lines);
  const reader = createSelectionReader(() => 1);
  selection.start.col = 4;
  assert.equal(reader.copy(screen), 'foo\n  bar');
  assert.ok(reader.highlight(screen, lines));
  tool.children = [new Box(1, 1)];
  const box = setup(tool, 10, ['  result  ', 'next']);
  assert.equal(reader.copy(box.screen), ' result\nnext');
  const other = setup(new Text('other'), 12, ['unmapped    ']);
  assert.equal(reader.copy(other.screen), undefined);
  assert.deepEqual(reader.highlight(other.screen, other.lines), ['[unmapped]    ']);
  const images = setup(tool, 12, ['\u001B_Ga=T', '\u001B]1337;File=x']);
  assert.deepEqual(reader.highlight(images.screen, images.lines), images.lines);
});

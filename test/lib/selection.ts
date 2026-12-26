import assert from 'node:assert/strict';
import {test} from 'node:test';

import {initTheme, UserMessageComponent} from '@earendil-works/pi-coding-agent';
import {
  Container,
  stripTerminalSequences as plain,
  Text,
  TruncatedText,
} from '@earendil-works/pi-tui';

import {createSelectionReader} from '../../app/lib/selection.ts';
import {markdown, setup, theme, toolCard} from '../helpers.ts';

test('excludes user message padding from highlights and rejoins wrapped text on copy', () => {
  initTheme('dark', false);
  const reader = createSelectionReader(() => 2);
  const message = new UserMessageComponent('hello world', theme, 2);
  const {screen, lines, selection} = setup(message, 10);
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

test('copies and highlights the same column after a wide character', () => {
  const reader = createSelectionReader(() => 1);
  const {screen, lines, selection} = setup(markdown('> 界ab'), 10);
  selection.start.col = 5;

  selection.end.col = 5;

  assert.equal(reader.copy(screen), 'b');
  assert.equal(reader.highlight(screen, lines)?.[0]?.trimEnd(), '│ 界a[b]');
});

test('refuses to copy or paint stale Markdown over different screen text', () => {
  const reader = createSelectionReader(() => 1);
  const {screen, lines} = setup(markdown('hidden'), 12);

  lines[0] = 'replacement ';

  assert.throws(() => reader.copy(screen), /Unexpected Markdown layout/u);
  assert.throws(() => reader.highlight(screen, lines), /Unexpected Markdown layout/u);
});

test('copies across multiple Markdown blocks with an unmapped text line in between', () => {
  const children = [markdown('> hello'), new TruncatedText('plain', 0, 0), markdown('> bye')];
  const container = new Container();

  for (const child of children) {
    container.addChild(child);
  }

  const {screen} = setup(container, 20);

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

test('copies a partial edit selection across soft wraps without losing real line breaks', () => {
  const marker = '\u001B[39;39m';
  const first = 'Files marked `Created` in earlier summaries carry over to';

  const code = [
    `7 │ ${marker}earlier text. ${first}${marker}`,
    `  │ ${marker.repeat(3)}\`Modified\`.${marker}`,
    `8 │ ${marker}next${marker}`,
    `  │ ${marker.repeat(5)}long${marker}`,
    `  │ ${marker.repeat(2)}word${marker}`,
  ].join('\n');

  const tool = toolCard({renderShell: 'self', renderCall: () => new Text(code, 0, 0)});
  const {screen, lines, selection} = setup(tool, 80);
  const reader = createSelectionReader(() => 1);
  selection.start = {row: 1, col: 18};

  selection.end = {row: 2, col: 14};

  assert.equal(reader.copy(screen), `${first} \`Modified\`.`);
  assert.equal(plain(reader.highlight(screen, lines)?.[2] ?? '').trimEnd(), '  │ [`Modified`.]');

  selection.end = {row: 5, col: 7};

  assert.equal(reader.copy(screen), `${first} \`Modified\`.\nnext   longword`);

  selection.start = {row: 4, col: 5};

  selection.end.col = 5;

  assert.equal(reader.copy(screen), 'ongwo');
});

test('removes code markers from edit selections', () => {
  const marker = '\u001B[39;39m';
  const code = `│ ${marker}  foo${marker}\n│ ${marker}    bar${marker}`;
  const tool = toolCard({renderShell: 'self', renderCall: () => new Text(code, 0, 0)});
  const {screen, lines, selection} = setup(tool, 12);
  const reader = createSelectionReader(() => 1);

  selection.start = {row: 1, col: 4};

  assert.equal(reader.copy(screen), 'foo\n  bar');
  assert.ok(reader.highlight(screen, lines));
});

test('excludes framed tool margins', () => {
  const reader = createSelectionReader(() => 1);
  const framed = toolCard();
  framed.updateResult({content: [{type: 'text', text: ' result\nnext'}], isError: false});
  const box = setup(framed, 24);
  box.selection.start.row = box.lines.length - 3;

  box.selection.end.row = box.lines.length - 2;

  assert.equal(reader.copy(box.screen), ' result\nnext');
});

test('keeps literal column separators in plain text', () => {
  const reader = createSelectionReader(() => 1);
  const {screen} = setup(new Text('a │ b │ c', 0, 0), 12);

  assert.equal(reader.copy(screen), 'a │ b │ c');
});

test('delegates unsupported content to Pi', () => {
  const reader = createSelectionReader(() => 1);
  const other = setup(new Text('other'), 12, ['unmapped    ']);

  assert.equal(reader.copy(other.screen), undefined);
  assert.deepEqual(reader.highlight(other.screen, other.lines), ['[unmapped]    ']);
});

test('avoids highlighting image escapes', () => {
  const marker = '\u001B[39;39m';
  const code = `│ ${marker}  foo${marker}\n│ ${marker}    bar${marker}`;
  const tool = toolCard({renderShell: 'self', renderCall: () => new Text(code, 0, 0)});
  const reader = createSelectionReader(() => 1);
  const images = setup(tool, 12, ['\u001B_Ga=T', '\u001B]1337;File=x']);

  assert.deepEqual(reader.highlight(images.screen, images.lines), images.lines);
});

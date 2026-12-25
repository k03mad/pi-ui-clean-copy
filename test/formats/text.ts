import assert from 'node:assert/strict';
import {test} from 'node:test';

import {stripTerminalSequences as plain, Text} from '@earendil-works/pi-tui';

import {createSelectionReader} from '../../app/lib/selection.ts';
import {setup} from '../helpers.ts';

test('removes Text margins but preserves source spacing and hard breaks', () => {
  const reader = createSelectionReader(() => 1);

  for (const value of [
    'one two three four',
    '这是一个中文段落',
    '中文 Pi 中文 ABC',
    String.raw`C:\Users\example\Documents`,
    '    first\n\n    second',
  ]) {
    const {screen, selection} = setup(new Text(value, 2, 1), 12);
    selection.start.row++;
    selection.end.row--;
    assert.equal(reader.copy(screen), value);
  }
});

test('copies only the selected characters across a soft wrap', () => {
  const {screen, selection} = setup(new Text('abcdefghij', 1, 0), 8);
  selection.start.col = 3;
  selection.end.col = 2;
  assert.equal(createSelectionReader(() => 1).copy(screen), 'cdefgh');
});

test('copies just the URL when the error color spans a hard break', () => {
  const url = 'https://example.com/docs/troubleshooting#quota-exceeded';

  const text = new Text(
    `\u001B[31mError: request failed\nSee the documentation for more details ${url}\u001B[0m`,
    1,
    0,
  );

  for (const width of [40, 41]) {
    const {screen, lines, selection} = setup(text, width);
    selection.start.row = lines.findIndex(row => plain(row).includes('https'));
    selection.start.col = 1;
    assert.equal(createSelectionReader(() => 1).copy(screen), url);
  }
});

test('leaves custom Text renderers and mismatched frames to Pi', () => {
  const reader = createSelectionReader(() => 1);
  assert.equal(reader.copy(setup(new Text('other', 1, 0), 8, ['stale   ']).screen), undefined);
  const custom = new Text('abcdefghi', 1, 0);
  custom.render = custom.render.bind(custom);
  assert.equal(reader.copy(setup(custom, 8).screen), undefined);
  assert.equal(reader.copy(setup(new Text('abcdefghi', 1, 0), 8, ['stale   ']).screen), undefined);
});

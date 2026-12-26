import assert from 'node:assert/strict';
import {test} from 'node:test';

import {line, prefix, selected, wrap} from '../../app/lib/rows.ts';

test('keeps selectable bullets but removes decoration', () => {
  const row = prefix(line('hello world'), '│ ');

  assert.equal(selected(row, 0, 99), 'hello world');
  assert.equal(selected(prefix(row, '- ', true), 0, 99), '- hello world');
});

test('restores spaces between soft wraps', () => {
  const row = prefix(line('hello world'), '│ ');

  const parts = wrap(row, 7);

  assert.equal(
    parts.map((part, i) => (i ? part.joiner : '') + selected(part, 0, 99)).join(''),
    'hello world',
  );
});

test('skips a nonselectable line', () => {
  assert.equal(selected(line('a', 0, false), 0, 4), '');
});

test('keeps the bullet only on the first wrapped line', () => {
  const bullet = wrap(prefix(line('a long line'), '- ', true), 5);

  assert.equal(selected(bullet[0] as ReturnType<typeof line>, 0, 10), '- a');
  assert.equal(bullet[1]?.spans?.length, 1);
});

test('rejects a mismatched layout', () => {
  const row = prefix(line('hello world'), '│ ');

  assert.throws(() => wrap({...row, display: 'other'}, 4), /layout/u);
});

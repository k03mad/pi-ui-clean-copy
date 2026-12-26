import assert from 'node:assert/strict';
import {test} from 'node:test';

import {line, prefix, selected, wrap} from '../../app/lib/rows.ts';

test('removes decoration while preserving selectable bullets and soft-wrap whitespace', () => {
  const row = prefix(line('hello world'), '│ ');
  assert.equal(selected(row, 0, 99), 'hello world');
  assert.equal(selected(prefix(row, '- ', true), 0, 99), '- hello world');
  const parts = wrap(row, 7);

  assert.equal(
    parts.map((part, i) => (i ? part.joiner : '') + selected(part, 0, 99)).join(''),
    'hello world',
  );

  assert.equal(selected(line('a', 0, false), 0, 4), '');
  const bullet = wrap(prefix(line('a long line'), '- ', true), 5);
  assert.equal(selected(bullet[0] as typeof row, 0, 10), '- a');
  assert.equal(bullet[1]?.spans?.length, 1);
  assert.throws(() => wrap({...row, display: 'other'}, 4), /layout/u);
});

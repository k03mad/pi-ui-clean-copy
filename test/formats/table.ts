import assert from 'node:assert/strict';
import {test} from 'node:test';

import {selectTable} from '../../app/formats/table.ts';
import {line, type Row} from '../../app/lib/rows.ts';

test('expands rectangular selections to whole rows, escapes TSV fields and excludes borders', () => {
  const values = [
    ['one', '"two"'],
    ['three', 'more\ntext'],
  ];

  const rows = values.map((row, index) => ({
    ...line(''),
    table: {
      values,
      index,
      line: 0,
      height: 1,
      cells: row.map((text, i) => ({text, start: 2 + 10 * i, end: 9 + 10 * i, joiner: ''})),
    },
  }));

  const at = (n: number): Row | undefined => rows[n];

  const selection = selectTable(at, 0, 1, 12, 4);

  assert.ok(selection);
  assert.equal(selection.copy(), 'one\t"""two"""\nthree\t"more\ntext"');
  assert.deepEqual(selection.columns(0), {start: 1, end: 20});
  assert.equal(selectTable(at, 0, 1, 0, 12), undefined);
  assert.equal(selectTable(at, 0, 1, 3, 33), undefined);
  assert.equal(selectTable(at, 0, 2, 2, 3), undefined);
});

test('copies fragments inside a wrapped cell and restores soft-wrap spaces', () => {
  const values = [['first second']];

  const rows = ['first', 'second'].map((text, index) => ({
    ...line(''),
    table: {
      values,
      index: 0,
      line: index,
      height: 2,
      cells: [{text, start: 2, end: 10, joiner: ' '}],
    },
  }));

  const at = (n: number): Row | undefined => rows[n];

  assert.equal(selectTable(at, 0, 1, 3, 5)?.copy(), 'irst sec');
  assert.equal(selectTable(at, 0, 0, 8, 9)?.copy(), '');
});

test('slices partial table cells by terminal column', () => {
  const text = '界ab';

  const row: Row = {
    ...line(''),
    table: {
      values: [[text]],
      index: 0,
      line: 0,
      height: 1,
      cells: [{text, start: 2, end: 9, joiner: ''}],
    },
  };

  assert.equal(selectTable(index => (index === 0 ? row : undefined), 0, 0, 5, 6)?.copy(), 'b');
});

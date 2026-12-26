import assert from 'node:assert/strict';
import {test} from 'node:test';

import {Markdown, stripTerminalSequences} from '@earendil-works/pi-tui';

import {createRowReader} from '../../app/formats/markdown.ts';
import {selected} from '../../app/lib/rows.ts';
import {markdown, theme} from '../helpers.ts';

test('projects actual rendered markdown with quotes, nested lists, tasks, padding and code', () => {
  const read = createRowReader();

  const source =
    '# Heading\n\n> quoted text\n\n- [x] first\n  - nested\n- [ ] second\n\n1. one\n\n2. two\n\n```ts\n  const a = 1;\n```';

  for (const preserveOrderedListMarkers of [true, false]) {
    const component = new Markdown(source, 1, 1, theme, undefined, {preserveOrderedListMarkers});
    assert.equal(read(component, 40), undefined);
    const lines = component.render(40);
    const rows = read(component, 40);
    assert.ok(rows);

    assert.deepEqual(
      rows.map(row => row.display),
      lines.map(s => stripTerminalSequences(s)),
    );

    assert.equal(rows, read(component, 40));
    const values = rows.map(row => selected(row, 0, 80));
    assert.ok(values.includes('quoted text'));
    assert.ok(values.includes('  const a = 1;'));
    assert.ok(values.some(v => v.includes('[x] first')));
    assert.ok(!values.some(v => v.includes('│')));
  }
});

test('rejects a cached frame with a missing line instead of copying hidden text', () => {
  const component = markdown('hidden');
  const lines = component.render(20);
  Reflect.deleteProperty(lines, '0');
  assert.throws(() => createRowReader()(component, 20), /Unexpected Markdown layout/u);
});

test('reconstructs discarded token caches off-screen and handles narrow quotes', () => {
  for (const [text, width] of [
    ['> a', 2],
    ['> text\n>\n>', 32],
    ['> text\n> <br>\n>', 32],
    ['|a|b|\n|-|-|\n|one|two|\n# heading', 32],
    ['|a|b|\n|-|-|\n|one|two|\n\nnext', 32],
    ['> # header\n> text\n>\n> final', 32],
    ['> paragraph\n>\n> next\n>\n> ---', 32],
    ['|a|b|\n|-|-|\n|long long long long long long long|x|', 20],
    ['|a|b|\n|-|-|\n|long|x|', 4],
    ['> test\n# heading', 40],
    ['- first line\n  second line\n- ', 20],
    ['a\n\n---\n\nb', 20],
  ] as const) {
    const component = markdown(text);
    const lines = component.render(width);
    Reflect.deleteProperty(component, 'cachedTokens');
    const rows = createRowReader()(component, width);
    assert.equal(rows?.length, lines.length);
    assert.equal(component.render(width), lines);
  }
});

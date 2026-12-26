import assert from 'node:assert/strict';
import {test} from 'node:test';

import type {ExtensionAPI} from '@earendil-works/pi-coding-agent';
import {TuiAltScreen} from '@earendil-works/pi-tui';

import clean from '../app/index.ts';
import type {Screen} from '../app/lib/layout.ts';

import {markdown, setup, toolCard} from './helpers.ts';

test('installs only in TUI mode, falls back once on layout changes and restores the original methods', t => {
  const proto = TuiAltScreen.prototype as unknown as Screen;
  const original = proto.getActiveSelectionText;
  const before = proto.applySelection;

  t.after(() => {
    proto.getActiveSelectionText = original;
    proto.applySelection = before;
  });

  const on = t.mock.fn();
  const notify = t.mock.fn();

  clean({
    on,
    registerToolRenderer: t.mock.fn(),
    getSettings: () => ({}),
  } as unknown as ExtensionAPI);

  const start = on.mock.calls[0]?.arguments[1];
  const stop = on.mock.calls[1]?.arguments[1];
  const ctx = {mode: 'tui', ui: {notify}};
  start({}, {...ctx, mode: 'rpc'});
  assert.equal(proto.getActiveSelectionText, original);
  start({}, ctx);
  const {screen, lines, selection} = setup(markdown('> hello'), 20);
  const copy = proto.getActiveSelectionText;
  const paint = proto.applySelection;
  assert.equal(copy.call(screen), 'hello');
  assert.match(paint.call(screen, lines)[0] ?? '', /\[hello\]/u);

  selection.end.col = 1;
  assert.equal(original.call(screen), '│');
  assert.equal(copy.call(screen), undefined);
  assert.equal(notify.mock.callCount(), 0);
  selection.end.col = 19;

  const framed = setup(toolCard(), 10, ['  result  ']);
  assert.equal(copy.call(framed.screen), ' result');
  framed.selection.end.col = 0;
  assert.equal(copy.call(framed.screen), undefined);

  screen.getTopmostVisibleOverlay = (): never => {
    throw new Error('layout unavailable');
  };

  assert.equal(copy.call(screen), '│ hello');
  assert.equal(copy.call(screen), '│ hello');
  assert.equal(notify.mock.callCount(), 1);
  assert.deepEqual(paint.call(screen, lines), before.call(screen, lines));
  const previous = {applySelection: paint};

  proto.applySelection = Object.assign((rows: string[]): string[] => rows, {
    [Symbol.for('k03mad.applySelection.previous.v1')]: previous,
  });

  stop();
  assert.notEqual(previous.applySelection, paint);
  assert.equal(proto.getActiveSelectionText, original);
  assert.equal(copy.call(screen), '│ hello');
  assert.deepEqual(paint.call(screen, lines), before.call(screen, lines));
});

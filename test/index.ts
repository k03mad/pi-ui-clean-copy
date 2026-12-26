import assert from 'node:assert/strict';
import {test} from 'node:test';

import {type ExtensionAPI, ToolExecutionComponent} from '@earendil-works/pi-coding-agent';
import {Box, TuiAltScreen} from '@earendil-works/pi-tui';

import clean from '../app/index.ts';
import type {Screen} from '../app/lib/layout.ts';

import {markdown, setup} from './helpers.ts';

test('installs only in TUI mode, falls back once on layout changes and restores the original methods', t => {
  const proto = TuiAltScreen.prototype as unknown as Screen;
  const original = proto.getActiveSelectionText;
  const before = proto.applySelection;

  t.after(() => {
    proto.getActiveSelectionText = original;
    proto.applySelection = before;
  });

  proto.getActiveSelectionText = (): string => 'original';
  proto.applySelection = (lines): string[] => lines;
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
  assert.equal(proto.getActiveSelectionText(), 'original');
  start({}, ctx);
  const {screen, lines} = setup(markdown('> hello'), 20);
  const copy = proto.getActiveSelectionText;
  const paint = proto.applySelection;
  assert.equal(copy.call(screen), 'hello');
  assert.match(paint.call(screen, lines)[0] ?? '', /\[hello\]/u);

  const tool = Object.assign(Object.create(ToolExecutionComponent.prototype), {
    children: [new Box(1, 1)],
  });

  const framed = setup(tool, 10, ['  result  ']);
  assert.equal(copy.call(framed.screen), ' result');

  screen.getSelectionBounds = (): never => {
    throw new Error('incompatible');
  };

  assert.equal(copy.call(screen), 'original');
  assert.equal(copy.call(screen), 'original');
  assert.equal(notify.mock.callCount(), 1);
  assert.equal(paint.call(screen, lines), lines);
  const previous = {applySelection: paint};

  proto.applySelection = Object.assign((rows: string[]): string[] => rows, {
    [Symbol.for('k03mad.applySelection.previous.v1')]: previous,
  });

  stop();
  assert.notEqual(previous.applySelection, paint);
  assert.equal(copy.call(screen), 'original');
  assert.equal(paint.call(screen, lines), lines);
  proto.getActiveSelectionText = (): string => '';
  start({}, ctx);
  assert.equal(proto.getActiveSelectionText.call(screen), undefined);
  stop();
  Reflect.deleteProperty(proto, 'applySelection');
  start({}, ctx);
  assert.equal(notify.mock.callCount(), 3);
});

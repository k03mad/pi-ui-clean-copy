import assert from 'node:assert/strict';
import {test, type TestContext} from 'node:test';

import type {ExtensionAPI} from '@earendil-works/pi-coding-agent';
import {TuiAltScreen} from '@earendil-works/pi-tui';

import clean from '../app/index.ts';
import type {Screen} from '../app/lib/layout.ts';

import {markdown, setup, toolCard} from './helpers.ts';

const install = (
  t: TestContext,
  notify = t.mock.fn(),
): {
  proto: Screen;
  original: Screen['getActiveSelectionText'];
  before: Screen['applySelection'];
  start: (event: object, ctx: object) => void;
  stop: () => void;
  ctx: object;
  notify: typeof notify;
} => {
  const proto = TuiAltScreen.prototype as unknown as Screen;
  const original = proto.getActiveSelectionText;
  const before = proto.applySelection;

  t.after(() => {
    proto.getActiveSelectionText = original;
    proto.applySelection = before;
  });

  const on = t.mock.fn();

  clean({
    on,
    registerToolRenderer: t.mock.fn(),
    getSettings: () => ({}),
  } as unknown as ExtensionAPI);

  const start = on.mock.calls[0]?.arguments[1];
  const stop = on.mock.calls[1]?.arguments[1];
  const ctx = {mode: 'tui', ui: {notify}};

  return {proto, original, before, start, stop, ctx, notify};
};

test('leaves RPC selection methods unchanged', t => {
  const {proto, original, start, ctx} = install(t);

  start({}, {...ctx, mode: 'rpc'});

  assert.equal(proto.getActiveSelectionText, original);
});

test('copies visible text through the installed selection hooks', t => {
  const {proto, original, start, ctx, notify} = install(t);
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
});

test('handles a framed tool through the installed copy hook', t => {
  const {proto, start, ctx} = install(t);
  start({}, ctx);
  const copy = proto.getActiveSelectionText;
  const framed = setup(toolCard(), 10, ['  result  ']);

  assert.equal(copy.call(framed.screen), ' result');

  framed.selection.end.col = 0;

  assert.equal(copy.call(framed.screen), undefined);
});

test('falls back only once after a layout change', t => {
  const {proto, before, start, ctx, notify} = install(t);
  start({}, ctx);
  const {screen, lines} = setup(markdown('> hello'), 20);
  const copy = proto.getActiveSelectionText;
  const paint = proto.applySelection;

  screen.getTopmostVisibleOverlay = (): never => {
    throw new Error('layout unavailable');
  };

  assert.equal(copy.call(screen), '│ hello');
  assert.equal(copy.call(screen), '│ hello');
  assert.equal(notify.mock.callCount(), 1);
  assert.deepEqual(paint.call(screen, lines), before.call(screen, lines));
});

test('restores the original methods without removing other wrappers', t => {
  const {proto, original, before, start, stop, ctx} = install(t);
  start({}, ctx);
  const {screen, lines} = setup(markdown('> hello'), 20);
  const copy = proto.getActiveSelectionText;
  const paint = proto.applySelection;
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

import assert from 'node:assert/strict';
import {test} from 'node:test';

import {Container, MouseRegion, Text} from '@earendil-works/pi-tui';

import {range, unobscured, walk} from '../../app/lib/layout.ts';
import {setup, markdown} from '../helpers.ts';

test('checks visibility against nested scroll regions', () => {
  const {root, screen} = setup(markdown('sample'), 10);

  const source = range(screen);

  assert.ok(source);

  const nested = range(screen, {
    root: {...source.content, component: new Container(), children: [root]},
  });

  assert.equal(nested?.content, source.content);
  assert.ok(unobscured(source, 0, 0));
  assert.ok(!unobscured(source, -1, 0));
  assert.ok(!unobscured({...source, visible: []}, 0, 0));
  assert.ok(!unobscured({...source, y: 1}, 0, 0));
});

test('rejects a selection starting outside the viewport', () => {
  const {screen, selection} = setup(markdown('sample'), 10);

  selection.start.col = -1;

  assert.equal(range(screen), undefined);
});

test('maps selections relative to a scroll view', () => {
  const {root, screen, selection} = setup(markdown('sample'), 10);

  selection.start.col = -1;

  assert.ok(root.scrollView);

  selection.start.scrollView = root.scrollView;

  const scrolled = range(screen);

  assert.ok(scrolled);
  assert.ok(unobscured(scrolled, 0, 100));
});

test('ignores scrolled selections behind overlays', () => {
  const {root, screen, selection} = setup(markdown('sample'), 10);

  assert.ok(root.scrollView);

  selection.start.scrollView = root.scrollView;

  screen.hasOverlay = (): boolean => true;

  assert.equal(range(screen), undefined);
});

test('ignores selections obscured by a visible overlay', () => {
  const {screen} = setup(markdown('sample'), 10);

  screen.getTopmostVisibleOverlay = (): boolean => true;

  assert.equal(range(screen), undefined);
});

test('walks only intersecting cached children in both directions, including mouse regions', t => {
  const container = new Container();
  const first = markdown('first');
  const last = markdown('last');
  const nested = new Container();
  nested.addChild(new MouseRegion(first, t.mock.fn()));
  container.addChild(nested);
  container.addChild(new Text('middle', 0, 0));
  container.addChild(last);
  const {screen} = setup(container, 20);

  const source = range(screen);

  assert.ok(source);

  const read = t.mock.fn();
  const custom = new Container();
  custom.render = (): string[] => ['custom'];
  walk({...source, content: {...source.content, component: custom}}, 0, 0, read);

  walk({...source, content: {...source.content, component: new Container()}}, 0, 0, read);

  assert.equal(read.mock.callCount(), 0);

  walk(source, 2, 2, read);

  walk(source, 0, 0, read);

  assert.deepEqual(
    read.mock.calls.map(c => c.arguments),
    [
      [last, 2, 1],
      [first, 0, 1],
    ],
  );
});

import assert from 'node:assert/strict';
import {test} from 'node:test';

import {Container, MouseRegion, Text} from '@earendil-works/pi-tui';

import {range, unobscured, walk} from '../../app/lib/layout.ts';
import {setup, markdown} from '../helpers.ts';

test('maps visible and scrolled coordinates and refuses obscured or out-of-viewport selections', () => {
  const {root, screen, selection} = setup(markdown('sample'), 10);
  const source = range(screen);
  assert.ok(source);

  const nested = range(screen, {
    root: {component: new Container(), children: [root], rect: root.rect, clip: root.clip},
  });

  assert.equal(nested?.content, source.content);
  assert.ok(unobscured(source, 0, 0));
  assert.ok(!unobscured(source, -1, 0));
  assert.ok(!unobscured({...source, visible: []}, 0, 0));
  assert.ok(!unobscured({...source, y: 1}, 0, 0));
  selection.start.col = -1;
  assert.equal(range(screen), undefined);
  assert.ok(root.scrollView);
  selection.start.scrollView = root.scrollView;
  const scrolled = range(screen);
  assert.ok(scrolled);
  assert.ok(unobscured(scrolled, 0, 100));
  screen.hasOverlay = (): boolean => true;
  assert.equal(range(screen), undefined);
  screen.getTopmostVisibleOverlay = (): boolean => true;
  assert.equal(range(screen), undefined);
});

test('walks only intersecting cached children in both directions, including mouse regions', t => {
  const container = new Container();
  const first = markdown('first');
  const last = markdown('last');
  container.addChild(new MouseRegion(first, t.mock.fn()));
  container.addChild(new Text('middle'));
  container.addChild(last);
  const {screen} = setup(container, 20, ['first', 'middle', 'last']);
  const source = range(screen);
  assert.ok(source);
  const read = t.mock.fn();
  const custom = new Container();
  custom.render = (): string[] => ['custom'];
  walk({...source, content: {...source.content, component: custom}}, 0, 0, read);
  walk(source, 0, 0, read);
  assert.equal(read.mock.callCount(), 0);

  Object.assign(container, {
    childLines: {
      width: 20,
      height: 3,
      children: container.children,
      entries: [
        {kind: 'nested', childLines: {height: 1}},
        {kind: 'lines', lines: ['middle']},
        {kind: 'lines', lines: ['last']},
      ],
    },
  });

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

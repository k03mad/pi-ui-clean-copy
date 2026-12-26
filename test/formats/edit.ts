import assert from 'node:assert/strict';
import {test} from 'node:test';

import {
  createEditToolDefinition,
  ToolExecutionComponent,
  initTheme,
  type ExtensionAPI,
} from '@earendil-works/pi-coding-agent';
import {Container, MouseRegion, Text} from '@earendil-works/pi-tui';

import {dedent, editRows, trackEdits} from '../../app/formats/edit.ts';
import {toolRows} from '../../app/formats/tool.ts';

test('dedents only common indentation, including spaces omitted by the first drag', () => {
  assert.equal(dedent('foo\n    bar\n\n  last', 2), 'foo\n  bar\n\nlast');
  assert.equal(dedent('  \n ', 1), '  \n ');
  assert.equal(dedent('abc\n  x', 0), 'abc\n  x');
});

test('tracks only native edit results and locates code gutters relative to the card bottom', t => {
  initTheme('dark', false);
  const registerToolRenderer = t.mock.fn();
  trackEdits({registerToolRenderer} as unknown as ExtensionAPI);
  const resolve = registerToolRenderer.mock.calls[0]?.arguments[0];
  const base = createEditToolDefinition(process.cwd());

  assert.equal(
    resolve('bash', () => base),
    base,
  );

  const custom = {renderResult: t.mock.fn()};

  assert.equal(
    resolve('edit', () => custom),
    custom,
  );

  const renderer = resolve('edit', () => base);

  const ctx = {
    isError: false,
    outputPad: 1,
    state: {},
    args: {path: 'a.ts'},
    invalidate: t.mock.fn(),
  };

  const diff = '-1 old\n+1 new\n...';
  const result = {content: [], details: {diff}};
  const component = renderer.renderResult(result, {}, {}, ctx);
  const region = new MouseRegion(component, t.mock.fn());
  const container = new Container();
  container.addChild(new Text('other'));
  container.addChild(region);

  const tool = Object.assign(Object.create(ToolExecutionComponent.prototype), {
    children: [new Text('title'), container],
  });

  const edit = editRows(tool, 30, 4);
  assert.equal(edit?.at(0)?.display, ' -1 old');
  assert.equal(edit?.at(1)?.code, true);
  assert.equal(edit?.at(2)?.code, false);
  const rows = toolRows(tool, [' -1 old', ' +1 new', ' ...'], () => 1, 30, 4);
  assert.equal(rows[1]?.tool, 'code');
  const narrow = editRows(tool, 4, 4);
  assert.equal(narrow?.at(2)?.code, false);
  assert.equal(narrow?.at(3), undefined);
  ctx.isError = true;
  renderer.renderResult(result, {}, {}, ctx);
});

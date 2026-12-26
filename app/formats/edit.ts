import {
  createEditToolDefinition,
  type EditToolDetails,
  type ExtensionAPI,
  renderDiff,
  type ToolExecutionComponent,
} from '@earendil-works/pi-coding-agent';
import {
  type Component,
  Container,
  MouseRegion,
  stripTerminalSequences as plain,
} from '@earendil-works/pi-tui';

import {mouseChild} from '../lib/layout.ts';
import {line, wrap} from '../lib/rows.ts';

interface EditLine {
  display: string;
  start: number;
  joiner: string;
  code: boolean;
}

interface Edit {
  diff: string;
  pad: number;
  layout?: {width: number; rows: EditLine[]};
}

const edits = new WeakMap<Component, Edit>();

// measure indentation after joining wraps, counting spaces outside the drag on the first line
export const dedent = (text: string, skipped: number): string => {
  const lines = text.split('\n');
  let indent = Infinity;

  for (const [index, value] of lines.entries()) {
    const spaces = value.search(/[^ ]/u);

    if (spaces !== -1) {
      indent = Math.min(indent, spaces + (index === 0 ? skipped : 0));
    }
  }

  if (!indent || !Number.isFinite(indent)) {
    return text;
  }

  return lines
    .map((value, i) => value.slice(i === 0 ? Math.max(0, indent - skipped) : indent))
    .join('\n');
};

export const trackEdits = (pi: ExtensionAPI): void => {
  const builtin = createEditToolDefinition(process.cwd());

  pi.registerToolRenderer((name, getRenderer) => {
    const base = getRenderer();
    const render = base?.renderResult;

    if (
      name !== 'edit' ||
      !render ||
      base?.renderCall !== builtin.renderCall ||
      render !== builtin.renderResult
    ) {
      return base;
    }

    return {
      ...base,
      renderResult(result, options, theme, context): Component {
        const component = render(result, options, theme, context);
        const details = result.details as EditToolDetails | undefined;
        const diff = context.isError ? undefined : details?.diff;

        if (typeof diff === 'string') {
          edits.set(component, {diff, pad: context.outputPad});
        } else {
          edits.delete(component);
        }

        return component;
      },
    };
  });
};

// read the gutter on logical diff lines only: wrapped code can itself start with "+42 "
const project = ({diff, pad}: Edit, width: number): EditLine[] => {
  const margin = ' '.repeat(pad);
  const inner = Math.max(1, width - 2 * pad);

  return renderDiff(diff)
    .split('\n')
    .flatMap(styled => {
      const gutter = /^[+\- ] *\d+ /u.exec(plain(styled))?.[0];

      return wrap(line(styled, gutter?.length), inner).map(row => ({
        display: (margin + row.display).trimEnd(),
        start: pad + (row.spans?.[0]?.start ?? row.display.length),
        joiner: row.joiner,
        code: gutter !== undefined,
      }));
    });
};

export const editRows = (
  tool: ToolExecutionComponent,
  width: number,
  remaining: number,
): {pad: number; at: (index: number) => EditLine | undefined} | undefined => {
  for (const container of tool.children) {
    if (!(container instanceof Container)) {
      continue;
    }

    for (const region of container.children) {
      const edit = region instanceof MouseRegion && edits.get(mouseChild(region));

      if (!edit) {
        continue;
      }

      if (edit.layout?.width !== width) {
        edit.layout = {width, rows: project(edit, width)};
      }

      // Pi places the diff immediately before the card's bottom padding
      const {rows} = edit.layout;
      const top = remaining - 1 - rows.length;
      return {pad: edit.pad, at: index => rows[index - top]};
    }
  }

  return undefined;
};

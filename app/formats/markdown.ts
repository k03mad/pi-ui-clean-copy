import {
  Markdown,
  stripTerminalSequences as plain,
  visibleWidth,
  type DefaultTextStyle,
  type MarkdownOptions,
  type MarkdownTheme,
  type Tokens,
} from '@earendil-works/pi-tui';

import {check, line, prefix, type Row, wrap} from '../lib/rows.ts';

interface Token {
  type: string;
  text?: string;
  tokens?: Token[];
  items?: Tokens.ListItem[];
  ordered?: boolean;
  start?: number | '';
  loose?: boolean;
  header?: Tokens.TableCell[];
  rows?: Tokens.TableCell[][];
}

interface Renderer {
  text: string;
  paddingX: number;
  paddingY: number;
  theme: MarkdownTheme;
  defaultTextStyle: DefaultTextStyle | undefined;
  options: MarkdownOptions;
  cachedLines?: readonly string[];
  cachedWidth?: number;
  cachedTokens?: WeakRef<{tokens: Token[]}>;
  renderToken: (token: Token, width: number, next?: string) => string[];
  renderInlineTokens: (tokens: unknown[]) => string;
  getOrderedListMarker: (item: Tokens.ListItem) => string | undefined;
  getUnorderedListMarker: (item: Tokens.ListItem) => string | undefined;
}

const table = (renderer: Renderer, token: Token, lines: string[]): Row[] => {
  const rows = lines.map(text => line(text, 0, false));
  const top = rows[0]?.display;

  if (!top?.startsWith('┌')) {
    return rows;
  }

  check(token.header && token.rows);

  const widths = top
    .slice(1, -1)
    .split('┬')
    .map(border => border.length - 2);

  check(widths.length === token.header.length && widths.every(width => width > 0));
  let index = 1;
  const values: string[][] = [];

  for (const cells of [token.header, ...token.rows]) {
    const columns = cells.map((cell, i) => {
      const width = widths[i];
      check(width);
      const text = line(renderer.renderInlineTokens(cell.tokens));
      return {width, value: text.display, parts: wrap(text, width)};
    });

    values.push(columns.map(column => column.value));
    const height = Math.max(...columns.map(column => column.parts.length));

    for (let i = 0; i < height; i++) {
      const row = rows[index++];
      check(row);
      let expected = '│';
      let column = 2;

      const fragments = columns.map(({width, parts}) => {
        const text = parts[i]?.display ?? '';
        const start = column;
        column += width + 3;
        expected += ` ${text}${' '.repeat(Math.max(0, width - visibleWidth(text)))} │`;
        return {start, end: start + width, text, joiner: parts[i]?.joiner ?? ''};
      });

      check(row.display === expected);
      row.table = {values, index: values.length - 1, line: i, height, cells: fragments};
    }

    index++;
  }

  check(index <= rows.length && rows.slice(index).every(row => !row.display));
  return rows;
};

const markerFor = (
  renderer: Renderer,
  token: Token,
  item: Tokens.ListItem,
  index: number,
): string => {
  const preserve = renderer.options.preserveOrderedListMarkers;
  const start = typeof token.start === 'number' ? token.start : 1;

  const bullet = token.ordered
    ? (preserve && renderer.getOrderedListMarker(item)) || `${start + index}. `
    : (preserve && renderer.getUnorderedListMarker(item)) || '- ';

  return bullet + (item.task ? `[${item.checked ? 'x' : ' '}] ` : '');
};

type Project = (renderer: Renderer, token: Token, width: number, next?: string) => Row[];

const list = (
  renderer: Renderer,
  token: Token,
  width: number,
  depth: number,
  render: Project,
): Row[] => {
  const {items} = token;
  check(items);
  const indent = '    '.repeat(depth);
  const rows: Row[] = [];

  for (const [index, item] of items.entries()) {
    const marker = markerFor(renderer, token, item, index);
    const first = indent + renderer.theme.listBullet(marker);
    const rest = indent + ' '.repeat(visibleWidth(marker));
    const inner = Math.max(1, width - visibleWidth(first));
    const start = rows.length;

    for (const child of item.tokens) {
      if (child.type === 'list') {
        rows.push(...list(renderer, child, width, depth + 1, render));
      } else {
        for (const row of render(renderer, child, inner)) {
          rows.push(prefix(row, rows.length === start ? first : rest, rows.length === start));
        }
      }
    }

    if (rows.length === start) {
      rows.push(line(first));
    }

    if (token.loose && index < items.length - 1) {
      rows.push(line(''));
    }
  }

  return rows;
};

const supported = new Set(['paragraph', 'text', 'heading', 'code', 'space', 'hr', 'html']);

const project: Project = (renderer, token, width, next) => {
  if (token.type === 'list') {
    return list(renderer, token, width, 0, project).flatMap(row => wrap(row, width));
  }

  if (token.type === 'blockquote') {
    check(token.tokens);
    const inner = width < 3 ? width : width - 2;

    const children = token.tokens.flatMap((child, i, tokens) =>
      project(renderer, child, inner, tokens[i + 1]?.type),
    );

    if (width < 3) {
      return children;
    }

    while (children.at(-1)?.display === '') {
      children.pop();
    }

    const rows = children.map(row => prefix(row, renderer.theme.quoteBorder('│ ')));

    if (next && next !== 'space') {
      rows.push(line(''));
    }

    return rows;
  }

  const lines = renderer.renderToken(token, width, next);

  if (token.type === 'table') {
    return table(renderer, token, lines);
  }

  const code = token.type === 'code' ? token.text?.split('\n') : undefined;

  return lines.flatMap((styled, index) => {
    let skip = 0;

    if (code && index > 0 && index <= code.length) {
      const indent = renderer.theme.codeBlockIndent ?? '  ';
      check(plain(styled) === indent + code[index - 1]);
      skip = indent.length;
    }

    return styled
      .split(/\r\n?|\n/u)
      .flatMap(part => wrap(line(part, skip, supported.has(token.type)), width));
  });
};

export type RowReader = (component: Markdown, width: number) => Row[] | undefined;

export const createRowReader = (): RowReader => {
  const cache = new WeakMap<readonly string[], Row[]>();

  return (component, width): Row[] | undefined => {
    const source = component as unknown as Renderer;
    const {cachedLines, paddingX, paddingY, theme, options} = source;

    if (!cachedLines || source.cachedWidth !== width) {
      return;
    }

    const cached = cache.get(cachedLines);

    if (cached) {
      return cached;
    }

    // Pi holds parsed tokens weakly. Rebuild a discarded tree off-screen, never on the live component.
    const copy = new Markdown(
      source.text,
      paddingX,
      paddingY,
      theme,
      source.defaultTextStyle,
      options,
    );

    const renderer = copy as unknown as Renderer;
    let tokens = source.cachedTokens?.deref()?.tokens;

    if (!tokens) {
      copy.render(width);
      tokens = renderer.cachedTokens?.deref()?.tokens;
    }

    check(tokens);
    const margin = ' '.repeat(paddingX);
    const padding = Array.from({length: paddingY}, () => line(' '.repeat(width), width));
    const inner = Math.max(1, width - paddingX * 2);

    const blocks = tokens.flatMap((token, i, all) =>
      project(renderer, token, inner, all[i + 1]?.type),
    );

    const rows = blocks.map(row => {
      const padded = prefix(row, margin);
      padded.display += margin;
      padded.display += ' '.repeat(Math.max(0, width - visibleWidth(padded.display)));
      return padded;
    });

    const result = paddingY ? [...padding, ...rows, ...padding] : rows;

    check(
      result.length === cachedLines.length &&
        result.every((row, i) => row.display === plain(cachedLines[i] ?? '')),
    );

    cache.set(cachedLines, result);
    return result;
  };
};

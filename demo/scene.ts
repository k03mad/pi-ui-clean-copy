import path from 'node:path';

type Send = (input: string) => Promise<string[]>;

const scenes = [
  {name: 'text', from: 'Retry only', to: '```'},
  {name: 'table', from: '2.14.3', to: '3.10.0'},
  {name: 'edit', from: 'const baseDelay = 250;', to: 'return Math.min(delay, maxDelay);'},
];

export default scenes.map(({name, from, to}) => ({
  name,
  marker: '~/project',
  project: 'project',
  before: {skipExtension: true},
  setup: (): Promise<string[]> =>
    Promise.resolve(['--fork', path.join(import.meta.dirname, `${name}.jsonl`)]),
  interact: async (screen: string[], send: Send): Promise<void> => {
    const point = (token: string, row: number, edge: number): string => {
      const col = screen[row]?.indexOf(token);

      if (col === undefined || col < 0) {
        throw new Error(`Missing ${token}`);
      }

      const x = name === 'table' ? col + 1 : edge;
      return `${x};${row + 1}`;
    };

    const first = screen.findIndex(line => line.includes(from));
    const last = screen.findLastIndex(line => line.includes(to));
    const start = point(from, first, 1);
    const end = point(to, last, 96);
    await send(`\u001B[<0;${start}M\u001B[<32;${end}M\u001B[<0;${end}m`);
  },
}));

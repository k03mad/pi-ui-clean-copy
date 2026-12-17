const marker = '--reporter=list';
const shot = {cols: 89, rows: 27, marker, project: 'project'};

type Send = (input: string) => Promise<string[]>;

const select =
  (before: boolean) =>
  async (screen: string[], send: Send): Promise<void> => {
    const start = 'npm run test:e2e';
    const first = screen.findIndex(line => line.includes(start));
    const last = screen.findIndex(line => line.includes(marker));
    const x = screen[first]?.indexOf(start);
    const end = screen[last]?.indexOf(marker);

    if (x === undefined || end === undefined || last <= first) {
      throw new Error('Expected a wrapped command');
    }

    const target = `${end + marker.length};${last + 1}`;

    const editor = await send(
      `\u001B[<0;${x + 1};${first + 1}M\u001B[<32;${target}M\u001B[<0;${target}m`,
    );

    const pasted = editor
      .slice(-6)
      .filter(line => line.includes('--'))
      .join('\n');

    if (pasted.includes('│') !== before) {
      throw new Error(`Unexpected selection: ${pasted}`);
    }
  };

export default [
  {...shot, name: 'before', skipExtension: true, interact: select(true)},
  {...shot, name: 'after', interact: select(false)},
];

type Send = (input: string) => Promise<string[]>;

const select = async (screen: string[], send: Send): Promise<void> => {
  const point = (version: string): string => {
    const row = screen.findIndex(line => line.includes(version));
    const col = screen[row]?.indexOf(version);

    if (col === undefined || col < 0) {
      throw new Error(`Missing version: ${version}`);
    }

    return `${col + 1};${row + 1}`;
  };

  const start = point('2.14.3');
  const end = point('3.10.0');
  await send(`\u001B[<0;${start}M\u001B[<32;${end}M\u001B[<0;${end}m`);
};

export default [
  {
    marker: '~/project',
    project: 'project',
    interact: select,
  },
];

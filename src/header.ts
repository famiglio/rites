/**
 * @file The header of `rites` in a terminal: a candle, and the name at its
 * right.
 */

/**
 * The lines of the header: the candle, and the name in the Standard font of
 * figlet. It is text, so that the CLI does not need figlet.
 */
const LINES: readonly (readonly [candle: string, name: string])[] = [
  ['    ..', ''],
  [' . .  . .', '  ____  _ _'],
  [String.raw`. . /\ . .`, String.raw` |  _ \(_) |_ ___  ___`],
  [String.raw`. . \/. .`, String.raw` | |_) | | __/ _ \/ __|`],
  ['    ||', ' |  _ <| | ||  __/\\__ \\'],
  [' ___||__(~\\', String.raw` |_| \_\_|\__\___||___/`],
  [String.raw` \______/`, ''],
];

/**
 * Writes the header.
 *
 * @returns The header, without the spaces at the end of its lines.
 */
export function headerText(): string {
  const width = Math.max(...LINES.map(([candle]) => candle.length)) + 2;

  return LINES.map(([candle, name]) =>
    `${candle.padEnd(width)}${name}`.trimEnd(),
  ).join('\n');
}

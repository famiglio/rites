/**
 * @file Splits the lists of patterns of the command line.
 */

/**
 * Splits a comma-separated list of patterns. A comma inside braces (`{a,b}`)
 * or brackets (`[a,b]`) stays part of the pattern.
 *
 * @param value - The option value as given on the command line.
 * @returns The patterns, without empty entries.
 */
export function splitPatterns(value: string): string[] {
  const patterns: string[] = [];
  let current = '';
  let braces = 0;
  let brackets = 0;

  // Read one character at a time, and count the open braces and brackets: a
  // comma splits the list only outside them.
  for (const character of value) {
    if (character === '{') {
      braces += 1;
    } else if (character === '}' && braces > 0) {
      braces -= 1;
    } else if (character === '[') {
      brackets += 1;
    } else if (character === ']' && brackets > 0) {
      brackets -= 1;
    } else if (character === ',' && braces === 0 && brackets === 0) {
      if (current !== '') {
        patterns.push(current);
      }

      current = '';
      continue;
    }

    current += character;
  }

  // The last pattern has no comma after it.
  if (current !== '') {
    patterns.push(current);
  }

  return patterns;
}

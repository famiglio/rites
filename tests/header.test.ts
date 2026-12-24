/**
 * @file Tests of the text of the header.
 */

import { describe, expect, it } from 'vitest';

import { headerText } from '../src/header.js';

describe('headerText', () => {
  it('writes a candle, and Rites at its right', () => {
    expect(headerText()).toBe(
      [
        '    ..',
        ' . .  . .      ____  _ _',
        String.raw`. . /\ . .    |  _ \(_) |_ ___  ___`,
        String.raw`. . \/. .     | |_) | | __/ _ \/ __|`,
        String.raw`    ||        |  _ <| | ||  __/\__ \ `.trimEnd(),
        String.raw` ___||__(~\   |_| \_\_|\__\___||___/`,
        String.raw` \______/`,
      ].join('\n'),
    );
  });
});

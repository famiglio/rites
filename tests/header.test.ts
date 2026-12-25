/**
 * @file Tests of the text of the header.
 */

import { describe, expect, it } from 'vitest';

import { headerText } from '../src/output/header-text.js';

describe('headerText', () => {
  const lines = headerText().split('\n');

  it('has the lines of the candle and of the name', () => {
    expect(lines).toHaveLength(12);
  });

  it('fits in 80 columns, without blanks at the end of a line', () => {
    for (const line of lines) {
      expect(line.length).toBeLessThanOrEqual(80);
      // The blank braille character is not a space for JavaScript.
      expect(line).not.toMatch(/[\s\u{2800}]$/u);
    }
  });
});

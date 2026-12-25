/**
 * @file Finds the code blocks that repeat an asset.
 */

import { meaningfulLines } from './meaningful-lines.js';

/**
 * Number of lines in a row that make a code block a copy of an asset. A skill
 * can still show one or two lines, to explain how to change them.
 */
const COPIED_LINES = 3;

/**
 * Tells if a code block of a skill repeats a part of an asset.
 *
 * @param block - The text of the code block.
 * @param asset - The text of the asset.
 * @returns `true` when some lines in a row are the same.
 */
export function isCopy(block: string, asset: string): boolean {
  const lines = meaningfulLines(block);
  const assetLines = meaningfulLines(asset);
  const assetText = `\n${assetLines.join('\n')}\n`;
  // A short asset, such as a tsconfig.json, is copied when all of it is there.
  const size = Math.min(COPIED_LINES, assetLines.length);
  if (size === 0) {
    return false;
  }
  return lines.some((_line, index) => {
    const part = lines.slice(index, index + size);
    return part.length === size && assetText.includes(`\n${part.join('\n')}\n`);
  });
}

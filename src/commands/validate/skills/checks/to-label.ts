/**
 * @file Compares the labels of links as Markdown does.
 */

/**
 * Writes the label of a link in one form: Markdown ignores its case and spaces.
 *
 * @param label - The label, without its brackets.
 * @returns The label to compare.
 */
export function toLabel(label: string): string {
  return label.trim().replaceAll(/\s+/gu, ' ').toLowerCase();
}

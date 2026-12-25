/**
 * @file Puts an emoji before a message.
 */

/**
 * Puts an emoji before a message, after the empty lines at its start.
 *
 * @param emoji - The emoji, which says what kind of message it is.
 * @param message - The text to print.
 * @returns The message with its emoji.
 */
export function addEmoji(emoji: string, message: string): string {
  const text = message.replace(/^\n+/u, '');
  const emptyLines = message.slice(0, message.length - text.length);

  return `${emptyLines}${emoji} ${text}`;
}

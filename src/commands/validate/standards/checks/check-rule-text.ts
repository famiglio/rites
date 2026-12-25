/**
 * @file The check of the text of one rule.
 */

/**
 * Checks the text of one rule.
 *
 * @param lines - Its lines, after the heading.
 * @returns What is wrong.
 */
export function checkRuleText(lines: readonly string[]): string[] {
  const messages: string[] = [];
  const text = lines.join('\n');

  // The words that make it a rule.
  if (!/\*\*must(?: not)?\*\*/u.test(text)) {
    messages.push('Say what the rule asks with **must** or **must not**.');
  }
  if (/\*\*(?:may|should)(?: not)?\*\*/u.test(text)) {
    messages.push('Use only **must** and **must not**. Leave advice out.');
  }

  // The reason and the examples, which must be there and in this order.
  const parts = [
    { name: '"**Why:**" and the reason', pattern: /^\*\*Why:\*\* \S/u },
    { name: 'a good example, after "Good:"', pattern: /^Good\b.*:/u },
    { name: 'a bad example, after "Bad:"', pattern: /^Bad\b.*:/u },
  ].map(({ name, pattern }) => ({
    index: lines.findIndex((line) => pattern.test(line)),
    name,
  }));
  const missing = parts.filter(({ index }) => index === -1);
  for (const { name } of missing) messages.push(`Add ${name}.`);
  const isSorted = parts.every(
    ({ index }, position) => index >= (parts[position - 1]?.index ?? -1),
  );
  if (!isSorted && missing.length === 0) {
    messages.push(
      'Put the reason first, then the good example, then the bad one.',
    );
  }
  return messages;
}

/**
 * @file Tests that the skills in `skills/` match the commands: each command
 * has a skill, and the references of the skill name each of its options.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { CONFIG_COMMANDS } from '../src/commands/validate/config/config-commands.js';
import { main } from '../src/main.js';

const root = path.join(import.meta.dirname, '..');
const COMMANDS = [
  'release',
  'sync',
  'sync version node',
  'sync version plugin',
  'sync version pnpm',
  ...Array.from(CONFIG_COMMANDS.keys(), (tool) => `validate config ${tool}`),
  'validate configs',
  'validate skill-assets',
  'validate skills',
  'validate standards',
];

describe('skills', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(COMMANDS)('names each option of rites %s', async (command) => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    await main([...command.split(' '), '--help']);
    const help = String(log.mock.calls.at(-1)?.[0]);
    const options = Array.from(
      help.matchAll(/^ +(?:-\w, )?(--[\w-]+)/gmu),
      ([, option = '']) => option,
    );

    const folder = path.join(
      root,
      'skills',
      `rites-${command.replaceAll(' ', '-')}`,
      'references',
    );
    const references = readdirSync(folder)
      .map((file) => readFileSync(path.join(folder, file), 'utf8'))
      .join('\n');

    expect(help).toContain(`Usage: rites ${command}`);
    expect(options).toContain('--help');
    expect(options.filter((option) => !references.includes(option))).toEqual(
      [],
    );
  });

  it('has a guide for people for each command too', () => {
    const missing = COMMANDS.map((command) => command.replaceAll(' ', '-'))
      .map((name) => path.join(root, 'docs', 'rites', `${name}.md`))
      .filter((file) => !existsSync(file));

    expect(missing).toEqual([]);
  });
});

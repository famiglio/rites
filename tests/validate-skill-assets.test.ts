/**
 * @file Tests the `rites validate skill-assets` command, with packages in a
 * temporary folder.
 */

import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { runValidateSkillAssets } from '../src/commands/validate/skill-assets/index.js';

const CONFIG = [
  "import { config } from '@acme/tool';",
  '',
  'export default {',
  '  ...config,',
  '  strict: true,',
  '};',
  '',
].join('\n');

const SKILL = [
  '1. Copy the files:',
  '',
  '   ```sh',
  '   cp -n node_modules/@acme/tool/assets/tool.config.mjs tool.config.mjs',
  '   cp -n node_modules/@acme/tool/assets/.config/tool.yaml .config/tool.yaml',
  '   ```',
  '',
].join('\n');

const originalCwd = process.cwd();

/**
 * Runs the command, and reads the problems that it prints.
 *
 * @param args - The arguments of the command line.
 * @returns The problems, without the emoji of the output.
 */
function check(...args: string[]): string[] {
  vi.mocked(console.error).mockClear();
  const code = runValidateSkillAssets(args);
  const problems = vi
    .mocked(console.error)
    .mock.calls.map(([line]) => String(line));
  expect(code).toBe(problems.length === 0 ? 0 : 1);

  return problems;
}

describe('validate-skill-assets', () => {
  let project: string;
  let root: string;

  /**
   * Writes a file of the example package.
   *
   * @param file - The path in the package.
   * @param text - The content.
   */
  function write(file: string, text: string): void {
    const target = path.join(root, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, text);
  }

  beforeEach(() => {
    const prefix = path.join(tmpdir(), 'validate-skill-assets-');
    project = realpathSync(mkdtempSync(prefix));
    root = path.join(project, 'packages', 'tool');
    mkdirSync(root, { recursive: true });
    process.chdir(project);
    write(
      'package.json',
      JSON.stringify({ name: '@acme/tool', files: ['assets/**'] }),
    );
    write('assets/tool.config.mjs', CONFIG);
    write('assets/.config/tool.yaml', 'strict: true\n');
    write('skills/configure-tool/SKILL.md', SKILL);
    vi.spyOn(console, 'log').mockReturnValue();
    vi.spyOn(console, 'error').mockReturnValue();
    vi.spyOn(console, 'warn').mockReturnValue();
  });

  afterEach(() => {
    process.chdir(originalCwd);
    vi.restoreAllMocks();
    rmSync(project, { recursive: true });
  });

  it('accepts a skill that copies every asset', () => {
    expect(check()).toEqual([]);
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining('Every skill agrees with the assets'),
    );
  });

  it('accepts an empty asset, such as a dictionary without words', () => {
    write('assets/.config/tool.yaml', '');

    expect(check()).toEqual([]);
  });

  it('accepts a package without assets', () => {
    rmSync(path.join(root, 'assets'), { recursive: true });
    write('package.json', JSON.stringify({ name: '@acme/tool' }));
    write('skills/configure-tool/SKILL.md', 'Import the package.\n');

    expect(check()).toEqual([]);
  });

  it('reports an asset that the skill does not use', () => {
    write('assets/other.config.mjs', 'export {};\n');
    // The name alone is not enough: the skill must copy it from the package.
    write(
      'skills/configure-tool/SKILL.md',
      `${SKILL}\nWrite other.config.mjs.\n`,
    );

    expect(check()).toEqual([
      expect.stringContaining('does not use assets/other.config.mjs'),
    ]);
    expect(check()[0]).toContain('packages/tool: The skill does not use');
  });

  it('reports a file that the skill copies and the package does not have', () => {
    rmSync(path.join(root, 'assets/.config/tool.yaml'));

    expect(check()).toEqual([
      expect.stringContaining('uses assets/.config/tool.yaml, which does not'),
    ]);
  });

  it('reports a code block with the text of an asset', () => {
    const block = CONFIG.trimEnd().replaceAll(/^/gm, ' '.repeat(3));
    write(
      'skills/configure-tool/SKILL.md',
      `${SKILL}\n   \`\`\`js\n${block}\n   \`\`\`\n`,
    );

    expect(check()).toEqual([
      expect.stringContaining('repeats the text of assets/tool.config.mjs'),
    ]);
  });

  it('reports a code block with the whole text of a short asset', () => {
    write(
      'skills/configure-tool/SKILL.md',
      `${SKILL}\n   \`\`\`yaml\n   strict: true\n   \`\`\`\n`,
    );

    expect(check()).toEqual([
      expect.stringContaining('repeats the text of assets/.config/tool.yaml'),
    ]);
  });

  it('accepts a short example of a change to an asset', () => {
    write(
      'skills/configure-tool/SKILL.md',
      `${SKILL}\n   \`\`\`js\n   export default {\n     ...config,\n     strict: false,\n   };\n   \`\`\`\n`,
    );

    expect(check()).toEqual([]);
  });

  it('reports assets that the package does not publish', () => {
    write(
      'package.json',
      JSON.stringify({ name: '@acme/tool', files: ['dist/**'] }),
    );

    expect(check()).toEqual([
      expect.stringContaining('does not publish assets/**'),
    ]);
  });

  it.each([[undefined], [['assets']], [['./assets/']], [['assets/**/*']]])(
    'accepts %j as the files that the package publishes',
    (files) => {
      write('package.json', JSON.stringify({ name: '@acme/tool', files }));

      expect(check()).toEqual([]);
    },
  );

  it('reads files with the line ends of Windows', () => {
    const block = CONFIG.trimEnd();
    write(
      'skills/configure-tool/SKILL.md',
      `${SKILL}\n\`\`\`js\n${block}\n\`\`\`\n`.replaceAll('\n', '\r\n'),
    );

    expect(check()).toEqual([
      expect.stringContaining('repeats the text of assets/tool.config.mjs'),
    ]);
  });

  it('skips a package without a skill, which can keep images in assets', () => {
    rmSync(path.join(root, 'skills'), { recursive: true });

    expect(check()).toEqual([]);
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('nothing to check'),
    );
  });

  it('checks the current folder without a packages folder', () => {
    process.chdir(root);
    write('assets/other.config.mjs', 'export {};\n');

    expect(check()).toEqual([expect.stringContaining('.: The skill does not')]);
  });

  it('checks only the given folders and globs', () => {
    write('assets/other.config.mjs', 'export {};\n');
    write('../good/package.json', JSON.stringify({ name: 'good' }));
    write('../good/skills/use-good/SKILL.md', 'Import the package.\n');

    expect(check('packages/good')).toEqual([]);
    expect(check('packages/t*')).toHaveLength(1);
  });

  it('refuses a location without packages, and an unknown flag', () => {
    expect(() => check('skills')).toThrow('No package found in "skills"');
    expect(() => check('--fix')).toThrow('--fix');
  });

  it.each([
    ['{', 'is not valid JSON'],
    ['null', 'has no "name"'],
    ['{"name":"tool","files":"assets"}', 'must be a list'],
  ])('refuses the manifest %s', (text, message) => {
    write('package.json', text);

    expect(() => check()).toThrow(message);
  });

  it('refuses a package outside the current folder', () => {
    const outside = mkdtempSync(path.join(tmpdir(), 'outside-'));
    symlinkSync(outside, path.join(project, 'packages', 'link'));

    try {
      expect(() => check()).toThrow('must stay inside the current folder');
      expect(() => check('..')).toThrow('must stay inside the current folder');
    } finally {
      rmSync(outside, { recursive: true });
    }
  });
});

/**
 * @file Tests the `rites validate config renovate` command, with fake pnpm, npx,
 * npm and renovate-config-validator commands in a temporary folder, so that nothing
 * is downloaded.
 */

import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { RENOVATE_FILES } from '../src/commands/validate/config/renovate/renovate-files.js';

const cli = path.join(import.meta.dirname, '..', 'src', 'index.ts');
const tsxLoader = import.meta.resolve('tsx');
const configContent = "{ extends: ['config:recommended'] }\n";
const validatorCall = 'ran renovate-config-validator --strict --no-global';
const pnpmCall =
  'ran pnpm --allow-build=core-js-pure --allow-build=dtrace-provider --allow-build=protobufjs --allow-build=re2 dlx --package renovate renovate-config-validator --strict --no-global';
const npxCall =
  'ran npx --yes --allow-scripts=core-js-pure --allow-scripts=dtrace-provider --allow-scripts=protobufjs --allow-scripts=re2 --min-release-age=1 --package renovate@latest renovate-config-validator --strict --no-global';

describe('validate-config-renovate', () => {
  let tempDir: string;
  let root: string;
  let binDir: string;

  beforeEach(() => {
    const created = mkdtempSync(
      path.join(tmpdir(), 'validate-config-renovate-'),
    );
    tempDir = realpathSync(created);
    root = path.join(tempDir, 'project');
    binDir = path.join(tempDir, 'bin');
    mkdirSync(root);
    mkdirSync(binDir);
  });

  afterEach(() => {
    rmSync(tempDir, { force: true, recursive: true });
  });

  /**
   * Installs the Windows version of a fake command. As in the commands that npm
   * installs, the `.cmd` file starts Node.js, which removes the quotes around
   * the arguments.
   *
   * @param name - The name of the command.
   * @param code - The JavaScript to run, with the arguments in `args`.
   */
  const installFakeCmd = (name: string, code: string): void => {
    writeFileSync(
      path.join(binDir, `${name}.mjs`),
      `const args = process.argv.slice(2);\n${code}\n`,
    );
    // PATH has only the fake commands, so this needs the whole path of Node.js.
    writeFileSync(
      path.join(binDir, `${name}.cmd`),
      `@"${process.execPath}" "%~dp0${name}.mjs" %*\r\n`,
    );
  };

  /**
   * Installs a fake command that prints its name and arguments.
   *
   * @param name - The name of the command.
   * @param exitCode - The exit code the fake command returns.
   */
  const installFake = (name: string, exitCode = 0): void => {
    writeFileSync(
      path.join(binDir, name),
      `#!/bin/sh\necho "ran ${name} $*"\nexit ${exitCode}\n`,
      { mode: 0o755 },
    );
    installFakeCmd(
      name,
      `console.log(['ran ${name}', ...args].join(' '));\nprocess.exitCode = ${exitCode};`,
    );
  };

  /**
   * Installs a fake validator that prints its version, its arguments and its
   * `RENOVATE_CONFIG_FILE`, and a fake `npm` that prints the latest version.
   *
   * @param installed - The version of the validator.
   * @param latest - The latest version, or an error of `npm`.
   */
  const installVersions = (installed: string, latest: string): void => {
    writeFileSync(
      path.join(binDir, 'renovate-config-validator'),
      `#!/bin/sh\nif [ "$1" = --version ]; then echo ${installed}; exit; fi\necho "ran renovate-config-validator $*"\necho "settings: $RENOVATE_CONFIG_FILE"\n`,
      { mode: 0o755 },
    );
    installFakeCmd(
      'renovate-config-validator',
      `if (args[0] === '--version') {
  console.log('${installed}');
} else {
  console.log(['ran renovate-config-validator', ...args].join(' '));
  console.log('settings: ' + (process.env.RENOVATE_CONFIG_FILE ?? ''));
}`,
    );
    writeFileSync(path.join(binDir, 'npm'), `#!/bin/sh\necho "${latest}"\n`, {
      mode: 0o755,
    });
    writeFileSync(path.join(binDir, 'npm.cmd'), `@echo ${latest}\r\n`);
  };

  /**
   * Writes a file of the project, with its folders.
   *
   * @param file - The path in the project.
   * @param content - What to write.
   */
  const writeProjectFile = (file: string, content = configContent): void => {
    const target = path.join(root, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content);
  };

  /**
   * Runs the command in `root`. PATH has only the fake commands, so a real
   * validator of this computer never runs.
   *
   * @param args - The command-line arguments.
   * @param options - What else to set.
   * @param options.env - More environment variables.
   * @returns The spawn result.
   */
  const runCli = (
    args: readonly string[],
    { env = {} }: { readonly env?: NodeJS.ProcessEnv } = {},
  ): SpawnSyncReturns<string> =>
    spawnSync(
      process.execPath,
      ['--import', tsxLoader, cli, 'validate', 'config', 'renovate', ...args],
      {
        cwd: root,
        encoding: 'utf8',
        env: { ...process.env, PATH: binDir, ...env },
      },
    );

  it.each(RENOVATE_FILES)('finds %s, and leaves it unchanged', (file) => {
    writeProjectFile(file);
    installFake('renovate-config-validator');

    const { status, stdout } = runCli([]);

    expect(status).toBe(0);
    expect(stdout.trim()).toBe(`${validatorCall} ${file}`);
    expect(readFileSync(path.join(root, file), 'utf8')).toBe(configContent);
  });

  it('checks only the first file, as Renovate does', () => {
    writeProjectFile('.renovaterc');
    writeProjectFile('renovate.json');
    writeProjectFile('package.json', '{ "renovate": {} }');
    installFake('renovate-config-validator');

    expect(runCli([]).stdout.trim()).toBe(`${validatorCall} renovate.json`);
  });

  it.each(['renovate', 'renovate-config'])(
    'passes no path when the configuration is in the %s field of package.json',
    (field) => {
      writeProjectFile('package.json', JSON.stringify({ [field]: {} }));
      installFake('renovate-config-validator');

      const { status, stdout } = runCli([]);

      expect(status).toBe(0);
      expect(stdout.trim()).toBe(validatorCall);
    },
  );

  it('checks the given file instead of the one it finds', () => {
    writeProjectFile('renovate.json');
    writeProjectFile('default.json');
    installFake('renovate-config-validator');

    expect(runCli(['default.json']).stdout.trim()).toBe(
      `${validatorCall} default.json`,
    );
  });

  it('warns and exits with 0 when there is no configuration', () => {
    writeProjectFile('package.json', '{ "name": "app" }');

    const { status, stderr, stdout } = runCli([]);

    expect(status).toBe(0);
    expect(stderr).toContain('No Renovate configuration found');
    expect(stdout).toBe('');
  });

  it('refuses a package.json that is not valid JSON', () => {
    writeProjectFile('package.json', '{');

    const { status, stderr } = runCli([]);

    expect(status).toBe(1);
    expect(stderr).toContain('Could not read package.json');
  });

  it('checks package.json when it is the given file', () => {
    writeProjectFile('renovate.json');
    writeProjectFile('package.json', '{ "renovate": {} }');
    installFake('renovate-config-validator');

    const { status, stdout } = runCli(['package.json']);

    expect(status).toBe(0);
    expect(stdout.trim()).toBe(validatorCall);
  });

  it('refuses a given package.json without a Renovate configuration', () => {
    writeProjectFile('package.json', '{ "name": "app" }');
    installFake('renovate-config-validator');

    const { status, stderr } = runCli(['package.json']);

    expect(status).toBe(1);
    expect(stderr).toContain('package.json has no "renovate"');
  });

  it('keeps an unrelated config.js out of the check of package.json', () => {
    writeProjectFile('package.json', '{ "renovate": {} }');
    installVersions('45.0.0', '45.0.0');

    const settings = /settings: (.+)/u.exec(runCli([]).stdout)?.[1]?.trim();

    expect(settings).toMatch(/rites-renovate-.+config\.json$/u);
    expect(existsSync(settings ?? '')).toBe(false);
  });

  it('keeps the RENOVATE_CONFIG_FILE of the person', () => {
    writeProjectFile('package.json', '{ "renovate": {} }');
    installVersions('45.0.0', '45.0.0');

    const { stdout } = runCli([], {
      env: { RENOVATE_CONFIG_FILE: 'server.json' },
    });

    expect(stdout).toContain('settings: server.json');
  });

  it('warns when the installed validator is of an older major', () => {
    writeProjectFile('renovate.json');
    installVersions('44.9.0', '45.1.0');

    const { status, stderr, stdout } = runCli([]);

    expect(status).toBe(0);
    expect(stderr).toContain('outdated: 44.9.0 -> 45.1.0');
    expect(stdout).toContain(`${validatorCall} renovate.json`);
  });

  it.each([
    ['45.0.0', '45.1.0'],
    ['100.0.0', '99.0.0'],
  ])('does not warn with %s when the latest is %s', (installed, latest) => {
    writeProjectFile('renovate.json');
    installVersions(installed, latest);

    expect(runCli([]).stderr).toBe('');
  });

  it('still checks when it cannot read the latest version', () => {
    writeProjectFile('renovate.json');
    installVersions('45.0.0', 'npm error network');

    const { status, stderr, stdout } = runCli([]);

    expect(status).toBe(0);
    expect(stderr).toContain('Could not check whether');
    expect(stdout).toContain(`${validatorCall} renovate.json`);
  });

  it('prefers the installed validator to pnpm and npx', () => {
    writeProjectFile('renovate.json');
    installFake('renovate-config-validator');
    installFake('pnpm');
    installFake('npx');

    expect(runCli([]).stdout.trim()).toBe(`${validatorCall} renovate.json`);
  });

  it('downloads the validator with pnpm when it is not installed', () => {
    writeProjectFile('renovate.json');
    installFake('pnpm');
    installFake('npx');

    const { status, stdout } = runCli([]);

    expect(status).toBe(0);
    expect(stdout.trim()).toBe(`${pnpmCall} renovate.json`);
  });

  it('downloads the validator with npx when pnpm is not installed either', () => {
    writeProjectFile('renovate.json');
    installFake('npx');

    const { status, stdout } = runCli([]);

    expect(status).toBe(0);
    expect(stdout.trim()).toBe(`${npxCall} renovate.json`);
  });

  it('says what to install when every command is missing', () => {
    writeProjectFile('renovate.json');

    const { status, stderr } = runCli([]);

    expect(status).toBe(1);
    expect(stderr).toMatch(/^❌ rites: The command "npx" is not installed/u);
    expect(stderr).toContain('the package "renovate"');
  });

  it('returns the exit code of the validator, and says what to do', () => {
    writeProjectFile('renovate.json');
    installFake('renovate-config-validator', 3);

    const { status, stderr } = runCli([]);

    expect(status).toBe(3);
    expect(stderr).toContain('The Renovate configuration is not valid');
  });

  it.each([
    [['missing.json'], '"missing.json" is not a file that exists.'],
    [[''], '"" is not a file that exists.'],
    [['../outside.json'], 'must stay inside the current folder'],
    [['a.json', 'b.json'], 'Pass at most one configuration file to validate.'],
    [['--fix'], '--fix'],
  ])('refuses the arguments %j without running anything', (args, message) => {
    installFake('renovate-config-validator');

    const { status, stderr, stdout } = runCli(args);

    expect(status).toBe(1);
    expect(stderr).toContain(message);
    expect(stdout).not.toContain('ran ');
  });

  it('prints the help without needing any command', () => {
    const { status, stdout } = runCli(['--help']);

    expect(status).toBe(0);
    expect(stdout).toContain('Usage: rites validate config renovate');
  });
});

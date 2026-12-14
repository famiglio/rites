/**
 * @file Runs `gh`, `git`, `coderabbit` and `pnpm` without a shell, with an array of
 * arguments (IV-7), so that the commands work on Linux, macOS and Windows,
 * and checks that they are installed before a command uses them.
 */

import { spawnSync } from 'node:child_process';

/**
 * Runs a program with arguments and an optional standard input, and returns
 * its standard output without the final line break.
 */
export type Runner = (args: readonly string[], input?: string) => string;

/**
 * The programs that `rites` runs.
 */
export type Program = 'coderabbit' | 'gh' | 'git' | 'pnpm';

/**
 * How to install each program, for the error when it cannot run.
 */
const INSTALL_HINTS: Readonly<Record<Program, string>> = {
  coderabbit: 'Install the CodeRabbit CLI from https://docs.coderabbit.ai/cli.',
  gh: 'Install the GitHub CLI from https://cli.github.com.',
  git: 'Install Git.',
  pnpm: 'Install pnpm from https://pnpm.io/installation.',
};

/**
 * Runs a program and returns its standard output.
 *
 * @param program - The program to run.
 * @param args - Its arguments.
 * @param options - How to run it.
 * @param options.cwd - The folder to run it in.
 * @param options.input - The text for its standard input, such as a JSON
 * body.
 * @returns The standard output, trimmed.
 * @throws {Error} When the program cannot start, or exits with a code other
 * than 0. The message is the program's standard error.
 */
export function runProgram(
  program: Program,
  args: readonly string[],
  options: { cwd?: string; input?: string } = {},
): string {
  const result = spawnSync(program, args, {
    encoding: 'utf8',
    ...(options.cwd !== undefined && { cwd: options.cwd }),
    ...(options.input !== undefined && { input: options.input }),
  });

  if (result.error !== undefined) {
    throw new Error(`Cannot run ${program}. ${INSTALL_HINTS[program]}`, {
      cause: result.error,
    });
  }

  if (result.status !== 0) {
    const stderr = result.stderr.trim();

    throw new Error(
      stderr === '' ? `${program} ${args.join(' ')} failed.` : stderr,
    );
  }

  // Remove only the final line break: a path can start or end with a space.
  return result.stdout.replace(/\r?\n$/u, '');
}

/**
 * Runs a program with its output shown in the terminal, such as a validator
 * that prints its own report.
 *
 * @param program - The program to run.
 * @param args - Its arguments.
 * @param cwd - The folder to run it in.
 * @returns Its exit code, or 1 when a signal stopped it.
 * @throws {Error} When the program cannot start.
 */
export function runProgramInTerminal(
  program: Program,
  args: readonly string[],
  cwd: string,
): number {
  const result = spawnSync(program, args, { cwd, stdio: 'inherit' });

  if (result.error !== undefined) {
    throw new Error(`Cannot run ${program}. ${INSTALL_HINTS[program]}`, {
      cause: result.error,
    });
  }

  return result.status ?? 1;
}

/**
 * Creates a runner of a program in a folder.
 *
 * @param program - The program to run.
 * @param cwd - The folder to run it in.
 * @returns A function that runs the program in that folder.
 */
export function createRunner(program: Program, cwd: string): Runner {
  return (args, input) =>
    runProgram(program, args, {
      cwd,
      ...(input !== undefined && { input }),
    });
}

/**
 * Tells whether a program is installed, by running it with `--version`.
 *
 * @param program - The program to look for.
 * @returns `true` when the program starts, and `false` when it is not found.
 * @throws {Error} When the program is found but cannot start, such as when it
 * is not executable.
 */
export function isInstalled(program: Program): boolean {
  const { error } = spawnSync(program, ['--version'], { stdio: 'ignore' });

  if (error === undefined) {
    return true;
  }

  if ('code' in error && error.code === 'ENOENT') {
    return false;
  }

  throw new Error(`Cannot start ${program}: ${error.message}`, {
    cause: error,
  });
}

/**
 * Checks that the programs a command needs are installed, before it starts.
 *
 * @param command - The command that needs them, such as `settings ruleset`.
 * @param programs - The programs it needs.
 * @param isAvailable - Tells whether a program is installed.
 * @throws {Error} When a program is missing. The message names every missing
 * program and how to install it.
 */
export function assertInstalled(
  command: string,
  programs: readonly Program[],
  isAvailable: (program: Program) => boolean = isInstalled,
): void {
  const missing = programs.filter((program) => !isAvailable(program));

  if (missing.length > 0) {
    throw new Error(
      [
        `${command} needs ${missing.join(' and ')}, which ${missing.length === 1 ? 'is' : 'are'} not installed. Install ${missing.length === 1 ? 'it' : 'them'} first:`,
        ...missing.map((program) => `  ${program}: ${INSTALL_HINTS[program]}`),
      ].join('\n'),
    );
  }
}

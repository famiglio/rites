/**
 * @file Says how to start a command of another program, so that it works on
 * Windows too. There, npm and pnpm install commands as `.cmd` files, which
 * only a shell can start.
 */

/**
 * What to give to `spawnSync` or `execFileSync`.
 */
export interface CommandCall {
  readonly args: string[];
  readonly file: string;
  /**
   * Whether a shell starts the command.
   */
  readonly shell: boolean;
}

/**
 * Prepares the call of a command. With a shell, a missing command gives no
 * `ENOENT` error: check it first with `requireCommand`.
 *
 * @param command - The name of the command, such as `pnpm`.
 * @param args - Its arguments. They can have only letters, numbers and
 * `. _ : = @ / -`, because a shell gives a meaning to other characters.
 * @param platform - The system that runs the script.
 * @returns The file and the arguments to start.
 */
export function commandCall(
  command: string,
  args: readonly string[],
  platform: NodeJS.Platform = process.platform,
): CommandCall {
  const unsafe = [command, ...args].find((text) => !/^[\w.:=@/-]+$/.test(text));
  if (unsafe !== undefined) {
    throw new Error(
      `Cannot run ${command}: "${unsafe}" is not safe in a shell.`,
    );
  }
  // Node.js warns about arguments next to a shell, because it only joins them.
  return platform === 'win32'
    ? { args: [], file: [command, ...args].join(' '), shell: true }
    : { args: [...args], file: command, shell: false };
}

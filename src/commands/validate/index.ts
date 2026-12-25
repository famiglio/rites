/**
 * @file The `rites validate` command: checks the configuration files, the agent
 * skills and the standards of the project.
 */

import { print } from '../../output/print.js';
import { printError } from '../../output/print-error.js';
import { runValidateConfig } from './config/index.js';
import { runValidateConfigs } from './configs/index.js';
import { runValidateSkillAssets } from './skill-assets/index.js';
import { runValidateSkills } from './skills/index.js';
import { runValidateStandards } from './standards/index.js';
import { VALIDATE_HELP } from './validate-help.js';

/**
 * Runs the `validate` command with its arguments.
 *
 * @param args - The arguments after `rites validate`.
 * @returns The exit code.
 */
export async function runValidate(args: readonly string[]): Promise<number> {
  const [command, ...rest] = args;

  if (command === undefined || ['--help', '-h'].includes(command)) {
    print(VALIDATE_HELP);

    return 0;
  }

  if (command === 'config') {
    return runValidateConfig(rest);
  }

  if (command === 'configs') {
    return runValidateConfigs(rest);
  }

  if (command === 'skill-assets') {
    return runValidateSkillAssets(rest);
  }

  if (command === 'skills') {
    return runValidateSkills(rest);
  }

  if (command === 'standards') {
    return runValidateStandards(rest);
  }

  printError(
    `rites validate: unknown command "${command}". Run "rites validate --help".`,
  );

  return 1;
}

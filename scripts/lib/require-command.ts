/**
 * @file Re-exports the require-command helper from `src/lib` for the scripts
 * that still live in `scripts/`.
 */

export {
  type CommandHelp,
  hasCommand,
  requireCommand,
} from '../../src/lib/require-command.ts';

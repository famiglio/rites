/**
 * @file Re-exports the safe-path helper from `src/lib` for the scripts that
 * still live in `scripts/`.
 */

export {
  isInside,
  readInsideCwd,
  resolveInsideCwd,
} from '../../src/lib/safe-path.ts';

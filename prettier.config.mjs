/**
 * @file Prettier configuration for this project.
 * @see {@link https://prettier.io/docs/configuration | Prettier config documentation}
 */

import spellbook, {
  mergeConfigs,
  // overrides,
  // plugins,
} from '@famiglio/prettier-config';

/**
 * @type {import('prettier').Config}
 */
export default mergeConfigs(spellbook, {
  // plugins: [plugins.astro],
  // overrides: [overrides.astro],
});

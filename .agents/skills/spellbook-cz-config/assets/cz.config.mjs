/**
 * @file czg commit prompt configuration for this project.
 * @see {@link https://cz-git.qbb.sh/config/ | czg cli config documentation}
 */

import { definePrompt } from 'czg';
import { config } from '@famiglio/cz-config';

/**
 * @type {import('czg').CommitizenGitOptions}
 */
export default definePrompt({
  ...config,
  // useEmoji: true,
});

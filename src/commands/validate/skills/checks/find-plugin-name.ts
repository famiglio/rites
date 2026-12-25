/**
 * @file Finds the plugin that a skill belongs to.
 */

import { existsSync, realpathSync } from 'node:fs';
import path from 'node:path';

import { readInsideCwd } from '../../../../lib/safe-path/read-inside-cwd.js';
import { resolveInsideCwd } from '../../../../lib/safe-path/resolve-inside-cwd.js';

const PLUGIN_MANIFESTS = ['.claude-plugin/plugin.json', 'plugin.json'] as const;

/**
 * Finds the name of the plugin that holds a skill inside the current folder.
 *
 * @param folder - The folder of the skill.
 * @returns The name in the nearest plugin manifest inside the current folder.
 */
export function findPluginName(folder: string): string | undefined {
  const base = realpathSync(process.cwd());
  const start = resolveInsideCwd(folder);

  // Go up from the skill, and stop at the top of the project.
  for (let current = start; ; current = path.dirname(current)) {
    for (const manifest of PLUGIN_MANIFESTS) {
      const file = path.join(current, manifest);
      if (!existsSync(file)) continue;
      // The type of the name stays unknown until the check below.
      const { name } = JSON.parse(readInsideCwd(file)) as {
        name?: unknown;
      };
      return typeof name === 'string' ? name : undefined;
    }
    const isTop =
      current === base ||
      existsSync(path.join(current, '.git')) ||
      current === path.dirname(current);
    if (isTop) return undefined;
  }
}

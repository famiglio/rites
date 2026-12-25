/**
 * @file Looks for a plugin manifest. Each path is a literal, so that no other
 * file is ever touched.
 */

import { existsSync } from 'node:fs';

import type { ManifestFile } from './manifests.js';

/**
 * Says whether a supported plugin manifest exists in the current folder.
 *
 * @param file - The manifest to check.
 * @returns Whether the file exists.
 */
export function hasManifest(file: ManifestFile): boolean {
  switch (file) {
    case '.antigravity-plugin/plugin.json': {
      return existsSync('.antigravity-plugin/plugin.json');
    }
    case '.claude-plugin/plugin.json': {
      return existsSync('.claude-plugin/plugin.json');
    }
    case 'plugin.json': {
      return existsSync('plugin.json');
    }
  }
}

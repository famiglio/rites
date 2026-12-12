#!/usr/bin/env node

/**
 * @file Sets up `@famiglio/git-config` for the current user or for the current project.
 *
 * Global mode changes the user's global Git configuration (`include.path`,
 * `core.attributesFile`, `core.excludesFile`) and can create `~/.gitconfig.local`.
 * Project mode writes `.gitconfig`, `.gitattributes` and `.gitignore` to the
 * repository root and adds an include to the repository's local Git configuration.
 *
 * Run with: node path/to/spellbook-git-config/scripts/add-git-config.mjs [--mode global|project] [--force] [--copy]
 */
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  lstatSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));

/**
The package in a spellbook checkout, used when the skill runs from there.
*/
const CHECKOUT_PKG_ROOT = path.resolve(
  SCRIPT_DIR,
  '..',
  '..',
  '..',
  'packages',
  'git-config',
);

/**
The path of the package inside a project's `node_modules`.
*/
const PKG_SUBPATH = path.join('node_modules', '@famiglio', 'git-config');

/**
Files that Git reads from the worktree, so they must be real files.
*/
const COPIED_FILES = ['.gitattributes', '.gitignore'];

/**
Include path of the project `.gitconfig`, relative to the `.git/config` that holds it.
*/
const PROJECT_INCLUDE = '../.gitconfig';

/**
 * Platform-specific config file for each Node.js `process.platform` value.
 * Selected at setup time so it applies in every repository, wherever it is checked out.
 */
const PLATFORM_FILES = {
  darwin: '.gitconfig-macos',
  linux: '.gitconfig-linux',
  win32: '.gitconfig-windows',
};

const LOCAL_OVERRIDES = `# Local Git overrides, loaded last: they override every other setting.
# Uncomment and fill in what you need.

# [user]
#   name = Your Name
#   email = you@example.com

# [commit]
#   gpgsign = true
#   gpgformat = ssh
`;

/**
 * Runs a command and returns its trimmed stdout.
 * @param {string} command - Command to run
 * @param {string[]} args - Arguments for the command
 * @param {string} [cwd] - Working directory
 * @returns {string} Trimmed stdout
 */
function run(command, args, cwd = process.cwd()) {
  return execFileSync(command, args, {
    cwd,
    encoding: 'utf8',
    stdio: 'pipe',
  }).trim();
}

/**
 * Runs `git config`, and returns `null` when the key or value is not set.
 * Git exits with 1 when `--get` finds nothing and with 5 when `--unset` finds nothing.
 * @param {string[]} args - Arguments after `git config`
 * @param {string} [cwd] - Working directory
 * @returns {string | null} Trimmed stdout, or null when nothing matched
 */
function gitConfig(args, cwd) {
  try {
    return run('git', ['config', ...args], cwd);
  } catch (error) {
    if (error?.status === 1 || error?.status === 5) return null;
    throw error;
  }
}

/**
 * Finds the package for global mode: the global pnpm install, or the spellbook checkout.
 * @returns {string | null} Package root path, or null if not found
 */
function findGlobalPackageRoot() {
  let globalRoot = null;
  try {
    globalRoot = run('pnpm', ['root', '--global']);
  } catch (error) {
    // pnpm may be missing or have no global folder: fall back to the checkout below.
    console.warn(`⚠ Could not run pnpm root --global: ${error.message}`);
  }
  if (globalRoot !== null) {
    const candidate = path.join(globalRoot, '@famiglio', 'git-config');
    if (existsSync(candidate)) return candidate;
  }
  return existsSync(CHECKOUT_PKG_ROOT) ? CHECKOUT_PKG_ROOT : null;
}

/**
 * Finds the package for project mode: the project's dependency, or the spellbook checkout.
 * @param {string} projectRoot - Repository root
 * @returns {string | null} Package root path, or null if not found
 */
function findProjectPackageRoot(projectRoot) {
  const candidate = path.join(projectRoot, PKG_SUBPATH);
  if (existsSync(candidate)) return candidate;
  return existsSync(CHECKOUT_PKG_ROOT) ? CHECKOUT_PKG_ROOT : null;
}

/**
 * Checks whether a path exists, counting a dangling symlink as existing.
 * @param {string} target - Path to check
 * @returns {boolean} Whether something is at the path
 */
function isPathTaken(target) {
  return lstatSync(target, { throwIfNoEntry: false }) !== undefined;
}

/**
 * Sets a global path setting, unless it already holds another value and `isForce` is off.
 * @param {string} key - Git config key
 * @param {string} value - Path to set
 * @param {boolean} isForce - Whether to replace another value
 */
function setGlobalPath(key, value, isForce) {
  const current = gitConfig(['--global', '--get', key]);
  if (!isForce && current !== null && current !== value) {
    console.log(
      `⚠ ${key} is already ${current} (skipped). Use --force to replace it.`,
    );
    return;
  }
  run('git', ['config', '--global', key, value]);
  console.log(`✓ Set ${key}`);
}

/**
 * Sets up the global Git configuration.
 * @param {string} pkgRoot - Package root path
 * @param {boolean} isForce - Whether to replace existing settings and files
 */
function setupGlobal(pkgRoot, isForce) {
  console.log('Setting up global Git configuration...');
  console.log(`Package root: ${pkgRoot}`);

  const platformFile = PLATFORM_FILES[process.platform];
  const managedPaths = [
    ...(platformFile ? [path.join(pkgRoot, platformFile)] : []),
    path.join(pkgRoot, '.gitconfig'),
  ];
  if (!platformFile) {
    console.log(
      `⚠ No platform-specific config for ${process.platform} (skipped)`,
    );
  }

  // Keep every other include, in its order, and put ours after them:
  // the platform file first, then the main config.
  const existing = (gitConfig(['--global', '--get-all', 'include.path']) ?? '')
    .split(/\r?\n/)
    .map((entry) => entry.trim())
    .filter((entry) => entry !== '');
  const unrelated = existing.filter((entry) => !managedPaths.includes(entry));

  gitConfig(['--global', '--unset-all', 'include.path']);
  for (const entry of [...unrelated, ...managedPaths]) {
    run('git', ['config', '--global', '--add', 'include.path', entry]);
  }
  if (unrelated.length > 0) {
    console.log(`✓ Kept ${unrelated.length} other include.path entries`);
  }
  console.log(
    `✓ Included ${managedPaths.map((p) => path.basename(p)).join(', ')}`,
  );

  setGlobalPath(
    'core.attributesFile',
    path.join(pkgRoot, '.gitattributes'),
    isForce,
  );
  setGlobalPath('core.excludesFile', path.join(pkgRoot, '.gitignore'), isForce);

  const localPath = path.join(homedir(), '.gitconfig.local');
  if (!isForce && existsSync(localPath)) {
    console.log('✓ ~/.gitconfig.local already exists (skipped)');
  } else {
    writeFileSync(localPath, LOCAL_OVERRIDES);
    console.log('✓ Created ~/.gitconfig.local with commented examples');
  }

  console.log('\nGlobal setup complete!');
  console.log('Run `git config --list --show-origin` to verify.');
}

/**
 * Removes a file or symlink so that a new one is written in its place,
 * never through an existing symlink.
 * @param {string} dest - Path to clear
 */
function clearDestination(dest) {
  rmSync(dest, { force: true });
}

/**
 * Sets up the project-local Git configuration.
 * @param {string} projectRoot - Repository root
 * @param {string} pkgRoot - Package root path
 * @param {boolean} isForce - Whether to replace existing files
 * @param {boolean} isCopy - Whether to copy `.gitconfig` instead of linking it
 */
function setupProject(projectRoot, pkgRoot, isForce, isCopy) {
  console.log('Setting up project-local Git configuration...');
  console.log(`Package root: ${pkgRoot}`);
  console.log(`Project root: ${projectRoot}`);

  for (const file of COPIED_FILES) {
    const dest = path.join(projectRoot, file);
    if (!isForce && isPathTaken(dest)) {
      console.log(
        `⚠ ${file} already exists (skipped). Merge the rules of ${path.join(pkgRoot, file)} by hand, or use --force to replace it.`,
      );
      continue;
    }
    clearDestination(dest);
    copyFileSync(path.join(pkgRoot, file), dest);
    console.log(`✓ Copied ${file}`);
  }

  const src = path.join(pkgRoot, '.gitconfig');
  const dest = path.join(projectRoot, '.gitconfig');
  if (!isForce && isPathTaken(dest)) {
    console.log(
      '⚠ .gitconfig already exists (skipped). Use --force to replace it.',
    );
  } else {
    clearDestination(dest);
    if (isCopy) {
      copyFileSync(src, dest);
      console.log('✓ Copied .gitconfig');
    } else {
      const relSrc = path.relative(projectRoot, src);
      try {
        symlinkSync(relSrc, dest);
        console.log(`✓ Symlinked .gitconfig -> ${relSrc}`);
      } catch (error) {
        // Symlinks can need extra rights, as on Windows: copy instead.
        copyFileSync(src, dest);
        console.log(`✓ Copied .gitconfig (symlink failed: ${error.message})`);
      }
    }
  }

  // Remove what earlier versions of this script wrote: an include that Git
  // resolved inside .git/, and core settings that pointed at the tracked files.
  gitConfig(
    ['--local', '--unset-all', 'include.path', String.raw`^\.gitconfig$`],
    projectRoot,
  );
  gitConfig(
    [
      '--local',
      '--unset-all',
      'core.attributesFile',
      String.raw`^\.gitattributes$`,
    ],
    projectRoot,
  );
  gitConfig(
    ['--local', '--unset-all', 'core.excludesFile', String.raw`^\.gitignore$`],
    projectRoot,
  );

  // Git resolves a relative include from the file that holds it, .git/config.
  run(
    'git',
    [
      'config',
      '--local',
      '--replace-all',
      'include.path',
      PROJECT_INCLUDE,
      String.raw`^\.\./\.gitconfig$`,
    ],
    projectRoot,
  );
  console.log(`✓ Included ${PROJECT_INCLUDE} in the local Git configuration`);

  console.log('\nProject setup complete!');
  console.log(
    'Review the changes with `git status` and commit .gitconfig, .gitattributes and .gitignore.',
  );
  console.log(
    `Git does not share .git/config: each clone runs \`git config --local --replace-all include.path ${PROJECT_INCLUDE} '^\\.\\./\\.gitconfig$'\`, for example from a "prepare" script.`,
  );
}

/**
 * Parses the command-line arguments.
 * @param {string[]} args - Arguments after the script name
 * @returns {{ mode: string, isForce: boolean, isCopy: boolean }} Parsed options
 */
function parseArgs(args) {
  const modeIndex = args.indexOf('--mode');
  const mode = modeIndex === -1 ? 'global' : args[modeIndex + 1];
  if (mode !== 'global' && mode !== 'project') {
    throw new Error('--mode must be "global" or "project"');
  }
  return {
    mode,
    isForce: args.includes('--force'),
    isCopy: args.includes('--copy'),
  };
}

/**
 * Entry point: parses the arguments and runs the setup of the chosen mode.
 */
function main() {
  const { mode, isForce, isCopy } = parseArgs(process.argv.slice(2));

  if (mode === 'global') {
    const pkgRoot = findGlobalPackageRoot();
    if (!pkgRoot) {
      throw new Error(
        'Could not find @famiglio/git-config. Install it first: pnpm add -g @famiglio/git-config',
      );
    }
    setupGlobal(pkgRoot, isForce);
    return;
  }

  let projectRoot;
  try {
    projectRoot = run('git', ['rev-parse', '--show-toplevel']);
  } catch (error) {
    throw new Error('Not inside a Git repository. Run from the project.', {
      cause: error,
    });
  }
  const pkgRoot = findProjectPackageRoot(projectRoot);
  if (!pkgRoot) {
    throw new Error(
      'Could not find @famiglio/git-config in the project. Install it first: pnpm add -D @famiglio/git-config',
    );
  }
  setupProject(projectRoot, pkgRoot, isForce, isCopy);
}

try {
  main();
} catch (error) {
  console.error(
    `Error: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
}

/**
 * @file The environment for the calls to pnpm that must not change the project.
 */

/**
 * Builds an environment where pnpm neither switches versions nor edits
 * `pnpm-lock.yaml` with `packageManagerDependencies` during read-only checks.
 *
 * @param env - The base environment.
 * @returns A copy with package manager version management disabled.
 */
export function readOnlyPnpmEnv(
  env: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  return {
    ...env,
    npm_config_manage_package_manager_versions: 'false',
    pnpm_config_manage_package_manager_versions: 'false',
  };
}

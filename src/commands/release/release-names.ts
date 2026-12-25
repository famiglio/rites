/**
 * @file The names that the release convention uses on GitHub.
 */

export const BASE_BRANCH = 'main';

export const WORKFLOWS_FOLDER = '.github/workflows';

export // gh writes the owner and the name of the repository in the braces.
const CONTENTS_ENDPOINT = 'repos/{owner}/{repo}/contents';

/**
 * The release workflow of a repository that follows the convention.
 */
export const RELEASE_WORKFLOW = 'release-packages.yml';

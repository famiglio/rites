---
name: cantrips-configure-create-herald-token
description: Adds the create-herald-token action of famiglio/cantrips to a release workflow, so that a job gets a short-lived token of the famiglio-herald GitHub App from Herald with its OIDC token, without a private key in the repository, and revokes it at the end. Use when the user asks to use Herald, to get the token of famiglio-herald in CI, to remove RELEASE_APP_PRIVATE_KEY from a repository, or when create-herald-token fails. Not for creating a GitHub App, for running Herald, or for the steps that use the token.
license: MIT
compatibility: Needs Git. The workflow runs on GitHub Actions, in an account that Herald allows, with the famiglio-herald app installed on the repository.
metadata:
  author: famiglio
  action: famiglio/cantrips/actions/create-herald-token
---

# Add create-herald-token to a workflow

1. See what the project has: `ls .github/workflows`, and `grep -rn 'create-github-app-token\|RELEASE_APP\|open-version-pr\|create-release\|create-herald-token' .github/workflows`. If the project has `docs/standards/workflows.md` or `secrets.md`, read them, and the `.local.md` next to each if there is one.

2. Check what Herald needs, and tell the user what is missing. Only a person can do these:
   - The famiglio-herald app installed on the repository.
   - The account of the repository in the list of Herald. Ask the people who run Herald.
   - An environment called `release` in the repository. The job must use it.
   - The job runs on the default branch, after a `push`, a `schedule` or a `workflow_dispatch`. Herald refuses a pull request.
   - The address of Herald, such as `https://herald-virid.vercel.app`. Ask the user if the project does not have it.

3. Find the latest release of cantrips, and its commit:

   ```sh
   git ls-remote --tags https://github.com/famiglio/cantrips 'refs/tags/v*' | sort -t/ -k3 -V | tail -n 1
   ```

   Use the SHA and the tag of that line for every cantrips action: the token can write to the repository. If the command fails, ask the user for the version to pin.

4. In the job that needs the token, add `id-token: write` to the permissions, and these steps. The first one comes before any step that uses the token, and the last one stays last:

   ```yaml
   permissions:
     contents: read
     id-token: write

   steps:
     - name: Get a token from Herald
       id: herald
       uses: famiglio/cantrips/actions/create-herald-token@<sha> # <tag>
       with:
         url: <address of Herald>

     # The steps that use ${{ steps.herald.outputs.token }}.

     - name: Revoke the token
       if: always() && steps.herald.outputs.token != ''
       env:
         GH_TOKEN: ${{ steps.herald.outputs.token }}
       run: gh api --method DELETE /installation/token
   ```

   - Pass the token to `open-version-pr` with `token:`, and remove its `client-id` and `private-key`. Pass it to `create-release` with `token:`.
   - If the job used `actions/create-github-app-token`, replace it with the first step.
   - Give the token only to the steps that need it, never in `env` of the whole job.

5. Check the workflow with `actionlint`, if it is installed. Tell the user what changed. After the first release works with Herald, the secret `RELEASE_APP_PRIVATE_KEY` and the variable `RELEASE_APP_CLIENT_ID` are no longer needed, but only a person deletes them. Do not commit or push unless the user asks.

## When it fails

| Message                                          | What to do                                                                              |
| ------------------------------------------------ | --------------------------------------------------------------------------------------- |
| `Add 'id-token: write'`                          | Add it to the permissions of the job. A pull request from a fork never gets it.         |
| `The input 'url' of create-herald-token ...`     | Use the https address of Herald, without a path or a slash at the end.                  |
| `Herald gave no token (HTTP 403, account)`       | The account is not in the list of Herald. Ask the people who run Herald.                |
| `Herald gave no token (HTTP 403, environment)`   | Add `environment: release` to the job.                                                  |
| `Herald gave no token (HTTP 403, event)`         | Run the job on `push`, `schedule` or `workflow_dispatch`, and not on a pull request.    |
| `Herald gave no token (HTTP 403, branch)`        | Run the job on the default branch.                                                      |
| `Herald gave no token (HTTP 404, not-installed)` | Install the famiglio-herald app on the repository.                                      |
| `Herald gave no token (HTTP 429, rate-limit)`    | Wait one minute. The line says how long.                                                |
| `HTTP 502` or `HTTP 500`                         | Herald or GitHub failed. Try again, and give the trace ID to the people who run Herald. |

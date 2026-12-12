# Standards

## Adopted standards

<!-- famiglio:standards:start -->

Never edit these copies: record a departure in `<id>.local.md`, or in an ADR (AG-8).

- [Accessibility](accessibility.md): Interfaces meet WCAG 2.2 AA, so they work with a keyboard, a screen reader and high zoom. (rede v0.10.0)
- [AI agents](ai-agents.md): Every coding agent reads one short AGENTS.md with the must requirements of the adopted standards, and people decide and merge while agents do the work. (rede v0.10.0)
- [Branch protection](branch-protection.md): The default branch is protected by one GitHub ruleset, so every change reaches it through a pull request with passing checks. (rede v0.10.0)
- [Commit messages](commit-messages.md): Commit messages follow Conventional Commits, checked by Commitlint and written with czg, so the history is easy to scan and changelogs can be built from it. (rede v0.10.0)
- [Containers](containers.md): Images are built in stages from a pinned base, hold only what runs, run as a normal user, and never hold a secret. (rede v0.10.0)
- [Continuous integration](continuous-integration.md): GitHub Actions workflows check every pull request quickly and repeatably, and hold no more power than they need. (rede v0.10.0)
- [Dependencies](dependencies.md): Projects add few dependencies, install them from a lock file, and update them in small, reviewed, delayed steps. (rede v0.10.0)
- [Documentation](documentation.md): Conventions live once, in standards with citable requirements, and hard-to-reverse decisions are recorded in ADRs. (rede v0.10.0)
- [Error handling](error-handling.md): Errors keep their cause, code handles only the errors it expects, and HTTP APIs return errors in one safe format. (rede v0.10.0)
- [Git commits](git-commits.md): Each commit holds one logical change, staged on purpose, checked by the hooks, and never rewritten once shared. (rede v0.10.0)
- [Input validation](input-validation.md): Untrusted data is checked once, where it enters the system, with strict schemas and limits, so the rest of the code can trust it. (rede v0.10.0)
- [Issue workflow](issue-workflow.md): Every request becomes a plan of GitHub issues, delivered on one branch and closed when a person merges the pull request. (rede v0.10.0)
- [JavaScript](javascript.md): JavaScript and TypeScript files are ES modules with full import paths, a header that says why the file exists, and JSDoc on every public export. (rede v0.10.0)
- [Logging](logging.md): Services log one JSON object per line, with static messages, consistent fields and no secrets, so logs can be searched and followed across services. (rede v0.10.0)
- [Naming](naming.md): Files, folders, scripts and workflows are named in one predictable way, so the names work on every system and anyone can guess them. (rede v0.10.0)
- [Node.js projects](node-projects.md): Every Node.js project pins Node.js and pnpm, uses the spellbook configurations and strict TypeScript, and has the same scripts, so anyone can move between projects. (rede v0.10.0)
- [Pull requests](pull-requests.md): Pull requests are small and self-reviewed, and reviews label each comment so that everyone knows what blocks the merge. (rede v0.10.0)
- [Quality checks](quality-checks.md): Every project runs the same fixers and checks on the computer, in Git hooks and in CI, with scripts that say whether they change files. (rede v0.10.0)
- [Releases](releases.md): Released packages use SemVer versions that show the risk of an update, keep a changelog for their users, and are published only from CI with provenance. (rede v0.10.0)
- [Repository baseline](repository-baseline.md): Every repository has the same baseline files, pinned runtimes and a tidy root, so anyone can clone it, set it up and understand it. (rede v0.10.0)
- [Runtime configuration](runtime-configuration.md): The same build runs everywhere, and one module reads, validates and freezes the environment variables at startup. (rede v0.10.0)
- [Secrets](secrets.md): Passwords, keys and tokens stay out of Git, logs and browser bundles, committed env files are encrypted, and a secret that leaks is revoked first. (rede v0.10.0)
- [Testing](testing.md): Tests check the behavior that callers depend on, and pass alone and in any order, with Vitest for TypeScript, pytest for Python and Playwright in the browser. (rede v0.10.0)
- [TypeScript](typescript.md): TypeScript is strict and erasable, with explicit types on every public export, so it runs without a build and publishes to npm and JSR. (rede v0.10.0)

<!-- famiglio:standards:end -->

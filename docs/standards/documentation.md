---
id: documentation
title: Documentation
summary: Conventions live once, in standards with citable requirements, and hard-to-reverse decisions are recorded in ADRs.
prefix: DOC
labels: [documentation, workflow]
skills:
  [
    audit-documentation,
    write-standards,
    write-skills,
    check-standards,
    check-skills,
    write-adr,
  ]
status: draft
---

# Documentation

## Decision

Famiglio writes each convention once, in a standard for people, with
numbered requirements that skills, reviews and other documents cite instead
of copying. Skills hold only the steps that apply a standard, in the Agent
Skills format. Decisions that are hard to reverse are recorded in
architecture decision records (ADRs).

## Why

A rule written in several places drifts: one copy is updated, the others are
not, and people and agents follow different versions. A requirement with a
stable ID can be cited in a skill step, a review comment or a commit without
restating it. An ADR keeps the reasons for a decision after the people who
made it have moved on, so nobody undoes it by accident.

## Requirements

### Standards

- **DOC-1** (must) A convention for people lives in one standard in
  `standards/`, named after its topic with nouns. Other documents and skills
  link to it instead of copying it.
- **DOC-2** (must) A standard follows the template: frontmatter, then
  Decision, Why, Requirements and Adopt it, and Examples, Exceptions and
  Related when they are needed.
- **DOC-3** (must) Each requirement has an ID made of the standard's prefix
  and a number, and one level: `must`, `must not`, `should`, `should not` or
  `may`.
- **DOC-4** (must not) Renumber or reuse a requirement ID. A removed
  requirement leaves a gap.
- **DOC-5** (must) A skill names its source standard in `metadata.standard`
  and cites requirement IDs instead of restating the rules.

### Decision records

- **DOC-6** (must) A decision that is hard to reverse is recorded in an ADR in
  `docs/adr/`, named `NNNN-short-title.md` and numbered in order.
- **DOC-7** (must) An ADR has a status, a date, a link to its issue, and the
  sections Context, Decision, Consequences and Alternatives considered.
- **DOC-8** (must not) Rewrite the decision of an accepted ADR. A new ADR
  supersedes it, and both link to each other.

### Writing

- **DOC-9** (should) Write for people, in plain English: short sentences, the
  active voice, and one idea per paragraph.
- **DOC-10** (must) Relative links between documents resolve.
- **DOC-17** (must) Keep project documentation — root and workspace `README.md`
  files, community files (`CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`,
  `SECURITY.md`), `LICENSE` copyright metadata, and `docs/` outside
  `docs/standards/` and `docs/adr/` — accurate and in sync with the manifests,
  workflows and code.
- **DOC-18** (must not) Edit copied standards in `docs/standards/` (AG-8),
  accepted ADRs in `docs/adr/` (DOC-8), or generated changelogs in
  `CHANGELOG.md` (RL-5) during a documentation audit.

### Skills

- **DOC-11** (must) A skill holds the steps of one task. A convention with no
  steps to run lives only in its standard, and has no skill.
- **DOC-12** (must) A skill is named with an imperative verb and its object,
  in kebab-case, in at most 64 characters, and its folder has the same name.
- **DOC-13** (must) A skill's `description` says what the skill does, then
  "Use when" and the requests, files, commands or errors that should load it,
  in at most 1024 characters.
- **DOC-14** (must) `SKILL.md` has a `#` title, one short paragraph on what
  the skill is for, and a `## Steps` numbered list. Each step starts with a
  bold action and gives the exact commands.
- **DOC-15** (should) `SKILL.md` stays under 500 lines. Details go in
  `references/`, one topic per file, each linked from the `## References`
  table of `SKILL.md`.
- **DOC-16** (must) Files to copy go in `assets/` and scripts to run go in
  `scripts/`. No file in a skill other than its own `SKILL.md` is named
  `SKILL.md`.

## Adopt it

- Audit project documentation with the `audit-documentation` skill, which
  checks `README.md`, `LICENSE`, community files and `docs/` outside
  `docs/standards/` and `docs/adr/` against the repository.
- Write and change standards with the `write-standards` skill, and skills
  with the `write-skills` skill. Each one holds its template.
- Check them with the `check-standards` and `check-skills` skills, which ship
  the `lint-standards.ts` and `lint-skills.ts` scripts.
- Skills follow the [Agent Skills specification](https://agentskills.io/specification).
- `pnpm lint:standards` checks DOC-2 to DOC-4 and DOC-10 for standards.
  `pnpm lint:skills` checks DOC-5, DOC-10, DOC-12, DOC-13, and part of DOC-14
  and DOC-15, for skills. `pnpm lint:check` runs both, with ESLint for
  Markdown and CSpell.
- Write ADRs with the `write-adr` skill, which holds the ADR template.

## Examples

Good, a skill step that cites a requirement:

    2. Run the fixers, then read `git diff` before you commit (QC-5).

Bad, a skill step that restates it:

    2. Run the fixers. Fixers can change files you did not edit, so always
       read the whole diff before committing anything.

## Exceptions

A README, a changelog or a guide for one project can explain a convention in
its own words, as long as it links to the standard.

## Related

- [ADR 0006](https://github.com/famiglio/rede/blob/v0.10.0/docs/adr/0006-standards-first-model.md): why standards are
  the source and skills are derived from them.

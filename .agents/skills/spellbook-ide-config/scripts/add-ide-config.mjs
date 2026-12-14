#!/usr/bin/env node
/**
 * @file Adds the `.editorconfig`, `.vscode/settings.json` and
 * `.vscode/extensions.json` of `@famiglio/ide-config` to the current folder.
 *
 * Run it from the project root, after installing the package:
 *
 *   node path/to/add-ide-config.mjs           # copy, merge or list
 *   node path/to/add-ide-config.mjs --force   # replace existing files
 *
 * It writes `.editorconfig` and the files in `.vscode/`. A missing file is
 * copied. An existing `.editorconfig` is merged: the missing sections are
 * added at the end, and the missing properties at the end of their section,
 * while every value of the project is kept. An existing `.vscode/` file is
 * kept: the script lists the settings and the recommendations that it lacks,
 * so they can be added by hand without losing the comments of the file.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const PACKAGE = '@famiglio/ide-config';
const PROPERTY = /^\s*([^#;=\s][^=]*?)\s*=/;

/**
 * Splits an EditorConfig file into its preamble and its sections.
 *
 * @param {string} text - Content of the file.
 * @returns {{ name: string, lines: string[], keys: Set<string> }[]} The
 *   sections, the first one named '' for the lines before any section.
 */
function parseEditorconfig(text) {
  const sections = [{ name: '', lines: [], keys: new Set() }];
  for (const line of text.replaceAll('\r\n', '\n').split('\n')) {
    const header = /^\s*\[(.+)\]\s*$/.exec(line);
    if (header?.[1]) {
      sections.push({ name: header[1].trim(), lines: [line], keys: new Set() });
      continue;
    }
    const section = sections.at(-1);
    section?.lines.push(line);
    const property = PROPERTY.exec(line);
    if (property?.[1]) section?.keys.add(property[1].trim().toLowerCase());
  }
  return sections;
}

/**
 * Merges the sections and properties of an EditorConfig file into another.
 *
 * @param {string} current - Content of the file of the project.
 * @param {string} source - Content of the file of the package.
 * @returns {{ text: string, added: number }} The merged content, and the
 *   number of properties added.
 */
function mergeEditorconfig(current, source) {
  const existing = parseEditorconfig(current);
  let added = 0;

  for (const section of parseEditorconfig(source)) {
    const match = existing.find((item) => item.name === section.name);
    const properties = section.lines.filter((line) => {
      const property = PROPERTY.exec(line);
      return (
        property?.[1] && !match?.keys.has(property[1].trim().toLowerCase())
      );
    });
    if (properties.length === 0) continue;
    if (match) {
      // Insert before the blank lines that end the section.
      let end = match.lines.length;
      while (end > 0 && match.lines[end - 1]?.trim() === '') end -= 1;
      match.lines.splice(end, 0, ...properties);
    } else {
      existing.push({
        name: section.name,
        lines: ['', `[${section.name}]`, ...properties],
        keys: new Set(),
      });
    }
    added += properties.length;
  }

  const text = `${existing
    .flatMap((section) => section.lines)
    .join('\n')
    .replaceAll(/\n{3,}/g, '\n\n')
    .trimEnd()}\n`;
  return { text, added };
}

/**
 * Parses a JSONC text: JSON with comments and trailing commas.
 *
 * @param {string} text - Content of a `.vscode` file.
 * @returns {unknown} The value of the file, without its comments.
 */
function parseJsonc(text) {
  let output = '';
  let index = 0;
  while (index < text.length) {
    const char = text[index];
    const next = text[index + 1];
    if (char === '"') {
      // Copy a string, with its escapes, as it is.
      let end = index + 1;
      while (end < text.length && text[end] !== '"') {
        end += text[end] === '\\' ? 2 : 1;
      }
      output += text.slice(index, end + 1);
      index = end + 1;
    } else if (char === '/' && next === '/') {
      while (index < text.length && text[index] !== '\n') index += 1;
    } else if (char === '/' && next === '*') {
      const end = text.indexOf('*/', index + 2);
      index = end === -1 ? text.length : end + 2;
    } else {
      output += char;
      index += 1;
    }
  }
  return JSON.parse(output.replaceAll(/,(\s*[}\]])/g, '$1'));
}

/**
 * Lists what a `.vscode/` file of the project lacks from the file of the
 * package.
 *
 * @param {string} name - `settings.json` or `extensions.json`.
 * @param {string} current - Content of the file of the project.
 * @param {string} source - Content of the file of the package.
 * @returns {string[]} The missing setting keys or extension IDs.
 */
function missingVscodeEntries(name, current, source) {
  const wanted = /** @type {Record<string, unknown>} */ (parseJsonc(source));
  const present = /** @type {Record<string, unknown>} */ (parseJsonc(current));
  if (name === 'settings.json') {
    const keys = new Set(Object.keys(present));
    return Object.keys(wanted).filter((key) => !keys.has(key));
  }
  const ids = new Set(
    /** @type {string[]} */ (present['recommendations'] ?? []).map((id) =>
      id.toLowerCase(),
    ),
  );
  return /** @type {string[]} */ (wanted['recommendations'] ?? []).filter(
    (id) => !ids.has(id.toLowerCase()),
  );
}

/**
 * Copies, merges or checks the files of the package in the current folder.
 */
function main() {
  const force = process.argv.includes('--force');

  // Resolve the package from the project, not from the folder of this script.
  const projectRequire = createRequire(path.resolve('package.json'));
  /**
   * Reads a file of the package.
   *
   * @param {string} file - Export of the package, such as `editorconfig`.
   * @returns {string} The content of the file.
   */
  const read = (file) =>
    readFileSync(projectRequire.resolve(`${PACKAGE}/${file}`), 'utf8');

  let sources;
  try {
    sources = {
      editorconfig: read('editorconfig'),
      'settings.json': read('vscode/settings.json'),
      'extensions.json': read('vscode/extensions.json'),
    };
  } catch (error) {
    throw new Error(
      `Cannot find ${PACKAGE} from this folder. Run the script from the ` +
        `project root, after installing the package:\n` +
        `  pnpm add -D ${PACKAGE}`,
      { cause: error },
    );
  }

  const editorconfig = path.resolve('.editorconfig');
  if (force || !existsSync(editorconfig)) {
    writeFileSync(editorconfig, sources.editorconfig);
    console.log(`Wrote ${editorconfig}.`);
  } else {
    const { text, added } = mergeEditorconfig(
      readFileSync(editorconfig, 'utf8'),
      sources.editorconfig,
    );
    writeFileSync(editorconfig, text);
    console.log(
      added === 0
        ? `${editorconfig} already has every property: nothing to add.`
        : `Merged ${added} properties into ${editorconfig}.`,
    );
  }

  mkdirSync('.vscode', { recursive: true });
  for (const name of /** @type {const} */ ([
    'settings.json',
    'extensions.json',
  ])) {
    const target = path.resolve('.vscode', name);
    if (force || !existsSync(target)) {
      writeFileSync(target, sources[name]);
      console.log(`Wrote ${target}.`);
      continue;
    }
    const missing = missingVscodeEntries(
      name,
      readFileSync(target, 'utf8'),
      sources[name],
    );
    if (missing.length === 0) {
      console.log(`${target} already has everything: nothing to add.`);
    } else {
      console.log(`${target} exists. It lacks:`);
      for (const item of missing) console.log(`  ${item}`);
    }
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  if (error instanceof Error && error.cause instanceof Error) {
    console.error(error.cause.message);
  }
  process.exitCode = 1;
}

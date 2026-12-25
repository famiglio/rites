#!/usr/bin/env node
/**
 * @file Entry point of the `rites` binary: runs the command with the
 * arguments of the process, and turns an unexpected error into a red message
 * on `stderr` and exit code 1 (EH-6).
 */

import process from 'node:process';

import { main } from './main.js';
import { printError } from './output/print-error.js';

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error: unknown) {
  const message = error instanceof Error ? error.message : String(error);

  printError(`rites: ${message}`);
  process.exitCode = 1;
}

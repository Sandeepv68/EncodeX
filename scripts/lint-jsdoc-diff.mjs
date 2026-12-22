#!/usr/bin/env node
/**
 * @fileoverview Blocking gate that requires JSDoc on the code a change adds.
 *
 * A repository-wide "every export needs a JSDoc" rule is either a no-op or a
 * wall of red; neither helps. This gate looks only at the lines the change
 * adds: for every newly added function, class, interface, type, enum, or class
 * method it demands a JSDoc comment, and for every JSDoc the change touches it
 * validates the description and the `@param` names.
 *
 * The changed lines come from a zero-context diff against the merge base, so
 * an untouched line can never be mistaken for new. Files that exist only in
 * the working tree (untracked) count as entirely new.
 *
 * Usage: `npm run lint:jsdoc [base-ref]`.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scopes = ['src', 'e2e', 'perf', 'site'];

/**
 * Runs a git command, discarding its stderr.
 * @param {string[]} args - Arguments for git.
 * @returns {string} Trimmed stdout.
 */
function git(args) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

/**
 * Reports whether a git ref exists in this checkout.
 * @param {string} ref - Candidate ref.
 * @returns {boolean} Whether the ref can be resolved.
 */
function refExists(ref) {
  try {
    git(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Picks the ref the change is measured against: an explicit argument first,
 * then `JSDOC_BASE`, then the upstream default branch, then `HEAD`.
 * @returns {string} A git ref to diff against.
 */
function resolveBase() {
  const candidates = [process.argv[2], process.env.JSDOC_BASE, 'origin/main', 'origin/master', 'main', 'master', 'HEAD'];
  for (const candidate of candidates) {
    if (candidate && refExists(candidate)) return candidate;
  }
  return 'HEAD';
}

/**
 * Reports whether a path is a source file the gate covers.
 * @param {string} file - Repo-relative POSIX path.
 * @returns {boolean} Whether the file is in scope.
 */
function isInScope(file) {
  if (!/\.(ts|tsx)$/.test(file)) return false;
  if (/\.(test|spec)\.tsx?$/.test(file)) return false;
  if (/\.d\.ts$/.test(file)) return false;
  if (file.includes('__tests__/')) return false;
  if (file.includes('/test-utils/')) return false;
  if (/test-setup.*\.ts$/.test(file)) return false;
  return scopes.some((scope) => file === scope || file.startsWith(`${scope}/`));
}

/**
 * Lists the source files this change added or modified, plus files that are
 * new in the working tree.
 * @param {string} ref - The ref to diff against.
 * @returns {{ tracked: string[], untracked: string[] }} Repo-relative POSIX paths.
 */
function changedFiles(ref) {
  let tracked = [];
  try {
    tracked = git(['diff', '--name-only', '--diff-filter=ACMR', ref, '--', ...scopes])
      .split('\n')
      .map((line) => line.trim().split('\\').join('/'))
      .filter(Boolean);
  } catch {
    tracked = [];
  }
  let untracked = [];
  try {
    untracked = git(['ls-files', '--others', '--exclude-standard', '--', ...scopes])
      .split('\n')
      .map((line) => line.trim().split('\\').join('/'))
      .filter(Boolean);
  } catch {
    untracked = [];
  }
  return {
    tracked: tracked.filter(isInScope),
    untracked: untracked.filter(isInScope),
  };
}

/**
 * Line numbers the change added to a file, in the new file's numbering.
 *
 * Parsed from a zero-context diff: `@@ -old,len +new,len @@` followed by `+`
 * lines. Zero context means every `+` line is one the change introduced.
 *
 * @param {string} ref - The ref to diff against.
 * @param {string} file - Repo-relative POSIX path.
 * @returns {number[]} Sorted, de-duplicated new-file line numbers.
 */
function addedLines(ref, file) {
  let out = '';
  try {
    out = git(['diff', '-U0', '--no-color', '--diff-filter=ACMR', ref, '--', file]);
  } catch {
    return [];
  }
  const lines = new Set();
  let newStart = null;
  for (const row of out.split('\n')) {
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(row);
    if (hunk) {
      newStart = Number(hunk[1]);
      continue;
    }
    if (newStart === null) continue;
    if (row.startsWith('+')) {
      lines.add(newStart);
      newStart += 1;
    } else if (row.startsWith(' ')) {
      newStart += 1;
    }
  }
  return [...lines].sort((a, b) => a - b);
}

/**
 * Every line of a file, used for files that are new in the working tree.
 * @param {string} file - Repo-relative POSIX path.
 * @returns {number[]} Line numbers of the file.
 */
function allLines(file) {
  const contents = fs.readFileSync(path.join(root, file), 'utf8');
  const count = contents.split('\n').length;
  return Array.from({ length: count }, (_, index) => index + 1);
}

/**
 * Groups line numbers into contiguous `[start, end]` ranges.
 * @param {number[]} lines - Sorted line numbers.
 * @returns {Array<[number, number]>} Contiguous ranges.
 */
function toRanges(lines) {
  const ranges = [];
  for (const line of lines) {
    const last = ranges[ranges.length - 1];
    if (last && line === last[1] + 1) {
      last[1] = line;
      continue;
    }
    ranges.push([line, line]);
  }
  return ranges;
}

const base = resolveBase();
const { tracked, untracked } = changedFiles(base);
const files = [...new Set([...tracked, ...untracked])].sort();
if (files.length === 0) {
  process.stdout.write('No changed source files to check for JSDoc.\n');
  process.exit(0);
}

const changedLines = {};
for (const file of files) {
  const added = untracked.includes(file) ? allLines(file) : addedLines(base, file);
  if (added.length === 0) continue;
  changedLines[file] = toRanges(added);
}
const checkedFiles = Object.keys(changedLines);
if (checkedFiles.length === 0) {
  process.stdout.write('No changed source files to check for JSDoc.\n');
  process.exit(0);
}

process.env.ENCODEX_JSDOC_CHANGED_LINES = JSON.stringify(changedLines);

const eslint = new ESLint({
  cwd: root,
  overrideConfigFile: path.join(root, 'scripts', 'eslint.jsdoc.config.mjs'),
});
const results = await eslint.lintFiles(checkedFiles);
const formatter = await eslint.loadFormatter('stylish');
const output = formatter.format(results);
if (output.trim()) {
  process.stdout.write(`${output}\n`);
}
const errors = results.reduce((total, result) => total + result.errorCount, 0);
if (errors > 0) {
  process.stdout.write(`JSDoc gate failed: ${errors} problem(s) in newly added code.\n`);
  process.exit(1);
}
process.stdout.write(`JSDoc gate passed for ${checkedFiles.length} changed file(s) against ${base}.\n`);

/**
 * @fileoverview Unit tests for the `require-jsdoc` custom ESLint rule using
 * ESLint's RuleTester. Run with `npm run lint:jsdoc:test`.
 */

import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import requireJsDoc from './require-jsdoc.mjs';

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tsParser,
    ecmaVersion: 'latest',
    sourceType: 'module',
    parserOptions: {
      ecmaFeatures: { jsx: true },
    },
  },
});

const file = 'src/example.ts';
const changed = (...ranges) => [{ changedLines: { [file]: ranges } }];

ruleTester.run('require-jsdoc', requireJsDoc, {
  valid: [
    {
      code: 'export function add(a: number, b: number) { return a + b; }',
      filename: file,
      options: changed([10, 12]),
    },
    {
      code: '/** Adds two numbers. */\nexport function add(a: number, b: number) { return a + b; }',
      filename: file,
      options: changed([1, 2]),
    },
    {
      code: [
        '/**',
        ' * Adds two numbers.',
        ' * @param {number} a - First addend.',
        ' * @param {Record<string, number>} [options] - Optional settings.',
        ' * @returns {number} Sum.',
        ' */',
        'export function add(a: number, options?: Record<string, number>) { return a; }',
      ].join('\n'),
      filename: file,
      options: changed([1, 7]),
    },
    {
      code: '/** Renders a widget. */\nexport const Widget = () => <div />;',
      filename: 'src/example.tsx',
      options: [{ changedLines: { 'src/example.tsx': [[1, 2]] } }],
    },
    {
      code: 'export const LIMIT = 10;',
      filename: file,
      options: changed([1, 1]),
    },
    {
      code: '/** A box. */\nexport class Box { #hidden() { return 1; } }',
      filename: file,
      options: changed([2, 2]),
    },
    {
      code: '/** Adds numbers. */\nexport function add({ a }: { a: number }) { return a; }',
      filename: file,
      options: changed([1, 2]),
    },
    {
      code: 'function helper(a: number) { return a; }',
      filename: file,
      options: changed([1, 1]),
    },
    {
      code: 'class Internal { run() { return 1; } }',
      filename: file,
      options: changed([1, 2]),
    },
    {
      code: [
        '/**',
        ' * Adds a number.',
        ' * @param {number} a - First.',
        ' */',
        'export function add(a: number) {',
        '  return a;',
        '}',
      ].join('\n'),
      filename: file,
      options: changed([4, 6]),
    },
    {
      code: '/** A documented helper. */\nfunction helper(a: number) { return a; }',
      filename: file,
    },
  ],
  invalid: [
    {
      code: 'export function add(a: number, b: number) { return a + b; }',
      filename: file,
      errors: [{ messageId: 'missingJsDoc', data: { kind: 'exported function' } }],
    },
    {
      code: 'export function add(a: number, b: number) { return a + b; }',
      filename: file,
      options: changed([1, 1]),
      errors: [{ messageId: 'missingJsDoc', data: { kind: 'exported function' } }],
    },
    {
      code: 'export const Widget = () => <div />;',
      filename: 'src/example.tsx',
      options: [{ changedLines: { 'src/example.tsx': [[1, 1]] } }],
      errors: [{ messageId: 'missingJsDoc', data: { kind: 'exported function' } }],
    },
    {
      code: 'export interface Point { x: number; y: number; }',
      filename: file,
      options: changed([1, 1]),
      errors: [{ messageId: 'missingJsDoc', data: { kind: 'exported interface' } }],
    },
    {
      code: 'export class Counter {\n  increment() { this.count += 1; }\n}',
      filename: file,
      options: changed([1, 1]),
      errors: [{ messageId: 'missingJsDoc', data: { kind: 'exported class' } }],
    },
    {
      code: '/** */\nexport function add(a: number) { return a; }',
      filename: file,
      options: changed([1, 2]),
      errors: [{ messageId: 'emptyDescription', data: { kind: 'exported function' } }],
    },
    {
      code: [
        '/**',
        ' * Adds a number.',
        ' * @param {number} wrong - Not a parameter.',
        ' */',
        'export function add(a: number) { return a; }',
      ].join('\n'),
      filename: file,
      options: changed([1, 5]),
      errors: [{ messageId: 'unknownParam', data: { name: 'wrong', kind: 'exported function' } }],
    },
    {
      code: [
        '/**',
        ' * Adds a number.',
        ' * @param {number} a - First.',
        ' * @param {number} a - Repeated.',
        ' */',
        'export function add(a: number) { return a; }',
      ].join('\n'),
      filename: file,
      options: changed([1, 6]),
      errors: [{ messageId: 'duplicateParam', data: { name: 'a' } }],
    },
    {
      code: [
        '/**',
        ' * Adds a number.',
        ' * @param {number} wrong - Not a parameter.',
        ' */',
        'function add(a: number) { return a; }',
      ].join('\n'),
      filename: file,
      options: changed([1, 3]),
      errors: [{ messageId: 'unknownParam', data: { name: 'wrong', kind: 'function' } }],
    },
    {
      code: 'function helper(a: number) { return a; }',
      filename: file,
      options: [{ scope: 'all', changedLines: { [file]: [[1, 1]] } }],
      errors: [{ messageId: 'missingJsDoc', data: { kind: 'function' } }],
    },
  ],
});

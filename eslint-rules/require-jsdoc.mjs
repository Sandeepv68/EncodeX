/**
 * @fileoverview Custom ESLint rule that requires and validates JSDoc.
 *
 * The rule runs in one of two modes, decided by whether a changed-line map is
 * available:
 *
 *  - *Whole-tree mode* (no map): every declaration in scope must carry a
 *    JSDoc, and every JSDoc block is validated. This is what the main ESLint
 *    config uses on the renderer sources.
 *  - *Diff mode* (map present): only the declarations the change touched must
 *    carry a JSDoc, and only the JSDoc the change wrote or edited is
 *    validated. `scripts/lint-jsdoc-diff.mjs` builds the map from a
 *    zero-context `git diff` and passes it through the
 *    `ENCODEX_JSDOC_CHANGED_LINES` environment variable (the `changedLines`
 *    option does the same for tests).
 *
 * Validation means the block describes something and that every `@param` name
 * matches a real parameter of the declaration it documents.
 */

import path from 'node:path';

/**
 * Reads the changed-line map from the rule option or environment variable.
 * @param {object} context - ESLint rule context.
 * @returns {Record<string, Array<[number, number]>>} Added line ranges by file.
 */
function getChangedLines(context) {
  const option = context.options[0]?.changedLines;
  if (option && typeof option === 'object') return option;
  const raw = process.env.ENCODEX_JSDOC_CHANGED_LINES;
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * Normalizes the linted filename to a repo-relative POSIX path.
 * @param {object} context - ESLint rule context.
 * @returns {string} Normalized path used as a key in the changed-line map.
 */
function fileKey(context) {
  const filename = context.filename ?? context.getFilename?.() ?? '';
  const cwd = context.cwd ?? process.cwd();
  const relative = path.isAbsolute(filename) ? path.relative(cwd, filename) : filename;
  return relative.split(path.sep).join('/');
}

/**
 * Checks whether any added-line range intersects a line span.
 * @param {number} start - First line of the span.
 * @param {number} end - Last line of the span.
 * @param {Array<[number, number]>} ranges - Added line ranges.
 * @returns {boolean} Whether the span contains added lines.
 */
function overlapsSpan(start, end, ranges) {
  return ranges.some(([rangeStart, rangeEnd]) => rangeEnd >= start && rangeStart <= end);
}

/**
 * Returns the node that owns the leading JSDoc (the `export` statement when
 * present, otherwise the declaration itself).
 * @param {object} node - AST declaration node.
 * @returns {object} Outer node carrying leading comments.
 */
function getOuterNode(node) {
  const parent = node.parent;
  if (parent && (parent.type === 'ExportNamedDeclaration' || parent.type === 'ExportDefaultDeclaration')) {
    return parent;
  }
  return node;
}

/**
 * Reports whether a declaration is part of the exported surface.
 * @param {object} node - AST declaration node.
 * @returns {boolean} Whether the declaration is exported.
 */
function isExported(node) {
  const parent = node.parent;
  return Boolean(parent) && (parent.type === 'ExportNamedDeclaration' || parent.type === 'ExportDefaultDeclaration');
}

/**
 * Reports whether the class owning a method is exported.
 * @param {object} node - AST method node.
 * @returns {boolean} Whether the owning class is exported.
 */
function isInExportedClass(node) {
  const classBody = node.parent;
  const classDeclaration = classBody?.parent;
  return Boolean(classDeclaration) && isExported(classDeclaration);
}

/**
 * Finds the closest JSDoc block immediately preceding a declaration.
 * @param {object} sourceCode - ESLint SourceCode instance.
 * @param {object} outerNode - Outer node carrying leading comments.
 * @returns {object | null} JSDoc comment token, if present.
 */
function findJsDoc(sourceCode, outerNode) {
  const comments = sourceCode.getCommentsBefore(outerNode);
  for (let i = comments.length - 1; i >= 0; i -= 1) {
    if (comments[i].type === 'Block' && comments[i].value.startsWith('*')) {
      return comments[i];
    }
  }
  return null;
}

/**
 * Strips a leading JSDoc type expression such as `{Record<string, number>}`.
 * @param {string} text - Text after `@param`.
 * @returns {string} Text with the type expression removed.
 */
function stripTypePrefix(text) {
  if (!text.startsWith('{')) return text;
  let depth = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '{') depth += 1;
    else if (text[i] === '}') {
      depth -= 1;
      if (depth === 0) return text.slice(i + 1).trim();
    }
  }
  return text;
}

/**
 * Tags that only mark the *kind* of a declaration. A block that carries one
 * of them and nothing else documents the shape through its members, so it is
 * not held to the "must have a description" rule.
 */
const KIND_MARKER_TAGS = new Set(['interface', 'typedef', 'callback', 'enum', 'namespace', 'module', 'class']);

/**
 * Extracts the description and `@param` names from a JSDoc block.
 *
 * A `@param` may address a property of a destructured argument (`args.width`),
 * so the full path is kept for duplicate detection while the leading
 * identifier is used to match the declaration's parameters.
 *
 * @param {object} comment - JSDoc comment token.
 * @returns {{ description: string, params: Array<{ path: string, name: string }>, kindMarker: boolean }} Parsed JSDoc content.
 */
function parseJsDoc(comment) {
  const lines = comment.value.split(/\r?\n/).map((line) => line.replace(/^\s*\*? ?/, '').trim());
  const description = [];
  const tagText = [];
  const params = [];
  const tagNames = [];
  let inTags = false;
  for (const line of lines) {
    const tag = /^@(\w+)\b([\s\S]*)$/.exec(line);
    if (!tag) {
      if (!inTags && line) description.push(line);
      continue;
    }
    inTags = true;
    tagNames.push(tag[1]);
    const rest = tag[2].trim();
    if (tag[1] === 'param') {
      const withoutType = stripTypePrefix(rest);
      const name = /^(?:\[\s*)?(\.{3})?([A-Za-z_$][\w$]*)((?:\.[A-Za-z_$][\w$]*)*)/.exec(withoutType);
      if (name) params.push({ path: `${name[2]}${name[3]}`, name: name[2] });
      const text = name ? withoutType.slice(name[0].length).replace(/^[-:]?\s*/, '') : '';
      if (text) tagText.push(text);
      continue;
    }
    const text = rest.replace(/\{[^}]*\}/, '').replace(/^[-:]?\s*/, '');
    if (text) tagText.push(text);
  }
  const prose = description.join(' ').trim();
  return {
    description: prose || tagText.join(' ').trim(),
    params,
    kindMarker: tagNames.length > 0 && tagNames.every((name) => KIND_MARKER_TAGS.has(name)),
  };
}

/**
 * Collects parameter names, or returns null when any parameter is destructured.
 * @param {object} fnNode - FunctionDeclaration or FunctionExpression node.
 * @returns {string[] | null} Parameter names, or null if validation is skipped.
 */
function parameterNames(fnNode) {
  if (!fnNode?.params) return null;
  const names = [];
  for (const param of fnNode.params) {
    const left = param.type === 'AssignmentPattern' ? param.left : param;
    const target = left.type === 'RestElement' ? left.argument : left;
    if (target.type !== 'Identifier') return null;
    names.push(target.name);
  }
  return names;
}

/**
 * Returns the function node for a function-like initializer.
 * @param {object | null} init - Variable declarator initializer.
 * @returns {object | null} Function node, if the initializer is function-like.
 */
function functionInitializer(init) {
  if (!init) return null;
  if (init.type === 'ArrowFunctionExpression' || init.type === 'FunctionExpression') return init;
  if (
    init.type === 'CallExpression' &&
    init.callee.type === 'MemberExpression' &&
    (init.callee.property.name === 'memo' || init.callee.property.name === 'forwardRef')
  ) {
    const first = init.arguments[0];
    if (first?.type === 'ArrowFunctionExpression' || first?.type === 'FunctionExpression') return first;
  }
  return null;
}

/**
 * Describes a declaration kind for messages.
 * @param {string} base - Base kind name.
 * @param {boolean} exported - Whether the declaration is exported.
 * @returns {string} Message-ready kind name.
 */
function describeKind(base, exported) {
  return exported ? `exported ${base}` : base;
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require and validate JSDoc on declarations.',
    },
    messages: {
      missingJsDoc: 'Missing JSDoc comment for {{kind}}.',
      emptyDescription: 'JSDoc for {{kind}} must include a description.',
      unknownParam: 'JSDoc @param "{{name}}" does not match a parameter of {{kind}}.',
      duplicateParam: 'Duplicate JSDoc @param "{{name}}".',
    },
    schema: [
      {
        type: 'object',
        properties: {
          scope: {
            enum: ['exported', 'all'],
          },
          changedLines: {
            type: 'object',
            additionalProperties: {
              type: 'array',
              items: {
                type: 'array',
                items: { type: 'integer' },
                minItems: 2,
                maxItems: 2,
              },
            },
          },
        },
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const changedLines = getChangedLines(context);
    const diffMode = Object.keys(changedLines).length > 0;
    const key = fileKey(context);
    const ranges = diffMode ? (Array.isArray(changedLines[key]) ? changedLines[key] : []) : [];
    const sourceCode = context.sourceCode ?? context.getSourceCode();
    const scopeAll = context.options[0]?.scope === 'all';

    /**
     * Checks a declaration for a JSDoc comment and validates the comment.
     * @param {object} node - AST declaration node to report on.
     * @param {string} kind - Human-readable declaration kind.
     * @param {number} headerStart - First line of the declaration header.
     * @param {number} headerEnd - Last line of the declaration header.
     * @param {boolean} requireDoc - Whether JSDoc is mandatory here.
     * @param {object | null} fnNode - Associated function node, if any.
     * @param {object | null} commentNode - Node carrying the leading JSDoc.
     * @returns {void}
     */
    function checkDeclaration(node, kind, headerStart, headerEnd, requireDoc, fnNode = null, commentNode = null) {
      const outerNode = commentNode ?? getOuterNode(node);
      const jsDoc = findJsDoc(sourceCode, outerNode);
      const headerChanged = diffMode && overlapsSpan(headerStart, headerEnd, ranges);
      const docChanged = Boolean(jsDoc) && diffMode && overlapsSpan(jsDoc.loc.start.line, jsDoc.loc.end.line, ranges);

      if (!jsDoc) {
        if (requireDoc && (diffMode ? headerChanged : true)) {
          context.report({ node, messageId: 'missingJsDoc', data: { kind } });
        }
        return;
      }
      if (diffMode && !headerChanged && !docChanged) return;

      const parsed = parseJsDoc(jsDoc);
      if (!parsed.description && !parsed.kindMarker) {
        context.report({ node: jsDoc, messageId: 'emptyDescription', data: { kind } });
      }

      const names = fnNode ? parameterNames(fnNode) : null;
      if (!names || names.length === 0) return;
      const seen = new Set();
      for (const param of parsed.params) {
        if (seen.has(param.path)) {
          context.report({ node: jsDoc, messageId: 'duplicateParam', data: { name: param.path } });
        } else {
          seen.add(param.path);
        }
      }
      // A block that lists a different number of parameters than the
      // declaration documents another scope (a nested callback, for example),
      // so its names are left alone.
      if (parsed.params.length !== names.length) return;
      for (const param of parsed.params) {
        if (!names.includes(param.name)) {
          context.report({ node: jsDoc, messageId: 'unknownParam', data: { name: param.name, kind } });
        }
      }
    }

    return {
      FunctionDeclaration(node) {
        const exported = isExported(node);
        checkDeclaration(
          node,
          describeKind('function', exported),
          getOuterNode(node).loc.start.line,
          node.body.loc.start.line,
          exported || scopeAll,
          node,
        );
      },
      ClassDeclaration(node) {
        const exported = isExported(node);
        checkDeclaration(
          node,
          describeKind('class', exported),
          getOuterNode(node).loc.start.line,
          node.body.loc.start.line,
          exported || scopeAll,
        );
      },
      TSInterfaceDeclaration(node) {
        const exported = isExported(node);
        checkDeclaration(node, describeKind('interface', exported), node.loc.start.line, node.loc.start.line, exported || scopeAll);
      },
      TSTypeAliasDeclaration(node) {
        const exported = isExported(node);
        checkDeclaration(node, describeKind('type', exported), node.loc.start.line, node.loc.start.line, exported || scopeAll);
      },
      TSEnumDeclaration(node) {
        const exported = isExported(node);
        checkDeclaration(node, describeKind('enum', exported), node.loc.start.line, node.loc.start.line, exported || scopeAll);
      },
      VariableDeclaration(node) {
        const exported = isExported(node);
        const outer = getOuterNode(node);
        for (const declarator of node.declarations) {
          const fn = functionInitializer(declarator.init);
          if (!fn) continue;
          checkDeclaration(
            declarator,
            describeKind('function', exported),
            outer.loc.start.line,
            fn.body.loc.start.line,
            exported || scopeAll,
            fn,
            outer,
          );
        }
      },
      MethodDefinition(node) {
        if (node.kind !== 'method' || node.accessibility === 'private' || node.key.type === 'PrivateIdentifier') return;
        const exported = isInExportedClass(node);
        checkDeclaration(
          node,
          describeKind('method', exported),
          node.loc.start.line,
          node.value.body.loc.start.line,
          exported || scopeAll,
          node.value,
        );
      },
    };
  },
};

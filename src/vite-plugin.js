import path from 'node:path';
import { parse } from '@babel/parser';
import traverseModule from '@babel/traverse';
import generateModule from '@babel/generator';
import * as t from '@babel/types';

const traverse = traverseModule.default || traverseModule;
const generate = generateModule.default || generateModule;

const SOURCE_ATTRIBUTE = 'data-source-loc';
const DEFAULT_PREVIEW_RADIUS = 2;

function isReactSourceFile(id) {
  const filePath = id.split('?')[0];
  return /\.(jsx|tsx)$/.test(filePath) && !filePath.includes('node_modules');
}

function normalizePath(filePath, root) {
  const relativePath = path.relative(root, filePath);
  const displayPath = relativePath && !relativePath.startsWith('..') ? relativePath : filePath;
  return displayPath.replace(/\\/g, '/');
}

function getParserPlugins(id) {
  const plugins = ['jsx'];

  if (/\.tsx$/.test(id)) {
    plugins.push('typescript');
  }

  return plugins;
}

function getCodePreview(lines, lineNumber, radius = DEFAULT_PREVIEW_RADIUS) {
  if (!lineNumber) {
    return '';
  }

  const start = Math.max(1, lineNumber - radius);
  const end = Math.min(lines.length, lineNumber + radius);

  return lines
    .slice(start - 1, end)
    .map((line, index) => {
      const currentLine = start + index;
      const marker = currentLine === lineNumber ? '>' : ' ';
      return `${marker} ${String(currentLine).padStart(4, ' ')} | ${line}`;
    })
    .join('\n');
}

function getComponentName(jsxPath, filePath) {
  const functionParent = jsxPath.findParent((parentPath) => {
    return (
      parentPath.isFunctionDeclaration() ||
      parentPath.isFunctionExpression() ||
      parentPath.isArrowFunctionExpression() ||
      parentPath.isClassDeclaration() ||
      parentPath.isClassExpression()
    );
  });

  if (functionParent) {
    if (functionParent.node.id?.name) {
      return functionParent.node.id.name;
    }

    const variableParent = functionParent.findParent((parentPath) => parentPath.isVariableDeclarator());
    if (variableParent?.node.id?.name) {
      return variableParent.node.id.name;
    }

    const assignmentParent = functionParent.findParent((parentPath) => parentPath.isAssignmentExpression());
    if (assignmentParent?.node.left?.name) {
      return assignmentParent.node.left.name;
    }
  }

  return path.basename(filePath, path.extname(filePath));
}

function hasSourceAttribute(openingElement) {
  return openingElement.attributes.some((attribute) => {
    return t.isJSXAttribute(attribute) && attribute.name?.name === SOURCE_ATTRIBUTE;
  });
}

function addSourceAttribute(jsxPath, filePath, root, lines) {
  const openingElement = jsxPath.node.openingElement;

  if (!openingElement || hasSourceAttribute(openingElement)) {
    return;
  }

  const location = jsxPath.node.loc?.start || openingElement.loc?.start;
  if (!location) {
    return;
  }

  const sourceData = {
    fileName: path.basename(filePath),
    filePath: normalizePath(filePath, root),
    line: location.line,
    column: location.column + 1,
    componentName: getComponentName(jsxPath, filePath),
    codePreview: getCodePreview(lines, location.line)
  };

  openingElement.attributes.push(
    t.jsxAttribute(t.jsxIdentifier(SOURCE_ATTRIBUTE), t.stringLiteral(JSON.stringify(sourceData)))
  );
}

export function reactClickSource(options = {}) {
  let root = process.cwd();
  let enabled = process.env.NODE_ENV === 'development';

  return {
    name: 'vite-plugin-react-click-source',
    enforce: 'pre',
    configResolved(config) {
      root = config.root;
      enabled =
        options.enabled ??
        (config.mode === 'development' && process.env.NODE_ENV !== 'production');
    },
    transform(code, id) {
      if (!enabled || !isReactSourceFile(id)) {
        return null;
      }

      const filePath = id.split('?')[0];
      const lines = code.split(/\r?\n/);
      const ast = parse(code, {
        sourceType: 'module',
        sourceFilename: filePath,
        plugins: getParserPlugins(filePath)
      });

      traverse(ast, {
        JSXElement(jsxPath) {
          addSourceAttribute(jsxPath, filePath, root, lines);
        }
      });

      const result = generate(
        ast,
        {
          retainLines: true,
          sourceMaps: true,
          sourceFileName: filePath
        },
        code
      );

      return {
        code: result.code,
        map: result.map
      };
    }
  };
}

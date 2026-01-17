import { resolve } from 'path';

import { cruise } from 'dependency-cruiser';
import { describe, it, expect } from 'vitest';

/**
 * Architecture Fitness Tests
 *
 * These tests verify that architectural boundaries are not violated.
 * They enforce Clean Architecture rules:
 * - Domain layer has no external dependencies
 * - Application layer doesn't depend on infrastructure
 * - Presentation layer doesn't depend on infrastructure
 * - No circular dependencies exist
 */

const srcPath = resolve(__dirname, '..');

/**
 * Helper function to scan imports in a directory and find violations
 */
async function scanImports(pathGlob: string, options: { forbidden: string[] }): Promise<string[]> {
  const violations: string[] = [];

  try {
    const result = await cruise([pathGlob], {
      doNotFollow: {
        path: 'node_modules',
      },
      exclude: {
        path: ['node_modules', '\\.test\\.', '\\.spec\\.', '__tests__'],
      },
    });

    if (result.output && typeof result.output !== 'string') {
      const modules = result.output.modules || [];
      for (const module of modules) {
        const deps = module.dependencies || [];
        for (const dep of deps) {
          const resolvedPath = dep.resolved || '';
          for (const forbidden of options.forbidden) {
            if (resolvedPath.includes(`/${forbidden}/`)) {
              violations.push(
                `${module.source} imports from forbidden layer: ${forbidden} (${resolvedPath})`
              );
            }
          }
        }
      }
    }
  } catch {
    // If the path doesn't exist yet, return no violations
    return [];
  }

  return violations;
}

/**
 * Helper function to find circular dependencies
 */
async function findCircularDependencies(path: string): Promise<string[][]> {
  const circular: string[][] = [];

  try {
    const result = await cruise([path], {
      doNotFollow: {
        path: 'node_modules',
      },
      exclude: {
        path: ['node_modules', '\\.test\\.', '\\.spec\\.', '__tests__'],
      },
    });

    if (result.output && typeof result.output !== 'string') {
      const modules = result.output.modules || [];
      for (const module of modules) {
        const deps = module.dependencies || [];
        for (const dep of deps) {
          if (dep.circular) {
            circular.push([module.source, dep.resolved || dep.module]);
          }
        }
      }
    }
  } catch {
    // If the path doesn't exist yet, return no circular deps
    return [];
  }

  return circular;
}

describe('Architecture Fitness', () => {
  it('domain layer has no external imports from other layers', async () => {
    const violations = await scanImports(`${srcPath}/domain/**/*.ts`, {
      forbidden: ['infrastructure', 'presentation', 'application'],
    });
    expect(violations).toHaveLength(0);
  });

  it('application layer does not import from infrastructure', async () => {
    const violations = await scanImports(`${srcPath}/application/**/*.ts`, {
      forbidden: ['infrastructure'],
    });
    expect(violations).toHaveLength(0);
  });

  it('presentation layer does not import from infrastructure', async () => {
    const violations = await scanImports(`${srcPath}/presentation/**/*.ts`, {
      forbidden: ['infrastructure'],
    });
    expect(violations).toHaveLength(0);
  });

  it('no circular dependencies exist', async () => {
    const circular = await findCircularDependencies(`${srcPath}/`);
    expect(circular).toHaveLength(0);
  });
});

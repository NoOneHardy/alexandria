import eslint from '@eslint/js'
import prettier from 'eslint-config-prettier/flat'
import type { Linter } from 'eslint'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'
import angular from 'angular-eslint'

interface RestrictedPattern {
  regex: string
  message: string
}
interface RestrictedPath {
  name: string
  importNames?: string[]
  message: string
}

const processEnvImports: RestrictedPath[] = ['node:process', 'process'].map(
  (name) => ({
    name,
    importNames: ['env'],
    message: 'Read configuration from the backend config module.',
  }),
)

const noFrontend: RestrictedPattern = {
  regex: '(^@alexandria/frontend|(^|/)frontend/)',
  message:
    'The backend may not import from the frontend. Share code via common.',
}

const noBackend: RestrictedPattern = {
  regex: '(^@alexandria/backend|(^|/)backend/)',
  message:
    'The frontend may not import from the backend. Share code via common.',
}

const scriptFiles = ['**/*.ts', '**/*.js', '**/*.mjs', '**/*.cjs']

const noDeepModuleImport: RestrictedPattern = {
  regex: '(^|/)modules/[^/]+/(?!index\\.ts$)',
  message:
    "Import a feature module only through its public interface (its 'index.ts').",
}

const noDatabaseLayer: RestrictedPattern[] = [
  {
    regex: '^(drizzle-orm|drizzle-kit|better-sqlite3)(/|$)',
    message:
      'Adapters may not touch the database. Call a feature module instead.',
  },
  {
    regex: '(^|/)(db|database)(/|\\.ts$|$)',
    message:
      'Adapters may not touch the database. Call a feature module instead.',
  },
]

const backendSrc = 'backend/src'
const adapterFiles = [`${backendSrc}/http/**/*.ts`, `${backendSrc}/mcp/**/*.ts`]
const moduleNestingDepths = [1, 2, 3, 4, 5]

function moduleFilesAtDepth(depth: number): string {
  return `${backendSrc}/modules/*/${'*/'.repeat(depth - 1)}*.ts`
}

function noSiblingModuleDeepImport(depth: number): RestrictedPattern {
  return {
    regex: `^(\\.\\./){${String(depth)}}[^./][^/]*/(?!index\\.ts$)`,
    message: noDeepModuleImport.message,
  }
}

const configModule = `${backendSrc}/config.ts`

function restrictImports(
  files: string[],
  patterns: RestrictedPattern[],
  ignores: string[] = [],
  paths: RestrictedPath[] = processEnvImports,
): Linter.Config {
  return {
    files,
    ignores,
    rules: {
      'no-restricted-imports': ['error', { paths, patterns }],
    },
  }
}

export default defineConfig(
  globalIgnores(['**/dist/', '**/coverage/', '**/.angular/', '.claude/']),
  {
    files: scriptFiles,
    extends: [
      eslint.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        {
          'ts-ignore': true,
          'ts-nocheck': true,
          'ts-check': false,
          'ts-expect-error': 'allow-with-description',
        },
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'process',
          property: 'env',
          message: 'Read configuration from the backend config module.',
        },
      ],
    },
  },
  {
    files: ['**/*.js', '**/*.mjs', '**/*.cjs'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    files: ['frontend/**/*.ts'],
    extends: [angular.configs.tsRecommended],
    processor: angular.createProcessor(),
    rules: {
      '@angular-eslint/prefer-on-push-component-change-detection': [
        'error',
        { allowExplicitOnPush: false },
      ],
    },
  },
  {
    files: ['frontend/**/*.html'],
    extends: [
      angular.configs.templateRecommended,
      angular.configs.templateAccessibility,
    ],
    rules: {
      '@angular-eslint/template/no-positive-tabindex': 'error',
    },
  },
  restrictImports(['**/*.ts'], []),
  restrictImports(['frontend/**/*.ts'], [noBackend]),
  restrictImports(
    [`${backendSrc}/**/*.ts`],
    [noFrontend, noDeepModuleImport],
    [`${backendSrc}/modules/**`, ...adapterFiles, configModule],
  ),
  restrictImports([configModule], [noFrontend, noDeepModuleImport], [], []),
  restrictImports(adapterFiles, [
    noFrontend,
    noDeepModuleImport,
    ...noDatabaseLayer,
  ]),
  ...moduleNestingDepths.map((depth) =>
    restrictImports(
      [moduleFilesAtDepth(depth)],
      [noFrontend, noDeepModuleImport, noSiblingModuleDeepImport(depth)],
    ),
  ),
  restrictImports(
    ['common/src/**/*.ts'],
    [
      {
        regex: '^(?!zod(/|$)|\\./)',
        message:
          'common may import only Zod (and its own files via ./) so contracts stay portable.',
      },
    ],
    ['common/src/**/*.test.ts'],
  ),
  restrictImports(
    ['common/src/**/*.test.ts'],
    [
      {
        regex: '^(?!zod(/|$)|vitest(/|$)|\\./)',
        message:
          'common may import only Zod (and its own files via ./) so contracts stay portable.',
      },
    ],
  ),
  {
    files: [`${backendSrc}/**/*.ts`],
    rules: {
      'no-console': 'error',
    },
  },
  {
    files: [configModule],
    rules: {
      'no-restricted-properties': 'off',
    },
  },
  prettier,
)

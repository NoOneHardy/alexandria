import eslint from '@eslint/js'
import prettier from 'eslint-config-prettier/flat'
import type {Linter} from 'eslint'
import {defineConfig, globalIgnores} from 'eslint/config'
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

const useConfigModule = 'Read configuration from the backend config module.'
const noDatabaseAccess =
  'Adapters may not touch the database. Call a feature module instead.'
const commonStaysPortable =
  'common may import only Zod (and its own files via ./) so contracts stay portable.'
const renderingBelongsInE2e =
  'Frontend unit tests cover class logic only. Test rendering in the Playwright e2e suite.'

const processEnvImports: RestrictedPath[] = ['node:process', 'process'].map(
  (name) => ({
    name,
    importNames: ['env'],
    message: useConfigModule,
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

const tsAndJsFiles = ['**/*.ts', '**/*.js', '**/*.mjs', '**/*.cjs']

const noDeepModuleImport: RestrictedPattern = {
  regex: '(^|/)modules/[^/]+/(?!index\\.ts$)',
  message:
    "Import a feature module only through its public interface (its 'index.ts').",
}

const noDatabaseLayer: RestrictedPattern[] = [
  {
    regex: '^(drizzle-orm|drizzle-kit|better-sqlite3)(/|$)',
    message: noDatabaseAccess,
  },
  {
    regex: '(^|/)(db|database)(/|\\.ts$|$)',
    message: noDatabaseAccess,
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

interface ImportRestriction {
  files: string[]
  patterns: RestrictedPattern[]
  ignores?: string[]
  paths?: RestrictedPath[]
}

// A later config object's `no-restricted-imports` replaces, not merges with,
// an earlier one for the same file, so each block repeats the shared
// restrictions it still needs.
function restrictImports({
  files,
  patterns,
  ignores = [],
  paths = processEnvImports,
}: ImportRestriction): Linter.Config {
  return {
    files,
    ignores,
    rules: {
      'no-restricted-imports': ['error', {paths, patterns}],
    },
  }
}

export default defineConfig(
  globalIgnores(['**/dist/', '**/coverage/', '**/.angular/', '.claude/']),
  {
    files: tsAndJsFiles,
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
          message: useConfigModule,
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
      // A component with only a template is still an Angular component.
      '@typescript-eslint/no-extraneous-class': [
        'error',
        {allowWithDecorator: true},
      ],
      '@angular-eslint/prefer-on-push-component-change-detection': [
        'error',
        {allowExplicitOnPush: false},
      ],
      '@angular-eslint/component-selector': [
        'error',
        {type: 'element', prefix: 'alx', style: 'kebab-case'},
      ],
      '@angular-eslint/directive-selector': [
        'error',
        {type: 'attribute', prefix: 'alx', style: 'camelCase'},
      ],
    },
  },
  {
    files: ['frontend/**/*.spec.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'MemberExpression[property.name=/^(nativeElement|debugElement)$/]',
          message: renderingBelongsInE2e,
        },
        {
          selector:
            "CallExpression[callee.object.name='TestBed'][callee.property.name='createComponent']",
          message: renderingBelongsInE2e,
        },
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
      '@angular-eslint/template/prefer-self-closing-tags': 'error',
    },
  },
  restrictImports({files: ['**/*.ts'], patterns: []}),
  restrictImports({files: ['frontend/**/*.ts'], patterns: [noBackend]}),
  restrictImports({
    files: [`${backendSrc}/**/*.ts`],
    patterns: [noFrontend, noDeepModuleImport],
    ignores: [`${backendSrc}/modules/**`, ...adapterFiles, configModule],
  }),
  restrictImports({
    files: [configModule],
    patterns: [noFrontend, noDeepModuleImport],
    paths: [],
  }),
  restrictImports({
    files: adapterFiles,
    patterns: [noFrontend, noDeepModuleImport, ...noDatabaseLayer],
  }),
  ...moduleNestingDepths.map((depth) =>
    restrictImports({
      files: [moduleFilesAtDepth(depth)],
      patterns: [
        noFrontend,
        noDeepModuleImport,
        noSiblingModuleDeepImport(depth),
      ],
    }),
  ),
  restrictImports({
    files: ['common/src/**/*.ts'],
    patterns: [{regex: '^(?!zod(/|$)|\\./)', message: commonStaysPortable}],
    ignores: ['common/src/**/*.test.ts'],
  }),
  restrictImports({
    files: ['common/src/**/*.test.ts'],
    patterns: [
      {
        regex: '^(?!zod(/|$)|vitest(/|$)|\\./)',
        message: commonStaysPortable,
      },
    ],
  }),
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
  {
    files: ['common/src/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "ImportDeclaration[source.value='zod'] > ImportSpecifier[imported.name='z']",
          message:
            "Use `import * as z from 'zod'`, which lets the frontend bundle tree-shake Zod.",
        },
      ],
    },
  },
  prettier,
)

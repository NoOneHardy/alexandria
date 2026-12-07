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

const USE_CONFIG_MODULE = 'Read configuration from the backend config module.'
const NO_DATABASE_ACCESS =
  'Adapters may not touch the database. Call a feature module instead.'
const COMMON_STAYS_PORTABLE =
  'common may import only Zod (and its own files via ./) so contracts stay portable.'
const RENDERING_BELONGS_IN_E2E =
  'Frontend unit tests cover class logic only. Test rendering in the Playwright e2e suite.'

const processEnvImports: RestrictedPath[] = ['node:process', 'process'].map(
  (name) => ({
    name,
    importNames: ['env'],
    message: USE_CONFIG_MODULE
  })
)

const noFrontend: RestrictedPattern = {
  regex: '(^@alexandria/frontend|(^|/)frontend/)',
  message:
    'The backend may not import from the frontend. Share code via common.'
}

const noBackend: RestrictedPattern = {
  regex: '(^@alexandria/backend|(^|/)backend/)',
  message:
    'The frontend may not import from the backend. Share code via common.'
}

const tsAndJsFiles = ['**/*.ts', '**/*.js', '**/*.mjs', '**/*.cjs']

// Backend folders with an `index.ts` as their public interface.
const backendFeatures = ['accounts', 'auth', 'mcp']
const intoFeature = `(^|/)(${backendFeatures.join('|')})/`
const DEEP_FEATURE_IMPORT_MESSAGE =
  "Import a feature only through its public interface (its 'index.ts')."

const noDeepFeatureImport: RestrictedPattern = {
  regex: `${intoFeature}(?!index\\.ts$)`,
  message: DEEP_FEATURE_IMPORT_MESSAGE
}

// Specs and test helpers may also reach into another feature's `testing/`.
const noDeepFeatureImportButTesting: RestrictedPattern = {
  regex: `${intoFeature}(?!index\\.ts$|([^/]+/)*testing/)`,
  message: DEEP_FEATURE_IMPORT_MESSAGE
}

const noTestingImport: RestrictedPattern = {
  regex: '(^|/)testing/',
  message: 'Production code may not import test helpers.'
}

const noDatabaseLayer: RestrictedPattern[] = [
  {
    regex: '^(drizzle-orm|drizzle-kit|better-sqlite3)(/|$)',
    message: NO_DATABASE_ACCESS
  },
  {
    regex: '(^|/)db/',
    message: NO_DATABASE_ACCESS
  }
]

const BACKEND_SRC = 'backend/src'
const testFiles = [
  `${BACKEND_SRC}/**/*.spec.ts`,
  `${BACKEND_SRC}/**/testing/**`
]
const adapterFiles = [
  `${BACKEND_SRC}/**/routes/**/*.ts`,
  `${BACKEND_SRC}/**/tools/**/*.ts`
]
const CONFIG_MODULE = `${BACKEND_SRC}/config/load-config.ts`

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
  paths = processEnvImports
}: ImportRestriction): Linter.Config {
  return {
    files,
    ignores,
    rules: {
      'no-restricted-imports': ['error', {paths, patterns}]
    }
  }
}

export default defineConfig(
  globalIgnores(['**/dist/', '**/coverage/', '**/.angular/', '.claude/']),
  {
    files: tsAndJsFiles,
    extends: [
      eslint.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked
    ],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname
      }
    },
    rules: {
      curly: ['error', 'multi-line'],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        {
          'ts-ignore': true,
          'ts-nocheck': true,
          'ts-check': false,
          'ts-expect-error': 'allow-with-description'
        }
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'process',
          property: 'env',
          message: USE_CONFIG_MODULE
        }
      ]
    }
  },
  {
    files: ['**/*.js', '**/*.mjs', '**/*.cjs'],
    extends: [tseslint.configs.disableTypeChecked]
  },
  {
    files: ['{backend,frontend,common}/src/**/*.ts'],
    ignores: ['**/*.spec.ts', '**/testing/**'],
    rules: {
      '@typescript-eslint/consistent-type-assertions': [
        'error',
        {assertionStyle: 'never'}
      ]
    }
  },
  {
    files: ['frontend/**/*.ts'],
    extends: [angular.configs.tsRecommended],
    processor: angular.createProcessor(),
    rules: {
      // A component with only a template is still an Angular component.
      '@typescript-eslint/no-extraneous-class': [
        'error',
        {allowWithDecorator: true}
      ],
      '@angular-eslint/prefer-on-push-component-change-detection': [
        'error',
        {allowExplicitOnPush: false}
      ],
      '@angular-eslint/component-selector': [
        'error',
        {type: 'element', prefix: 'alx', style: 'kebab-case'}
      ],
      '@angular-eslint/directive-selector': [
        'error',
        {type: 'attribute', prefix: 'alx', style: 'camelCase'}
      ]
    }
  },
  {
    files: ['frontend/**/*.spec.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'MemberExpression[property.name=/^(nativeElement|debugElement)$/]',
          message: RENDERING_BELONGS_IN_E2E
        },
        {
          selector:
            "CallExpression[callee.object.name='TestBed'][callee.property.name='createComponent']",
          message: RENDERING_BELONGS_IN_E2E
        }
      ]
    }
  },
  {
    files: ['frontend/**/*.html'],
    extends: [
      angular.configs.templateRecommended,
      angular.configs.templateAccessibility
    ],
    rules: {
      '@angular-eslint/template/no-positive-tabindex': 'error',
      '@angular-eslint/template/prefer-self-closing-tags': 'error'
    }
  },
  restrictImports({files: ['**/*.ts'], patterns: []}),
  restrictImports({files: ['frontend/**/*.ts'], patterns: [noBackend]}),
  restrictImports({
    files: [`${BACKEND_SRC}/**/*.ts`],
    patterns: [noFrontend, noDeepFeatureImport, noTestingImport],
    ignores: [...testFiles, ...adapterFiles, CONFIG_MODULE]
  }),
  restrictImports({
    files: [CONFIG_MODULE],
    patterns: [noFrontend, noDeepFeatureImport, noTestingImport],
    paths: []
  }),
  restrictImports({
    files: adapterFiles,
    patterns: [
      noFrontend,
      noDeepFeatureImport,
      noTestingImport,
      ...noDatabaseLayer
    ],
    ignores: testFiles
  }),
  restrictImports({
    files: testFiles,
    patterns: [noFrontend, noDeepFeatureImportButTesting]
  }),
  restrictImports({
    files: ['common/src/**/*.ts'],
    patterns: [{regex: '^(?!zod(/|$)|\\./)', message: COMMON_STAYS_PORTABLE}],
    ignores: ['common/src/**/*.test.ts']
  }),
  restrictImports({
    files: ['common/src/**/*.test.ts'],
    patterns: [
      {
        regex: '^(?!zod(/|$)|vitest(/|$)|\\./)',
        message: COMMON_STAYS_PORTABLE
      }
    ]
  }),
  {
    files: [`${BACKEND_SRC}/**/*.ts`],
    rules: {
      'no-console': 'error'
    }
  },
  {
    files: [CONFIG_MODULE],
    rules: {
      'no-restricted-properties': 'off'
    }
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
            "Use `import * as z from 'zod'`, which lets the frontend bundle tree-shake Zod."
        }
      ]
    }
  },
  prettier
)

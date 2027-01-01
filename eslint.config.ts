import eslint from '@eslint/js'
import prettier from 'eslint-config-prettier/flat'
import type {ESLint, Linter} from 'eslint'
import {defineConfig, globalIgnores} from 'eslint/config'
import tseslint from 'typescript-eslint'
import angular from 'angular-eslint'
import checkFile from 'eslint-plugin-check-file'
import {createNodeResolver, importX} from 'eslint-plugin-import-x'
import vitest from '@vitest/eslint-plugin'
import {contributionKindSchema} from './common/src/contribution-kind-schema.ts'
import {ideaStageSchema} from './common/src/idea-stage-schema.ts'
import {ideaTypeSchema} from './common/src/idea-type-schema.ts'
import {braceWrappedBody} from './eslint/brace-wrapped-body.ts'
import {listFeatureFolders} from './eslint/list-feature-folders.ts'
import {oneExportPerFile} from './eslint/one-export-per-file.ts'
import {oneLineIfBody} from './eslint/one-line-if-body.ts'
import {publicTsdoc} from './eslint/public-tsdoc.ts'
import {roleFolders} from './eslint/role-folders.ts'
import {topLevelTypeReExport} from './eslint/top-level-type-re-export.ts'

// typescript-eslint's rule type doesn't match ESLint's; published plugins
// bridge the two with the same cast.
const alexandria = {
  rules: {
    'brace-wrapped-body': braceWrappedBody,
    'one-export-per-file': oneExportPerFile,
    'one-line-if-body': oneLineIfBody,
    'public-tsdoc': publicTsdoc,
    'role-folders': roleFolders,
    'top-level-type-re-export': topLevelTypeReExport
  } as unknown as ESLint.Plugin['rules']
}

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
  'common may import only Zod, mdast-util-from-markdown (and its own files via ./) so contracts and rules stay portable.'
const RENDERING_BELONGS_IN_E2E =
  'Frontend unit tests cover class logic only: test a component on its componentInstance and its rendering in the Playwright e2e suite.'

const STATE_HOW_TEXT_MATCHES =
  'Match the text exactly with `exact: true`; pass `exact: false` only for huge text.'
const MATCH_WITHOUT_REGEX =
  'A regular expression matches part of the text. Pass the text as a string with `exact: true`.'
const ONE_LOGIN_FORM =
  'Fill in the login form with `submitLoginForm`, which always sets a display name: without one, the login renames the Account other tests share.'
const STEADY_TEST =
  'Import `test` from `./test.ts`, which keeps a test from failing now and then (docs/agents/flaky-e2e.md).'
const NO_NETWORK_IDLE =
  '`networkidle` stays reached after the first load, so this waits for nothing. Wait for what the page shows, or end the session with `endSession`.'
const ONE_END_OF_SESSION =
  'End the session with the fixture `endSession`: an answer still on its way would set the session cookie again.'
const NO_FIXED_WAIT =
  'A fixed wait is too short on a busy machine. Wait for what the page shows.'
const RETRY_THE_READ =
  'This reads the page once, maybe too early. Use an assertion that retries, such as `toBeVisible`, `toHaveCount`, `toHaveText` or `expect.poll`.'
const READ_ONCE =
  '/^(is(Visible|Hidden|Enabled|Disabled|Editable|Checked)|count|textContent|innerText|inputValue|getAttribute|all(InnerTexts|TextContents))$/'
const TEXT_LOCATOR = '/^getBy(Text|Label|Placeholder|AltText|Title)$/'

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

const BACKEND_SRC = 'backend/src'
// Backend folders with an `index.ts` as their public interface.
const backendFeatures = listFeatureFolders(BACKEND_SRC, [
  'app',
  'config',
  'db',
  'shared'
])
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

// Leaves a spec the public interfaces, test helpers, types, the database's
// entry point and the constants that name a cookie or scope.
const noInternalsInSpecs: RestrictedPattern = {
  regex:
    '^\\.\\.?/(?!([^/]+/|\\.\\./)*(index\\.ts$|testing/|models/|open-database\\.ts$|mcp-scope\\.ts$|session-cookie-name\\.ts$))',
  message:
    'Test through a public interface. The one exception is in CODING_STANDARDS.md § Testing and needs the maintainer.'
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

const testFiles = [
  `${BACKEND_SRC}/**/*.spec.ts`,
  `${BACKEND_SRC}/**/testing/**`
]
// Backend specs that may call internal functions. A new one needs the
// maintainer's approval and has to meet the exception in CODING_STANDARDS.md
// § Testing. The first three are older than that exception.
const specsOfInternals = [
  `${BACKEND_SRC}/auth/authorization-server/create-oidc-adapter.spec.ts`,
  `${BACKEND_SRC}/config/parse-config.spec.ts`,
  `${BACKEND_SRC}/ideas/create-ideas.spec.ts`,
  `${BACKEND_SRC}/village/locate-neighbourhoods.spec.ts`
]
const adapterFiles = [
  `${BACKEND_SRC}/**/routes/**/*.ts`,
  `${BACKEND_SRC}/**/tools/**/*.ts`
]
const CONFIG_MODULE = `${BACKEND_SRC}/config/load-config.ts`

const FRONTEND_APP = 'frontend/src/app'
// Frontend feature folders, each entered only through its `<feature>.routes.ts`.
const frontendFeatures = listFeatureFolders(FRONTEND_APP, ['shared'])
const FRONTEND_APP_CONFIG = `${FRONTEND_APP}/app.config.ts`
const frontendTestFiles = ['**/*.spec.ts', '**/testing/**']

function forbidFeatureImports(
  features: string[],
  message: string
): RestrictedPattern[] {
  if (features.length === 0) return []
  return [{regex: `(^|/)(${features.join('|')})/`, message}]
}

const noFeatureImportButRoutes: RestrictedPattern = {
  regex: `(^|/)(${frontendFeatures.join('|')})/(?![^/]+\\.routes$)`,
  message:
    "The root may enter a feature only through its '<feature>.routes.ts'."
}

// Reports `import {FormControl} from '@angular/forms'`.
const noOldFormsApi: RestrictedPath = {
  name: '@angular/forms',
  message:
    'Build forms with Signal Forms from @angular/forms/signals, not the older forms APIs.'
}
const frontendPaths = [...processEnvImports, noOldFormsApi]

const noHttpOutsideServices: RestrictedPattern = {
  regex: '^@angular/common/http(/|$)',
  message:
    'Only *.service.ts files import @angular/common/http, its error types included. Move the request or the HTTP error mapping into a service.'
}

interface SyntaxRestriction {
  selector: string
  message: string
}

const NAME_ENUM_VALUES =
  'Name a stage, Idea type or Contribution kind through its schema enum, such as `ideaStageSchema.enum.shelved` or `contributionKindSchema.enum.note`.'
function literalRestrictions(
  values: readonly string[],
  property: string
): SyntaxRestriction[] {
  const literal = `/^(${values.join('|')})$/`
  return [
    `BinaryExpression[operator=/^[!=]==$/] > Literal[value=${literal}]`,
    `${property} > Literal.value[value=${literal}]`,
    `ConditionalExpression > Literal[value=${literal}]`,
    `SwitchCase > Literal.test[value=${literal}]`
  ].map((selector) => ({selector, message: NAME_ENUM_VALUES}))
}
// Kinds such as `captured` are common words, so only a `kind` property is held to the enum.
const enumLiteralRestrictions: SyntaxRestriction[] = [
  ...literalRestrictions(
    [...ideaStageSchema.options, ...ideaTypeSchema.options],
    'Property'
  ),
  ...literalRestrictions(
    contributionKindSchema.options,
    "Property[key.name='kind']"
  )
]

const injectedField =
  "PropertyDefinition[value.type='CallExpression'][value.callee.name='inject']"

const frontendSyntaxRestrictions: SyntaxRestriction[] = [
  ...enumLiteralRestrictions,
  {
    selector: `${injectedField}[readonly!=true]`,
    message: 'A field set with inject() is readonly.'
  },
  {
    selector: `${injectedField}:not([accessibility='private'], [accessibility='protected'])`,
    message:
      'A field set with inject() is private, or protected if the template uses it.'
  },
  {
    selector:
      "Decorator[expression.callee.name='Component'] > CallExpression > ObjectExpression > Property[key.name=/^(template|styles)$/]",
    message:
      'Put the template and styles in their own files (templateUrl, styleUrl).'
  }
]

const hasBinding = (name: string) => `:has(> BoundAttribute[name='${name}'])`

// A checkbox may be a one-click toggle that saves at once rather than a form
// value, which a selector can't tell apart, so checkboxes are left out.
const signalFormsTemplateRestrictions: SyntaxRestriction[] = [
  {
    // Reports `<form (ngSubmit)="save()">`.
    selector: `Element[name='form']:not(${hasBinding('formRoot')})`,
    message:
      'Bind the form with [formRoot] to a Signal Forms form that defines submission.action; without it, submitting reloads the page.'
  },
  {
    // Reports `<textarea></textarea>`.
    selector: `Element[name=/^(input|textarea|select)$/]:not(${hasBinding('formField')}):not(:has(> TextAttribute[name='type'][value='checkbox']))`,
    message:
      'Bind the control with [formField] to a field of a Signal Forms form, so its value lives in a form model.'
  }
]

const pageFocusTemplateRestriction: SyntaxRestriction = {
  // Reports `<h1>Ideas</h1>`.
  selector:
    "Element[name='h1']:not(:has(> TextAttribute[name='alxPageFocus']))",
  message:
    "Put alxPageFocus on the page's h1 and PageFocusDirective in the component's imports, so the focus moves to the h1 on a page change."
}

// Components and directives get their class suffix from angular-eslint.
const classSuffixes = {service: 'Service', pipe: 'Pipe'}

interface ImportRestriction {
  files: (string | string[])[]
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

// Services may use HttpClient, and specs and test helpers may also import
// `testing/`; everything else in `files` gets the full set.
function restrictFrontendImports(
  files: string,
  boundary: RestrictedPattern[]
): Linter.Config[] {
  const patterns = [noBackend, ...boundary]
  return [
    restrictImports({
      files: [files],
      patterns: [...patterns, noTestingImport, noHttpOutsideServices],
      ignores: [...frontendTestFiles, '**/*.service.ts', FRONTEND_APP_CONFIG],
      paths: frontendPaths
    }),
    restrictImports({
      files: [[files, '**/*.service.ts']],
      patterns: [...patterns, noTestingImport],
      paths: frontendPaths
    }),
    restrictImports({
      files: frontendTestFiles.map((testFiles) => [files, testFiles]),
      patterns,
      paths: frontendPaths
    })
  ]
}

function restrictFrontendSyntax(
  files: string,
  extraRestrictions: SyntaxRestriction[] = []
): Linter.Config {
  return {
    files: [files],
    ignores: frontendTestFiles,
    rules: {
      'no-restricted-syntax': [
        'error',
        ...frontendSyntaxRestrictions,
        ...extraRestrictions
      ]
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
    plugins: {alexandria},
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname
      }
    },
    rules: {
      curly: ['error', 'multi-line'],
      'alexandria/brace-wrapped-body': 'error',
      'alexandria/one-line-if-body': 'error',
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
    files: ['**/*.ts'],
    plugins: {'import-x': importX},
    settings: {
      'import-x/extensions': ['.ts'],
      'import-x/parsers': {'@typescript-eslint/parser': ['.ts']},
      'import-x/resolver-next': [createNodeResolver({extensions: ['.ts']})]
    },
    rules: {
      'import-x/no-cycle': 'error',
      // `no-cycle` skips `import {type X}` and `export {type X} from`, which
      // still load the module at runtime under `verbatimModuleSyntax`. These ask
      // for `import type` and `export type`.
      '@typescript-eslint/no-import-type-side-effects': 'error',
      'alexandria/top-level-type-re-export': 'error'
    }
  },
  {
    // The rule checks an object literal's keys against every member of its
    // contextual type. An `app.inject` payload includes string, so a `link` key
    // matches the deprecated `String.prototype.link`. Calls to deprecated
    // string methods are still reported.
    files: ['backend/src/**/testing/*-over-http.ts'],
    rules: {
      '@typescript-eslint/no-deprecated': [
        'error',
        {allow: [{from: 'lib', name: 'string'}]}
      ]
    }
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
      ],
      '@angular-eslint/component-class-suffix': 'error',
      '@angular-eslint/directive-class-suffix': 'error',
      '@angular-eslint/prefer-signals': 'error',
      '@angular-eslint/prefer-output-readonly': 'error',
      '@angular-eslint/consistent-component-styles': 'error',
      '@angular-eslint/relative-url-prefix': 'error',
      '@typescript-eslint/prefer-readonly': 'error'
    }
  },
  {
    files: [`${FRONTEND_APP}/**/*.{ts,html}`],
    plugins: {'check-file': checkFile},
    rules: {
      'check-file/filename-naming-convention': [
        'error',
        {'**/*.{ts,html}': 'KEBAB_CASE'},
        {ignoreMiddleExtensions: true}
      ],
      'check-file/folder-naming-convention': [
        'error',
        {[`${FRONTEND_APP}/**/`]: 'KEBAB_CASE'}
      ]
    }
  },
  {
    // The root component is the one component outside a `components/` folder.
    files: [`${FRONTEND_APP}/*/**/*.{ts,html}`],
    plugins: {'check-file': checkFile},
    rules: {
      'check-file/folder-match-with-fex': [
        'error',
        {
          '*.component.{ts,html}': '**/components/*/',
          '*.service.ts': '**/services/',
          '*.guard.ts': '**/guards/',
          '*.directive.ts': '**/directives/',
          '*.pipe.ts': '**/pipes/'
        }
      ]
    }
  },
  restrictFrontendSyntax(`${FRONTEND_APP}/**/*.ts`),
  restrictFrontendSyntax(`${FRONTEND_APP}/**/models/**/*.ts`, [
    {
      // Reports `export const IDEA_LABELS = {…}`.
      selector:
        "ExportNamedDeclaration[exportKind='value'][declaration.type!='TSEnumDeclaration']",
      message:
        'models/ holds types, interfaces and enums. Move a value into the file that uses it, or into the role folder it belongs to.'
    }
  ]),
  ...Object.entries(classSuffixes).map(([fileType, classSuffix]) =>
    restrictFrontendSyntax(`${FRONTEND_APP}/**/*.${fileType}.ts`, [
      {
        selector: `ClassDeclaration[id.name!=/${classSuffix}$/]`,
        message: `A class in a .${fileType}.ts file ends in ${classSuffix}.`
      }
    ])
  ),
  {
    files: ['{backend,frontend,common}/src/**/*.spec.ts'],
    plugins: {vitest},
    rules: {
      'vitest/no-identical-title': 'error',
      'vitest/expect-expect': ['error', {assertFunctionNames: ['expect*']}],
      'vitest/no-focused-tests': 'error'
    }
  },
  {
    files: ['{backend,frontend,common}/src/**/*.ts'],
    // A backend feature's `index.ts` re-exports its public interface.
    ignores: [`${BACKEND_SRC}/**/index.ts`],
    plugins: {alexandria},
    rules: {'alexandria/one-export-per-file': 'error'}
  },
  {
    files: [`${BACKEND_SRC}/**/*.ts`],
    plugins: {alexandria},
    rules: {
      'alexandria/role-folders': [
        'error',
        {
          root: BACKEND_SRC,
          roles: ['models', 'errors', 'routes', 'tools', 'tables', 'testing'],
          topics: ['auth/authorization-server', 'auth/upstream']
        }
      ]
    }
  },
  {
    files: backendFeatures.map(
      (feature) => `${BACKEND_SRC}/${feature}/**/*.ts`
    ),
    // Specs of other features import test helpers directly.
    ignores: ['**/testing/**'],
    plugins: {alexandria},
    rules: {'alexandria/public-tsdoc': ['error', {root: BACKEND_SRC}]}
  },
  {
    files: [`${FRONTEND_APP}/**/*.{ts,html}`],
    plugins: {alexandria},
    rules: {
      'alexandria/role-folders': [
        'error',
        {
          root: FRONTEND_APP,
          roles: [
            'components',
            'models',
            'services',
            'directives',
            'pipes',
            'guards',
            'validation',
            'scene',
            'testing'
          ]
        }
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
        }
      ]
    }
  },
  {
    files: ['e2e/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "CallExpression[callee.property.name='getByRole'] > ObjectExpression:has(> Property[key.name='name']:not([value.regex])):not(:has(> Property[key.name='exact']))",
          message: STATE_HOW_TEXT_MATCHES
        },
        {
          selector: `CallExpression[callee.property.name=${TEXT_LOCATOR}][arguments.length=1]:not([arguments.0.regex])`,
          message: STATE_HOW_TEXT_MATCHES
        },
        {
          selector: `CallExpression[callee.property.name=${TEXT_LOCATOR}] > ObjectExpression:not(:has(> Property[key.name='exact']))`,
          message: STATE_HOW_TEXT_MATCHES
        },
        {
          // Reports `getByRole('button', {name: /^Move/})`.
          selector:
            "CallExpression[callee.property.name='getByRole'] > ObjectExpression > Property[key.name='name'] > Literal[regex]",
          message: MATCH_WITHOUT_REGEX
        },
        {
          selector:
            "CallExpression[callee.property.name='getByLabel'][arguments.0.value='GitHub user ID']",
          message: ONE_LOGIN_FORM
        },
        {
          // Reports `getByText(/^Note:/)`.
          selector: `CallExpression[callee.property.name=${TEXT_LOCATOR}] > Literal.arguments[regex]`,
          message: MATCH_WITHOUT_REGEX
        },
        {
          selector: "Literal[value='networkidle']",
          message: NO_NETWORK_IDLE
        },
        {
          selector: "CallExpression[callee.property.name='waitForTimeout']",
          message: NO_FIXED_WAIT
        },
        {
          // Reports `expect(await row.isVisible())`.
          selector: `CallExpression[callee.name='expect'] > AwaitExpression > CallExpression[callee.property.name=${READ_ONCE}]`,
          message: RETRY_THE_READ
        },
        {
          // Reports `expect((await row.textContent())?.trim())`.
          selector: `CallExpression[callee.name='expect'] > :not(ArrowFunctionExpression).arguments AwaitExpression > CallExpression[callee.property.name=${READ_ONCE}]`,
          message: RETRY_THE_READ
        },
        {
          selector: "CallExpression[callee.property.name='clearCookies']",
          message: ONE_END_OF_SESSION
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
      '@angular-eslint/template/prefer-self-closing-tags': 'error',
      '@angular-eslint/template/no-inline-styles': 'error',
      '@angular-eslint/template/button-has-type': 'error',
      '@angular-eslint/template/prefer-ngsrc': 'error',
      '@angular-eslint/template/no-any': 'error',
      'no-restricted-syntax': [
        'error',
        ...signalFormsTemplateRestrictions,
        pageFocusTemplateRestriction
      ]
    }
  },
  {
    // Its h1 names the app, not a page.
    files: [`${FRONTEND_APP}/shared/components/shell/shell.component.html`],
    rules: {
      'no-restricted-syntax': ['error', ...signalFormsTemplateRestrictions]
    }
  },
  restrictImports({files: ['**/*.ts'], patterns: []}),
  restrictImports({
    files: ['e2e/**/*.ts'],
    patterns: [],
    ignores: ['e2e/test.ts'],
    paths: [
      ...processEnvImports,
      {name: '@playwright/test', importNames: ['test'], message: STEADY_TEST}
    ]
  }),
  restrictImports({
    files: ['frontend/**/*.ts'],
    patterns: [noBackend],
    paths: frontendPaths
  }),
  ...restrictFrontendImports(`${FRONTEND_APP}/*.ts`, [
    noFeatureImportButRoutes
  ]),
  restrictImports({
    files: [FRONTEND_APP_CONFIG],
    patterns: [noBackend, noFeatureImportButRoutes, noTestingImport],
    paths: frontendPaths
  }),
  ...restrictFrontendImports(
    `${FRONTEND_APP}/shared/**/*.ts`,
    forbidFeatureImports(
      frontendFeatures,
      'shared/ may not import from a feature. Move what it needs into shared/.'
    )
  ),
  ...frontendFeatures.flatMap((feature) =>
    restrictFrontendImports(
      `${FRONTEND_APP}/${feature}/**/*.ts`,
      forbidFeatureImports(
        frontendFeatures.filter((other) => other !== feature),
        'A feature may not import from another feature. Move what both need into shared/.'
      )
    )
  ),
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
    files: [`${BACKEND_SRC}/**/*.spec.ts`],
    patterns: [noFrontend, noDeepFeatureImportButTesting, noInternalsInSpecs],
    ignores: specsOfInternals
  }),
  restrictImports({
    files: ['common/src/**/*.ts'],
    patterns: [
      {
        regex: '^(?!(zod|mdast-util-from-markdown)(/|$)|\\./)',
        message: COMMON_STAYS_PORTABLE
      }
    ],
    ignores: ['common/src/**/*.spec.ts']
  }),
  restrictImports({
    files: ['common/src/**/*.spec.ts'],
    patterns: [
      {
        regex: '^(?!(zod|mdast-util-from-markdown|vitest)(/|$)|\\./)',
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
    files: [`${BACKEND_SRC}/**/*.ts`],
    ignores: testFiles,
    rules: {
      'no-restricted-syntax': ['error', ...enumLiteralRestrictions]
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

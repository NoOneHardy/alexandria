// The design lives in one theme module: frontend/src/theme. Everywhere else,
// styles take colours and fonts only from its tokens.
const themeOnly = {
  'color-no-hex': true,
  'color-named': 'never',
  'function-disallowed-list': [
    'rgb',
    'rgba',
    'hsl',
    'hsla',
    'hwb',
    'lab',
    'lch',
    'oklab',
    'oklch',
    'color',
    'color-mix',
    'light-dark'
  ],
  'declaration-property-value-allowed-list': {
    'font-family': ['/^var\\(--/'],
    font: ['/var\\(--/']
  },
  // Text takes a type role: `font: var(--alx-statement)`.
  'property-disallowed-list': ['font-size', 'font-weight', 'line-height'],
  'selector-pseudo-element-disallowed-list': ['ng-deep'],
  'declaration-no-important': true
}

export default {
  extends: ['stylelint-config-standard-scss'],
  ignoreFiles: ['**/dist/**', '**/node_modules/**', 'test-results/**'],
  rules: themeOnly,
  overrides: [
    {
      files: ['frontend/src/theme/**/*.scss'],
      rules: Object.fromEntries(
        Object.keys(themeOnly).map((rule) => [rule, null])
      )
    }
  ]
}

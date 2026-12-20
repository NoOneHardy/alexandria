import {ESLintUtils, type TSESTree} from '@typescript-eslint/utils'

// The counterpart of `@typescript-eslint/no-import-type-side-effects`, which
// leaves re-exports out.
export const topLevelTypeReExport = ESLintUtils.RuleCreator.withoutDocs({
  meta: {
    type: 'problem',
    messages: {
      loadsModule:
        'Write `export type {…} from`: with the type keyword inside the braces, the module still loads at runtime.'
    },
    schema: [],
    defaultOptions: []
  },
  create(context) {
    return {
      // Reports `export {type Account} from './account.ts'`.
      'ExportNamedDeclaration[source][exportKind="value"]'(
        node: TSESTree.ExportNamedDeclaration
      ) {
        if (node.specifiers.every(({exportKind}) => exportKind === 'type')) {
          context.report({node, messageId: 'loadsModule'})
        }
      }
    }
  }
})

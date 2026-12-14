import {
  AST_NODE_TYPES,
  ESLintUtils,
  type TSESTree
} from '@typescript-eslint/utils'

// `curly: multi-line` lets a one-line body sit below a wrapped condition.
// No fixer: moving the body up would only make Prettier wrap it again.
export const braceWrappedBody = ESLintUtils.RuleCreator.withoutDocs({
  meta: {
    type: 'layout',
    messages: {
      braces: 'Add braces: this body sits on its own line.'
    },
    schema: [],
    defaultOptions: []
  },
  create(context) {
    const source = context.sourceCode
    function check(body: TSESTree.Statement): void {
      if (body.type === AST_NODE_TYPES.BlockStatement) return
      const before = source.getTokenBefore(body)
      if (before !== null && before.loc.end.line < body.loc.start.line) {
        context.report({node: body, messageId: 'braces'})
      }
    }
    return {
      IfStatement(node) {
        check(node.consequent)
        // `else if` is a chain, not a body.
        if (
          node.alternate &&
          node.alternate.type !== AST_NODE_TYPES.IfStatement
        ) {
          check(node.alternate)
        }
      }
    }
  }
})

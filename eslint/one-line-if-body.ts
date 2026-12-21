import {AST_NODE_TYPES, ESLintUtils} from '@typescript-eslint/utils'

// Prettier's default print width: a longer line would wrap the body again.
const PRINT_WIDTH = 80

// A braceless body cannot hold a declaration, and a nested `if` would leave an
// `else` unclear about which `if` it belongs to.
const KEPT_IN_BRACES = new Set<AST_NODE_TYPES>([
  AST_NODE_TYPES.VariableDeclaration,
  AST_NODE_TYPES.FunctionDeclaration,
  AST_NODE_TYPES.ClassDeclaration,
  AST_NODE_TYPES.IfStatement
])

// The other direction of `brace-wrapped-body`: an `if` without `else` whose
// one-line body fits on the `if` line drops its braces.
export const oneLineIfBody = ESLintUtils.RuleCreator.withoutDocs({
  meta: {
    type: 'layout',
    fixable: 'code',
    messages: {
      braces: 'Drop the braces: this body fits on the `if` line.'
    },
    schema: [],
    defaultOptions: []
  },
  create(context) {
    const source = context.sourceCode
    return {
      IfStatement(node) {
        const block = node.consequent
        if (node.alternate !== null) return
        // The last `else if` of a chain keeps its braces like the branches above.
        const parent = node.parent
        if (
          parent.type === AST_NODE_TYPES.IfStatement &&
          parent.alternate === node
        ) {
          return
        }
        if (block.type !== AST_NODE_TYPES.BlockStatement) return
        const [statement] = block.body
        if (block.body.length !== 1 || statement === undefined) return
        if (KEPT_IN_BRACES.has(statement.type)) return
        if (statement.loc.start.line !== statement.loc.end.line) return
        if (source.getCommentsInside(block).length > 0) return
        const closingParen = source.getTokenBefore(block)
        if (closingParen === null) return
        if (node.loc.start.line !== closingParen.loc.end.line) return

        const head = source.text.slice(node.range[0], closingParen.range[1])
        const line = `${head} ${source.getText(statement)}`
        if (node.loc.start.column + line.length > PRINT_WIDTH) return

        context.report({
          node: block,
          messageId: 'braces',
          fix: (fixer) =>
            fixer.replaceTextRange(
              [closingParen.range[1], block.range[1]],
              ` ${source.getText(statement)}`
            )
        })
      }
    }
  }
})

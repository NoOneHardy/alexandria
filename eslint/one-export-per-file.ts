import {
  AST_NODE_TYPES,
  ESLintUtils,
  type TSESTree
} from '@typescript-eslint/utils'

type ExportNode =
  | TSESTree.ExportNamedDeclaration
  | TSESTree.ExportDefaultDeclaration
  | TSESTree.ExportAllDeclaration

// `z.infer<typeof accountSchema>`, `typeof accounts.$inferSelect` and
// `ReturnType<typeof createBrowser>` only restate the file's export.
function isDerivedType(declaration: TSESTree.ExportDeclaration): boolean {
  if (declaration.type !== AST_NODE_TYPES.TSTypeAliasDeclaration) return false
  const type = declaration.typeAnnotation
  if (type.type === AST_NODE_TYPES.TSTypeQuery) return true
  const typeArguments =
    type.type === AST_NODE_TYPES.TSTypeReference
      ? (type.typeArguments?.params ?? [])
      : []
  return (
    typeArguments.length === 1 &&
    typeArguments[0]?.type === AST_NODE_TYPES.TSTypeQuery
  )
}

// Overload signatures export one name several times, so names are counted.
function exportedNames(node: ExportNode): string[] {
  if (node.type === AST_NODE_TYPES.ExportDefaultDeclaration) return ['default']
  if (node.type === AST_NODE_TYPES.ExportAllDeclaration) return ['*']
  const declaration = node.declaration
  if (declaration === null) {
    return node.specifiers.map((specifier) =>
      specifier.exported.type === AST_NODE_TYPES.Identifier
        ? specifier.exported.name
        : specifier.exported.value
    )
  }
  if (isDerivedType(declaration)) return []
  if (declaration.type === AST_NODE_TYPES.VariableDeclaration) {
    return declaration.declarations.map((declarator) =>
      declarator.id.type === AST_NODE_TYPES.Identifier
        ? declarator.id.name
        : '{…}'
    )
  }
  if (declaration.id?.type === AST_NODE_TYPES.Identifier) {
    return [declaration.id.name]
  }
  return ['?']
}

export const oneExportPerFile = ESLintUtils.RuleCreator.withoutDocs({
  meta: {
    type: 'suggestion',
    messages: {
      second:
        'A file has at most one export. Move this one into its own file, named after it.'
    },
    schema: [],
    defaultOptions: []
  },
  create(context) {
    const names = new Set<string>()
    function count(node: ExportNode): void {
      for (const name of exportedNames(node)) names.add(name)
      if (names.size > 1) context.report({node, messageId: 'second'})
    }
    return {
      ExportNamedDeclaration: count,
      ExportDefaultDeclaration: count,
      ExportAllDeclaration: count
    }
  }
})

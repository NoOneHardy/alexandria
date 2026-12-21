import {existsSync, readFileSync} from 'node:fs'
import path from 'node:path'
import {AST_TOKEN_TYPES, ESLintUtils} from '@typescript-eslint/utils'

interface PublicTsdocOptions {
  root: string
}

function listPublicFiles(featureFolder: string): string[] {
  const index = path.join(featureFolder, 'index.ts')
  if (!existsSync(index)) return []
  // An `index.ts` holds nothing but re-exports, so every path is a public file.
  return [...readFileSync(index, 'utf8').matchAll(/ from '(.+)'/g)].map(
    ([, file = '']) => path.join(featureFolder, file)
  )
}

export const publicTsdoc = ESLintUtils.RuleCreator.withoutDocs<
  [PublicTsdocOptions],
  'internal'
>({
  meta: {
    type: 'suggestion',
    messages: {
      internal:
        "TSDoc is for a feature's public interface, and '{{feature}}/index.ts' does not re-export this file. Re-export the file if it belongs to that interface. Otherwise drop the comment, or write it with `//` if it says what the code can't."
    },
    schema: [
      {
        type: 'object',
        properties: {root: {type: 'string'}},
        required: ['root'],
        additionalProperties: false
      }
    ],
    defaultOptions: [{root: ''}]
  },
  create(context, [{root}]) {
    const rootFolder = path.join(import.meta.dirname, '..', root)
    const [feature = ''] = path
      .relative(rootFolder, context.filename)
      .split(path.sep)
    const publicFiles = listPublicFiles(path.join(rootFolder, feature))
    if (publicFiles.includes(context.filename)) return {}
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (
            comment.type === AST_TOKEN_TYPES.Block &&
            comment.value.startsWith('*')
          ) {
            context.report({
              loc: comment.loc,
              messageId: 'internal',
              data: {feature}
            })
          }
        }
      }
    }
  }
})

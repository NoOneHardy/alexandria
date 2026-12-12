import path from 'node:path'
import {ESLintUtils} from '@typescript-eslint/utils'

interface RoleFoldersOptions {
  root: string
  roles: string[]
  topics?: string[]
}

export const roleFolders = ESLintUtils.RuleCreator.withoutDocs<
  [RoleFoldersOptions],
  'notARole'
>({
  meta: {
    type: 'problem',
    messages: {
      notARole:
        "'{{folder}}/' is not a role folder ({{roles}}). A new folder needs the maintainer's approval in CODING_STANDARDS.md first."
    },
    schema: [
      {
        type: 'object',
        properties: {
          root: {type: 'string'},
          roles: {type: 'array', items: {type: 'string'}},
          topics: {type: 'array', items: {type: 'string'}}
        },
        required: ['root', 'roles'],
        additionalProperties: false
      }
    ],
    defaultOptions: [{root: '', roles: []}]
  },
  create(context, [{root, roles, topics = []}]) {
    const relative = path
      .relative(context.cwd, context.filename)
      .split(path.sep)
      .join('/')
    if (!relative.startsWith(`${root}/`)) return {}
    const folders = relative
      .slice(root.length + 1)
      .split('/')
      .slice(0, -1)
    const roleIndex = topics.includes(folders.slice(0, 2).join('/')) ? 2 : 1
    const folder = folders[roleIndex]
    if (folder === undefined || roles.includes(folder)) return {}
    return {
      Program(node) {
        context.report({
          node,
          messageId: 'notARole',
          data: {
            folder: folders.slice(0, roleIndex + 1).join('/'),
            roles: roles.join(', ')
          }
        })
      }
    }
  }
})

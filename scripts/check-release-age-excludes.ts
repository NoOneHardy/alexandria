import {execFileSync} from 'node:child_process'

const ownScopes = ['@no1hardy/', '@alexandria/']

const output = execFileSync(
  'pnpm',
  ['config', 'get', 'minimumReleaseAgeExclude', '--json'],
  {encoding: 'utf8'}
)
const excludes = (JSON.parse(output) ?? []) as string[]
const foreign = excludes.filter(
  (name) => !ownScopes.some((scope) => name.startsWith(scope))
)

if (foreign.length > 0) {
  process.stderr.write(
    `The minimum release age guards against supply-chain attacks. Pin an older version or wait instead of excluding:\n${foreign.join('\n')}\n`
  )
  process.exit(1)
}

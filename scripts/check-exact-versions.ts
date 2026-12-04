import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const repoRoot = resolve(import.meta.dirname, '..')
const workspaces = ['.', 'backend', 'common', 'frontend']
const dependencyFields = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
]
const exactVersion = /^(\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?|workspace:\*)$/

const ranges = workspaces.flatMap((workspace) => {
  const manifestPath = resolve(repoRoot, workspace, 'package.json')
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Record<
    string,
    Record<string, string> | undefined
  >
  return dependencyFields.flatMap((field) =>
    Object.entries(manifest[field] ?? {})
      .filter(([, version]) => !exactVersion.test(version))
      .map(
        ([name, version]) =>
          `${workspace}/package.json ${field}: ${name}@${version}`,
      ),
  )
})

if (ranges.length > 0) {
  process.stderr.write(
    `Pin dependencies to exact versions, without ^ or ~:\n${ranges.join('\n')}\n`,
  )
  process.exit(1)
}

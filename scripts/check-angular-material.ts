import {execFileSync} from 'node:child_process'
import {existsSync, readFileSync} from 'node:fs'
import {extname, resolve} from 'node:path'

// The app has controls of its own instead of Angular Material (ADR-0005).
const repoRoot = resolve(import.meta.dirname, '..')

// Its package, its tokens, its elements and classes, attribute selectors for
// them, and its symbols such as `MatDialog`.
const MATERIAL_USE =
  /@angular\/material|--(?:mat|mdc)-|\b(?:mat|mdc)-[a-z]|\[class[*^$~|]?=["']?(?:mat|mdc)|\[mat[A-Z]|\bMat[A-Z]/
// Names such as `matIndex` and `mat.color` are harmless in a script, where
// Material's own arrive through an import.
const MATERIAL_USE_BY_EXTENSION = new Map([
  // Its directives, such as `matInput`.
  ['.html', /\bmat[A-Z]/],
  // Its mixins, such as `mat.button-overrides`.
  ['.scss', /\bmat\.[a-z]/],
  ['.sass', /\bmat\.[a-z]/]
])
const CHECKED_EXTENSION = /\.(?:[cm]?[jt]s|html|s?css|sass|less|svg|json)$/
// This check itself, and the prototypes: they are records of the design.
const EXEMPT = /^(?:scripts\/check-angular-material\.ts$|docs\/design\/)/

function usesMaterial(file: string, line: string): boolean {
  return (
    MATERIAL_USE.test(line) ||
    (MATERIAL_USE_BY_EXTENSION.get(extname(file))?.test(line) ?? false)
  )
}

// New files count before they are staged. A deleted file is still tracked
// until then.
const files = execFileSync(
  'git',
  ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
  {cwd: repoRoot, encoding: 'utf8'}
)
  .split('\0')
  .filter(
    (file) =>
      CHECKED_EXTENSION.test(file) &&
      !EXEMPT.test(file) &&
      existsSync(resolve(repoRoot, file))
  )

const uses = files.flatMap((file) =>
  readFileSync(resolve(repoRoot, file), 'utf8')
    .split('\n')
    .flatMap((line, index) =>
      usesMaterial(file, line)
        ? [`${file}:${String(index + 1)}: ${line.trim()}`]
        : []
    )
)

if (uses.length > 0) {
  process.stderr.write(
    `Build controls of our own instead of using Angular Material (docs/adr/0005-own-controls-instead-of-angular-material.md):\n${uses.join('\n')}\n`
  )
  // `process.exit` would cut off a long list that is still being written.
  process.exitCode = 1
}

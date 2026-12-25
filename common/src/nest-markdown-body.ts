import {fromMarkdown} from 'mdast-util-from-markdown'
import {MAX_HEADING_DEPTH} from './max-heading-depth.ts'

type MarkdownNode =
  | ReturnType<typeof fromMarkdown>
  | ReturnType<typeof fromMarkdown>['children'][number]
type Heading = Extract<MarkdownNode, {type: 'heading'}>

export function nestMarkdownBody(
  body: string,
  topHeadingDepth: number
): string {
  const tree = fromMarkdown(body)
  const headings = findHeadings(tree)
  const shift = topHeadingDepth - Math.min(...headings.map(({depth}) => depth))
  const openFence = findOpenFence(tree, body)
  const nested = headings.reduceRight((written, {depth, position}) => {
    const start = position?.start.offset ?? 0
    const end = position?.end.offset ?? 0
    const marks = '#'.repeat(Math.min(depth + shift, MAX_HEADING_DEPTH))
    const heading = written.slice(start, end)
    const rewritten =
      position?.start.line === position?.end.line
        ? heading.replace(/^#+/, marks)
        : writeSetextAsAtx(heading, marks, (position?.start.column ?? 1) - 1)
    return written.slice(0, start) + rewritten + written.slice(end)
  }, body)
  return openFence === null ? nested : `${nested}\n${openFence}`
}

function findOpenFence(
  tree: ReturnType<typeof fromMarkdown>,
  body: string
): string | null {
  const last = tree.children.at(-1)
  if (last?.type !== 'code') return null
  const [opening = '', ...rest] = splitLines(
    body.slice(last.position?.start.offset, last.position?.end.offset)
  )
  const fence = /^ {0,3}(`{3,}|~{3,})/.exec(opening)?.[1]
  if (fence === undefined) return null
  const closing = new RegExp(
    `^ {0,3}${fence.charAt(0)}{${String(fence.length)},}[ \\t]*$`
  )
  return closing.test(rest.at(-1) ?? '') ? null : fence
}

function findHeadings(node: MarkdownNode): Heading[] {
  if (node.type === 'heading') return [node]
  return 'children' in node ? node.children.flatMap(findHeadings) : []
}

function writeSetextAsAtx(
  heading: string,
  marks: string,
  containerPrefixWidth: number
): string {
  const text = splitLines(heading)
    .slice(0, -1)
    .map((line) => {
      const containerPrefix =
        /^[ \t>]*/.exec(line.slice(0, containerPrefixWidth))?.[0] ?? ''
      return line.slice(containerPrefix.length).trim()
    })
    .join(' ')
  // A trailing run of # after a space would close an ATX heading and vanish.
  return `${marks} ${text.replace(/(^|[ \t])#(#*)$/, '$1\\#$2')}`
}

function splitLines(text: string): string[] {
  return text.split(/\r\n|\n|\r/)
}

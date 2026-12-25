import {fromMarkdown} from 'mdast-util-from-markdown'
import type {MarkdownBlock} from '../models/markdown-block'
import type {MarkdownInline} from '../models/markdown-inline'

type MarkdownRoot = ReturnType<typeof fromMarkdown>
type MarkdownNode = MarkdownRoot['children'][number]

interface Reading {
  markdown: string
  addressesByIdentifier: ReadonlyMap<string, string>
  /** How many more levels are read before the rest is shown as it was written. */
  levelsLeft: number
}

// Deeper nesting has no use, and thousands of levels would exhaust the stack.
const DEEPEST_NESTING = 20
const LINKABLE_PROTOCOLS = ['http:', 'https:', 'mailto:']

/**
 * Reads Markdown from outside into what can be shown without loading anything:
 * images become links, and HTML stays the text it was written as.
 */
export function parseMarkdown(markdown: string): MarkdownBlock[] {
  const root = fromMarkdown(markdown)
  return readBlocks(root.children, {
    markdown,
    addressesByIdentifier: collectAddresses(root),
    levelsLeft: DEEPEST_NESTING
  })
}

function collectAddresses(root: MarkdownRoot): ReadonlyMap<string, string> {
  const addresses = new Map<string, string>()
  const waitingNodes: MarkdownNode[] = root.children.toReversed()
  for (
    let node = waitingNodes.pop();
    node !== undefined;
    node = waitingNodes.pop()
  ) {
    // The first definition of an identifier counts.
    if (node.type === 'definition' && !addresses.has(node.identifier)) {
      addresses.set(node.identifier, node.url)
    }
    if ('children' in node) waitingNodes.push(...node.children.toReversed())
  }
  return addresses
}

function enterLevel(reading: Reading): Reading {
  return {...reading, levelsLeft: reading.levelsLeft - 1}
}

function readSource(node: MarkdownNode, {markdown}: Reading): MarkdownInline {
  return {
    kind: 'text',
    text: markdown.slice(node.position?.start.offset, node.position?.end.offset)
  }
}

function readBlocks(nodes: MarkdownNode[], reading: Reading): MarkdownBlock[] {
  if (reading.levelsLeft === 0) {
    return nodes.map((node) => ({
      kind: 'paragraph',
      content: [readSource(node, reading)]
    }))
  }
  const inner = enterLevel(reading)
  return nodes.flatMap((node): MarkdownBlock[] => {
    switch (node.type) {
      case 'heading':
        return [
          {
            kind: 'heading',
            level: node.depth,
            content: readInlines(node.children, inner)
          }
        ]
      case 'paragraph':
        return [{kind: 'paragraph', content: readInlines(node.children, inner)}]
      case 'code':
        return [{kind: 'code', text: node.value}]
      case 'html':
        return [
          {kind: 'paragraph', content: [{kind: 'text', text: node.value}]}
        ]
      case 'blockquote':
        return [{kind: 'quote', blocks: readBlocks(node.children, inner)}]
      case 'list':
        return [
          {
            kind: 'list',
            start: node.ordered === true ? (node.start ?? 1) : null,
            items: node.children.map((item) => readBlocks(item.children, inner))
          }
        ]
      case 'thematicBreak':
        return [{kind: 'rule'}]
      default:
        return []
    }
  })
}

function readInlines(
  nodes: MarkdownNode[],
  reading: Reading,
  insideLink = false
): MarkdownInline[] {
  if (reading.levelsLeft === 0) {
    return nodes.map((node) => readSource(node, reading))
  }
  const inner = enterLevel(reading)
  return nodes.flatMap((node): MarkdownInline[] => {
    switch (node.type) {
      case 'text':
      case 'html':
        return [{kind: 'text', text: node.value}]
      case 'inlineCode':
        return [{kind: 'code', text: node.value}]
      case 'break':
        return [{kind: 'break'}]
      case 'strong':
      case 'emphasis':
        return [
          {
            kind: node.type,
            content: readInlines(node.children, inner, insideLink)
          }
        ]
      case 'link':
        return linkTo(node.url, readInlines(node.children, inner, true))
      case 'linkReference':
        return linkTo(
          reading.addressesByIdentifier.get(node.identifier),
          readInlines(node.children, inner, true)
        )
      case 'image':
        return linkToImage(node.alt, node.url, insideLink)
      case 'imageReference':
        return linkToImage(
          node.alt,
          reading.addressesByIdentifier.get(node.identifier) ?? '',
          insideLink
        )
      default:
        return []
    }
  })
}

function linkToImage(
  description: string | null | undefined,
  address: string,
  insideLink: boolean
): MarkdownInline[] {
  const name = description?.trim() ?? ''
  const text: MarkdownInline = {
    kind: 'text',
    text: `Image: ${name === '' ? address : name}`
  }
  return insideLink ? [text] : linkTo(address, [text])
}

// An address in the text could otherwise run a script or lead into the app.
function linkTo(
  address: string | undefined,
  content: MarkdownInline[]
): MarkdownInline[] {
  return address !== undefined &&
    URL.canParse(address) &&
    LINKABLE_PROTOCOLS.includes(new URL(address).protocol)
    ? [{kind: 'link', address, content}]
    : content
}

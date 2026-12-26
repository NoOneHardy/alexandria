import type {MarkdownBlock} from '../models/markdown-block'
import {readInlineText} from './read-inline-text'

// What a part counts for beyond its characters, since a short one takes as much
// of the page as a long one.
const PART_LENGTH = 60

/**
 * The first parts of a document, about `maxLength` characters long, but at
 * least one. No part is cut, and none is a heading whose text is left out. The
 * answer is the same array when the document stays whole.
 */
export function shortenMarkdown(
  blocks: MarkdownBlock[],
  maxLength: number
): MarkdownBlock[] {
  let length = 0
  const firstTooMany = blocks.findIndex((block) => {
    length += PART_LENGTH + readText(block).length
    return length > maxLength
  })
  if (firstTooMany === -1) return blocks
  let end = Math.max(firstTooMany, 1)
  while (end > 1 && blocks[end - 1]?.kind === 'heading') end--
  return end === blocks.length ? blocks : blocks.slice(0, end)
}

function readText(block: MarkdownBlock): string {
  switch (block.kind) {
    case 'heading':
    case 'paragraph':
      return readInlineText(block.content)
    case 'code':
      return block.text
    case 'quote':
      return block.blocks.map(readText).join('')
    case 'list':
      return block.items.flat().map(readText).join('')
    case 'rule':
      return ''
  }
}

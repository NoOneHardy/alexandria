import type {MarkdownBlock} from '../models/markdown-block'
import type {MarkdownInline} from '../models/markdown-inline'
import {cutAtWord} from '../../shared/components/long-text/cut-at-word'
import {WHOLE_TEXT_FACTOR} from '../../shared/components/long-text/whole-text-factor'
import {readInlineText} from './read-inline-text'

// What a line counts for beyond its characters, since short ones take as much
// of the page as long ones.
const LINE_LENGTH = 60

/**
 * The start of a document, about `maxLength` characters long. The answer is
 * the same array when the document stays whole.
 */
export function shortenMarkdown(
  blocks: MarkdownBlock[],
  maxLength: number
): MarkdownBlock[] {
  return measureBlocks(blocks) <= maxLength * WHOLE_TEXT_FACTOR
    ? blocks
    : cutBlocks(blocks, maxLength)
}

function measureText(text: string): number {
  return text.length + (text.split('\n').length - 1) * LINE_LENGTH
}

function measureBlocks(blocks: MarkdownBlock[]): number {
  return blocks.reduce((length, block) => length + measureBlock(block), 0)
}

function measureBlock(block: MarkdownBlock): number {
  switch (block.kind) {
    case 'heading':
    case 'paragraph':
      return LINE_LENGTH + measureText(readInlineText(block.content))
    case 'code':
      return LINE_LENGTH + measureText(block.text)
    case 'quote':
      return measureBlocks(block.blocks)
    case 'list':
      return block.items.reduce(
        (length, item) => length + measureBlocks(item),
        0
      )
    case 'rule':
      return LINE_LENGTH
  }
}

function cutBlocks(
  blocks: MarkdownBlock[],
  maxLength: number
): MarkdownBlock[] {
  const kept = keepWhatFits(blocks, maxLength, measureBlock, cutBlock)
  while (kept.length > 1 && kept.at(-1)?.kind === 'heading') kept.pop()
  return kept
}

function cutBlock(block: MarkdownBlock, maxLength: number): MarkdownBlock[] {
  const textLength = maxLength - LINE_LENGTH
  switch (block.kind) {
    case 'heading':
    case 'paragraph':
      return textLength > 0
        ? [{...block, content: cutInlines(block.content, textLength)}]
        : []
    case 'code':
      return textLength > 0
        ? [{...block, text: cutText(block.text, textLength)}]
        : []
    case 'quote': {
      const cut = cutBlocks(block.blocks, maxLength)
      return cut.length > 0 ? [{...block, blocks: cut}] : []
    }
    case 'list': {
      const items = keepWhatFits(
        block.items,
        maxLength,
        measureBlocks,
        (item, itemLength) => {
          const cut = cutBlocks(item, itemLength)
          return cut.length > 0 ? [cut] : []
        }
      )
      return items.length > 0 ? [{...block, items}] : []
    }
    case 'rule':
      return []
  }
}

function cutInlines(
  content: MarkdownInline[],
  maxLength: number
): MarkdownInline[] {
  return keepWhatFits(
    content,
    maxLength,
    (inline) => measureText(readInlineText([inline])),
    cutInline
  )
}

function cutInline(
  inline: MarkdownInline,
  maxLength: number
): MarkdownInline[] {
  switch (inline.kind) {
    case 'text':
    case 'code':
      return [{...inline, text: cutText(inline.text, maxLength)}]
    case 'strong':
    case 'emphasis':
    case 'link':
      return [{...inline, content: cutInlines(inline.content, maxLength)}]
    case 'break':
      return []
  }
}

function cutText(text: string, maxLength: number): string {
  return keepWhatFits(
    text.split('\n'),
    maxLength + LINE_LENGTH,
    (line) => line.length + LINE_LENGTH,
    (line, length) =>
      length > LINE_LENGTH ? [cutAtWord(line, length - LINE_LENGTH)] : []
  ).join('\n')
}

function keepWhatFits<Part>(
  parts: Part[],
  maxLength: number,
  measure: (part: Part) => number,
  cut: (part: Part, maxLength: number) => Part[]
): Part[] {
  const kept: Part[] = []
  let left = maxLength
  for (const part of parts) {
    const length = measure(part)
    if (length > left) return left > 0 ? [...kept, ...cut(part, left)] : kept
    kept.push(part)
    left -= length
  }
  return kept
}

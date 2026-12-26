import {describe, expect, it} from 'vitest'
import {parseMarkdown} from './parse-markdown'
import {shortenMarkdown} from './shorten-markdown'

const PARAGRAPH = 'k'.repeat(140)

describe('shortenMarkdown', () => {
  it('leaves a document that fits as it is, up to the last character', () => {
    // Each paragraph counts for 60 characters more than it has.
    const blocks = parseMarkdown(`${PARAGRAPH}\n\n${PARAGRAPH}`)

    expect(shortenMarkdown(blocks, 400)).toBe(blocks)
    expect(shortenMarkdown(blocks, 399)).toEqual([blocks[0]])
  })

  it('ends after a whole list', () => {
    const list = '- Boils water\n'.repeat(10)
    const blocks = parseMarkdown(`${PARAGRAPH}\n\n${list}\n${PARAGRAPH}`)

    expect(shortenMarkdown(blocks, 620)).toBe(blocks)
    expect(shortenMarkdown(blocks, 500)).toEqual(blocks.slice(0, 2))
    expect(shortenMarkdown(blocks, 300)).toEqual(blocks.slice(0, 1))
  })

  it.each([
    'kettle '.repeat(1000),
    '- Boils water\n'.repeat(1000),
    `\`\`\`\n${'boil\n'.repeat(1000)}\`\`\``,
    `> ${'kettle '.repeat(1000)}`
  ])('shows a very long first part whole', (first) => {
    const blocks = parseMarkdown(`${first}\n\nIt boils water.`)

    expect(shortenMarkdown(blocks, 620)).toEqual([blocks[0]])
  })

  it('calls a document of one very long part whole', () => {
    const blocks = parseMarkdown('kettle '.repeat(1000))

    expect(shortenMarkdown(blocks, 620)).toBe(blocks)
  })

  it('does not end on a heading whose text is left out', () => {
    const blocks = parseMarkdown(
      `${PARAGRAPH}\n\n## Heat\n\n### Water\n\n${PARAGRAPH}`
    )

    expect(shortenMarkdown(blocks, 400)).toEqual([blocks[0]])
  })
})

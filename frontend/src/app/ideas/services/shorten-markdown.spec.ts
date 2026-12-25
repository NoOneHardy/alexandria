import {describe, expect, it} from 'vitest'
import {parseMarkdown} from './parse-markdown'
import {shortenMarkdown} from './shorten-markdown'

const WORD = 'kettle '

describe('shortenMarkdown', () => {
  it('leaves a document that fits as it is', () => {
    const blocks = parseMarkdown('# Kettle\n\nIt boils water.')

    expect(shortenMarkdown(blocks, 620)).toBe(blocks)
  })

  it('leaves a document only a little over the length as it is', () => {
    const blocks = parseMarkdown(WORD.repeat(95))

    expect(shortenMarkdown(blocks, 620)).toBe(blocks)
  })

  it('leaves out what comes after the length', () => {
    const paragraph = WORD.repeat(40).trim()
    const blocks = parseMarkdown(
      Array.from({length: 10}, () => paragraph).join('\n\n')
    )

    const shortened = shortenMarkdown(blocks, 620)

    expect(shortened[0]).toEqual(blocks[0])
    expect(shortened).toHaveLength(2)
  })

  it('cuts one very long paragraph at the end of a word', () => {
    expect(shortenMarkdown(parseMarkdown(WORD.repeat(1000)), 100)).toEqual([
      {
        kind: 'paragraph',
        content: [{kind: 'text', text: 'kettle kettle kettle kettle kettle …'}]
      }
    ])
  })

  it('shortens one very long list', () => {
    const [list] = shortenMarkdown(
      parseMarkdown('- Boils water\n'.repeat(1000)),
      620
    )

    expect(list?.kind === 'list' && list.items.length).toBe(8)
  })

  it('counts the lines of code, however short they are', () => {
    const [code] = shortenMarkdown(
      parseMarkdown(`\`\`\`\n${'b\n'.repeat(1000)}\`\`\``),
      620
    )

    expect(code?.kind === 'code' && code.text.split('\n').length).toBe(10)
  })

  it('cuts very long code', () => {
    const [code] = shortenMarkdown(
      parseMarkdown(`\`\`\`\n${'boil\n'.repeat(1000)}\`\`\``),
      620
    )

    expect(code?.kind === 'code' && code.text.length).toBeLessThan(620)
  })

  it('does not end on a heading whose text is left out', () => {
    const blocks = parseMarkdown(
      `${WORD.repeat(64)}\n\n## Heat\n\n${WORD.repeat(75)}`
    )

    expect(shortenMarkdown(blocks, 620)).toEqual([blocks[0]])
  })
})

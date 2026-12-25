import type {MarkdownInline} from '../models/markdown-inline'

/** The words of a piece of Markdown, without its formatting. */
export function readInlineText(content: MarkdownInline[]): string {
  return content
    .map((inline) => {
      switch (inline.kind) {
        case 'text':
        case 'code':
          return inline.text
        case 'break':
          return '\n'
        case 'strong':
        case 'emphasis':
        case 'link':
          return readInlineText(inline.content)
      }
    })
    .join('')
}

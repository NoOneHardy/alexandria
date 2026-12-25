import type {MarkdownInline} from './markdown-inline'

/**
 * A part of a Markdown document as the app shows it. There is no kind for an
 * image or for HTML, so neither can ever be rendered.
 */
export type MarkdownBlock =
  | {kind: 'heading'; level: number; content: MarkdownInline[]}
  | {kind: 'paragraph'; content: MarkdownInline[]}
  | {kind: 'code'; text: string}
  | {kind: 'quote'; blocks: MarkdownBlock[]}
  /** `start` is the first number of a numbered list, and null without numbers. */
  | {kind: 'list'; start: number | null; items: MarkdownBlock[][]}
  | {kind: 'rule'}

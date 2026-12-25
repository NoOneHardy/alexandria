/** A piece of the text in a `MarkdownBlock`. No kind loads anything. */
export type MarkdownInline =
  | {kind: 'text' | 'code'; text: string}
  | {kind: 'break'}
  | {kind: 'strong' | 'emphasis'; content: MarkdownInline[]}
  | {kind: 'link'; address: string; content: MarkdownInline[]}

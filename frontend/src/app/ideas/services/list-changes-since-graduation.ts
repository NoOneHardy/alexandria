import type {Idea} from '@alexandria/common/idea-schema'
import {lifecycleStageSchema} from '@alexandria/common/lifecycle-stage-schema'
import {writeHandOffBrief} from '@alexandria/common/write-hand-off-brief'
import type {MarkdownBlock} from '../models/markdown-block'
import {parseMarkdown} from './parse-markdown'
import {readInlineText} from './read-inline-text'

const SECTION_LEVEL = 2

/** The parts of a Graduated Idea that its kept Hand-off Brief no longer shows as they are. */
export function listChangesSinceGraduation(idea: Idea): string[] {
  if (
    idea.stage !== lifecycleStageSchema.enum.graduated ||
    idea.handOffBrief === null
  ) {
    return []
  }
  const now = readSections(writeHandOffBrief(idea))
  const kept = readSections(idea.handOffBrief)
  return [...new Set([...now.keys(), ...kept.keys()])].filter(
    (name) => now.get(name) !== kept.get(name)
  )
}

// The text of each section by its heading. It is compared as it is read, not
// as it is written, because Hand-off Briefs kept from before punctuation was
// escaped would otherwise differ everywhere.
function readSections(handOffBrief: string): Map<string, string> {
  const sections = new Map<string, MarkdownBlock[]>()
  let current: MarkdownBlock[] = []
  for (const block of parseMarkdown(handOffBrief)) {
    if (block.kind === 'heading' && block.level <= SECTION_LEVEL) {
      const isTitle = block.level < SECTION_LEVEL
      current = isTitle ? [block] : []
      sections.set(isTitle ? 'Title' : readInlineText(block.content), current)
    } else {
      current.push(block)
    }
  }
  return new Map(
    [...sections].map(([name, blocks]) => [name, JSON.stringify(blocks)])
  )
}

import {Pipe, type PipeTransform} from '@angular/core'
import {ASSUMPTION_STATE_LABELS} from '@alexandria/common/assumption-state-labels'
import {assumptionStateSchema} from '@alexandria/common/assumption-state-schema'
import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Contribution} from '@alexandria/common/contribution-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import {scaleSchema} from '@alexandria/common/scale-schema'
import {STAGE_LABELS} from '../models/stage-labels'

// A Contribution stores the raw value it set; show its label, or the value
// itself should it ever be one the labels don't know.
function findLabel<Value extends string>(
  {options}: {options: readonly Value[]},
  labels: Record<Value, string>,
  value: string | null
): string {
  const known = options.find((option) => option === value)
  return known === undefined ? String(value) : labels[known]
}

@Pipe({name: 'contributionSummary'})
export class ContributionSummaryPipe implements PipeTransform {
  transform({kind, body, note, previousBody}: Contribution): string {
    switch (kind) {
      case 'note':
        return body
      case 'captured':
        return `Captured the Idea: ${body}`
      case 'title-changed':
        return `Renamed from "${String(previousBody)}" to "${body}"`
      case 'type-changed':
        return `Changed the Idea Type from ${findLabel(ideaTypeSchema, IDEA_TYPE_LABELS, previousBody)} to ${findLabel(ideaTypeSchema, IDEA_TYPE_LABELS, body)}`
      case 'question-added':
        return `Asked a Question: ${body}`
      case 'question-edited':
        return `Reworded a Question: ${body}`
      case 'question-answered':
        return `Answered a Question: ${body}`
      case 'question-reopened':
        return `Reopened a Question, setting aside the answer: ${body}`
      case 'blocking-changed':
        return body === 'blocking'
          ? 'Marked a Question Blocking'
          : 'Marked a Question not Blocking'
      case 'assumption-added':
        return `Added an Assumption: ${body}`
      case 'assumption-edited':
        return `Reworded an Assumption: ${body}`
      case 'assumption-state-changed': {
        const marked = `Marked an Assumption ${findLabel(assumptionStateSchema, ASSUMPTION_STATE_LABELS, body)}`
        return note === null ? marked : `${marked}, noting: ${note}`
      }
      case 'assumption-note-changed':
        return note === null
          ? 'Removed the note of an Assumption'
          : `Changed the note of an Assumption: ${note}`
      case 'problem-linked':
        return `Linked the Problem: ${body}`
      case 'problem-unlinked':
        return `Unlinked the Problem: ${body}`
      case 'stage-changed':
        return body === ideaStageSchema.enum.shelved
          ? 'Shelved the Idea'
          : `Moved the Idea to ${findLabel(ideaStageSchema, STAGE_LABELS, body)}`
      case 'scale-set':
        return `Set the Scale to ${findLabel(scaleSchema, SCALE_LABELS, body)}`
      case 'first-step-set':
        return `Set the First Step: ${body}`
      case 'first-step-cleared':
        return `Cleared the First Step: ${body}`
      case contributionKindSchema.enum.graduated:
        return `Graduated the Idea; the work continues at ${body}`
    }
  }
}

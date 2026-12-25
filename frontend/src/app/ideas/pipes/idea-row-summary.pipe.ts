import {Pipe, type PipeTransform} from '@angular/core'
import {ASSUMPTION_STATE_LABELS} from '@alexandria/common/assumption-state-labels'
import {assumptionStateSchema} from '@alexandria/common/assumption-state-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import type {IdeaRow} from '../models/idea-row'

const NONE_YET = 'None yet'

/** What a part of an Idea holds, in the one line its closed row shows. */
@Pipe({name: 'ideaRowSummary'})
export class IdeaRowSummaryPipe implements PipeTransform {
  transform(idea: Idea, row: IdeaRow): string {
    switch (row) {
      case 'problems':
        return idea.problems.map(({title}) => title).join(', ') || NONE_YET
      case 'scale':
        return idea.scale === null ? 'Not set yet' : SCALE_LABELS[idea.scale]
      case 'questions':
        return summariseQuestions(idea)
      case 'assumptions':
        return summariseAssumptions(idea)
      case 'first-step':
        return idea.firstStep ?? 'Not written yet'
      case 'links':
        return (
          idea.links.map(({linkedIdea}) => linkedIdea.title).join(', ') ||
          NONE_YET
        )
    }
  }
}

function summariseQuestions({questions}: Idea): string {
  if (questions.length === 0) return NONE_YET
  const open = questions.filter(({answer}) => answer === null).length
  return `${String(open)} open, ${String(questions.length - open)} answered`
}

function summariseAssumptions({assumptions}: Idea): string {
  return (
    assumptionStateSchema.options
      .map((state) => ({
        label: ASSUMPTION_STATE_LABELS[state],
        count: assumptions.filter((assumption) => assumption.state === state)
          .length
      }))
      .filter(({count}) => count > 0)
      .map(({label, count}) => `${String(count)} ${label}`)
      .join(', ') || NONE_YET
  )
}

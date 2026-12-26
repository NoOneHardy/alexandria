import {Pipe, type PipeTransform} from '@angular/core'
import {ASSUMPTION_STATE_LABELS} from '@alexandria/common/assumption-state-labels'
import {assumptionStateSchema} from '@alexandria/common/assumption-state-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import type {IdeaRow} from '../../shared/models/idea-row'
import {listNotes} from '../services/list-notes'
import {listOwnLinks} from '../services/list-own-links'
import {DayLabelPipe} from '../../shared/pipes/day-label.pipe'

const NONE_YET = 'None yet'
const dayLabel = new DayLabelPipe()

/** What a part of an Idea holds, in the one line its closed row shows. */
@Pipe({name: 'ideaRowSummary'})
export class IdeaRowSummaryPipe implements PipeTransform {
  transform(idea: Idea, row: IdeaRow): string {
    switch (row) {
      case 'hand-off-brief':
        return 'Ready to copy'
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
      case 'notes':
        return summariseNotes(idea)
      case 'links':
        return (
          listOwnLinks(idea)
            .map(({linkedIdea}) => linkedIdea.title)
            .join(', ') || NONE_YET
        )
    }
  }
}

function summariseQuestions({questions}: Idea): string {
  if (questions.length === 0) return NONE_YET
  const open = questions.filter(({answer}) => answer === null).length
  return `${String(open)} open, ${String(questions.length - open)} answered`
}

function summariseNotes({contributions}: Idea): string {
  const notes = listNotes(contributions)
  const [newest] = notes
  if (newest === undefined) return NONE_YET
  const count = String(notes.length)
  return newest.createdAt === null
    ? count
    : `${count}, last ${dayLabel.transform(newest.createdAt)}`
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

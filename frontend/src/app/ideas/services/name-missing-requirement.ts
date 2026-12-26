import type {Idea} from '@alexandria/common/idea-schema'
import type {StageRequirement} from '@alexandria/common/stage-requirement-schema'
import {listOpenBlockingQuestions} from '../../shared/services/list-open-blocking-questions'

/** What to do about a requirement, on the button that opens its form. */
export function nameMissingRequirement(
  requirement: StageRequirement,
  idea: Pick<Idea, 'questions'>
): string {
  switch (requirement) {
    case 'problem':
      return 'Link a Problem'
    case 'scale':
      return 'Choose the Scale'
    case 'answered-blocking-questions': {
      const openCount = listOpenBlockingQuestions(idea).length
      return openCount === 1
        ? 'Answer the Blocking Question'
        : `Answer ${openCount.toString()} Blocking Questions`
    }
    case 'first-step':
      return 'Write the First Step'
  }
}

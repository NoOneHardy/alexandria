import type {Page} from '@playwright/test'
import type {Idea} from '../common/src/idea-schema.ts'
import {changeIdea} from './change-idea.ts'
import {KETTLE_ASSUMPTION} from './kettle-assumption.ts'
import {KETTLE_REFUTING_NOTE} from './kettle-refuting-note.ts'

/** A page that shows the Idea already has to load it again. */
export async function addRefutedAssumptionOverApi(
  page: Page,
  idea: Idea
): Promise<Idea> {
  const changed = await changeIdea(page, idea, 'POST', 'assumptions', {
    text: KETTLE_ASSUMPTION
  })
  const added = changed.assumptions.find(({text}) => text === KETTLE_ASSUMPTION)
  return changeIdea(
    page,
    changed,
    'PUT',
    `assumptions/${added?.id ?? ''}/state`,
    {state: 'refuted', note: KETTLE_REFUTING_NOTE}
  )
}

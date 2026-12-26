import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {buildIdeaFormParts} from './build-idea-form-parts.ts'
import {openIdeaRow} from './open-idea-row.ts'

interface DraftForm {
  name: string
  row: string
  /** Opens the form once its row is open. */
  open: (page: Page) => Promise<void>
  save: string
  hasHint?: boolean
  /** What stands between the field and the buttons, the last one named. */
  choice?: {parts: readonly ComparedPart[]; last: string}
  appAddress?: ComparedScreen['appAddress']
  prototypeAddress?: string
}

/** The form for one text in a row of an Idea. */
export const buildDraftFormScreen = ({
  name,
  row,
  open,
  save,
  hasHint = false,
  choice,
  appAddress = ({partsIdea}) => partsIdea,
  prototypeAddress = '#/idea/pantry'
}: DraftForm): ComparedScreen => {
  const openForm = async (page: Page): Promise<void> => {
    await openIdeaRow(page, row)
    await open(page)
    await page.locator('main form').waitFor()
  }
  const hintParts: ComparedPart[] = hasHint
    ? [
        {
          name: 'Hint',
          below: 'Field',
          app: 'main form .note',
          prototype: 'main form .hint',
          leaveOut: ['width']
        }
      ]
    : []
  return {
    name,
    design: 'graduate-an-idea',
    appAddress,
    prepareApp: openForm,
    prototypeAddress,
    preparePrototype: openForm,
    parts: [
      ...buildIdeaFormParts(
        save,
        choice?.last ?? (hasHint ? 'Hint' : 'Field')
      ).map((part): ComparedPart =>
        part.name === 'Label'
          ? {...part, leaveOut: ['width', 'height']}
          : part.name === 'Form'
            ? {...part, leaveOut: ['space above', 'height']}
            : part
      ),
      {
        name: 'Field',
        below: 'Label',
        app: 'main form textarea',
        prototype: 'main form textarea',
        // It grows with its text.
        leaveOut: ['height']
      },
      ...hintParts,
      ...(choice?.parts ?? [])
    ]
  }
}

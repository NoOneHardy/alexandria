import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildDraftFormScreen} from './build-draft-form-screen.ts'

/** The state of an Assumption, chosen beside its note. */
export const ideaAssumptionStateFormScreen = buildDraftFormScreen({
  name: 'idea-assumption-state-form',
  row: 'Assumptions',
  open: async (page) => {
    await page
      .locator('li')
      .filter({hasText: 'Untested'})
      .getByRole('button', {name: /^More for “/})
      .click()
    await page.getByText('Change state or note', {exact: true}).click()
  },
  save: 'Save state',
  hasHint: true,
  choice: {
    last: 'Untested',
    parts: [
      {name: 'State', below: 'Hint', ...findOnBothSides('main form legend')},
      {
        name: 'Untested',
        below: 'State',
        app: 'main form .alx-option',
        prototype: 'main form .opt'
      },
      {
        name: 'Radio button',
        alongside: 'Untested',
        ...findOnBothSides('main form input[type=radio]')
      },
      {
        name: 'Text of Untested',
        alongside: 'Untested',
        app: 'main form .alx-option span',
        prototype: 'main form .opt span'
      }
    ]
  }
})

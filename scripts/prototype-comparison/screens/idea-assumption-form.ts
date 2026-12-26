import {buildDraftFormScreen} from './build-draft-form-screen.ts'

/** The form for a new Assumption. */
export const ideaAssumptionFormScreen = buildDraftFormScreen({
  name: 'idea-assumption-form',
  row: 'Assumptions',
  open: async (page) => {
    await page
      .getByRole('button', {name: 'Add an Assumption', exact: true})
      .click()
  },
  save: 'Add Assumption',
  hasHint: true
})

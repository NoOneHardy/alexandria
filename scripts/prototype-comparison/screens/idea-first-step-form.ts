import {buildDraftFormScreen} from './build-draft-form-screen.ts'

/** The form for the First Step. */
export const ideaFirstStepFormScreen = buildDraftFormScreen({
  name: 'idea-first-step-form',
  row: 'First Step',
  open: async (page) => {
    await page
      .getByRole('button', {name: 'Write the First Step', exact: true})
      .click()
  },
  save: 'Save First Step',
  hasHint: true,
  appAddress: ({exploredIdea}) => exploredIdea,
  prototypeAddress: '#/idea/drip'
})

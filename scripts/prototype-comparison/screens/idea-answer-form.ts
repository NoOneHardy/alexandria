import {buildDraftFormScreen} from './build-draft-form-screen.ts'

/** The form for the answer to a Question. */
export const ideaAnswerFormScreen = buildDraftFormScreen({
  name: 'idea-answer-form',
  row: 'Questions',
  open: async (page) => {
    await page
      .getByRole('button', {name: /^Answer: /})
      .first()
      .click()
  },
  save: 'Save answer'
})

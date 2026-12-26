import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'

const getDialog = (page: Page) => page.getByRole('dialog').last()

/** The dialog that shows an Idea, here a related one over the capture form. */
export const relatedIdeaScreen: ComparedScreen = {
  name: 'related-idea',
  design: 'capture-an-idea',
  appAddress: ({exploredIdea}) =>
    `/ideas(sheet:capture/ideas/${exploredIdea.split('/').at(-1) ?? ''})`,
  prepareApp: async (page) => {
    await getDialog(page).getByRole('term').first().waitFor()
  },
  prototypeAddress: '#/capture/look/drip',
  parts: [
    {
      name: 'Dialog with an Idea',
      app: getDialog,
      prototype: 'dialog.look',
      below: 'window',
      // What the Idea holds sets how high it is, and it stands in the middle.
      leaveOut: ['height', 'space above']
    },
    {
      name: 'Title of the Idea',
      alongside: 'Dialog with an Idea',
      app: '#related-idea-title',
      prototype: '#look-h',
      leaveOut: ['width', 'height']
    }
  ]
}

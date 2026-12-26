import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

const getDialog = (page: Page) => page.getByRole('dialog').last()

const parts: readonly ComparedPart[] = [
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
  },
  {
    name: 'Drawing of the Idea',
    alongside: 'Dialog with an Idea',
    app: '.alx-dialog-idea alx-building svg',
    prototype: '.lookhd .bld',
    leaveOut: ['icon color', 'icon line width', 'icon line ends']
  },
  {
    name: 'Stage of the Idea',
    below: 'Title of the Idea',
    app: '.alx-dialog-idea .kind',
    prototype: '.look .kind',
    leaveOut: ['width']
  },
  {
    name: 'Core Statement of the Idea',
    below: 'Drawing of the Idea',
    app: '.alx-dialog-idea .core-statement',
    prototype: '.lookcore',
    leaveOut: ['height']
  },
  {
    name: 'Problems of the Idea',
    below: 'Core Statement of the Idea',
    ...findOnBothSides((page) =>
      getDialog(page).getByText('Problems', {exact: true})
    )
  },
  {
    name: 'Heading above the kinds of Link',
    below: 'Problems of the Idea',
    app: '.alx-dialog-idea h3',
    prototype: '.look h3',
    // The prototype's Idea has as many facts as its example.
    leaveOut: ['space above']
  },
  {
    name: 'Kind of Link',
    below: 'Heading above the kinds of Link',
    app: '.alx-dialog-idea alx-link-type-choice button:first-child',
    prototype: '.look .rels button:first-child'
  },
  {
    name: 'Name of a kind of Link',
    alongside: 'Kind of Link',
    app: '.alx-dialog-idea alx-link-type-choice button:first-child .label',
    prototype: '.look .rels button:first-child b',
    leaveOut: ['width']
  },
  {
    name: 'Explanation of a kind of Link',
    below: 'Name of a kind of Link',
    app: '.alx-dialog-idea alx-link-type-choice button:first-child .alx-option-hint',
    prototype: '.look .rels button:first-child small',
    leaveOut: ['width']
  },
  {
    name: 'Last kind of Link',
    below: 'Heading above the kinds of Link',
    app: '.alx-dialog-idea alx-link-type-choice button:last-child',
    prototype: '.look .rels button:last-child'
  },
  {
    name: 'Back to your Idea',
    below: 'Last kind of Link',
    ...findOnBothSides((page) =>
      page.getByRole('button', {name: 'Back to your Idea', exact: true})
    )
  }
]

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
  parts
}

import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildTextPart} from './build-text-part.ts'

const getDialog = (page: Page) => page.getByRole('dialog').last()
const getButton = (name: string) => (page: Page) =>
  getDialog(page).getByRole('button', {name, exact: true})

const headParts: readonly ComparedPart[] = [
  {
    name: 'Dialog with a Problem',
    app: getDialog,
    prototype: 'dialog.look',
    below: 'window',
    // What the Problem holds sets how high it is, and it stands in the middle.
    leaveOut: ['height', 'space above']
  },
  {
    name: 'Title of the Problem',
    app: '#similar-problem-title',
    prototype: '#lookp-h',
    alongside: 'Dialog with a Problem',
    leaveOut: ['height']
  },
  {
    name: 'Statement of the Problem',
    app: '.alx-dialog-idea .statement',
    prototype: '.lookcore',
    below: 'Title of the Problem',
    leaveOut: ['height']
  }
]

const buildButtonParts = (above: string): ComparedPart[] => [
  {
    name: 'Open it instead',
    ...findOnBothSides(getButton('Open it instead')),
    below: above
  },
  {
    name: 'Back to your Problem',
    ...findOnBothSides(getButton('Back to your Problem')),
    below: above,
    after: 'Open it instead'
  }
]

const buildAddress = (problem: string): string =>
  `/problems(sheet:add-problem/problems/${problem.split('/').at(-1) ?? ''})`

const waitForProblem = (page: Page): Promise<void> =>
  getButton('Open it instead')(page).waitFor()

/** The dialog that shows a Problem over the form, with Ideas and without. */
export const similarProblemScreens: readonly ComparedScreen[] = [
  {
    name: 'similar-problem',
    design: 'problems',
    appAddress: ({problem}) => buildAddress(problem),
    prepareApp: waitForProblem,
    prototypeAddress: '#/add-problem/look/p1',
    parts: [
      ...headParts,
      {
        name: 'Number of Ideas',
        ...findOnBothSides((page) =>
          getDialog(page).getByRole('heading', {level: 3})
        ),
        below: 'Statement of the Problem',
        leaveOut: ['width']
      },
      {
        name: 'Ideas',
        app: '.alx-dialog-idea ul',
        prototype: '.look .dlist',
        below: 'Number of Ideas',
        leaveOut: ['height']
      },
      {
        name: 'First Idea',
        app: '.alx-dialog-idea li:first-child',
        prototype: '.look .dlist li:first-child',
        alongside: 'Ideas'
      },
      {
        name: 'Title of the first Idea',
        app: '.alx-dialog-idea li:first-child .alx-match-title',
        prototype: '.look .dlist li:first-child b',
        alongside: 'First Idea',
        leaveOut: ['width']
      },
      {
        name: 'Stage of the first Idea',
        app: '.alx-dialog-idea li:first-child .alx-match-note',
        prototype: '.look .dlist li:first-child small',
        below: 'Title of the first Idea',
        leaveOut: ['width']
      },
      ...buildButtonParts('Ideas')
    ]
  },
  {
    name: 'similar-problem-without-ideas',
    design: 'problems',
    appAddress: ({unusedProblem}) => buildAddress(unusedProblem),
    prepareApp: waitForProblem,
    prototypeAddress: '#/add-problem/look/p28',
    parts: [
      ...headParts,
      buildTextPart('No Ideas', 'No Ideas yet.', {
        below: 'Statement of the Problem'
      }),
      ...buildButtonParts('No Ideas')
    ]
  }
]

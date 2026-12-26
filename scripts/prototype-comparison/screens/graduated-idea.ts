import type {ComparedScreen} from '../compared-screen.ts'

const ROW = {app: 'alx-summary-row', prototype: '.halves .sec'}

/** The closed rows of a Graduated Idea, which stand beside what went along. */
export const graduatedIdeaScreen: ComparedScreen = {
  name: 'graduated-idea',
  design: 'graduate-an-idea',
  appAddress: ({graduatedIdea}) => graduatedIdea,
  prototypeAddress: '#/idea/pencil',
  parts: [
    {
      name: 'Rows',
      app: '.alx-summary-rows',
      prototype: '.halves .secs',
      below: 'window',
      // How many rows there are and what stands above them depends on the Idea.
      leaveOut: ['height', 'space above']
    },
    {name: 'First row', alongside: 'Rows', ...ROW},
    {
      name: 'Name of a row',
      alongside: 'First row',
      app: 'alx-summary-row .title',
      prototype: '.halves .sec .tt'
    }
  ]
}

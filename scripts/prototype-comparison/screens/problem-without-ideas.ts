import type {ComparedScreen} from '../compared-screen.ts'

/** An opened Problem whose street is still empty. */
export const problemWithoutIdeasScreen: ComparedScreen = {
  name: 'problem-without-ideas',
  design: 'problems',
  appAddress: ({unusedProblem}) => unusedProblem,
  prototypeAddress: '#/problem/p28',
  parts: [
    {
      // Its texts are short enough on both sides that this is its least height.
      name: 'Problem',
      app: (page) => page.getByRole('region', {name: 'Problem: '}),
      prototype: '.rcol',
      below: 'window',
      onlyOn: 'desktop'
    },
    {
      name: 'Statement',
      app: '.statement',
      prototype: '.pstate',
      below: 'window',
      // The Title above it may wrap.
      leaveOut: ['height', 'space above']
    },
    {
      name: 'Capture an Idea for this',
      app: (page) => page.getByText('Capture an Idea for this'),
      prototype: (page) => page.getByText('Capture an Idea for this'),
      below: 'Statement',
      leftToIssue: 509
    },
    {
      name: 'Empty street',
      app: '.empty-street',
      prototype: '.bare',
      below: 'Capture an Idea for this',
      // It fills what the statement leaves of the surface, and its text stands in
      // the middle.
      leaveOut: ['height', 'space inside top']
    },
    {
      name: 'Dashed Brick',
      app: '.empty-street svg',
      prototype: '.bare svg',
      alongside: 'Empty street',
      leaveOut: [
        'distance from the top of the part beside it',
        'icon color',
        'icon line width',
        'icon line ends'
      ]
    },
    {
      name: 'Text on the street',
      app: '.empty-street p',
      prototype: '.bare p',
      alongside: 'Empty street',
      leaveOut: ['distance from the top of the part beside it']
    }
  ]
}

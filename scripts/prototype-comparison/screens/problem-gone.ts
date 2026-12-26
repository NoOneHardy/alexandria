import type {ComparedScreen} from '../compared-screen.ts'
import {buildProblemsNoticeParts} from './build-problems-notice-parts.ts'

export const problemGoneScreen: ComparedScreen = {
  name: 'problem-gone',
  design: 'problems',
  appAddress: () => '/problems/gone',
  prototypeAddress: '#/problem/gone',
  parts: buildProblemsNoticeParts('Back to the Problems', (page) =>
    page.getByRole('link', {name: 'Back to the Problems', exact: true})
  )
}

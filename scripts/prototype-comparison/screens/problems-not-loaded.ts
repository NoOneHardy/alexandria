import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildProblemsNoticeParts} from './build-problems-notice-parts.ts'
import {showPrototypeState} from './show-prototype-state.ts'

export const problemsNotLoadedScreen: ComparedScreen = {
  name: 'problems-not-loaded',
  design: 'problems',
  appAddress: () => '/problems',
  prepareApp: async (page) => {
    await page.route('**/api/problems', (route) => route.abort())
    await page.reload()
    await page.locator('.alx-notice').waitFor()
  },
  prototypeAddress: '#/problems',
  preparePrototype: (page) => showPrototypeState(page, 'Nothing can be loaded'),
  parts: [
    ...buildProblemsNoticeParts('Try again', (page) =>
      page.getByRole('button', {name: 'Try again', exact: true})
    ),
    {
      // The arrow beside "Capture" takes its place.
      name: 'Add a Problem',
      ...findOnBothSides((page) =>
        page
          .getByRole('main')
          .getByRole('button', {name: 'Add a Problem', exact: true})
      ),
      alongside: 'Try again',
      leftToIssue: 508
    }
  ]
}

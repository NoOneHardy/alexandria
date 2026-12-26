import {openCapture} from '../../../e2e/open-capture.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {getAddAsNew} from '../../../e2e/get-add-as-new.ts'
import {findSheet} from './find-sheet.ts'
import {openProblemSearch} from './open-problem-search.ts'

/** No Problem fits, so what was typed can be added. */
export const captureProblemNoMatchScreen: ComparedScreen = {
  name: 'capture-problem-no-match',
  design: 'problems',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
    await openProblemSearch(page, 'zzz')
  },
  prototypeAddress: '#/capture',
  preparePrototype: (page) => openProblemSearch(page, 'zzz'),
  parts: [
    {
      name: 'Search',
      ...findOnBothSides((page) => findSheet(page).getByRole('searchbox')),
      below: 'window',
      // How far the form is scrolled follows from its content.
      leaveOut: ['space above']
    },
    {
      name: 'Nothing found',
      ...findOnBothSides((page) =>
        page.getByText('No Problem matches “zzz”.', {exact: true})
      ),
      below: 'Search'
    },
    {
      name: 'Add it as a new Problem',
      ...findOnBothSides((page) => getAddAsNew(findSheet(page), 'zzz')),
      below: 'Nothing found'
    },
    {
      name: 'Icon of Add it as a new Problem',
      ...findOnBothSides((page) =>
        getAddAsNew(findSheet(page), 'zzz').locator('svg')
      ),
      alongside: 'Add it as a new Problem'
    },
    {
      name: 'Close',
      ...findOnBothSides((page) =>
        findSheet(page).getByRole('button', {name: 'Close', exact: true})
      ),
      below: 'Add it as a new Problem'
    }
  ]
}

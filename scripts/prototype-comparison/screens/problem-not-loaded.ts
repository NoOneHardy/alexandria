import type {ComparedScreen} from '../compared-screen.ts'
import {problemsNotLoadedScreen} from './problems-not-loaded.ts'

/** The same card when the address names a Problem. */
export const problemNotLoadedScreen: ComparedScreen = {
  ...problemsNotLoadedScreen,
  name: 'problem-not-loaded',
  appAddress: ({problem}) => problem,
  prototypeAddress: '#/problem/p20'
}

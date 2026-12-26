import type {ComparedScreen} from '../compared-screen.ts'
import {linkedIdeasParts} from './linked-ideas-parts.ts'
import {openProblemMenuEntry} from './open-problem-menu-entry.ts'

/** A Problem that can't be deleted while Ideas are linked. */
export const deleteLinkedProblemScreen: ComparedScreen = {
  name: 'delete-linked-problem',
  design: 'problems',
  appAddress: ({problem}) => problem,
  prototypeAddress: '#/problem/p20',
  ...openProblemMenuEntry('Delete …'),
  parts: linkedIdeasParts
}

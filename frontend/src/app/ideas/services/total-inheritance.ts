import {assumptionStateSchema} from '@alexandria/common/assumption-state-schema'
import type {Inheritance} from '../models/inheritance'
import type {InheritedTotal} from '../models/inherited-total'

const {refuted} = assumptionStateSchema.enum

/** What a new Spark starts with, in numbers. */
export function totalInheritance({
  problems,
  questions,
  assumptions
}: Inheritance): InheritedTotal[] {
  const shared = problems.filter(({ideaCount}) => ideaCount > 1).length
  const blocking = questions.filter(({blocking}) => blocking).length
  const refutedCount = assumptions.filter(({state}) => state === refuted).length
  return [
    buildTotal(problems.length, 'Problem', shared, 'shared, counted once'),
    buildTotal(questions.length, 'open Question', blocking, 'Blocking'),
    buildTotal(assumptions.length, 'Assumption', refutedCount, 'Refuted')
  ]
}

function buildTotal(
  count: number,
  noun: string,
  standingOut: number,
  as: string
): InheritedTotal {
  return {
    count,
    noun: count === 1 ? noun : `${noun}s`,
    detail: standingOut === 0 ? null : `${String(standingOut)} ${as}`
  }
}

import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildTextPart} from './build-text-part.ts'

/**
 * What every screen outside the app shares: its name, its title and the street
 * of Buildings, which is nearly empty where the person can't go on.
 */
export function buildOutsideParts(
  title: string,
  street: 'lively' | 'dead end'
): ComparedPart[] {
  const drawings: ComparedPart[] = [
    {
      name: 'First brick',
      app: '.street .brick .wall',
      prototype: '.street .brick .b',
      alongside: 'Street'
    }
  ]
  if (street === 'lively') {
    drawings.push({
      name: 'Roof of the house',
      app: '.street .house .roof',
      prototype: '.street .house .r',
      alongside: 'Street'
    })
  }
  return [
    {
      name: 'Alexandria',
      app: '.alx-app-name',
      prototype: '.brand',
      below: 'window'
    },
    buildTextPart('Title', title, {below: 'Alexandria'}),
    {
      name: 'Street',
      ...findOnBothSides('.street'),
      below: 'window'
    },
    ...drawings
  ]
}

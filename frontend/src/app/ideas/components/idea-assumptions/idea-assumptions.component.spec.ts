import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import type {Assumption} from '@alexandria/common/assumption-schema'
import type {AssumptionState} from '@alexandria/common/assumption-state-schema'
import {describe, expect, it} from 'vitest'
import {ideaFormsProviders} from '../../services/idea-forms-providers'
import {IdeaAssumptionsComponent} from './idea-assumptions.component'

interface IdeaAssumptions {
  orderedAssumptions: Signal<Assumption[]>
}

function buildAssumption(id: string, state: AssumptionState): Assumption {
  return {id, text: `Assumption ${id}`, state, note: null}
}

describe('IdeaAssumptionsComponent', () => {
  it('lists the Refuted first, then the Untested, and else keeps the order', () => {
    TestBed.configureTestingModule({providers: [ideaFormsProviders]})
    const fixture = TestBed.createComponent(IdeaAssumptionsComponent)
    fixture.componentRef.setInput('assumptions', [
      buildAssumption('1', 'confirmed'),
      buildAssumption('2', 'untested'),
      buildAssumption('3', 'refuted'),
      buildAssumption('4', 'untested')
    ])

    const {orderedAssumptions} =
      fixture.componentInstance as unknown as IdeaAssumptions
    expect(orderedAssumptions().map(({id}) => id)).toEqual(['3', '2', '4', '1'])
  })
})

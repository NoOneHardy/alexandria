import {describe, expect, it} from 'vitest'
import {chooseBuildingForm} from './choose-building-form.ts'

describe('chooseBuildingForm', () => {
  it('refuses an Idea that is Shaped or further without a Scale, since no form fits it', () => {
    expect(() =>
      chooseBuildingForm({
        id: 'kettle',
        stage: 'shaped',
        shelvedFrom: null,
        scale: null
      })
    ).toThrow('Idea kettle is shaped without a Scale')
  })
})

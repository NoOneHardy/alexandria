import {signal, type Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {type FieldTree, form, validate} from '@angular/forms/signals'
import {beforeEach, describe, expect, it} from 'vitest'
import {FieldComponent} from './field.component'

interface Field {
  countShown: Signal<boolean>
  errors: Signal<{message?: string}[]>
  length: Signal<number>
  shownHint: Signal<string>
  tooLong: Signal<boolean>
}

describe('FieldComponent', () => {
  let fixture: ComponentFixture<FieldComponent<string>>
  let text: FieldTree<string>
  let field: Field

  beforeEach(() => {
    text = TestBed.runInInjectionContext(() =>
      form(signal(''), (path) => {
        validate(path, ({value}) =>
          value().trim().length > 10
            ? {kind: 'tooLong', message: 'Shorten it.'}
            : undefined
        )
      })
    )
    fixture = TestBed.createComponent<FieldComponent<string>>(FieldComponent)
    fixture.componentRef.setInput('label', 'Title')
    fixture.componentRef.setInput('field', text)
    fixture.componentRef.setInput('limit', 10)
    field = fixture.componentInstance as unknown as Field
  })

  it('shows the count of the trimmed text above 70% of the limit', () => {
    text().value.set(` ${'x'.repeat(7)} `)
    expect(field.countShown()).toBe(false)
    expect(fixture.componentInstance.describedBy()).toBeNull()

    text().value.set(` ${'x'.repeat(8)} `)
    expect(field.countShown()).toBe(true)
    expect(field.length()).toBe(8)
    expect(fixture.componentInstance.describedBy()).not.toBeNull()
  })

  it('shows no count without a limit', () => {
    fixture.componentRef.setInput('limit', undefined)
    text().value.set('x'.repeat(100))

    expect(field.countShown()).toBe(false)
    expect(field.tooLong()).toBe(false)
  })

  it('marks the count only of a text over the limit', () => {
    text().value.set('x'.repeat(10))
    expect(field.tooLong()).toBe(false)

    text().value.set('x'.repeat(11))
    expect(field.tooLong()).toBe(true)
  })

  it('is invalid only once it was touched', () => {
    text().value.set('x'.repeat(11))
    expect(fixture.componentInstance.invalid()).toBe(false)

    text().markAsTouched()
    expect(fixture.componentInstance.invalid()).toBe(true)
  })

  it('keeps its note as it is while a press that leaves it is held', async () => {
    const {componentInstance} = fixture
    text().value.set('x'.repeat(11))
    expect(componentInstance.invalid()).toBe(false)

    document.dispatchEvent(new PointerEvent('pointerdown'))
    text().markAsTouched()
    expect(componentInstance.invalid()).toBe(false)

    document.dispatchEvent(new PointerEvent('pointerup'))
    await expect.poll(() => componentInstance.invalid()).toBe(true)

    document.dispatchEvent(new PointerEvent('pointerdown'))
    text().value.set('')
    expect(componentInstance.invalid()).toBe(true)
    expect(field.errors()).toMatchObject([{message: 'Shorten it.'}])

    document.dispatchEvent(new PointerEvent('pointerup'))
    await expect.poll(() => componentInstance.invalid()).toBe(false)
  })

  it('shows another hint only once the press is over', async () => {
    const {componentInstance} = fixture
    expect(componentInstance.describedBy()).toBeNull()

    document.dispatchEvent(new PointerEvent('pointerdown'))
    fixture.componentRef.setInput('hint', 'Taken.')
    expect(field.shownHint()).toBe('')
    expect(componentInstance.describedBy()).toBeNull()

    document.dispatchEvent(new PointerEvent('pointerup'))
    await expect.poll(() => field.shownHint()).toBe('Taken.')
    expect(componentInstance.describedBy()).not.toBeNull()
  })

  it('is described by its hint', () => {
    fixture.componentRef.setInput('hint', 'A new one.')

    expect(fixture.componentInstance.describedBy()).not.toBeNull()
  })
})

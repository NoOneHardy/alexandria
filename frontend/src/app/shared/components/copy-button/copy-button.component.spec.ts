import {Clipboard} from '@angular/cdk/clipboard'
import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {CopyButtonComponent} from './copy-button.component'

const TOM_GITHUB_ID = '48210377'

interface CopyButton {
  outcome: Signal<'copied' | 'failed' | null>
  saysFailure: Signal<boolean>
  copy(): void
}

describe('CopyButtonComponent', () => {
  let fixture: ComponentFixture<CopyButtonComponent>
  let button: CopyButton
  let copiedTexts: string[]
  let copySucceeds: boolean
  let attempts: ('copied' | 'failed')[]

  beforeEach(() => {
    vi.useFakeTimers()
    copiedTexts = []
    copySucceeds = true
    TestBed.configureTestingModule({
      providers: [
        {
          provide: Clipboard,
          useValue: {
            copy: (text: string) => {
              copiedTexts.push(text)
              return copySucceeds
            }
          }
        }
      ]
    })
    fixture = TestBed.createComponent(CopyButtonComponent)
    fixture.componentRef.setInput('text', TOM_GITHUB_ID)
    fixture.componentRef.setInput('label', 'Copy ID')
    attempts = []
    fixture.componentInstance.copyAttempted.subscribe((outcome) => {
      attempts.push(outcome)
    })
    button = fixture.componentInstance as unknown as CopyButton
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('copies its text and says so for two seconds', () => {
    button.copy()

    expect(copiedTexts).toEqual(['48210377'])
    expect(button.outcome()).toBe('copied')
    vi.advanceTimersByTime(1999)
    expect(button.outcome()).toBe('copied')
    vi.advanceTimersByTime(1)
    expect(button.outcome()).toBeNull()
  })

  it('says so for two seconds when the clipboard refuses', () => {
    copySucceeds = false

    button.copy()

    expect(button.outcome()).toBe('failed')
    vi.advanceTimersByTime(2000)
    expect(button.outcome()).toBeNull()
  })

  it('leaves saying that it failed to its parent when asked to', () => {
    copySucceeds = false
    button.copy()
    expect(button.saysFailure()).toBe(true)

    fixture.componentRef.setInput('failureShownElsewhere', true)

    expect(button.saysFailure()).toBe(false)
  })

  it('tells its parent how each copy went', () => {
    button.copy()
    copySucceeds = false
    button.copy()

    expect(attempts).toEqual(['copied', 'failed'])
  })

  it('keeps saying so for two seconds after the latest of two copies', () => {
    button.copy()
    vi.advanceTimersByTime(1500)
    button.copy()
    vi.advanceTimersByTime(1500)

    expect(button.outcome()).toBe('copied')
  })
})

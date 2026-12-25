import {Clipboard} from '@angular/cdk/clipboard'
import {TestBed} from '@angular/core/testing'
import {describe, expect, it} from 'vitest'
import {CopyService} from './copy.service'

describe('CopyService', () => {
  function copyWhenClipboard(accepts: boolean, text: string) {
    const copiedTexts: string[] = []
    TestBed.configureTestingModule({
      providers: [
        {
          provide: Clipboard,
          useValue: {
            copy: (copied: string) => {
              copiedTexts.push(copied)
              return accepts
            }
          }
        }
      ]
    })
    return {outcome: TestBed.inject(CopyService).copy(text), copiedTexts}
  }

  it('copies the text and says so', () => {
    expect(copyWhenClipboard(true, '48210377')).toEqual({
      outcome: 'copied',
      copiedTexts: ['48210377']
    })
  })

  it('says when the clipboard refuses', () => {
    expect(copyWhenClipboard(false, '48210377').outcome).toBe('failed')
  })
})

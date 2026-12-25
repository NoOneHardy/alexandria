import {TestBed} from '@angular/core/testing'
import {MatDialog} from '@angular/material/dialog'
import {beforeEach, describe, expect, it} from 'vitest'
import {ConfirmationService} from './confirmation.service'

const DELETE_KETTLE = {
  title: 'Delete “Kettle”?',
  message: 'This can’t be undone.',
  confirmLabel: 'Delete for good',
  cancelLabel: 'Keep it',
  deletes: true
}

describe('ConfirmationService', () => {
  let confirmations: ConfirmationService
  let dialog: MatDialog

  beforeEach(() => {
    confirmations = TestBed.inject(ConfirmationService)
    dialog = TestBed.inject(MatDialog)
  })

  it('asks with what the final action says about itself', () => {
    void confirmations.confirm(DELETE_KETTLE)

    expect(dialog.openDialogs).toHaveLength(1)
    expect(dialog.openDialogs[0]?.componentInstance).toMatchObject({
      confirmation: DELETE_KETTLE
    })
  })

  it('says yes only when the person confirmed', async () => {
    const confirming = confirmations.confirm(DELETE_KETTLE)
    dialog.openDialogs[0]?.close(true)

    expect(await confirming).toBe(true)
  })

  it.each([false, undefined])(
    'says no when the dialog closes with %s, as on Escape',
    async (result) => {
      const confirming = confirmations.confirm(DELETE_KETTLE)
      dialog.openDialogs[0]?.close(result)

      expect(await confirming).toBe(false)
    }
  )
})

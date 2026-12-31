import {Dialog} from '@angular/cdk/dialog'
import {inject, Injectable} from '@angular/core'
import {firstValueFrom} from 'rxjs'
import {ConfirmDialogComponent} from '../components/confirm-dialog/confirm-dialog.component'
import {CONFIRMATION_TITLE_ID} from '../components/confirm-dialog/confirmation-title-id'
import type {Confirmation} from '../models/confirmation'

/**
 * For final actions that can't be refused. One that may be, such as while Ideas
 * keep a Problem from being deleted, needs a dialog of its own.
 */
@Injectable({providedIn: 'root'})
export class ConfirmationService {
  private readonly dialog = inject(Dialog)

  /**
   * Asks before a final action, one that can't be undone. Resolves to whether
   * the person confirmed: closing the dialog any other way is a no.
   */
  async confirm(confirmation: Confirmation): Promise<boolean> {
    const opened = this.dialog.open<boolean>(ConfirmDialogComponent, {
      data: confirmation,
      panelClass: ['alx-dialog', confirmation.panelClass ?? []].flat(),
      ariaLabelledBy: CONFIRMATION_TITLE_ID,
      restoreFocus: confirmation.returnFocusTo ?? true
    })
    return (await firstValueFrom(opened.closed)) === true
  }
}

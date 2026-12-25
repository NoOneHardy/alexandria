import {inject, Injectable} from '@angular/core'
import {MatDialog, MatDialogConfig} from '@angular/material/dialog'
import {firstValueFrom} from 'rxjs'
import {ConfirmDialogComponent} from '../components/confirm-dialog/confirm-dialog.component'
import type {Confirmation} from '../models/confirmation'

@Injectable({providedIn: 'root'})
export class ConfirmationService {
  private readonly dialog = inject(MatDialog)

  /**
   * Asks before a final action, one that can't be undone. Resolves to whether
   * the person confirmed: closing the dialog any other way is a no.
   */
  async confirm(confirmation: Confirmation): Promise<boolean> {
    const config = new MatDialogConfig<Confirmation>()
    config.data = confirmation
    if (confirmation.returnFocusTo !== undefined) {
      config.restoreFocus = confirmation.returnFocusTo
    }
    const confirmed: unknown = await firstValueFrom(
      this.dialog.open(ConfirmDialogComponent, config).afterClosed()
    )
    return confirmed === true
  }
}

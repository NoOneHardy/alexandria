import {DIALOG_DATA, DialogRef} from '@angular/cdk/dialog'
import {Component, inject} from '@angular/core'
import type {Confirmation} from '../../models/confirmation'
import {CONFIRMATION_TITLE_ID} from './confirmation-title-id'

@Component({
  selector: 'alx-confirm-dialog',
  templateUrl: './confirm-dialog.component.html'
})
export class ConfirmDialogComponent {
  protected readonly confirmation = inject<Confirmation>(DIALOG_DATA)
  protected readonly dialogRef = inject<DialogRef<boolean>>(DialogRef)
  protected readonly titleId = CONFIRMATION_TITLE_ID
}

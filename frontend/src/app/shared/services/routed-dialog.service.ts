import {Dialog, type DialogConfig, type DialogRef} from '@angular/cdk/dialog'
import {inject, Injectable, type TemplateRef} from '@angular/core'
import {filter} from 'rxjs'

/**
 * Opens dialogs that follow their address, such as a sheet: nothing but a
 * navigation closes them, so Escape only calls `leave`, which navigates.
 */
@Injectable({providedIn: 'root'})
export class RoutedDialogService {
  private readonly dialog = inject(Dialog)

  open(
    content: TemplateRef<unknown>,
    leave: () => void,
    config: Pick<
      DialogConfig,
      'ariaDescribedBy' | 'ariaLabelledBy' | 'autoFocus' | 'panelClass'
    >
  ): DialogRef {
    const opened = this.dialog.open(content, {
      ...config,
      disableClose: true,
      closeOnNavigation: false
    })
    opened.keydownEvents
      .pipe(filter(({key, isComposing}) => key === 'Escape' && !isComposing))
      .subscribe(leave)
    return opened
  }
}

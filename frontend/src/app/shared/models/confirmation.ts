import type {TemplateRef} from '@angular/core'

/** What the confirmation of a final action says. */
export interface Confirmation {
  title: string
  /** What the action changes for good, side effects elsewhere included. */
  message: string
  /**
   * What the message leads to, such as a list of what changes. The dialog then
   * starts with the focus on its title, so that everything is read first.
   */
  details?: TemplateRef<unknown>
  /** Names the result and says that it is final, such as "Delete for good". */
  confirmLabel: string
  cancelLabel: string
  /** A class on top of `alx-dialog`, where a prototype draws the dialog another way. */
  panelClass?: string
  /** A confirmation that deletes has a red button. */
  deletes: boolean
  /**
   * Takes the focus when the dialog closes. Only for a confirmation opened
   * from something that is gone by then, such as an entry of a menu.
   */
  returnFocusTo?: HTMLElement
}

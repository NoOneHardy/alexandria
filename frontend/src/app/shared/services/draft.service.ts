import {DOCUMENT, Injectable, inject} from '@angular/core'

const DRAFT_STORAGE_PREFIX = 'alexandria-draft:'
const INTERRUPTED_FORM_STORAGE_KEY = 'alexandria-interrupted-form'

/**
 * Text that isn't saved yet, kept for the browser tab under the key of its
 * form: it survives changing the page, reloading and logging in again after
 * the session ended. Logging out on purpose removes it.
 */
@Injectable({providedIn: 'root'})
export class DraftService {
  private readonly storage = inject(DOCUMENT).defaultView?.sessionStorage

  read(formKey: string): string | null {
    return this.storage?.getItem(DRAFT_STORAGE_PREFIX + formKey) ?? null
  }

  keep(formKey: string, text: string): void {
    this.storage?.setItem(DRAFT_STORAGE_PREFIX + formKey, text)
  }

  discard(formKey: string): void {
    this.storage?.removeItem(DRAFT_STORAGE_PREFIX + formKey)
  }

  listKeys(): string[] {
    return this.listStorageKeys().map((key) =>
      key.slice(DRAFT_STORAGE_PREFIX.length)
    )
  }

  /**
   * Remembers the form whose save the end of the session interrupted, so that
   * it stands open again once the person is back from logging in.
   */
  keepInterruptedForm(formKey: string): void {
    this.storage?.setItem(INTERRUPTED_FORM_STORAGE_KEY, formKey)
  }

  readInterruptedForm(): string | null {
    return this.storage?.getItem(INTERRUPTED_FORM_STORAGE_KEY) ?? null
  }

  forgetInterruptedForm(): void {
    this.storage?.removeItem(INTERRUPTED_FORM_STORAGE_KEY)
  }

  discardAll(): void {
    const storage = this.storage
    if (storage === undefined) return
    storage.removeItem(INTERRUPTED_FORM_STORAGE_KEY)
    this.listStorageKeys().forEach((key) => {
      storage.removeItem(key)
    })
  }

  private listStorageKeys(): string[] {
    return Object.keys(this.storage ?? {}).filter((key) =>
      key.startsWith(DRAFT_STORAGE_PREFIX)
    )
  }
}

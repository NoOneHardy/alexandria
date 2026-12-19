import {DOCUMENT, Injectable, inject} from '@angular/core'
import type {IdeaView} from '../models/idea-view'

const VIEW_STORAGE_KEY = 'alexandria-view'

@Injectable({providedIn: 'root'})
export class ViewPreferenceService {
  private readonly storage = inject(DOCUMENT).defaultView?.localStorage

  remember(view: IdeaView): void {
    this.storage?.setItem(VIEW_STORAGE_KEY, view)
  }

  readStartUrl(): string {
    return this.storage?.getItem(VIEW_STORAGE_KEY) === 'list'
      ? '/ideas'
      : '/village'
  }
}

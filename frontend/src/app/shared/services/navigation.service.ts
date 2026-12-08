import {DOCUMENT, Injectable, inject} from '@angular/core'

@Injectable({providedIn: 'root'})
export class NavigationService {
  private readonly document = inject(DOCUMENT)

  navigate(url: string): void {
    this.document.location.assign(url)
  }
}

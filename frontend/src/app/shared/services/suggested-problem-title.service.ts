import {Injectable} from '@angular/core'

/** Carries the Title someone searched for in vain to the form for a new Problem. */
@Injectable({providedIn: 'root'})
export class SuggestedProblemTitleService {
  private title = ''

  suggest(title: string): void {
    this.title = title
  }

  /** Hands it out once: every other way opens the form empty. */
  take(): string {
    const {title} = this
    this.title = ''
    return title
  }
}

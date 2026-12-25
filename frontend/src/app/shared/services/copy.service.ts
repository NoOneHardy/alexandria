import {Clipboard} from '@angular/cdk/clipboard'
import {Injectable, inject} from '@angular/core'
import type {CopyOutcome} from '../models/copy-outcome'

@Injectable({providedIn: 'root'})
export class CopyService {
  private readonly clipboard = inject(Clipboard)

  copy(text: string): CopyOutcome {
    return this.clipboard.copy(text) ? 'copied' : 'failed'
  }
}

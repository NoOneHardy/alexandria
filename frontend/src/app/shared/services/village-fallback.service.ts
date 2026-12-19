import {Injectable, signal} from '@angular/core'

@Injectable({providedIn: 'root'})
export class VillageFallbackService {
  private readonly unavailable = signal(false)
  readonly villageUnavailable = this.unavailable.asReadonly()

  reportVillageUnavailable(): void {
    this.unavailable.set(true)
  }

  dismissNotice(): void {
    this.unavailable.set(false)
  }
}

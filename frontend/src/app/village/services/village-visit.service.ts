import {Injectable, signal} from '@angular/core'
import type {Building} from '@alexandria/common/building-schema'
import type {MapView} from '../models/map-view'

/** What a person finds again on coming back to the Village from an Idea or a Problem. */
@Injectable({providedIn: 'root'})
export class VillageVisitService {
  readonly selected = signal<Pick<Building, 'ideaId' | 'title'> | null>(null)
  /** The day in the past the Village is shown on, or null for today. */
  readonly day = signal<number | null>(null)
  view: MapView | undefined
}

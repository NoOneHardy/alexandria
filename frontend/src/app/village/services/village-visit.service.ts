import {Injectable, signal} from '@angular/core'
import type {Building} from '@alexandria/common/building-schema'
import type {MapView} from '../models/map-view'

/** What a person finds again on coming back to the Village from an Idea or a Problem. */
@Injectable({providedIn: 'root'})
export class VillageVisitService {
  readonly selected = signal<Pick<Building, 'ideaId' | 'title'> | null>(null)
  view: MapView | undefined
}

import {Injectable} from '@angular/core'

const SERIES_MAX_COUNT = 2

/** Carries the last captured Ideas from "Capture another" to the form it opens. */
@Injectable({providedIn: 'root'})
export class CaptureSeriesService {
  private ideaIds: readonly string[] = []

  /** The ID of the Idea captured last comes first. */
  continueWith(ideaIds: readonly string[]): void {
    this.ideaIds = ideaIds.slice(0, SERIES_MAX_COUNT)
  }

  /** Hands them out once: "Capture" in the header starts anew. */
  take(): readonly string[] {
    const ideaIds = this.ideaIds
    this.ideaIds = []
    return ideaIds
  }
}

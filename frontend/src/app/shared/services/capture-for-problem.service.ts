import {inject, Injectable} from '@angular/core'
import type {LinkableProblem} from '../models/linkable-problem'
import {SheetService} from './sheet.service'

/** Opens the capture form for a Problem, which it carries there. */
@Injectable({providedIn: 'root'})
export class CaptureForProblemService {
  private readonly sheets = inject(SheetService)
  private problem: LinkableProblem | null = null

  async open(problem: LinkableProblem): Promise<void> {
    this.problem = problem
    await this.sheets.open('capture')
  }

  /** Hands it out once: "Capture" in the header starts without a Problem. */
  take(): LinkableProblem | null {
    const {problem} = this
    this.problem = null
    return problem
  }
}

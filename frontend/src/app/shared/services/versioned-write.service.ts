import {HttpErrorResponse} from '@angular/common/http'
import {Injectable} from '@angular/core'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import {firstValueFrom, type Observable} from 'rxjs'
import type {WriteOutcome} from '../models/write-outcome'

@Injectable({providedIn: 'root'})
export class VersionedWriteService {
  async send<T>(
    request: Observable<unknown>,
    parse: (body: unknown) => T
  ): Promise<WriteOutcome<T>> {
    try {
      return {status: 'saved', value: parse(await firstValueFrom(request))}
    } catch (error) {
      if (isStaleWrite(error)) return {status: 'conflict'}
      throw error
    }
  }

  /** Whether a write threw because what it was for was deleted meanwhile. */
  failedForGoneRecord(error: unknown): boolean {
    return error instanceof HttpErrorResponse && error.status === 404
  }
}

// A 409 with a problem type of its own, like a taken Title, is a refusal the
// caller tells apart; any other 409 means the version read was stale.
function isStaleWrite(error: unknown): boolean {
  if (!(error instanceof HttpErrorResponse) || error.status !== 409) {
    return false
  }
  const problem = problemDetailsSchema.safeParse(error.error)
  return !problem.success || problem.data.type === 'about:blank'
}

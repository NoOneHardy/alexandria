import {HttpErrorResponse} from '@angular/common/http'
import {Injectable} from '@angular/core'
import {ideaTitleTakenSchema} from '@alexandria/common/idea-title-taken-schema'
import type {TitleTakenOutcome} from '../models/title-taken-outcome'

@Injectable({providedIn: 'root'})
export class TitleTakenService {
  parseTitleTakenOutcome(
    error: unknown,
    readHolderId: (body: unknown) => string | undefined
  ): TitleTakenOutcome {
    const holderId = readHolderId(
      error instanceof HttpErrorResponse ? error.error : null
    )
    if (holderId === undefined) throw error
    return {status: 'title-taken', holderId}
  }

  parseIdeaTitleTakenOutcome(error: unknown): TitleTakenOutcome {
    return this.parseTitleTakenOutcome(
      error,
      (body) => ideaTitleTakenSchema.safeParse(body).data?.ideaId
    )
  }
}

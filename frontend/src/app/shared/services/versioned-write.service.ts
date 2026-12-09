import {HttpErrorResponse} from '@angular/common/http'
import {Injectable} from '@angular/core'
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
      if (error instanceof HttpErrorResponse && error.status === 409) {
        return {status: 'conflict'}
      }
      throw error
    }
  }
}

import {HttpClient, HttpErrorResponse} from '@angular/common/http'
import {Injectable, inject, signal} from '@angular/core'
import type {CreateProblem} from '@alexandria/common/create-problem-schema'
import {type Problem, problemSchema} from '@alexandria/common/problem-schema'
import {problemTitleTakenSchema} from '@alexandria/common/problem-title-taken-schema'
import type {RenameProblemBody} from '@alexandria/common/rename-problem-body-schema'
import {firstValueFrom} from 'rxjs'
import type {AddedProblem} from '../models/added-problem'
import type {TitleTakenOutcome} from '../models/title-taken-outcome'
import type {WriteOutcome} from '../models/write-outcome'
import {VersionedWriteService} from './versioned-write.service'
import {TitleTakenService} from './title-taken.service'

@Injectable({providedIn: 'root'})
export class ProblemsService {
  private readonly http = inject(HttpClient)
  private readonly versionedWrite = inject(VersionedWriteService)
  private readonly titleTaken = inject(TitleTakenService)
  private readonly writableLastAdded = signal<AddedProblem | null>(null)
  /** Tells the screen below the form that there is a new Problem. */
  readonly lastAdded = this.writableLastAdded.asReadonly()

  async list(): Promise<Problem[]> {
    return problemSchema
      .array()
      .parse(await firstValueFrom(this.http.get('/api/problems')))
  }

  async create(
    input: CreateProblem,
    {withIdea}: Pick<AddedProblem, 'withIdea'>
  ): Promise<{status: 'created'; value: Problem} | TitleTakenOutcome> {
    try {
      const value = problemSchema.parse(
        await firstValueFrom(this.http.post('/api/problems', input))
      )
      this.writableLastAdded.set({problem: value, withIdea})
      return {status: 'created', value}
    } catch (error) {
      return this.titleTaken.parseTitleTakenOutcome(
        error,
        readProblemTitleHolder
      )
    }
  }

  /** For a Problem that turned out to be added although the answer was lost. */
  acknowledgeAddition(added: AddedProblem): void {
    this.writableLastAdded.set(added)
  }

  rewrite(
    {id, version}: Pick<Problem, 'id' | 'version'>,
    statement: string
  ): Promise<WriteOutcome<Problem>> {
    return this.versionedWrite.send(
      this.http.put(`/api/problems/${id}`, {statement, version}),
      (body) => problemSchema.parse(body)
    )
  }

  async rename(
    {id, version}: Pick<Problem, 'id' | 'version'>,
    title: string
  ): Promise<WriteOutcome<Problem> | TitleTakenOutcome> {
    const body: RenameProblemBody = {title, version}
    try {
      return await this.versionedWrite.send(
        this.http.put(`/api/problems/${id}/title`, body),
        (saved) => problemSchema.parse(saved)
      )
    } catch (error) {
      return this.titleTaken.parseTitleTakenOutcome(
        error,
        readProblemTitleHolder
      )
    }
  }

  async delete(problemId: string): Promise<'deleted' | 'still-linked'> {
    try {
      await firstValueFrom(this.http.delete(`/api/problems/${problemId}`))
      return 'deleted'
    } catch (error) {
      if (!(error instanceof HttpErrorResponse)) throw error
      if (error.status === 409) return 'still-linked'
      // Someone else deleted it first.
      if (error.status === 404) return 'deleted'
      throw error
    }
  }
}

function readProblemTitleHolder(body: unknown): string | undefined {
  return problemTitleTakenSchema.safeParse(body).data?.problemId
}

import {HttpClient, HttpErrorResponse} from '@angular/common/http'
import {Injectable, inject} from '@angular/core'
import type {CreateProblem} from '@alexandria/common/create-problem-schema'
import {type Problem, problemSchema} from '@alexandria/common/problem-schema'
import {
  type ProblemWithLinkedIdeas,
  problemWithLinkedIdeasSchema
} from '@alexandria/common/problem-with-linked-ideas-schema'
import {firstValueFrom} from 'rxjs'
import type {WriteOutcome} from '../models/write-outcome'
import {VersionedWriteService} from './versioned-write.service'

@Injectable({providedIn: 'root'})
export class ProblemsService {
  private readonly http = inject(HttpClient)
  private readonly versionedWrite = inject(VersionedWriteService)

  async list(search = ''): Promise<Problem[]> {
    const trimmed = search.trim()
    const params: Record<string, string> =
      trimmed === '' ? {} : {search: trimmed}
    return problemSchema
      .array()
      .parse(await firstValueFrom(this.http.get('/api/problems', {params})))
  }

  async create(input: CreateProblem): Promise<Problem> {
    return problemSchema.parse(
      await firstValueFrom(this.http.post('/api/problems', input))
    )
  }

  async get(problemId: string): Promise<ProblemWithLinkedIdeas> {
    return problemWithLinkedIdeasSchema.parse(
      await firstValueFrom(this.http.get(`/api/problems/${problemId}`))
    )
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

  async delete(problemId: string): Promise<'deleted' | 'still-linked'> {
    try {
      await firstValueFrom(this.http.delete(`/api/problems/${problemId}`))
      return 'deleted'
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 409) {
        return 'still-linked'
      }
      throw error
    }
  }
}

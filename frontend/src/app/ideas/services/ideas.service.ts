import {HttpClient} from '@angular/common/http'
import {Injectable, inject, signal} from '@angular/core'
import type {CaptureIdea} from '@alexandria/common/capture-idea-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {LifecycleStage} from '@alexandria/common/lifecycle-stage-schema'
import type {Question} from '@alexandria/common/question-schema'
import {firstValueFrom} from 'rxjs'
import type {WriteOutcome} from '../../shared/models/write-outcome'
import {VersionedWriteService} from '../../shared/services/versioned-write.service'

type IdeaVersion = Pick<Idea, 'id' | 'version'>

@Injectable({providedIn: 'root'})
export class IdeasService {
  private readonly http = inject(HttpClient)
  private readonly versionedWrite = inject(VersionedWriteService)
  private readonly writableIdeas = signal<Idea[]>([])
  readonly ideas = this.writableIdeas.asReadonly()

  async load(): Promise<void> {
    const ideas = ideaSchema
      .array()
      .parse(await firstValueFrom(this.http.get('/api/ideas')))
    this.writableIdeas.set(ideas)
  }

  async capture(input: CaptureIdea): Promise<void> {
    const idea = ideaSchema.parse(
      await firstValueFrom(this.http.post('/api/ideas', input))
    )
    this.writableIdeas.update((ideas) => [...ideas, idea])
  }

  async get(ideaId: string): Promise<Idea> {
    return ideaSchema.parse(
      await firstValueFrom(this.http.get(`/api/ideas/${ideaId}`))
    )
  }

  linkProblem(
    {id, version}: IdeaVersion,
    problemId: string
  ): Promise<WriteOutcome<Idea>> {
    return this.versionedWrite.send(
      this.http.put(`/api/ideas/${id}/problems/${problemId}`, {version}),
      (body) => ideaSchema.parse(body)
    )
  }

  unlinkProblem(
    {id, version}: IdeaVersion,
    problemId: string
  ): Promise<WriteOutcome<Idea>> {
    return this.versionedWrite.send(
      this.http.delete(`/api/ideas/${id}/problems/${problemId}`, {
        params: {version}
      }),
      (body) => ideaSchema.parse(body)
    )
  }

  moveStage(
    {id, version}: IdeaVersion,
    stage: LifecycleStage
  ): Promise<WriteOutcome<Idea>> {
    return this.versionedWrite.send(
      this.http.put(`/api/ideas/${id}/stage`, {stage, version}),
      (body) => ideaSchema.parse(body)
    )
  }

  addQuestion(
    {id, version}: IdeaVersion,
    question: Pick<Question, 'text' | 'blocking'>
  ): Promise<WriteOutcome<Idea>> {
    return this.versionedWrite.send(
      this.http.post(`/api/ideas/${id}/questions`, {...question, version}),
      (body) => ideaSchema.parse(body)
    )
  }

  editQuestion(
    idea: IdeaVersion,
    questionId: string,
    text: string
  ): Promise<WriteOutcome<Idea>> {
    return this.putQuestionPart(idea, questionId, 'text', {text})
  }

  answerQuestion(
    idea: IdeaVersion,
    questionId: string,
    answer: string
  ): Promise<WriteOutcome<Idea>> {
    return this.putQuestionPart(idea, questionId, 'answer', {answer})
  }

  setQuestionBlocking(
    idea: IdeaVersion,
    questionId: string,
    blocking: boolean
  ): Promise<WriteOutcome<Idea>> {
    return this.putQuestionPart(idea, questionId, 'blocking', {blocking})
  }

  reopenQuestion(
    {id, version}: IdeaVersion,
    questionId: string
  ): Promise<WriteOutcome<Idea>> {
    return this.versionedWrite.send(
      this.http.delete(`/api/ideas/${id}/questions/${questionId}/answer`, {
        params: {version}
      }),
      (body) => ideaSchema.parse(body)
    )
  }

  private putQuestionPart(
    {id, version}: IdeaVersion,
    questionId: string,
    part: 'text' | 'answer' | 'blocking',
    change: object
  ): Promise<WriteOutcome<Idea>> {
    return this.versionedWrite.send(
      this.http.put(`/api/ideas/${id}/questions/${questionId}/${part}`, {
        ...change,
        version
      }),
      (body) => ideaSchema.parse(body)
    )
  }
}

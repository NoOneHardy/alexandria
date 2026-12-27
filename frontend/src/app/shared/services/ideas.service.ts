import {HttpClient, HttpErrorResponse} from '@angular/common/http'
import {Injectable, inject, signal} from '@angular/core'
import type {AddAssumptionBody} from '@alexandria/common/add-assumption-body-schema'
import type {AddLinkBody} from '@alexandria/common/add-link-body-schema'
import type {AddNoteBody} from '@alexandria/common/add-note-body-schema'
import type {AddQuestionBody} from '@alexandria/common/add-question-body-schema'
import type {EditAssumptionBody} from '@alexandria/common/edit-assumption-body-schema'
import type {SetAssumptionStateBody} from '@alexandria/common/set-assumption-state-body-schema'
import type {SetAssumptionState} from '@alexandria/common/set-assumption-state-schema'
import type {AnswerQuestionBody} from '@alexandria/common/answer-question-body-schema'
import type {CaptureIdea} from '@alexandria/common/capture-idea-schema'
import type {CustomBuildingSet} from '@alexandria/common/custom-building-set-schema'
import type {EditQuestionBody} from '@alexandria/common/edit-question-body-schema'
import type {GraduateIdeaBody} from '@alexandria/common/graduate-idea-body-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {ideaBuildingSetSchema} from '@alexandria/common/idea-building-set-schema'
import type {IdeaType} from '@alexandria/common/idea-type-schema'
import type {LifecycleStage} from '@alexandria/common/lifecycle-stage-schema'
import type {MergeIdeas} from '@alexandria/common/merge-ideas-schema'
import type {Question} from '@alexandria/common/question-schema'
import type {RenameIdeaBody} from '@alexandria/common/rename-idea-body-schema'
import type {RewriteCoreStatementBody} from '@alexandria/common/rewrite-core-statement-body-schema'
import type {Scale} from '@alexandria/common/scale-schema'
import type {SetFirstStepBody} from '@alexandria/common/set-first-step-body-schema'
import type {SetIdeaTypeBody} from '@alexandria/common/set-idea-type-body-schema'
import type {SetScaleBody} from '@alexandria/common/set-scale-body-schema'
import type {SetQuestionBlockingBody} from '@alexandria/common/set-question-blocking-body-schema'
import type {VersionBody} from '@alexandria/common/version-body-schema'
import {firstValueFrom} from 'rxjs'
import type {WriteOutcome} from '../models/write-outcome'
import {VersionedWriteService} from './versioned-write.service'
import type {TitleTakenOutcome} from '../models/title-taken-outcome'
import {TitleTakenService} from './title-taken.service'

type IdeaVersion = Pick<Idea, 'id' | 'version'>

@Injectable({providedIn: 'root'})
export class IdeasService {
  private readonly http = inject(HttpClient)
  private readonly versionedWrite = inject(VersionedWriteService)
  private readonly titleTaken = inject(TitleTakenService)
  private readonly writableIdeas = signal<Idea[]>([])
  readonly ideas = this.writableIdeas.asReadonly()
  private readonly writableLoading = signal(false)
  readonly loading = this.writableLoading.asReadonly()
  private readonly writableLastCapturedId = signal<string | null>(null)
  /** Tells the screen below the form that there is a new Idea. */
  readonly lastCapturedId = this.writableLastCapturedId.asReadonly()
  private readonly writableLastLinkedIds = signal<readonly string[]>([])
  /** Tells the screen below the form that a new Idea was linked to these. */
  readonly lastLinkedIds = this.writableLastLinkedIds.asReadonly()
  private latestLoadNumber = 0
  private latestLoad: Promise<void> = Promise.resolve()

  load(): Promise<void> {
    this.writableLoading.set(true)
    const load = this.loadIdeas(++this.latestLoadNumber)
    this.latestLoad = load
    return load
  }

  async capture(
    input: CaptureIdea
  ): Promise<{status: 'captured'; idea: Idea} | TitleTakenOutcome> {
    try {
      const idea = ideaSchema.parse(
        await firstValueFrom(this.http.post('/api/ideas', input))
      )
      this.writableIdeas.update((ideas) => [...ideas, idea])
      this.writableLastCapturedId.set(idea.id)
      // Whoever awaits a load this reload replaced sees its failure, so it is
      // dropped here.
      this.load().catch(() => undefined)
      return {status: 'captured', idea}
    } catch (error) {
      return this.titleTaken.parseIdeaTitleTakenOutcome(error)
    }
  }

  /** For an Idea that turned out to be captured although the answer was lost. */
  acknowledgeCapture(ideaId: string): void {
    this.writableLastCapturedId.set(ideaId)
    this.load().catch(() => undefined)
  }

  /** For the Links of a new Idea, which show on the linked Ideas too. */
  acknowledgeLinks(linkedIdeaIds: readonly string[]): void {
    this.writableLastLinkedIds.set(linkedIdeaIds)
    this.load().catch(() => undefined)
  }

  /** Shows an Idea in the list the way a save answered it. */
  showSaved(saved: Idea): void {
    this.writableIdeas.update((ideas) =>
      ideas.map((idea) => (idea.id === saved.id ? saved : idea))
    )
  }

  /** All Ideas as they are now, without changing the list the pages show. */
  async list(): Promise<Idea[]> {
    return ideaSchema
      .array()
      .parse(await firstValueFrom(this.http.get('/api/ideas')))
  }

  // Loads can answer out of order, so only the newest one sets the list and
  // ends the loading, and an older one settles the way the newest one does.
  private async loadIdeas(loadNumber: number): Promise<void> {
    try {
      const ideas = await this.list()
      if (loadNumber === this.latestLoadNumber) {
        this.writableIdeas.update((shown) => keepNewerVersions(shown, ideas))
        return
      }
    } catch (error) {
      if (loadNumber === this.latestLoadNumber) throw error
    } finally {
      if (loadNumber === this.latestLoadNumber) this.writableLoading.set(false)
    }
    return this.latestLoad
  }

  /** Null when the Idea is gone, which is no failure of the read. */
  async get(ideaId: string): Promise<Idea | null> {
    try {
      return ideaSchema.parse(
        await firstValueFrom(this.http.get(`/api/ideas/${ideaId}`))
      )
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 404) {
        return null
      }
      throw error
    }
  }

  async getBuildingSet(ideaId: string): Promise<CustomBuildingSet | null> {
    return ideaBuildingSetSchema.parse(
      await firstValueFrom(this.http.get(`/api/ideas/${ideaId}/building-set`))
    ).customBuildingSet
  }

  removeBuildingSet({id, version}: IdeaVersion): Promise<WriteOutcome<Idea>> {
    return this.versionedWrite.send(
      this.http.delete(`/api/ideas/${id}/building-set`, {params: {version}}),
      (body) => ideaSchema.parse(body)
    )
  }

  async rename(
    {id, version}: IdeaVersion,
    title: string
  ): Promise<WriteOutcome<Idea> | TitleTakenOutcome> {
    const body: RenameIdeaBody = {title, version}
    try {
      return await this.versionedWrite.send(
        this.http.put(`/api/ideas/${id}/title`, body),
        (saved) => ideaSchema.parse(saved)
      )
    } catch (error) {
      return this.titleTaken.parseIdeaTitleTakenOutcome(error)
    }
  }

  rewriteCoreStatement(
    {id, version}: IdeaVersion,
    coreStatement: string
  ): Promise<WriteOutcome<Idea>> {
    const body: RewriteCoreStatementBody = {coreStatement, version}
    return this.versionedWrite.send(
      this.http.put(`/api/ideas/${id}/core-statement`, body),
      (saved) => ideaSchema.parse(saved)
    )
  }

  async merge(
    originals: IdeaVersion[],
    newIdea: Omit<MergeIdeas, 'originals'>
  ): Promise<WriteOutcome<Idea> | TitleTakenOutcome> {
    const body: MergeIdeas = {
      ...newIdea,
      originals: originals.map(({id, version}) => ({ideaId: id, version}))
    }
    try {
      return await this.versionedWrite.send(
        this.http.post('/api/merges', body),
        (saved) => ideaSchema.parse(saved)
      )
    } catch (error) {
      return this.titleTaken.parseIdeaTitleTakenOutcome(error)
    }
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

  addLink(
    {id, version}: IdeaVersion,
    link: Pick<AddLinkBody, 'type' | 'linkedIdeaId'>
  ): Promise<WriteOutcome<Idea>> {
    const body: AddLinkBody = {...link, version}
    return this.versionedWrite.send(
      this.http.post(`/api/ideas/${id}/links`, body),
      (saved) => ideaSchema.parse(saved)
    )
  }

  removeLink(
    {id, version}: IdeaVersion,
    linkId: string
  ): Promise<WriteOutcome<Idea>> {
    return this.versionedWrite.send(
      this.http.delete(`/api/ideas/${id}/links/${linkId}`, {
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

  shelve({id, version}: IdeaVersion): Promise<WriteOutcome<Idea>> {
    const body: VersionBody = {version}
    return this.versionedWrite.send(
      this.http.post(`/api/ideas/${id}/shelve`, body),
      (saved) => ideaSchema.parse(saved)
    )
  }

  graduate(
    {id, version}: IdeaVersion,
    link: string
  ): Promise<WriteOutcome<Idea>> {
    const body: GraduateIdeaBody = {link, version}
    return this.versionedWrite.send(
      this.http.post(`/api/ideas/${id}/graduate`, body),
      (saved) => ideaSchema.parse(saved)
    )
  }

  revive({id, version}: IdeaVersion): Promise<WriteOutcome<Idea>> {
    const body: VersionBody = {version}
    return this.versionedWrite.send(
      this.http.post(`/api/ideas/${id}/revive`, body),
      (saved) => ideaSchema.parse(saved)
    )
  }

  setIdeaType(
    {id, version}: IdeaVersion,
    ideaType: IdeaType
  ): Promise<WriteOutcome<Idea>> {
    const body: SetIdeaTypeBody = {ideaType, version}
    return this.versionedWrite.send(
      this.http.put(`/api/ideas/${id}/type`, body),
      (saved) => ideaSchema.parse(saved)
    )
  }

  setScale(
    {id, version}: IdeaVersion,
    scale: Scale
  ): Promise<WriteOutcome<Idea>> {
    const body: SetScaleBody = {scale, version}
    return this.versionedWrite.send(
      this.http.put(`/api/ideas/${id}/scale`, body),
      (saved) => ideaSchema.parse(saved)
    )
  }

  setFirstStep(
    {id, version}: IdeaVersion,
    firstStep: string
  ): Promise<WriteOutcome<Idea>> {
    const body: SetFirstStepBody = {firstStep, version}
    return this.versionedWrite.send(
      this.http.put(`/api/ideas/${id}/first-step`, body),
      (saved) => ideaSchema.parse(saved)
    )
  }

  clearFirstStep({id, version}: IdeaVersion): Promise<WriteOutcome<Idea>> {
    return this.versionedWrite.send(
      this.http.delete(`/api/ideas/${id}/first-step`, {params: {version}}),
      (body) => ideaSchema.parse(body)
    )
  }

  delete({id, version}: IdeaVersion): Promise<WriteOutcome<void>> {
    return this.versionedWrite.send(
      this.http.delete(`/api/ideas/${id}`, {params: {version}}),
      () => undefined
    )
  }

  addQuestion(
    {id, version}: IdeaVersion,
    question: Pick<Question, 'text' | 'blocking'>
  ): Promise<WriteOutcome<Idea>> {
    const body: AddQuestionBody = {...question, version}
    return this.versionedWrite.send(
      this.http.post(`/api/ideas/${id}/questions`, body),
      (body) => ideaSchema.parse(body)
    )
  }

  editQuestion(
    idea: IdeaVersion,
    questionId: string,
    text: string
  ): Promise<WriteOutcome<Idea>> {
    const body: EditQuestionBody = {text, version: idea.version}
    return this.putQuestionPart(idea.id, questionId, 'text', body)
  }

  answerQuestion(
    idea: IdeaVersion,
    questionId: string,
    answer: string
  ): Promise<WriteOutcome<Idea>> {
    const body: AnswerQuestionBody = {answer, version: idea.version}
    return this.putQuestionPart(idea.id, questionId, 'answer', body)
  }

  setQuestionBlocking(
    idea: IdeaVersion,
    questionId: string,
    blocking: boolean
  ): Promise<WriteOutcome<Idea>> {
    const body: SetQuestionBlockingBody = {blocking, version: idea.version}
    return this.putQuestionPart(idea.id, questionId, 'blocking', body)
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

  addNote(
    {id, version}: IdeaVersion,
    text: string
  ): Promise<WriteOutcome<Idea>> {
    const body: AddNoteBody = {text, version}
    return this.versionedWrite.send(
      this.http.post(`/api/ideas/${id}/notes`, body),
      (saved) => ideaSchema.parse(saved)
    )
  }

  addAssumption(
    {id, version}: IdeaVersion,
    text: string
  ): Promise<WriteOutcome<Idea>> {
    const body: AddAssumptionBody = {text, version}
    return this.versionedWrite.send(
      this.http.post(`/api/ideas/${id}/assumptions`, body),
      (saved) => ideaSchema.parse(saved)
    )
  }

  editAssumption(
    idea: IdeaVersion,
    assumptionId: string,
    text: string
  ): Promise<WriteOutcome<Idea>> {
    const body: EditAssumptionBody = {text, version: idea.version}
    return this.putAssumptionPart(idea.id, assumptionId, 'text', body)
  }

  setAssumptionState(
    idea: IdeaVersion,
    assumptionId: string,
    change: Pick<SetAssumptionState, 'state' | 'note'>
  ): Promise<WriteOutcome<Idea>> {
    const body: SetAssumptionStateBody = {...change, version: idea.version}
    return this.putAssumptionPart(idea.id, assumptionId, 'state', body)
  }

  private putAssumptionPart(
    ideaId: string,
    assumptionId: string,
    part: 'text' | 'state',
    body: EditAssumptionBody | SetAssumptionStateBody
  ): Promise<WriteOutcome<Idea>> {
    return this.versionedWrite.send(
      this.http.put(
        `/api/ideas/${ideaId}/assumptions/${assumptionId}/${part}`,
        body
      ),
      (saved) => ideaSchema.parse(saved)
    )
  }

  private putQuestionPart(
    ideaId: string,
    questionId: string,
    part: 'text' | 'answer' | 'blocking',
    body: EditQuestionBody | AnswerQuestionBody | SetQuestionBlockingBody
  ): Promise<WriteOutcome<Idea>> {
    return this.versionedWrite.send(
      this.http.put(
        `/api/ideas/${ideaId}/questions/${questionId}/${part}`,
        body
      ),
      (saved) => ideaSchema.parse(saved)
    )
  }
}

// A load may have been answered from before a save that is already shown.
function keepNewerVersions(shown: Idea[], loaded: Idea[]): Idea[] {
  const shownById = new Map(shown.map((idea) => [idea.id, idea]))
  return loaded.map((idea) => {
    const known = shownById.get(idea.id)
    return known !== undefined && known.version > idea.version ? known : idea
  })
}

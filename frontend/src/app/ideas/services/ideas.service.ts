import {HttpClient} from '@angular/common/http'
import {Injectable, inject, signal} from '@angular/core'
import type {CaptureIdea} from '@alexandria/common/capture-idea-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {firstValueFrom} from 'rxjs'

@Injectable({providedIn: 'root'})
export class IdeasService {
  private readonly http = inject(HttpClient)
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
}

import {Component, computed, inject, input, signal} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {IdeaSearchComponent} from '../../../shared/components/idea-search/idea-search.component'
import {SaveRefusalComponent} from '../../../shared/components/save-refusal/save-refusal.component'
import {OpenFormDirective} from '../../../shared/directives/open-form.directive'
import {FormsService} from '../../../shared/services/forms.service'
import {OtherIdeasService} from '../../../shared/services/other-ideas.service'
import {listLikelyIdeas} from '../../services/list-likely-ideas'

/** Finds the Idea that addresses a Problem, and links it with one press. */
@Component({
  selector: 'alx-link-idea',
  imports: [
    IconComponent,
    IdeaSearchComponent,
    OpenFormDirective,
    SaveRefusalComponent
  ],
  providers: [OtherIdeasService],
  templateUrl: './link-idea.component.html',
  styleUrl: './link-idea.component.scss'
})
export class LinkIdeaComponent {
  protected readonly forms = inject(FormsService)
  protected readonly others = inject(OtherIdeasService)
  readonly problem = input.required<Problem>()
  readonly formKey = input.required<string>()
  readonly linkIdea = input.required<(idea: Idea) => Promise<boolean>>()
  protected readonly linking = signal(false)
  protected readonly likely = computed(() =>
    listLikelyIdeas(this.problem(), this.others.ideas())
  )
  protected readonly refusals = computed(
    () =>
      new Map([
        ...this.others
          .ideas()
          .filter(({problems}) =>
            problems.some(({id}) => id === this.problem().id)
          )
          .map(({id}) => [id, 'Already linked'] as const),
        // A merged original can't be unlinked either, so this says more.
        ...this.others
          .ideas()
          .flatMap(({id, mergedIntoTitle}) =>
            mergedIntoTitle === null
              ? []
              : [[id, `Merged into “${mergedIntoTitle}”`] as const]
          )
      ])
  )

  constructor() {
    this.others.load()
    // An Idea that changed meanwhile is linked from its new version.
    this.forms.newVersionRequested.pipe(takeUntilDestroyed()).subscribe(() => {
      this.others.load()
    })
  }

  protected async link(idea: Idea): Promise<void> {
    if (this.linking()) return
    const formKey = this.formKey()
    this.linking.set(true)
    const linked = await this.forms.sendFrom(
      formKey,
      () => this.linkIdea()(idea),
      () => void this.link(idea)
    )
    this.linking.set(false)
    if (linked) this.forms.close(formKey)
  }
}

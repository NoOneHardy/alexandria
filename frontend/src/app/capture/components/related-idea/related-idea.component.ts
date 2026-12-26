import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  TemplateRef,
  viewChild
} from '@angular/core'
import {MatButton} from '@angular/material/button'
import type {Idea} from '@alexandria/common/idea-schema'
import {isMergedOriginal} from '@alexandria/common/is-merged-original'
import type {LinkType} from '@alexandria/common/link-type-schema'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {LongTextComponent} from '../../../shared/components/long-text/long-text.component'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import {IdeasService} from '../../../shared/services/ideas.service'
import {RoutedDialogService} from '../../../shared/services/routed-dialog.service'
import {SheetService} from '../../../shared/services/sheet.service'
import {CaptureDraftService} from '../../services/capture-draft.service'
import {OtherIdeasService} from '../../services/other-ideas.service'
import {LinkTypeChoiceComponent} from '../link-type-choice/link-type-choice.component'

const STATE_HEADINGS = {
  loading: 'Loading the Idea',
  gone: 'This Idea is gone',
  'not-loaded': 'This Idea can’t be loaded right now'
}

type ReadIdea = Idea | keyof typeof STATE_HEADINGS

/**
 * Another Idea over the capture form, to read and to link. It has an address
 * of its own, so the browser's Back returns to the form.
 */
@Component({
  selector: 'alx-related-idea',
  imports: [
    BuildingComponent,
    IconComponent,
    IdeaBuildingPipe,
    LinkTypeChoiceComponent,
    LongTextComponent,
    MatButton
  ],
  templateUrl: './related-idea.component.html',
  styleUrl: './related-idea.component.scss'
})
export class RelatedIdeaComponent {
  private readonly dialogs = inject(RoutedDialogService)
  private readonly drafts = inject(CaptureDraftService)
  private readonly destroyRef = inject(DestroyRef)
  private readonly ideas = inject(IdeasService)
  private readonly others = inject(OtherIdeasService)
  private readonly sheets = inject(SheetService)
  readonly ideaId = input.required<string>()
  private leaving = false
  private readonly content = viewChild.required(TemplateRef)
  private readonly fetched = signal<{ideaId: string; result: ReadIdea} | null>(
    null
  )
  private readonly listed = computed(() =>
    this.others.ideas().find(({id}) => id === this.ideaId())
  )
  private readonly result = computed((): ReadIdea => {
    const listed = this.listed()
    if (listed !== undefined) return listed
    const fetched = this.fetched()
    return fetched?.ideaId === this.ideaId() ? fetched.result : 'loading'
  })
  protected readonly idea = computed(() => {
    const result = this.result()
    return typeof result === 'string' ? null : result
  })
  protected readonly heading = computed(() => {
    const result = this.result()
    return typeof result === 'string' ? STATE_HEADINGS[result] : result.title
  })
  protected readonly linkable = computed(() => {
    const idea = this.idea()
    return idea !== null && !isMergedOriginal(idea)
  })
  protected readonly linkType = computed(() =>
    this.drafts.findLinkType(this.ideaId())
  )
  protected readonly problemTitles = computed(() =>
    (this.idea()?.problems ?? []).map(({title}) => title).join(', ')
  )
  protected readonly openQuestionCount = computed(
    () =>
      (this.idea()?.questions ?? []).filter(({answer}) => answer === null)
        .length
  )

  constructor() {
    effect(() => {
      if (this.listed() === undefined) void this.fetch(this.ideaId())
    })
    afterNextRender(() => {
      this.show()
    })
  }

  protected close(): void {
    this.leaving = true
    void this.sheets.closeInside('capture')
  }

  protected toggleLink(idea: Idea, type: LinkType): void {
    // A second quick press would take the Link back.
    if (this.leaving) return
    this.drafts.toggleLink(idea, type)
    this.close()
  }

  protected removeLink(): void {
    this.drafts.removeLink(this.ideaId())
    this.close()
  }

  // An Idea captured after the form was opened, such as the one that holds a
  // Title taken meanwhile, isn't among the Ideas the form knows.
  private async fetch(ideaId: string): Promise<void> {
    const result = await this.ideas.get(ideaId).then(
      (idea) => idea ?? 'gone',
      () => 'not-loaded' as const
    )
    // Forward can lead to another Idea before this answer is in.
    if (ideaId === this.ideaId()) this.fetched.set({ideaId, result})
  }

  private show(): void {
    const opened = this.dialogs.open(
      this.content(),
      () => {
        this.close()
      },
      {
        ariaLabelledBy: 'related-idea-title',
        autoFocus: 'first-heading',
        panelClass: ['alx-dialog', 'alx-dialog-idea']
      }
    )
    this.destroyRef.onDestroy(() => {
      opened.close()
    })
  }
}

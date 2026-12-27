import {Dialog} from '@angular/cdk/dialog'
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild
} from '@angular/core'
import {takeUntilDestroyed} from '@angular/core/rxjs-interop'
import {form, FormField, FormRoot} from '@angular/forms/signals'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {firstValueFrom} from 'rxjs'
import {FieldComponent} from '../../../shared/components/field/field.component'
import {SaveRefusalComponent} from '../../../shared/components/save-refusal/save-refusal.component'
import {ClearOfMessageDirective} from '../../../shared/directives/clear-of-message.directive'
import {FieldControlDirective} from '../../../shared/directives/field-control.directive'
import {DraftService} from '../../../shared/services/draft.service'
import {ProposalsService} from '../../../shared/services/proposals.service'
import {SessionService} from '../../../shared/services/session.service'
import type {GraduationRequest} from '../../models/graduation-request'
import type {LooseEnd} from '../../models/loose-end'
import {completeGraduationLink} from '../../services/complete-graduation-link'
import {GraduationLinkDraftsService} from '../../services/graduation-link-drafts.service'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {listLooseEnds} from '../../services/list-loose-ends'
import {listMergesOf} from '../../../shared/services/list-merges-of'
import {validateGraduationLink} from '../../validation/validate-graduation-link'
import {GraduationConfirmationComponent} from '../graduation-confirmation/graduation-confirmation.component'
import {GRADUATION_TITLE_ID} from '../graduation-confirmation/graduation-title-id'
import {LooseEndsComponent} from '../loose-ends/loose-ends.component'

/**
 * Takes the link to where the work on a Ready Idea continues and asks before the
 * Idea Graduates. Unlike other forms it stands open, since it is the decision
 * itself. What else is worth knowing before is put inside it.
 */
@Component({
  selector: 'alx-graduation-form',
  imports: [
    ClearOfMessageDirective,
    FieldComponent,
    FieldControlDirective,
    FormField,
    FormRoot,
    LooseEndsComponent,
    SaveRefusalComponent
  ],
  templateUrl: './graduation-form.component.html',
  styleUrl: './graduation-form.component.scss',
  host: {'[class.in-card]': 'inCard()'}
})
export class GraduationFormComponent {
  readonly idea = input.required<Idea>()
  readonly openProposals = input.required<readonly Proposal[]>()
  /** Whether Graduating is the next action of the screen. */
  readonly leads = input.required<boolean>()
  /** The card that leads the start page has less room. */
  readonly inCard = input(false)
  /** Resolves to whether the Idea Graduated. */
  readonly graduate = input.required<(link: string) => Promise<boolean>>()
  readonly looseEndOpened = output<LooseEnd['place']>()
  private readonly drafts = inject(GraduationLinkDraftsService)
  private readonly keptForms = inject(DraftService)
  private readonly forms = inject(IdeaFormsService)
  private readonly proposals = inject(ProposalsService)
  private readonly session = inject(SessionService)
  private readonly dialog = inject(Dialog)
  private readonly injector = inject(Injector)
  private readonly destroyRef = inject(DestroyRef)
  private readonly field = viewChild<ElementRef<HTMLInputElement>>('field')
  protected readonly formKey = computed(() => this.forms.buildGraduationKey())
  // While the Proposals are read, before the confirmation opens.
  protected readonly checking = signal(false)
  protected readonly shownTexts = computed(() => (this.inCard() ? 1 : 2))
  private readonly ideaId = computed(() => this.idea().id)
  // As they were when the person first saw the form.
  private readonly knownQuestionIds = linkedSignal<string, ReadonlySet<string>>(
    {
      source: this.ideaId,
      computation: () =>
        new Set(untracked(this.idea).questions.map(({id}) => id))
    }
  )
  protected readonly looseEnds = computed(() => {
    const idea = this.idea()
    const known = this.knownQuestionIds()
    const newIds = idea.questions
      .map(({id}) => id)
      .filter((id) => !known.has(id))
    return listLooseEnds(idea, this.openProposals(), new Set(newIds))
  })
  private readonly typed = linkedSignal(() => {
    const ideaId = this.ideaId()
    return {link: untracked(() => this.drafts.read(ideaId))}
  })
  protected readonly graduationForm = form(
    this.typed,
    (graduation) => {
      validateGraduationLink(graduation.link)
    },
    {
      submission: {
        action: () => this.askToGraduate(),
        onInvalid: () => {
          this.focusField()
        }
      }
    }
  )

  constructor() {
    effect(() => {
      const {link} = this.typed()
      untracked(() => {
        this.drafts.keep(this.ideaId(), link)
      })
    })
    // "Load the new version" leaves with the reason it stands beside, which may
    // be gone by the time its press arrives here.
    let isRefused = false
    effect(() => {
      isRefused = this.forms.findRefusal(this.formKey()) !== null
    })
    this.forms.newVersionRequested.pipe(takeUntilDestroyed()).subscribe(() => {
      if (isRefused) this.focusField()
    })
  }

  private async askToGraduate(): Promise<undefined> {
    const link = completeGraduationLink(this.typed().link)
    this.typed.set({link})
    // Read now, so that the confirmation names those made meanwhile, too.
    // Without them the Idea can still Graduate.
    const formKey = this.formKey()
    this.checking.set(true)
    const openProposals = await this.proposals
      .listOpenForIdea(this.ideaId())
      .catch(() => this.openProposals())
    this.checking.set(false)
    // On the login page, which is on its way then, nothing can be confirmed, and
    // the person comes back to this Idea.
    if (this.session.endedWithoutLogOut()) {
      this.keptForms.keepInterruptedForm(formKey)
      return
    }
    if (this.destroyRef.destroyed) return
    const idea = this.idea()
    const request: GraduationRequest = {
      title: idea.title,
      link,
      looseEnds: listLooseEnds(idea, openProposals),
      staleMerges: listMergesOf(idea.id, openProposals),
      graduate: () => this.graduate()(link)
    }
    const confirmation = this.dialog.open(GraduationConfirmationComponent, {
      data: request,
      panelClass: ['alx-dialog', 'alx-dialog-graduation'],
      ariaLabelledBy: GRADUATION_TITLE_ID,
      restoreFocus: this.field()?.nativeElement ?? true
    })
    await firstValueFrom(confirmation.closed)
  }

  private focusField(): void {
    afterNextRender(() => this.field()?.nativeElement.focus(), {
      injector: this.injector
    })
  }
}

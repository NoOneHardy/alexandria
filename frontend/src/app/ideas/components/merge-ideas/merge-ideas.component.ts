import {
  afterNextRender,
  Component,
  DestroyRef,
  type ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild
} from '@angular/core'
import {form, FormField, FormRoot} from '@angular/forms/signals'
import {MatButton} from '@angular/material/button'
import {MatError, MatFormField, MatLabel} from '@angular/material/form-field'
import {MatOption, MatSelect} from '@angular/material/select'
import {Router} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {mergeIdeasSchema} from '@alexandria/common/merge-ideas-schema'
import {TitleFieldComponent} from '../../../shared/components/title-field/title-field.component'
import type {MergeIdeasDraft} from '../../models/merge-ideas-draft'
import {IdeasService} from '../../../shared/services/ideas.service'
import {buildIdeaTitleTakenError} from '../../../shared/validation/build-idea-title-taken-error'
import {requireIdeaType} from '../../../shared/validation/require-idea-type'
import {requireOriginals} from '../../validation/require-originals'
import {validateCoreStatement} from '../../../shared/validation/validate-core-statement'
import {validateIdeaTitle} from '../../../shared/validation/validate-idea-title'
import {CoreStatementFieldComponent} from '../../../shared/components/core-statement-field/core-statement-field.component'

@Component({
  selector: 'alx-merge-ideas',
  imports: [
    CoreStatementFieldComponent,
    FormField,
    FormRoot,
    MatButton,
    MatError,
    MatFormField,
    MatLabel,
    MatOption,
    MatSelect,
    TitleFieldComponent
  ],
  templateUrl: './merge-ideas.component.html',
  styleUrl: './merge-ideas.component.scss'
})
export class MergeIdeasComponent {
  private readonly ideas = inject(IdeasService)
  private readonly router = inject(Router)
  readonly originals = input.required<Idea[]>()
  readonly cancelled = output()
  protected readonly ideaTypes = mergeIdeasSchema.shape.ideaType.options
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly refusal = signal<'conflict' | 'failed' | null>(null)
  private readonly heading =
    viewChild.required<ElementRef<HTMLHeadingElement>>('heading')
  private closed = false

  protected readonly form = form(
    signal<MergeIdeasDraft>({title: '', coreStatement: '', ideaType: null}),
    (draft) => {
      requireOriginals(draft, () => this.originals().length)
      validateIdeaTitle(draft.title)
      validateCoreStatement(draft.coreStatement)
      requireIdeaType(draft.ideaType)
    },
    {
      submission: {
        action: async (draft) => {
          this.refusal.set(null)
          const {title, coreStatement, ideaType} = draft().value()
          if (ideaType === null) return
          try {
            const outcome = await this.ideas.merge(this.originals(), {
              title: title.trim(),
              coreStatement: coreStatement.trim(),
              ideaType
            })
            if (this.closed) return
            if (outcome.status === 'title-taken') {
              return buildIdeaTitleTakenError(draft.title)
            }
            if (outcome.status === 'saved') {
              await this.router.navigate(['/ideas', outcome.value.id])
              return
            }
            this.refuse('conflict')
          } catch {
            if (this.closed) return
            this.refuse('failed')
          }
          return undefined
        }
      }
    }
  )

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.closed = true
    })
    afterNextRender(() => {
      this.heading().nativeElement.focus()
    })
  }

  // The selection follows the reloaded list, so the next try sends the
  // current versions and leaves out an Idea that is gone.
  private refuse(refusal: 'conflict' | 'failed'): void {
    this.refusal.set(refusal)
    this.ideas.load().catch(() => undefined)
  }
}

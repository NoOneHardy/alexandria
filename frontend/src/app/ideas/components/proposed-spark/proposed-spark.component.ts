import {Component, inject, input} from '@angular/core'
import {FormRoot} from '@angular/forms/signals'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {MergeDecisionService} from '../../services/merge-decision.service'
import {MergeTextsComponent} from '../merge-texts/merge-texts.component'

/** What a Merge Proposal would call the new Spark, as text or, while it is edited, as fields. */
@Component({
  selector: 'alx-proposed-spark',
  imports: [FormRoot, MergeTextsComponent],
  templateUrl: './proposed-spark.component.html',
  styleUrl: './proposed-spark.component.scss',
  host: {'[class.in-card]': 'inCard()'}
})
export class ProposedSparkComponent {
  protected readonly decision = inject(MergeDecisionService)
  /** In the card that leads the start page it is smaller. */
  readonly inCard = input(false)
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
}

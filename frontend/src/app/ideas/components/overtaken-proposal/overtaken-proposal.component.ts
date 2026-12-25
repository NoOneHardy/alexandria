import {Component, input, output, signal} from '@angular/core'
import {MatButton} from '@angular/material/button'
import type {OvertakenProposal} from '../../models/overtaken-proposal'

/**
 * Says why a Proposal can no longer be decided, and offers to use what the
 * person had written for it.
 */
@Component({
  selector: 'alx-overtaken-proposal',
  imports: [MatButton],
  templateUrl: './overtaken-proposal.component.html',
  styleUrl: './overtaken-proposal.component.scss'
})
export class OvertakenProposalComponent {
  readonly overtaken = input.required<OvertakenProposal>()
  /** On an Idea that can't be changed, what was written can only be read. */
  readonly readOnly = input.required<boolean>()
  readonly useWrittenText =
    input.required<(overtaken: OvertakenProposal) => Promise<void>>()
  /** Closed without using what was written, which is then discarded. */
  readonly closed = output()
  protected readonly saving = signal(false)

  protected async saveWritten(): Promise<void> {
    if (this.saving()) return
    this.saving.set(true)
    await this.useWrittenText()(this.overtaken())
    this.saving.set(false)
  }
}

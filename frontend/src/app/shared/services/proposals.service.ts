import {HttpClient} from '@angular/common/http'
import {Injectable, inject} from '@angular/core'
import type {ApproveProposalBody} from '@alexandria/common/approve-proposal-body-schema'
import {type Proposal, proposalSchema} from '@alexandria/common/proposal-schema'
import {
  type ProposalState,
  proposalStateSchema
} from '@alexandria/common/proposal-state-schema'
import type {RejectProposalBody} from '@alexandria/common/reject-proposal-body-schema'
import {firstValueFrom} from 'rxjs'
import type {TitleTakenOutcome} from '../models/title-taken-outcome'
import type {WriteOutcome} from '../models/write-outcome'
import {TitleTakenService} from './title-taken.service'
import {VersionedWriteService} from './versioned-write.service'

@Injectable({providedIn: 'root'})
export class ProposalsService {
  private readonly http = inject(HttpClient)
  private readonly versionedWrite = inject(VersionedWriteService)
  private readonly titleTaken = inject(TitleTakenService)

  listOpen(): Promise<Proposal[]> {
    return this.list(proposalStateSchema.enum.open)
  }

  /** Those in one state, or all of them, also decided and stale ones. */
  async list(state?: ProposalState): Promise<Proposal[]> {
    return proposalSchema.array().parse(
      await firstValueFrom(
        this.http.get('/api/proposals', {
          params: state === undefined ? {} : {state}
        })
      )
    )
  }

  async listOpenForIdea(ideaId: string): Promise<Proposal[]> {
    return proposalSchema
      .array()
      .parse(
        await firstValueFrom(this.http.get(`/api/ideas/${ideaId}/proposals`))
      )
  }

  async approve(
    proposalId: string,
    approval: ApproveProposalBody
  ): Promise<WriteOutcome<Proposal> | TitleTakenOutcome> {
    try {
      return await this.versionedWrite.send(
        this.http.post(`/api/proposals/${proposalId}/approve`, approval),
        (decided) => proposalSchema.parse(decided)
      )
    } catch (error) {
      return this.titleTaken.parseIdeaTitleTakenOutcome(error)
    }
  }

  reject(
    proposalId: string,
    rejection: RejectProposalBody
  ): Promise<WriteOutcome<Proposal>> {
    return this.versionedWrite.send(
      this.http.post(`/api/proposals/${proposalId}/reject`, rejection),
      (decided) => proposalSchema.parse(decided)
    )
  }
}

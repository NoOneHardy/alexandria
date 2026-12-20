import {HttpClient} from '@angular/common/http'
import {Injectable, inject} from '@angular/core'
import type {ApproveProposalBody} from '@alexandria/common/approve-proposal-body-schema'
import {type Proposal, proposalSchema} from '@alexandria/common/proposal-schema'
import {proposalStateSchema} from '@alexandria/common/proposal-state-schema'
import type {RejectProposalBody} from '@alexandria/common/reject-proposal-body-schema'
import {firstValueFrom} from 'rxjs'
import type {WriteOutcome} from '../models/write-outcome'
import {VersionedWriteService} from './versioned-write.service'

@Injectable({providedIn: 'root'})
export class ProposalsService {
  private readonly http = inject(HttpClient)
  private readonly versionedWrite = inject(VersionedWriteService)

  async listOpen(): Promise<Proposal[]> {
    return proposalSchema.array().parse(
      await firstValueFrom(
        this.http.get('/api/proposals', {
          params: {state: proposalStateSchema.enum.open}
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

  approve(
    proposalId: string,
    approval: ApproveProposalBody
  ): Promise<WriteOutcome<Proposal>> {
    return this.versionedWrite.send(
      this.http.post(`/api/proposals/${proposalId}/approve`, approval),
      (decided) => proposalSchema.parse(decided)
    )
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

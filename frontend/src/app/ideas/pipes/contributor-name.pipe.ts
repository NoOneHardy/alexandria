import {Pipe, type PipeTransform} from '@angular/core'
import type {Account} from '@alexandria/common/account-schema'
import type {Contribution} from '@alexandria/common/contribution-schema'

/** The Account behind a change, as the one reading it says it. */
@Pipe({name: 'contributorName'})
export class ContributorNamePipe implements PipeTransform {
  transform(
    {accountId, accountName}: Pick<Contribution, 'accountId' | 'accountName'>,
    reader: Account | null
  ): string {
    return accountId === reader?.id ? 'You' : accountName
  }
}

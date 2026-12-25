import {HttpClient} from '@angular/common/http'
import {Injectable, inject} from '@angular/core'
import {BROKEN_CONNECT_REQUEST_PATH} from '@alexandria/common/broken-connect-request-path'
import {
  type BrokenConnectRequest,
  brokenConnectRequestSchema
} from '@alexandria/common/broken-connect-request-schema'
import {firstValueFrom} from 'rxjs'

@Injectable({providedIn: 'root'})
export class BrokenConnectRequestService {
  private readonly http = inject(HttpClient)

  // The last Connect Request in this browser that couldn't go back to its
  // Agent.
  async load(): Promise<BrokenConnectRequest | null> {
    return brokenConnectRequestSchema
      .nullable()
      .parse(await firstValueFrom(this.http.get(BROKEN_CONNECT_REQUEST_PATH)))
  }
}

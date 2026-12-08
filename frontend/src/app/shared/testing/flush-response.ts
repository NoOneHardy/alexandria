import type {TestRequest} from '@angular/common/http/testing'

export function flushResponse(
  request: TestRequest,
  body: object | null,
  status = 200
): void {
  request.flush(body, {status, statusText: status < 400 ? 'OK' : 'Error'})
}

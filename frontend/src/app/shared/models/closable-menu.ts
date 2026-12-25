import type {Observable} from 'rxjs'

export interface ClosableMenu {
  readonly closed: Observable<unknown>
  readonly panelId: string
}

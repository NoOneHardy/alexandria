import {BreakpointObserver} from '@angular/cdk/layout'
import {inject, Injectable} from '@angular/core'
import {toSignal} from '@angular/core/rxjs-interop'
import {map} from 'rxjs'

const PHONE_QUERY = '(width <= 760px)'

/** For what differs on the phone in more than its styles. */
@Injectable({providedIn: 'root'})
export class ScreenSizeService {
  private readonly breakpoints = inject(BreakpointObserver)
  readonly onPhone = toSignal(
    this.breakpoints.observe(PHONE_QUERY).pipe(map(({matches}) => matches)),
    {initialValue: this.breakpoints.isMatched(PHONE_QUERY)}
  )
}

import {inject} from '@angular/core'
import {type CanActivateFn, Router} from '@angular/router'
import {SessionService} from '../services/session.service'

export const authGuard: CanActivateFn = async (_route, state) => {
  const router = inject(Router)
  const account = await inject(SessionService).load()
  return (
    account !== null ||
    router.createUrlTree(['/login'], {queryParams: {returnTo: state.url}})
  )
}

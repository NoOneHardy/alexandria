import {inject} from '@angular/core'
import {type CanActivateFn, Router} from '@angular/router'
import {Session} from './session'

export const authGuard: CanActivateFn = async (_route, state) => {
  const router = inject(Router)
  const account = await inject(Session).load()
  return (
    account !== null ||
    router.createUrlTree(['/login'], {queryParams: {returnTo: state.url}})
  )
}

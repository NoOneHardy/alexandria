import {loginReasonSchema} from '@alexandria/common/login-reason-schema'
import {inject} from '@angular/core'
import {type CanActivateFn, Router} from '@angular/router'
import {SessionService} from '../services/session.service'

export const authGuard: CanActivateFn = async (_route, state) => {
  const router = inject(Router)
  const session = inject(SessionService)
  const account = await session.load()
  return (
    account !== null ||
    router.createUrlTree(['/login'], {
      queryParams: {
        returnTo: state.url,
        ...(session.endedWithoutLogOut()
          ? {reason: loginReasonSchema.enum.expired}
          : {})
      }
    })
  )
}

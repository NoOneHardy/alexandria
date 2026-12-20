import {inject} from '@angular/core'
import type {Routes} from '@angular/router'
import {ShellComponent} from './shared/components/shell/shell.component'
import {authGuard} from './shared/guards/auth.guard'
import {ViewPreferenceService} from './shared/services/view-preference.service'

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: () => inject(ViewPreferenceService).readStartUrl()
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    title: 'Alexandria',
    children: [
      {
        path: 'village',
        loadChildren: () =>
          import('./village/village.routes').then(
            ({villageRoutes}) => villageRoutes
          )
      },
      {
        path: 'problems',
        loadChildren: () =>
          import('./problems/problems.routes').then(
            ({problemsRoutes}) => problemsRoutes
          )
      },
      {
        path: 'proposals',
        loadChildren: () =>
          import('./proposals/proposals.routes').then(
            ({proposalsRoutes}) => proposalsRoutes
          )
      },
      {
        path: 'ideas',
        loadChildren: () =>
          import('./ideas/ideas.routes').then(({ideasRoutes}) => ideasRoutes)
      }
    ]
  },
  {
    path: '',
    loadChildren: () =>
      import('./auth/auth.routes').then(({authRoutes}) => authRoutes)
  },
  {path: '**', redirectTo: ''}
]

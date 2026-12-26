import type {Routes} from '@angular/router'
import {ShellComponent} from './shared/components/shell/shell.component'
import {authGuard} from './shared/guards/auth.guard'
import {SHEET_OUTLET} from './shared/services/sheet-outlet'

const START_URL = '/ideas'

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: START_URL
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
      },
      {
        path: 'capture',
        outlet: SHEET_OUTLET,
        loadChildren: () =>
          import('./capture/capture.routes').then(
            ({captureRoutes}) => captureRoutes
          )
      },
      {
        path: 'add-problem',
        outlet: SHEET_OUTLET,
        loadChildren: () =>
          import('./add-problem/add-problem.routes').then(
            ({addProblemRoutes}) => addProblemRoutes
          )
      },
      // The short addresses, for the home screen.
      {path: 'capture', redirectTo: `${START_URL}(${SHEET_OUTLET}:capture)`},
      {
        path: 'add-problem',
        redirectTo: `/problems(${SHEET_OUTLET}:add-problem)`
      }
    ]
  },
  {
    path: '',
    loadChildren: () =>
      import('./auth/auth.routes').then(({authRoutes}) => authRoutes)
  },
  // Not `redirectTo: ''`: the router applies no second relative redirect, so it
  // would skip the redirect of `''` and stop at an empty shell.
  {path: '**', redirectTo: START_URL}
]

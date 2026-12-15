import type {Routes} from '@angular/router'
import {ShellComponent} from './shared/components/shell/shell.component'
import {authGuard} from './shared/guards/auth.guard'

// The shell must come first: a lazy '' route matches '/' on its own even when
// none of its children do, which would render nothing.
export const routes: Routes = [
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
        path: '',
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

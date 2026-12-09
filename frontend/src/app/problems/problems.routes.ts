import type {Routes} from '@angular/router'
import {ProblemDetailComponent} from './components/problem-detail/problem-detail.component'
import {ProblemListComponent} from './components/problem-list/problem-list.component'

export const problemsRoutes: Routes = [
  {path: '', component: ProblemListComponent, title: 'Problems · Alexandria'},
  {
    path: ':problemId',
    component: ProblemDetailComponent,
    title: 'Problem · Alexandria'
  }
]

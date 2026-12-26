import type {Routes} from '@angular/router'
import {AddProblemComponent} from './components/add-problem/add-problem.component'
import {SimilarProblemComponent} from './components/similar-problem/similar-problem.component'

export const addProblemRoutes: Routes = [
  {
    path: '',
    component: AddProblemComponent,
    children: [
      {path: 'problems/:problemId', component: SimilarProblemComponent}
    ]
  }
]

import type {Routes} from '@angular/router'
import {IdeaListComponent} from './components/idea-list/idea-list.component'

export const ideasRoutes: Routes = [
  {path: '', component: IdeaListComponent, title: 'Ideas · Alexandria'}
]

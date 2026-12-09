import type {Routes} from '@angular/router'
import {IdeaDetailComponent} from './components/idea-detail/idea-detail.component'
import {IdeaListComponent} from './components/idea-list/idea-list.component'

export const ideasRoutes: Routes = [
  {path: '', component: IdeaListComponent, title: 'Ideas · Alexandria'},
  {
    path: 'ideas/:ideaId',
    component: IdeaDetailComponent,
    title: 'Idea · Alexandria'
  }
]

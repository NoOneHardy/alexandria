import type {
  ActivatedRouteSnapshot,
  Routes,
  UrlMatchResult,
  UrlSegment
} from '@angular/router'
import {ProblemListComponent} from './components/problem-list/problem-list.component'

// The list and an opened Problem are one route, so that the list keeps its
// search and group when a Problem is opened or left.
function matchListOrProblem(segments: UrlSegment[]): UrlMatchResult | null {
  const [problemId, ...others] = segments
  if (others.length > 0) return null
  return {
    consumed: segments,
    posParams: problemId === undefined ? {} : {problemId}
  }
}

function chooseTitle({paramMap}: ActivatedRouteSnapshot): string {
  return paramMap.has('problemId')
    ? 'Problem · Alexandria'
    : 'Problems · Alexandria'
}

export const problemsRoutes: Routes = [
  {
    matcher: matchListOrProblem,
    component: ProblemListComponent,
    title: chooseTitle
  }
]

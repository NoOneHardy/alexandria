import type {ComparedScreen} from './compared-screen.ts'
import {accountMenuScreen} from './screens/account-menu.ts'
import {captureFieldErrorsScreen} from './screens/capture-field-errors.ts'
import {captureFieldsScreen} from './screens/capture-fields.ts'
import {captureIdeaSearchScreen} from './screens/capture-idea-search.ts'
import {captureProblemSearchScreen} from './screens/capture-problem-search.ts'
import {headerScreen} from './screens/header.ts'
import {ideaQuestionFormScreen} from './screens/idea-question-form.ts'
import {ideaScreen} from './screens/idea.ts'
import {ideasNoResultScreen} from './screens/ideas-no-result.ts'
import {ideasScreen} from './screens/ideas.ts'
import {problemScreen} from './screens/problem.ts'
import {problemsScreen} from './screens/problems.ts'
import {readyIdeaScreen} from './screens/ready-idea.ts'

export const COMPARED_SCREENS: readonly ComparedScreen[] = [
  headerScreen,
  accountMenuScreen,
  ideasScreen,
  ideasNoResultScreen,
  ideaScreen,
  ideaQuestionFormScreen,
  readyIdeaScreen,
  problemsScreen,
  problemScreen,
  captureFieldsScreen,
  captureFieldErrorsScreen,
  captureProblemSearchScreen,
  captureIdeaSearchScreen
]

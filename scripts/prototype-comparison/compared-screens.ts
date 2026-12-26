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
import {captureSheetScreen} from './screens/capture-sheet.ts'
import {closedHandOffBriefScreen} from './screens/closed-hand-off-brief.ts'
import {deleteIdeaScreen} from './screens/delete-idea.ts'
import {deleteProblemScreen} from './screens/delete-problem.ts'
import {graduatedIdeaScreen} from './screens/graduated-idea.ts'
import {historyScreen} from './screens/history.ts'
import {messageWithActionsScreen} from './screens/message-with-actions.ts'
import {messageWithUndoScreen} from './screens/message-with-undo.ts'
import {relatedIdeaScreen} from './screens/related-idea.ts'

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
  captureIdeaSearchScreen,
  captureSheetScreen,
  closedHandOffBriefScreen,
  deleteIdeaScreen,
  deleteProblemScreen,
  graduatedIdeaScreen,
  historyScreen,
  messageWithActionsScreen,
  messageWithUndoScreen,
  relatedIdeaScreen
]

import type {ComparedScreen} from './compared-screen.ts'
import {accountMenuScreen} from './screens/account-menu.ts'
import {captureFieldErrorsScreen} from './screens/capture-field-errors.ts'
import {captureFieldsScreen} from './screens/capture-fields.ts'
import {captureIdeaSearchScreen} from './screens/capture-idea-search.ts'
import {captureProblemSearchScreen} from './screens/capture-problem-search.ts'
import {headerScreen} from './screens/header.ts'
import {ideaQuestionFormScreen} from './screens/idea-question-form.ts'
import {ideaScreen} from './screens/idea.ts'
import {ideasEmptyGroupScreen} from './screens/ideas-empty-group.ts'
import {ideasFoundScreen} from './screens/ideas-found.ts'
import {ideasGraduatedScreen} from './screens/ideas-graduated.ts'
import {ideasFilteredScreen} from './screens/ideas-filtered.ts'
import {ideasFirstUseScreen} from './screens/ideas-first-use.ts'
import {ideasGroupMenuScreen} from './screens/ideas-group-menu.ts'
import {ideasLoadingScreen} from './screens/ideas-loading.ts'
import {ideasMarkedScreen} from './screens/ideas-marked.ts'
import {ideasNotLoadedScreen} from './screens/ideas-not-loaded.ts'
import {ideasProposalsNotLoadedScreen} from './screens/ideas-proposals-not-loaded.ts'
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
import {captureFailedScreen} from './screens/capture-failed.ts'
import {captureLinkKindsScreen} from './screens/capture-link-kinds.ts'
import {captureMoreScreen} from './screens/capture-more.ts'
import {captureRelatedIdeasScreen} from './screens/capture-related-ideas.ts'
import {captureRelatedIdeasBelowScreen} from './screens/capture-related-ideas-below.ts'
import {captureTitleTakenScreen} from './screens/capture-title-taken.ts'
import {linkedIdeaScreen} from './screens/linked-idea.ts'
import {captureLowWindowScreen} from './screens/capture-low-window.ts'
import {captureNoMatchScreen} from './screens/capture-no-match.ts'
import {captureNotLoadedScreen} from './screens/capture-not-loaded.ts'
import {captureOtherScreen} from './screens/capture-other.ts'
import {captureRefusedMatchScreen} from './screens/capture-refused-match.ts'
import {capturingScreen} from './screens/capturing.ts'

export const COMPARED_SCREENS: readonly ComparedScreen[] = [
  headerScreen,
  accountMenuScreen,
  ideasScreen,
  ideasNoResultScreen,
  ideasFoundScreen,
  ideasFilteredScreen,
  ideasEmptyGroupScreen,
  ideasGraduatedScreen,
  ideasGroupMenuScreen,
  ideasMarkedScreen,
  ideasLoadingScreen,
  ideasNotLoadedScreen,
  ideasProposalsNotLoadedScreen,
  ideasFirstUseScreen,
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
  relatedIdeaScreen,
  captureFailedScreen,
  captureLinkKindsScreen,
  captureMoreScreen,
  captureRelatedIdeasScreen,
  captureRelatedIdeasBelowScreen,
  captureTitleTakenScreen,
  linkedIdeaScreen,
  captureLowWindowScreen,
  captureNoMatchScreen,
  captureNotLoadedScreen,
  captureOtherScreen,
  captureRefusedMatchScreen,
  capturingScreen
]

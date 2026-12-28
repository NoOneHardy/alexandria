import type {ComparedScreen} from './compared-screen.ts'
import {needsYouScreens} from './screens/needs-you-screens.ts'
import {accountMenuScreen} from './screens/account-menu.ts'
import {addProblemScreen} from './screens/add-problem.ts'
import {addProblemSimilarScreen} from './screens/add-problem-similar.ts'
import {addProblemSimilarBelowScreen} from './screens/add-problem-similar-below.ts'
import {addProblemTitleTakenScreen} from './screens/add-problem-title-taken.ts'
import {addProblemFieldErrorsScreen} from './screens/add-problem-field-errors.ts'
import {addProblemFailedScreen} from './screens/add-problem-failed.ts'
import {addProblemNotLoadedScreen} from './screens/add-problem-not-loaded.ts'
import {similarProblemScreens} from './screens/similar-problem.ts'
import {captureMenuScreen} from './screens/capture-menu.ts'
import {problemAddedScreen} from './screens/problem-added.ts'
import {captureFieldErrorsScreen} from './screens/capture-field-errors.ts'
import {captureFieldsScreen} from './screens/capture-fields.ts'
import {captureIdeaSearchScreen} from './screens/capture-idea-search.ts'
import {captureProblemSearchScreen} from './screens/capture-problem-search.ts'
import {captureProblemNoMatchScreen} from './screens/capture-problem-no-match.ts'
import {captureNewProblemScreen} from './screens/capture-new-problem.ts'
import {captureNewProblemErrorsScreen} from './screens/capture-new-problem-errors.ts'
import {captureUnfinishedProblemScreen} from './screens/capture-unfinished-problem.ts'
import {captureLinkedNewProblemScreen} from './screens/capture-linked-new-problem.ts'
import {captureProblemAddedScreen} from './screens/capture-problem-added.ts'
import {captureForProblemScreen} from './screens/capture-for-problem.ts'
import {capturedForProblemScreen} from './screens/captured-for-problem.ts'
import {captureChangedNewProblemScreen} from './screens/capture-changed-new-problem.ts'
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
import {problemMenuScreen} from './screens/problem-menu.ts'
import {problemWithoutIdeasScreen} from './screens/problem-without-ideas.ts'
import {problemWithMergedIdeaScreen} from './screens/problem-with-merged-idea.ts'
import {problemWayToListScreen} from './screens/problem-way-to-list.ts'
import {problemOnlyMergedIdeasScreen} from './screens/problem-only-merged-ideas.ts'
import {problemsEmptyGroupScreen} from './screens/problems-empty-group.ts'
import {problemNotLoadedScreen} from './screens/problem-not-loaded.ts'
import {problemGoneScreen} from './screens/problem-gone.ts'
import {problemsLoadingScreen} from './screens/problems-loading.ts'
import {problemsNotLoadedScreen} from './screens/problems-not-loaded.ts'
import {problemsFirstUseScreen} from './screens/problems-first-use.ts'
import {problemsNoResultScreen} from './screens/problems-no-result.ts'
import {problemsOutsideGroupScreen} from './screens/problems-outside-group.ts'
import {graduatingScreens} from './screens/graduating-screens.ts'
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
import {ideaTitleFormScreen} from './screens/idea-title-form.ts'
import {ideaCoreStatementFormScreen} from './screens/idea-core-statement-form.ts'
import {ideaTypeFormScreen} from './screens/idea-type-form.ts'
import {ideaBuildingSetMenuScreen} from './screens/idea-building-set-menu.ts'
import {ideaMenuScreen} from './screens/idea-menu.ts'
import {moveBackMenuScreen} from './screens/move-back-menu.ts'
import {refutedIdeaScreen} from './screens/refuted-idea.ts'
import {refutedLineScreen} from './screens/refuted-line.ts'
import {shelvedIdeaScreen} from './screens/shelved-idea.ts'
import {otherIdeaScreen} from './screens/other-idea.ts'
import {mergedIdeaScreen} from './screens/merged-idea.ts'
import {proposalsScreens} from './screens/proposals-screens.ts'
import {mergeProposalScreens} from './screens/merge-proposal-screens.ts'
import {mergeScreens} from './screens/merge-screens.ts'
import {mergedOriginalScreen} from './screens/merged-original.ts'
import {ideaNotMovedScreen} from './screens/idea-not-moved.ts'
import {ideaGoneScreen} from './screens/idea-gone.ts'
import {graduatedProposalScreen} from './screens/graduated-proposal.ts'
import {proposalRejectionScreen} from './screens/proposal-rejection.ts'
import {agentBriefScreen} from './screens/agent-brief.ts'
import {rawBriefScreen} from './screens/raw-brief.ts'
import {ideaChangedScreen} from './screens/idea-changed.ts'
import {ideaNotUpdatedScreen} from './screens/idea-not-updated.ts'
import {ideaNotLoadedScreen} from './screens/idea-not-loaded.ts'
import {proposalOvertakenScreen} from './screens/proposal-overtaken.ts'
import {proposalNotApprovedScreen} from './screens/proposal-not-approved.ts'
import {copyingBlockedScreen} from './screens/copying-blocked.ts'
import {newInRowsScreen} from './screens/new-in-rows.ts'
import {brokenRequestScreens} from './screens/broken-request-screens.ts'
import {connectEndScreens} from './screens/connect-end-screens.ts'
import {consentScreens} from './screens/consent-screens.ts'
import {loginScreens} from './screens/login-screens.ts'
import {notLetInScreen} from './screens/not-let-in.ts'
import {ideaProblemsRowScreen} from './screens/idea-problems-row.ts'
import {ideaProblemMenuScreen} from './screens/idea-problem-menu.ts'
import {ideaProblemNoMatchScreen} from './screens/idea-problem-no-match.ts'
import {ideaProblemFormScreen} from './screens/idea-problem-form.ts'
import {ideaScaleRowScreen} from './screens/idea-scale-row.ts'
import {ideaQuestionsRowScreen} from './screens/idea-questions-row.ts'
import {ideaQuestionMenuScreen} from './screens/idea-question-menu.ts'
import {ideaAnsweredQuestionMenuScreen} from './screens/idea-answered-question-menu.ts'
import {ideaAssumptionsRowScreen} from './screens/idea-assumptions-row.ts'
import {ideaRefutedAssumptionScreen} from './screens/idea-refuted-assumption.ts'
import {ideaAssumptionMenuScreen} from './screens/idea-assumption-menu.ts'
import {ideaAssumptionStateFormScreen} from './screens/idea-assumption-state-form.ts'
import {ideaAnswerFormScreen} from './screens/idea-answer-form.ts'
import {ideaAssumptionFormScreen} from './screens/idea-assumption-form.ts'
import {ideaNoteFormScreen} from './screens/idea-note-form.ts'
import {ideaFirstStepFormScreen} from './screens/idea-first-step-form.ts'
import {ideaFirstStepRowScreen} from './screens/idea-first-step-row.ts'
import {ideaNotesRowScreen} from './screens/idea-notes-row.ts'
import {ideaLinksRowScreen} from './screens/idea-links-row.ts'
import {ideaLinkFormScreen} from './screens/idea-link-form.ts'
import {historyWithOlderScreen} from './screens/history-with-older.ts'
import {villageCardScreens} from './screens/village-card-screens.ts'
import {villageNoteScreens} from './screens/village-note-screens.ts'
import {villageLoadingScreen} from './screens/village-loading.ts'
import {villageMessageScreens} from './screens/village-message-screens.ts'
import {villageHoveredBuildingScreen} from './screens/village-hovered-building.ts'
import {villageLowWindowScreen} from './screens/village-low-window.ts'
import {villageNarrowWindowScreen} from './screens/village-narrow-window.ts'
import {villageSignScreens} from './screens/village-sign-screens.ts'
import {villageTimelineScreens} from './screens/village-timeline-screens.ts'
import {villageScreen} from './screens/village.ts'
import {problemTitleFormScreen} from './screens/problem-title-form.ts'
import {problemStatementFormScreen} from './screens/problem-statement-form.ts'
import {problemTitleTakenScreen} from './screens/problem-title-taken.ts'
import {problemChangedScreen} from './screens/problem-changed.ts'
import {problemLinkFormScreen} from './screens/problem-link-form.ts'
import {deleteLinkedProblemScreen} from './screens/delete-linked-problem.ts'
import {deleteProblemLinkedMeanwhileScreen} from './screens/delete-problem-linked-meanwhile.ts'
import {deleteProblemFailedScreen} from './screens/delete-problem-failed.ts'
import {ideasOfProblemEmptiedScreen} from './screens/ideas-of-problem-emptied.ts'
import {ideasOfProblemScreen} from './screens/ideas-of-problem.ts'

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
  ...needsYouScreens,
  ideaScreen,
  ideaQuestionFormScreen,
  ideaProblemsRowScreen,
  ideaProblemMenuScreen,
  ideaProblemFormScreen,
  ideaProblemNoMatchScreen,
  ideaScaleRowScreen,
  ideaQuestionsRowScreen,
  ideaQuestionMenuScreen,
  ideaAnsweredQuestionMenuScreen,
  ideaAssumptionsRowScreen,
  ideaRefutedAssumptionScreen,
  ideaAssumptionMenuScreen,
  ideaAssumptionStateFormScreen,
  ideaAnswerFormScreen,
  ideaAssumptionFormScreen,
  ideaNoteFormScreen,
  ideaFirstStepFormScreen,
  ideaFirstStepRowScreen,
  ideaNotesRowScreen,
  ideaLinksRowScreen,
  ideaLinkFormScreen,
  readyIdeaScreen,
  ...graduatingScreens,
  ideaTitleFormScreen,
  ideaCoreStatementFormScreen,
  ideaTypeFormScreen,
  ideaMenuScreen,
  ideaBuildingSetMenuScreen,
  moveBackMenuScreen,
  refutedIdeaScreen,
  refutedLineScreen,
  shelvedIdeaScreen,
  otherIdeaScreen,
  mergedIdeaScreen,
  mergedOriginalScreen,
  ...mergeScreens,
  ...mergeProposalScreens,
  ...proposalsScreens,
  ideaNotMovedScreen,
  ideaGoneScreen,
  graduatedProposalScreen,
  proposalRejectionScreen,
  agentBriefScreen,
  rawBriefScreen,
  ideaChangedScreen,
  ideaNotUpdatedScreen,
  ideaNotLoadedScreen,
  proposalOvertakenScreen,
  proposalNotApprovedScreen,
  copyingBlockedScreen,
  newInRowsScreen,
  problemsScreen,
  problemScreen,
  problemMenuScreen,
  problemTitleFormScreen,
  problemStatementFormScreen,
  problemTitleTakenScreen,
  problemChangedScreen,
  problemLinkFormScreen,
  deleteLinkedProblemScreen,
  deleteProblemLinkedMeanwhileScreen,
  deleteProblemFailedScreen,
  ideasOfProblemScreen,
  ideasOfProblemEmptiedScreen,
  problemWithoutIdeasScreen,
  problemWithMergedIdeaScreen,
  problemWayToListScreen,
  problemOnlyMergedIdeasScreen,
  problemsEmptyGroupScreen,
  problemNotLoadedScreen,
  problemGoneScreen,
  problemsLoadingScreen,
  problemsNotLoadedScreen,
  problemsFirstUseScreen,
  problemsNoResultScreen,
  problemsOutsideGroupScreen,
  addProblemScreen,
  addProblemSimilarScreen,
  addProblemSimilarBelowScreen,
  addProblemTitleTakenScreen,
  addProblemFieldErrorsScreen,
  addProblemFailedScreen,
  addProblemNotLoadedScreen,
  ...similarProblemScreens,
  captureMenuScreen,
  problemAddedScreen,
  captureFieldsScreen,
  captureFieldErrorsScreen,
  captureProblemSearchScreen,
  captureProblemNoMatchScreen,
  captureNewProblemScreen,
  captureNewProblemErrorsScreen,
  captureUnfinishedProblemScreen,
  captureLinkedNewProblemScreen,
  captureProblemAddedScreen,
  captureForProblemScreen,
  capturedForProblemScreen,
  captureChangedNewProblemScreen,
  captureIdeaSearchScreen,
  captureSheetScreen,
  closedHandOffBriefScreen,
  deleteIdeaScreen,
  deleteProblemScreen,
  graduatedIdeaScreen,
  historyScreen,
  historyWithOlderScreen,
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
  capturingScreen,
  ...loginScreens,
  notLetInScreen,
  ...consentScreens,
  ...connectEndScreens,
  ...brokenRequestScreens,
  villageScreen,
  villageLowWindowScreen,
  villageNarrowWindowScreen,
  villageHoveredBuildingScreen,
  ...villageCardScreens,
  ...villageTimelineScreens,
  ...villageSignScreens,
  ...villageNoteScreens,
  villageLoadingScreen,
  ...villageMessageScreens
]

import {KETTLE_PROPOSAL_REASON} from '../../proposals/testing/kettle-proposal-reason.ts'
import {KETTLE_BUILDING_SET} from '../../village/testing/kettle-building-set.ts'
import {KETTLE_ASSUMPTION} from './kettle-assumption.ts'
import {KETTLE_FIRST_STEP} from './kettle-first-step.ts'
import {KETTLE_HAND_OFF_BRIEF} from './kettle-hand-off-brief.ts'
import {KETTLE_NOTE} from './kettle-note.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_REPOSITORY_LINK} from './kettle-repository-link.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {REWRITTEN_KETTLE_STATEMENT} from './rewritten-kettle-statement.ts'

export const ARGUMENTS_BESIDE_THE_IDEA: Record<
  string,
  Record<string, unknown>
> = {
  get_idea: {},
  rename_idea: {title: KETTLE_TITLE},
  link_problem: {problemId: 'no-such-problem'},
  unlink_problem: {problemId: 'no-such-problem'},
  add_link: {type: 'builds-on', linkedIdeaId: 'no-such-linked-idea'},
  remove_link: {linkId: 'no-such-link'},
  move_stage: {stage: 'explored'},
  shelve_idea: {},
  revive_idea: {},
  graduate_idea: {link: KETTLE_REPOSITORY_LINK},
  attach_hand_off_brief: {handOffBrief: KETTLE_HAND_OFF_BRIEF},
  attach_building_set: KETTLE_BUILDING_SET,
  set_idea_type: {ideaType: 'other'},
  set_scale: {scale: 'small'},
  set_first_step: {firstStep: KETTLE_FIRST_STEP},
  add_question: {text: KETTLE_QUESTION},
  edit_question: {questionId: 'no-such-question', text: KETTLE_QUESTION},
  answer_question: {questionId: 'no-such-question', answer: 'Yes'},
  set_question_blocking: {questionId: 'no-such-question', blocking: true},
  reopen_question: {questionId: 'no-such-question'},
  add_note: {text: KETTLE_NOTE},
  add_assumption: {text: KETTLE_ASSUMPTION},
  edit_assumption: {
    assumptionId: 'no-such-assumption',
    text: KETTLE_ASSUMPTION
  },
  set_assumption_state: {
    assumptionId: 'no-such-assumption',
    state: 'confirmed'
  },
  propose_core_statement: {
    coreStatement: REWRITTEN_KETTLE_STATEMENT,
    reason: KETTLE_PROPOSAL_REASON
  }
}

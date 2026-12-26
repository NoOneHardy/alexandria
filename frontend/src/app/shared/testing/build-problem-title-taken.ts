import {PROBLEM_TITLE_TAKEN_TYPE} from '@alexandria/common/problem-title-taken-type'

/** What the server answers when another Problem has the Title. */
export function buildProblemTitleTaken(problemId: string): object {
  return {
    type: PROBLEM_TITLE_TAKEN_TYPE,
    title: 'Title taken',
    status: 409,
    detail: 'Choose another Title',
    problemId
  }
}

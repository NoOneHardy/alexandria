import {ASSUMPTION_STATE_LABELS} from '@alexandria/common/assumption-state-labels'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import type {Idea} from '@alexandria/common/idea-schema'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'

type GraduatingIdea = Pick<
  Idea,
  | 'title'
  | 'coreStatement'
  | 'ideaType'
  | 'scale'
  | 'problems'
  | 'questions'
  | 'assumptions'
  | 'firstStep'
> & {graduationLink: string}

export function writeHandOffBrief(idea: GraduatingIdea): string {
  const answeredQuestions = idea.questions.flatMap(({text, answer}) =>
    answer === null ? [] : [`### ${text}\n\n${answer}`]
  )
  const sections: [heading: string, body: string | null][] = [
    ['Core Statement', idea.coreStatement],
    ['Idea Type', IDEA_TYPE_LABELS[idea.ideaType]],
    ['Scale', idea.scale === null ? null : SCALE_LABELS[idea.scale]],
    [
      'Problems',
      listItems(
        idea.problems.map(({title, statement}) => `${title}: ${statement}`)
      )
    ],
    [
      'Answered Questions',
      answeredQuestions.length === 0 ? null : answeredQuestions.join('\n\n')
    ],
    [
      'Assumptions',
      listItems(
        idea.assumptions.map(
          ({text, state, note}) =>
            `${text} (${ASSUMPTION_STATE_LABELS[state]})${note === null ? '' : `: ${note}`}`
        )
      )
    ],
    ['First Step', idea.firstStep],
    ['Graduation Link', `<${idea.graduationLink}>`]
  ]
  return [
    `# ${idea.title}`,
    ...sections.flatMap(([heading, body]) =>
      body === null ? [] : [`## ${heading}\n\n${body}`]
    )
  ]
    .join('\n\n')
    .concat('\n')
}

function listItems(items: string[]): string | null {
  return items.length === 0 ? null : items.map((item) => `- ${item}`).join('\n')
}

import {ASSUMPTION_STATE_LABELS} from '@alexandria/common/assumption-state-labels'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import type {Idea} from '@alexandria/common/idea-schema'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import {writeBody} from './write-body.ts'
import {writeSlot} from './write-slot.ts'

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
    answer === null ? [] : [`### ${writeSlot(text)}\n\n${writeBody(answer, 4)}`]
  )
  const sections: [heading: string, body: string | null][] = [
    ['Core Statement', writeBody(idea.coreStatement, 3)],
    ['Idea Type', IDEA_TYPE_LABELS[idea.ideaType]],
    ['Scale', idea.scale === null ? null : SCALE_LABELS[idea.scale]],
    [
      'Problems',
      listItems(
        idea.problems.map(
          ({title, statement}) => `${writeSlot(title)}: ${writeSlot(statement)}`
        )
      )
    ],
    [
      'Answered Questions',
      answeredQuestions.length === 0 ? null : answeredQuestions.join('\n\n')
    ],
    ['Assumptions', listItems(idea.assumptions.map(writeAssumption))],
    [
      'First Step',
      idea.firstStep === null ? null : writeBody(idea.firstStep, 3)
    ],
    ['Graduation Link', `<${idea.graduationLink}>`]
  ]
  return [
    `# ${writeSlot(idea.title)}`,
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

function writeAssumption({
  text,
  state,
  note
}: GraduatingIdea['assumptions'][number]): string {
  const item = `${writeSlot(text)} (${ASSUMPTION_STATE_LABELS[state]})`
  if (note === null) return item
  const noteUnderItem = writeBody(note, 3).replaceAll(/^(?=.)/gm, '  ')
  return `${item}\n\n${noteUnderItem}`
}

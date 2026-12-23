import {ASSUMPTION_STATE_LABELS} from '@alexandria/common/assumption-state-labels'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import type {Idea} from '@alexandria/common/idea-schema'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import {nestMarkdownBody} from './nest-markdown-body.ts'
import {writePlainLine} from './write-plain-line.ts'

type IdeaToHandOff = Pick<
  Idea,
  | 'title'
  | 'coreStatement'
  | 'ideaType'
  | 'scale'
  | 'problems'
  | 'questions'
  | 'assumptions'
  | 'firstStep'
  | 'graduationLink'
>

export function writeHandOffBrief(idea: IdeaToHandOff): string {
  const answeredQuestions = idea.questions.flatMap(({text, answer}) =>
    answer === null
      ? []
      : [`### ${writePlainLine(text)}\n\n${nestMarkdownBody(answer, 4)}`]
  )
  const sections: [heading: string, body: string | null][] = [
    ['Core Statement', nestMarkdownBody(idea.coreStatement, 3)],
    ['Idea Type', IDEA_TYPE_LABELS[idea.ideaType]],
    ['Scale', idea.scale === null ? null : SCALE_LABELS[idea.scale]],
    [
      'Problems',
      listItems(
        idea.problems.map(
          ({title, statement}) =>
            `${writePlainLine(title)}: ${writePlainLine(statement)}`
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
      idea.firstStep === null ? null : nestMarkdownBody(idea.firstStep, 3)
    ],
    [
      'Graduation Link',
      idea.graduationLink === null ? null : `<${idea.graduationLink}>`
    ]
  ]
  return [
    `# ${writePlainLine(idea.title)}`,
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
}: IdeaToHandOff['assumptions'][number]): string {
  const item = `${writePlainLine(text)} (${ASSUMPTION_STATE_LABELS[state]})`
  if (note === null) return item
  const noteUnderItem = nestMarkdownBody(note, 3).replaceAll(/^(?=.)/gm, '  ')
  return `${item}\n\n${noteUnderItem}`
}

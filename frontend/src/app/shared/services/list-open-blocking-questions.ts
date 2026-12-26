import type {Idea} from '@alexandria/common/idea-schema'
import type {Question} from '@alexandria/common/question-schema'

export function listOpenBlockingQuestions({
  questions
}: Pick<Idea, 'questions'>): Question[] {
  return questions.filter(({blocking, answer}) => blocking && answer === null)
}

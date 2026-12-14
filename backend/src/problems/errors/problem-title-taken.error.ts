export class ProblemTitleTakenError extends Error {
  override name = 'ProblemTitleTakenError'
  statusCode = 409
  readonly problemId: string

  constructor(title: string, problemId: string) {
    super(
      `The Problem ${problemId} already has the Title "${title}"; choose another`
    )
    this.problemId = problemId
  }
}

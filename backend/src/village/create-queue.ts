type Queue = <Result>(task: () => Promise<Result>) => Promise<Result>

// Runs the tasks it is given one at a time, in the order they came.
export function createQueue(): Queue {
  let last: Promise<unknown> = Promise.resolve()
  return (task) => {
    const result = last.then(task)
    last = result.catch(() => undefined)
    return result
  }
}

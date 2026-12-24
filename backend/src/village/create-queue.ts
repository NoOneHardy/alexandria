type Queue = <Result>(task: () => Promise<Result>) => Promise<Result>

// Runs the tasks it is given one at a time, in the order they came. Refuses one
// when `maxWaiting` others wait already, since each holds on to its memory.
export function createQueue(maxWaiting: number, refuse: () => Error): Queue {
  let last: Promise<unknown> = Promise.resolve()
  let unfinished = 0
  return async (task) => {
    if (unfinished > maxWaiting) throw refuse()
    unfinished += 1
    const result = last.then(task)
    last = result.catch(() => undefined)
    try {
      return await result
    } finally {
      unfinished -= 1
    }
  }
}

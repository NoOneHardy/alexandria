interface LogLine {
  level: number
  msg?: string
  [field: string]: unknown
}

/** A log stream for `buildTestApp` that keeps every line it is written. */
export function captureLogs() {
  const lines: LogLine[] = []
  return {
    lines,
    stream: {
      write(line: string) {
        lines.push(JSON.parse(line) as LogLine)
      }
    },
    linesWithMessage: (message: string) =>
      lines.filter(({msg}) => msg === message)
  }
}

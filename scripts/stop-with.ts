/** Ends the script as failed, with the reason on stderr. */
export function stopWith(message: string): never {
  process.stderr.write(`${message}\n`)
  process.exit(1)
}

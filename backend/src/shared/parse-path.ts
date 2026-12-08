export function parsePath(url: string | undefined): string {
  return (url ?? '').split('?', 1)[0] ?? ''
}

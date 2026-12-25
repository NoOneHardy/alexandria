export function groupByIdea<Part extends {ideaId: string}>(
  parts: Part[]
): (ideaId: string) => Omit<Part, 'ideaId'>[] {
  const partsByIdea = new Map<string, Omit<Part, 'ideaId'>[]>()
  for (const {ideaId, ...part} of parts) {
    const ideaParts = partsByIdea.get(ideaId)
    if (ideaParts === undefined) partsByIdea.set(ideaId, [part])
    else ideaParts.push(part)
  }
  return (ideaId) => partsByIdea.get(ideaId) ?? []
}

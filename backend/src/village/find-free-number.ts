export function findFreeNumber(isTaken: (number: number) => boolean): number {
  let free = 0
  while (isTaken(free)) free += 1
  return free
}

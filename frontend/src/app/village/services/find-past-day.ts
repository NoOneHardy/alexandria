import type {VillageTimeline} from '../models/village-timeline'

/** The nearest day on the timeline, or null for today. */
export function findPastDay(
  day: number,
  {firstDay, today}: Pick<VillageTimeline, 'firstDay' | 'today'>
): number | null {
  return day >= today ? null : Math.max(day, firstDay)
}

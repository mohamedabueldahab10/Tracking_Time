import type { Correction, Entry } from '../../api/types'
import { fromLocalInput, minutesBetween, toLocalInput } from '../../lib/time'

export type BreakDraft = { key: string; start: string; end: string }
export type Draft = { clockIn: string; clockOut: string; breaks: BreakDraft[]; note: string }

export const toDraft = (entry: Entry): Draft => ({
  clockIn: toLocalInput(entry.clock_in),
  clockOut: toLocalInput(entry.clock_out),
  breaks: entry.breaks.map((item) => ({
    key: item.id,
    start: toLocalInput(item.start_at),
    end: toLocalInput(item.end_at),
  })),
  note: '',
})

const isAfter = (a: string, b: string) => Date.parse(a) > Date.parse(b)

/** An input has no seconds, so a time that was not changed keeps its exact value. */
const exact = (local: string, original: string | null | undefined) =>
  original && toLocalInput(original) === local ? original : fromLocalInput(local)

/** Returns what to send, or the text of the first problem. */
export function toCorrection(entry: Entry, draft: Draft, now = Date.now()): Correction | string {
  const clock_in = exact(draft.clockIn, entry.clock_in)
  const clock_out = exact(draft.clockOut, entry.clock_out)
  const breaks = draft.breaks.map(({ key, start, end }) => {
    const original = entry.breaks.find(({ id }) => id === key)
    return { start_at: exact(start, original?.start_at), end_at: exact(end, original?.end_at) }
  })

  if (!isAfter(clock_out, clock_in)) return 'The clock-out has to be after the clock-in.'
  if (Date.parse(clock_out) > now) return 'The clock-out cannot be in the future.'
  if (minutesBetween(clock_in, clock_out) > 24 * 60) return 'An entry cannot be longer than 24 hours.'
  for (const item of breaks) {
    if (!isAfter(item.end_at, item.start_at)) return 'A break has to end after it starts.'
    if (isAfter(clock_in, item.start_at) || isAfter(item.end_at, clock_out)) {
      return 'Every break has to be between the clock-in and the clock-out.'
    }
  }

  const isSame =
    breaks.length === entry.breaks.length &&
    breaks.every(
      (item, index) =>
        item.start_at === entry.breaks[index]?.start_at &&
        item.end_at === entry.breaks[index].end_at,
    )
  return { clock_in, clock_out, note: draft.note.trim(), ...(isSame ? {} : { breaks }) }
}

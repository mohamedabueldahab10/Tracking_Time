import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useCorrectEntry } from '../../api/queries'
import type { Entry } from '../../api/types'
import { Button } from '../../components/button'
import { Field, FormError, Input, TextArea } from '../../components/field'
import { toCorrection, toDraft, type BreakDraft } from './correction'

type Props = { entry: Entry; onSaved: (entry: Entry) => void; onClose: () => void }

export function CorrectionForm({ entry, onSaved, onClose }: Props) {
  const [draft, setDraft] = useState(() => toDraft(entry))
  const [problem, setProblem] = useState<string | null>(null)
  const correct = useCorrectEntry(entry.id)

  const changeBreak = (key: string, values: Partial<BreakDraft>) =>
    setDraft({
      ...draft,
      breaks: draft.breaks.map((item) => (item.key === key ? { ...item, ...values } : item)),
    })
  const addBreak = () =>
    setDraft({
      ...draft,
      breaks: [...draft.breaks, { key: crypto.randomUUID(), start: draft.clockIn, end: '' }],
    })

  const submit = () => {
    const result = toCorrection(entry, draft)
    if (typeof result === 'string') return setProblem(result)
    setProblem(null)
    correct.mutate(result, { onSuccess: onSaved })
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Clock-in">
          <Input
            type="datetime-local"
            required
            value={draft.clockIn}
            onChange={(e) => setDraft({ ...draft, clockIn: e.target.value })}
          />
        </Field>
        <Field label="Clock-out">
          <Input
            type="datetime-local"
            required
            value={draft.clockOut}
            onChange={(e) => setDraft({ ...draft, clockOut: e.target.value })}
          />
        </Field>
      </div>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-medium">Breaks</legend>
        {draft.breaks.map((item, index) => (
          <div key={item.key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2">
            <Input
              type="datetime-local"
              required
              aria-label={`Start of break ${index + 1}`}
              value={item.start}
              onChange={(e) => changeBreak(item.key, { start: e.target.value })}
            />
            <Input
              type="datetime-local"
              required
              aria-label={`End of break ${index + 1}`}
              value={item.end}
              onChange={(e) => changeBreak(item.key, { end: e.target.value })}
            />
            <Button
              look="quiet"
              aria-label={`Remove break ${index + 1}`}
              className="px-3"
              onClick={() =>
                setDraft({ ...draft, breaks: draft.breaks.filter(({ key }) => key !== item.key) })
              }
            >
              <Trash2 aria-hidden />
            </Button>
          </div>
        ))}
        <Button onClick={addBreak}>
          <Plus aria-hidden /> Add a break
        </Button>
      </fieldset>

      <Field label="Note" hint="The employee sees it next to the entry.">
        <TextArea
          rows={3}
          required
          minLength={3}
          maxLength={500}
          placeholder="Why the times change"
          value={draft.note}
          onChange={(e) => setDraft({ ...draft, note: e.target.value })}
        />
      </Field>

      {problem && <FormError>{problem}</FormError>}
      <p className="text-sm text-muted">
        Times are in Cairo time. The old times stay in the history, and the entry needs an approval
        again.
      </p>
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>Back</Button>
        <Button type="submit" look="primary" loading={correct.isPending}>
          Save correction
        </Button>
      </div>
    </form>
  )
}

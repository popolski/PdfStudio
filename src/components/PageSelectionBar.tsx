import { useId, useState, type FormEvent } from 'react'
import { parsePageRanges } from '../lib/pdf/pageRanges'
import { toUserMessage } from '../lib/pdf/userError'

interface PageSelectionBarProps {
  pageCount: number
  selectedCount: number
  onSelectPositions: (positions: number[]) => void
  onToggleAll: () => void
}

export function PageSelectionBar({ pageCount, selectedCount, onSelectPositions, onToggleAll }: PageSelectionBarProps) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const id = useId()

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    try {
      onSelectPositions(parsePageRanges(text, pageCount))
      setError(null)
    } catch (err) {
      setError(toUserMessage(err, 'Saisie non comprise.'))
    }
  }

  return (
    <div className="mb-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <form onSubmit={handleSubmit} className="flex min-w-0 flex-wrap items-end gap-2">
          <label htmlFor={id} className="flex flex-col gap-1 text-sm font-medium text-ink">
            Pages à sélectionner
            <input
              id={id}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="1-3, 5, 8"
              autoComplete="off"
              aria-invalid={error !== null}
              aria-describedby={error ? `${id}-error` : undefined}
              className="min-h-11 w-44 rounded-lg border border-line px-3 font-normal"
            />
          </label>
          <button type="submit" className="min-h-11 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">
            Sélectionner
          </button>
        </form>
        <button
          type="button"
          onClick={onToggleAll}
          className="min-h-11 rounded-lg border border-line px-4 text-sm font-medium text-ink hover:bg-brand-50"
        >
          {selectedCount === pageCount ? 'Tout désélectionner' : 'Tout sélectionner'}
        </button>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  )
}

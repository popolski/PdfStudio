import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { PageEntry } from '../types/pdf'

interface PageThumbnailProps {
  page: PageEntry
  index: number
  onEnlarge: () => void
  onDelete?: (id: string) => void
  onRotate?: (id: string) => void
  onToggleSelect?: (id: string) => void
  onMoveBefore: () => void
  onMoveAfter: () => void
  canMoveBefore: boolean
  canMoveAfter: boolean
  showSource: boolean
  selectable?: boolean
}

/** Une page couchée doit tenir dans la largeur du cadre : on la réduit du rapport largeur / hauteur de celui-ci. */
const SIDEWAYS_SCALE = 0.7

const actionClass =
  'min-h-11 rounded-lg border border-line text-muted hover:bg-brand-50 hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-40'

export function PageThumbnail({
  page,
  index,
  onEnlarge,
  onDelete,
  onRotate,
  onToggleSelect,
  onMoveBefore,
  onMoveAfter,
  canMoveBefore,
  canMoveAfter,
  showSource,
  selectable = false,
}: PageThumbnailProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: page.id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      role="group"
      aria-label={`Page ${index + 1}${showSource ? `, ${page.sourceFileName}` : ''}`}
      className={`relative flex min-w-0 flex-col rounded-xl border bg-white p-2 shadow-sm ${
        isDragging ? 'opacity-40' : ''
      } ${page.selected ? 'border-brand-500 ring-2 ring-brand-200' : 'border-line'}`}
    >
      {/* À la souris, on attrape la page elle-même. Au doigt, ce geste doit rester celui du défilement : la poignée s'en charge. */}
      <button
        type="button"
        onClick={onEnlarge}
        onPointerDown={(event) => {
          if (event.pointerType === 'mouse') listeners?.onPointerDown(event)
        }}
        aria-label={`Agrandir la page ${index + 1}`}
        title="Cliquer pour agrandir, glisser pour déplacer"
        className="relative aspect-[18/25] w-full cursor-zoom-in rounded-lg bg-page"
      >
        <span className="absolute inset-1.5 flex items-center justify-center">
          <img
            src={page.thumbnailUrl}
            alt=""
            style={{ transform: `rotate(${page.rotation}deg) scale(${page.rotation % 180 === 0 ? 1 : SIDEWAYS_SCALE})` }}
            className="max-h-full max-w-full rounded border border-line bg-white object-contain transition-transform"
            draggable={false}
          />
        </span>
      </button>
      <div className="mt-1 flex items-center justify-between gap-1">
        {selectable ? (
          <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={page.selected}
              onChange={() => onToggleSelect?.(page.id)}
              aria-label={`Sélectionner la page ${index + 1}`}
              className="h-5 w-5 accent-brand-600"
            />
            Page {index + 1}
          </label>
        ) : (
          <p className="text-sm font-semibold text-ink">Page {index + 1}</p>
        )}
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Déplacer la page ${index + 1} par glisser-déposer ou avec les flèches du clavier`}
          className="grid h-11 w-11 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-lg text-muted hover:bg-brand-50 active:cursor-grabbing"
          title="Déplacer la page"
        >
          ⋮⋮
        </button>
      </div>
      {showSource && <p className="mb-1 truncate text-xs text-muted" title={page.sourceFileName}>{page.sourceFileName}</p>}
      <div className="mt-1 grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={onMoveBefore}
          disabled={!canMoveBefore}
          aria-label={`Placer la page ${index + 1} avant la précédente`}
          title="Déplacer avant"
          className={actionClass}
        >
          ←
        </button>
        <button
          type="button"
          onClick={onMoveAfter}
          disabled={!canMoveAfter}
          aria-label={`Placer la page ${index + 1} après la suivante`}
          title="Déplacer après"
          className={actionClass}
        >
          →
        </button>
        {onRotate && (
          <button type="button" onClick={() => onRotate(page.id)} aria-label={`Tourner la page ${index + 1}`} title="Tourner" className={actionClass}>
            ↻
          </button>
        )}
        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(page.id)}
            aria-label={`Retirer la page ${index + 1}`}
            title="Retirer"
            className="min-h-11 rounded-lg border border-line text-red-600 hover:bg-red-50"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  )
}

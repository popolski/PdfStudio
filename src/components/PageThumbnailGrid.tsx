import { useState } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, rectSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import type { PageEntry } from '../types/pdf'
import { PagePreviewDialog, type PagePreview } from './PagePreviewDialog'
import { PageThumbnail } from './PageThumbnail'

interface PageThumbnailGridProps {
  pages: PageEntry[]
  /** Fournit l'image agrandie d'une page, déjà dans le bon sens. */
  getPreview: (page: PageEntry) => Promise<string>
  onReorder: (fromId: string, toId: string) => void
  onDelete?: (id: string) => void
  onRotate?: (id: string) => void
  onToggleSelect?: (id: string) => void
  selectable?: boolean
}

export function PageThumbnailGrid({
  pages,
  getPreview,
  onReorder,
  onDelete,
  onRotate,
  onToggleSelect,
  selectable = false,
}: PageThumbnailGridProps) {
  const [preview, setPreview] = useState<PagePreview | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const showSource = new Set(pages.map((page) => page.sourceFileId)).size > 1

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (over && active.id !== over.id) {
      onReorder(String(active.id), String(over.id))
    }
  }

  async function openPreview(page: PageEntry, index: number) {
    // Le rendu peut finir après la fermeture, ou après l'ouverture d'une autre page : on ne met à jour que la bonne.
    const update = (change: Partial<PagePreview>) =>
      setPreview((current) => (current?.pageId === page.id ? { ...current, ...change } : current))

    setPreview({ pageId: page.id, label: `Page ${index + 1}`, url: null, failed: false })
    try {
      update({ url: await getPreview(page) })
    } catch {
      update({ failed: true })
    }
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={pages.map((p) => p.id)} strategy={rectSortingStrategy}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {pages.map((page, index) => (
            <PageThumbnail
              key={page.id}
              page={page}
              index={index}
              onEnlarge={() => void openPreview(page, index)}
              onDelete={onDelete}
              onRotate={onRotate}
              onToggleSelect={onToggleSelect}
              onMoveBefore={() => { if (index > 0) onReorder(page.id, pages[index - 1].id) }}
              onMoveAfter={() => { if (index < pages.length - 1) onReorder(page.id, pages[index + 1].id) }}
              canMoveBefore={index > 0}
              canMoveAfter={index < pages.length - 1}
              showSource={showSource}
              selectable={selectable}
            />
          ))}
        </div>
      </SortableContext>
      {preview && <PagePreviewDialog preview={preview} onClose={() => setPreview(null)} />}
    </DndContext>
  )
}

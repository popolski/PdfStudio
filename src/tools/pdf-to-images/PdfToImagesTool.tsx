import { useState } from 'react'
import { ToolLayout } from '../../components/ToolLayout'
import { PdfDropzone } from '../../components/PdfDropzone'
import { PageThumbnailGrid } from '../../components/PageThumbnailGrid'
import { ProcessingButton } from '../../components/ProcessingButton'
import { ToolWorkspace } from '../../components/ToolWorkspace'
import { useResult } from '../../lib/useResult'
import { PageSelectionBar } from '../../components/PageSelectionBar'
import { usePageEntries, type PagesAction } from '../../lib/pdf/usePageEntries'
import { renderPagePreview } from '../../lib/pdf/thumbnail'
import { loadPageEntries } from '../../lib/pdf/loadPageEntries'
import { downloadBlob } from '../../lib/pdf/download'
import { exportPagesAsImages } from './pdfToImagesLogic'

export function PdfToImagesTool() {
  const [sourceBytes, setSourceBytes] = useState<ArrayBuffer | null>(null)
  const [fileName, setFileName] = useState('')
  const [pages, dispatch, canUndo] = usePageEntries()
  const [result, clearResult, generate] = useResult<Blob>()

  async function handleFiles(files: File[], onProgress: (detail: string) => void) {
    const file = files[0]
    const bytes = await file.arrayBuffer()
    const entries = await loadPageEntries({ id: 'file', name: file.name, bytes }, onProgress)
    setSourceBytes(bytes)
    setFileName(file.name)
    clearResult()
    dispatch({ type: 'ADD_PAGES', pages: entries.map((e) => ({ ...e, selected: true })) })
  }

  function reset() {
    setSourceBytes(null)
    setFileName('')
    clearResult()
    dispatch({ type: 'CLEAR' })
  }

  const selectedPageNumbers = pages.filter((p) => p.selected).map((p) => p.sourcePageIndex + 1)

  async function handleApply() {
    if (!sourceBytes) return
    await generate(() => exportPagesAsImages(sourceBytes, selectedPageNumbers, fileName.replace(/\.pdf$/i, '')))
  }

  // Toute modification des pages périme le fichier déjà généré : on le retire pour ne pas le laisser télécharger.
  function updatePages(action: PagesAction) {
    clearResult()
    dispatch(action)
  }

  return (
    <ToolLayout title="PDF vers images" description="Exportez chaque page sélectionnée en image PNG.">
      {!sourceBytes && (
        <PdfDropzone accept="application/pdf" label="Déposez un fichier PDF ici" onFiles={handleFiles} />
      )}

      {sourceBytes && pages.length > 0 && (
        <ToolWorkspace
          summary={`${selectedPageNumbers.length} page${selectedPageNumbers.length > 1 ? 's' : ''} sur ${pages.length}`}
          undo={{ available: canUndo, onUndo: () => updatePages({ type: 'UNDO' }) }}
          result={
            result && {
              sizeBytes: result.size,
              onDownload: () => downloadBlob(result, `images-${fileName.replace(/\.pdf$/i, '')}.zip`),
            }
          }
          onReset={reset}
          actions={
            <ProcessingButton fullWidth label="Exporter en images (ZIP)" onClick={handleApply} disabled={selectedPageNumbers.length === 0} />
          }
        >
          <p className="mb-4 break-words text-sm font-medium text-muted">{fileName}</p>
          <PageSelectionBar
            pageCount={pages.length}
            selectedCount={selectedPageNumbers.length}
            onSelectPositions={(positions) => updatePages({ type: 'SELECT_POSITIONS', positions })}
            onToggleAll={() => updatePages({ type: 'SELECT_ALL' })}
          />
          <PageThumbnailGrid
            pages={pages}
            selectable
            getPreview={(page) => renderPagePreview(sourceBytes, page)}
            onReorder={(fromId, toId) => updatePages({ type: 'REORDER', fromId, toId })}
            onToggleSelect={(id) => updatePages({ type: 'TOGGLE_SELECT', id })}
          />
        </ToolWorkspace>
      )}
    </ToolLayout>
  )
}

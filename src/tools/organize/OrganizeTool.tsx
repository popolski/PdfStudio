import { useState } from 'react'
import { ToolLayout } from '../../components/ToolLayout'
import { PdfDropzone } from '../../components/PdfDropzone'
import { PageThumbnailGrid } from '../../components/PageThumbnailGrid'
import { ProcessingButton } from '../../components/ProcessingButton'
import { ToolWorkspace } from '../../components/ToolWorkspace'
import { useResult } from '../../lib/useResult'
import { usePageEntries, type PagesAction } from '../../lib/pdf/usePageEntries'
import { renderPagePreview } from '../../lib/pdf/thumbnail'
import { loadPageEntries } from '../../lib/pdf/loadPageEntries'
import { downloadBytes } from '../../lib/pdf/download'
import { applyOrganize } from './organizeLogic'

export function OrganizeTool() {
  const [sourceBytes, setSourceBytes] = useState<ArrayBuffer | null>(null)
  const [fileName, setFileName] = useState('')
  const [pages, dispatch, canUndo] = usePageEntries()
  const [result, clearResult, generate] = useResult<Uint8Array>()

  async function handleFiles(files: File[], onProgress: (detail: string) => void) {
    const file = files[0]
    const bytes = await file.arrayBuffer()
    const entries = await loadPageEntries({ id: 'file', name: file.name, bytes }, onProgress)
    setSourceBytes(bytes)
    setFileName(file.name)
    clearResult()
    dispatch({ type: 'ADD_PAGES', pages: entries })
  }

  function reset() {
    setSourceBytes(null)
    setFileName('')
    clearResult()
    dispatch({ type: 'CLEAR' })
  }

  async function handleApply() {
    if (!sourceBytes) return
    await generate(() => applyOrganize(sourceBytes, pages))
  }

  function updatePages(action: PagesAction) {
    clearResult()
    dispatch(action)
  }

  return (
    <ToolLayout
      title="Organiser un PDF"
      description="Glissez les pages pour les déplacer, cliquez dessus pour les agrandir. Vous pouvez aussi les tourner ou les retirer."
    >
      {!sourceBytes && (
        <PdfDropzone
          accept="application/pdf"
          label="Glissez un PDF ici"
          hint="ou cliquez pour en choisir un"
          features={['Réordonner les pages', 'Pivoter ou retirer une page', 'Exporter le PDF réorganisé']}
          onFiles={handleFiles}
        />
      )}

      {sourceBytes && (
        <ToolWorkspace
          summary={`${pages.length} page${pages.length > 1 ? 's' : ''}`}
          undo={{ available: canUndo, onUndo: () => updatePages({ type: 'UNDO' }) }}
          result={result && { sizeBytes: result.byteLength, onDownload: () => downloadBytes(result, `organise-${fileName}`) }}
          onReset={reset}
          actions={<ProcessingButton fullWidth label="Créer le PDF" onClick={handleApply} disabled={pages.length === 0} />}
        >
          <p className="mb-4 break-words text-sm font-medium text-muted">{fileName}</p>
          {pages.length > 0 ? (
            <PageThumbnailGrid
              pages={pages}
              getPreview={(page) => renderPagePreview(sourceBytes, page)}
              onReorder={(fromId, toId) => updatePages({ type: 'REORDER', fromId, toId })}
              onDelete={(id) => updatePages({ type: 'DELETE_PAGE', id })}
              onRotate={(id) => updatePages({ type: 'ROTATE_PAGE', id })}
            />
          ) : (
            <p className="rounded-xl bg-brand-50 p-5 text-sm text-muted">
              Toutes les pages ont été retirées. Annulez la dernière modification ou changez de fichier.
            </p>
          )}
        </ToolWorkspace>
      )}
    </ToolLayout>
  )
}

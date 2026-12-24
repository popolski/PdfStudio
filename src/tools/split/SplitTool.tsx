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
import { downloadBytes, downloadBlob } from '../../lib/pdf/download'
import { extractPages, splitToIndividualPages } from './splitLogic'

export function SplitTool() {
  const [sourceBytes, setSourceBytes] = useState<ArrayBuffer | null>(null)
  const [fileName, setFileName] = useState('')
  const [pages, dispatch, canUndo] = usePageEntries()
  const [result, clearResult, generate] = useResult<{ kind: 'pdf' | 'zip'; data: Uint8Array | Blob }>()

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

  const selectedIndices = pages.filter((p) => p.selected).map((p) => p.sourcePageIndex)

  async function handleExtractOne() {
    if (!sourceBytes) return
    await generate(async () => ({ kind: 'pdf', data: await extractPages(sourceBytes, selectedIndices) }))
  }

  async function handleSplitIndividual() {
    if (!sourceBytes) return
    const baseName = fileName.replace(/\.pdf$/i, '')
    await generate(async () => ({ kind: 'zip', data: await splitToIndividualPages(sourceBytes, selectedIndices, baseName) }))
  }

  function handleDownload() {
    if (!result) return
    if (result.kind === 'pdf') downloadBytes(result.data as Uint8Array, `extrait-${fileName}`)
    else downloadBlob(result.data as Blob, `pages-${fileName.replace(/\.pdf$/i, '')}.zip`)
  }

  // Toute modification des pages périme le fichier déjà généré : on le retire pour ne pas le laisser télécharger.
  function updatePages(action: PagesAction) {
    clearResult()
    dispatch(action)
  }

  return (
    <ToolLayout title="Diviser un PDF" description="Sélectionnez les pages à extraire, en un seul fichier ou en pages séparées.">
      {!sourceBytes && (
        <PdfDropzone accept="application/pdf" label="Déposez un fichier PDF ici" onFiles={handleFiles} />
      )}

      {sourceBytes && pages.length > 0 && (
        <ToolWorkspace
          summary={`${selectedIndices.length} page${selectedIndices.length > 1 ? 's' : ''} sur ${pages.length}`}
          undo={{ available: canUndo, onUndo: () => updatePages({ type: 'UNDO' }) }}
          result={
            result && {
              sizeBytes: result.data instanceof Blob ? result.data.size : result.data.byteLength,
              onDownload: handleDownload,
            }
          }
          onReset={reset}
          actions={
            <>
              <ProcessingButton fullWidth label="Extraire en un PDF" onClick={handleExtractOne} disabled={selectedIndices.length === 0} />
              <ProcessingButton fullWidth label="Un PDF par page (ZIP)" onClick={handleSplitIndividual} disabled={selectedIndices.length === 0} />
            </>
          }
        >
          <p className="mb-4 break-words text-sm font-medium text-muted">{fileName}</p>
          <PageSelectionBar
            pageCount={pages.length}
            selectedCount={selectedIndices.length}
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

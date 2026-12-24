import { useRef } from 'react'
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
import { applyMerge } from './mergeLogic'
import { loadEach } from './loadFiles'

let fileCounter = 0

export function MergeTool() {
  const sourcesRef = useRef<Map<string, ArrayBuffer>>(new Map())
  const [pages, dispatch, canUndo] = usePageEntries()
  const [result, clearResult, generate] = useResult<Uint8Array>()

  async function handleFiles(files: File[], onProgress: (detail: string) => void) {
    await loadEach(files, async (file) => {
      const bytes = await file.arrayBuffer()
      const fileId = `f${fileCounter++}`
      const entries = await loadPageEntries({ id: fileId, name: file.name, bytes }, onProgress)
      sourcesRef.current.set(fileId, bytes)
      updatePages({ type: 'ADD_PAGES', pages: entries })
    })
  }

  function reset() {
    sourcesRef.current.clear()
    clearResult()
    dispatch({ type: 'CLEAR' })
  }

  async function handleApply() {
    await generate(() => applyMerge(sourcesRef.current, pages))
  }

  function updatePages(action: PagesAction) {
    clearResult()
    dispatch(action)
  }

  const fileCount = new Set(pages.map((page) => page.sourceFileId)).size
  // Même vide, le document reste ouvert tant qu'on peut annuler le retrait des pages.
  const isOpen = pages.length > 0 || canUndo
  const step = result ? 3 : isOpen ? 2 : 1

  return (
    <ToolLayout title="Fusionner des PDF" description="Ajoutez vos fichiers, vérifiez l'ordre des pages, puis téléchargez le résultat.">
      <ol aria-label="Étapes de la fusion" className="mb-7 grid grid-cols-3 gap-1 text-[11px] sm:gap-2 sm:text-sm">
        {['Ajouter', 'Ajuster', 'Télécharger'].map((label, index) => (
          <li
            key={label}
            aria-current={step === index + 1 ? 'step' : undefined}
            className={`flex min-w-0 items-center gap-1 rounded-lg px-1 py-2 font-medium sm:gap-2 sm:px-3 ${
              step === index + 1 ? 'bg-brand-100 text-brand-700' : index + 1 < step ? 'text-ink' : 'text-muted'
            }`}
          >
            <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs sm:h-6 sm:w-6 ${
              step === index + 1 ? 'bg-brand-600 text-white' : 'bg-white text-muted'
            }`}>{index + 1}</span>
            <span>{label}</span>
          </li>
        ))}
      </ol>

      <PdfDropzone
        accept="application/pdf"
        multiple
        compact={isOpen}
        label={isOpen ? 'Ajouter un autre PDF' : 'Glissez vos PDF ici'}
        hint={isOpen ? 'Les nouvelles pages sont ajoutées à la fin' : 'ou cliquez pour en choisir plusieurs'}
        features={['Assembler plusieurs PDF', "Changer l'ordre des pages", 'Télécharger un seul document']}
        onFiles={handleFiles}
      />

      {isOpen && (
        <div className="mt-5">
          <ToolWorkspace
            summary={`${pages.length} page${pages.length > 1 ? 's' : ''} · ${fileCount} fichier${fileCount > 1 ? 's' : ''}`}
            undo={{ available: canUndo, onUndo: () => updatePages({ type: 'UNDO' }) }}
            result={result && { sizeBytes: result.byteLength, onDownload: () => downloadBytes(result, 'fusion.pdf') }}
            onReset={reset}
            resetLabel="Tout effacer"
            actions={<ProcessingButton fullWidth label="Fusionner les PDF" onClick={handleApply} disabled={pages.length === 0} />}
          >
            <h2 className="text-lg font-semibold text-ink">Pages du document</h2>
            <p className="mb-4 mt-1 text-sm text-muted">Glissez une page ou utilisez les flèches pour changer l'ordre. Cliquez dessus pour l'agrandir.</p>
            <PageThumbnailGrid
              pages={pages}
              getPreview={(page) => renderPagePreview(sourcesRef.current.get(page.sourceFileId)!, page)}
              onReorder={(fromId, toId) => updatePages({ type: 'REORDER', fromId, toId })}
              onDelete={(id) => updatePages({ type: 'DELETE_PAGE', id })}
              onRotate={(id) => updatePages({ type: 'ROTATE_PAGE', id })}
            />
          </ToolWorkspace>
        </div>
      )}
    </ToolLayout>
  )
}

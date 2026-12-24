import { useRef } from 'react'
import { ToolLayout } from '../../components/ToolLayout'
import { PdfDropzone } from '../../components/PdfDropzone'
import { PageThumbnailGrid } from '../../components/PageThumbnailGrid'
import { ProcessingButton } from '../../components/ProcessingButton'
import { ToolWorkspace } from '../../components/ToolWorkspace'
import { useResult } from '../../lib/useResult'
import { usePageEntries, type PagesAction } from '../../lib/pdf/usePageEntries'
import { downloadBytes } from '../../lib/pdf/download'
import { buildPdfFromImages, type OrderedImage } from './imagesToPdfLogic'

let imageCounter = 0

export function ImagesToPdfTool() {
  const imagesRef = useRef<Map<string, OrderedImage>>(new Map())
  const [pages, dispatch, canUndo] = usePageEntries()
  const [result, clearResult, generate] = useResult<Uint8Array>()

  async function handleFiles(files: File[]) {
    for (const file of files) {
      const bytes = await file.arrayBuffer()
      const id = `img${imageCounter++}`
      imagesRef.current.set(id, { bytes, mimeType: file.type || 'image/jpeg' })
      const thumbnailUrl = URL.createObjectURL(new Blob([bytes], { type: file.type }))
      updatePages({
        type: 'ADD_PAGES',
        pages: [
          {
            id,
            sourceFileId: id,
            sourceFileName: file.name,
            sourcePageIndex: 0,
            baseRotation: 0,
            rotation: 0,
            selected: false,
            thumbnailUrl,
          },
        ],
      })
    }
  }

  function reset() {
    imagesRef.current.clear()
    clearResult()
    dispatch({ type: 'CLEAR' })
  }

  async function handleApply() {
    const orderedImages = pages
      .map((p) => imagesRef.current.get(p.sourceFileId))
      .filter((img): img is OrderedImage => img != null)
    await generate(() => buildPdfFromImages(orderedImages))
  }

  // Toute modification des pages périme le fichier déjà généré : on le retire pour ne pas le laisser télécharger.
  function updatePages(action: PagesAction) {
    clearResult()
    dispatch(action)
  }

  // Même vide, le document reste ouvert tant qu'on peut annuler le retrait des images.
  const isOpen = pages.length > 0 || canUndo

  return (
    <ToolLayout title="Images vers PDF" description="Convertissez vos images (JPG, PNG) en un document PDF unique.">
      <PdfDropzone
        accept="image/jpeg,image/png"
        multiple
        compact={isOpen}
        label={isOpen ? "Ajouter d'autres images" : 'Déposez vos images ici'}
        hint={isOpen ? 'Les nouvelles images sont ajoutées à la fin' : 'JPG ou PNG, plusieurs fichiers possibles'}
        onFiles={handleFiles}
      />

      {isOpen && (
        <div className="mt-5">
          <ToolWorkspace
            summary={`${pages.length} image${pages.length > 1 ? 's' : ''}`}
            undo={{ available: canUndo, onUndo: () => updatePages({ type: 'UNDO' }) }}
            result={result && { sizeBytes: result.byteLength, onDownload: () => downloadBytes(result, 'images.pdf') }}
            onReset={reset}
            resetLabel="Tout effacer"
            actions={<ProcessingButton fullWidth label="Créer le PDF" onClick={handleApply} disabled={pages.length === 0} />}
          >
            <p className="mb-4 text-sm text-muted">Glissez une image ou utilisez les flèches pour changer l'ordre. Cliquez dessus pour l'agrandir.</p>
            <PageThumbnailGrid
              pages={pages}
              getPreview={async (page) => page.thumbnailUrl}
              onReorder={(fromId, toId) => updatePages({ type: 'REORDER', fromId, toId })}
              onDelete={(id) => updatePages({ type: 'DELETE_PAGE', id })}
            />
          </ToolWorkspace>
        </div>
      )}
    </ToolLayout>
  )
}

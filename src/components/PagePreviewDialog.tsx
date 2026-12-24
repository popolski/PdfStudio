export interface PagePreview {
  pageId: string
  label: string
  /** null tant que le rendu est en cours. */
  url: string | null
  failed: boolean
}

export function PagePreviewDialog({ preview, onClose }: { preview: PagePreview; onClose: () => void }) {
  return (
    <dialog
      ref={(node) => {
        if (node && !node.open) node.showModal()
      }}
      onClose={onClose}
      onClick={(event) => {
        // Le contenu couvre toute la fenêtre : un clic reçu par le dialogue lui-même vient du fond.
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
      aria-label={preview.label}
      className="m-auto max-h-[96vh] max-w-[96vw] rounded-2xl bg-white p-0 shadow-xl backdrop:bg-brand-700/70"
    >
      <div className="flex max-h-[96vh] flex-col gap-3 p-3 sm:p-4">
        <div className="flex items-center justify-between gap-6">
          <p className="font-semibold text-ink">{preview.label}</p>
          <form method="dialog">
            <button className="min-h-11 rounded-lg border border-line px-4 font-medium text-ink hover:bg-brand-50">Fermer</button>
          </form>
        </div>
        {preview.url ? (
          <img src={preview.url} alt={preview.label} className="min-h-0 max-w-full rounded border border-line object-contain" />
        ) : (
          <p className="grid h-48 w-64 place-items-center text-sm text-muted" role="status">
            {preview.failed ? "Impossible d'afficher cette page." : 'Chargement…'}
          </p>
        )}
      </div>
    </dialog>
  )
}

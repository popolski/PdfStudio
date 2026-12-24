import type { ReactNode } from 'react'
import { DownloadResultCard } from './DownloadResultCard'

interface ToolWorkspaceProps {
  children: ReactNode
  /** Résumé du fichier final, affiché à côté des actions. */
  summary: string
  /** Boutons qui lancent le traitement, remplacés par le téléchargement une fois le résultat prêt. */
  actions: ReactNode
  result: { sizeBytes: number; onDownload: () => void } | null
  onReset: () => void
  resetLabel?: string
  undo?: { available: boolean; onUndo: () => void }
}

/**
 * Zone de travail d'un outil : le contenu, et des actions qui restent visibles quelle que soit la longueur
 * du document, à droite sur grand écran et en bas de l'écran sur mobile.
 */
export function ToolWorkspace({
  children,
  summary,
  actions,
  result,
  onReset,
  resetLabel = 'Changer de fichier',
  undo,
}: ToolWorkspaceProps) {
  return (
    // En colonne flex et non en grille sur mobile : dans une grille, le panneau ne pourrait pas quitter sa ligne pour coller en bas.
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start">
      <section aria-label="Document" className="min-w-0 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6">
        {children}
      </section>

      <aside
        aria-label="Actions"
        className="sticky bottom-3 z-10 rounded-2xl border border-line bg-white p-3 shadow-xl lg:bottom-auto lg:top-6 lg:p-5 lg:shadow-sm"
      >
        <div className="mb-2 flex min-h-11 items-center justify-between gap-2 lg:mb-4">
          <p className="min-w-0 break-words text-sm font-medium text-ink">{summary}</p>
          {undo && (
            <button
              type="button"
              onClick={undo.onUndo}
              disabled={!undo.available}
              title="Annuler la dernière modification"
              className="min-h-11 shrink-0 rounded-lg border border-line px-3 text-sm font-medium text-ink hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ↶ Annuler
            </button>
          )}
        </div>
        {result ? (
          <DownloadResultCard compact fileSizeBytes={result.sizeBytes} onDownload={result.onDownload} onReset={onReset} resetLabel={resetLabel} />
        ) : (
          <div className="flex flex-wrap gap-2 lg:flex-col lg:gap-3">
            {actions}
            <button
              type="button"
              onClick={onReset}
              className="min-h-11 flex-1 whitespace-nowrap rounded-lg border border-line px-2 py-2.5 text-sm font-medium text-muted hover:bg-brand-50 lg:text-base"
            >
              {resetLabel}
            </button>
          </div>
        )}
      </aside>
    </div>
  )
}

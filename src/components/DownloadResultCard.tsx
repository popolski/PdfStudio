interface DownloadResultCardProps {
  fileSizeBytes: number
  onDownload: () => void
  onReset: () => void
  compact?: boolean
  resetLabel?: string
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`
}

export function DownloadResultCard({ fileSizeBytes, onDownload, onReset, compact = false, resetLabel = 'Recommencer' }: DownloadResultCardProps) {
  return (
    <div className={`flex flex-col items-center text-center ${compact ? 'gap-2 lg:gap-3' : 'gap-3 rounded-2xl border border-line bg-white p-6 shadow-sm'}`}>
      <p className="font-semibold text-green-800">Votre fichier est prêt ({formatSize(fileSizeBytes)})</p>
      <div className={`flex gap-3 ${compact ? 'w-full flex-wrap *:flex-1 lg:flex-col' : 'flex-wrap justify-center'}`}>
        <button
          type="button"
          onClick={onDownload}
          className="rounded-lg bg-gold px-5 py-2.5 font-semibold text-brand-700 hover:bg-gold-hover"
        >
          Télécharger
        </button>
        <button
          type="button"
          onClick={onReset}
          className={`rounded-lg border border-line bg-white py-2.5 font-medium text-ink hover:bg-brand-50 ${compact ? 'min-h-11 whitespace-nowrap px-2 text-sm lg:text-base' : 'px-5'}`}
        >
          {resetLabel}
        </button>
      </div>
    </div>
  )
}

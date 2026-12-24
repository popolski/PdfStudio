import { useState, type ReactNode } from 'react'
import { toUserMessage } from '../lib/pdf/userError'

interface ProcessingButtonProps {
  label: string
  onClick: () => Promise<void>
  disabled?: boolean
  icon?: ReactNode
  fullWidth?: boolean
}

export function ProcessingButton({ label, onClick, disabled, icon, fullWidth = false }: ProcessingButtonProps) {
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleClick() {
    setError(null)
    setIsProcessing(true)
    try {
      await onClick()
    } catch (err) {
      setError(toUserMessage(err, "Le traitement a échoué. Vérifiez que le fichier n'est pas abîmé."))
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className={`flex flex-col items-center gap-2 ${fullWidth ? 'min-w-40 flex-1 lg:w-full' : ''}`}>
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled || isProcessing}
        className={`flex items-center justify-center gap-2 rounded-lg bg-gold py-3 font-semibold text-brand-700 shadow-sm transition-colors hover:bg-gold-hover disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600 ${fullWidth ? 'w-full px-2 lg:px-6' : 'px-6'}`}
      >
        {isProcessing ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-700 border-t-transparent" />
            Traitement en cours…
          </>
        ) : (
          <>
            {icon}
            {label}
          </>
        )}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}

import { useState } from 'react'

/** Ne publie que le dernier traitement demandé, et seulement si rien n'a été modifié pendant qu'il tournait. */
export function createResultSlot<T>(publish: (value: T | null) => void) {
  let version = 0
  return {
    clear() {
      version++
      publish(null)
    },
    async generate(work: () => Promise<T>) {
      const started = ++version
      const value = await work()
      if (started === version) publish(value)
    },
  }
}

/**
 * Fichier généré par un outil. `clearResult` est à appeler à chaque modification (pages, réglages, fichier) :
 * il retire le fichier déjà prêt et fait ignorer celui en cours de génération, tous deux périmés.
 */
export function useResult<T>() {
  const [result, setResult] = useState<T | null>(null)
  const [slot] = useState(() => createResultSlot<T>(setResult))
  return [result, slot.clear, slot.generate] as const
}

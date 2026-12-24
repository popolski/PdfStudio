import { UserError } from './userError'

/** Lit une saisie du type « 1-3, 5, 8 » et renvoie les numéros de page, triés et sans doublon. */
export function parsePageRanges(text: string, pageCount: number): number[] {
  const parts = text.split(/[,;]/).map((part) => part.trim()).filter(Boolean)
  if (parts.length === 0) throw new UserError('Indiquez des pages, par exemple 1-3, 5, 8.')

  const positions = new Set<number>()
  for (const part of parts) {
    const match = /^(\d+)(?:\s*[-–]\s*(\d+))?$/.exec(part)
    if (!match) throw new UserError(`« ${part} » n'est pas compris. Écrivez par exemple 1-3, 5, 8.`)

    const bounds = [Number(match[1]), Number(match[2] ?? match[1])]
    // Contrôlé avant la boucle : une borne démesurée la ferait tourner sans fin.
    const outside = bounds.find((n) => n < 1 || n > pageCount)
    if (outside !== undefined) {
      throw new UserError(`La page ${outside} n'existe pas : ce document a ${pageCount} page${pageCount > 1 ? 's' : ''}.`)
    }
    for (let n = Math.min(...bounds); n <= Math.max(...bounds); n++) positions.add(n)
  }
  return [...positions].sort((a, b) => a - b)
}

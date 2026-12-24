/** Erreur dont le message est déjà rédigé pour l'utilisateur, et peut donc être affiché tel quel. */
export class UserError extends Error {}

/**
 * Les bibliothèques PDF lèvent des erreurs techniques en anglais : on ne les affiche jamais,
 * on les traduit quand la cause est connue, sinon on donne le message de secours.
 */
export function toUserMessage(err: unknown, fallback: string): string {
  if (err instanceof UserError) return err.message
  // pdf-lib n'expose pas de nom d'erreur fiable pour les PDF chiffrés, seul le texte les distingue.
  if (err instanceof Error && (err.name === 'PasswordException' || /is encrypted/.test(err.message))) {
    return 'Ce PDF est protégé. Retirez sa protection, puis réessayez.'
  }
  return fallback
}

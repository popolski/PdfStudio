import { UserError, toUserMessage } from '../../lib/pdf/userError'

/** Charge chaque fichier même si un autre échoue, puis signale en une fois ceux qui n'ont pas pu l'être. */
export async function loadEach(files: File[], load: (file: File) => Promise<void>): Promise<void> {
  const failures: string[] = []
  for (const file of files) {
    try {
      await load(file)
    } catch (err) {
      failures.push(`« ${file.name} » n'a pas été ajouté. ${toUserMessage(err, 'Ce fichier est abîmé ou illisible.')}`)
    }
  }
  if (failures.length > 0) throw new UserError(failures.join(' '))
}

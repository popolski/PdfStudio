import { describe, expect, it } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { UserError, toUserMessage } from './userError'

const failure = (promise: Promise<unknown>) => promise.then(() => null, (err: unknown) => err)

describe('toUserMessage', () => {
  it('explique qu’un PDF est protégé quand pdf-lib refuse de l’ouvrir', async () => {
    const doc = await PDFDocument.create()
    doc.addPage()
    doc.context.trailerInfo.Encrypt = doc.context.register(doc.context.obj({ Filter: 'Standard' }))
    const err = await failure(PDFDocument.load(await doc.save({ useObjectStreams: false })))
    expect(toUserMessage(err, 'secours')).toMatch(/protégé/)
  })

  it('explique qu’un PDF est protégé quand pdf.js demande un mot de passe', () => {
    const err = Object.assign(new Error('No password given'), { name: 'PasswordException' })
    expect(toUserMessage(err, 'secours')).toMatch(/protégé/)
  })

  it('remplace une erreur technique par le message de secours', async () => {
    const err = await failure(PDFDocument.load(new TextEncoder().encode('%PDF-1.4 cassé')).then((doc) => doc.getPages()))
    expect(err).toBeInstanceOf(Error)
    expect(toUserMessage(err, 'secours')).toBe('secours')
  })

  it('garde un message déjà rédigé pour l’utilisateur', () => {
    expect(toUserMessage(new UserError('Texte clair'), 'secours')).toBe('Texte clair')
  })
})

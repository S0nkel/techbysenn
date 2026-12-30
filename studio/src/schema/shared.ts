import {defineField, type CustomValidator} from 'sanity'
import {videoPlatform} from '../logic/article'

/** Bestanden die de website kan tonen. */
export const photoFiles = {accept: 'image/png,image/jpeg,image/webp,image/heic'}

/** Een foto zonder beschrijving is een fout. Bij slides is het een waarschuwing. */
export const altField = (what: string, level: 'error' | 'warning' = 'error') =>
  defineField({
    name: 'alt',
    title: 'Alt-tekst',
    description: 'Beschrijf in het Engels wat er te zien is, voor wie de foto niet kan zien.',
    type: 'string',
    validation: (rule) => {
      const check = rule.custom((alt: string | undefined, context) => {
        const parent = context.parent as {asset?: unknown} | undefined
        return !parent?.asset || alt?.trim() ? true : `Voeg een alt-tekst toe bij ${what}.`
      })
      return level === 'warning' ? check.warning() : check
    },
  })

export const creditField = defineField({
  name: 'credit',
  title: 'Fotovermelding',
  description: 'Van wie is dit beeld? Bijvoorbeeld: Image: Apple',
  type: 'string',
})

export const webLink = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: 'url',
    validation: (rule) =>
      rule.uri({scheme: ['https', 'http']}).error('Dit is geen volledige link. Begin met https://'),
  })

export const isTikTok: CustomValidator<string | undefined> = (url) =>
  !url || videoPlatform(url) === 'tiktok' ? true : 'Dit is geen link naar TikTok.'

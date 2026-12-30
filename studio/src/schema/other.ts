import {CalendarIcon} from '@sanity/icons/Calendar'
import {CogIcon} from '@sanity/icons/Cog'
import {DocumentIcon} from '@sanity/icons/Document'
import {HomeIcon} from '@sanity/icons/Home'
import {defineArrayMember, defineField, defineType} from 'sanity'
import {timeZone} from '../env'
import {hasCheck, hasText} from '../logic/article'
import {isTikTok, webLink} from './shared'

const noCheck = (document: unknown) => (hasCheck(document) ? 'Er staat nog [CHECK] in de tekst. Kijk dat eerst na.' : true)

export const event = defineType({
  name: 'event',
  title: 'Kalender',
  type: 'document',
  __experimental_formPreviewTitle: false,
  icon: CalendarIcon,
  validation: (rule) => rule.custom(noCheck),
  fields: [
    defineField({name: 'name', title: 'Naam', type: 'string', validation: (rule) => rule.required().error('Vul een naam in.')}),
    defineField({
      name: 'startDate',
      title: 'Datum',
      description: 'De eerste dag. Weet je alleen de maand, kies dan de eerste dag van die maand.',
      type: 'date',
      options: {dateFormat: 'DD/MM/YYYY'},
      validation: (rule) => rule.required().error('Kies een datum.'),
    }),
    defineField({
      name: 'endDate',
      title: 'Laatste dag',
      description: 'De dag erna verdwijnt dit vanzelf van de site.',
      type: 'date',
      options: {dateFormat: 'DD/MM/YYYY'},
      validation: (rule) => [
        rule.required().error('Kies de laatste dag. Zo blijft een voorbij event nooit staan.'),
        rule.custom((end: string | undefined, {document}) =>
          !end || !document?.startDate || end >= (document.startDate as string) ? true : 'De laatste dag ligt voor de eerste dag.',
        ),
      ],
    }),
    defineField({
      name: 'dateText',
      title: 'Datum in woorden',
      description: 'Alleen nodig bij een vage datum, in het Engels. Bijvoorbeeld: Spring 2027',
      type: 'string',
    }),
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      options: {
        list: [
          {title: 'Bevestigd door Apple (confirmed)', value: 'confirmed'},
          {title: 'Verwacht (expected)', value: 'expected'},
        ],
        layout: 'radio',
      },
      initialValue: 'expected',
      validation: (rule) => rule.required().error('Kies een status.'),
    }),
    defineField({name: 'note', title: 'Korte uitleg', type: 'text', rows: 3}),
    defineField({name: 'sourceName', title: 'Bron', type: 'string', validation: (rule) => rule.required().error('Vul de naam van de bron in.')}),
    {
      ...webLink('sourceUrl', 'Link naar de bron'),
      validation: (rule) => [
        rule.required().error('Vul de link van de bron in.'),
        rule.uri({scheme: ['https', 'http']}).error('Dit is geen volledige link. Begin met https://'),
      ],
    },
  ],
  orderings: [{name: 'date', title: 'Datum', by: [{field: 'startDate', direction: 'asc'}]}],
  preview: {
    select: {title: 'name', start: 'startDate', end: 'endDate', status: 'status'},
    prepare: ({title, start, end, status}) => {
      const today = new Date().toLocaleDateString('sv-SE', {timeZone})
      const day = start ? start.split('-').reverse().join('/') : 'Nog geen datum'
      return {title, subtitle: [day, end && end < today ? 'Voorbij' : status === 'confirmed' ? 'Bevestigd' : 'Verwacht'].join(' · ')}
    },
  },
})

export const page = defineType({
  name: 'page',
  title: 'Pagina',
  type: 'document',
  __experimental_formPreviewTitle: false,
  icon: DocumentIcon,
  validation: (rule) => rule.custom(noCheck),
  fields: [
    defineField({name: 'heading', title: 'Titel', type: 'string', validation: (rule) => rule.required().error('Voeg een titel toe.')}),
    defineField({
      name: 'description',
      title: 'Korte beschrijving voor Google',
      type: 'text',
      rows: 2,
      validation: (rule) => [rule.required().error('Voeg een korte beschrijving toe.'), rule.max(160).error('Maximaal 160 tekens.')],
    }),
    defineField({
      name: 'body',
      title: 'Tekst',
      type: 'plainText',
      validation: (rule) => rule.custom((body) => (hasText(body) ? true : 'Een lege pagina kan niet online. Schrijf eerst tekst.')),
    }),
  ],
  preview: {select: {title: 'heading'}},
})

export const homepage = defineType({
  name: 'homepage',
  title: 'Startpagina',
  type: 'document',
  __experimental_formPreviewTitle: false,
  icon: HomeIcon,
  validation: (rule) => rule.custom(noCheck),
  fields: [
    defineField({
      name: 'featured',
      title: 'Uitgelicht artikel',
      description: 'Het grote artikel bovenaan. Leeg betekent: het nieuwste artikel.',
      type: 'reference',
      weak: true,
      to: [{type: 'article'}],
      options: {disableNew: true},
    }),
    defineField({
      name: 'picks',
      title: 'Editor’s picks',
      description: 'Maximaal 4. Versleep ze om de volgorde te veranderen.',
      type: 'array',
      of: [defineArrayMember({type: 'reference', weak: true, to: [{type: 'article'}], options: {disableNew: true}})],
      validation: (rule) => [rule.max(4).error('Kies maximaal 4 Editor’s picks.'), rule.unique().error('Dit artikel staat er dubbel in.')],
    }),
    defineField({
      name: 'notice',
      title: 'Melding',
      description: 'Een korte zin bovenaan de site. Laat dit leeg als je geen melding wilt.',
      type: 'object',
      options: {collapsible: true, collapsed: false},
      fields: [
        defineField({name: 'text', title: 'Tekst', type: 'string', validation: (rule) => rule.max(120).error('Maximaal 120 tekens.')}),
        webLink('url', 'Link (mag leeg blijven)'),
        defineField({
          name: 'endDate',
          title: 'Laatste dag',
          description: 'De dag erna verdwijnt de melding vanzelf.',
          type: 'date',
          options: {dateFormat: 'DD/MM/YYYY'},
          validation: (rule) =>
            rule.custom((end, {parent}) =>
              (parent as {text?: string} | undefined)?.text && !end ? 'Kies tot wanneer de melding blijft staan.' : true,
            ),
        }),
      ],
    }),
  ],
  preview: {prepare: () => ({title: 'Startpagina'})},
})

export const settings = defineType({
  name: 'settings',
  title: 'Instellingen',
  type: 'document',
  __experimental_formPreviewTitle: false,
  icon: CogIcon,
  fields: [
    defineField({name: 'siteName', title: 'Naam van de site', type: 'string', validation: (rule) => rule.required().error('Vul de naam van de site in.')}),
    defineField({
      name: 'description',
      title: 'Korte beschrijving',
      type: 'text',
      rows: 2,
      validation: (rule) => [rule.required().error('Vul een korte beschrijving in.'), rule.max(160).error('Maximaal 160 tekens.')],
    }),
    defineField({
      name: 'tiktokUrl',
      title: 'Link naar je TikTok',
      type: 'url',
      validation: (rule) => [rule.required().error('Vul de link naar je TikTok in.'), rule.custom(isTikTok)],
    }),
    defineField({
      name: 'email',
      title: 'E-mailadres',
      description: 'Dit adres is zichtbaar op de contactpagina.',
      type: 'string',
      validation: (rule) => [rule.required().error('Vul een e-mailadres in.'), rule.email().error('Dit is geen geldig e-mailadres.')],
    }),
    defineField({
      name: 'formKey',
      title: 'Sleutel van het formulier "Report a typo"',
      description: 'Je krijgt deze Access Key gratis per mail van web3forms.com. Deze mag openbaar zijn. Laat je dit leeg, dan opent de knop een mail.',
      type: 'string',
      validation: (rule) => rule.regex(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i).error('Dit is geen Access Key van Web3Forms. Plak de hele code uit de mail, zonder spaties.'),
    }),
  ],
  preview: {prepare: () => ({title: 'Instellingen'})},
})

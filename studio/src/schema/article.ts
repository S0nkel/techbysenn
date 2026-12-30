import {CogIcon} from '@sanity/icons/Cog'
import {DocumentTextIcon} from '@sanity/icons/DocumentText'
import {EditIcon} from '@sanity/icons/Edit'
import {ImagesIcon} from '@sanity/icons/Images'
import {ALL_FIELDS_GROUP, defineArrayMember, defineField, defineType} from 'sanity'
import {apiVersion, timeZone} from '../env'
import {hasCheck, hasText, publicId, toSlug} from '../logic/article'
import {AccentInput} from '../ui/AccentInput'
import {CounterInput} from '../ui/CounterInput'
import {altField, creditField, isTikTok, photoFiles, webLink} from './shared'

export const TYPES = ['News', 'Rumors', 'Tips', 'Reviews']
export const CATEGORIES = ['iPhone', 'iPad', 'Mac', 'Watch', 'Audio & TV', 'iOS', 'Apple']

export const article = defineType({
  name: 'article',
  title: 'Artikel',
  type: 'document',
  __experimental_formPreviewTitle: false,
  icon: DocumentTextIcon,
  groups: [
    {...ALL_FIELDS_GROUP, hidden: true},
    {name: 'write', title: 'Schrijven', icon: EditIcon, default: true},
    {name: 'slides', title: 'Slides', icon: ImagesIcon},
    {name: 'settings', title: 'Instellingen', icon: CogIcon},
  ],
  validation: (rule) =>
    rule.custom((document) =>
      hasCheck(document) ? 'Er staat nog [CHECK] in het artikel. Kijk dat eerst na.' : true,
    ),
  fields: [
    // ---------- Schrijven
    defineField({
      name: 'title',
      title: 'Titel',
      type: 'string',
      group: 'write',
      components: {input: CounterInput},
      options: {advised: 60} as object,
      validation: (rule) => [
        rule.required().error('Voeg een titel toe.'),
        rule.max(60).warning('De titel is langer dan 60 tekens. Een kortere titel leest beter op een telefoon.'),
      ],
    }),
    defineField({
      name: 'intro',
      title: 'Korte inleiding',
      description: 'Eén of twee zinnen. Dit zie je ook in Google.',
      type: 'text',
      rows: 3,
      group: 'write',
      components: {input: CounterInput},
      options: {advised: 160} as object,
      validation: (rule) => [
        rule.required().error('Voeg een korte inleiding toe.'),
        rule.max(160).error('De inleiding is te lang. Maximaal 160 tekens.'),
      ],
    }),
    defineField({
      name: 'cover',
      title: 'Coverbeeld',
      description: 'Een PNG zonder achtergrond verschijnt als los toestel. Een andere foto krijgt ronde hoeken.',
      type: 'image',
      options: photoFiles,
      group: 'write',
      fields: [altField('het coverbeeld'), creditField],
      validation: (rule) => [
        rule.custom((cover: {asset?: unknown} | undefined) => (cover?.asset ? true : 'Voeg een coverbeeld toe.')),
        rule
          .custom((cover: {asset?: unknown; credit?: string} | undefined) =>
            !cover?.asset || cover.credit?.trim() ? true : 'Er staat nog niet bij van wie het coverbeeld is.',
          )
          .warning(),
      ],
    }),
    defineField({
      name: 'body',
      title: 'Tekst',
      type: 'articleBody',
      group: 'write',
      validation: (rule) => rule.custom((body) => (hasText(body) ? true : 'Schrijf nog tekst voor je publiceert.')),
    }),

    // ---------- Slides
    defineField({
      name: 'slides',
      title: 'Slides',
      description: 'Sleep meerdere foto’s tegelijk hierheen of kies ze uit je foto’s. Versleep ze om de volgorde te veranderen.',
      type: 'array',
      group: 'slides',
      options: {layout: 'grid'},
      of: [defineArrayMember({name: 'slide', title: 'Slide', type: 'image', options: photoFiles, fields: [altField('elke slide', 'warning')]})],
    }),
    defineField({
      name: 'slidesCredit',
      title: 'Fotovermelding bij de slides',
      type: 'string',
      group: 'slides',
      hidden: ({document}) => !(document?.slides as unknown[] | undefined)?.length,
      validation: (rule) =>
        rule
          .custom((credit: string | undefined, {document}) =>
            !(document?.slides as unknown[] | undefined)?.length || credit?.trim()
              ? true
              : 'Er staat nog niet bij van wie de slides zijn.',
          )
          .warning(),
    }),
    defineField({
      name: 'tiktokUrl',
      title: 'Link naar de TikTok-post',
      type: 'url',
      group: 'slides',
      validation: (rule) => rule.custom(isTikTok),
    }),

    // ---------- Instellingen
    defineField({
      name: 'author',
      title: 'Auteur',
      description: 'Leeg betekent: TechBySenn. Nieuwe auteurs maak je bij Instellingen, Auteurs. Publiceer eerst de auteur en dan het artikel.',
      type: 'reference',
      group: 'settings',
      to: [{type: 'author'}],
    }),
    defineField({
      name: 'slug',
      title: 'Link',
      description: 'Klik op de knop om de link uit de titel te maken. Verander je ze na publicatie, dan stuurt de oude link vanzelf door.',
      type: 'slug',
      group: 'settings',
      // Dubbele links geven hieronder een waarschuwing in plaats van een fout.
      options: {source: 'title', slugify: toSlug, isUnique: () => true},
      validation: (rule) => [
        rule.custom((slug: {current?: string} | undefined) => {
          if (!slug?.current) return 'Maak nog een link bij Instellingen.'
          return toSlug(slug.current) === slug.current
            ? true
            : 'Gebruik in de link alleen kleine letters, cijfers en streepjes.'
        }),
        rule
          .custom(async (slug: {current?: string} | undefined, context) => {
            if (!slug?.current) return true
            const id = publicId(context.document?._id ?? '')
            const taken = await context
              .getClient({apiVersion})
              .fetch<number>(
                'count(*[_type == "article" && slug.current == $slug && !(_id in [$id, "drafts." + $id])])',
                {slug: slug.current, id},
                {perspective: 'raw'},
              )
              // Geen internet? Dan houdt deze waarschuwing je niet tegen.
              .catch(() => 0)
            return taken ? 'Een ander artikel gebruikt deze link al. Kies liever een andere.' : true
          })
          .warning(),
      ],
    }),
    defineField({
      name: 'type',
      title: 'Type',
      description: 'Kies Rumors zolang Apple het niet bevestigd heeft. Dat staat dan bovenaan het artikel.',
      type: 'string',
      group: 'settings',
      options: {list: TYPES, layout: 'radio', direction: 'horizontal'},
      validation: (rule) => rule.required().error('Kies een type bij Instellingen.'),
    }),
    defineField({
      name: 'category',
      title: 'Categorie',
      type: 'string',
      group: 'settings',
      options: {list: CATEGORIES.map((name) => ({title: name, value: name}))},
      validation: (rule) => rule.required().error('Kies een categorie bij Instellingen.'),
    }),
    defineField({
      name: 'tags',
      title: 'Tags',
      description: 'Typ een woord en druk op Enter. Tags helpen bij zoeken en bij verwante artikels.',
      type: 'array',
      group: 'settings',
      of: [defineArrayMember({type: 'string'})],
      options: {layout: 'tags'},
      validation: (rule) => rule.unique().error('Deze tag staat er dubbel in.'),
    }),
    defineField({
      name: 'accent',
      title: 'Accentkleur',
      type: 'string',
      group: 'settings',
      components: {input: AccentInput},
      initialValue: 'coral',
      validation: (rule) => rule.required().error('Kies een accentkleur bij Instellingen.'),
    }),
    defineField({
      name: 'sources',
      title: 'Bronnen',
      type: 'array',
      group: 'settings',
      of: [
        defineArrayMember({
          name: 'source',
          title: 'Bron',
          type: 'object',
          fields: [
            defineField({name: 'name', title: 'Naam', type: 'string', validation: (rule) => rule.required().error('Vul de naam van de bron in.')}),
            {
              ...webLink('url', 'Link'),
              validation: (rule) => [
                rule.required().error('Vul de link van de bron in.'),
                rule.uri({scheme: ['https', 'http']}).error('Dit is geen volledige link. Begin met https://'),
              ],
            },
          ],
          preview: {select: {title: 'name', subtitle: 'url'}},
        }),
      ],
      validation: (rule) => rule.required().min(1).error('Voeg nog een bron toe voor je publiceert.'),
    }),
    defineField({
      name: 'publishAt',
      title: 'Publicatiedatum en -uur',
      description: 'Laat dit leeg om meteen online te gaan zodra je publiceert. Kies een later tijdstip om in te plannen. Dit is de tijd in Brussel.',
      type: 'datetime',
      group: 'settings',
      options: {dateFormat: 'DD/MM/YYYY', timeFormat: 'HH:mm', timeStep: 15, displayTimeZone: timeZone, allowTimeZoneSwitch: false},
    }),
    // Deze drie vult de publiceerknop zelf in: de wijzigingsdatum en de doorverwijzingen.
    defineField({name: 'updatedAt', type: 'datetime', hidden: true, readOnly: true}),
    defineField({name: 'lastSlug', type: 'string', hidden: true, readOnly: true}),
    defineField({name: 'previousSlugs', type: 'array', of: [{type: 'string'}], hidden: true, readOnly: true}),
  ],
  preview: {select: {title: 'title', subtitle: 'category', media: 'cover'}},
})

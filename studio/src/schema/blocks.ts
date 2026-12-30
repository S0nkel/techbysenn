import {BlockquoteIcon} from '@sanity/icons/Blockquote'
import {BulbOutlineIcon} from '@sanity/icons/BulbOutline'
import {ImageIcon} from '@sanity/icons/Image'
import {ImagesIcon} from '@sanity/icons/Images'
import {LinkIcon} from '@sanity/icons/Link'
import {OlistIcon} from '@sanity/icons/Olist'
import {PlayIcon} from '@sanity/icons/Play'
import {RemoveIcon} from '@sanity/icons/Remove'
import {StarIcon} from '@sanity/icons/Star'
import {defineArrayMember, defineField, defineType} from 'sanity'
import {videoPlatform} from '../logic/article'
import {altField, creditField, photoFiles, webLink} from './shared'

const link = {
  name: 'link',
  title: 'Link',
  type: 'object' as const,
  icon: LinkIcon,
  fields: [
    defineField({
      name: 'href',
      title: 'Link',
      type: 'url',
      validation: (rule) => [
        rule.required().error('Vul de link in of haal ze weg.'),
        rule.uri({scheme: ['https', 'http', 'mailto'], allowRelative: true}).error('Dit is geen geldige link.'),
      ],
    }),
  ],
}

/** Alleen wat hier staat, blijft over als je tekst plakt uit Notities, Word of een website. */
const text = defineArrayMember({
  type: 'block',
  styles: [
    {title: 'Tekst', value: 'normal'},
    {title: 'Tussentitel', value: 'h2'},
    {title: 'Kleine tussentitel', value: 'h3'},
  ],
  lists: [
    {title: 'Lijst met bolletjes', value: 'bullet'},
    {title: 'Genummerde lijst', value: 'number'},
  ],
  marks: {
    decorators: [
      {title: 'Vet', value: 'strong'},
      {title: 'Cursief', value: 'em'},
    ],
    annotations: [link],
  },
})

export const plainText = defineType({
  name: 'plainText',
  title: 'Tekst',
  type: 'array',
  of: [text],
})

const photo = defineArrayMember({
  name: 'photo',
  title: 'Foto',
  type: 'image',
  icon: ImageIcon,
  options: photoFiles,
  fields: [
    altField('de foto in de tekst'),
    defineField({name: 'caption', title: 'Onderschrift', type: 'string'}),
    creditField,
  ],
  validation: (rule) => rule.assetRequired().error('Kies een foto of haal dit blok weg.'),
})

const gallery = defineArrayMember({
  name: 'gallery',
  title: 'Slidegalerij',
  type: 'object',
  icon: ImagesIcon,
  fields: [
    defineField({
      name: 'images',
      title: 'Foto’s',
      description: 'Sleep meerdere foto’s tegelijk hierheen. Versleep ze om de volgorde te veranderen.',
      type: 'array',
      options: {layout: 'grid'},
      of: [defineArrayMember({type: 'image', options: photoFiles, fields: [altField('elke foto in de galerij', 'warning')]})],
      validation: (rule) => rule.min(2).error('Zet minstens 2 foto’s in de galerij.').required(),
    }),
    creditField,
  ],
  preview: {
    select: {images: 'images', media: 'images.0'},
    prepare: ({images, media}) => ({title: 'Slidegalerij', subtitle: `${Object.keys(images ?? {}).length} foto’s`, media}),
  },
})

const video = defineArrayMember({
  name: 'video',
  title: 'Video',
  type: 'object',
  icon: PlayIcon,
  fields: [
    defineField({
      name: 'url',
      title: 'Link naar YouTube of TikTok',
      type: 'url',
      validation: (rule) =>
        rule
          .custom((url: string | undefined) => (videoPlatform(url) ? true : 'Plak een link van YouTube of TikTok.'))
          .required(),
    }),
    defineField({
      name: 'title',
      title: 'Titel van de video',
      type: 'string',
      validation: (rule) => rule.required().error('Geef de video een titel.'),
    }),
    defineField({
      name: 'image',
      title: 'Voorbeeldbeeld',
      description: 'Bezoekers zien dit beeld met een link. Zo laadt de site geen trackers van YouTube of TikTok.',
      type: 'image',
      options: photoFiles,
      fields: [altField('het beeld van de video')],
    }),
  ],
  preview: {
    select: {title: 'title', url: 'url', media: 'image'},
    prepare: ({title, url, media}) => ({
      title: title || 'Video',
      subtitle: {youtube: 'YouTube', tiktok: 'TikTok'}[videoPlatform(url) as 'youtube'] ?? 'Nog geen link',
      media: media ?? PlayIcon,
    }),
  },
})

const quote = defineArrayMember({
  name: 'quote',
  title: 'Citaat',
  type: 'object',
  icon: BlockquoteIcon,
  fields: [
    defineField({
      name: 'text',
      title: 'Citaat',
      description: 'Letterlijk overnemen, zonder aanhalingstekens.',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.required().error('Vul het citaat in.'),
    }),
    defineField({
      name: 'source',
      title: 'Wie zei dit?',
      type: 'string',
      validation: (rule) => rule.required().error('Vul in van wie het citaat is.'),
    }),
    webLink('url', 'Link naar de bron'),
  ],
  preview: {select: {title: 'text', subtitle: 'source'}},
})

const summary = defineArrayMember({
  name: 'summary',
  title: 'Quick summary',
  type: 'object',
  icon: StarIcon,
  fields: [
    defineField({
      name: 'points',
      title: '3 korte punten',
      type: 'array',
      of: [defineArrayMember({type: 'string'})],
      validation: (rule) => rule.required().length(3).error('Een Quick summary heeft precies 3 punten.'),
    }),
  ],
  preview: {
    select: {points: 'points'},
    prepare: ({points}) => ({title: 'Quick summary', subtitle: Object.values(points ?? {}).join(' · ')}),
  },
})

const steps = defineArrayMember({
  name: 'steps',
  title: 'Stappenplan',
  type: 'object',
  icon: OlistIcon,
  fields: [
    defineField({name: 'title', title: 'Titel', type: 'string'}),
    defineField({
      name: 'items',
      title: 'Stappen',
      type: 'array',
      of: [defineArrayMember({type: 'string'})],
      validation: (rule) => rule.required().min(2).error('Zet minstens 2 stappen in het stappenplan.'),
    }),
  ],
  preview: {
    select: {title: 'title', items: 'items'},
    prepare: ({title, items}) => ({title: title || 'Stappenplan', subtitle: `${Object.keys(items ?? {}).length} stappen`}),
  },
})

const callout = defineArrayMember({
  name: 'callout',
  title: 'Tip of waarschuwing',
  type: 'object',
  icon: BulbOutlineIcon,
  fields: [
    defineField({
      name: 'tone',
      title: 'Soort',
      type: 'string',
      options: {list: [{title: 'Tip', value: 'tip'}, {title: 'Waarschuwing', value: 'warning'}], layout: 'radio', direction: 'horizontal'},
      initialValue: 'tip',
      validation: (rule) => rule.required().error('Kies tip of waarschuwing.'),
    }),
    defineField({
      name: 'text',
      title: 'Tekst',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.required().error('Vul de tekst van het vak in.'),
    }),
  ],
  preview: {
    select: {title: 'text', tone: 'tone'},
    prepare: ({title, tone}) => ({title, subtitle: tone === 'warning' ? 'Waarschuwing' : 'Tip'}),
  },
})

const divider = defineArrayMember({
  name: 'divider',
  title: 'Scheidingslijn',
  type: 'object',
  icon: RemoveIcon,
  fields: [defineField({name: 'style', type: 'string', initialValue: 'line', hidden: true})],
  preview: {prepare: () => ({title: 'Scheidingslijn'})},
})

export const articleBody = defineType({
  name: 'articleBody',
  title: 'Tekst',
  type: 'array',
  of: [text, photo, gallery, video, quote, summary, steps, callout, divider],
})

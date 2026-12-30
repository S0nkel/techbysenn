import {UserIcon} from '@sanity/icons/User'
import {defineArrayMember, defineField, defineType} from 'sanity'
import {photoFiles, webLink} from './shared'

export const author = defineType({
  name: 'author',
  title: 'Auteur',
  type: 'document',
  icon: UserIcon,
  __experimental_formPreviewTitle: false,
  fields: [
    defineField({
      name: 'name',
      title: 'Naam',
      description: 'Zo staat de naam boven elk artikel.',
      type: 'string',
      validation: (rule) => rule.required().error('Vul een naam in.'),
    }),
    defineField({name: 'photo', title: 'Profielfoto', description: 'Zonder foto verschijnt de eerste letter van de naam.', type: 'image', options: photoFiles}),
    defineField({name: 'role', title: 'Rol', description: 'In het Engels, bijvoorbeeld: Founder of Guest writer', type: 'string'}),
    defineField({
      name: 'bio',
      title: 'Korte voorstelling',
      description: 'In het Engels. Dit staat onderaan elk artikel van deze auteur. Leeg laten mag.',
      type: 'text',
      rows: 4,
      validation: (rule) => rule.max(300).error('Maximaal 300 tekens.'),
    }),
    defineField({
      name: 'links',
      title: 'Links',
      description: 'Bijvoorbeeld TikTok of Instagram.',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'authorLink',
          title: 'Link',
          fields: [
            defineField({name: 'label', title: 'Naam', type: 'string', validation: (rule) => rule.required().error('Vul een naam in, bijvoorbeeld TikTok.')}),
            {...webLink('url', 'Link'), validation: (rule) => [rule.required().error('Vul de link in.'), rule.uri({scheme: ['https', 'http']}).error('Dit is geen volledige link. Begin met https://')]},
          ],
          preview: {select: {title: 'label', subtitle: 'url'}},
        }),
      ],
      validation: (rule) => rule.max(4).error('Kies maximaal 4 links.'),
    }),
  ],
  preview: {select: {title: 'name', subtitle: 'role', media: 'photo'}},
})

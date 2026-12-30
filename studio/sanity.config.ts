import {nlNLLocale} from '@sanity/locale-nl-nl'
import {defineConfig} from 'sanity'
import {defineLocaleResourceBundle} from 'sanity/i18n'
import {structureTool} from 'sanity/structure'
import {dataset, projectId} from './src/env'
import {author} from './src/schema/author'
import {article} from './src/schema/article'
import {articleBody, plainText} from './src/schema/blocks'
import {event, homepage, page, settings} from './src/schema/other'
import {documentNode, SINGLE_TYPES, structure} from './src/structure'
import {PublishAction} from './src/ui/publishAction'

const ownWords = defineLocaleResourceBundle({
  locale: 'nl-NL',
  namespace: 'structure',
  resources: {'action.unpublish.label': 'Offline halen'},
})

export default defineConfig({
  name: 'techbysenn',
  title: 'TechBySenn',
  projectId,
  dataset,
  plugins: [structureTool({title: 'Beheer', structure, defaultDocumentNode: documentNode}), nlNLLocale()],
  i18n: {bundles: [ownWords]},
  schema: {types: [article, author, event, page, homepage, settings, articleBody, plainText]},
  document: {
    // Alleen een nieuw artikel of kalenderitem: de rest bestaat al.
    newDocumentOptions: (options) => options.filter(({templateId}) => !SINGLE_TYPES.includes(templateId)),
    actions: (actions, {schemaType}) =>
      actions
        .filter(({action}) =>
          SINGLE_TYPES.includes(schemaType)
            ? action === 'publish' || action === 'discardChanges' || action === 'restore'
            : action !== 'schedule',
        )
        .map((action) => (action.action === 'publish' ? PublishAction : action)),
    comments: {enabled: false},
  },
  // Onderdelen die je niet nodig hebt of die bij een betaald plan horen.
  tasks: {enabled: false},
  releases: {enabled: false},
  scheduledDrafts: {enabled: false},
  announcements: {enabled: false},
})

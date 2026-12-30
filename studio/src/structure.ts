import {CalendarIcon} from '@sanity/icons/Calendar'
import {ClockIcon} from '@sanity/icons/Clock'
import {CogIcon} from '@sanity/icons/Cog'
import {DocumentIcon} from '@sanity/icons/Document'
import {DocumentTextIcon} from '@sanity/icons/DocumentText'
import {EarthGlobeIcon} from '@sanity/icons/EarthGlobe'
import {EditIcon} from '@sanity/icons/Edit'
import {EyeOpenIcon} from '@sanity/icons/EyeOpen'
import {HomeIcon} from '@sanity/icons/Home'
import {UsersIcon} from '@sanity/icons/Users'
import {StackIcon} from '@sanity/icons/Stack'
import type {ComponentType} from 'react'
import type {DefaultDocumentNodeResolver, StructureResolver} from 'sanity/structure'
import type {Filter} from './logic/article'
import {ArticleList} from './ui/ArticleList'
import {Preview} from './ui/Preview'

export const PAGES = [
  {id: 'about', title: 'About'},
  {id: 'contact', title: 'Contact'},
  {id: 'privacy', title: 'Privacy'},
]
/** Hiervan bestaat er precies één: je kunt ze niet bijmaken of verwijderen. */
export const SINGLE_TYPES = ['page', 'homepage', 'settings']

/** Een artikel heeft bovenaan twee tabbladen: bewerken en het voorbeeld. */
export const documentNode: DefaultDocumentNodeResolver = (S, {schemaType}) =>
  schemaType === 'article'
    ? S.document().views([
        S.view.form().title('Bewerken').icon(EditIcon),
        S.view.component(Preview).id('voorbeeld').title('Voorbeeld').icon(EyeOpenIcon),
      ])
    : S.document()

export const structure: StructureResolver = (S) => {
  const articles = (filter: Filter, title: string, icon: ComponentType) =>
    S.listItem()
      .id(filter)
      .title(title)
      .icon(icon)
      .child(
        S.component(ArticleList)
          .id(filter)
          .title(title)
          .options({filter})
          .child((id) => S.defaultDocument({documentId: id, schemaType: 'article'})),
      )
  const single = (type: string, id: string, title: string, icon: ComponentType) =>
    S.listItem().id(id).title(title).icon(icon).child(S.document().schemaType(type).documentId(id).title(title))

  return S.list()
    .id('menu')
    .title('TechBySenn')
    .items([
      S.listItem()
        .id('artikels')
        .title('Artikels')
        .icon(DocumentTextIcon)
        .child(
          S.list()
            .id('artikels')
            .title('Artikels')
            .items([
              articles('concepten', 'Concepten', EditIcon),
              articles('ingepland', 'Ingepland', ClockIcon),
              articles('online', 'Online', EarthGlobeIcon),
              articles('alles', 'Alles', StackIcon),
            ]),
        ),
      S.listItem()
        .id('kalender')
        .title('Kalender')
        .icon(CalendarIcon)
        .child(S.documentTypeList('event').title('Kalender').defaultOrdering([{field: 'startDate', direction: 'asc'}])),
      S.listItem()
        .id('paginas')
        .title('Pagina’s')
        .icon(DocumentIcon)
        .child(S.list().id('paginas').title('Pagina’s').items(PAGES.map((page) => single('page', page.id, page.title, DocumentIcon)))),
      single('homepage', 'homepage', 'Startpagina', HomeIcon),
      S.listItem()
        .id('instellingen')
        .title('Instellingen')
        .icon(CogIcon)
        .child(
          S.list()
            .id('instellingen')
            .title('Instellingen')
            .items([
              single('settings', 'settings', 'Website', CogIcon),
              S.listItem()
                .id('auteurs')
                .title('Auteurs')
                .icon(UsersIcon)
                .child(S.documentTypeList('author').title('Auteurs').defaultOrdering([{field: 'name', direction: 'asc'}])),
            ]),
        ),
    ])
}

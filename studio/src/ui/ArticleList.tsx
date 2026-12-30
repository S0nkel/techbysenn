import {AddIcon} from '@sanity/icons/Add'
import {DocumentTextIcon} from '@sanity/icons/DocumentText'
import {Badge, Box, Card, Flex, Spinner, Stack, Text} from '@sanity/ui'
import {useEffect, useState} from 'react'
import {IntentButton, useClient} from 'sanity'
import {usePaneRouter} from 'sanity/structure'
import {styled} from 'styled-components'
import {apiVersion, timeZone} from '../env'
import {filterEntries, toEntries, type ArticleLike, type Entry, type Filter} from '../logic/article'

/** De hele rij is een link, dus geen onderstreping. */
const RowLink = styled.div`
  a {
    display: block;
    color: inherit;
    text-decoration: none;
  }
`

type Row = ArticleLike & {title?: string; category?: string; image?: string}

const QUERY = `*[_type == "article"]{
  _id, _updatedAt, title, category, publishAt, "image": cover.asset->url
}`

const EMPTY: Record<Filter, string> = {
  concepten: 'Je hebt geen concepten.',
  ingepland: 'Er staat niets ingepland.',
  online: 'Er staat nog geen artikel online.',
  alles: 'Je hebt nog geen artikels.',
}
const STATUS = {
  concept: {label: 'Concept', tone: 'default'},
  ingepland: {label: 'Ingepland', tone: 'primary'},
  online: {label: 'Online', tone: 'positive'},
} as const

const formatDate = (date?: string) =>
  date
    ? new Date(date).toLocaleString('nl-BE', {timeZone, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'})
    : 'Nog geen datum'

export function ArticleList({options}: {options?: {filter?: Filter}}) {
  const filter = options?.filter ?? 'alles'
  const client = useClient({apiVersion})
  const {ChildLink} = usePaneRouter()
  const [rows, setRows] = useState<Row[]>()
  const [failed, setFailed] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let stopped = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const load = async () => {
      try {
        const result = await client.fetch<Row[]>(QUERY, {}, {perspective: 'raw'})
        if (stopped) return
        setRows(result)
        setNow(Date.now())
        setFailed(false)
      } catch {
        if (!stopped) setFailed(true)
      }
    }
    void load()
    const subscription = client
      .listen('*[_type == "article"]', {}, {includeResult: false, visibility: 'query', events: ['mutation', 'welcome']})
      .subscribe({
        next: () => {
          clearTimeout(timer)
          timer = setTimeout(load, 400)
        },
        error: () => setFailed(true),
      })
    // Zo schuift een ingepland artikel vanzelf door naar Online.
    const clock = setInterval(() => setNow(Date.now()), 60_000)
    return () => {
      stopped = true
      clearTimeout(timer)
      clearInterval(clock)
      subscription.unsubscribe()
    }
  }, [client])

  const entries = rows && filterEntries(toEntries(rows, now), filter)

  return (
    <Stack gap={2} padding={3}>
      <IntentButton intent="create" params={{type: 'article'}} icon={AddIcon} text="Nieuw artikel" tone="primary" size="large" />
      {failed && (
        <Card padding={3} radius={2} tone="critical">
          <Text size={1}>De lijst laden lukt niet. Controleer je internet en ververs de pagina.</Text>
        </Card>
      )}
      {!entries && !failed && <Flex justify="center" padding={5}><Spinner /></Flex>}
      {entries?.length === 0 && <Box padding={4}><Text muted align="center">{EMPTY[filter]}</Text></Box>}
      {entries?.map((entry) => (
        <RowLink key={entry.id}>
          <ChildLink childId={entry.id}>
            <ArticleRow entry={entry} />
          </ChildLink>
        </RowLink>
      ))}
    </Stack>
  )
}

function ArticleRow({entry}: {entry: Entry<Row>}) {
  const {doc, status, changed} = entry
  return (
    <Card padding={2} radius={3} border>
      <Flex gap={3} align="center">
        <Card radius={2} tone="transparent" style={{width: 56, height: 56, flex: 'none', display: 'grid', placeItems: 'center', overflow: 'hidden'}}>
          {doc.image ? (
            <img src={`${doc.image}?w=112&h=112&fit=max&auto=format`} alt="" style={{width: '100%', height: '100%', objectFit: 'contain'}} />
          ) : (
            <Text muted><DocumentTextIcon /></Text>
          )}
        </Card>
        <Stack gap={2} flex={1} style={{minWidth: 0}}>
          <Text weight="semibold" style={{overflowWrap: 'anywhere'}}>{doc.title || 'Zonder titel'}</Text>
          <Text size={1} muted>{doc.category || 'Geen categorie'} · {formatDate(doc.publishAt)}</Text>
          <Flex gap={1} wrap="wrap">
            <Badge tone={STATUS[status].tone}>{STATUS[status].label}</Badge>
            {changed && <Badge tone="caution">Wijzigingen nog niet online</Badge>}
          </Flex>
        </Stack>
      </Flex>
    </Card>
  )
}

import {CheckmarkIcon} from '@sanity/icons/Checkmark'
import {ClockIcon} from '@sanity/icons/Clock'
import {PublishIcon} from '@sanity/icons/Publish'
import {Button, Card, Flex, Stack, Text} from '@sanity/ui'
import {useState} from 'react'
import {
  getDraftId, useClient, useWorkspace, validateDocument, type DocumentActionComponent, type ValidationMarker,
} from 'sanity'
import {apiVersion, timeZone} from '../env'
import {fieldsForPublish, type ArticleLike} from '../logic/article'

type Dialog = {errors: string[]; warnings: string[]; publishAt?: string; fields: Record<string, unknown>}

const messages = (markers: ValidationMarker[], level: 'error' | 'warning') => [
  ...new Set(markers.filter((marker) => marker.level === level).map((marker) => marker.message)),
]

function List({title, items, tone}: {title: string; items: string[]; tone: 'critical' | 'caution'}) {
  return (
    <Card tone={tone} padding={3} radius={2}>
      <Stack gap={3}>
        <Text weight="semibold">{title}</Text>
        {items.map((item) => <Text key={item} size={1}>• {item}</Text>)}
      </Stack>
    </Card>
  )
}

/** Controleert alles, zegt in gewone taal wat er ontbreekt en publiceert pas na een bevestiging. */
export const PublishAction: DocumentActionComponent = (props) => {
  const {id, type, draft, published, version, liveEdit} = props
  const client = useClient({apiVersion})
  const workspace = useWorkspace()
  const [busy, setBusy] = useState(false)
  const [dialog, setDialog] = useState<Dialog>()
  const [problem, setProblem] = useState<string>()

  if (liveEdit || version) return null
  const close = () => {
    setDialog(undefined)
    setProblem(undefined)
  }

  const check = async () => {
    if (!draft) return
    setBusy(true)
    try {
      const fields = type === 'article' ? fieldsForPublish(draft as unknown as ArticleLike, published as unknown as ArticleLike | null) : {}
      const markers = await validateDocument({document: {...draft, ...fields}, workspace})
      setDialog({errors: messages(markers, 'error'), warnings: messages(markers, 'warning'), publishAt: (fields as {publishAt?: string}).publishAt, fields})
    } catch {
      setProblem('Controleren lukt niet. Kijk of je internet hebt en probeer opnieuw.')
    } finally {
      setBusy(false)
    }
  }

  const publish = async () => {
    if (!draft || !dialog) return
    setBusy(true)
    try {
      // Wacht tot de laatste letters die je typte echt bewaard zijn.
      const draftId = getDraftId(id)
      let saved = false
      for (let i = 0; i < 20 && !saved; i++) {
        saved = (await client.getDocument(draftId))?._rev === draft._rev
        if (!saved) await new Promise((resolve) => setTimeout(resolve, 300))
      }
      if (!saved) throw new Error('not saved')
      await client.action([
        ...(Object.keys(dialog.fields).length
          ? [{actionType: 'sanity.action.document.edit' as const, draftId, publishedId: id, patch: {set: dialog.fields}}]
          : []),
        {actionType: 'sanity.action.document.publish' as const, draftId, publishedId: id},
      ])
      close()
    } catch {
      setProblem('Publiceren is niet gelukt. Je tekst is bewaard als concept. Wacht even en probeer opnieuw.')
    } finally {
      setBusy(false)
    }
  }

  const later = Boolean(dialog?.publishAt && Date.parse(dialog.publishAt) > Date.now())
  const blocked = Boolean(dialog?.errors.length)
  const verb = later ? 'Inplannen' : published ? 'Wijzigingen online zetten' : 'Publiceren'

  return {
    label: busy ? 'Even geduld…' : published ? 'Wijzigingen publiceren' : 'Publiceren',
    icon: draft ? PublishIcon : CheckmarkIcon,
    tone: 'primary',
    disabled: !draft || busy,
    title: draft ? undefined : 'Alles is al gepubliceerd.',
    onHandle: check,
    dialog: !dialog && !problem ? null : {
      type: 'dialog',
      header: blocked ? 'Nog niet klaar om te publiceren' : verb,
      onClose: close,
      content: (
        <Stack gap={4}>
          {problem && <Card tone="critical" padding={3} radius={2}><Text size={1}>{problem}</Text></Card>}
          {dialog && blocked && <List title="Dit moet eerst nog:" items={dialog.errors} tone="critical" />}
          {dialog && dialog.warnings.length > 0 && <List title="Kijk dit nog even na:" items={dialog.warnings} tone="caution" />}
          {dialog && !blocked && (
            <Text>
              {later
                ? `Dit komt online op ${new Date(dialog.publishAt!).toLocaleString('nl-BE', {timeZone, dateStyle: 'full', timeStyle: 'short'})}, binnen ongeveer een uur na dat tijdstip.`
                : 'Dit staat over enkele minuten op je website.'}
            </Text>
          )}
          <Flex gap={2} justify="flex-end">
            <Button mode="ghost" text={blocked ? 'Terug' : 'Annuleren'} onClick={close} />
            {dialog && !blocked && <Button tone="primary" icon={later ? ClockIcon : PublishIcon} text={verb} disabled={busy} onClick={publish} />}
          </Flex>
        </Stack>
      ),
    },
  }
}
PublishAction.action = 'publish'

import {EyeClosedIcon} from '@sanity/icons/EyeClosed'
import {Button, Card, Flex, Stack, Text} from '@sanity/ui'
import {useState} from 'react'
import {getDraftId, useClient, type DocumentActionComponent} from 'sanity'
import {apiVersion} from '../env'

/** Sanity toont zijn eigen knop niet als je concepten bekijkt. Daarom deze. */
export const UnpublishAction: DocumentActionComponent = ({id, draft, published, version, liveEdit}) => {
  const client = useClient({apiVersion})
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string>()

  if (liveEdit || version || !published) return null
  const close = () => {
    setOpen(false)
    setProblem(undefined)
  }

  const unpublish = async () => {
    setBusy(true)
    setProblem(undefined)
    try {
      // Is er al een concept met nieuwere wijzigingen, dan blijft dat bewaard.
      await client.action({actionType: 'sanity.action.document.unpublish', draftId: getDraftId(id), publishedId: id})
      close()
    } catch (error) {
      setProblem(
        /reference/i.test(String(error))
          ? 'Dit artikel staat nog op je Startpagina. Haal het daar eerst weg, publiceer de Startpagina en probeer opnieuw.'
          : 'Offline halen is niet gelukt. Controleer je internet en probeer opnieuw.',
      )
    } finally {
      setBusy(false)
    }
  }

  return {
    label: 'Offline halen',
    icon: EyeClosedIcon,
    onHandle: () => setOpen(true),
    dialog: !open ? null : {
      type: 'dialog',
      header: 'Offline halen?',
      onClose: close,
      content: (
        <Stack gap={4}>
          {problem && <Card tone="critical" padding={3} radius={2}><Text size={1}>{problem}</Text></Card>}
          <Text>
            Dit verdwijnt over enkele minuten van je website. Het blijft bewaard als concept
            {draft ? ', samen met je laatste wijzigingen.' : '. Je kunt het later opnieuw publiceren.'}
          </Text>
          <Flex gap={2} justify="flex-end">
            <Button mode="ghost" text="Annuleren" onClick={close} />
            <Button tone="critical" icon={EyeClosedIcon} text={busy ? 'Even geduld…' : 'Offline halen'} disabled={busy} onClick={unpublish} />
          </Flex>
        </Stack>
      ),
    },
  }
}
UnpublishAction.action = 'unpublish'

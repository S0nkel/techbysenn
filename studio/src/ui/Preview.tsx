import {Button, Card, Flex, Spinner, Text} from '@sanity/ui'
import {DesktopIcon} from '@sanity/icons/Desktop'
import {MobileDeviceIcon} from '@sanity/icons/MobileDevice'
import {useCallback, useEffect, useRef, useState} from 'react'
import {useClient, type SanityDocument} from 'sanity'
// Dezelfde vraag als de website stelt, zodat het voorbeeld altijd klopt.
import {ARTICLE_FIELDS} from '../../../src/lib/query'
import {apiVersion, siteUrl} from '../env'

const SITE = new URL(siteUrl)
const WIDTH = {phone: 390, computer: 1280}

/** Toont het concept in het echte ontwerp. Er verandert niets online. */
export function Preview({document: {displayed}, documentId}: {document: {displayed: Partial<SanityDocument>}; documentId: string}) {
  const client = useClient({apiVersion})
  const frame = useRef<HTMLIFrameElement>(null)
  const area = useRef<HTMLDivElement>(null)
  const latest = useRef<unknown>(undefined)
  const [size, setSize] = useState<keyof typeof WIDTH>('phone')
  const [room, setRoom] = useState({width: 0, height: 0})
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')

  const send = useCallback(() => {
    // Alleen onze eigen website kan dit bericht lezen.
    if (latest.current) frame.current?.contentWindow?.postMessage({type: 'techbysenn:draft', article: latest.current}, SITE.origin)
  }, [])

  useEffect(() => {
    const listen = (event: MessageEvent) => {
      if (event.origin !== SITE.origin || event.source !== frame.current?.contentWindow || event.data?.type !== 'techbysenn:ready') return
      setState('ready')
      send()
    }
    window.addEventListener('message', listen)
    const timer = setTimeout(() => setState((now) => (now === 'loading' ? 'failed' : now)), 12_000)
    return () => {
      window.removeEventListener('message', listen)
      clearTimeout(timer)
    }
  }, [send])

  const rev = displayed._rev
  useEffect(() => {
    let stopped = false
    const timer = setTimeout(async () => {
      const article = await client
        .fetch(`*[_id == $id][0]{${ARTICLE_FIELDS}}`, {id: documentId}, {perspective: 'drafts'})
        .catch(() => null)
      if (stopped) return
      if (!article) return setState('failed')
      latest.current = article
      send()
    }, 300)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [client, documentId, rev, send])

  useEffect(() => {
    if (!area.current) return
    const observer = new ResizeObserver(([entry]) => entry && setRoom({width: entry.contentRect.width, height: entry.contentRect.height}))
    observer.observe(area.current)
    return () => observer.disconnect()
  }, [])

  const width = WIDTH[size]
  const scale = room.width ? Math.min(1, room.width / width) : 1

  return (
    <Flex direction="column" height="fill">
      <Card padding={2} borderBottom>
        <Flex gap={2} align="center" wrap="wrap">
          <Button mode={size === 'phone' ? 'default' : 'ghost'} icon={MobileDeviceIcon} text="Telefoon" aria-pressed={size === 'phone'} onClick={() => setSize('phone')} />
          <Button mode={size === 'computer' ? 'default' : 'ghost'} icon={DesktopIcon} text="Computer" aria-pressed={size === 'computer'} onClick={() => setSize('computer')} />
          <Text size={1} muted>Alleen jij ziet dit. Er verandert niets online.</Text>
          {state === 'loading' && <Spinner />}
        </Flex>
      </Card>
      {state === 'failed' && (
        <Card padding={3} tone="caution">
          <Text size={1}>Het voorbeeld laden lukt niet. Controleer je internet en open dit tabblad opnieuw.</Text>
        </Card>
      )}
      <div ref={area} style={{flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', justifyContent: 'center'}}>
        <div style={{width: width * scale, height: '100%', flex: 'none'}}>
          <iframe
            ref={frame}
            title="Voorbeeld van je artikel"
            src={`${siteUrl}/preview`}
            style={{width, maxWidth: 'none', height: room.height / scale || '100%', border: 0, transform: `scale(${scale})`, transformOrigin: '0 0', background: '#fff'}}
          />
        </div>
      </div>
    </Flex>
  )
}

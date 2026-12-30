import {Card, Flex, Text} from '@sanity/ui'
import {set, type StringInputProps} from 'sanity'

/** Dezelfde vijf kleuren als op de site (src/styles/global.css). */
const COLORS = [
  {value: 'coral', title: 'Koraal', hex: '#FFB2A3'},
  {value: 'blue', title: 'Blauw', hex: '#62AAFA'},
  {value: 'mint', title: 'Mint', hex: '#8CD6AA'},
  {value: 'purple', title: 'Paars', hex: '#BEAAFA'},
  {value: 'yellow', title: 'Geel', hex: '#FAD678'},
]

export function AccentInput({value, onChange, readOnly, elementProps}: StringInputProps) {
  return (
    <Flex gap={3} wrap="wrap" role="radiogroup" aria-label="Accentkleur">
      {COLORS.map((color, index) => {
        const active = value === color.value
        return (
          <label key={color.value} style={{cursor: readOnly ? 'default' : 'pointer'}}>
            <Card padding={2} radius={3} border tone={active ? 'primary' : 'default'}>
              <Flex align="center" gap={2}>
                <input
                  type="radio"
                  name={elementProps.id}
                  ref={index === 0 ? (elementProps.ref as React.Ref<HTMLInputElement>) : undefined}
                  onFocus={elementProps.onFocus}
                  onBlur={elementProps.onBlur}
                  checked={active}
                  disabled={readOnly}
                  onChange={() => onChange(set(color.value))}
                  style={{appearance: 'none', width: 28, height: 28, margin: 0, borderRadius: 28, background: color.hex, border: active ? '3px solid currentColor' : '1px solid rgb(0 0 0 / 0.25)', cursor: 'inherit'}}
                />
                <Text size={1} weight={active ? 'semibold' : 'regular'}>{color.title}</Text>
              </Flex>
            </Card>
          </label>
        )
      })}
    </Flex>
  )
}

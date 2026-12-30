import {Stack, Text} from '@sanity/ui'
import type {StringInputProps} from 'sanity'

/** Een gewoon tekstveld met een teller eronder. */
export function CounterInput(props: StringInputProps) {
  const advised = (props.schemaType.options as {advised?: number} | undefined)?.advised ?? 0
  const length = props.value?.length ?? 0
  return (
    <Stack gap={3}>
      {props.renderDefault(props)}
      <Text size={1} muted={length <= advised} weight={length > advised ? 'semibold' : 'regular'}>
        {length} van {advised} tekens
      </Text>
    </Stack>
  )
}

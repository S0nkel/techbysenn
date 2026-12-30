import { z } from 'astro/zod';
import raw from '../data/events.json';

const day = z.iso.date('Write dates as 2027-06-07');

const events = z
  .array(
    z
      .strictObject({
        title: z.string().min(1),
        /** What visitors read, such as "June 7, 2027" or "Spring 2027". */
        when: z.string().min(1),
        from: day,
        /** The last day this is still upcoming. The item disappears the day after. */
        until: day,
        status: z.enum(['confirmed', 'expected']),
        note: z.string().min(1).optional(),
        source: z.strictObject({ name: z.string().min(1), url: z.url() }),
      })
      .refine((event) => event.from <= event.until, 'until cannot be earlier than from'),
  )
  .parse(raw);

export type AppleEvent = (typeof events)[number];

export function getUpcomingEvents(): AppleEvent[] {
  const today = new Date().toISOString().slice(0, 10);
  return events
    .filter((event) => event.until >= today)
    .sort((a, b) => a.from.localeCompare(b.from) || a.until.localeCompare(b.until));
}

import { formatDate, isoDay } from './dates';
import { content } from './sanity';

const events = content.events
  .filter((event) => event.startDate && event.endDate)
  .map((event) => ({
    title: event.name,
    /** What visitors read, such as "June 7, 2027" or "Spring 2027". */
    when: event.dateText?.trim() || formatDate(new Date(`${event.startDate}T12:00:00Z`)),
    from: event.startDate,
    /** The last day this is still upcoming. The item disappears the day after. */
    until: event.endDate,
    status: event.status === 'confirmed' ? 'confirmed' : 'expected',
    note: event.note,
    source: { name: event.sourceName, url: event.sourceUrl },
  }));
export type AppleEvent = (typeof events)[number];

export function getUpcomingEvents(): AppleEvent[] {
  const today = isoDay();
  return events
    .filter((event) => event.until >= today)
    .sort((a, b) => a.from.localeCompare(b.from) || a.until.localeCompare(b.until) || a.title.localeCompare(b.title));
}

/** The short message on top of the site, or nothing. */
export function getNotice() {
  const notice = content.home?.notice;
  if (!notice?.text?.trim() || !notice.endDate || notice.endDate < isoDay()) return undefined;
  return { text: notice.text, url: notice.url, until: notice.endDate };
}

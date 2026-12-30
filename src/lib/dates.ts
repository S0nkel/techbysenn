/** All dates follow the clock in Brussels, summer time included. */
const timeZone = 'Europe/Brussels';

/** 2027-06-07 */
export const isoDay = (date: Date = new Date()) => date.toLocaleDateString('sv-SE', { timeZone });

/** June 7, 2027 */
export const formatDate = (date: Date) =>
  date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone });

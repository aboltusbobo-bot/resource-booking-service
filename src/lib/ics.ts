import type { Booking, Employee, Resource } from '@/types'

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`
}

function toICSDateTime(date: string, time: string): string {
  const [y, m, d] = date.split('-')
  const [h, min] = time.split(':')
  return `${y}${m}${d}T${h}${min}00`
}

function stamp(ts: number): string {
  const d = new Date(ts)
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
}

function escapeICS(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
}

/** Генерация .ics файла для синхронизации бронирования с календарём пользователя */
export function bookingToICS(booking: Booking, resource: Resource | undefined, employees: Employee[]): string {
  const participants = booking.participantIds
    .map((id) => employees.find((e) => e.id === id))
    .filter((e): e is Employee => Boolean(e))
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Oktagon Booking Service//RU',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${booking.id}@oktagon-booking`,
    `DTSTAMP:${stamp(booking.createdAt)}`,
    `DTSTART:${toICSDateTime(booking.date, booking.start)}`,
    `DTEND:${toICSDateTime(booking.date, booking.end)}`,
    `SUMMARY:${escapeICS(booking.title)}`,
    `LOCATION:${escapeICS(resource?.name ?? '')}`,
    `DESCRIPTION:${escapeICS(`Ресурс: ${resource?.name ?? '—'}`)}`,
    ...participants.map((p) => `ATTENDEE;CN=${escapeICS(p.name)}:mailto:${p.email}`),
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.join('\r\n')
}

export function downloadICS(booking: Booking, resource: Resource | undefined, employees: Employee[]) {
  const ics = bookingToICS(booking, resource, employees)
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `booking-${booking.date}-${booking.start.replace(':', '')}.ics`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

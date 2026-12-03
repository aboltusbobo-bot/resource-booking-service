import { useMemo, useState } from 'react'
import { CalendarX } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { useStore } from '@/lib/store'
import { formatDayLong, timeToMinutes, todayISO } from '@/lib/dates'
import type { Booking } from '@/types'
import BookingDetails from './BookingDetails'

type Filter = 'upcoming' | 'mine' | 'all'

const FILTER_LABELS: Record<Filter, string> = {
  upcoming: 'Предстоящие',
  mine: 'Мои бронирования',
  all: 'Все',
}

export default function BookingsList() {
  const state = useStore()
  const [filter, setFilter] = useState<Filter>('upcoming')
  const [selected, setSelected] = useState<Booking | null>(null)

  const list = useMemo(() => {
    const today = todayISO()
    return state.bookings
      .filter((b) => {
        if (filter === 'mine') {
          return b.organizerId === state.currentUserId || b.participantIds.includes(state.currentUserId)
        }
        if (filter === 'upcoming') return b.status === 'active' && b.date >= today
        return true
      })
      .sort((a, b) =>
        a.date === b.date ? timeToMinutes(a.start) - timeToMinutes(b.start) : a.date < b.date ? -1 : 1,
      )
  }, [state.bookings, state.currentUserId, filter])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Бронирования</h2>
        <div className="flex gap-1 rounded-lg border bg-card p-1" role="group" aria-label="Фильтр бронирований">
          {(Object.keys(FILTER_LABELS) as Filter[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`cursor-pointer rounded-md px-3 py-1 text-sm transition-colors ${
                filter === f ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'
              }`}
            >
              {FILTER_LABELS[f]}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-16 text-muted-foreground">
          <CalendarX className="h-8 w-8" />
          <p>Бронирований нет</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {list.map((b) => {
            const resource = state.resources.find((r) => r.id === b.resourceId)
            const organizer = state.employees.find((e) => e.id === b.organizerId)
            return (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() => setSelected(b)}
                  className={`flex w-full cursor-pointer items-center gap-4 rounded-lg border bg-card px-4 py-3 text-left transition-colors hover:bg-accent ${
                    b.status === 'cancelled' ? 'opacity-55' : ''
                  }`}
                >
                  <span
                    className="h-10 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: resource?.color ?? '#64748b' }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{b.title}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {resource?.name ?? 'Ресурс удалён'} · организатор: {organizer?.name ?? '—'}
                    </p>
                  </div>
                  <div className="shrink-0 text-right text-sm">
                    <p className="font-medium">{formatDayLong(b.date)}</p>
                    <p className="text-muted-foreground">
                      {b.start}–{b.end}
                    </p>
                  </div>
                  {b.status === 'cancelled' && <Badge variant="destructive">Отменено</Badge>}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <BookingDetails booking={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

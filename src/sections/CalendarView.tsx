import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useStore } from '@/lib/store'
import {
  WEEKDAYS_SHORT, addDays, formatWeekLabel, startOfWeek, timeToMinutes, toISODate, todayISO,
} from '@/lib/dates'
import type { Booking } from '@/types'
import BookingDialog from './BookingDialog'
import BookingDetails from './BookingDetails'

export default function CalendarView() {
  const state = useStore()
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()))
  const [resourceFilter, setResourceFilter] = useState<string>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [prefillDate, setPrefillDate] = useState<string | undefined>()
  const [prefillResource, setPrefillResource] = useState<string | undefined>()
  const [selected, setSelected] = useState<Booking | null>(null)

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart])

  const bookingsByDay = useMemo(() => {
    const map = new Map<string, Booking[]>()
    for (const d of days) map.set(toISODate(d), [])
    state.bookings
      .filter((b) => b.status === 'active')
      .filter((b) => resourceFilter === 'all' || b.resourceId === resourceFilter)
      .forEach((b) => {
        if (map.has(b.date)) map.get(b.date)!.push(b)
      })
    map.forEach((list) => list.sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start)))
    return map
  }, [days, state.bookings, resourceFilter])

  const openCreate = (dateISO: string) => {
    setPrefillDate(dateISO)
    setPrefillResource(resourceFilter === 'all' ? undefined : resourceFilter)
    setDialogOpen(true)
  }

  const today = todayISO()

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Предыдущая неделя" onClick={() => setWeekStart(addDays(weekStart, -7))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" aria-label="Следующая неделя" onClick={() => setWeekStart(addDays(weekStart, 7))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <h2 className="ml-1 text-lg font-semibold">{formatWeekLabel(weekStart)}</h2>
          <Button variant="ghost" size="sm" onClick={() => setWeekStart(startOfWeek(new Date()))}>
            Сегодня
          </Button>
        </div>
        <Button onClick={() => openCreate(today)}>
          <Plus className="mr-1.5 h-4 w-4" /> Забронировать
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Фильтр по ресурсу">
        <button
          type="button"
          onClick={() => setResourceFilter('all')}
          className={`cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors ${
            resourceFilter === 'all'
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-card hover:bg-accent'
          }`}
        >
          Все ресурсы
        </button>
        {state.resources.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setResourceFilter(r.id)}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors ${
              resourceFilter === r.id
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card hover:bg-accent'
            }`}
          >
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: r.color }} />
            {r.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
        {days.map((d, i) => {
          const iso = toISODate(d)
          const list = bookingsByDay.get(iso) ?? []
          const isToday = iso === today
          return (
            <div
              key={iso}
              className={`flex min-h-40 flex-col rounded-lg border bg-card ${isToday ? 'border-primary ring-1 ring-primary/30' : 'border-border'}`}
            >
              <button
                type="button"
                onClick={() => openCreate(iso)}
                className={`flex cursor-pointer items-baseline justify-between rounded-t-lg px-3 py-2 text-left transition-colors hover:bg-accent ${
                  isToday ? 'bg-primary/5' : ''
                }`}
                title="Создать бронирование на этот день"
              >
                <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {WEEKDAYS_SHORT[i]}
                </span>
                <span className={`text-sm font-semibold ${isToday ? 'text-primary' : ''}`}>{d.getDate()}</span>
              </button>
              <div className="flex flex-1 flex-col gap-1.5 p-2">
                {list.map((b) => {
                  const resource = state.resources.find((r) => r.id === b.resourceId)
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelected(b)}
                      className="cursor-pointer rounded-md border-l-4 bg-secondary/60 px-2 py-1.5 text-left transition-colors hover:bg-secondary"
                      style={{ borderLeftColor: resource?.color ?? '#64748b' }}
                    >
                      <span className="block text-xs font-semibold text-muted-foreground">
                        {b.start}–{b.end}
                      </span>
                      <span className="block truncate text-sm font-medium">{b.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">{resource?.name}</span>
                    </button>
                  )
                })}
                {list.length === 0 && (
                  <span className="px-1 py-2 text-xs text-muted-foreground/70">Свободно</span>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <BookingDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        defaultDate={prefillDate}
        defaultResourceId={prefillResource}
      />
      <BookingDetails booking={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

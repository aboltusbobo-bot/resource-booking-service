import { useState } from 'react'
import { Bell, CalendarClock, TriangleAlert, Wrench, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
import { markAllRead, useStore } from '@/lib/store'
import { formatDateTime } from '@/lib/dates'
import type { NotificationKind } from '@/types'

const KIND_ICONS: Record<NotificationKind, typeof Bell> = {
  booking: CalendarClock,
  conflict: TriangleAlert,
  cancel: XCircle,
  resource: Wrench,
  system: Bell,
}

const KIND_COLORS: Record<NotificationKind, string> = {
  booking: 'text-teal-700',
  conflict: 'text-amber-600',
  cancel: 'text-red-600',
  resource: 'text-blue-700',
  system: 'text-muted-foreground',
}

export default function NotificationsBell() {
  const state = useStore()
  const [open, setOpen] = useState(false)
  const mine = state.notifications.filter((n) => n.userId === state.currentUserId)
  const unread = mine.filter((n) => !n.read).length

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" className="relative" aria-label="Уведомления">
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-bold text-destructive-foreground">
              {unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="font-semibold">Уведомления</p>
          {unread > 0 && (
            <Button variant="ghost" size="sm" onClick={() => markAllRead(state.currentUserId)}>
              Прочитать все
            </Button>
          )}
        </div>
        <ScrollArea className="max-h-96">
          {mine.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">Уведомлений пока нет</p>
          ) : (
            <ul>
              {mine.slice(0, 30).map((n) => {
                const Icon = KIND_ICONS[n.kind]
                return (
                  <li
                    key={n.id}
                    className={`flex items-start gap-3 border-b px-4 py-3 text-sm last:border-0 ${
                      n.read ? 'opacity-60' : 'bg-primary/5'
                    }`}
                  >
                    <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${KIND_COLORS[n.kind]}`} />
                    <div className="min-w-0">
                      <p>{n.text}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{formatDateTime(n.createdAt)}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  )
}

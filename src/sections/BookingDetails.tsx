import { toast } from 'sonner'
import { CalendarPlus, Trash2, Users } from 'lucide-react'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { downloadICS } from '@/lib/ics'
import { cancelBooking, useStore } from '@/lib/store'
import { formatDayLong } from '@/lib/dates'
import type { Booking } from '@/types'

interface Props {
  booking: Booking | null
  onClose: () => void
}

export default function BookingDetails({ booking, onClose }: Props) {
  const state = useStore()
  if (!booking) return null

  const resource = state.resources.find((r) => r.id === booking.resourceId)
  const organizer = state.employees.find((e) => e.id === booking.organizerId)
  const participants = booking.participantIds
    .map((id) => state.employees.find((e) => e.id === id))
    .filter(Boolean)
  const canManage =
    booking.status === 'active' &&
    (booking.organizerId === state.currentUserId || resource?.responsibleId === state.currentUserId)

  return (
    <Dialog open={Boolean(booking)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span
              className="inline-block h-3 w-3 shrink-0 rounded-full"
              style={{ backgroundColor: resource?.color ?? '#64748b' }}
            />
            {booking.title}
          </DialogTitle>
          <DialogDescription>
            {formatDayLong(booking.date)}, {booking.start}–{booking.end}
            {booking.status === 'cancelled' && ' · отменено'}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Ресурс</span>
            <span className="font-medium">{resource?.name ?? 'Удалён'}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Организатор</span>
            <span className="font-medium">{organizer?.name ?? '—'}</span>
          </div>
          <div>
            <span className="mb-1.5 flex items-center gap-1.5 text-muted-foreground">
              <Users className="h-4 w-4" /> Участники
            </span>
            <div className="flex flex-wrap gap-1.5">
              {participants.map((p) => (
                <Badge key={p!.id} variant="secondary">
                  {p!.name}
                </Badge>
              ))}
              {participants.length === 0 && <span className="text-muted-foreground">—</span>}
            </div>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              downloadICS(booking, resource, state.employees)
              toast.success('Файл .ics сохранён', {
                description: 'Откройте его, чтобы добавить событие в свой календарь.',
              })
            }}
          >
            <CalendarPlus className="mr-1.5 h-4 w-4" /> В мой календарь (.ics)
          </Button>

          {canManage && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  <Trash2 className="mr-1.5 h-4 w-4" /> Отменить бронь
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Отменить бронирование?</AlertDialogTitle>
                  <AlertDialogDescription>
                    «{booking.title}» {formatDayLong(booking.date)} {booking.start}–{booking.end}. Все участники
                    получат уведомление об отмене.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Назад</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      cancelBooking(booking.id, state.currentUserId)
                      toast.success('Бронирование отменено', {
                        description: 'Участники и ответственный уведомлены.',
                      })
                      onClose()
                    }}
                  >
                    Отменить бронь
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { createBooking, useStore } from '@/lib/store'
import { todayISO } from '@/lib/dates'
import { RESOURCE_TYPE_LABELS } from '@/types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultDate?: string
  defaultResourceId?: string
}

export default function BookingDialog({ open, onOpenChange, defaultDate, defaultResourceId }: Props) {
  const state = useStore()
  const [title, setTitle] = useState('')
  const [resourceId, setResourceId] = useState('')
  const [date, setDate] = useState(todayISO())
  const [start, setStart] = useState('10:00')
  const [end, setEnd] = useState('11:00')
  const [participants, setParticipants] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [conflictText, setConflictText] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setTitle('')
      setResourceId(defaultResourceId ?? state.resources[0]?.id ?? '')
      setDate(defaultDate ?? todayISO())
      setStart('10:00')
      setEnd('11:00')
      setParticipants([state.currentUserId])
      setError(null)
      setConflictText(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultDate, defaultResourceId])

  const resource = useMemo(() => state.resources.find((r) => r.id === resourceId), [state.resources, resourceId])

  const toggleParticipant = (id: string) => {
    setParticipants((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]))
  }

  const submit = () => {
    const result = createBooking(
      { resourceId, title, date, start, end, participantIds: participants },
      state.currentUserId,
    )
    if (result.ok) {
      toast.success(`Бронирование «${result.booking.title}» создано`, {
        description: `${resource?.name ?? ''} · ${date} ${start}–${end}. Участники уведомлены.`,
      })
      onOpenChange(false)
      return
    }
    setError(result.error)
    if (result.conflict) {
      const c = result.conflict
      setConflictText(
        `${c.resource.name} уже занят(а) в это время: «${c.booking.title}» ${c.booking.start}–${c.booking.end}. Выберите другое время.`,
      )
      toast.error('Повторное бронирование отклонено', {
        description: 'Обнаружено совпадение по времени с существующей бронью.',
      })
    } else {
      setConflictText(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Новое бронирование</DialogTitle>
          <DialogDescription>
            Выберите ресурс, дату и время. Система проверит пересечения и уведомит участников.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid gap-1.5">
            <Label htmlFor="bk-title">Название</Label>
            <Input
              id="bk-title"
              placeholder="Например: Совещание по проекту"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="grid gap-1.5">
            <Label>Ресурс</Label>
            <Select value={resourceId} onValueChange={setResourceId}>
              <SelectTrigger>
                <SelectValue placeholder="Выберите ресурс" />
              </SelectTrigger>
              <SelectContent>
                {state.resources.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name} · {RESOURCE_TYPE_LABELS[r.type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {resource && (
              <p className="text-xs text-muted-foreground">
                {resource.description} · Ответственный:{' '}
                {state.employees.find((e) => e.id === resource.responsibleId)?.name ?? '—'}
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="bk-date">Дата</Label>
              <Input id="bk-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="bk-start">С</Label>
              <Input id="bk-start" type="time" value={start} onChange={(e) => setStart(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="bk-end">До</Label>
              <Input id="bk-end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label>Участники</Label>
            <div className="grid grid-cols-2 gap-2 rounded-md border p-3">
              {state.employees.map((emp) => (
                <label
                  key={emp.id}
                  htmlFor={`pt-${emp.id}`}
                  className="flex cursor-pointer items-center gap-2 text-sm"
                >
                  <Checkbox
                    id={`pt-${emp.id}`}
                    checked={participants.includes(emp.id)}
                    onCheckedChange={() => toggleParticipant(emp.id)}
                  />
                  <span>{emp.name}</span>
                </label>
              ))}
            </div>
          </div>

          {(error || conflictText) && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-medium">{error}</p>
                {conflictText && <p className="mt-1">{conflictText}</p>}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Отмена
          </Button>
          <Button onClick={submit}>Забронировать</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

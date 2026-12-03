import { useState } from 'react'
import { toast } from 'sonner'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { addResource, deleteResource, updateResource, useStore } from '@/lib/store'
import { RESOURCE_TYPE_LABELS, type Resource, type ResourceType } from '@/types'

const COLORS = ['#0f766e', '#1d4ed8', '#b45309', '#7c3aed', '#be185d', '#15803d', '#0e7490', '#a21caf']

interface FormState {
  id: string | null
  name: string
  type: ResourceType
  description: string
  responsibleId: string
  color: string
}

const emptyForm = (responsibleId: string): FormState => ({
  id: null, name: '', type: 'room', description: '', responsibleId, color: COLORS[0],
})

export default function ResourcesManager() {
  const state = useStore()
  const [form, setForm] = useState<FormState | null>(null)

  const openCreate = () => setForm(emptyForm(state.employees[0]?.id ?? ''))
  const openEdit = (r: Resource) =>
    setForm({ id: r.id, name: r.name, type: r.type, description: r.description, responsibleId: r.responsibleId, color: r.color })

  const save = () => {
    if (!form) return
    if (!form.name.trim()) {
      toast.error('Укажите название ресурса')
      return
    }
    if (form.id) {
      updateResource(form.id, { ...form, name: form.name.trim() }, state.currentUserId)
      toast.success(`Ресурс «${form.name.trim()}» обновлён`)
    } else {
      addResource({ ...form, name: form.name.trim() }, state.currentUserId)
      toast.success(`Ресурс «${form.name.trim()}» добавлен`)
    }
    setForm(null)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Общие ресурсы</h2>
        <Button onClick={openCreate}>
          <Plus className="mr-1.5 h-4 w-4" /> Добавить ресурс
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {state.resources.map((r) => {
          const responsible = state.employees.find((e) => e.id === r.responsibleId)
          const activeCount = state.bookings.filter((b) => b.resourceId === r.id && b.status === 'active').length
          return (
            <Card key={r.id} className="border-t-4" style={{ borderTopColor: r.color }}>
              <CardHeader className="flex-row items-start justify-between gap-2 space-y-0 pb-2">
                <div>
                  <CardTitle className="text-base">{r.name}</CardTitle>
                  <Badge variant="secondary" className="mt-1.5">
                    {RESOURCE_TYPE_LABELS[r.type]}
                  </Badge>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" aria-label={`Изменить ${r.name}`} onClick={() => openEdit(r)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label={`Удалить ${r.name}`}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Удалить ресурс?</AlertDialogTitle>
                        <AlertDialogDescription>
                          «{r.name}» будет удалён, все его активные бронирования — отменены.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Назад</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => {
                            deleteResource(r.id, state.currentUserId)
                            toast.success(`Ресурс «${r.name}» удалён`)
                          }}
                        >
                          Удалить
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                <p>{r.description || '—'}</p>
                <p className="mt-2">
                  Ответственный: <span className="font-medium text-foreground">{responsible?.name ?? '—'}</span>
                </p>
                <p className="mt-1">Активных бронирований: {activeCount}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Dialog open={form !== null} onOpenChange={(open) => !open && setForm(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{form?.id ? 'Редактировать ресурс' : 'Новый ресурс'}</DialogTitle>
          </DialogHeader>
          {form && (
            <div className="grid gap-4 py-2">
              <div className="grid gap-1.5">
                <Label htmlFor="rs-name">Название</Label>
                <Input
                  id="rs-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Например: Переговорная «Ангара»"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label>Тип</Label>
                  <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as ResourceType })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(RESOURCE_TYPE_LABELS) as ResourceType[]).map((t) => (
                        <SelectItem key={t} value={t}>
                          {RESOURCE_TYPE_LABELS[t]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1.5">
                  <Label>Ответственный</Label>
                  <Select
                    value={form.responsibleId}
                    onValueChange={(v) => setForm({ ...form, responsibleId: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {state.employees.map((e) => (
                        <SelectItem key={e.id} value={e.id}>
                          {e.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="rs-desc">Описание</Label>
                <Textarea
                  id="rs-desc"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Вместимость, комплектация, особенности"
                  rows={2}
                />
              </div>
              <div className="grid gap-1.5">
                <Label>Цвет в календаре</Label>
                <div className="flex flex-wrap gap-2">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Цвет ${c}`}
                      onClick={() => setForm({ ...form, color: c })}
                      className={`h-7 w-7 cursor-pointer rounded-full transition-transform ${
                        form.color === c ? 'scale-110 ring-2 ring-foreground ring-offset-2' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>
              Отмена
            </Button>
            <Button onClick={save}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

import { useSyncExternalStore } from 'react'
import type { AppNotification, Booking, Employee, Resource, StoreState } from '@/types'
import { addDays, intervalsOverlap, startOfWeek, timeToMinutes, toISODate, todayISO, uid } from './dates'

const STORAGE_KEY = 'booking-service-state-v1'

function seedState(): StoreState {
  const employees: Employee[] = [
    { id: 'u1', name: 'Анна Смирнова', role: 'Руководитель проектов', email: 'smirnova@oktagon.ru' },
    { id: 'u2', name: 'Дмитрий Козлов', role: 'Разработчик', email: 'kozlov@oktagon.ru' },
    { id: 'u3', name: 'Мария Орлова', role: 'Дизайнер', email: 'orlova@oktagon.ru' },
    { id: 'u4', name: 'Игорь Ветров', role: 'Фотограф', email: 'vetrov@oktagon.ru' },
    { id: 'u5', name: 'Елена Захарова', role: 'Офис-менеджер', email: 'zaharova@oktagon.ru' },
  ]
  const resources: Resource[] = [
    { id: 'r1', name: 'Переговорная «Байкал»', type: 'room', description: '8 мест, ТВ-панель, маркерная доска', responsibleId: 'u5', color: '#0f766e' },
    { id: 'r2', name: 'Конференц-зал «Октагон»', type: 'room', description: '40 мест, проектор, система ВКС', responsibleId: 'u5', color: '#1d4ed8' },
    { id: 'r3', name: 'Фотограф Игорь Ветров', type: 'person', description: 'Съёмка мероприятий и контента', responsibleId: 'u4', color: '#b45309' },
    { id: 'r4', name: 'Проектор Epson EB-X51', type: 'equipment', description: 'Портативный, HDMI, в кейсе', responsibleId: 'u5', color: '#7c3aed' },
    { id: 'r5', name: 'Студия звукозаписи', type: 'room', description: '2 микрофона, шумоизоляция', responsibleId: 'u2', color: '#be185d' },
  ]
  const monday = startOfWeek(new Date())
  const bookings: Booking[] = [
    {
      id: uid(), resourceId: 'r1', title: 'Планёрка отдела разработки',
      date: toISODate(addDays(monday, 1)), start: '10:00', end: '11:00',
      organizerId: 'u1', participantIds: ['u1', 'u2', 'u3'], status: 'active', createdAt: Date.now() - 86400000,
    },
    {
      id: uid(), resourceId: 'r2', title: 'Презентация для клиентов',
      date: toISODate(addDays(monday, 2)), start: '14:00', end: '16:00',
      organizerId: 'u1', participantIds: ['u1', 'u3', 'u5'], status: 'active', createdAt: Date.now() - 43200000,
    },
    {
      id: uid(), resourceId: 'r3', title: 'Фотосессия для сайта',
      date: toISODate(addDays(monday, 3)), start: '12:00', end: '13:30',
      organizerId: 'u3', participantIds: ['u3', 'u4'], status: 'active', createdAt: Date.now() - 3600000,
    },
  ]
  const notifications: AppNotification[] = employees.slice(0, 3).map((e) => ({
    id: uid(), userId: e.id, kind: 'booking',
    text: 'Новое бронирование: «Планёрка отдела разработки» — Переговорная «Байкал»',
    createdAt: Date.now() - 86400000, read: false,
  }))
  return { employees, resources, bookings, notifications, currentUserId: 'u1' }
}

function loadState(): StoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as StoreState
      if (parsed.employees && parsed.resources && parsed.bookings) return parsed
    }
  } catch {
    // повреждённые данные — начинаем заново
  }
  return seedState()
}

let state: StoreState = loadState()
const listeners = new Set<() => void>()

function emit() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // хранилище переполнено — игнорируем
  }
  listeners.forEach((l) => l())
}

function setState(patch: Partial<StoreState>) {
  state = { ...state, ...patch }
  emit()
}

export function useStore(): StoreState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => state,
  )
}

// ---------- Действия ----------

export function setCurrentUser(userId: string) {
  setState({ currentUserId: userId })
}

function notify(userIds: string[], kind: AppNotification['kind'], text: string, bookingId?: string) {
  const fresh: AppNotification[] = userIds.map((userId) => ({
    id: uid(), userId, kind, text, createdAt: Date.now(), read: false, bookingId,
  }))
  setState({ notifications: [...fresh, ...state.notifications].slice(0, 300) })
}

export interface ConflictInfo {
  booking: Booking
  resource: Resource
}

/** Ищет активное бронирование, пересекающееся по времени на том же ресурсе */
export function findConflict(
  resourceId: string, date: string, start: string, end: string, ignoreId?: string,
): ConflictInfo | null {
  const resource = state.resources.find((r) => r.id === resourceId)
  if (!resource) return null
  const hit = state.bookings.find(
    (b) =>
      b.status === 'active' &&
      b.id !== ignoreId &&
      b.resourceId === resourceId &&
      b.date === date &&
      intervalsOverlap(start, end, b.start, b.end),
  )
  return hit ? { booking: hit, resource } : null
}

export interface BookingDraft {
  resourceId: string
  title: string
  date: string
  start: string
  end: string
  participantIds: string[]
}

export type CreateResult = { ok: true; booking: Booking } | { ok: false; error: string; conflict?: ConflictInfo }

export function createBooking(draft: BookingDraft, organizerId: string): CreateResult {
  const resource = state.resources.find((r) => r.id === draft.resourceId)
  if (!resource) return { ok: false, error: 'Ресурс не найден' }
  if (!draft.title.trim()) return { ok: false, error: 'Укажите название бронирования' }
  if (!draft.date) return { ok: false, error: 'Укажите дату' }
  if (timeToMinutes(draft.start) >= timeToMinutes(draft.end)) {
    return { ok: false, error: 'Время окончания должно быть позже времени начала' }
  }
  const conflict = findConflict(draft.resourceId, draft.date, draft.start, draft.end)
  if (conflict) {
    notify(
      [organizerId],
      'conflict',
      `Конфликт бронирования: ${resource.name} ${draft.date} ${draft.start}–${draft.end} уже занято («${conflict.booking.title}» ${conflict.booking.start}–${conflict.booking.end})`,
    )
    return { ok: false, error: 'Это время уже занято', conflict }
  }
  const booking: Booking = {
    id: uid(), ...draft, title: draft.title.trim(),
    organizerId, status: 'active', createdAt: Date.now(),
  }
  setState({ bookings: [...state.bookings, booking] })
  const recipients = Array.from(new Set([...draft.participantIds, resource.responsibleId]))
  notify(
    recipients,
    'booking',
    `Новое бронирование: «${booking.title}» — ${resource.name}, ${booking.date} ${booking.start}–${booking.end}`,
    booking.id,
  )
  return { ok: true, booking }
}

export function cancelBooking(bookingId: string, byUserId: string) {
  const booking = state.bookings.find((b) => b.id === bookingId)
  if (!booking || booking.status === 'cancelled') return
  const resource = state.resources.find((r) => r.id === booking.resourceId)
  setState({
    bookings: state.bookings.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b)),
  })
  const recipients = Array.from(
    new Set([...booking.participantIds, booking.organizerId, resource?.responsibleId ?? ''].filter((id) => id && id !== byUserId)),
  )
  notify(
    recipients,
    'cancel',
    `Отменено бронирование: «${booking.title}» — ${resource?.name ?? ''}, ${booking.date} ${booking.start}–${booking.end}`,
    booking.id,
  )
}

export function addResource(data: Omit<Resource, 'id'>, byUserId: string) {
  const resource: Resource = { id: uid(), ...data }
  setState({ resources: [...state.resources, resource] })
  notify([byUserId], 'resource', `Добавлен ресурс «${resource.name}»`)
  return resource
}

export function updateResource(id: string, data: Partial<Omit<Resource, 'id'>>, byUserId: string) {
  setState({
    resources: state.resources.map((r) => (r.id === id ? { ...r, ...data } : r)),
  })
  const resource = state.resources.find((r) => r.id === id)
  if (resource) notify([byUserId], 'resource', `Ресурс «${resource.name}» обновлён`)
}

export function deleteResource(id: string, byUserId: string) {
  const resource = state.resources.find((r) => r.id === id)
  setState({
    resources: state.resources.filter((r) => r.id !== id),
    bookings: state.bookings.map((b) => (b.resourceId === id ? { ...b, status: 'cancelled' } : b)),
  })
  if (resource) notify([byUserId], 'resource', `Ресурс «${resource.name}» удалён, связанные бронирования отменены`)
}

export function markAllRead(userId: string) {
  setState({
    notifications: state.notifications.map((n) => (n.userId === userId ? { ...n, read: true } : n)),
  })
}

export function unreadCount(userId: string): number {
  return state.notifications.filter((n) => n.userId === userId && !n.read).length
}

export { todayISO }

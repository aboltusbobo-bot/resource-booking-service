export interface Employee {
  id: string
  name: string
  role: string
  email: string
}

export type ResourceType = 'room' | 'person' | 'equipment'

export const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  room: 'Помещение',
  person: 'Специалист',
  equipment: 'Оборудование',
}

export interface Resource {
  id: string
  name: string
  type: ResourceType
  description: string
  responsibleId: string
  color: string
}

export type BookingStatus = 'active' | 'cancelled'

export interface Booking {
  id: string
  resourceId: string
  title: string
  date: string // YYYY-MM-DD
  start: string // HH:MM
  end: string // HH:MM
  organizerId: string
  participantIds: string[]
  status: BookingStatus
  createdAt: number
}

export type NotificationKind = 'booking' | 'conflict' | 'cancel' | 'resource' | 'system'

export interface AppNotification {
  id: string
  userId: string
  kind: NotificationKind
  text: string
  createdAt: number
  read: boolean
  bookingId?: string
}

export interface StoreState {
  employees: Employee[]
  resources: Resource[]
  bookings: Booking[]
  notifications: AppNotification[]
  currentUserId: string
}

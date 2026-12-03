import { CalendarRange, ClipboardList, Layers } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { setCurrentUser, useStore } from '@/lib/store'
import CalendarView from '@/sections/CalendarView'
import BookingsList from '@/sections/BookingsList'
import ResourcesManager from '@/sections/ResourcesManager'
import NotificationsBell from '@/sections/NotificationsBell'

export default function Home() {
  const state = useStore()
  const me = state.employees.find((e) => e.id === state.currentUserId)

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-10 border-b bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <CalendarRange className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-base font-bold leading-tight">Бронирование общих ресурсов</h1>
              <p className="text-xs text-muted-foreground">Переговорные · оборудование · специалисты</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Select value={state.currentUserId} onValueChange={setCurrentUser}>
              <SelectTrigger className="w-60" aria-label="Текущий пользователь">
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
            <NotificationsBell />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        {me && (
          <p className="mb-4 text-sm text-muted-foreground">
            Вы вошли как <span className="font-medium text-foreground">{me.name}</span>. Бронирования, уведомления
            и права на отмену привязаны к этому пользователю.
          </p>
        )}

        <Tabs defaultValue="calendar">
          <TabsList className="mb-5 grid w-full grid-cols-3 sm:w-fit sm:grid-cols-none">
            <TabsTrigger value="calendar">
              <CalendarRange className="mr-1.5 h-4 w-4" /> Календарь
            </TabsTrigger>
            <TabsTrigger value="bookings">
              <ClipboardList className="mr-1.5 h-4 w-4" /> Бронирования
            </TabsTrigger>
            <TabsTrigger value="resources">
              <Layers className="mr-1.5 h-4 w-4" /> Ресурсы
            </TabsTrigger>
          </TabsList>
          <TabsContent value="calendar">
            <CalendarView />
          </TabsContent>
          <TabsContent value="bookings">
            <BookingsList />
          </TabsContent>
          <TabsContent value="resources">
            <ResourcesManager />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}

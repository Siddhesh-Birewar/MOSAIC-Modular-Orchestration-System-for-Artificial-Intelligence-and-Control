'use client'

import { useEffect, useState } from 'react'
import { PrivateProductivityClient, type CalendarEvent, type InboxEntry, type Task } from '@/lib/productivity/client'

type Agenda = { tasks: Task[]; reminders: InboxEntry[]; events: CalendarEvent[] }
const clock = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })

export function HomeAgenda({ connected, open }: { connected: boolean; open: () => void }) {
  const [agenda, setAgenda] = useState<Agenda | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setAgenda(null)
    setFailed(false)
    if (!connected) return
    const client = new PrivateProductivityClient()
    let active = true
    let generation = 0
    async function reload() {
      const request = ++generation
      try {
        // Acquire the shared desktop grant before issuing the reads.
        if (!(await client.status()).unlocked) throw Error('productivity_locked')
        if (!active || generation !== request) return
        const start = new Date()
        start.setHours(0,0,0,0)
        const end = new Date(start)
        end.setDate(end.getDate()+1)
        const [tasks, notifications, events] = await Promise.all([
          client.tasks(), client.notifications(), client.calendarEvents(start.toISOString(),end.toISOString()),
        ])
        if (!active || generation !== request) return
        const today = start.toDateString()
        setAgenda({
          tasks: tasks.filter(row => row.state === 'open' && row.due_at && new Date(row.due_at).toDateString() === today)
            .sort((a, b) => Date.parse(a.due_at!) - Date.parse(b.due_at!)).slice(0, 3),
          events: events.slice(0,3),
          reminders: notifications.filter(row => !row.read).slice(0, 2),
        })
        setFailed(false)
      } catch {
        if (active && generation === request) {
          setAgenda(null)
          setFailed(true)
        }
      }
    }
    void reload()
    window.addEventListener('mosaic-tasks-changed', reload)
    return () => {
      active = false
      window.removeEventListener('mosaic-tasks-changed', reload)
      void client.dispose()
    }
  }, [connected])

  return <section className="home-agenda" aria-labelledby="home-agenda-title">
    <header>
      <h2 id="home-agenda-title">Today</h2>
      <button type="button" className="feature-button" onClick={open}>Open agenda</button>
    </header>
    {!connected ? <p>Connect your local collection to see events, tasks and reminders.</p>
      : failed ? <p>Could not read the local agenda.</p>
      : !agenda ? <p role="status">Loading agenda…</p>
      : agenda.events.length === 0 && agenda.tasks.length === 0 && agenda.reminders.length === 0 ? <p>No events, tasks due today or unread reminders.</p>
      : <ul>
        {agenda.events.map(row => <li key={`event-${row.id}`}><span>{row.title}</span><time dateTime={row.starts_at}>{clock.format(new Date(row.starts_at))}</time></li>)}
        {agenda.tasks.map(row => <li key={row.id}><span>{row.title}</span><time dateTime={row.due_at!}>{clock.format(new Date(row.due_at!))}</time></li>)}
        {agenda.reminders.map(row => <li key={`reminder-${row.id}`}><span>{row.title}</span><small>Unread reminder</small></li>)}
      </ul>}
  </section>
}

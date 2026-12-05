'use client';

import { Bell, Search } from 'lucide-react';
import { VOICE_STATE_LABELS } from '@/lib/assistant/voice-state';
import { useSimulation } from '@/lib/simulation/store';
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';

export function Toolbar() {
  const { state, dispatch } = useSimulation();
  const unreadCount = state.notifications.filter((n) => !n.read).length;
  const { notificationsOpen } = state;

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background px-4 py-2.5">
      <Button
        size="sm"
        className="min-w-56 justify-start"
        onClick={() => dispatch({ type: 'setCommandPalette', open: true })}
        aria-keyshortcuts="Control+K Meta+K"
      >
        <Search size={14} aria-hidden="true" />
        <span className="text-muted-foreground">Search and commands</span>
        <kbd className="ml-auto rounded border border-border px-1.5 text-[10px] text-muted-foreground">Ctrl K</kbd>
      </Button>

      <div className="flex flex-wrap items-center gap-2">
        <Pill tone="accent">{VOICE_STATE_LABELS[state.voiceState]}</Pill>
        <Button
          size="sm"
          variant={state.focusMode ? 'primary' : 'secondary'}
          aria-pressed={state.focusMode}
          onClick={() => dispatch({ type: 'toggleFocusMode' })}
        >
          Focus
        </Button>
        <Button size="sm" onClick={() => dispatch({ type: 'setPresentation', mode: 'immersive' })}>
          Immersive
        </Button>

        <div className="relative">
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Notifications, ${unreadCount} unread`}
            aria-expanded={notificationsOpen}
            aria-controls="notifications-menu"
            onClick={() => dispatch({ type: 'setNotificationsOpen', open: !notificationsOpen })}
          >
            <Bell size={16} aria-hidden="true" />
            {unreadCount > 0 ? (
              <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-accent text-[10px] font-semibold text-accent-foreground">
                {unreadCount}
              </span>
            ) : null}
          </Button>
          {notificationsOpen ? <NotificationsMenu /> : null}
        </div>
      </div>
    </header>
  );
}

function NotificationsMenu() {
  const { state, dispatch } = useSimulation();

  return (
    <section
      id="notifications-menu"
      aria-label="Notifications"
      className="absolute right-0 z-50 mt-2 w-80 rounded-lg border border-border bg-surface p-3 shadow-xl"
    >
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-medium text-foreground">Notifications</h2>
        <Button size="sm" variant="ghost" onClick={() => dispatch({ type: 'markAllNotificationsRead' })}>
          Mark all read
        </Button>
      </div>
      {state.notifications.length === 0 ? (
        <p className="py-4 text-center text-xs text-muted-foreground">Nothing new.</p>
      ) : (
        <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto">
          {state.notifications.map((notification) => (
            <li
              key={notification.id}
              className={cn('rounded-md border border-border p-2.5', !notification.read && 'bg-elevated')}
            >
              <p className="text-sm text-foreground">{notification.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{notification.detail}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{notification.time}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
